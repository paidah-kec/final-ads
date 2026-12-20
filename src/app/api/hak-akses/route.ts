import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getAdminDb } from '@/lib/firebaseAdmin';
import {
  COLLECTIONS,
  PENGATURAN_DOC_ID,
  createManualBackup,
  getCollectionDocs,
  getPengaturan,
  listBackups,
  prepareNextId,
} from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { HttpError, handleApiError } from '@/lib/apiError';
import type {
  Kamar,
  Pengguna,
  Peran,
  Tagihan,
  Tarif,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_PERAN: Peran[] = ['Pemilik', 'Pengelola', 'Penyewa'];

export async function GET() {
  try {
    await requireRole(['Pemilik', 'Pengelola']);

    const [kamarList, tagihanList, tarifList, pengaturanDoc, userList, backups] =
      await Promise.all([
        getCollectionDocs<Kamar>(COLLECTIONS.kamar, 'id_kamar'),
        getCollectionDocs<Tagihan>(COLLECTIONS.tagihan, 'id_tagihan'),
        getCollectionDocs<Tarif>(COLLECTIONS.tarif, 'id_tarif'),
        getPengaturan(),
        getCollectionDocs<Pengguna>(COLLECTIONS.users, 'id_pengguna'),
        listBackups(5),
      ]);

    const totalKamar = kamarList.length;
    const kamarTerisi = kamarList.filter((k) => k.status_kamar === 'Terisi').length;
    const kamarKosong = kamarList.filter((k) => k.status_kamar === 'Kosong').length;

    const tagihanLunas = tagihanList.filter((t) => t.status_tagihan === 'Lunas').length;
    const tagihanMenunggu = tagihanList.filter((t) => t.status_tagihan !== 'Lunas');
    const totalTertagihMenunggu = tagihanMenunggu.reduce((acc, t) => acc + t.nominal, 0);

    const { last_backup_date, ...pengaturan } = pengaturanDoc;

    const pengguna = userList.map((u) => ({
      id_pengguna: u.id_pengguna,
      username: u.username,
      nama_lengkap: u.nama_lengkap,
      peran: u.peran,
      aktif: u.aktif,
    }));

    return NextResponse.json({
      ringkasan: {
        totalKamar,
        kamarTerisi,
        kamarKosong,
        tagihanLunas,
        tagihanMenungguCount: tagihanMenunggu.length,
        totalTertagihMenunggu,
      },
      tarif: tarifList,
      pengaturan,
      pengguna,
      backups,
      lastBackupDate: last_backup_date,
    });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memuat data dashboard.');
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(['Pemilik']);
    const body = await req.json();
    const db = getAdminDb();

    if (body.action === 'update_hak_akses') {
      const patch = {
        id_pengaturan: 1,
        izinkan_pengelola_ubah_tarif: Boolean(body.izinkan_pengelola_ubah_tarif),
        izinkan_pengelola_tambah_penyewa: Boolean(body.izinkan_pengelola_tambah_penyewa),
        batasi_penghapusan_tagihan: Boolean(body.batasi_penghapusan_tagihan),
        id_pengguna: user.id_pengguna,
      };

      await db
        .collection(COLLECTIONS.pengaturan)
        .doc(PENGATURAN_DOC_ID)
        .set(patch, { merge: true });

      const pengaturanDoc = await getPengaturan();
      const { last_backup_date: _ignored, ...pengaturan } = pengaturanDoc;
      void _ignored;

      return NextResponse.json({ ok: true, pengaturan });
    }

    if (body.action === 'update_tarif') {
      const idTarif = Number(body.id_tarif);
      const nominal = Number(body.nominal);
      if (!Number.isInteger(idTarif) || idTarif < 1) {
        return NextResponse.json({ error: 'ID tarif tidak valid.' }, { status: 400 });
      }
      if (!Number.isFinite(nominal) || nominal <= 0) {
        return NextResponse.json({ error: 'Nominal tarif harus lebih dari 0.' }, { status: 400 });
      }

      const ref = db.collection(COLLECTIONS.tarif).doc(String(idTarif));
      const snap = await ref.get();
      if (!snap.exists) {
        return NextResponse.json({ error: 'Tarif tidak ditemukan.' }, { status: 404 });
      }
      await ref.update({ nominal });
      const tarif = await getCollectionDocs<Tarif>(COLLECTIONS.tarif, 'id_tarif');
      return NextResponse.json({ ok: true, tarif });
    }

    if (body.action === 'update_user_role') {
      const idPengguna = Number(body.id_pengguna);
      const { peran, aktif } = body;
      if (!Number.isInteger(idPengguna) || idPengguna < 1) {
        return NextResponse.json({ error: 'ID pengguna tidak valid.' }, { status: 400 });
      }
      if (peran !== undefined && !VALID_PERAN.includes(peran as Peran)) {
        return NextResponse.json({ error: 'Peran pengguna tidak valid.' }, { status: 400 });
      }

      const patch: Partial<Pengguna> = {};
      if (peran !== undefined) patch.peran = peran as Peran;
      if (typeof aktif === 'boolean') patch.aktif = aktif;

      const ref = db.collection(COLLECTIONS.users).doc(String(idPengguna));
      const snap = await ref.get();
      if (!snap.exists) {
        return NextResponse.json({ error: 'Pengguna tidak ditemukan.' }, { status: 404 });
      }
      await ref.update(patch);
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'create_user') {
      const { username, nama_lengkap, kataSandi, peran } = body;
      if (!username || !nama_lengkap || !kataSandi || !peran) {
        return NextResponse.json({ error: 'Semua field akun wajib diisi.' }, { status: 400 });
      }
      if (!VALID_PERAN.includes(peran as Peran)) {
        return NextResponse.json({ error: 'Peran pengguna tidak valid.' }, { status: 400 });
      }

      const usernameTrimmed = String(username).trim();
      const passwordHash = bcrypt.hashSync(String(kataSandi), 10);

      await db.runTransaction(async (tx) => {
        const [usersSnap, idAlloc] = await Promise.all([
          tx.get(db.collection(COLLECTIONS.users)),
          prepareNextId(tx, COLLECTIONS.users, 'id_pengguna'),
        ]);

        const exists = usersSnap.docs.some(
          (doc) =>
            String(doc.data()?.username || '').toLowerCase() === usernameTrimmed.toLowerCase()
        );
        if (exists) {
          throw new HttpError(400, 'Username sudah digunakan.');
        }

        const newUser: Pengguna = {
          id_pengguna: idAlloc.next,
          username: usernameTrimmed,
          nama_lengkap: String(nama_lengkap).trim(),
          kata_sandi_hash: passwordHash,
          peran: peran as Peran,
          aktif: true,
        };

        tx.set(db.collection(COLLECTIONS.users).doc(String(newUser.id_pengguna)), newUser);
        idAlloc.commit();
      });

      return NextResponse.json({ ok: true }, { status: 201 });
    }

    if (body.action === 'backup_now') {
      const { filename, lastBackupDate } = await createManualBackup(user.id_pengguna);
      const backups = await listBackups(5);
      return NextResponse.json({ ok: true, filename, lastBackupDate, backups });
    }

    return NextResponse.json({ error: 'Aksi tidak dikenal.' }, { status: 400 });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal menyimpan pengaturan.', {
      forbiddenMessage: 'Hanya Pemilik yang dapat mengubah pengaturan ini.',
    });
  }
}

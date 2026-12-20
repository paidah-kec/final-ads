import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import {
  COLLECTIONS,
  PENGATURAN_DOC_ID,
  getCollectionDocs,
  getPengaturan,
  prepareNextId,
} from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { HttpError, handleApiError } from '@/lib/apiError';
import { formatDateId, formatRupiah } from '@/lib/format';
import type {
  Kamar,
  Penyewa,
  Sewa,
  StatusTagihan,
  Tagihan,
  Tarif,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_STATUS_TAGIHAN: StatusTagihan[] = [
  'Terbit',
  'JatuhTempo',
  'Lunas',
  'Menunggak',
];

export async function GET() {
  try {
    await requireRole(['Pengelola', 'Pemilik']);

    const [tagihanList, sewaList, penyewaList, kamarList, tarifList, pengaturan] =
      await Promise.all([
        getCollectionDocs<Tagihan>(COLLECTIONS.tagihan, 'id_tagihan'),
        getCollectionDocs<Sewa>(COLLECTIONS.penyewaan, 'id_sewa'),
        getCollectionDocs<Penyewa>(COLLECTIONS.penyewa, 'id_penyewa'),
        getCollectionDocs<Kamar>(COLLECTIONS.kamar, 'id_kamar'),
        getCollectionDocs<Tarif>(COLLECTIONS.tarif, 'id_tarif'),
        getPengaturan(),
      ]);

    const sewaMap = new Map(sewaList.map((s) => [s.id_sewa, s]));
    const penyewaMap = new Map(penyewaList.map((p) => [p.id_penyewa, p]));
    const kamarMap = new Map(kamarList.map((k) => [k.id_kamar, k]));
    const tarifMap = new Map(tarifList.map((tr) => [tr.id_tarif, tr]));

    const tagihanLengkap = tagihanList.map((t) => {
      const sewa = sewaMap.get(t.id_sewa);
      const penyewa = sewa ? penyewaMap.get(sewa.id_penyewa) : undefined;
      const kamar = sewa ? kamarMap.get(sewa.id_kamar) : undefined;
      const tarif = sewa ? tarifMap.get(sewa.id_tarif) : undefined;

      const teksPengingat = `Halo Sdr/i ${penyewa?.nama || 'Penyewa'} (Kamar ${kamar?.no_kamar || '-'}), tagihan ${t.no_tagihan} sebesar ${formatRupiah(t.nominal)} jatuh tempo pada ${formatDateId(t.tgl_jatuh_tempo)}. Mohon konfirmasi ke Pengelola setelah melakukan pembayaran. Terima kasih.`;

      return {
        ...t,
        nama_penyewa: penyewa?.nama || '-',
        no_hp: penyewa?.no_hp || '-',
        no_kamar: kamar?.no_kamar || '-',
        periode: tarif?.periode || 'Bulan',
        teks_pengingat: teksPengingat,
      };
    });

    const sewaAktif = sewaList
      .filter((s) => s.status_sewa === 'Aktif')
      .map((s) => ({
        id_sewa: s.id_sewa,
        nama_penyewa: penyewaMap.get(s.id_penyewa)?.nama || '-',
        no_kamar: kamarMap.get(s.id_kamar)?.no_kamar || '-',
        nominal: tarifMap.get(s.id_tarif)?.nominal || 500000,
      }));

    return NextResponse.json({
      tagihan: tagihanLengkap,
      batas_hari_menunggak: pengaturan.batas_hari_menunggak,
      sewaAktif,
    });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memuat data tagihan.');
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(['Pengelola', 'Pemilik']);
    const body = await req.json();
    const db = getAdminDb();

    if (body.action === 'terbitkan') {
      const idSewa = Number(body.id_sewa);
      const tglJatuhTempo = body.tgl_jatuh_tempo ? String(body.tgl_jatuh_tempo).trim() : '';
      if (!Number.isInteger(idSewa) || idSewa < 1) {
        return NextResponse.json({ error: 'Sewa aktif wajib dipilih.' }, { status: 400 });
      }

      const newTagihan = await db.runTransaction(async (tx) => {
        const sewaRef = db.collection(COLLECTIONS.penyewaan).doc(String(idSewa));
        const sewaSnap = await tx.get(sewaRef);
        if (!sewaSnap.exists) {
          throw new HttpError(404, 'Sewa tidak ditemukan.');
        }

        const sewa = sewaSnap.data() as Sewa;
        const tarifRef = db.collection(COLLECTIONS.tarif).doc(String(sewa.id_tarif));
        const [tarifSnap, idAlloc] = await Promise.all([
          tx.get(tarifRef),
          prepareNextId(tx, COLLECTIONS.tagihan, 'id_tagihan'),
        ]);

        const tarif = tarifSnap.exists ? (tarifSnap.data() as Tarif) : undefined;
        const today = new Date().toISOString().slice(0, 10);

        const tagihan: Tagihan = {
          id_tagihan: idAlloc.next,
          no_tagihan: `TGH-${today.slice(0, 4)}-${String(idAlloc.next).padStart(2, '0')}`,
          id_sewa: sewa.id_sewa,
          tgl_terbit: today,
          tgl_jatuh_tempo: tglJatuhTempo || today,
          nominal: tarif?.nominal || 500000,
          status_tagihan: 'Terbit',
          sudah_diingatkan: false,
        };

        const tagihanRef = db.collection(COLLECTIONS.tagihan).doc(String(tagihan.id_tagihan));
        tx.set(tagihanRef, tagihan);
        idAlloc.commit();
        return tagihan;
      });

      return NextResponse.json({ tagihan: newTagihan }, { status: 201 });
    }

    if (body.action === 'ubah_status') {
      const idTagihan = Number(body.id_tagihan);
      const { status_tagihan, sudah_diingatkan } = body;

      if (!Number.isInteger(idTagihan) || idTagihan < 1) {
        return NextResponse.json({ error: 'ID tagihan tidak valid.' }, { status: 400 });
      }
      if (
        status_tagihan !== undefined &&
        !VALID_STATUS_TAGIHAN.includes(status_tagihan as StatusTagihan)
      ) {
        return NextResponse.json({ error: 'Status tagihan tidak valid.' }, { status: 400 });
      }
      if (status_tagihan === undefined && typeof sudah_diingatkan !== 'boolean') {
        return NextResponse.json(
          { error: 'Tidak ada perubahan status yang dikirim.' },
          { status: 400 }
        );
      }

      const updated = await db.runTransaction(async (tx) => {
        const ref = db.collection(COLLECTIONS.tagihan).doc(String(idTagihan));
        const snap = await tx.get(ref);
        if (!snap.exists) {
          throw new HttpError(404, 'Tagihan tidak ditemukan.');
        }

        const current = snap.data() as Tagihan;
        const patch: Partial<Tagihan> = {};
        if (status_tagihan !== undefined) {
          patch.status_tagihan = status_tagihan as StatusTagihan;
        }
        if (typeof sudah_diingatkan === 'boolean') {
          patch.sudah_diingatkan = sudah_diingatkan;
        }

        tx.update(ref, patch);
        return { ...current, ...patch };
      });

      return NextResponse.json({ ok: true, tagihan: updated });
    }

    if (body.action === 'ubah_batas') {
      if (user.peran !== 'Pemilik') {
        return NextResponse.json(
          { error: 'Hanya Pemilik yang dapat mengubah batas hari menunggak.' },
          { status: 403 }
        );
      }

      const batas = Number(body.batas_hari_menunggak);
      if (!Number.isFinite(batas) || !Number.isInteger(batas) || batas < 1) {
        return NextResponse.json(
          { error: 'Batas hari menunggak harus berupa bilangan bulat minimal 1 hari.' },
          { status: 400 }
        );
      }

      await db
        .collection(COLLECTIONS.pengaturan)
        .doc(PENGATURAN_DOC_ID)
        .set(
          {
            id_pengaturan: 1,
            batas_hari_menunggak: batas,
            id_pengguna: user.id_pengguna,
          },
          { merge: true }
        );

      return NextResponse.json({ ok: true, batas_hari_menunggak: batas });
    }

    return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memproses tagihan.');
  }
}

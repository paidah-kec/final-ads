import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { COLLECTIONS, getCollectionDocs, prepareNextId } from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { HttpError, handleApiError } from '@/lib/apiError';
import { addPeriodToDate, diffDays } from '@/lib/format';
import type {
  Kamar,
  Penyewa,
  PindahKamar,
  Sewa,
  Tagihan,
  Tarif,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireRole(['Pengelola', 'Pemilik']);

    const [sewaList, penyewaList, kamarList, tarifList, pindahList, tagihanList] =
      await Promise.all([
        getCollectionDocs<Sewa>(COLLECTIONS.penyewaan, 'id_sewa'),
        getCollectionDocs<Penyewa>(COLLECTIONS.penyewa, 'id_penyewa'),
        getCollectionDocs<Kamar>(COLLECTIONS.kamar, 'id_kamar'),
        getCollectionDocs<Tarif>(COLLECTIONS.tarif, 'id_tarif'),
        getCollectionDocs<PindahKamar>(COLLECTIONS.pindah_kamar, 'id_pindah'),
        getCollectionDocs<Tagihan>(COLLECTIONS.tagihan, 'id_tagihan'),
      ]);

    const penyewaMap = new Map(penyewaList.map((p) => [p.id_penyewa, p]));
    const kamarMap = new Map(kamarList.map((k) => [k.id_kamar, k]));
    const tarifMap = new Map(tarifList.map((t) => [t.id_tarif, t]));

    const sewaLengkap = sewaList.map((s) => {
      const penyewa = penyewaMap.get(s.id_penyewa);
      const kamar = kamarMap.get(s.id_kamar);
      const tarif = tarifMap.get(s.id_tarif);
      const riwayatPindah = pindahList
        .filter((pk) => pk.id_sewa === s.id_sewa)
        .map((pk) => ({
          ...pk,
          no_kamar_asal: kamarMap.get(pk.id_kamar_asal)?.no_kamar || '-',
          no_kamar_tujuan: kamarMap.get(pk.id_kamar_tujuan)?.no_kamar || '-',
        }));
      const tagihanBelumLunas = tagihanList.filter(
        (t) => t.id_sewa === s.id_sewa && t.status_tagihan !== 'Lunas'
      ).length;

      return {
        ...s,
        nama_penyewa: penyewa?.nama || '-',
        no_hp: penyewa?.no_hp || '-',
        no_kamar: kamar?.no_kamar || '-',
        periode: tarif?.periode || 'Bulan',
        nominal_tarif: tarif?.nominal || 0,
        riwayat_pindah: riwayatPindah,
        tagihan_belum_lunas: tagihanBelumLunas,
      };
    });

    return NextResponse.json({
      sewa: sewaLengkap,
      kamarKosong: kamarList.filter((k) => k.status_kamar === 'Kosong'),
      penyewa: penyewaList,
      tarif: tarifList,
    });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memuat data penyewaan.');
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(['Pengelola', 'Pemilik']);
    const body = await req.json();
    const db = getAdminDb();

    if (body.action === 'catat_sewa') {
      const idPenyewa = Number(body.id_penyewa);
      const idKamar = Number(body.id_kamar);
      const idTarif = Number(body.id_tarif);
      const tglMulai = body.tgl_mulai ? String(body.tgl_mulai).trim() : '';

      if (!idPenyewa || !idKamar || !idTarif || !tglMulai) {
        return NextResponse.json({ error: 'Semua data sewa wajib diisi.' }, { status: 400 });
      }

      const result = await db.runTransaction(async (tx) => {
        const penyewaRef = db.collection(COLLECTIONS.penyewa).doc(String(idPenyewa));
        const kamarRef = db.collection(COLLECTIONS.kamar).doc(String(idKamar));
        const tarifRef = db.collection(COLLECTIONS.tarif).doc(String(idTarif));

        const [penyewaSnap, kamarSnap, tarifSnap, sewaIdAlloc, tagihanIdAlloc] =
          await Promise.all([
            tx.get(penyewaRef),
            tx.get(kamarRef),
            tx.get(tarifRef),
            prepareNextId(tx, COLLECTIONS.penyewaan, 'id_sewa'),
            prepareNextId(tx, COLLECTIONS.tagihan, 'id_tagihan'),
          ]);

        if (!penyewaSnap.exists) {
          throw new HttpError(404, 'Penyewa tidak ditemukan.');
        }

        const kamar = kamarSnap.exists ? (kamarSnap.data() as Kamar) : null;
        if (!kamar || kamar.status_kamar !== 'Kosong') {
          throw new HttpError(
            400,
            'Kamar sudah terisi atau tidak ditemukan. Pilih kamar lain yang kosong.'
          );
        }

        if (!tarifSnap.exists) {
          throw new HttpError(404, 'Tarif tidak ditemukan.');
        }

        const tarif = tarifSnap.data() as Tarif;
        const tglBerakhir = addPeriodToDate(tglMulai, tarif.periode);

        const newSewa: Sewa = {
          id_sewa: sewaIdAlloc.next,
          id_penyewa: idPenyewa,
          id_kamar: idKamar,
          id_tarif: idTarif,
          tgl_mulai: tglMulai,
          tgl_berakhir: tglBerakhir,
          status_sewa: 'Aktif',
          tgl_keluar: null,
          keputusan_sisa_sewa: null,
          catatan_keputusan: null,
        };

        // UC-08: Auto-publish tagihan with status Terbit
        const jatuhTempoDate = new Date(tglMulai + 'T00:00:00');
        jatuhTempoDate.setDate(jatuhTempoDate.getDate() + 7);
        const newTagihan: Tagihan = {
          id_tagihan: tagihanIdAlloc.next,
          no_tagihan: `TGH-${tglMulai.slice(0, 4)}-${String(tagihanIdAlloc.next).padStart(2, '0')}`,
          id_sewa: newSewa.id_sewa,
          tgl_terbit: tglMulai,
          tgl_jatuh_tempo: jatuhTempoDate.toISOString().slice(0, 10),
          nominal: tarif.nominal,
          status_tagihan: 'Terbit',
          sudah_diingatkan: false,
        };

        tx.update(kamarRef, { status_kamar: 'Terisi' });
        tx.set(db.collection(COLLECTIONS.penyewaan).doc(String(newSewa.id_sewa)), newSewa);
        tx.set(db.collection(COLLECTIONS.tagihan).doc(String(newTagihan.id_tagihan)), newTagihan);
        sewaIdAlloc.commit();
        tagihanIdAlloc.commit();

        return { sewa: newSewa, tagihan: newTagihan };
      });

      return NextResponse.json(result, { status: 201 });
    }

    if (body.action === 'pindah_kamar') {
      const idSewa = Number(body.id_sewa);
      const idKamarTujuan = Number(body.id_kamar_tujuan);
      const tglPindah = body.tgl_pindah
        ? String(body.tgl_pindah).trim()
        : new Date().toISOString().slice(0, 10);

      if (!idSewa || !idKamarTujuan) {
        return NextResponse.json(
          { error: 'Sewa aktif dan kamar tujuan wajib dipilih.' },
          { status: 400 }
        );
      }

      const pindah = await db.runTransaction(async (tx) => {
        const sewaRef = db.collection(COLLECTIONS.penyewaan).doc(String(idSewa));
        const kamarTujuanRef = db.collection(COLLECTIONS.kamar).doc(String(idKamarTujuan));

        const [sewaSnap, kamarTujuanSnap, pindahIdAlloc] = await Promise.all([
          tx.get(sewaRef),
          tx.get(kamarTujuanRef),
          prepareNextId(tx, COLLECTIONS.pindah_kamar, 'id_pindah'),
        ]);

        if (!sewaSnap.exists) {
          throw new HttpError(404, 'Sewa aktif tidak ditemukan.');
        }

        const sewa = sewaSnap.data() as Sewa;
        if (sewa.status_sewa !== 'Aktif') {
          throw new HttpError(404, 'Sewa aktif tidak ditemukan.');
        }
        if (sewa.id_kamar === idKamarTujuan) {
          throw new HttpError(400, 'Kamar tujuan tidak boleh sama dengan kamar asal.');
        }

        const kamarTujuan = kamarTujuanSnap.exists ? (kamarTujuanSnap.data() as Kamar) : null;
        if (!kamarTujuan || kamarTujuan.status_kamar !== 'Kosong') {
          throw new HttpError(400, 'Kamar tujuan harus berstatus Kosong (AB-06).');
        }

        const kamarAsalRef = db.collection(COLLECTIONS.kamar).doc(String(sewa.id_kamar));
        const kamarAsalSnap = await tx.get(kamarAsalRef);

        const newPindah: PindahKamar = {
          id_pindah: pindahIdAlloc.next,
          id_sewa: sewa.id_sewa,
          id_kamar_asal: sewa.id_kamar,
          id_kamar_tujuan: kamarTujuan.id_kamar,
          id_pengguna: user.id_pengguna,
          tgl_pindah: tglPindah,
        };

        if (kamarAsalSnap.exists) {
          tx.update(kamarAsalRef, { status_kamar: 'Kosong' });
        }
        tx.update(kamarTujuanRef, { status_kamar: 'Terisi' });
        tx.update(sewaRef, { id_kamar: kamarTujuan.id_kamar });
        tx.set(db.collection(COLLECTIONS.pindah_kamar).doc(String(newPindah.id_pindah)), newPindah);
        pindahIdAlloc.commit();

        return newPindah;
      });

      return NextResponse.json({ ok: true, pindah });
    }

    if (body.action === 'akhiri_sewa') {
      const idSewa = Number(body.id_sewa);
      const tglKeluar = body.tgl_keluar ? String(body.tgl_keluar).trim() : '';
      const keputusanSisaSewa = body.keputusan_sisa_sewa
        ? String(body.keputusan_sisa_sewa)
        : 'Tidak Ada Pengembalian (AB-07)';
      const catatanKeputusan = body.catatan_keputusan ? String(body.catatan_keputusan) : '';

      if (!idSewa) {
        return NextResponse.json({ error: 'Sewa aktif wajib dipilih.' }, { status: 400 });
      }
      if (!tglKeluar) {
        return NextResponse.json({ error: 'Tanggal keluar wajib diisi.' }, { status: 400 });
      }

      const result = await db.runTransaction(async (tx) => {
        const sewaRef = db.collection(COLLECTIONS.penyewaan).doc(String(idSewa));
        const sewaSnap = await tx.get(sewaRef);
        if (!sewaSnap.exists) {
          throw new HttpError(404, 'Sewa aktif tidak ditemukan.');
        }

        const sewa = sewaSnap.data() as Sewa;
        if (sewa.status_sewa !== 'Aktif') {
          throw new HttpError(404, 'Sewa aktif tidak ditemukan.');
        }

        const kamarRef = db.collection(COLLECTIONS.kamar).doc(String(sewa.id_kamar));
        const kamarSnap = await tx.get(kamarRef);

        const sisaHari = Math.max(0, diffDays(tglKeluar, sewa.tgl_berakhir));
        const patch: Partial<Sewa> = {
          tgl_keluar: tglKeluar,
          status_sewa: 'BerakhirLebihAwal',
          keputusan_sisa_sewa: keputusanSisaSewa,
          catatan_keputusan: catatanKeputusan,
        };

        tx.update(sewaRef, patch);
        if (kamarSnap.exists) {
          tx.update(kamarRef, { status_kamar: 'Kosong' });
        }

        return { sisaHari, sewa: { ...sewa, ...patch } };
      });

      return NextResponse.json({ ok: true, ...result });
    }

    return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memproses data sewa.');
  }
}

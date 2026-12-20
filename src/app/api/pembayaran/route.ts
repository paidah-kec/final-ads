import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { COLLECTIONS, getCollectionDocs, prepareNextId } from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { HttpError, handleApiError } from '@/lib/apiError';
import type {
  Kamar,
  Pembayaran,
  Penyewa,
  Sewa,
  StatusTagihan,
  Tagihan,
  Tarif,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await requireRole(['Pengelola', 'Pemilik', 'Penyewa']);

    const [tagihanList, pembayaranList, sewaList, penyewaList, kamarList, tarifList] =
      await Promise.all([
        getCollectionDocs<Tagihan>(COLLECTIONS.tagihan, 'id_tagihan'),
        getCollectionDocs<Pembayaran>(COLLECTIONS.pembayaran, 'id_pembayaran'),
        getCollectionDocs<Sewa>(COLLECTIONS.penyewaan, 'id_sewa'),
        getCollectionDocs<Penyewa>(COLLECTIONS.penyewa, 'id_penyewa'),
        getCollectionDocs<Kamar>(COLLECTIONS.kamar, 'id_kamar'),
        getCollectionDocs<Tarif>(COLLECTIONS.tarif, 'id_tarif'),
      ]);

    const sewaMap = new Map(sewaList.map((s) => [s.id_sewa, s]));
    const penyewaMap = new Map(penyewaList.map((p) => [p.id_penyewa, p]));
    const kamarMap = new Map(kamarList.map((k) => [k.id_kamar, k]));
    const tarifMap = new Map(tarifList.map((tr) => [tr.id_tarif, tr]));

    if (user.peran === 'Penyewa') {
      // KNF-02 & KF-11: Penyewa hanya dapat melihat tagihan dan riwayat miliknya sendiri
      const mySewaIds = new Set(
        sewaList
          .filter((s) => s.id_penyewa === user.id_penyewa)
          .map((s) => s.id_sewa)
      );

      const myTagihan = tagihanList
        .filter((t) => mySewaIds.has(t.id_sewa))
        .map((t) => {
          const sewa = sewaMap.get(t.id_sewa);
          const kamar = sewa ? kamarMap.get(sewa.id_kamar) : undefined;
          const tarif = sewa ? tarifMap.get(sewa.id_tarif) : undefined;
          return {
            ...t,
            no_kamar: kamar?.no_kamar || '-',
            periode: tarif?.periode || 'Bulan',
          };
        });

      const myTagihanMap = new Map(myTagihan.map((t) => [t.id_tagihan, t]));
      const myPembayaran = pembayaranList
        .filter((p) => myTagihanMap.has(p.id_tagihan))
        .map((p) => ({
          ...p,
          no_tagihan: myTagihanMap.get(p.id_tagihan)?.no_tagihan || '-',
        }));

      return NextResponse.json({
        tagihan: myTagihan,
        pembayaran: myPembayaran,
      });
    }

    // Pengelola & Pemilik
    const tagihan = tagihanList.map((t) => {
      const sewa = sewaMap.get(t.id_sewa);
      const penyewa = sewa ? penyewaMap.get(sewa.id_penyewa) : undefined;
      const kamar = sewa ? kamarMap.get(sewa.id_kamar) : undefined;
      return {
        ...t,
        nama_penyewa: penyewa?.nama || '-',
        no_kamar: kamar?.no_kamar || '-',
      };
    });

    const tagihanMap = new Map(tagihan.map((t) => [t.id_tagihan, t]));
    const pembayaran = pembayaranList.map((p) => {
      const t = tagihanMap.get(p.id_tagihan);
      return {
        ...p,
        no_tagihan: t?.no_tagihan || '-',
        nama_penyewa: t?.nama_penyewa || '-',
        no_kamar: t?.no_kamar || '-',
      };
    });

    return NextResponse.json({ tagihan, pembayaran });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memuat data pembayaran.');
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(['Pengelola', 'Pemilik']);
    const body = await req.json();
    const { id_tagihan, tgl_bayar, jumlah_bayar, metode, bukti_bayar } = body;

    if (!id_tagihan || !tgl_bayar || !jumlah_bayar || !metode) {
      return NextResponse.json(
        { error: 'Tagihan, tanggal bayar, jumlah, dan metode wajib diisi.' },
        { status: 400 }
      );
    }

    const idTagihanNum = Number(id_tagihan);
    const jumlah = Number(jumlah_bayar);
    if (!Number.isInteger(idTagihanNum) || idTagihanNum < 1) {
      return NextResponse.json({ error: 'ID tagihan tidak valid.' }, { status: 400 });
    }
    if (!Number.isFinite(jumlah) || jumlah <= 0) {
      return NextResponse.json({ error: 'Jumlah pembayaran harus lebih dari 0.' }, { status: 400 });
    }
    if (metode !== 'Tunai' && metode !== 'Transfer') {
      return NextResponse.json({ error: 'Metode pembayaran tidak valid.' }, { status: 400 });
    }
    if (metode === 'Transfer' && (!bukti_bayar || String(bukti_bayar).trim() === '')) {
      return NextResponse.json(
        { error: 'Bukti pembayaran wajib dilampirkan untuk metode Transfer.' },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const result = await db.runTransaction(async (tx) => {
      const tagihanRef = db.collection(COLLECTIONS.tagihan).doc(String(idTagihanNum));
      const [tagihanSnap, idAlloc] = await Promise.all([
        tx.get(tagihanRef),
        prepareNextId(tx, COLLECTIONS.pembayaran, 'id_pembayaran'),
      ]);

      if (!tagihanSnap.exists) {
        throw new HttpError(404, 'Tagihan tidak ditemukan.');
      }

      const tagihan = tagihanSnap.data() as Tagihan;
      // UC-11 3a: Cegah pembayaran ganda pada tagihan yang sudah Lunas
      if (tagihan.status_tagihan === 'Lunas') {
        throw new HttpError(
          400,
          'Tagihan ini sudah berstatus Lunas dan tidak dapat dicatat ulang.'
        );
      }

      const newPembayaran: Pembayaran = {
        id_pembayaran: idAlloc.next,
        id_tagihan: tagihan.id_tagihan,
        id_pengguna: user.id_pengguna,
        tgl_bayar: String(tgl_bayar).trim(),
        jumlah_bayar: jumlah,
        metode: metode === 'Transfer' ? 'Transfer' : 'Tunai',
        bukti_bayar: bukti_bayar ? String(bukti_bayar).trim() : null,
      };

      const pembayaranRef = db
        .collection(COLLECTIONS.pembayaran)
        .doc(String(newPembayaran.id_pembayaran));
      tx.set(pembayaranRef, newPembayaran);

      // UC-11 6a: Jika jumlah kurang dari nominal, status tidak berubah menjadi Lunas
      let isLunas = false;
      let statusTagihan: StatusTagihan = tagihan.status_tagihan;
      if (jumlah >= tagihan.nominal) {
        statusTagihan = 'Lunas';
        isLunas = true;
        tx.update(tagihanRef, { status_tagihan: 'Lunas' });
      }

      idAlloc.commit();
      return { isLunas, pembayaran: newPembayaran, status_tagihan: statusTagihan };
    });

    return NextResponse.json(
      {
        ok: true,
        ...result,
      },
      { status: 201 }
    );
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal mencatat pembayaran.');
  }
}

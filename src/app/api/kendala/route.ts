import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { COLLECTIONS, getCollectionDocs, prepareNextId } from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { HttpError, handleApiError } from '@/lib/apiError';
import type {
  Kamar,
  KendalaFasilitas,
  Penyewa,
  Sewa,
  StatusKendala,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_STATUS_KENDALA: StatusKendala[] = ['Baru', 'Diproses', 'Selesai'];

export async function GET() {
  try {
    const user = await requireRole(['Penyewa', 'Pengelola', 'Pemilik']);

    const [kendalaList, penyewaList, sewaList, kamarList] = await Promise.all([
      getCollectionDocs<KendalaFasilitas>(COLLECTIONS.kendala, 'id_kendala'),
      getCollectionDocs<Penyewa>(COLLECTIONS.penyewa, 'id_penyewa'),
      getCollectionDocs<Sewa>(COLLECTIONS.penyewaan, 'id_sewa'),
      getCollectionDocs<Kamar>(COLLECTIONS.kamar, 'id_kamar'),
    ]);

    const filtered =
      user.peran === 'Penyewa'
        ? kendalaList.filter((k) => k.id_penyewa === user.id_penyewa)
        : kendalaList;

    const penyewaMap = new Map(penyewaList.map((p) => [p.id_penyewa, p]));
    const kamarMap = new Map(kamarList.map((k) => [k.id_kamar, k]));

    const enriched = filtered.map((k) => {
      const penyewa = penyewaMap.get(k.id_penyewa);
      const sewaAktif = sewaList.find(
        (s) => s.id_penyewa === k.id_penyewa && s.status_sewa === 'Aktif'
      );
      const kamar = sewaAktif ? kamarMap.get(sewaAktif.id_kamar) : undefined;
      return {
        ...k,
        nama_penyewa: penyewa?.nama || '-',
        no_kamar: kamar?.no_kamar || '-',
      };
    });

    return NextResponse.json({ kendala: enriched });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memuat laporan kendala.');
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(['Penyewa']);
    const body = await req.json();
    const { judul, kategori_fasilitas, deskripsi } = body;

    if (!judul || !deskripsi) {
      return NextResponse.json(
        { error: 'Judul dan deskripsi kendala wajib diisi.' },
        { status: 400 }
      );
    }
    if (!user.id_penyewa) {
      return NextResponse.json(
        { error: 'Akun penyewa tidak terhubung dengan data penyewa.' },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const newKendala = await db.runTransaction(async (tx) => {
      const idAlloc = await prepareNextId(tx, COLLECTIONS.kendala, 'id_kendala');
      const kendala: KendalaFasilitas = {
        id_kendala: idAlloc.next,
        id_penyewa: user.id_penyewa as number,
        judul: String(judul).trim(),
        kategori_fasilitas: kategori_fasilitas ? String(kategori_fasilitas).trim() : 'WC umum',
        deskripsi: String(deskripsi).trim(),
        tgl_lapor: new Date().toISOString().slice(0, 10),
        status_penanganan: 'Baru',
      };

      tx.set(db.collection(COLLECTIONS.kendala).doc(String(kendala.id_kendala)), kendala);
      idAlloc.commit();
      return kendala;
    });

    return NextResponse.json({ kendala: newKendala }, { status: 201 });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal mengirim laporan kendala.', {
      forbiddenMessage: 'Hanya Penyewa yang dapat mengirim laporan kendala.',
    });
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireRole(['Pengelola', 'Pemilik']);
    const body = await req.json();
    const idKendala = Number(body.id_kendala);
    const { status_penanganan } = body;

    if (!Number.isInteger(idKendala) || idKendala < 1) {
      return NextResponse.json({ error: 'ID kendala tidak valid.' }, { status: 400 });
    }
    if (!VALID_STATUS_KENDALA.includes(status_penanganan as StatusKendala)) {
      return NextResponse.json({ error: 'Status penanganan tidak valid.' }, { status: 400 });
    }

    const db = getAdminDb();
    const updated = await db.runTransaction(async (tx) => {
      const ref = db.collection(COLLECTIONS.kendala).doc(String(idKendala));
      const snap = await tx.get(ref);
      if (!snap.exists) {
        throw new HttpError(404, 'Laporan kendala tidak ditemukan.');
      }

      const current = snap.data() as KendalaFasilitas;
      const patch: Partial<KendalaFasilitas> = {
        status_penanganan: status_penanganan as StatusKendala,
      };
      tx.update(ref, patch);
      return { ...current, ...patch };
    });

    return NextResponse.json({ ok: true, kendala: updated });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memperbarui status kendala.');
  }
}

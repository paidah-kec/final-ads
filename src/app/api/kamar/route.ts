import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { COLLECTIONS, getCollectionDocs, prepareNextId } from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { HttpError, handleApiError } from '@/lib/apiError';
import type { Kamar, Tarif } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireRole(['Pemilik', 'Pengelola']);
    const [kamar, tarif] = await Promise.all([
      getCollectionDocs<Kamar>(COLLECTIONS.kamar, 'id_kamar'),
      getCollectionDocs<Tarif>(COLLECTIONS.tarif, 'id_tarif'),
    ]);

    return NextResponse.json({ kamar, tarif });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memuat data kamar.');
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireRole(['Pengelola', 'Pemilik']);
    const body = await req.json();
    const { no_kamar, ukuran, fasilitas, status_kamar } = body;

    if (!no_kamar || !ukuran || !fasilitas) {
      return NextResponse.json(
        { error: 'Nomor kamar, ukuran, dan fasilitas wajib diisi.' },
        { status: 400 }
      );
    }

    const noKamarTrimmed = String(no_kamar).trim();
    const db = getAdminDb();

    const newKamar = await db.runTransaction(async (tx) => {
      const allKamarRef = db.collection(COLLECTIONS.kamar);
      const [allKamarSnap, idAlloc] = await Promise.all([
        tx.get(allKamarRef),
        prepareNextId(tx, COLLECTIONS.kamar, 'id_kamar'),
      ]);

      const duplicate = allKamarSnap.docs.some(
        (doc) =>
          String(doc.data()?.no_kamar || '').toLowerCase() === noKamarTrimmed.toLowerCase()
      );
      if (duplicate) {
        throw new HttpError(400, 'Nomor kamar sudah terdaftar.');
      }

      const kamar: Kamar = {
        id_kamar: idAlloc.next,
        no_kamar: noKamarTrimmed,
        ukuran: String(ukuran).trim(),
        fasilitas: String(fasilitas).trim(),
        status_kamar: status_kamar === 'Terisi' ? 'Terisi' : 'Kosong',
      };

      tx.set(db.collection(COLLECTIONS.kamar).doc(String(kamar.id_kamar)), kamar);
      idAlloc.commit();
      return kamar;
    });

    return NextResponse.json({ kamar: newKamar }, { status: 201 });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal menambah kamar.');
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireRole(['Pengelola', 'Pemilik']);
    const body = await req.json();
    const { id_kamar, no_kamar, ukuran, fasilitas, status_kamar } = body;
    const idKamarNum = Number(id_kamar);

    if (!Number.isInteger(idKamarNum) || idKamarNum < 1) {
      return NextResponse.json({ error: 'ID kamar tidak valid.' }, { status: 400 });
    }

    const db = getAdminDb();
    const updated = await db.runTransaction(async (tx) => {
      const ref = db.collection(COLLECTIONS.kamar).doc(String(idKamarNum));
      const allKamarSnap = await tx.get(db.collection(COLLECTIONS.kamar));
      const currentDoc = allKamarSnap.docs.find((doc) => doc.id === String(idKamarNum));
      if (!currentDoc) {
        throw new HttpError(404, 'Kamar tidak ditemukan.');
      }

      const current = currentDoc.data() as Kamar;
      const patch: Partial<Kamar> = {};

      if (no_kamar) {
        const nextNo = String(no_kamar).trim();
        const duplicate = allKamarSnap.docs.some(
          (doc) =>
            doc.id !== String(idKamarNum) &&
            String(doc.data()?.no_kamar || '').toLowerCase() === nextNo.toLowerCase()
        );
        if (duplicate) {
          throw new HttpError(400, 'Nomor kamar sudah terdaftar.');
        }
        patch.no_kamar = nextNo;
      }
      if (ukuran) patch.ukuran = String(ukuran).trim();
      if (fasilitas) patch.fasilitas = String(fasilitas).trim();
      if (status_kamar === 'Kosong' || status_kamar === 'Terisi') {
        patch.status_kamar = status_kamar;
      }

      tx.update(ref, patch);
      return { ...current, ...patch };
    });

    return NextResponse.json({ kamar: updated });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memperbarui kamar.');
  }
}

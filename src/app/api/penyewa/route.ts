import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import {
  COLLECTIONS,
  getCollectionDocs,
  getPengaturan,
  prepareNextId,
} from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { HttpError, handleApiError } from '@/lib/apiError';
import type { Penyewa } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireRole(['Pengelola', 'Pemilik']);
    const penyewa = await getCollectionDocs<Penyewa>(COLLECTIONS.penyewa, 'id_penyewa');
    return NextResponse.json({ penyewa });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memuat data penyewa.');
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(['Pengelola', 'Pemilik']);

    if (user.peran === 'Pengelola') {
      const pengaturan = await getPengaturan();
      if (pengaturan.izinkan_pengelola_tambah_penyewa === false) {
        return NextResponse.json(
          { error: 'Pemilik saat ini menonaktifkan izin Pengelola untuk menambah data penyewa.' },
          { status: 403 }
        );
      }
    }

    const body = await req.json();
    const { nama, no_hp, identitas, alamat_asal, kontak_darurat } = body;

    if (!nama || !no_hp || !identitas) {
      return NextResponse.json(
        { error: 'Nama, nomor HP, dan nomor identitas (NIK/SIM) wajib diisi.' },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const newPenyewa = await db.runTransaction(async (tx) => {
      const idAlloc = await prepareNextId(tx, COLLECTIONS.penyewa, 'id_penyewa');
      const penyewa: Penyewa = {
        id_penyewa: idAlloc.next,
        id_pengguna: null,
        nama: String(nama).trim(),
        no_hp: String(no_hp).trim(),
        identitas: String(identitas).trim(),
        alamat_asal: alamat_asal ? String(alamat_asal).trim() : '',
        kontak_darurat: kontak_darurat ? String(kontak_darurat).trim() : '',
      };

      tx.set(db.collection(COLLECTIONS.penyewa).doc(String(penyewa.id_penyewa)), penyewa);
      idAlloc.commit();
      return penyewa;
    });

    return NextResponse.json({ penyewa: newPenyewa }, { status: 201 });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal menambah penyewa.');
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireRole(['Pengelola', 'Pemilik']);
    const body = await req.json();
    const { id_penyewa, nama, no_hp, identitas, alamat_asal, kontak_darurat } = body;
    const idPenyewaNum = Number(id_penyewa);

    if (!Number.isInteger(idPenyewaNum) || idPenyewaNum < 1) {
      return NextResponse.json({ error: 'ID penyewa tidak valid.' }, { status: 400 });
    }

    const db = getAdminDb();
    const updated = await db.runTransaction(async (tx) => {
      const ref = db.collection(COLLECTIONS.penyewa).doc(String(idPenyewaNum));
      const snap = await tx.get(ref);
      if (!snap.exists) {
        throw new HttpError(404, 'Penyewa tidak ditemukan.');
      }

      const current = snap.data() as Penyewa;
      const patch: Partial<Penyewa> = {};
      if (nama) patch.nama = String(nama).trim();
      if (no_hp) patch.no_hp = String(no_hp).trim();
      if (identitas) patch.identitas = String(identitas).trim();
      if (alamat_asal !== undefined) patch.alamat_asal = String(alamat_asal).trim();
      if (kontak_darurat !== undefined) patch.kontak_darurat = String(kontak_darurat).trim();

      tx.update(ref, patch);
      return { ...current, ...patch };
    });

    return NextResponse.json({ penyewa: updated });
  } catch (e: unknown) {
    return handleApiError(e, 'Gagal memperbarui penyewa.');
  }
}

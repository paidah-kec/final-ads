import type { Transaction } from 'firebase-admin/firestore';
import { getAdminDb } from './firebaseAdmin';
import {
  DatabaseSchema,
  Kamar,
  KendalaFasilitas,
  Pembayaran,
  Pengaturan,
  Pengguna,
  Penyewa,
  PindahKamar,
  Sewa,
  Tagihan,
  Tarif,
} from './types';

export const COLLECTIONS = {
  users: 'users',
  kamar: 'kamar',
  penyewa: 'penyewa',
  tarif: 'tarif',
  pengaturan: 'pengaturan',
  penyewaan: 'penyewaan',
  pindah_kamar: 'pindah_kamar',
  tagihan: 'tagihan',
  pembayaran: 'pembayaran',
  kendala: 'kendala',
  backups: 'backups',
  counters: 'counters',
} as const;

export const PENGATURAN_DOC_ID = 'default';

export const DEFAULT_PENGATURAN: Pengaturan & { last_backup_date?: string } = {
  id_pengaturan: 1,
  batas_hari_menunggak: 7,
  id_pengguna: 1,
  izinkan_pengelola_ubah_tarif: false,
  izinkan_pengelola_tambah_penyewa: true,
  batasi_penghapusan_tagihan: true,
};

function sortByNumericId<T>(items: T[], key: keyof T): T[] {
  return items.sort((a, b) => (Number(a[key]) || 0) - (Number(b[key]) || 0));
}

export async function getCollectionDocs<T>(
  collectionName: string,
  sortKey?: keyof T
): Promise<T[]> {
  const db = getAdminDb();
  const snap = await db.collection(collectionName).get();
  const items = snap.docs.map((doc) => doc.data() as T);
  return sortKey ? sortByNumericId(items, sortKey) : items;
}

export async function getPengaturan(): Promise<Pengaturan & { last_backup_date?: string }> {
  const db = getAdminDb();
  const doc = await db.collection(COLLECTIONS.pengaturan).doc(PENGATURAN_DOC_ID).get();
  if (!doc.exists) {
    return { ...DEFAULT_PENGATURAN };
  }
  return {
    ...DEFAULT_PENGATURAN,
    ...(doc.data() as Partial<Pengaturan & { last_backup_date?: string }>),
  };
}

export async function readAllCollections(): Promise<DatabaseSchema> {
  const [
    pengguna,
    kamar,
    penyewa,
    tarif,
    pengaturanDoc,
    sewa,
    pindah_kamar,
    tagihan,
    pembayaran,
    kendala_fasilitas,
  ] = await Promise.all([
    getCollectionDocs<Pengguna>(COLLECTIONS.users, 'id_pengguna'),
    getCollectionDocs<Kamar>(COLLECTIONS.kamar, 'id_kamar'),
    getCollectionDocs<Penyewa>(COLLECTIONS.penyewa, 'id_penyewa'),
    getCollectionDocs<Tarif>(COLLECTIONS.tarif, 'id_tarif'),
    getPengaturan(),
    getCollectionDocs<Sewa>(COLLECTIONS.penyewaan, 'id_sewa'),
    getCollectionDocs<PindahKamar>(COLLECTIONS.pindah_kamar, 'id_pindah'),
    getCollectionDocs<Tagihan>(COLLECTIONS.tagihan, 'id_tagihan'),
    getCollectionDocs<Pembayaran>(COLLECTIONS.pembayaran, 'id_pembayaran'),
    getCollectionDocs<KendalaFasilitas>(COLLECTIONS.kendala, 'id_kendala'),
  ]);

  const { last_backup_date, ...pengaturan } = pengaturanDoc;

  return {
    pengguna,
    kamar,
    penyewa,
    tarif,
    pengaturan: [pengaturan],
    sewa,
    pindah_kamar,
    tagihan,
    pembayaran,
    kendala_fasilitas,
    last_backup_date,
  };
}

/**
 * Call during the READ phase of a Firestore transaction (before any writes).
 * Reads counters/{collectionName} and falls back to the highest existing ID
 * if the counter doc has not been initialized yet.
 */
export async function prepareNextId(
  tx: Transaction,
  collectionName: string,
  idField: string
): Promise<{ next: number; commit: () => void }> {
  const db = getAdminDb();
  const counterRef = db.collection(COLLECTIONS.counters).doc(collectionName);
  const counterSnap = await tx.get(counterRef);

  let currentMax = 0;
  if (counterSnap.exists) {
    currentMax = Number(counterSnap.data()?.value) || 0;
  } else {
    const latestQuery = db
      .collection(collectionName)
      .orderBy(idField, 'desc')
      .limit(1);
    const latestSnap = await tx.get(latestQuery);
    if (!latestSnap.empty) {
      currentMax = Number(latestSnap.docs[0].data()?.[idField]) || 0;
    }
  }

  const next = currentMax + 1;
  return {
    next,
    commit: () => {
      tx.set(counterRef, { value: next, updated_at: new Date().toISOString() }, { merge: true });
    },
  };
}

export async function listBackups(limitCount = 5): Promise<string[]> {
  const db = getAdminDb();
  const snap = await db
    .collection(COLLECTIONS.backups)
    .orderBy('created_at', 'desc')
    .limit(limitCount)
    .get();
  return snap.docs.map((doc) => String(doc.data()?.filename || doc.id));
}

export async function createManualBackup(createdByUserId?: number): Promise<{
  filename: string;
  lastBackupDate: string;
}> {
  const db = getAdminDb();
  const snapshot = await readAllCollections();
  const now = new Date();
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const today = now.toISOString().slice(0, 10);
  const filename = `kos-nabila-manual-${stamp}.json`;

  const batch = db.batch();
  const backupRef = db.collection(COLLECTIONS.backups).doc(filename);
  batch.set(backupRef, {
    filename,
    type: 'manual',
    created_at: now.toISOString(),
    created_by: createdByUserId ?? null,
    summary: {
      total_kamar: snapshot.kamar.length,
      total_penyewa: snapshot.penyewa.length,
      total_penyewaan: snapshot.sewa.length,
      total_tagihan: snapshot.tagihan.length,
      total_pembayaran: snapshot.pembayaran.length,
      total_kendala: snapshot.kendala_fasilitas.length,
    },
    data: snapshot,
  });

  const pengaturanRef = db.collection(COLLECTIONS.pengaturan).doc(PENGATURAN_DOC_ID);
  batch.set(pengaturanRef, { last_backup_date: today }, { merge: true });

  await batch.commit();
  return { filename, lastBackupDate: today };
}

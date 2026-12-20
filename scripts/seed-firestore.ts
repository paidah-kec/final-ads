import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { getAdminDb } from '../src/lib/firebaseAdmin';
import { COLLECTIONS, PENGATURAN_DOC_ID } from '../src/lib/db';
import type { DatabaseSchema } from '../src/lib/types';

// Prioritaskan .env.local, lalu fallback ke .env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

interface BatchOperation {
  collection: string;
  id: string;
  data: Record<string, unknown>;
}

function maxNumericId<T>(items: T[], key: keyof T): number {
  if (!Array.isArray(items) || items.length === 0) return 0;
  return Math.max(...items.map((item) => Number(item[key]) || 0));
}

async function commitInChunks(ops: BatchOperation[], chunkSize = 400): Promise<void> {
  const db = getAdminDb();
  for (let i = 0; i < ops.length; i += chunkSize) {
    const chunk = ops.slice(i, i + chunkSize);
    const batch = db.batch();
    for (const op of chunk) {
      const ref = db.collection(op.collection).doc(op.id);
      batch.set(ref, op.data, { merge: true });
    }
    await batch.commit();
  }
}

async function seedFirestore() {
  const jsonPath = path.resolve(process.cwd(), 'data', 'kos-nabila.json');
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`File seed tidak ditemukan: ${jsonPath}`);
  }

  const raw = fs.readFileSync(jsonPath, 'utf-8');
  const seed = JSON.parse(raw) as DatabaseSchema;

  const ops: BatchOperation[] = [];
  const counts: Record<string, number> = {};

  const pushItems = <T extends object>(
    collection: string,
    items: T[] | undefined,
    idKey: keyof T
  ) => {
    const list = Array.isArray(items) ? items : [];
    for (const item of list) {
      const docId = String(item[idKey]);
      ops.push({
        collection,
        id: docId,
        data: item as unknown as Record<string, unknown>,
      });
    }
    counts[collection] = list.length;
  };

  pushItems(COLLECTIONS.users, seed.pengguna, 'id_pengguna');
  pushItems(COLLECTIONS.kamar, seed.kamar, 'id_kamar');
  pushItems(COLLECTIONS.penyewa, seed.penyewa, 'id_penyewa');
  pushItems(COLLECTIONS.tarif, seed.tarif, 'id_tarif');
  pushItems(COLLECTIONS.penyewaan, seed.sewa, 'id_sewa');
  pushItems(COLLECTIONS.pindah_kamar, seed.pindah_kamar, 'id_pindah');
  pushItems(COLLECTIONS.tagihan, seed.tagihan, 'id_tagihan');
  pushItems(COLLECTIONS.pembayaran, seed.pembayaran, 'id_pembayaran');
  pushItems(COLLECTIONS.kendala, seed.kendala_fasilitas, 'id_kendala');

  const pengaturan = seed.pengaturan?.[0] || {
    id_pengaturan: 1,
    batas_hari_menunggak: 7,
    id_pengguna: 1,
    izinkan_pengelola_ubah_tarif: false,
    izinkan_pengelola_tambah_penyewa: true,
    batasi_penghapusan_tagihan: true,
  };

  ops.push({
    collection: COLLECTIONS.pengaturan,
    id: PENGATURAN_DOC_ID,
    data: {
      ...pengaturan,
      last_backup_date: seed.last_backup_date || new Date().toISOString().slice(0, 10),
    },
  });
  counts[COLLECTIONS.pengaturan] = 1;

  const seedBackupName = `kos-nabila-seed-${new Date().toISOString().slice(0, 10)}.json`;
  ops.push({
    collection: COLLECTIONS.backups,
    id: seedBackupName,
    data: {
      filename: seedBackupName,
      type: 'seed',
      created_at: new Date().toISOString(),
      created_by: 1,
      summary: {
        total_kamar: counts[COLLECTIONS.kamar],
        total_penyewa: counts[COLLECTIONS.penyewa],
        total_penyewaan: counts[COLLECTIONS.penyewaan],
        total_tagihan: counts[COLLECTIONS.tagihan],
        total_pembayaran: counts[COLLECTIONS.pembayaran],
        total_kendala: counts[COLLECTIONS.kendala],
      },
      data: seed,
    },
  });
  counts[COLLECTIONS.backups] = 1;

  const db = getAdminDb();
  const counterEntries = Object.entries(counts).filter(
    ([col]) => col !== COLLECTIONS.pengaturan && col !== COLLECTIONS.backups
  );
  const existingCounters = await Promise.all(
    counterEntries.map(async ([col]) => {
      const snap = await db.collection(COLLECTIONS.counters).doc(col).get();
      return [col, snap.exists ? Number(snap.data()?.value) || 0 : 0] as const;
    })
  );
  const existingCounterMap = new Map<string, number>(existingCounters);

  // Filter out the placeholder counter ops pushed in pushItems and replace with Math.max
  const filteredOps = ops.filter((op) => op.collection !== COLLECTIONS.counters);
  const seedCounterMax: Record<string, number> = {
    [COLLECTIONS.users]: maxNumericId(seed.pengguna, 'id_pengguna'),
    [COLLECTIONS.kamar]: maxNumericId(seed.kamar, 'id_kamar'),
    [COLLECTIONS.penyewa]: maxNumericId(seed.penyewa, 'id_penyewa'),
    [COLLECTIONS.tarif]: maxNumericId(seed.tarif, 'id_tarif'),
    [COLLECTIONS.penyewaan]: maxNumericId(seed.sewa, 'id_sewa'),
    [COLLECTIONS.pindah_kamar]: maxNumericId(seed.pindah_kamar, 'id_pindah'),
    [COLLECTIONS.tagihan]: maxNumericId(seed.tagihan, 'id_tagihan'),
    [COLLECTIONS.pembayaran]: maxNumericId(seed.pembayaran, 'id_pembayaran'),
    [COLLECTIONS.kendala]: maxNumericId(seed.kendala_fasilitas, 'id_kendala'),
  };

  for (const [col, seedMax] of Object.entries(seedCounterMax)) {
    const existingVal = existingCounterMap.get(col) || 0;
    filteredOps.push({
      collection: COLLECTIONS.counters,
      id: col,
      data: {
        value: Math.max(existingVal, seedMax),
        updated_at: new Date().toISOString(),
      },
    });
  }

  console.log(`Mulai mengimpor data Kos Nabila dari ${jsonPath} ke Cloud Firestore...`);
  await commitInChunks(filteredOps);

  console.log('Seed Firestore selesai! Ringkasan dokumen yang ditulis (merge):');
  for (const [col, count] of Object.entries(counts)) {
    console.log(`- ${col}: ${count} dokumen`);
  }
  console.log(`- ${COLLECTIONS.counters}: ${Object.keys(seedCounterMax).length} counter koleksi disinkronkan`);
}

seedFirestore()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Gagal melakukan seed Firestore:', err);
    process.exit(1);
  });

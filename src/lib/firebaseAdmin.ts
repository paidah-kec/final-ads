import { App, cert, getApps, initializeApp } from 'firebase-admin/app';
import { Firestore, getFirestore } from 'firebase-admin/firestore';

type FirebaseEnvKey =
  | 'FIREBASE_PROJECT_ID'
  | 'FIREBASE_CLIENT_EMAIL'
  | 'FIREBASE_PRIVATE_KEY';

function getRequiredEnv(name: FirebaseEnvKey): string {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(
      `Konfigurasi Firebase Admin belum lengkap: environment variable ${name} wajib diisi.`
    );
  }
  return value.trim();
}

function normalizePrivateKey(raw: string): string {
  // Handle keys pasted with surrounding quotes and escaped "\n" sequences (common on Vercel / .env)
  return raw.replace(/^['"]|['"]$/g, '').replace(/\\n/g, '\n');
}

export function getFirebaseAdminApp(): App {
  const existingApp = getApps()[0];
  if (existingApp) {
    return existingApp;
  }

  const projectId = getRequiredEnv('FIREBASE_PROJECT_ID');
  const clientEmail = getRequiredEnv('FIREBASE_CLIENT_EMAIL');
  const privateKey = normalizePrivateKey(getRequiredEnv('FIREBASE_PRIVATE_KEY'));

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
    projectId,
  });
}

let cachedDb: Firestore | null = null;

export function getAdminDb(): Firestore {
  if (cachedDb) {
    return cachedDb;
  }

  const app = getFirebaseAdminApp();
  const db = getFirestore(app);

  try {
    db.settings({ ignoreUndefinedProperties: true });
  } catch {
    // Firestore settings may already be locked after first use or during HMR.
  }

  cachedDb = db;
  return db;
}

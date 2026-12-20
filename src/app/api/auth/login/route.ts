import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { COLLECTIONS, getCollectionDocs } from '@/lib/db';
import {
  encodeSession,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '@/lib/auth';
import { handleApiError } from '@/lib/apiError';
import type { Pengguna, Penyewa } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { username, kataSandi } = await req.json();
    if (!username || !kataSandi) {
      return NextResponse.json(
        { error: 'Username dan kata sandi wajib diisi.' },
        { status: 400 }
      );
    }

    const normalizedUsername = String(username).trim().toLowerCase();
    const [users, penyewaList] = await Promise.all([
      getCollectionDocs<Pengguna>(COLLECTIONS.users, 'id_pengguna'),
      getCollectionDocs<Penyewa>(COLLECTIONS.penyewa, 'id_penyewa'),
    ]);

    const user = users.find((u) => u.username.toLowerCase() === normalizedUsername);

    if (!user || !user.aktif) {
      return NextResponse.json(
        {
          error:
            'Username atau kata sandi tidak sesuai. Periksa kembali kredensial Anda dan coba lagi.',
        },
        { status: 401 }
      );
    }

    const valid = bcrypt.compareSync(String(kataSandi), user.kata_sandi_hash);
    if (!valid) {
      return NextResponse.json(
        {
          error:
            'Username atau kata sandi tidak sesuai. Periksa kembali kredensial Anda dan coba lagi.',
        },
        { status: 401 }
      );
    }

    const penyewa = penyewaList.find((p) => p.id_pengguna === user.id_pengguna);
    const sessionUser = {
      id_pengguna: user.id_pengguna,
      username: user.username,
      nama_lengkap: user.nama_lengkap,
      peran: user.peran,
      id_penyewa: penyewa ? penyewa.id_penyewa : null,
    };

    const token = encodeSession(sessionUser);
    const res = NextResponse.json({ user: sessionUser });
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(60 * 60 * 24 * 7));
    return res;
  } catch (e: unknown) {
    return handleApiError(e, 'Terjadi kesalahan saat login.');
  }
}

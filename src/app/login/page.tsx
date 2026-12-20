'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Lock, Eye, EyeOff, ShieldCheck, Loader2 } from 'lucide-react';
import AlertBanner from '@/components/AlertBanner';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [kataSandi, setKataSandi] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, kataSandi }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login gagal.');
        setLoading(false);
        return;
      }
      if (data.user.peran === 'Penyewa') {
        router.replace('/tagihan-saya');
      } else {
        router.replace('/');
      }
    } catch {
      setError('Terjadi kesalahan koneksi.');
      setLoading(false);
    }
  };

  const fillDemo = (u: string) => {
    setUsername(u);
    setKataSandi('123456');
    setError('');
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between p-4 sm:p-6 overflow-hidden">
      {/* Decorative soft floating blobs (transform-only, reduced-motion safe) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-blush-200/75 blur-3xl animate-blob-a"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-28 -right-24 w-[28rem] h-[28rem] rounded-full bg-blush-300/45 blur-3xl animate-blob-b"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/3 right-1/4 w-64 h-64 rounded-full bg-peach-bg/80 blur-3xl animate-blob-a"
        style={{ animationDelay: '-5s' }}
      />

      <div className="relative z-10 max-w-md w-full mx-auto my-auto card-glass p-6 sm:p-9 animate-fade-up">
        <div className="flex items-start gap-3.5 mb-7">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blush-400 to-blush-600 text-white flex items-center justify-center shrink-0 shadow-btn-primary">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-ink-primary leading-snug tracking-tight">
              Sistem Penyewaan Kamar Kos Nabila
            </h1>
            <p className="text-[13px] text-ink-secondary mt-1">
              Silakan masuk menggunakan akun terdaftar untuk mengakses sistem.
            </p>
          </div>
        </div>

        {error && (
          <AlertBanner type="error" className="mb-5">
            {error}
          </AlertBanner>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: pemilik_nabila"
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={kataSandi}
                onChange={(e) => setKataSandi(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="input pr-12"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink-primary hover:bg-blush-100/70 transition-colors"
                aria-label="Tampilkan kata sandi"
              >
                {showPass ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full min-h-[46px] mt-1"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            <span>{loading ? 'Memproses...' : 'Masuk'}</span>
          </button>
        </form>

        <div className="mt-6 p-3.5 rounded-2xl bg-blush-50/90 border border-blush-200/80 flex items-start gap-2.5 text-[13px] text-ink-secondary">
          <div className="icon-chip w-7 h-7 rounded-xl mt-0.5">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <span className="leading-relaxed">
            Hak akses ditentukan otomatis berdasarkan akun pengguna:{' '}
            <strong className="text-ink-primary">Pemilik, Pengelola, atau Penyewa</strong>.
          </span>
        </div>

        <div className="mt-5 pt-5 border-t border-blush-200/75">
          <p className="text-xs font-semibold text-ink-secondary mb-2.5">
            Akun Demo (kata sandi: 123456):
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('pemilik_nabila')}
              className="btn-soft btn-sm min-h-[44px] sm:min-h-[38px] justify-center"
            >
              Pemilik
            </button>
            <button
              type="button"
              onClick={() => fillDemo('pengelola_nabila')}
              className="btn-soft btn-sm min-h-[44px] sm:min-h-[38px] justify-center"
            >
              Pengelola
            </button>
            <button
              type="button"
              onClick={() => fillDemo('budi_k01')}
              className="btn-soft btn-sm min-h-[44px] sm:min-h-[38px] justify-center"
            >
              Penyewa
            </button>
          </div>
        </div>
      </div>

      <footer className="relative z-10 text-center text-xs font-medium text-ink-secondary py-3">
        Kos Nabila · 12 Kamar (3 × 5 m) · Depan Kantor Lurah Samata
      </footer>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Lock, Eye, EyeOff, AlertCircle, ShieldCheck } from 'lucide-react';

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
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 p-4">
      <div className="max-w-md w-full mx-auto my-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">
              Sistem Penyewaan Kamar Kos Nabila
            </h1>
            <p className="text-xs text-slate-500">
              Silakan masuk menggunakan akun terdaftar untuk mengakses sistem.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: pemilik_nabila"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={kataSandi}
                onChange={(e) => setKataSandi(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full px-3 py-2 pr-10 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                aria-label="Tampilkan kata sandi"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Memproses...' : 'Masuk'}</span>
          </button>
        </form>

        <div className="mt-5 p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2 text-xs text-slate-600">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>
            Hak akses ditentukan otomatis berdasarkan akun pengguna:{' '}
            <strong>Pemilik, Pengelola, atau Penyewa</strong>.
          </span>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-200">
          <p className="text-[11px] font-semibold text-slate-500 mb-2">
            Akun Demo (kata sandi: 123456):
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('pemilik_nabila')}
              className="px-2 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 rounded-md font-medium text-slate-700"
            >
              Pemilik
            </button>
            <button
              type="button"
              onClick={() => fillDemo('pengelola_nabila')}
              className="px-2 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 rounded-md font-medium text-slate-700"
            >
              Pengelola
            </button>
            <button
              type="button"
              onClick={() => fillDemo('budi_k01')}
              className="px-2 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 rounded-md font-medium text-slate-700"
            >
              Penyewa
            </button>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-slate-400 py-2">
        Kos Nabila · 12 Kamar (3 × 5 m) · Depan Kantor Lurah Samata
      </footer>
    </div>
  );
}

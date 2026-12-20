'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/AppShell';
import { formatRupiah } from '@/lib/format';
import { BedDouble, CheckCircle2, DoorOpen, Shield, Database, Save, Tag } from 'lucide-react';
import { Pengaturan, Tarif, Peran } from '@/lib/types';
import StatCard from '@/components/StatCard';
import CountUp from '@/components/CountUp';
import AlertBanner from '@/components/AlertBanner';
import { SkeletonDashboard } from '@/components/Skeleton';

interface DashboardData {
  ringkasan: {
    totalKamar: number;
    kamarTerisi: number;
    kamarKosong: number;
    tagihanLunas: number;
    tagihanMenungguCount: number;
    totalTertagihMenunggu: number;
  };
  tarif: Tarif[];
  pengaturan: Pengaturan;
  pengguna: Array<{
    id_pengguna: number;
    username: string;
    nama_lengkap: string;
    peran: Peran;
    aktif: boolean;
  }>;
  backups: string[];
  lastBackupDate?: string;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [peran, setPeran] = useState<Peran>('Pengelola');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const router = useRouter();

  const loadData = async () => {
    try {
      const meRes = await fetch('/api/auth/me', { cache: 'no-store' });
      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData.user.peran === 'Penyewa') {
          router.replace('/tagihan-saya');
          return;
        }
        setPeran(meData.user.peran);
      }

      const res = await fetch('/api/hak-akses', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal memuat data dashboard (HTTP ${res.status}).`);
        return;
      }
      setData(json);
    } catch {
      setErr('Gagal terhubung ke server saat memuat dashboard.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const saveHakAkses = async () => {
    if (!data) return;
    setMsg('');
    setErr('');
    try {
      const res = await fetch('/api/hak-akses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          action: 'update_hak_akses',
          ...data.pengaturan,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) setErr(json?.error || `Gagal menyimpan hak akses (HTTP ${res.status}).`);
      else {
        setMsg('Pengaturan hak akses berhasil disimpan.');
        await loadData();
      }
    } catch {
      setErr('Terjadi kesalahan koneksi saat menyimpan hak akses.');
    }
  };

  const handleBackup = async () => {
    setMsg('');
    setErr('');
    try {
      const res = await fetch('/api/hak-akses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ action: 'backup_now' }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) setErr(json?.error || `Gagal membuat cadangan data (HTTP ${res.status}).`);
      else {
        setMsg(`Cadangan data berhasil dibuat di Firestore: ${json.filename}`);
        await loadData();
      }
    } catch {
      setErr('Terjadi kesalahan koneksi saat membuat cadangan data.');
    }
  };

  return (
    <AppShell
      title="Dashboard dan Hak Akses"
      subtitle="Ringkasan ketersediaan kamar, tagihan, tarif, dan kontrol peran sistem"
    >
      {msg && <AlertBanner type="success">{msg}</AlertBanner>}
      {err && <AlertBanner type="error">{err}</AlertBanner>}

      {!data ? (
        <SkeletonDashboard label="Memuat ringkasan..." />
      ) : (
        <div className="space-y-6">
          {/* Ringkasan Kamar */}
          <section className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3 gap-4">
            <StatCard
              label="Total Kamar"
              value={<CountUp value={data.ringkasan.totalKamar} />}
              subtitle="Ukuran standar: 3 × 5 meter"
              icon={<BedDouble className="w-6 h-6 sm:w-7 sm:h-7" />}
              tone="rose"
              delayMs={0}
            />

            <StatCard
              label="Kamar Terisi"
              value={<CountUp value={data.ringkasan.kamarTerisi} />}
              subtitle={`Hunian ${Math.round((data.ringkasan.kamarTerisi / Math.max(1, data.ringkasan.totalKamar)) * 100)}%`}
              icon={<CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7" />}
              tone="peach"
              delayMs={60}
            />

            <StatCard
              label="Kamar Kosong"
              value={<CountUp value={data.ringkasan.kamarKosong} />}
              subtitle="Siap untuk disewakan"
              icon={<DoorOpen className="w-6 h-6 sm:w-7 sm:h-7" />}
              tone="mint"
              delayMs={120}
            />
          </section>

          {/* Tarif & Tagihan + Hak Akses */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card card-hover p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '150ms' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="icon-chip w-9 h-9 rounded-xl">
                    <Tag className="w-4 h-4" />
                  </div>
                  <h2 className="text-[15px] font-bold text-ink-primary">
                    Ringkasan Tagihan & Skema Tarif
                  </h2>
                </div>
                <span className="badge-rose">Tanpa Deposit (AB-02)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                {data.tarif.map((t) => (
                  <div
                    key={t.id_tarif}
                    className="p-3.5 rounded-2xl bg-blush-50/90 border border-blush-200/80 transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-rose-xs"
                  >
                    <p className="text-xs font-medium text-ink-secondary">Tarif {t.periode}</p>
                    <p className="text-base font-extrabold text-ink-primary mt-1 nominal">
                      {formatRupiah(t.nominal)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-r from-blush-50 to-blush-100/70 border border-blush-200/80 text-[13px] text-ink-secondary flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span className="leading-relaxed">
                  Status Tagihan:{' '}
                  <strong className="text-mint-text">{data.ringkasan.tagihanLunas} Lunas</strong> ·{' '}
                  <strong className="text-peach-text">
                    {data.ringkasan.tagihanMenungguCount} Menunggu Pembayaran
                  </strong>
                </span>
                <span className="text-ink-primary nominal text-sm sm:text-base whitespace-nowrap">
                  Total Tertagih: {formatRupiah(data.ringkasan.totalTertagihMenunggu)}
                </span>
              </div>
            </div>

            <div className="card card-hover p-5 sm:p-6 animate-fade-up" style={{ animationDelay: '210ms' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="icon-chip w-9 h-9 rounded-xl">
                    <Shield className="w-4 h-4" />
                  </div>
                  <h2 className="text-[15px] font-bold text-ink-primary">Hak Akses Pemilik</h2>
                </div>
                <span className="badge-brand">Khusus Pemilik</span>
              </div>

              <div className="space-y-2.5">
                <label className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-blush-200/80 bg-white/75 transition-colors ${peran === 'Pemilik' ? 'hover:bg-blush-50/90 cursor-pointer' : 'opacity-80 cursor-not-allowed'}`}>
                  <span className="text-[13px] font-medium text-ink-primary">
                    Izinkan Pengelola ubah tarif sewa
                  </span>
                  <input
                    type="checkbox"
                    disabled={peran !== 'Pemilik'}
                    checked={Boolean(data.pengaturan.izinkan_pengelola_ubah_tarif)}
                    onChange={(e) =>
                      setData({
                        ...data,
                        pengaturan: { ...data.pengaturan, izinkan_pengelola_ubah_tarif: e.target.checked },
                      })
                    }
                    className="checkbox-rose"
                  />
                </label>

                <label className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-blush-200/80 bg-white/75 transition-colors ${peran === 'Pemilik' ? 'hover:bg-blush-50/90 cursor-pointer' : 'opacity-80 cursor-not-allowed'}`}>
                  <span className="text-[13px] font-medium text-ink-primary">
                    Izinkan Pengelola tambah data penyewa
                  </span>
                  <input
                    type="checkbox"
                    disabled={peran !== 'Pemilik'}
                    checked={Boolean(data.pengaturan.izinkan_pengelola_tambah_penyewa)}
                    onChange={(e) =>
                      setData({
                        ...data,
                        pengaturan: { ...data.pengaturan, izinkan_pengelola_tambah_penyewa: e.target.checked },
                      })
                    }
                    className="checkbox-rose"
                  />
                </label>

                <label className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-blush-200/80 bg-white/75 transition-colors ${peran === 'Pemilik' ? 'hover:bg-blush-50/90 cursor-pointer' : 'opacity-80 cursor-not-allowed'}`}>
                  <span className="text-[13px] font-medium text-ink-primary">
                    Batasi penghapusan data tagihan
                  </span>
                  <input
                    type="checkbox"
                    disabled={peran !== 'Pemilik'}
                    checked={Boolean(data.pengaturan.batasi_penghapusan_tagihan)}
                    onChange={(e) =>
                      setData({
                        ...data,
                        pengaturan: { ...data.pengaturan, batasi_penghapusan_tagihan: e.target.checked },
                      })
                    }
                    className="checkbox-rose"
                  />
                </label>
              </div>

              {peran === 'Pemilik' && (
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button onClick={saveHakAkses} className="btn-primary">
                    <Save className="w-4 h-4" />
                    <span>Simpan Hak Akses</span>
                  </button>
                  <button onClick={handleBackup} className="btn-mint">
                    <Database className="w-4 h-4" />
                    <span>Cadangkan Data Sekarang</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Daftar Pengguna */}
          <div className="card overflow-hidden animate-fade-up" style={{ animationDelay: '260ms' }}>
            <div className="card-header">
              <h2 className="text-[15px] font-bold text-ink-primary">Daftar Akun Pengguna Sistem</h2>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="mobile-card-list">
              {data.pengguna.map((u) => (
                <div key={u.id_pengguna} className="mobile-card-item">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-ink-primary text-sm">{u.nama_lengkap}</p>
                    <span className={u.aktif ? 'badge-mint' : 'badge-berry'}>
                      {u.aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-secondary">
                    <span className="font-mono text-ink-primary bg-blush-50 px-2 py-0.5 rounded-lg border border-blush-200/70">
                      {u.username}
                    </span>
                    <span>{u.peran}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block table-wrap">
              <table className="table-base">
                <thead className="table-head">
                  <tr>
                    <th className="table-th">Username</th>
                    <th className="table-th">Nama Lengkap</th>
                    <th className="table-th">Peran</th>
                    <th className="table-th">Status</th>
                  </tr>
                </thead>
                <tbody className="table-tbody">
                  {data.pengguna.map((u) => (
                    <tr key={u.id_pengguna} className="table-row">
                      <td className="table-td font-mono text-[13px] text-ink-secondary">{u.username}</td>
                      <td className="table-td font-semibold text-ink-primary">{u.nama_lengkap}</td>
                      <td className="table-td text-ink-secondary">{u.peran}</td>
                      <td className="table-td">
                        <span className={u.aktif ? 'badge-mint' : 'badge-berry'}>
                          {u.aktif ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { formatDateId, formatRupiah } from '@/lib/format';
import { TrendingUp, AlertCircle, Filter, Receipt } from 'lucide-react';
import AlertBanner from '@/components/AlertBanner';
import StatCard from '@/components/StatCard';
import CountUp from '@/components/CountUp';
import EmptyState from '@/components/EmptyState';

interface LaporanData {
  bulan: string;
  tahun: string;
  totalPendapatan: number;
  jumlahTransaksi: number;
  pendapatanList: Array<{
    id_pembayaran: number;
    tgl_bayar: string;
    nama_penyewa: string;
    no_kamar: string;
    periode: string;
    metode: string;
    jumlah_bayar: number;
  }>;
  totalTunggakan: number;
  jumlahTunggakan: number;
  daftarTunggakan: Array<{
    id_tagihan: number;
    no_tagihan: string;
    nama_penyewa: string;
    no_kamar: string;
    tgl_jatuh_tempo: string;
    nominal: number;
    status_tagihan: string;
  }>;
}

export default function LaporanPage() {
  const [bulan, setBulan] = useState('12');
  const [tahun, setTahun] = useState('2026');
  const [data, setData] = useState<LaporanData | null>(null);
  const [err, setErr] = useState('');

  const load = async () => {
    setErr('');
    try {
      const res = await fetch(`/api/laporan?bulan=${bulan}&tahun=${tahun}`, { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal memuat laporan (HTTP ${res.status}).`);
        return;
      }
      setData(json);
    } catch {
      setErr('Gagal terhubung ke server saat memuat laporan.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const statusBadge = (st: string) => {
    if (st === 'Menunggak') return 'badge-berry';
    if (st === 'JatuhTempo') return 'badge-peach';
    if (st === 'Lunas') return 'badge-mint';
    return 'badge-peach';
  };

  return (
    <AppShell
      title="Laporan Pendapatan dan Tunggakan"
      subtitle="Halaman ini hanya dapat diakses oleh Pemilik Kos Nabila (KF-12)"
    >
      {err && <AlertBanner type="error">{err}</AlertBanner>}

      <div className="card p-4 sm:p-5 mb-6 flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Bulan</label>
          <select value={bulan} onChange={(e) => setBulan(e.target.value)} className="input min-w-[150px]">
            {[
              ['01', 'Januari'], ['02', 'Februari'], ['03', 'Maret'], ['04', 'April'],
              ['05', 'Mei'], ['06', 'Juni'], ['07', 'Juli'], ['08', 'Agustus'],
              ['09', 'September'], ['10', 'Oktober'], ['11', 'November'], ['12', 'Desember'],
            ].map(([val, label]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Tahun</label>
          <input
            type="number"
            value={tahun}
            onChange={(e) => setTahun(e.target.value)}
            className="input w-28 nominal"
          />
        </div>
        <button onClick={load} className="btn-primary">
          <Filter className="w-4 h-4" />
          <span>Terapkan Filter</span>
        </button>
      </div>

      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <StatCard
              label={`Ringkasan Pendapatan Bulanan (${data.bulan}/${data.tahun})`}
              value={<CountUp value={data.totalPendapatan} formatter={formatRupiah} />}
              subtitle={`${data.jumlahTransaksi} pembayaran terverifikasi`}
              icon={<TrendingUp className="w-6 h-6 sm:w-7 sm:h-7" />}
              tone="mint"
              delayMs={0}
            />

            <StatCard
              label="Ringkasan Total Tunggakan"
              value={<CountUp value={data.totalTunggakan} formatter={formatRupiah} />}
              subtitle={`${data.jumlahTunggakan} tagihan belum lunas`}
              icon={<AlertCircle className="w-6 h-6 sm:w-7 sm:h-7" />}
              tone="berry"
              delayMs={60}
            />
          </div>

          <div className="card overflow-hidden">
            <div className="card-header">
              <h2 className="text-xs font-bold text-ink-secondary uppercase tracking-wider">
                Tabel Pendapatan dari Pembayaran Sewa
              </h2>
            </div>

            {data.pendapatanList.length === 0 ? (
              <EmptyState
                icon={<Receipt className="w-6 h-6" />}
                message="Tidak ada transaksi pada periode ini."
              />
            ) : (
              <>
                {/* Mobile Stacked Cards */}
                <div className="mobile-card-list">
                  {data.pendapatanList.map((p, idx) => (
                    <div
                      key={p.id_pembayaran}
                      className="mobile-card-item animate-fade-up"
                      style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-base font-extrabold text-ink-primary">{p.nama_penyewa}</p>
                          <p className="text-[13px] font-semibold text-blush-600">Kamar {p.no_kamar}</p>
                        </div>
                        <p className="text-base font-extrabold text-mint-text nominal whitespace-nowrap">
                          {formatRupiah(p.jumlah_bayar)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-secondary">
                        <span>{formatDateId(p.tgl_bayar)}</span>
                        <span>·</span>
                        <span>{p.periode}</span>
                        <span className="badge-rose">{p.metode}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block table-wrap">
                  <table className="table-base">
                    <thead className="table-head">
                      <tr>
                        <th className="table-th">Tanggal Bayar</th>
                        <th className="table-th">Nama Penyewa</th>
                        <th className="table-th">No. Kamar</th>
                        <th className="table-th">Periode</th>
                        <th className="table-th">Metode</th>
                        <th className="table-th text-right">Nominal</th>
                      </tr>
                    </thead>
                    <tbody className="table-tbody">
                      {data.pendapatanList.map((p, idx) => (
                        <tr
                          key={p.id_pembayaran}
                          className="table-row animate-fade-up"
                          style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                        >
                          <td className="table-td text-ink-secondary whitespace-nowrap">
                            {formatDateId(p.tgl_bayar)}
                          </td>
                          <td className="table-td font-bold text-ink-primary">{p.nama_penyewa}</td>
                          <td className="table-td font-bold text-blush-600 whitespace-nowrap">{p.no_kamar}</td>
                          <td className="table-td text-ink-secondary">{p.periode}</td>
                          <td className="table-td">
                            <span className="badge-rose">{p.metode}</span>
                          </td>
                          <td className="table-td text-right text-mint-text nominal whitespace-nowrap">
                            {formatRupiah(p.jumlah_bayar)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <div className="card overflow-hidden">
            <div className="card-header">
              <h2 className="text-xs font-bold text-ink-secondary uppercase tracking-wider">
                Tabel Daftar Tunggakan (Belum Lunas)
              </h2>
            </div>

            {data.daftarTunggakan.length === 0 ? (
              <EmptyState
                icon={<AlertCircle className="w-6 h-6" />}
                message="Tidak ada tunggakan belum lunas."
              />
            ) : (
              <>
                {/* Mobile Stacked Cards */}
                <div className="mobile-card-list">
                  {data.daftarTunggakan.map((t, idx) => (
                    <div
                      key={t.id_tagihan}
                      className="mobile-card-item animate-fade-up"
                      style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-bold text-ink-secondary">{t.no_tagihan}</p>
                          <p className="text-base font-extrabold text-ink-primary">{t.nama_penyewa}</p>
                          <p className="text-[13px] font-semibold text-blush-600">Kamar {t.no_kamar}</p>
                        </div>
                        <span className={statusBadge(t.status_tagihan)}>
                          {t.status_tagihan}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 text-[13px]">
                        <span className="text-ink-secondary">
                          Jatuh Tempo: {formatDateId(t.tgl_jatuh_tempo)}
                        </span>
                        <span className="font-extrabold text-ink-primary nominal whitespace-nowrap">
                          {formatRupiah(t.nominal)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block table-wrap">
                  <table className="table-base">
                    <thead className="table-head">
                      <tr>
                        <th className="table-th">No. Tagihan</th>
                        <th className="table-th">Nama Penyewa</th>
                        <th className="table-th">No. Kamar</th>
                        <th className="table-th">Jatuh Tempo</th>
                        <th className="table-th">Nominal</th>
                        <th className="table-th">Status</th>
                      </tr>
                    </thead>
                    <tbody className="table-tbody">
                      {data.daftarTunggakan.map((t, idx) => (
                        <tr
                          key={t.id_tagihan}
                          className="table-row animate-fade-up"
                          style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                        >
                          <td className="table-td font-mono text-[13px] font-semibold text-ink-primary whitespace-nowrap">
                            {t.no_tagihan}
                          </td>
                          <td className="table-td font-bold text-ink-primary">{t.nama_penyewa}</td>
                          <td className="table-td font-bold text-blush-600 whitespace-nowrap">{t.no_kamar}</td>
                          <td className="table-td text-ink-secondary whitespace-nowrap">
                            {formatDateId(t.tgl_jatuh_tempo)}
                          </td>
                          <td className="table-td text-ink-primary nominal whitespace-nowrap">
                            {formatRupiah(t.nominal)}
                          </td>
                          <td className="table-td">
                            <span className={statusBadge(t.status_tagihan)}>
                              {t.status_tagihan}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}

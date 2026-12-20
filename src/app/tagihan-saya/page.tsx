'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { formatDateId, formatRupiah } from '@/lib/format';
import { Receipt, CheckCircle2 } from 'lucide-react';
import EmptyState from '@/components/EmptyState';
import AlertBanner from '@/components/AlertBanner';

interface MyTagihan {
  id_tagihan: number;
  no_tagihan: string;
  no_kamar: string;
  periode: string;
  nominal: number;
  tgl_jatuh_tempo: string;
  status_tagihan: string;
}

interface MyPembayaran {
  id_pembayaran: number;
  no_tagihan: string;
  tgl_bayar: string;
  jumlah_bayar: number;
  metode: string;
  bukti_bayar: string | null;
}

export default function TagihanSayaPage() {
  const [tagihan, setTagihan] = useState<MyTagihan[]>([]);
  const [pembayaran, setPembayaran] = useState<MyPembayaran[]>([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    fetch('/api/pembayaran', { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          setErr(json?.error || `Gagal memuat tagihan Anda (HTTP ${res.status}).`);
          return;
        }
        setTagihan(json?.tagihan || []);
        setPembayaran(json?.pembayaran || []);
      })
      .catch(() => {
        setErr('Gagal terhubung ke server saat memuat tagihan Anda.');
      });
  }, []);

  const badgeClass = (st: string) => {
    if (st === 'Lunas') return 'badge-mint';
    if (st === 'Menunggak') return 'badge-berry';
    return 'badge-peach';
  };

  return (
    <AppShell
      title="Tagihan dan Riwayat Pembayaran"
      subtitle="Menampilkan tagihan dan riwayat pembayaran milik akun Anda sendiri (KNF-02)"
    >
      {err && <AlertBanner type="error">{err}</AlertBanner>}
      <div className="space-y-6">
        <section>
          <h2 className="text-[15px] font-bold text-ink-primary mb-3.5 flex items-center gap-2.5">
            <span className="icon-chip w-9 h-9 rounded-xl">
              <Receipt className="w-4 h-4" />
            </span>
            <span>Tagihan Anda</span>
          </h2>
          {tagihan.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<Receipt className="w-6 h-6" />}
                message="Belum ada tagihan tercatat."
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tagihan.map((t, idx) => (
                <div
                  key={t.id_tagihan}
                  className="card card-hover p-5 sm:p-6 animate-fade-up"
                  style={{ animationDelay: `${Math.min(idx * 50, 250)}ms` }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-xs font-bold text-ink-secondary bg-blush-50 px-2.5 py-1 rounded-lg border border-blush-200/75">
                      {t.no_tagihan}
                    </span>
                    <span className={badgeClass(t.status_tagihan)}>
                      Status: {t.status_tagihan}
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold text-ink-primary nominal">
                    {formatRupiah(t.nominal)}
                  </p>
                  <p className="text-[13px] font-medium text-ink-secondary mt-2">
                    Kamar <span className="text-blush-600 font-bold">{t.no_kamar}</span> · Periode {t.periode} · Jatuh Tempo: {formatDateId(t.tgl_jatuh_tempo)}
                  </p>
                  <p className="text-xs text-ink-muted mt-3 pt-3 border-t border-blush-100 leading-relaxed">
                    Tanpa denda otomatis. Lakukan pembayaran Tunai atau Transfer dan konfirmasi ke Pengelola.
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="card-header flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-ink-secondary uppercase tracking-wider flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-mint-icon" />
              <span>Riwayat Pembayaran Pribadi</span>
            </h2>
            <span className="badge-rose">{pembayaran.length} transaksi tercatat</span>
          </div>

          {pembayaran.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="w-6 h-6" />}
              message="Belum ada riwayat pembayaran."
            />
          ) : (
            <>
              {/* Mobile Stacked Cards */}
              <div className="mobile-card-list">
                {pembayaran.map((p, idx) => (
                  <div
                    key={p.id_pembayaran}
                    className="mobile-card-item animate-fade-up"
                    style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-bold text-ink-secondary">{p.no_tagihan}</p>
                        <p className="text-[13px] text-ink-secondary mt-0.5">{formatDateId(p.tgl_bayar)}</p>
                      </div>
                      <p className="text-base font-extrabold text-mint-text nominal whitespace-nowrap">
                        {formatRupiah(p.jumlah_bayar)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-ink-muted">
                      <span className="badge-rose">{p.metode}</span>
                      <span>Bukti: <span className="text-ink-primary">{p.bukti_bayar || '-'}</span></span>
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
                      <th className="table-th">No. Tagihan</th>
                      <th className="table-th">Nominal</th>
                      <th className="table-th">Metode</th>
                      <th className="table-th">Bukti Pembayaran</th>
                    </tr>
                  </thead>
                  <tbody className="table-tbody">
                    {pembayaran.map((p, idx) => (
                      <tr
                        key={p.id_pembayaran}
                        className="table-row animate-fade-up"
                        style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                      >
                        <td className="table-td text-ink-secondary whitespace-nowrap">
                          {formatDateId(p.tgl_bayar)}
                        </td>
                        <td className="table-td font-mono text-[13px] text-ink-primary whitespace-nowrap">
                          {p.no_tagihan}
                        </td>
                        <td className="table-td text-mint-text nominal whitespace-nowrap">
                          {formatRupiah(p.jumlah_bayar)}
                        </td>
                        <td className="table-td">
                          <span className="badge-rose">{p.metode}</span>
                        </td>
                        <td className="table-td text-ink-secondary">{p.bukti_bayar || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}

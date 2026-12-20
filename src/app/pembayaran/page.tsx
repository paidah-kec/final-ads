'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { formatDateId, formatRupiah } from '@/lib/format';
import { CreditCard } from 'lucide-react';
import AlertBanner from '@/components/AlertBanner';
import EmptyState from '@/components/EmptyState';

interface TagihanItem {
  id_tagihan: number;
  no_tagihan: string;
  nominal: number;
  status_tagihan: string;
  nama_penyewa: string;
  no_kamar: string;
}

interface PembayaranItem {
  id_pembayaran: number;
  no_tagihan: string;
  nama_penyewa: string;
  no_kamar: string;
  tgl_bayar: string;
  jumlah_bayar: number;
  metode: string;
  bukti_bayar: string | null;
}

export default function PembayaranPage() {
  const [tagihanList, setTagihanList] = useState<TagihanItem[]>([]);
  const [pembayaranList, setPembayaranList] = useState<PembayaranItem[]>([]);

  const [idTagihan, setIdTagihan] = useState('');
  const [jumlahBayar, setJumlahBayar] = useState('');
  const [metode, setMetode] = useState<'Tunai' | 'Transfer'>('Tunai');
  const [tglBayar, setTglBayar] = useState(new Date().toISOString().slice(0, 10));
  const [buktiBayar, setBuktiBayar] = useState('');

  const [msg, setMsg] = useState('');
  const [warn, setWarn] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const res = await fetch('/api/pembayaran', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal memuat data pembayaran (HTTP ${res.status}).`);
        return;
      }
      setTagihanList(json?.tagihan || []);
      setPembayaranList(json?.pembayaran || []);
    } catch {
      setErr('Gagal terhubung ke server saat memuat data pembayaran.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectedTagihan = tagihanList.find((t) => String(t.id_tagihan) === idTagihan);
  const belumLunas = tagihanList.filter((t) => t.status_tagihan !== 'Lunas');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setWarn('');
    setErr('');

    try {
      const res = await fetch('/api/pembayaran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          id_tagihan: idTagihan,
          tgl_bayar: tglBayar,
          jumlah_bayar: Number(jumlahBayar),
          metode,
          bukti_bayar: buktiBayar,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal mencatat pembayaran (HTTP ${res.status}).`);
        return;
      }

      if (json.isLunas) {
        setMsg(`Pembayaran penuh untuk tagihan ${selectedTagihan?.no_tagihan} berhasil disimpan. Status tagihan diperbarui menjadi Lunas.`);
      } else {
        setWarn(`Pembayaran (${formatRupiah(Number(jumlahBayar))}) kurang dari nominal tagihan (${formatRupiah(selectedTagihan?.nominal || 0)}). Status tagihan belum berubah menjadi Lunas.`);
      }

      setIdTagihan('');
      setJumlahBayar('');
      setBuktiBayar('');
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat menyimpan pembayaran.');
    }
  };

  return (
    <AppShell
      title="Pencatatan Pembayaran"
      subtitle="Catat pembayaran sewa dalam maksimal 5 langkah (KNF-04)"
    >
      {msg && <AlertBanner type="success">{msg}</AlertBanner>}
      {warn && <AlertBanner type="warn">{warn}</AlertBanner>}
      {err && <AlertBanner type="error">{err}</AlertBanner>}

      <div className="card p-5 sm:p-6 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b border-blush-100">
          <h2 className="text-[15px] font-bold text-ink-primary flex items-center gap-2.5">
            <span className="icon-chip w-9 h-9 rounded-xl">
              <CreditCard className="w-4 h-4" />
            </span>
            <span>Formulir Pencatatan Pembayaran Sewa</span>
          </h2>
          <span className="badge-rose">
            Maks. 5 Langkah · Target ≤ 2 Menit
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Langkah 1 */}
          <div>
            <label className="label flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blush-600 text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                1
              </span>
              <span>Langkah 1 — Pilih Tagihan yang Akan Dibayar</span>
            </label>
            <select
              value={idTagihan}
              onChange={(e) => {
                setIdTagihan(e.target.value);
                const found = belumLunas.find((t) => String(t.id_tagihan) === e.target.value);
                if (found) setJumlahBayar(String(found.nominal));
              }}
              className="input"
              required
            >
              <option value="">-- Pilih Tagihan Belum Lunas --</option>
              {belumLunas.map((t) => (
                <option key={t.id_tagihan} value={t.id_tagihan}>
                  {t.no_tagihan} — {t.nama_penyewa} ({t.no_kamar}) — {formatRupiah(t.nominal)} [{t.status_tagihan}]
                </option>
              ))}
            </select>
            <p className="text-xs text-ink-secondary mt-1.5">
              Pencegahan ganda: tagihan berstatus Lunas dinonaktifkan dari pilihan.
            </p>
          </div>

          {/* Preview Tagihan Terpilih */}
          {selectedTagihan && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blush-50 to-blush-100/75 border border-blush-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px] animate-panel-reveal">
              <div>
                <span className="text-ink-secondary text-xs font-medium">Nama Penyewa:</span>
                <p className="font-bold text-ink-primary text-sm mt-0.5">{selectedTagihan.nama_penyewa}</p>
              </div>
              <div>
                <span className="text-ink-secondary text-xs font-medium">Nomor Kamar:</span>
                <p className="font-bold text-blush-600 text-sm mt-0.5">{selectedTagihan.no_kamar}</p>
              </div>
              <div>
                <span className="text-ink-secondary text-xs font-medium">Nominal Tagihan:</span>
                <p className="font-extrabold text-mint-text text-lg nominal mt-0.5">
                  {formatRupiah(selectedTagihan.nominal)}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blush-600 text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Langkah 2 — Jumlah Pembayaran (Rp)</span>
              </label>
              <input
                type="number"
                min={1}
                value={jumlahBayar}
                onChange={(e) => setJumlahBayar(e.target.value)}
                placeholder="500000"
                className="input font-semibold nominal"
                required
              />
            </div>

            <div>
              <label className="label flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blush-600 text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Langkah 3 — Pilih Metode Pembayaran</span>
              </label>
              <div className="flex flex-wrap gap-2.5 pt-0.5">
                <label
                  className={`flex items-center gap-2.5 min-h-[44px] md:min-h-[42px] px-3.5 py-2 rounded-xl border text-[13px] font-semibold cursor-pointer transition-[background-color,border-color,box-shadow] duration-150 flex-1 min-w-[160px] ${
                    metode === 'Tunai'
                      ? 'bg-blush-100/90 border-blush-500 text-ink-primary shadow-rose-xs'
                      : 'bg-white/90 border-blush-200 text-ink-secondary hover:bg-blush-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="metode"
                    checked={metode === 'Tunai'}
                    onChange={() => setMetode('Tunai')}
                    className="radio-rose"
                  />
                  <span>Tunai (bukti opsional)</span>
                </label>
                <label
                  className={`flex items-center gap-2.5 min-h-[44px] md:min-h-[42px] px-3.5 py-2 rounded-xl border text-[13px] font-semibold cursor-pointer transition-[background-color,border-color,box-shadow] duration-150 flex-1 min-w-[160px] ${
                    metode === 'Transfer'
                      ? 'bg-blush-100/90 border-blush-500 text-ink-primary shadow-rose-xs'
                      : 'bg-white/90 border-blush-200 text-ink-secondary hover:bg-blush-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="metode"
                    checked={metode === 'Transfer'}
                    onChange={() => setMetode('Transfer')}
                    className="radio-rose"
                  />
                  <span>Transfer (bukti wajib)</span>
                </label>
              </div>
            </div>

            <div>
              <label className="label flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blush-600 text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                  4
                </span>
                <span>Langkah 4 — Tanggal Pembayaran</span>
              </label>
              <input
                type="date"
                value={tglBayar}
                onChange={(e) => setTglBayar(e.target.value)}
                className="input"
                required
              />
            </div>

            <div>
              <label className="label">
                Nomor Referensi / Nama File Bukti {metode === 'Transfer' ? '(Wajib)' : '(Opsional)'}
              </label>
              <input
                type="text"
                value={buktiBayar}
                onChange={(e) => setBuktiBayar(e.target.value)}
                placeholder="Contoh: bukti_trf_k05_des2026.jpg"
                className="input"
                required={metode === 'Transfer'}
              />
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-blush-100">
            <span className="text-[13px] text-ink-secondary flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blush-600 text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                5
              </span>
              <span>Langkah 5 — Periksa kembali nominal, tanggal, dan bukti sebelum menyimpan.</span>
            </span>
            <button type="submit" className="btn-primary shrink-0 px-6">
              Simpan Pembayaran
            </button>
          </div>
        </form>
      </div>

      {/* Riwayat Pembayaran Terbaru */}
      <div className="card overflow-hidden">
        <div className="card-header">
          <h3 className="text-xs font-bold text-ink-secondary uppercase tracking-wider">
            Riwayat Pembayaran Tercatat
          </h3>
        </div>
        {pembayaranList.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="w-6 h-6" />}
            message="Belum ada pembayaran tercatat."
          />
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="mobile-card-list">
              {pembayaranList.map((p, idx) => (
                <div
                  key={p.id_pembayaran}
                  className="mobile-card-item animate-fade-up"
                  style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-extrabold text-ink-primary">
                        {p.nama_penyewa} <span className="text-blush-600">({p.no_kamar})</span>
                      </p>
                      <p className="font-mono text-xs text-ink-secondary">{p.no_tagihan}</p>
                    </div>
                    <p className="text-base font-extrabold text-mint-text nominal whitespace-nowrap">
                      {formatRupiah(p.jumlah_bayar)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-secondary">
                    <span>{formatDateId(p.tgl_bayar)}</span>
                    <span className="badge-rose">{p.metode}</span>
                  </div>
                  <p className="text-xs text-ink-muted">
                    Bukti: <span className="text-ink-primary">{p.bukti_bayar || '-'}</span>
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block table-wrap">
              <table className="table-base">
                <thead className="table-head">
                  <tr>
                    <th className="table-th">Tanggal</th>
                    <th className="table-th">No. Tagihan</th>
                    <th className="table-th">Penyewa (Kamar)</th>
                    <th className="table-th">Metode</th>
                    <th className="table-th">Jumlah</th>
                    <th className="table-th">Bukti</th>
                  </tr>
                </thead>
                <tbody className="table-tbody">
                  {pembayaranList.map((p, idx) => (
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
                      <td className="table-td font-semibold text-ink-primary">
                        {p.nama_penyewa} ({p.no_kamar})
                      </td>
                      <td className="table-td">
                        <span className="badge-rose">{p.metode}</span>
                      </td>
                      <td className="table-td text-mint-text nominal whitespace-nowrap">
                        {formatRupiah(p.jumlah_bayar)}
                      </td>
                      <td className="table-td text-ink-secondary">{p.bukti_bayar || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

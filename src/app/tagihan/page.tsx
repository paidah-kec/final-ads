'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { formatDateId, formatRupiah } from '@/lib/format';
import { Copy, Check, Plus, MessageSquare, Save, Receipt, Clock } from 'lucide-react';
import AlertBanner from '@/components/AlertBanner';
import EmptyState from '@/components/EmptyState';

interface TagihanView {
  id_tagihan: number;
  no_tagihan: string;
  id_sewa: number;
  tgl_terbit: string;
  tgl_jatuh_tempo: string;
  nominal: number;
  status_tagihan: 'Terbit' | 'JatuhTempo' | 'Lunas' | 'Menunggak';
  sudah_diingatkan?: boolean;
  nama_penyewa: string;
  no_hp: string;
  no_kamar: string;
  teks_pengingat: string;
}

const POLL_INTERVAL_MS = 30_000;

async function parseJsonSafe(res: Response) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export default function TagihanPage() {
  const [list, setList] = useState<TagihanView[]>([]);
  const [sewaAktif, setSewaAktif] = useState<Array<{ id_sewa: number; nama_penyewa: string; no_kamar: string; nominal: number }>>([]);
  const [batasHari, setBatasHari] = useState(7);
  const [filter, setFilter] = useState<'Semua' | 'Terbit' | 'JatuhTempo' | 'Lunas' | 'Menunggak'>('Semua');
  const [selectedTeks, setSelectedTeks] = useState('');
  const [copied, setCopied] = useState(false);

  const [showTerbit, setShowTerbit] = useState(false);
  const [idSewa, setIdSewa] = useState('');
  const [tglJatuhTempo, setTglJatuhTempo] = useState(new Date().toISOString().slice(0, 10));

  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [savingBatas, setSavingBatas] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async (silent = false) => {
    try {
      const res = await fetch('/api/tagihan', { cache: 'no-store' });
      const json = await parseJsonSafe(res);
      if (!res.ok) {
        if (!silent) {
          setErr(json?.error || `Gagal memuat data tagihan (HTTP ${res.status}).`);
        }
        return;
      }
      const tagihan: TagihanView[] = json?.tagihan || [];
      setList(tagihan);
      if (typeof json?.batas_hari_menunggak === 'number') {
        setBatasHari(json.batas_hari_menunggak);
      }
      setSewaAktif(json?.sewaAktif || []);
      if (tagihan.length > 0) {
        setSelectedTeks((prev) => {
          if (prev) return prev;
          const target = tagihan.find((t) => t.status_tagihan !== 'Lunas') || tagihan[0];
          return target.teks_pengingat;
        });
      }
    } catch {
      if (!silent) {
        setErr('Gagal terhubung ke server saat memuat data tagihan.');
      }
    }
  }, []);

  useEffect(() => {
    load();

    // Sinkronisasi ringan: refresh otomatis setiap 30 detik saat tab aktif & saat tab kembali fokus
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        load(true);
      }
    }, POLL_INTERVAL_MS);

    const handleFocus = () => load(true);
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', handleFocus);
    };
  }, [load]);

  const handleCopy = async () => {
    if (!selectedTeks) return;
    await navigator.clipboard.writeText(selectedTeks);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTerbitkan = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const res = await fetch('/api/tagihan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ action: 'terbitkan', id_sewa: idSewa, tgl_jatuh_tempo: tglJatuhTempo }),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok) {
        return setErr(json?.error || `Gagal menerbitkan tagihan (HTTP ${res.status}).`);
      }
      setMsg(`Tagihan ${json.tagihan.no_tagihan} berhasil diterbitkan.`);
      setShowTerbit(false);
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat menerbitkan tagihan.');
    }
  };

  const handleStatusChange = async (id_tagihan: number, status_tagihan: string) => {
    setMsg('');
    setErr('');
    setUpdatingId(id_tagihan);
    try {
      const res = await fetch('/api/tagihan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ action: 'ubah_status', id_tagihan, status_tagihan }),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok) {
        setErr(json?.error || `Gagal memperbarui status tagihan (HTTP ${res.status}).`);
        await load(true);
        return;
      }
      setMsg('Status tagihan berhasil diperbarui.');
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat memperbarui status tagihan.');
      await load(true);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSimpanBatas = async () => {
    setMsg('');
    setErr('');
    setSavingBatas(true);
    try {
      const res = await fetch('/api/tagihan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ action: 'ubah_batas', batas_hari_menunggak: batasHari }),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok) {
        return setErr(json?.error || `Gagal menyimpan batas hari menunggak (HTTP ${res.status}).`);
      }
      setMsg('Batas hari menunggak berhasil disimpan.');
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat menyimpan pengaturan.');
    } finally {
      setSavingBatas(false);
    }
  };

  const filtered = list.filter((t) => filter === 'Semua' || t.status_tagihan === filter);

  const badgeClass = (st: string) => {
    if (st === 'Lunas') return 'bg-mint-bg text-mint-text border-mint-border';
    if (st === 'JatuhTempo') return 'bg-peach-bg text-peach-text border-peach-border';
    if (st === 'Menunggak') return 'bg-berry-bg text-berry-text border-berry-border';
    return 'bg-plum-bg text-plum-text border-plum-border';
  };

  return (
    <AppShell
      title="Pengelolaan Tagihan"
      subtitle="Terbitkan tagihan, pantau status, siapkan teks pengingat WhatsApp, dan atur batas hari menunggak"
    >
      {msg && <AlertBanner type="success">{msg}</AlertBanner>}
      {err && <AlertBanner type="error">{err}</AlertBanner>}

      <div className="card p-4 sm:p-5 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['Semua', 'Terbit', 'JatuhTempo', 'Lunas', 'Menunggak'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={filter === st ? 'filter-chip-active' : 'filter-chip-idle'}
            >
              {st === 'JatuhTempo' ? 'Jatuh Tempo' : st}
            </button>
          ))}
        </div>
        <button
          onClick={() => setShowTerbit(!showTerbit)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          <span>Terbitkan Tagihan</span>
        </button>
      </div>

      {showTerbit && (
        <form onSubmit={handleTerbitkan} className="form-panel grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="label">Pilih Sewa Aktif</label>
            <select value={idSewa} onChange={(e) => setIdSewa(e.target.value)} className="input" required>
              <option value="">-- Pilih Sewa --</option>
              {sewaAktif.map((s) => (
                <option key={s.id_sewa} value={s.id_sewa}>{s.no_kamar} — {s.nama_penyewa} ({formatRupiah(s.nominal)})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Tanggal Jatuh Tempo</label>
            <input type="date" value={tglJatuhTempo} onChange={(e) => setTglJatuhTempo(e.target.value)} className="input" required />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-mint">Terbitkan</button>
            <button type="button" onClick={() => setShowTerbit(false)} className="btn-secondary">Batal</button>
          </div>
        </form>
      )}

      {/* Daftar Tagihan */}
      <div className="card overflow-hidden mb-6">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Receipt className="w-6 h-6" />}
            message="Tidak ada tagihan untuk filter status ini."
          />
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="mobile-card-list">
              {filtered.map((t, idx) => (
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
                    <p className="text-base font-extrabold text-ink-primary nominal whitespace-nowrap">
                      {formatRupiah(t.nominal)}
                    </p>
                  </div>
                  <p className="text-[13px] text-ink-secondary">
                    Jatuh Tempo: <span className="font-medium text-ink-primary">{formatDateId(t.tgl_jatuh_tempo)}</span>
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <select
                      value={t.status_tagihan}
                      disabled={updatingId === t.id_tagihan}
                      onChange={(e) => handleStatusChange(t.id_tagihan, e.target.value)}
                      className={`select-status w-full disabled:opacity-60 ${badgeClass(t.status_tagihan)}`}
                    >
                      <option value="Terbit">Terbit</option>
                      <option value="JatuhTempo">Jatuh Tempo</option>
                      <option value="Menunggak">Menunggak</option>
                      <option value="Lunas">Lunas</option>
                    </select>
                    <button
                      onClick={() => setSelectedTeks(t.teks_pengingat)}
                      className="btn-secondary btn-sm w-full"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Siapkan Pengingat</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block table-wrap">
              <table className="table-base">
                <thead className="table-head">
                  <tr>
                    <th className="table-th px-3">No. Tagihan</th>
                    <th className="table-th px-3">Nama Penyewa</th>
                    <th className="table-th px-3">Kamar</th>
                    <th className="table-th px-3">Nominal</th>
                    <th className="table-th px-3">Jatuh Tempo</th>
                    <th className="table-th px-3">Status</th>
                    <th className="table-th px-3 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="table-tbody">
                  {filtered.map((t, idx) => (
                    <tr
                      key={t.id_tagihan}
                      className="table-row animate-fade-up"
                      style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                    >
                      <td className="table-td px-3 font-mono text-[13px] font-semibold text-ink-primary whitespace-nowrap">
                        {t.no_tagihan}
                      </td>
                      <td className="table-td px-3 font-semibold text-ink-primary">{t.nama_penyewa}</td>
                      <td className="table-td px-3 font-bold text-blush-600 whitespace-nowrap">{t.no_kamar}</td>
                      <td className="table-td px-3 text-ink-primary nominal whitespace-nowrap">
                        {formatRupiah(t.nominal)}
                      </td>
                      <td className="table-td px-3 text-ink-secondary whitespace-nowrap">
                        {formatDateId(t.tgl_jatuh_tempo)}
                      </td>
                      <td className="table-td px-3">
                        <select
                          value={t.status_tagihan}
                          disabled={updatingId === t.id_tagihan}
                          onChange={(e) => handleStatusChange(t.id_tagihan, e.target.value)}
                          className={`select-status disabled:opacity-60 ${badgeClass(t.status_tagihan)}`}
                        >
                          <option value="Terbit">Terbit</option>
                          <option value="JatuhTempo">Jatuh Tempo</option>
                          <option value="Menunggak">Menunggak</option>
                          <option value="Lunas">Lunas</option>
                        </select>
                      </td>
                      <td className="table-td px-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedTeks(t.teks_pengingat)}
                          className="btn-secondary btn-sm px-2.5 text-xs"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Siapkan Pengingat</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Pengingat WhatsApp & Batas Hari Menunggak */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card card-hover p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="icon-chip-mint w-9 h-9 rounded-xl">
                <MessageSquare className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-ink-primary">Kotak Teks Pengingat WhatsApp</h2>
            </div>
            <span className="badge-rose">Pengelola</span>
          </div>
          <textarea
            rows={4}
            value={selectedTeks}
            onChange={(e) => setSelectedTeks(e.target.value)}
            className="input bg-blush-50/60 mb-4 leading-relaxed"
          />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-xs text-ink-secondary leading-relaxed">
              Sistem hanya menyiapkan teks pengingat WhatsApp. Pengiriman dilakukan manual oleh pengelola.
            </span>
            <button
              onClick={handleCopy}
              className={copied ? 'btn-mint shrink-0' : 'btn-primary shrink-0'}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Tersalin!' : 'Salin Teks'}</span>
            </button>
          </div>
        </div>

        <div className="card card-hover p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="icon-chip-peach w-9 h-9 rounded-xl">
                <Clock className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-ink-primary">Batas Hari Menunggak</h2>
            </div>
            <span className="badge-brand">Khusus Pemilik</span>
          </div>
          <p className="text-[13px] text-ink-secondary leading-relaxed mb-4">
            Tagihan berstatus Jatuh Tempo ditandai Menunggak setelah melewati batas hari ini dan penyewa sudah diingatkan. Tidak ada denda otomatis (AB-05).
          </p>
          <div className="flex items-center gap-3">
            <input
              type="number"
              min={1}
              value={batasHari}
              onChange={(e) => setBatasHari(Number(e.target.value))}
              className="input w-28 font-bold text-base nominal text-center"
            />
            <span className="text-[13px] font-medium text-ink-secondary">hari setelah jatuh tempo</span>
          </div>
          <button
            onClick={handleSimpanBatas}
            disabled={savingBatas}
            className="btn-primary mt-5 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{savingBatas ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
          </button>
        </div>
      </div>
    </AppShell>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { Kamar, Penyewa, Tarif } from '@/lib/types';
import { formatDateId, formatRupiah, diffDays } from '@/lib/format';
import { Plus, ArrowRightLeft, LogOut as ExitIcon, X, FileText } from 'lucide-react';
import AlertBanner from '@/components/AlertBanner';
import EmptyState from '@/components/EmptyState';

interface SewaView {
  id_sewa: number;
  id_penyewa: number;
  id_kamar: number;
  id_tarif: number;
  tgl_mulai: string;
  tgl_berakhir: string;
  status_sewa: string;
  tgl_keluar: string | null;
  keputusan_sisa_sewa: string | null;
  catatan_keputusan: string | null;
  nama_penyewa: string;
  no_kamar: string;
  periode: string;
  nominal_tarif: number;
  tagihan_belum_lunas: number;
}

export default function PenyewaanPage() {
  const [sewaList, setSewaList] = useState<SewaView[]>([]);
  const [kamarKosong, setKamarKosong] = useState<Kamar[]>([]);
  const [penyewaList, setPenyewaList] = useState<Penyewa[]>([]);
  const [tarifList, setTarifList] = useState<Tarif[]>([]);
  const [filterPeriode, setFilterPeriode] = useState<'Semua' | 'Bulan' | 'Semester' | 'Tahun'>('Semua');

  const [mode, setMode] = useState<'none' | 'baru' | 'pindah' | 'akhiri'>('none');
  const [selectedSewa, setSelectedSewa] = useState<SewaView | null>(null);

  // Form Sewa Baru
  const [idPenyewa, setIdPenyewa] = useState('');
  const [idKamar, setIdKamar] = useState('');
  const [idTarif, setIdTarif] = useState('');
  const [tglMulai, setTglMulai] = useState(new Date().toISOString().slice(0, 10));

  // Form Pindah Kamar
  const [idKamarTujuan, setIdKamarTujuan] = useState('');
  const [tglPindah, setTglPindah] = useState(new Date().toISOString().slice(0, 10));

  // Form Akhiri Sewa
  const [tglKeluar, setTglKeluar] = useState(new Date().toISOString().slice(0, 10));
  const [keputusan, setKeputusan] = useState('Tidak Ada Pengembalian (AB-07)');
  const [catatan, setCatatan] = useState('');

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const res = await fetch('/api/sewa', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal memuat data penyewaan (HTTP ${res.status}).`);
        return;
      }
      setSewaList(json?.sewa || []);
      setKamarKosong(json?.kamarKosong || []);
      setPenyewaList(json?.penyewa || []);
      setTarifList(json?.tarif || []);
      if (json?.tarif?.length > 0 && !idTarif) setIdTarif(String(json.tarif[0].id_tarif));
    } catch {
      setErr('Gagal terhubung ke server saat memuat data penyewaan.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCatatSewa = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const res = await fetch('/api/sewa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          action: 'catat_sewa',
          id_penyewa: idPenyewa,
          id_kamar: idKamar,
          id_tarif: idTarif,
          tgl_mulai: tglMulai,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) return setErr(json?.error || `Gagal mencatat sewa (HTTP ${res.status}).`);
      setMsg(`Sewa berhasil dicatat dan tagihan ${json.tagihan.no_tagihan} otomatis diterbitkan.`);
      setMode('none');
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat mencatat sewa.');
    }
  };

  const handlePindahKamar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSewa) return;
    setMsg('');
    setErr('');
    try {
      const res = await fetch('/api/sewa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          action: 'pindah_kamar',
          id_sewa: selectedSewa.id_sewa,
          id_kamar_tujuan: idKamarTujuan,
          tgl_pindah: tglPindah,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) return setErr(json?.error || `Gagal memindahkan kamar (HTTP ${res.status}).`);
      setMsg(`Perpindahan kamar untuk ${selectedSewa.nama_penyewa} berhasil dicatat tanpa tagihan baru.`);
      setMode('none');
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat memindahkan kamar.');
    }
  };

  const handleAkhiriSewa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSewa) return;
    setMsg('');
    setErr('');
    try {
      const res = await fetch('/api/sewa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          action: 'akhiri_sewa',
          id_sewa: selectedSewa.id_sewa,
          tgl_keluar: tglKeluar,
          keputusan_sisa_sewa: keputusan,
          catatan_keputusan: catatan,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) return setErr(json?.error || `Gagal mengakhiri sewa (HTTP ${res.status}).`);
      setMsg(`Sewa ${selectedSewa.nama_penyewa} telah diakhiri (sisa ${json.sisaHari} hari). Kamar kembali berstatus Kosong.`);
      setMode('none');
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat mengakhiri sewa.');
    }
  };

  const filtered = sewaList.filter(
    (s) => filterPeriode === 'Semua' || s.periode === filterPeriode
  );

  const sisaHariPreview = selectedSewa
    ? Math.max(0, diffDays(tglKeluar, selectedSewa.tgl_berakhir))
    : 0;

  return (
    <AppShell
      title="Pengelolaan Penyewaan"
      subtitle="Catat sewa baru, perpindahan kamar tanpa tagihan baru, dan pengakhiran sewa lebih awal"
    >
      {msg && <AlertBanner type="success">{msg}</AlertBanner>}
      {err && <AlertBanner type="error">{err}</AlertBanner>}

      <div className="card p-4 sm:p-5 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['Semua', 'Bulan', 'Semester', 'Tahun'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setFilterPeriode(p)}
              className={filterPeriode === p ? 'filter-chip-active' : 'filter-chip-idle'}
            >
              {p === 'Semua' ? 'Semua Periode' : p}
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            setMode('baru');
            setErr('');
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          <span>Catat Sewa Baru</span>
        </button>
      </div>

      {/* Form Sewa Baru */}
      {mode === 'baru' && (
        <div className="form-panel">
          <div className="flex items-center justify-between gap-2 mb-5 pb-3 border-b border-blush-100">
            <div className="flex items-center gap-2.5">
              <div className="icon-chip w-9 h-9 rounded-xl">
                <FileText className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-ink-primary">
                Formulir Sewa Baru (Otomatis Terbitkan Tagihan)
              </h2>
            </div>
            <button
              onClick={() => setMode('none')}
              className="w-9 h-9 rounded-xl text-ink-muted hover:text-ink-primary hover:bg-blush-100 flex items-center justify-center transition-colors"
              aria-label="Tutup formulir"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleCatatSewa} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Penyewa</label>
              <select value={idPenyewa} onChange={(e) => setIdPenyewa(e.target.value)} className="input" required>
                <option value="">-- Pilih Penyewa --</option>
                {penyewaList.map((p) => (
                  <option key={p.id_penyewa} value={p.id_penyewa}>{p.nama} ({p.no_hp})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Kamar Kosong</label>
              <select value={idKamar} onChange={(e) => setIdKamar(e.target.value)} className="input" required>
                <option value="">-- Pilih Kamar Kosong --</option>
                {kamarKosong.map((k) => (
                  <option key={k.id_kamar} value={k.id_kamar}>{k.no_kamar} ({k.ukuran})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Periode & Tarif Sewa (AB-01)</label>
              <select value={idTarif} onChange={(e) => setIdTarif(e.target.value)} className="input" required>
                {tarifList.map((t) => (
                  <option key={t.id_tarif} value={t.id_tarif}>{t.periode} — {formatRupiah(t.nominal)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Tanggal Mulai Sewa</label>
              <input type="date" value={tglMulai} onChange={(e) => setTglMulai(e.target.value)} className="input" required />
            </div>
            <div className="sm:col-span-2 flex flex-wrap justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setMode('none')} className="btn-secondary">Batal</button>
              <button type="submit" className="btn-primary">Simpan Sewa & Terbitkan Tagihan</button>
            </div>
          </form>
        </div>
      )}

      {/* Form Pindah Kamar */}
      {mode === 'pindah' && selectedSewa && (
        <div className="form-panel">
          <div className="flex items-center justify-between gap-2 mb-2 pb-3 border-b border-blush-100">
            <div className="flex items-center gap-2.5">
              <div className="icon-chip w-9 h-9 rounded-xl">
                <ArrowRightLeft className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-ink-primary">
                Perpindahan Kamar — {selectedSewa.nama_penyewa} ({selectedSewa.no_kamar})
              </h2>
            </div>
            <button
              onClick={() => setMode('none')}
              className="w-9 h-9 rounded-xl text-ink-muted hover:text-ink-primary hover:bg-blush-100 flex items-center justify-center transition-colors"
              aria-label="Tutup formulir"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[13px] text-ink-secondary mb-4">
            Perpindahan ke kamar kosong dilakukan tanpa penerbitan tagihan baru selama masa sewa berjalan (AB-06).
          </p>
          <form onSubmit={handlePindahKamar} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Pilih Kamar Tujuan (Hanya Kamar Kosong)</label>
              <select value={idKamarTujuan} onChange={(e) => setIdKamarTujuan(e.target.value)} className="input" required>
                <option value="">-- Pilih Kamar Kosong --</option>
                {kamarKosong.map((k) => (
                  <option key={k.id_kamar} value={k.id_kamar}>{k.no_kamar} ({k.ukuran})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Tanggal Efektif Pindah</label>
              <input type="date" value={tglPindah} onChange={(e) => setTglPindah(e.target.value)} className="input" required />
            </div>
            <div className="sm:col-span-2 flex flex-wrap justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setMode('none')} className="btn-secondary">Batal</button>
              <button type="submit" className="btn-primary">Simpan Perpindahan</button>
            </div>
          </form>
        </div>
      )}

      {/* Form Akhiri Sewa Lebih Awal */}
      {mode === 'akhiri' && selectedSewa && (
        <div className="form-panel">
          <div className="flex items-center justify-between gap-2 mb-3 pb-3 border-b border-blush-100">
            <div className="flex items-center gap-2.5">
              <div className="icon-chip-berry w-9 h-9 rounded-xl">
                <ExitIcon className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-ink-primary">
                Pengakhiran Sewa Lebih Awal — {selectedSewa.nama_penyewa} ({selectedSewa.no_kamar})
              </h2>
            </div>
            <button
              onClick={() => setMode('none')}
              className="w-9 h-9 rounded-xl text-ink-muted hover:text-ink-primary hover:bg-blush-100 flex items-center justify-center transition-colors"
              aria-label="Tutup formulir"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {selectedSewa.tagihan_belum_lunas > 0 && (
            <AlertBanner type="warn" className="mb-4">
              Peringatan: Penyewa ini masih memiliki {selectedSewa.tagihan_belum_lunas} tagihan belum lunas.
            </AlertBanner>
          )}
          <form onSubmit={handleAkhiriSewa} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Tanggal Keluar Penyewa</label>
              <input type="date" value={tglKeluar} onChange={(e) => setTglKeluar(e.target.value)} className="input" required />
            </div>
            <div>
              <label className="label">Sisa Masa Sewa (Otomatis)</label>
              <div className="min-h-[44px] md:min-h-[42px] px-3.5 py-2.5 text-sm bg-blush-50/90 border border-blush-200 rounded-xl font-bold text-ink-primary flex items-center">
                {sisaHariPreview} Hari (Berakhir: {formatDateId(selectedSewa.tgl_berakhir)})
              </div>
            </div>
            <div>
              <label className="label">Keputusan Pemilik (AB-07)</label>
              <select value={keputusan} onChange={(e) => setKeputusan(e.target.value)} className="input">
                <option value="Tidak Ada Pengembalian (AB-07)">Tidak Ada Pengembalian (AB-07)</option>
                <option value="Pertimbangan Khusus Pemilik">Pertimbangan Khusus Pemilik</option>
              </select>
            </div>
            <div>
              <label className="label">Catatan Keputusan Pemilik</label>
              <input type="text" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Alasan atau kesepakatan khusus..." className="input" />
            </div>
            <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
              <span className="text-xs text-ink-secondary">
                Tidak ada pengembalian yang dihitung otomatis oleh sistem.
              </span>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" onClick={() => setMode('none')} className="btn-secondary">Batal</button>
                <button type="submit" className="btn-danger">Konfirmasi Akhiri Sewa</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Daftar Sewa */}
      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-6 h-6" />}
            message="Tidak ada data penyewaan untuk periode ini."
          />
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="mobile-card-list">
              {filtered.map((s, idx) => (
                <div
                  key={s.id_sewa}
                  className="mobile-card-item animate-fade-up"
                  style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-extrabold text-ink-primary">{s.nama_penyewa}</p>
                      <p className="text-[13px] font-bold text-blush-600">Kamar {s.no_kamar}</p>
                    </div>
                    <span className={s.status_sewa === 'Aktif' ? 'badge-mint' : 'badge-plum'}>
                      {s.status_sewa}
                    </span>
                  </div>
                  <div className="text-[13px] text-ink-secondary space-y-1">
                    <p>
                      <span className="font-semibold text-ink-primary">{s.periode}</span>{' '}
                      <span className="nominal text-ink-primary">({formatRupiah(s.nominal_tarif)})</span>
                    </p>
                    <p>{formatDateId(s.tgl_mulai)} – {formatDateId(s.tgl_berakhir)}</p>
                  </div>
                  {s.status_sewa === 'Aktif' ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => { setSelectedSewa(s); setMode('pindah'); setErr(''); }}
                        className="btn-secondary btn-sm w-full"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>Pindah</span>
                      </button>
                      <button
                        onClick={() => { setSelectedSewa(s); setMode('akhiri'); setErr(''); }}
                        className="btn-danger-outline btn-sm w-full"
                      >
                        <ExitIcon className="w-3.5 h-3.5" />
                        <span>Akhiri</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-ink-muted pt-1">{s.keputusan_sisa_sewa || '-'}</p>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block table-wrap">
              <table className="table-base">
                <thead className="table-head">
                  <tr>
                    <th className="table-th">Nama Penyewa</th>
                    <th className="table-th">Kamar</th>
                    <th className="table-th">Periode Sewa</th>
                    <th className="table-th">Mulai – Berakhir</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="table-tbody">
                  {filtered.map((s, idx) => (
                    <tr
                      key={s.id_sewa}
                      className="table-row animate-fade-up"
                      style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                    >
                      <td className="table-td font-bold text-ink-primary">{s.nama_penyewa}</td>
                      <td className="table-td font-bold text-blush-600 whitespace-nowrap">{s.no_kamar}</td>
                      <td className="table-td text-ink-secondary whitespace-nowrap">
                        {s.periode}{' '}
                        <span className="nominal text-ink-primary">({formatRupiah(s.nominal_tarif)})</span>
                      </td>
                      <td className="table-td text-ink-secondary whitespace-nowrap">
                        {formatDateId(s.tgl_mulai)} – {formatDateId(s.tgl_berakhir)}
                      </td>
                      <td className="table-td">
                        <span className={s.status_sewa === 'Aktif' ? 'badge-mint' : 'badge-plum'}>
                          {s.status_sewa}
                        </span>
                      </td>
                      <td className="table-td text-right whitespace-nowrap">
                        {s.status_sewa === 'Aktif' ? (
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => { setSelectedSewa(s); setMode('pindah'); setErr(''); }}
                              className="btn-secondary btn-sm"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              <span>Pindah</span>
                            </button>
                            <button
                              onClick={() => { setSelectedSewa(s); setMode('akhiri'); setErr(''); }}
                              className="btn-danger-outline btn-sm"
                            >
                              <ExitIcon className="w-3.5 h-3.5" />
                              <span>Akhiri</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-ink-muted">{s.keputusan_sisa_sewa || '-'}</span>
                        )}
                      </td>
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

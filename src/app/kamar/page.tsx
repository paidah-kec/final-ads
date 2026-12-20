'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { Kamar, Tarif } from '@/lib/types';
import { formatRupiah } from '@/lib/format';
import { Plus, Search, Edit2, X, BedDouble } from 'lucide-react';
import AlertBanner from '@/components/AlertBanner';
import EmptyState from '@/components/EmptyState';

export default function KamarPage() {
  const [kamarList, setKamarList] = useState<Kamar[]>([]);
  const [tarifList, setTarifList] = useState<Tarif[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'Semua' | 'Kosong' | 'Terisi'>('Semua');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Kamar | null>(null);

  const [noKamar, setNoKamar] = useState('');
  const [ukuran, setUkuran] = useState('3 x 5 meter');
  const [fasilitas, setFasilitas] = useState('Jendela, WC umum luar, parkir, air PDAM, listrik gratis');
  const [statusKamar, setStatusKamar] = useState<'Kosong' | 'Terisi'>('Kosong');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const res = await fetch('/api/kamar', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal memuat data kamar (HTTP ${res.status}).`);
        return;
      }
      setKamarList(json?.kamar || []);
      setTarifList(json?.tarif || []);
    } catch {
      setErr('Gagal terhubung ke server saat memuat data kamar.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setNoKamar('');
    setUkuran('3 x 5 meter');
    setFasilitas('Jendela, WC umum luar, parkir, air PDAM, listrik gratis');
    setStatusKamar('Kosong');
    setShowForm(true);
    setErr('');
  };

  const openEdit = (k: Kamar) => {
    setEditing(k);
    setNoKamar(k.no_kamar);
    setUkuran(k.ukuran);
    setFasilitas(k.fasilitas);
    setStatusKamar(k.status_kamar);
    setShowForm(true);
    setErr('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    const method = editing ? 'PUT' : 'POST';
    const payload = editing
      ? { id_kamar: editing.id_kamar, no_kamar: noKamar, ukuran, fasilitas, status_kamar: statusKamar }
      : { no_kamar: noKamar, ukuran, fasilitas, status_kamar: statusKamar };

    try {
      const res = await fetch('/api/kamar', {
        method,
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal menyimpan data kamar (HTTP ${res.status}).`);
        return;
      }
      setMsg(editing ? 'Data kamar berhasil diperbarui.' : 'Kamar baru berhasil ditambahkan.');
      setShowForm(false);
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat menyimpan data kamar.');
    }
  };

  const filtered = kamarList.filter((k) => {
    const matchStatus = filter === 'Semua' || k.status_kamar === filter;
    const matchSearch = k.no_kamar.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const countKosong = kamarList.filter((k) => k.status_kamar === 'Kosong').length;
  const countTerisi = kamarList.filter((k) => k.status_kamar === 'Terisi').length;
  const tarifText = tarifList.map((t) => `${formatRupiah(t.nominal)}/${t.periode.toLowerCase()}`).join(' · ');

  return (
    <AppShell
      title="Pengelolaan Kamar"
      subtitle="Kelola data kamar, ukuran, fasilitas, dan status ketersediaan Kos Nabila"
    >
      {msg && <AlertBanner type="success">{msg}</AlertBanner>}
      {err && <AlertBanner type="error">{err}</AlertBanner>}

      {/* Controls */}
      <div className="card p-4 sm:p-5 mb-5 flex flex-col lg:flex-row gap-3.5 lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor kamar (mis. K-01)..."
            className="input pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['Semua', 'Kosong', 'Terisi'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={filter === st ? 'filter-chip-active' : 'filter-chip-idle'}
            >
              {st} ({st === 'Semua' ? kamarList.length : st === 'Kosong' ? countKosong : countTerisi})
            </button>
          ))}
          <button onClick={openAdd} className="btn-primary">
            <Plus className="w-4 h-4" />
            <span>Tambah Kamar</span>
          </button>
        </div>
      </div>

      {/* Form Modal / Panel */}
      {showForm && (
        <div className="form-panel">
          <div className="flex items-center justify-between gap-2 mb-5 pb-3 border-b border-blush-100">
            <div className="flex items-center gap-2.5">
              <div className="icon-chip w-9 h-9 rounded-xl">
                <BedDouble className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-ink-primary">
                {editing ? `Edit Kamar ${editing.no_kamar}` : 'Tambah Kamar Baru'}
              </h2>
            </div>
            <button
              onClick={() => setShowForm(false)}
              className="w-9 h-9 rounded-xl text-ink-muted hover:text-ink-primary hover:bg-blush-100 flex items-center justify-center transition-colors"
              aria-label="Tutup formulir"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Nomor Kamar</label>
              <input
                type="text"
                value={noKamar}
                onChange={(e) => setNoKamar(e.target.value)}
                placeholder="K-13"
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Ukuran Kamar</label>
              <input
                type="text"
                value={ukuran}
                onChange={(e) => setUkuran(e.target.value)}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Status Ketersediaan</label>
              <select
                value={statusKamar}
                onChange={(e) => setStatusKamar(e.target.value as 'Kosong' | 'Terisi')}
                className="input"
              >
                <option value="Kosong">Kosong</option>
                <option value="Terisi">Terisi</option>
              </select>
            </div>
            <div>
              <label className="label">Fasilitas</label>
              <input
                type="text"
                value={fasilitas}
                onChange={(e) => setFasilitas(e.target.value)}
                className="input"
                required
              />
            </div>
            <div className="sm:col-span-2 flex flex-wrap justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn-secondary"
              >
                Batal
              </button>
              <button type="submit" className="btn-primary">
                Simpan Data Kamar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table / Cards */}
      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<BedDouble className="w-6 h-6" />}
            message="Tidak ada data kamar yang cocok."
          />
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="mobile-card-list">
              {filtered.map((k, idx) => (
                <div
                  key={k.id_kamar}
                  className="mobile-card-item animate-fade-up"
                  style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-extrabold text-ink-primary">{k.no_kamar}</p>
                      <p className="text-[13px] text-ink-secondary">{k.ukuran}</p>
                    </div>
                    <span className={k.status_kamar === 'Kosong' ? 'badge-mint' : 'badge-rose'}>
                      {k.status_kamar}
                    </span>
                  </div>
                  <p className="text-[13px] text-ink-secondary leading-relaxed">{k.fasilitas}</p>
                  <p className="text-xs font-medium text-ink-primary bg-blush-50/90 border border-blush-200/70 rounded-xl px-3 py-2 nominal">
                    {tarifText}
                  </p>
                  <div className="pt-1">
                    <button
                      onClick={() => openEdit(k)}
                      className="btn-secondary btn-sm w-full"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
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
                    <th className="table-th">No. Kamar</th>
                    <th className="table-th">Ukuran</th>
                    <th className="table-th">Fasilitas</th>
                    <th className="table-th">Tarif (Bln / Smt / Thn)</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="table-tbody">
                  {filtered.map((k, idx) => (
                    <tr
                      key={k.id_kamar}
                      className="table-row animate-fade-up"
                      style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                    >
                      <td className="table-td font-extrabold text-ink-primary whitespace-nowrap">
                        {k.no_kamar}
                      </td>
                      <td className="table-td text-ink-secondary whitespace-nowrap">{k.ukuran}</td>
                      <td className="table-td text-ink-secondary max-w-xs">{k.fasilitas}</td>
                      <td className="table-td text-ink-primary text-[13px] font-medium tabular-nums">
                        {tarifText}
                      </td>
                      <td className="table-td">
                        <span className={k.status_kamar === 'Kosong' ? 'badge-mint' : 'badge-rose'}>
                          {k.status_kamar}
                        </span>
                      </td>
                      <td className="table-td text-right">
                        <button
                          onClick={() => openEdit(k)}
                          className="btn-secondary btn-sm"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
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
    </AppShell>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { Penyewa } from '@/lib/types';
import { Plus, Search, Edit2, X, Users } from 'lucide-react';
import AlertBanner from '@/components/AlertBanner';
import EmptyState from '@/components/EmptyState';

export default function PenyewaPage() {
  const [list, setList] = useState<Penyewa[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Penyewa | null>(null);

  const [nama, setNama] = useState('');
  const [noHp, setNoHp] = useState('');
  const [identitas, setIdentitas] = useState('');
  const [alamatAsal, setAlamatAsal] = useState('');
  const [kontakDarurat, setKontakDarurat] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const res = await fetch('/api/penyewa', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal memuat data penyewa (HTTP ${res.status}).`);
        return;
      }
      setList(json?.penyewa || []);
    } catch {
      setErr('Gagal terhubung ke server saat memuat data penyewa.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setNama('');
    setNoHp('');
    setIdentitas('');
    setAlamatAsal('');
    setKontakDarurat('');
    setShowForm(true);
    setErr('');
  };

  const openEdit = (p: Penyewa) => {
    setEditing(p);
    setNama(p.nama);
    setNoHp(p.no_hp);
    setIdentitas(p.identitas);
    setAlamatAsal(p.alamat_asal || '');
    setKontakDarurat(p.kontak_darurat || '');
    setShowForm(true);
    setErr('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    const method = editing ? 'PUT' : 'POST';
    const payload = editing
      ? { id_penyewa: editing.id_penyewa, nama, no_hp: noHp, identitas, alamat_asal: alamatAsal, kontak_darurat: kontakDarurat }
      : { nama, no_hp: noHp, identitas, alamat_asal: alamatAsal, kontak_darurat: kontakDarurat };

    try {
      const res = await fetch('/api/penyewa', {
        method,
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal menyimpan data penyewa (HTTP ${res.status}).`);
        return;
      }
      setMsg(editing ? 'Data penyewa berhasil diperbarui.' : 'Penyewa baru berhasil ditambahkan.');
      setShowForm(false);
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat menyimpan data penyewa.');
    }
  };

  const filtered = list.filter(
    (p) =>
      p.nama.toLowerCase().includes(search.toLowerCase()) ||
      p.no_hp.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell
      title="Pengelolaan Penyewa"
      subtitle="Mencatat, melihat, dan memperbarui identitas penyewa Kos Nabila"
    >
      {msg && <AlertBanner type="success">{msg}</AlertBanner>}
      {err && <AlertBanner type="error">{err}</AlertBanner>}

      <div className="card p-4 sm:p-5 mb-5 flex flex-col sm:flex-row gap-3.5 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama penyewa atau nomor kontak..."
            className="input pl-10"
          />
        </div>
        <button onClick={openAdd} className="btn-primary self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          <span>Tambah Penyewa</span>
        </button>
      </div>

      {showForm && (
        <div className="form-panel">
          <div className="flex items-center justify-between gap-2 mb-5 pb-3 border-b border-blush-100">
            <div className="flex items-center gap-2.5">
              <div className="icon-chip w-9 h-9 rounded-xl">
                <Users className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-ink-primary">
                {editing ? `Edit Identitas: ${editing.nama}` : 'Formulir Identitas Penyewa Baru'}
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
              <label className="label">Nama Lengkap (sesuai KTP)</label>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Nomor Kontak (WhatsApp/HP)</label>
              <input
                type="text"
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                placeholder="0812-3456-7890"
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Nomor Identitas (NIK / SIM)</label>
              <input
                type="text"
                value={identitas}
                onChange={(e) => setIdentitas(e.target.value)}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Kontak Darurat</label>
              <input
                type="text"
                value={kontakDarurat}
                onChange={(e) => setKontakDarurat(e.target.value)}
                placeholder="Nama & nomor telepon keluarga"
                className="input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Alamat Asal</label>
              <input
                type="text"
                value={alamatAsal}
                onChange={(e) => setAlamatAsal(e.target.value)}
                className="input"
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
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            message="Tidak ada data penyewa yang cocok."
          />
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="mobile-card-list">
              {filtered.map((p, idx) => (
                <div
                  key={p.id_penyewa}
                  className="mobile-card-item animate-fade-up"
                  style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
                >
                  <div>
                    <p className="text-base font-extrabold text-ink-primary">{p.nama}</p>
                    <p className="text-[13px] font-medium text-blush-600">{p.no_hp}</p>
                  </div>
                  <div className="text-[13px] text-ink-secondary space-y-1">
                    <p>
                      <span className="font-semibold text-ink-primary">NIK / Identitas:</span>{' '}
                      <span className="font-mono">{p.identitas}</span>
                    </p>
                    <p>
                      <span className="font-semibold text-ink-primary">Alamat Asal:</span>{' '}
                      {p.alamat_asal || '-'}
                    </p>
                  </div>
                  <div className="pt-1">
                    <button
                      onClick={() => openEdit(p)}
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
                    <th className="table-th">Nama Penyewa</th>
                    <th className="table-th">Nomor Kontak</th>
                    <th className="table-th">NIK / Identitas</th>
                    <th className="table-th">Alamat Asal</th>
                    <th className="table-th text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="table-tbody">
                  {filtered.map((p, idx) => (
                    <tr
                      key={p.id_penyewa}
                      className="table-row animate-fade-up"
                      style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                    >
                      <td className="table-td font-bold text-ink-primary">{p.nama}</td>
                      <td className="table-td text-ink-secondary whitespace-nowrap">{p.no_hp}</td>
                      <td className="table-td font-mono text-[13px] text-ink-secondary whitespace-nowrap">
                        {p.identitas}
                      </td>
                      <td className="table-td text-ink-secondary">{p.alamat_asal || '-'}</td>
                      <td className="table-td text-right">
                        <button
                          onClick={() => openEdit(p)}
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

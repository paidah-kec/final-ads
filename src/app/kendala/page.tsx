'use client';

import React, { useEffect, useState } from 'react';
import AppShell from '@/components/AppShell';
import { formatDateId } from '@/lib/format';
import { Peran } from '@/lib/types';
import { Send, Wrench } from 'lucide-react';
import AlertBanner from '@/components/AlertBanner';
import EmptyState from '@/components/EmptyState';

interface KendalaItem {
  id_kendala: number;
  judul: string;
  kategori_fasilitas: string;
  deskripsi: string;
  tgl_lapor: string;
  status_penanganan: 'Baru' | 'Diproses' | 'Selesai';
  nama_penyewa: string;
  no_kamar: string;
}

export default function KendalaPage() {
  const [list, setList] = useState<KendalaItem[]>([]);
  const [peran, setPeran] = useState<Peran>('Penyewa');

  const [judul, setJudul] = useState('');
  const [kategori, setKategori] = useState('WC umum');
  const [deskripsi, setDeskripsi] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const meRes = await fetch('/api/auth/me', { cache: 'no-store' });
      if (meRes.ok) {
        const me = await meRes.json();
        setPeran(me.user.peran);
      }
      const res = await fetch('/api/kendala', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal memuat laporan kendala (HTTP ${res.status}).`);
        return;
      }
      setList(json?.kendala || []);
    } catch {
      setErr('Gagal terhubung ke server saat memuat laporan kendala.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const res = await fetch('/api/kendala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ judul, kategori_fasilitas: kategori, deskripsi }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) return setErr(json?.error || `Gagal mengirim laporan kendala (HTTP ${res.status}).`);
      setMsg('Laporan kendala fasilitas berhasil dikirim dengan status Baru.');
      setJudul('');
      setDeskripsi('');
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat mengirim laporan kendala.');
    }
  };

  const handleUpdateStatus = async (id_kendala: number, status_penanganan: string) => {
    setMsg('');
    setErr('');
    try {
      const res = await fetch('/api/kendala', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ id_kendala, status_penanganan }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErr(json?.error || `Gagal memperbarui status kendala (HTTP ${res.status}).`);
        await load();
        return;
      }
      setMsg('Status penanganan kendala diperbarui.');
      await load();
    } catch {
      setErr('Terjadi kesalahan koneksi saat memperbarui status kendala.');
      await load();
    }
  };

  const badgeClass = (st: string) => {
    if (st === 'Selesai') return 'badge-mint';
    if (st === 'Diproses') return 'badge-peach';
    return 'badge-plum';
  };

  const selectClass = (st: string) => {
    if (st === 'Selesai') return 'bg-mint-bg text-mint-text border-mint-border';
    if (st === 'Diproses') return 'bg-peach-bg text-peach-text border-peach-border';
    return 'bg-plum-bg text-plum-text border-plum-border';
  };

  return (
    <AppShell
      title="Kendala Fasilitas"
      subtitle="Pelaporan kendala fasilitas umum oleh Penyewa dan pembaruan status penanganan oleh Pengelola (KF-14)"
    >
      {msg && <AlertBanner type="success">{msg}</AlertBanner>}
      {err && <AlertBanner type="error">{err}</AlertBanner>}

      {peran === 'Penyewa' && (
        <div className="form-panel">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b border-blush-100">
            <div className="flex items-center gap-2.5">
              <div className="icon-chip w-9 h-9 rounded-xl">
                <Wrench className="w-4 h-4" />
              </div>
              <h2 className="text-[15px] font-bold text-ink-primary">
                Formulir Laporan Kendala Fasilitas Umum
              </h2>
            </div>
            <span className="badge-rose">Khusus Penyewa</span>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Judul Kendala</label>
              <input
                type="text"
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Contoh: Kran air WC umum lantai 1 bocor"
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Fasilitas Umum Terkait</label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="input"
              >
                <option value="WC umum">WC umum</option>
                <option value="Teras">Teras</option>
                <option value="Parkir & Listrik">Parkir & Listrik</option>
                <option value="Air PDAM">Air PDAM</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Deskripsi Kendala</label>
              <textarea
                rows={3}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Jelaskan kondisi kendala dan lokasi tepatnya agar segera ditindaklanjuti oleh Pengelola..."
                className="input leading-relaxed"
                required
              />
            </div>
            <div className="sm:col-span-2 flex justify-end pt-1">
              <button type="submit" className="btn-primary">
                <Send className="w-4 h-4" />
                <span>Kirim Laporan</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="card-header flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold text-ink-secondary uppercase tracking-wider">
            Daftar Laporan Kendala
          </h2>
          <span className="badge-rose">
            {peran === 'Penyewa' ? 'Hanya laporan milik Anda' : 'Semua laporan penyewa'}
          </span>
        </div>

        {list.length === 0 ? (
          <EmptyState
            icon={<Wrench className="w-6 h-6" />}
            message="Belum ada laporan kendala fasilitas."
          />
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="mobile-card-list">
              {list.map((k, idx) => (
                <div
                  key={k.id_kendala}
                  className="mobile-card-item animate-fade-up"
                  style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-base font-extrabold text-ink-primary">{k.judul}</p>
                      <p className="text-xs text-ink-muted mt-0.5">{formatDateId(k.tgl_lapor)}</p>
                    </div>
                    <span className={badgeClass(k.status_penanganan)}>
                      {k.status_penanganan}
                    </span>
                  </div>
                  <p className="text-[13px] text-ink-secondary leading-relaxed">
                    Fasilitas: <strong className="text-ink-primary">{k.kategori_fasilitas}</strong> — {k.deskripsi}
                  </p>
                  <p className="text-[13px] font-medium text-ink-secondary">
                    Pelapor: <span className="text-ink-primary">{k.nama_penyewa}</span>{' '}
                    <span className="text-blush-600 font-bold">({k.no_kamar})</span>
                  </p>
                  {peran !== 'Penyewa' && (
                    <div className="pt-1">
                      <select
                        value={k.status_penanganan}
                        onChange={(e) => handleUpdateStatus(k.id_kendala, e.target.value)}
                        className={`select-status w-full ${selectClass(k.status_penanganan)}`}
                      >
                        <option value="Baru">Baru</option>
                        <option value="Diproses">Diproses</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block table-wrap">
              <table className="table-base">
                <thead className="table-head">
                  <tr>
                    <th className="table-th">Tanggal</th>
                    <th className="table-th">Judul & Deskripsi</th>
                    <th className="table-th">Pelapor</th>
                    <th className="table-th">Status Penanganan</th>
                    {peran !== 'Penyewa' && <th className="table-th text-right">Perbarui Status</th>}
                  </tr>
                </thead>
                <tbody className="table-tbody">
                  {list.map((k, idx) => (
                    <tr
                      key={k.id_kendala}
                      className="table-row animate-fade-up"
                      style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                    >
                      <td className="table-td text-ink-secondary whitespace-nowrap">
                        {formatDateId(k.tgl_lapor)}
                      </td>
                      <td className="table-td">
                        <p className="font-bold text-ink-primary">{k.judul}</p>
                        <p className="text-[13px] text-ink-secondary mt-0.5 leading-relaxed">
                          Fasilitas: {k.kategori_fasilitas} — {k.deskripsi}
                        </p>
                      </td>
                      <td className="table-td text-ink-primary whitespace-nowrap">
                        {k.nama_penyewa}{' '}
                        <span className="text-blush-600 font-bold">({k.no_kamar})</span>
                      </td>
                      <td className="table-td">
                        <span className={badgeClass(k.status_penanganan)}>
                          {k.status_penanganan}
                        </span>
                      </td>
                      {peran !== 'Penyewa' && (
                        <td className="table-td text-right whitespace-nowrap">
                          <select
                            value={k.status_penanganan}
                            onChange={(e) => handleUpdateStatus(k.id_kendala, e.target.value)}
                            className={`select-status ${selectClass(k.status_penanganan)}`}
                          >
                            <option value="Baru">Baru</option>
                            <option value="Diproses">Diproses</option>
                            <option value="Selesai">Selesai</option>
                          </select>
                        </td>
                      )}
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

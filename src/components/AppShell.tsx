'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  BedDouble,
  Users,
  FileText,
  Receipt,
  CreditCard,
  BarChart3,
  Wrench,
  LogOut,
  Menu,
  X,
  Building2,
} from 'lucide-react';
import { SessionUser } from '@/lib/types';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  roles: Array<'Pemilik' | 'Pengelola' | 'Penyewa'>;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Dashboard & Hak Akses', icon: <LayoutDashboard className="w-4 h-4" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/kamar', label: 'Pengelolaan Kamar', icon: <BedDouble className="w-4 h-4" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/penyewa', label: 'Data Penyewa', icon: <Users className="w-4 h-4" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/penyewaan', label: 'Pengelolaan Penyewaan', icon: <FileText className="w-4 h-4" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/tagihan', label: 'Pengelolaan Tagihan', icon: <Receipt className="w-4 h-4" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/pembayaran', label: 'Pencatatan Pembayaran', icon: <CreditCard className="w-4 h-4" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/laporan', label: 'Laporan Keuangan', icon: <BarChart3 className="w-4 h-4" />, roles: ['Pemilik'] },
  { href: '/tagihan-saya', label: 'Tagihan & Riwayat', icon: <Receipt className="w-4 h-4" />, roles: ['Penyewa'] },
  { href: '/kendala', label: 'Kendala Fasilitas', icon: <Wrench className="w-4 h-4" />, roles: ['Penyewa', 'Pengelola', 'Pemilik'] },
];

export default function AppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthorized');
        return res.json();
      })
      .then((data) => {
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => {
        router.replace('/login');
      });
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm text-slate-500">Memuat sistem Kos Nabila...</div>
      </div>
    );
  }

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.peran));

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Mobile Topbar */}
      <header className="md:hidden flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-700"
            aria-label="Buka menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div>
            <p className="text-sm font-semibold text-slate-900 leading-tight">{title}</p>
            <p className="text-xs text-slate-500">{user.nama_lengkap} · {user.peran}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
          title="Keluar"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full shadow-xl flex flex-col justify-between p-4 z-50">
            <div>
              <div className="flex items-center gap-2 pb-4 mb-4 border-b border-slate-200">
                <Building2 className="w-6 h-6 text-emerald-700" />
                <div>
                  <p className="font-bold text-slate-900 text-sm">Kos Nabila</p>
                  <p className="text-xs text-slate-500">Sistem Penyewaan</p>
                </div>
              </div>
              <nav className="space-y-1">
                {visibleNav.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 w-full"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200 justify-between p-4">
        <div>
          <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-200">
            <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-slate-900 text-sm leading-tight">Kos Nabila</p>
              <p className="text-xs text-slate-500">Sistem Penyewaan</p>
            </div>
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 mb-2">
            Menu Utama
          </p>
          <nav className="space-y-1">
            {visibleNav.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-200">
          <div className="px-3 py-2 mb-2 bg-slate-50 rounded-lg">
            <p className="text-xs font-semibold text-slate-900 truncate">{user.nama_lengkap}</p>
            <p className="text-[11px] text-slate-500">Peran: {user.peran}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 w-full transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 min-w-0">
        <div className="hidden md:flex items-center justify-between bg-white border-b border-slate-200 px-6 py-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900">{title}</h1>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-900">{user.nama_lengkap}</p>
              <p className="text-xs text-slate-500">Peran: {user.peran}</p>
            </div>
          </div>
        </div>
        <div className="p-4 md:p-6 max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}

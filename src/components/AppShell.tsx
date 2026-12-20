'use client';

import React, { useEffect, useState, useRef } from 'react';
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
import AvatarInitials from '@/components/AvatarInitials';
import PageTransition from '@/components/PageTransition';
import { SkeletonShell } from '@/components/Skeleton';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  roles: Array<'Pemilik' | 'Pengelola' | 'Penyewa'>;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Dashboard & Hak Akses', icon: <LayoutDashboard className="w-[18px] h-[18px]" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/kamar', label: 'Pengelolaan Kamar', icon: <BedDouble className="w-[18px] h-[18px]" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/penyewa', label: 'Data Penyewa', icon: <Users className="w-[18px] h-[18px]" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/penyewaan', label: 'Pengelolaan Penyewaan', icon: <FileText className="w-[18px] h-[18px]" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/tagihan', label: 'Pengelolaan Tagihan', icon: <Receipt className="w-[18px] h-[18px]" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/pembayaran', label: 'Pencatatan Pembayaran', icon: <CreditCard className="w-[18px] h-[18px]" />, roles: ['Pemilik', 'Pengelola'] },
  { href: '/laporan', label: 'Laporan Keuangan', icon: <BarChart3 className="w-[18px] h-[18px]" />, roles: ['Pemilik'] },
  { href: '/tagihan-saya', label: 'Tagihan & Riwayat', icon: <Receipt className="w-[18px] h-[18px]" />, roles: ['Penyewa'] },
  { href: '/kendala', label: 'Kendala Fasilitas', icon: <Wrench className="w-[18px] h-[18px]" />, roles: ['Penyewa', 'Pengelola', 'Pemilik'] },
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
  const [drawerRendered, setDrawerRendered] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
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

  useEffect(() => {
    if (mobileOpen) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setDrawerRendered(true);
    } else if (drawerRendered) {
      closeTimerRef.current = setTimeout(() => {
        setDrawerRendered(false);
      }, 220);
    }
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, [mobileOpen, drawerRendered]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  };

  if (loading) {
    return <SkeletonShell label="Memuat sistem Kos Nabila..." />;
  }

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.peran));

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Mobile Topbar */}
      <header className="md:hidden flex items-center justify-between gap-2 bg-white/80 backdrop-blur-lg border-b border-blush-200/80 px-3 py-2.5 sticky top-0 z-30 shadow-rose-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="w-11 h-11 rounded-xl border border-blush-200 bg-blush-50/90 hover:bg-blush-100 text-ink-primary flex items-center justify-center shrink-0 transition-[transform,background-color] duration-150 active:scale-[0.96]"
            aria-label="Buka menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-ink-primary leading-tight truncate">{title}</p>
            <p className="text-xs text-ink-secondary truncate">{user.nama_lengkap} · {user.peran}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-11 h-11 rounded-xl text-ink-secondary hover:text-berry-text hover:bg-berry-bg flex items-center justify-center shrink-0 transition-[transform,background-color,color] duration-150 active:scale-[0.96]"
          title="Keluar"
        >
          <LogOut className="w-[18px] h-[18px]" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {drawerRendered && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div
            className={`fixed inset-0 bg-ink-primary/35 backdrop-blur-[2px] ${
              mobileOpen ? 'animate-fade-in' : 'animate-fade-out'
            }`}
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className={`relative w-72 max-w-[82vw] h-full bg-gradient-to-b from-white via-blush-50 to-blush-100 shadow-rose-lg flex flex-col justify-between p-4 z-50 border-r border-blush-200 ${
              mobileOpen ? 'animate-slide-in-left' : 'animate-slide-out-left'
            }`}
          >
            <div className="overflow-y-auto">
              <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-blush-200/80">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blush-400 to-blush-600 text-white flex items-center justify-center shadow-btn-primary shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-extrabold text-ink-primary text-base leading-tight">Kos Nabila</p>
                    <p className="text-xs text-ink-secondary">Sistem Penyewaan</p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="w-10 h-10 rounded-xl text-ink-secondary hover:bg-blush-100 flex items-center justify-center"
                  aria-label="Tutup menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted px-3 mb-2">
                Menu Utama
              </p>
              <nav className="space-y-1">
                {visibleNav.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`group flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-[transform,background-color,color,box-shadow] duration-150 active:scale-[0.98] ${
                        active
                          ? 'bg-blush-600 text-white shadow-rose-xs'
                          : 'text-ink-secondary hover:bg-blush-100/90 hover:text-ink-primary'
                      }`}
                    >
                      <span className={`shrink-0 ${active ? 'text-white' : 'text-blush-600'}`}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
            <div className="pt-4 border-t border-blush-200/80 space-y-2.5">
              <div className="flex items-center gap-3 px-3 py-2.5 bg-white/80 rounded-2xl border border-blush-200/70">
                <AvatarInitials name={user.nama_lengkap} size="sm" />
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-ink-primary truncate">{user.nama_lengkap}</p>
                  <p className="text-xs text-ink-secondary">Peran: {user.peran}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2.5 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold text-berry-text bg-berry-bg/70 hover:bg-berry-bg border border-berry-border/80 w-full transition-[transform,background-color] duration-150 active:scale-[0.98]"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-[268px] md:flex-col md:fixed md:inset-y-0 bg-gradient-to-b from-white/95 via-blush-50/95 to-blush-100/90 backdrop-blur-md border-r border-blush-200/80 justify-between p-4 shadow-rose-sm z-30">
        <div className="overflow-y-auto pr-0.5">
          <div className="flex items-center gap-3 pb-5 mb-5 border-b border-blush-200/75 px-1">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blush-400 to-blush-600 text-white flex items-center justify-center shadow-btn-primary shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-extrabold text-ink-primary text-base leading-tight tracking-tight">
                Kos Nabila
              </p>
              <p className="text-xs font-medium text-ink-secondary">Sistem Penyewaan</p>
            </div>
          </div>

          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted px-3 mb-2.5">
            Menu Utama
          </p>
          <nav className="space-y-1">
            {visibleNav.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-[transform,background-color,color,box-shadow] duration-150 active:scale-[0.98] ${
                    active
                      ? 'bg-blush-600 text-white shadow-rose-xs'
                      : 'text-ink-secondary hover:bg-white/85 hover:text-ink-primary'
                  }`}
                >
                  <span className={`shrink-0 ${active ? 'text-white' : 'text-blush-600'}`}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 mt-4 border-t border-blush-200/75 space-y-2.5">
          <div className="flex items-center gap-3 px-3 py-2.5 bg-white/80 rounded-2xl border border-blush-200/75 shadow-rose-xs">
            <AvatarInitials name={user.nama_lengkap} size="sm" />
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-ink-primary truncate">{user.nama_lengkap}</p>
              <p className="text-xs text-ink-secondary truncate">Peran: {user.peran}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl text-[13.5px] font-semibold text-ink-secondary hover:text-berry-text hover:bg-berry-bg/85 border border-transparent hover:border-berry-border/80 w-full transition-[transform,background-color,color,border-color] duration-150 active:scale-[0.97]"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:pl-[268px] min-w-0">
        <div className="hidden md:flex items-center justify-between gap-4 sticky top-0 z-20 bg-white/75 backdrop-blur-xl border-b border-blush-200/75 px-7 lg:px-9 py-4 shadow-rose-xs">
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold text-ink-primary tracking-tight leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[13px] text-ink-secondary mt-0.5">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0 bg-white/75 border border-blush-200/70 rounded-2xl pl-4 pr-2.5 py-1.5 shadow-rose-xs">
            <div className="text-right">
              <p className="text-[13.5px] font-bold text-ink-primary leading-tight">
                {user.nama_lengkap}
              </p>
              <p className="text-xs text-ink-secondary">Peran: {user.peran}</p>
            </div>
            <AvatarInitials name={user.nama_lengkap} size="sm" />
          </div>
        </div>
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
          <PageTransition key={pathname}>{children}</PageTransition>
        </div>
      </main>
    </div>
  );
}

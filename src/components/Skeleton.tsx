'use client';

import React from 'react';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton ${className}`} />;
}

export function SkeletonDashboard({ label = 'Memuat ringkasan...' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card p-5 flex items-center justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3.5 w-36" />
            </div>
            <Skeleton className="w-12 h-12 rounded-2xl shrink-0" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5 space-y-4">
          <div className="flex justify-between">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-12 rounded-xl" />
        </div>
        <div className="card p-5 space-y-3">
          <div className="flex justify-between mb-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 rounded-xl" />
          ))}
        </div>
      </div>
      <div className="card p-5 space-y-3">
        <Skeleton className="h-5 w-44 mb-2" />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function SkeletonShell({ label = 'Memuat sistem Kos Nabila...' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="min-h-screen flex">
      <span className="sr-only">{label}</span>
      <aside className="hidden md:flex md:w-64 md:flex-col p-4 bg-white/70 border-r border-blush-200/70 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-blush-100">
          <Skeleton className="w-10 h-10 rounded-2xl shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        <div className="space-y-2 pt-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-10 rounded-xl" />
          ))}
        </div>
      </aside>
      <div className="flex-1 p-5 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
        <div className="flex items-center justify-between pb-4 border-b border-blush-200/60">
          <div className="space-y-2">
            <Skeleton className="h-6 w-52" />
            <Skeleton className="h-4 w-72 max-w-[60vw]" />
          </div>
          <Skeleton className="hidden md:block h-10 w-36 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  );
}

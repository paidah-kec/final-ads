'use client';

import React from 'react';

function getInitials(name: string): string {
  const cleaned = name
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function AvatarInitials({
  name,
  size = 'md',
}: {
  name: string;
  size?: 'sm' | 'md';
}) {
  const sizeClass = size === 'sm' ? 'w-9 h-9 text-xs' : 'w-10 h-10 text-[13px]';
  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} rounded-full bg-gradient-to-br from-blush-200 to-blush-300 text-ink-primary font-bold flex items-center justify-center shrink-0 border border-white/80 shadow-rose-xs`}
    >
      {getInitials(name)}
    </div>
  );
}

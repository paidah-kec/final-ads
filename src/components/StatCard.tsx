'use client';

import React from 'react';

type Tone = 'rose' | 'mint' | 'peach' | 'berry';

const TONE_CHIP: Record<Tone, string> = {
  rose: 'icon-chip',
  mint: 'icon-chip-mint',
  peach: 'icon-chip-peach',
  berry: 'icon-chip-berry',
};

const TONE_VALUE: Record<Tone, string> = {
  rose: 'text-ink-primary',
  mint: 'text-mint-text',
  peach: 'text-peach-text',
  berry: 'text-berry-text',
};

export default function StatCard({
  label,
  value,
  subtitle,
  icon,
  tone = 'rose',
  delayMs = 0,
}: {
  label: string;
  value: React.ReactNode;
  subtitle?: string;
  icon: React.ReactNode;
  tone?: Tone;
  delayMs?: number;
}) {
  return (
    <div
      className="card card-hover p-5 flex items-center justify-between gap-4 animate-fade-up"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
          {label}
        </p>
        <p className={`text-2xl sm:text-3xl font-extrabold mt-1.5 leading-tight nominal ${TONE_VALUE[tone]}`}>
          {value}
        </p>
        {subtitle && (
          <p className="text-[13px] text-ink-muted mt-1">{subtitle}</p>
        )}
      </div>
      <div className={`${TONE_CHIP[tone]} w-12 h-12 sm:w-14 sm:h-14`}>{icon}</div>
    </div>
  );
}

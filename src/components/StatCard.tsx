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
      className="card card-hover p-5 flex items-center justify-between gap-3.5 animate-fade-up min-w-0"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary break-words">
          {label}
        </p>
        <p className={`text-2xl xl:text-3xl font-extrabold mt-1.5 leading-tight nominal break-words ${TONE_VALUE[tone]}`}>
          {value}
        </p>
        {subtitle && (
          <p className="text-[13px] text-ink-muted mt-1 leading-snug break-words">{subtitle}</p>
        )}
      </div>
      <div className={`${TONE_CHIP[tone]} w-12 h-12 xl:w-14 xl:h-14 shrink-0`}>{icon}</div>
    </div>
  );
}

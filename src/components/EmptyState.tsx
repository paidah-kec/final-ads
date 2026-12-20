'use client';

import React from 'react';

export default function EmptyState({
  icon,
  message,
  className = '',
}: {
  icon: React.ReactNode;
  message: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center py-10 px-4 gap-3 ${className}`}>
      <div className="icon-chip w-12 h-12 rounded-2xl">{icon}</div>
      <p className="text-sm text-ink-secondary font-medium max-w-sm">{message}</p>
    </div>
  );
}

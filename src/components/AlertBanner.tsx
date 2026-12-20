'use client';

import React from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';

export default function AlertBanner({
  type,
  children,
  className = '',
}: {
  type: 'success' | 'warn' | 'error';
  children: React.ReactNode;
  className?: string;
}) {
  const variant =
    type === 'success'
      ? 'alert-success'
      : type === 'warn'
        ? 'alert-warn'
        : 'alert-error';

  const Icon =
    type === 'success'
      ? CheckCircle2
      : type === 'warn'
        ? AlertTriangle
        : AlertCircle;

  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`${variant} ${className}`}>
      <Icon className="w-5 h-5 shrink-0 mt-0.5" />
      <div className="min-w-0 leading-relaxed">{children}</div>
    </div>
  );
}

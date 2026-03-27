import React from 'react';

export function fmt$(v: number) {
  if (v >= 1000) return `$${v.toFixed(0)}`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  return `$${v.toFixed(4)}`;
}

export function fmtTokens(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return `${v}`;
}

export function fmtPct(v: number) {
  return `${(v * 100).toFixed(1)}%`;
}

const COLORS = [
  '#6366f1', '#10b981', '#f59e0b', '#3b82f6', '#ef4444',
  '#8b5cf6', '#06b6d4', '#f97316', '#84cc16', '#ec4899',
];

export function getColor(i: number) {
  return COLORS[i % COLORS.length];
}

interface EmptyProps { message?: string }
export function Empty({ message = 'No data' }: EmptyProps) {
  return (
    <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text2)', fontSize: 13 }}>
      {message}
    </div>
  );
}

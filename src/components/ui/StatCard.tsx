import React from 'react';

interface Props {
  label: string;
  value: string;
  sub?: string;
  color?: string;
  trend?: number; // positive = up, negative = down
}

export default function StatCard({ label, value, sub, color, trend }: Props) {
  return (
    <div style={{
      background: 'var(--bg2)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: '18px 20px',
    }}>
      <div style={{ fontSize: 11, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ fontSize: 26, fontWeight: 700, color: color || 'var(--text)', lineHeight: 1 }}>
        {value}
      </div>
      {(sub || trend !== undefined) && (
        <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
          {trend !== undefined && (
            <span style={{ fontSize: 11, color: trend >= 0 ? 'var(--red)' : 'var(--green)', fontWeight: 600 }}>
              {trend >= 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(1)}%
            </span>
          )}
          {sub && <span style={{ fontSize: 11, color: 'var(--text2)' }}>{sub}</span>}
        </div>
      )}
    </div>
  );
}

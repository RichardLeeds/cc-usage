import React from 'react';
import type { DateRangeValue } from '../../lib/types';
import { format } from 'date-fns';

interface Props {
  loading: boolean;
  onRefresh: () => void;
  dateRange: DateRangeValue;
  onDateRangeChange: (r: DateRangeValue) => void;
  loadedAt?: string;
}

const RANGES: { label: string; value: DateRangeValue['type'] }[] = [
  { label: 'Today', value: 'today' },
  { label: '7d', value: '7d' },
  { label: '30d', value: '30d' },
  { label: '90d', value: '90d' },
  { label: 'All', value: 'all' },
];

export default function TopBar({ loading, onRefresh, dateRange, onDateRangeChange, loadedAt }: Props) {
  return (
    <header style={{
      height: 52,
      background: 'var(--bg2)',
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      padding: '0 20px',
      gap: 12,
      flexShrink: 0,
      WebkitAppRegion: 'drag' as React.CSSProperties['WebkitAppRegion'],
    }}>
      <div style={{ flex: 1 }} />
      <div style={{ display: 'flex', gap: 4, WebkitAppRegion: 'no-drag' as React.CSSProperties['WebkitAppRegion'] }}>
        {RANGES.map(r => (
          <button
            key={r.value}
            onClick={() => onDateRangeChange({ type: r.value })}
            style={{
              padding: '4px 12px',
              borderRadius: 5,
              border: '1px solid',
              borderColor: dateRange.type === r.value ? 'var(--accent)' : 'var(--border)',
              background: dateRange.type === r.value ? 'var(--accent)' : 'transparent',
              color: dateRange.type === r.value ? '#fff' : 'var(--text2)',
              fontSize: 12,
              cursor: 'pointer',
              fontWeight: dateRange.type === r.value ? 600 : 400,
            }}
          >
            {r.label}
          </button>
        ))}
      </div>
      {loadedAt && (
        <span style={{ fontSize: 11, color: 'var(--text2)', WebkitAppRegion: 'no-drag' as React.CSSProperties['WebkitAppRegion'] }}>
          Updated {format(new Date(loadedAt), 'HH:mm:ss')}
        </span>
      )}
      <button
        onClick={onRefresh}
        disabled={loading}
        style={{
          padding: '5px 14px',
          borderRadius: 5,
          border: '1px solid var(--border)',
          background: 'transparent',
          color: loading ? 'var(--text2)' : 'var(--text)',
          fontSize: 12,
          cursor: loading ? 'not-allowed' : 'pointer',
          WebkitAppRegion: 'no-drag' as React.CSSProperties['WebkitAppRegion'],
        }}
      >
        {loading ? '...' : '↻ Refresh'}
      </button>
    </header>
  );
}

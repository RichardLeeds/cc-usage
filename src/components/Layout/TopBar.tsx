import React from 'react';
import type { DateRangeValue } from '../../lib/types';
import { format } from 'date-fns';
import { useLocale, useT } from '../../i18n/LocaleContext';
import type { TranslationKey } from '../../i18n/en';

interface Props {
  loading: boolean;
  onRefresh: () => void;
  dateRange: DateRangeValue;
  onDateRangeChange: (r: DateRangeValue) => void;
  loadedAt?: string;
}

const RANGES: { labelKey: TranslationKey; value: DateRangeValue['type'] }[] = [
  { labelKey: 'top.range.today', value: 'today' },
  { labelKey: 'top.range.7d',    value: '7d' },
  { labelKey: 'top.range.30d',   value: '30d' },
  { labelKey: 'top.range.90d',   value: '90d' },
  { labelKey: 'top.range.all',   value: 'all' },
];

export default function TopBar({ loading, onRefresh, dateRange, onDateRangeChange, loadedAt }: Props) {
  const t = useT();
  const { locale, setLocale } = useLocale();
  const noDrag = { WebkitAppRegion: 'no-drag' as React.CSSProperties['WebkitAppRegion'] };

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
      <div style={{ display: 'flex', gap: 4, ...noDrag }}>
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
            {t(r.labelKey)}
          </button>
        ))}
      </div>
      {loadedAt && (
        <span style={{ fontSize: 11, color: 'var(--text2)', ...noDrag }}>
          {t('top.updated', { time: format(new Date(loadedAt), 'HH:mm:ss') })}
        </span>
      )}
      <div style={{
        display: 'inline-flex',
        border: '1px solid var(--border)',
        borderRadius: 5,
        overflow: 'hidden',
        ...noDrag,
      }}>
        {(['en', 'zh'] as const).map(l => (
          <button
            key={l}
            onClick={() => setLocale(l)}
            style={{
              padding: '4px 10px',
              border: 'none',
              background: locale === l ? 'var(--accent)' : 'transparent',
              color: locale === l ? '#fff' : 'var(--text2)',
              fontSize: 11,
              fontWeight: locale === l ? 600 : 400,
              cursor: 'pointer',
              minWidth: 28,
            }}
          >
            {l === 'en' ? 'EN' : '中'}
          </button>
        ))}
      </div>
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
          ...noDrag,
        }}
      >
        {loading ? t('top.refreshing') : t('top.refresh')}
      </button>
    </header>
  );
}

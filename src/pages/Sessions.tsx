import React, { useState } from 'react';
import type { AggregatedData, SessionStat } from '../lib/types';
import Card from '../components/ui/Card';
import { fmt$, fmtTokens, Empty } from '../components/ui/helpers';
import { format, parseISO } from 'date-fns';
import { useT } from '../i18n/LocaleContext';

interface Props { data: AggregatedData | null }

export default function Sessions({ data }: Props) {
  const t = useT();
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 20;

  if (!data) return <Empty message={t('app.loadingShort')} />;

  const filtered = data.sessions.filter(s =>
    s.projectName.toLowerCase().includes(search.toLowerCase()) ||
    s.model.toLowerCase().includes(search.toLowerCase()) ||
    s.sessionId.includes(search)
  );

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const exportCSV = () => {
    const header = 'sessionId,project,model,startTime,endTime,cost,inputTokens,outputTokens,cacheWriteTokens,cacheReadTokens,messages,webSearch,webFetch';
    const rows = filtered.map(s =>
      [s.sessionId, s.projectName, s.model, s.startTime, s.endTime,
       s.cost.toFixed(6), s.inputTokens, s.outputTokens, s.cacheWriteTokens, s.cacheReadTokens,
       s.messageCount, s.webSearchRequests, s.webFetchRequests].join(',')
    );
    window.electronAPI.exportCSV([header, ...rows].join('\n'), 'sessions.csv');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card
        title={t('sessions.title', { n: filtered.length })}
        action={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(0); }}
              placeholder={t('sessions.search')}
              style={{
                background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 5,
                padding: '4px 10px', color: 'var(--text)', fontSize: 12, width: 240, outline: 'none',
              }}
            />
            <button onClick={exportCSV} style={{
              padding: '4px 12px', borderRadius: 5, border: '1px solid var(--border)',
              background: 'transparent', color: 'var(--text2)', fontSize: 12, cursor: 'pointer',
            }}>{t('sessions.exportCsv')}</button>
          </div>
        }
      >
        {filtered.length === 0 ? <Empty message={t('app.empty')} /> : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 1fr 1fr 30px', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
              {[
                t('sessions.col.project'),
                t('sessions.col.model'),
                t('sessions.col.start'),
                t('sessions.col.cost'),
                t('sessions.col.tokens'),
                t('sessions.col.msgs'),
                '',
              ].map((h, i) => (
                <div key={i} style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600 }}>{h}</div>
              ))}
            </div>
            {paged.map((s, i) => (
              <div key={s.sessionId}>
                <div
                  onClick={() => setExpanded(expanded === s.sessionId ? null : s.sessionId)}
                  style={{
                    display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 1fr 1fr 30px',
                    gap: 8, padding: '8px 0', cursor: 'pointer',
                    borderBottom: i < paged.length - 1 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <div style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={s.projectName}>{s.projectName}</div>
                  <div style={{ fontSize: 11, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.model.replace('claude-', '').replace(/-\d{8,}$/, '')}</div>
                  <div style={{ fontSize: 11, color: 'var(--text2)' }}>{format(parseISO(s.startTime), 'MM/dd HH:mm')}</div>
                  <div style={{ fontSize: 12, color: 'var(--accent2)', fontWeight: 600 }}>{fmt$(s.cost)}</div>
                  <div style={{ fontSize: 11, color: 'var(--text2)' }}>{fmtTokens(s.totalTokens)}</div>
                  <div style={{ fontSize: 11, color: 'var(--text2)' }}>{s.messageCount}</div>
                  <div style={{ fontSize: 11, color: 'var(--text2)', textAlign: 'center' }}>{expanded === s.sessionId ? '▲' : '▼'}</div>
                </div>
                {expanded === s.sessionId && <SessionDetail session={s} />}
              </div>
            ))}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 16 }}>
                <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                  style={{ padding: '4px 12px', borderRadius: 5, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text2)', fontSize: 12, cursor: page === 0 ? 'not-allowed' : 'pointer' }}>
                  {t('sessions.pager.prev')}
                </button>
                <span style={{ fontSize: 12, color: 'var(--text2)', alignSelf: 'center' }}>{page + 1} / {totalPages}</span>
                <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page === totalPages - 1}
                  style={{ padding: '4px 12px', borderRadius: 5, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text2)', fontSize: 12, cursor: page === totalPages - 1 ? 'not-allowed' : 'pointer' }}>
                  {t('sessions.pager.next')}
                </button>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

function SessionDetail({ session: s }: { session: SessionStat }) {
  const t = useT();
  const ms = new Date(s.endTime).getTime() - new Date(s.startTime).getTime();
  const mins = Math.floor(ms / 60000);
  const duration = mins < 1 ? t('sessions.duration.lt1') : t('sessions.duration.min', { n: mins });
  const items = [
    { label: t('sessions.detail.id'), value: s.sessionId },
    { label: t('sessions.detail.duration'), value: duration },
    { label: t('sessions.detail.input'), value: fmtTokens(s.inputTokens) },
    { label: t('sessions.detail.output'), value: fmtTokens(s.outputTokens) },
    { label: t('sessions.detail.cacheWrite'), value: fmtTokens(s.cacheWriteTokens) },
    { label: t('sessions.detail.cacheRead'), value: fmtTokens(s.cacheReadTokens) },
    { label: t('sessions.detail.webSearch'), value: String(s.webSearchRequests) },
    { label: t('sessions.detail.webFetch'), value: String(s.webFetchRequests) },
  ];
  return (
    <div style={{ background: 'var(--bg3)', borderRadius: 8, padding: '12px 14px', marginBottom: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
        {items.map(({ label, value }) => (
          <div key={label}>
            <div style={{ fontSize: 10, color: 'var(--text2)', marginBottom: 2 }}>{label}</div>
            <div style={{ fontSize: 12, fontWeight: 500, wordBreak: 'break-all' }}>{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

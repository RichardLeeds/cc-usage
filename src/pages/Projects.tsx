import React, { useState } from 'react';
import type { AggregatedData } from '../lib/types';
import Card from '../components/ui/Card';
import { fmt$, fmtTokens, Empty } from '../components/ui/helpers';
import { format, parseISO } from 'date-fns';
import { useT } from '../i18n/LocaleContext';

interface Props {
  data: AggregatedData | null;
  onOpenProject: (slug: string) => void;
}

type SortKey = 'cost' | 'tokens' | 'sessions' | 'lastActive';

export default function Projects({ data, onOpenProject }: Props) {
  const t = useT();
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('cost');

  if (!data) return <Empty message={t('app.loadingShort')} />;

  const filtered = data.projects
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortKey === 'cost') return b.cost - a.cost;
      if (sortKey === 'tokens') return b.totalTokens - a.totalTokens;
      if (sortKey === 'sessions') return b.sessions - a.sessions;
      return b.lastActive.localeCompare(a.lastActive);
    });

  const SortBtn = ({ k, label }: { k: SortKey; label: string }) => (
    <button onClick={() => setSortKey(k)} style={{
      padding: '3px 10px', borderRadius: 4, border: '1px solid',
      borderColor: sortKey === k ? 'var(--accent)' : 'var(--border)',
      background: sortKey === k ? 'var(--accent)' : 'transparent',
      color: sortKey === k ? '#fff' : 'var(--text2)', fontSize: 11, cursor: 'pointer',
    }}>{label}</button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card
        title={t('projects.title', { n: filtered.length })}
        action={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t('projects.search')}
              style={{
                background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 5,
                padding: '4px 10px', color: 'var(--text)', fontSize: 12, width: 200,
                outline: 'none',
              }}
            />
            <div style={{ display: 'flex', gap: 4 }}>
              <SortBtn k="cost" label={t('projects.sort.cost')} />
              <SortBtn k="tokens" label={t('projects.sort.tokens')} />
              <SortBtn k="sessions" label={t('projects.sort.sessions')} />
              <SortBtn k="lastActive" label={t('projects.sort.recent')} />
            </div>
          </div>
        }
      >
        {filtered.length === 0 ? <Empty message={t('app.empty')} /> : (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 30px', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
              {[
                t('projects.col.project'),
                t('projects.col.cost'),
                t('projects.col.tokens'),
                t('projects.col.sessions'),
                t('projects.col.lastActive'),
                '',
              ].map((h, i) => (
                <div key={i} style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600 }}>{h}</div>
              ))}
            </div>
            {filtered.map((p, i) => {
              const subCount = p.subPaths.length;
              return (
                <div
                  key={p.slug}
                  style={{
                    display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 30px',
                    gap: 8, padding: '9px 0',
                    borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none',
                    cursor: 'pointer',
                  }}
                  onClick={() => onOpenProject(p.slug)}
                >
                  <div style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={p.name}>
                    {p.name}
                    {subCount > 1 && (
                      <span style={{ marginLeft: 6, fontSize: 10, color: 'var(--text2)', opacity: 0.7 }}>
                        {t('projects.subBadge', { n: subCount })}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--accent2)', fontWeight: 600 }}>{fmt$(p.cost)}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{fmtTokens(p.totalTokens)}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{p.sessions}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{format(parseISO(p.lastActive), 'MM/dd HH:mm')}</div>
                  <div style={{ fontSize: 14, color: 'var(--text2)', textAlign: 'center' }}>›</div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

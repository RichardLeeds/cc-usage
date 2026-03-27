import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import type { AggregatedData, ProjectStat } from '../lib/types';
import Card from '../components/ui/Card';
import { fmt$, fmtTokens, getColor, Empty } from '../components/ui/helpers';
import { format, parseISO } from 'date-fns';

interface Props { data: AggregatedData | null }

type SortKey = 'cost' | 'tokens' | 'sessions' | 'lastActive';

export default function Projects({ data }: Props) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('cost');
  const [expanded, setExpanded] = useState<string | null>(null);

  if (!data) return <Empty message="Loading..." />;

  const filtered = data.projects
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortKey === 'cost') return b.cost - a.cost;
      if (sortKey === 'tokens') return b.totalTokens - a.totalTokens;
      if (sortKey === 'sessions') return b.sessions - a.sessions;
      return b.lastActive.localeCompare(a.lastActive);
    });

  const expandedProject = expanded ? data.projects.find(p => p.slug === expanded) : null;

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
        title={`Projects (${filtered.length})`}
        action={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search..."
              style={{
                background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 5,
                padding: '4px 10px', color: 'var(--text)', fontSize: 12, width: 160,
                outline: 'none',
              }}
            />
            <div style={{ display: 'flex', gap: 4 }}>
              <SortBtn k="cost" label="Cost" />
              <SortBtn k="tokens" label="Tokens" />
              <SortBtn k="sessions" label="Sessions" />
              <SortBtn k="lastActive" label="Recent" />
            </div>
          </div>
        }
      >
        {filtered.length === 0 ? <Empty /> : (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 40px', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
              {['Project', 'Cost', 'Tokens', 'Sessions', 'Last Active', ''].map(h => (
                <div key={h} style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600 }}>{h}</div>
              ))}
            </div>
            {filtered.map((p, i) => (
              <div key={p.slug}>
                <div
                  style={{
                    display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 40px',
                    gap: 8, padding: '9px 0',
                    borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none',
                    cursor: 'pointer',
                  }}
                  onClick={() => setExpanded(expanded === p.slug ? null : p.slug)}
                >
                  <div style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={p.name}>{p.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--accent2)', fontWeight: 600 }}>{fmt$(p.cost)}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{fmtTokens(p.totalTokens)}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{p.sessions}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{format(parseISO(p.lastActive), 'MM/dd HH:mm')}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)', textAlign: 'center' }}>{expanded === p.slug ? '▲' : '▼'}</div>
                </div>
                {expanded === p.slug && expandedProject && (
                  <ProjectDetail project={expandedProject} />
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function ProjectDetail({ project }: { project: ProjectStat }) {
  const modelData = Object.entries(project.models).map(([model, cost], i) => ({
    name: model.replace('claude-', '').replace('-20251001', ''),
    value: +cost.toFixed(4),
    color: getColor(i),
  }));

  const tokenData = [
    { name: 'Input', value: project.inputTokens },
    { name: 'Output', value: project.outputTokens },
    { name: 'Cache Write', value: project.cacheWriteTokens },
    { name: 'Cache Read', value: project.cacheReadTokens },
  ].filter(d => d.value > 0);

  return (
    <div style={{ background: 'var(--bg3)', borderRadius: 8, padding: 16, marginBottom: 8, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <div>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 8 }}>Model Cost Distribution</div>
        {modelData.length > 0 ? (
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie data={modelData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={55} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                {modelData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v: number) => [`$${v}`, 'Cost']} contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        ) : <Empty />}
      </div>
      <div>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 8 }}>Token Breakdown</div>
        <ResponsiveContainer width="100%" height={140}>
          <BarChart data={tokenData} layout="vertical" margin={{ left: 0, right: 10 }}>
            <XAxis type="number" tick={{ fill: 'var(--text2)', fontSize: 10 }} tickFormatter={v => fmtTokens(v)} />
            <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text2)', fontSize: 11 }} width={75} />
            <Tooltip formatter={(v: number) => [fmtTokens(v), 'Tokens']} contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', fontSize: 11 }} />
            <Bar dataKey="value" fill="var(--accent)" radius={[0, 3, 3, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

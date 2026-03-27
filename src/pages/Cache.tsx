import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import type { AggregatedData } from '../lib/types';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import { fmt$, fmtTokens, fmtPct, getColor, Empty } from '../components/ui/helpers';

interface Props { data: AggregatedData | null }

export default function Cache({ data }: Props) {
  if (!data) return <Empty message="Loading..." />;

  const totalInput = data.totalInputTokens + data.totalCacheReadTokens;
  const hitRate = totalInput > 0 ? data.totalCacheReadTokens / totalInput : 0;

  // Per-project cache stats
  const projectCacheData = data.projects
    .filter(p => p.cacheReadTokens + p.inputTokens > 0)
    .slice(0, 10)
    .map(p => {
      const total = p.inputTokens + p.cacheReadTokens;
      return {
        name: p.name.length > 16 ? p.name.slice(0, 14) + '…' : p.name,
        hitRate: total > 0 ? +((p.cacheReadTokens / total) * 100).toFixed(1) : 0,
        cacheRead: Math.round(p.cacheReadTokens / 1000),
        cacheWrite: Math.round(p.cacheWriteTokens / 1000),
      };
    })
    .sort((a, b) => b.hitRate - a.hitRate);

  // Per-model cache stats
  const modelCacheData = data.models.map((m, i) => {
    const total = m.inputTokens + m.cacheReadTokens;
    return {
      name: m.model.replace('claude-', '').replace('-20251001', ''),
      hitRate: total > 0 ? +((m.cacheReadTokens / total) * 100).toFixed(1) : 0,
      cacheRead: Math.round(m.cacheReadTokens / 1000),
      cacheWrite: Math.round(m.cacheWriteTokens / 1000),
      color: getColor(i),
    };
  });

  // Gauge-like display using a simple arc representation
  const gaugeData = [
    { name: 'Hit', value: hitRate * 100, color: 'var(--green)' },
    { name: 'Miss', value: (1 - hitRate) * 100, color: 'var(--bg3)' },
  ];

  const tokenBreakdown = [
    { name: 'Input', value: Math.round(data.totalInputTokens / 1000), color: '#6366f1' },
    { name: 'Output', value: Math.round(data.totalOutputTokens / 1000), color: '#10b981' },
    { name: 'Cache Write', value: Math.round(data.totalCacheWriteTokens / 1000), color: '#f59e0b' },
    { name: 'Cache Read', value: Math.round(data.totalCacheReadTokens / 1000), color: '#3b82f6' },
  ].filter(d => d.value > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <StatCard label="Cache Hit Rate" value={fmtPct(hitRate)} color="var(--green)" sub="read / (read + input)" />
        <StatCard label="Cache Savings" value={fmt$(data.cacheSavings)} color="var(--green)" sub="vs paying full input price" />
        <StatCard label="Cache Read Tokens" value={fmtTokens(data.totalCacheReadTokens)} sub="served from cache" />
        <StatCard label="Cache Write Tokens" value={fmtTokens(data.totalCacheWriteTokens)} sub="written to cache" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <Card title="Cache Hit Rate Gauge">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={gaugeData} dataKey="value"
                  cx="50%" cy="80%" outerRadius={100} innerRadius={65}
                  startAngle={180} endAngle={0}
                >
                  {gaugeData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div style={{ marginTop: -60, textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--green)' }}>{fmtPct(hitRate)}</div>
              <div style={{ fontSize: 11, color: 'var(--text2)' }}>cache hit rate</div>
            </div>
          </div>
        </Card>

        <Card title="Token Distribution (K)">
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={tokenBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%"
                outerRadius={70} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false} fontSize={10}>
                {tokenBreakdown.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip
                formatter={(v: number) => [`${v}K`, 'Tokens']}
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', fontSize: 11 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title="Cache Hit Rate by Project">
        {projectCacheData.length === 0 ? <Empty /> : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={projectCacheData} layout="vertical" margin={{ left: 0, right: 20, top: 5, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" tick={{ fill: 'var(--text2)', fontSize: 10 }} tickFormatter={v => `${v}%`} domain={[0, 100]} />
              <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text2)', fontSize: 11 }} width={120} />
              <Tooltip
                formatter={(v: number) => [`${v}%`, 'Hit Rate']}
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', fontSize: 11 }}
              />
              <Bar dataKey="hitRate" fill="var(--green)" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card>

      <Card title="Cache Stats by Model">
        {modelCacheData.length === 0 ? <Empty /> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {modelCacheData.map((m, i) => (
              <div key={m.name} style={{ background: 'var(--bg3)', borderRadius: 8, padding: '14px 16px', borderLeft: `3px solid ${m.color}` }}>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: 'var(--text2)' }}>Hit Rate</span>
                  <span style={{ fontSize: 12, color: 'var(--green)', fontWeight: 600 }}>{m.hitRate}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: 'var(--text2)' }}>Cache Read</span>
                  <span style={{ fontSize: 11 }}>{m.cacheRead}K</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, color: 'var(--text2)' }}>Cache Write</span>
                  <span style={{ fontSize: 11 }}>{m.cacheWrite}K</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

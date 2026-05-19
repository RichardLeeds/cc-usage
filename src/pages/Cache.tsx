import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import type { AggregatedData } from '../lib/types';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import { fmt$, fmtTokens, fmtPct, getColor, Empty } from '../components/ui/helpers';
import { useT } from '../i18n/LocaleContext';

interface Props { data: AggregatedData | null }

export default function Cache({ data }: Props) {
  const t = useT();
  if (!data) return <Empty message={t('app.loadingShort')} />;

  const totalInput = data.totalInputTokens + data.totalCacheReadTokens;
  const hitRate = totalInput > 0 ? data.totalCacheReadTokens / totalInput : 0;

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

  const modelCacheData = data.models.map((m, i) => {
    const total = m.inputTokens + m.cacheReadTokens;
    return {
      name: m.model.replace('claude-', '').replace(/-\d{8,}$/, ''),
      hitRate: total > 0 ? +((m.cacheReadTokens / total) * 100).toFixed(1) : 0,
      cacheRead: Math.round(m.cacheReadTokens / 1000),
      cacheWrite: Math.round(m.cacheWriteTokens / 1000),
      color: getColor(i),
    };
  });

  const gaugeData = [
    { name: 'Hit', value: hitRate * 100, color: 'var(--green)' },
    { name: 'Miss', value: (1 - hitRate) * 100, color: 'var(--bg3)' },
  ];

  const tokenBreakdown = [
    { name: t('models.col.input'), value: Math.round(data.totalInputTokens / 1000), color: '#6366f1' },
    { name: t('models.col.output'), value: Math.round(data.totalOutputTokens / 1000), color: '#10b981' },
    { name: t('models.col.cacheWrite'), value: Math.round(data.totalCacheWriteTokens / 1000), color: '#f59e0b' },
    { name: t('models.col.cacheRead'), value: Math.round(data.totalCacheReadTokens / 1000), color: '#3b82f6' },
  ].filter(d => d.value > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <StatCard label={t('cache.hitRate')} value={fmtPct(hitRate)} color="var(--green)" sub={t('cache.hitRate.sub')} />
        <StatCard label={t('cache.savings')} value={fmt$(data.cacheSavings)} color="var(--green)" sub={t('cache.savings.sub')} />
        <StatCard label={t('cache.readTokens')} value={fmtTokens(data.totalCacheReadTokens)} sub={t('cache.readTokens.sub')} />
        <StatCard label={t('cache.writeTokens')} value={fmtTokens(data.totalCacheWriteTokens)} sub={t('cache.writeTokens.sub')} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <Card title={t('cache.gauge')}>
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
              <div style={{ fontSize: 11, color: 'var(--text2)' }}>{t('cache.gaugeLabel')}</div>
            </div>
          </div>
        </Card>

        <Card title={t('cache.tokenDist')}>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={tokenBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%"
                outerRadius={70} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false} fontSize={10}>
                {tokenBreakdown.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip
                formatter={(v: number) => [`${v}K`, t('daily.tooltip.tokens')]}
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', fontSize: 11 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title={t('cache.byProject')}>
        {projectCacheData.length === 0 ? <Empty message={t('app.empty')} /> : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={projectCacheData} layout="vertical" margin={{ left: 0, right: 20, top: 5, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" tick={{ fill: 'var(--text2)', fontSize: 10 }} tickFormatter={v => `${v}%`} domain={[0, 100]} />
              <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text2)', fontSize: 11 }} width={120} />
              <Tooltip
                formatter={(v: number) => [`${v}%`, t('cache.row.hitRate')]}
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', fontSize: 11 }}
              />
              <Bar dataKey="hitRate" fill="var(--green)" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card>

      <Card title={t('cache.byModel')}>
        {modelCacheData.length === 0 ? <Empty message={t('app.empty')} /> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {modelCacheData.map((m) => (
              <div key={m.name} style={{ background: 'var(--bg3)', borderRadius: 8, padding: '14px 16px', borderLeft: `3px solid ${m.color}` }}>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: 'var(--text2)' }}>{t('cache.row.hitRate')}</span>
                  <span style={{ fontSize: 12, color: 'var(--green)', fontWeight: 600 }}>{m.hitRate}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: 'var(--text2)' }}>{t('cache.row.read')}</span>
                  <span style={{ fontSize: 11 }}>{m.cacheRead}K</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, color: 'var(--text2)' }}>{t('cache.row.write')}</span>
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

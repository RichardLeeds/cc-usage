import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { AggregatedData } from '../lib/types';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import { fmt$, fmtTokens, Empty } from '../components/ui/helpers';
import { useT } from '../i18n/LocaleContext';

interface Props { data: AggregatedData | null }

export default function Hourly({ data }: Props) {
  const t = useT();
  const [metric, setMetric] = useState<'cost' | 'tokens'>('cost');

  if (!data) return <Empty message={t('app.loadingShort')} />;

  const chartData = data.hourly.map(h => ({
    hour: `${String(h.hour).padStart(2, '0')}:00`,
    value: metric === 'cost' ? +h.cost.toFixed(4) : Math.round(h.totalTokens / 1000),
    raw: h,
  }));

  const maxVal = Math.max(...chartData.map(d => d.value), 0.0001);
  const peakHour = data.hourly.reduce((best, h) => h.cost > best.cost ? h : best, data.hourly[0]);
  const totalActive = data.hourly.filter(h => h.cost > 0).length;

  const workCost = data.hourly.filter(h => h.hour >= 9 && h.hour < 18).reduce((s, h) => s + h.cost, 0);
  const offCost = data.hourly.filter(h => h.hour < 9 || h.hour >= 18).reduce((s, h) => s + h.cost, 0);
  const totalCost = workCost + offCost || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <StatCard label={t('hourly.peakHour')} value={`${String(peakHour?.hour ?? 0).padStart(2, '0')}:00`} sub={peakHour ? fmt$(peakHour.cost) : '-'} color="var(--yellow)" />
        <StatCard label={t('hourly.activeHours')} value={`${totalActive}/24`} sub={t('hourly.activeHours.sub')} />
        <StatCard label={t('hourly.workHours')} value={fmt$(workCost)} sub={t('hourly.offHours.subPct', { pct: ((workCost / totalCost) * 100).toFixed(0) })} />
        <StatCard label={t('hourly.offHours')} value={fmt$(offCost)} sub={t('hourly.offHours.subPct', { pct: ((offCost / totalCost) * 100).toFixed(0) })} />
      </div>

      <Card
        title={t('hourly.distribution')}
        action={
          <div style={{ display: 'flex', gap: 4 }}>
            {(['cost', 'tokens'] as const).map(m => (
              <button key={m} onClick={() => setMetric(m)} style={{
                padding: '3px 10px', borderRadius: 4, border: '1px solid',
                borderColor: metric === m ? 'var(--accent)' : 'var(--border)',
                background: metric === m ? 'var(--accent)' : 'transparent',
                color: metric === m ? '#fff' : 'var(--text2)', fontSize: 11, cursor: 'pointer',
              }}>{m === 'cost' ? t('daily.metric.cost') : t('daily.metric.tokens')}</button>
            ))}
          </div>
        }
      >
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="hour" tick={{ fill: 'var(--text2)', fontSize: 10 }} tickLine={false} interval={1} />
            <YAxis tick={{ fill: 'var(--text2)', fontSize: 11 }} tickLine={false}
              tickFormatter={v => metric === 'cost' ? `$${v}` : `${v}K`} width={50} />
            <Tooltip
              contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12 }}
              formatter={(v: number) => metric === 'cost' ? [`$${v}`, t('daily.tooltip.cost')] : [`${v}K`, t('daily.tooltip.tokens')]}
            />
            <Bar dataKey="value" radius={[3, 3, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.value === maxVal ? 'var(--yellow)' : 'var(--accent)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card title={t('hourly.detailTable')}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
          {data.hourly.map(h => (
            <div key={h.hour} style={{
              background: h.cost > 0 ? 'var(--bg3)' : 'transparent',
              border: '1px solid var(--border)',
              borderRadius: 6, padding: '8px 10px',
              opacity: h.cost > 0 ? 1 : 0.4,
            }}>
              <div style={{ fontSize: 11, color: 'var(--text2)' }}>{String(h.hour).padStart(2, '0')}:00</div>
              <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>{fmt$(h.cost)}</div>
              <div style={{ fontSize: 10, color: 'var(--text2)' }}>{fmtTokens(h.totalTokens)}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

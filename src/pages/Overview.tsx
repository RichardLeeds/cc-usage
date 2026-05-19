import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import type { AggregatedData } from '../lib/types';
import StatCard from '../components/ui/StatCard';
import Card from '../components/ui/Card';
import { fmt$, fmtTokens, fmtPct, Empty } from '../components/ui/helpers';
import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { useT } from '../i18n/LocaleContext';

interface Props { data: AggregatedData | null }

export default function Overview({ data }: Props) {
  const t = useT();
  if (!data) return <Empty message={t('app.loadingShort')} />;

  const now = new Date();
  const thisMonthStart = startOfMonth(now);
  const thisMonthEnd = endOfMonth(now);
  const lastMonthStart = startOfMonth(new Date(now.getFullYear(), now.getMonth() - 1));
  const lastMonthEnd = endOfMonth(new Date(now.getFullYear(), now.getMonth() - 1));

  const thisMonthCost = data.daily
    .filter(d => isWithinInterval(parseISO(d.date), { start: thisMonthStart, end: thisMonthEnd }))
    .reduce((s, d) => s + d.cost, 0);
  const lastMonthCost = data.daily
    .filter(d => isWithinInterval(parseISO(d.date), { start: lastMonthStart, end: lastMonthEnd }))
    .reduce((s, d) => s + d.cost, 0);

  const monthTrend = lastMonthCost > 0 ? ((thisMonthCost - lastMonthCost) / lastMonthCost) * 100 : 0;

  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const projected = dayOfMonth > 0 ? (thisMonthCost / dayOfMonth) * daysInMonth : 0;

  const last30 = data.daily.slice(-30);

  const chartData = last30.map(d => ({
    date: format(parseISO(d.date), 'MM/dd'),
    cost: +d.cost.toFixed(4),
    tokens: Math.round((d.inputTokens + d.outputTokens) / 1000),
  }));

  const avgDaily = last30.length > 0 ? last30.reduce((s, d) => s + d.cost, 0) / last30.length : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <StatCard label={t('overview.totalCost')} value={fmt$(data.totalCost)} sub={t('overview.totalCost.sub')} color="var(--accent2)" />
        <StatCard label={t('overview.thisMonth')} value={fmt$(thisMonthCost)} trend={monthTrend} sub={t('overview.thisMonth.sub', { amount: fmt$(lastMonthCost) })} />
        <StatCard label={t('overview.dailyAvg')} value={fmt$(avgDaily)} sub={t('overview.dailyAvg.sub')} />
        <StatCard label={t('overview.monthlyProj')} value={fmt$(projected)} sub={t('overview.monthlyProj.sub', { day: dayOfMonth, total: daysInMonth })} color="var(--yellow)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <StatCard label={t('overview.totalTokens')} value={fmtTokens(data.totalTokens)} sub={t('overview.totalTokens.sub')} />
        <StatCard label={t('overview.cacheHitRate')} value={fmtPct(data.cacheHitRate)} color="var(--green)" sub={t('overview.cacheHitRate.sub')} />
        <StatCard label={t('overview.cacheSavings')} value={fmt$(data.cacheSavings)} color="var(--green)" sub={t('overview.cacheSavings.sub')} />
        <StatCard label={t('overview.activeProjects')} value={String(data.activeProjects)} sub={t('overview.activeProjects.sub')} />
      </div>

      <Card title={t('overview.cardCostTrend')}>
        {chartData.length === 0 ? <Empty message={t('app.empty')} /> : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--text2)', fontSize: 11 }} tickLine={false} />
              <YAxis yAxisId="cost" tick={{ fill: 'var(--text2)', fontSize: 11 }} tickLine={false} tickFormatter={v => `$${v}`} width={55} />
              <YAxis yAxisId="tokens" orientation="right" tick={{ fill: 'var(--text2)', fontSize: 11 }} tickLine={false} tickFormatter={v => `${v}K`} width={45} />
              <Tooltip
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12 }}
                formatter={(v: number, name: string) => name === 'cost' ? [`$${v.toFixed(4)}`, t('overview.legend.cost')] : [`${v}K`, t('overview.legend.tokens')]}
              />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text2)' }} />
              <Line yAxisId="cost" type="monotone" dataKey="cost" stroke="var(--accent)" strokeWidth={2} dot={false} name="cost" />
              <Line yAxisId="tokens" type="monotone" dataKey="tokens" stroke="var(--green)" strokeWidth={2} dot={false} name="tokens" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <Card title={t('overview.cardTopProjects')}>
          {data.projects.slice(0, 5).map((p, i) => (
            <div key={p.slug} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: i < 4 ? '1px solid var(--border)' : 'none' }}>
              <span style={{ fontSize: 12, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '65%' }}>{p.name}</span>
              <span style={{ fontSize: 12, color: 'var(--accent2)', fontWeight: 600 }}>{fmt$(p.cost)}</span>
            </div>
          ))}
          {data.projects.length === 0 && <Empty message={t('app.empty')} />}
        </Card>
        <Card title={t('overview.cardModels')}>
          {data.models.slice(0, 5).map((m, i) => (
            <div key={m.model} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: i < Math.min(4, data.models.length - 1) ? '1px solid var(--border)' : 'none' }}>
              <span style={{ fontSize: 12, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '65%' }}>{m.model}</span>
              <span style={{ fontSize: 12, color: 'var(--accent2)', fontWeight: 600 }}>{fmt$(m.cost)}</span>
            </div>
          ))}
          {data.models.length === 0 && <Empty message={t('app.empty')} />}
        </Card>
      </div>
    </div>
  );
}

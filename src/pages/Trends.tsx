import React, { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts';
import type { AggregatedData } from '../lib/types';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import { fmt$, Empty } from '../components/ui/helpers';
import { parseAndAggregate } from '../lib/parser';
import { format, parseISO, subDays } from 'date-fns';
import { useT } from '../i18n/LocaleContext';

interface Props { data: AggregatedData | null; rawLines: string[] }

type Window = '7d' | '30d' | '90d';

function movingAvg(arr: number[], window: number): (number | null)[] {
  return arr.map((_, i) => {
    if (i < window - 1) return null;
    const slice = arr.slice(i - window + 1, i + 1);
    return slice.reduce((s, v) => s + v, 0) / window;
  });
}

export default function Trends({ data, rawLines }: Props) {
  const t = useT();
  const [window, setWindow] = useState<Window>('30d');

  if (!data) return <Empty message={t('app.loadingShort')} />;

  const days = window === '7d' ? 7 : window === '30d' ? 30 : 90;
  const filtered = parseAndAggregate(rawLines, { type: window });
  const daily = filtered.daily;

  const costs = daily.map(d => d.cost);
  const ma7 = movingAvg(costs, 7);

  const chartData = daily.map((d, i) => ({
    date: format(parseISO(d.date), 'MM/dd'),
    cost: +d.cost.toFixed(4),
    tokens: Math.round((d.inputTokens + d.outputTokens) / 1000),
    ma7: ma7[i] !== null ? +ma7[i]!.toFixed(4) : null,
  }));

  const now = new Date();
  const prevStart = subDays(now, days * 2);
  const prevEnd = subDays(now, days);
  const prevData = parseAndAggregate(rawLines, { type: 'custom', start: prevStart, end: prevEnd });
  const prevCost = prevData.totalCost;
  const currCost = filtered.totalCost;
  const periodTrend = prevCost > 0 ? ((currCost - prevCost) / prevCost) * 100 : 0;

  const avgCost = daily.length > 0 ? currCost / daily.length : 0;
  const maxDay = daily.reduce((best, d) => d.cost > best.cost ? d : best, daily[0] || { cost: 0, date: '' });
  const minDay = daily.filter(d => d.cost > 0).reduce((best, d) => d.cost < best.cost ? d : best, daily.find(d => d.cost > 0) || { cost: 0, date: '' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <StatCard label={t('trends.windowTotal', { w: window })} value={fmt$(currCost)} trend={periodTrend} sub={t('trends.windowTotal.sub', { w: window })} />
        <StatCard label={t('trends.dailyAvg')} value={fmt$(avgCost)} sub={t('trends.dailyAvg.sub', { n: daily.length })} />
        <StatCard label={t('trends.peakDay')} value={maxDay?.date ? format(parseISO(maxDay.date), 'MM/dd') : '-'} sub={fmt$(maxDay?.cost || 0)} color="var(--red)" />
        <StatCard label={t('trends.lowestDay')} value={minDay?.date ? format(parseISO(minDay.date), 'MM/dd') : '-'} sub={fmt$(minDay?.cost || 0)} color="var(--green)" />
      </div>

      <Card
        title={t('trends.cardCost')}
        action={
          <div style={{ display: 'flex', gap: 4 }}>
            {(['7d', '30d', '90d'] as Window[]).map(w => (
              <button key={w} onClick={() => setWindow(w)} style={{
                padding: '3px 10px', borderRadius: 4, border: '1px solid',
                borderColor: window === w ? 'var(--accent)' : 'var(--border)',
                background: window === w ? 'var(--accent)' : 'transparent',
                color: window === w ? '#fff' : 'var(--text2)', fontSize: 11, cursor: 'pointer',
              }}>{w}</button>
            ))}
          </div>
        }
      >
        {chartData.length === 0 ? <Empty message={t('app.empty')} /> : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--text2)', fontSize: 10 }} tickLine={false}
                interval={window === '7d' ? 0 : window === '30d' ? 4 : 9} />
              <YAxis tick={{ fill: 'var(--text2)', fontSize: 11 }} tickLine={false}
                tickFormatter={v => `$${v}`} width={55} />
              <Tooltip
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12 }}
                formatter={(v: number, name: string) => [`$${v}`, name === 'cost' ? t('trends.tooltip.daily') : t('trends.tooltip.ma7')]}
              />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text2)' }} />
              <ReferenceLine y={avgCost} stroke="var(--yellow)" strokeDasharray="4 4" label={{ value: t('trends.legend.avg'), fill: 'var(--yellow)', fontSize: 10 }} />
              <Line type="monotone" dataKey="cost" stroke="var(--accent)" strokeWidth={1.5} dot={false} name={t('trends.legend.cost')} opacity={0.7} />
              <Line type="monotone" dataKey="ma7" stroke="var(--green)" strokeWidth={2.5} dot={false} name={t('trends.legend.ma7')} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      <Card title={t('trends.cardTokens')}>
        {chartData.length === 0 ? <Empty message={t('app.empty')} /> : (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--text2)', fontSize: 10 }} tickLine={false}
                interval={window === '7d' ? 0 : window === '30d' ? 4 : 9} />
              <YAxis tick={{ fill: 'var(--text2)', fontSize: 11 }} tickLine={false}
                tickFormatter={v => `${v}K`} width={45} />
              <Tooltip
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12 }}
                formatter={(v: number) => [`${v}K`, t('daily.tooltip.tokens')]}
              />
              <Line type="monotone" dataKey="tokens" stroke="var(--blue)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>
    </div>
  );
}

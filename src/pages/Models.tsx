import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import type { AggregatedData } from '../lib/types';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import { fmt$, fmtTokens, getColor, Empty } from '../components/ui/helpers';
import { PRICING } from '../lib/pricing';
import { useT } from '../i18n/LocaleContext';

interface Props { data: AggregatedData | null }

export default function Models({ data }: Props) {
  const t = useT();
  if (!data) return <Empty message={t('app.loadingShort')} />;
  if (data.models.length === 0) return <Empty message={t('models.empty')} />;

  const pieData = data.models.map((m, i) => ({
    name: m.model.replace('claude-', '').replace(/-\d{8,}$/, ''),
    fullName: m.model,
    value: +m.cost.toFixed(4),
    color: getColor(i),
  }));

  const barData = data.models.map((m, i) => ({
    name: m.model.replace('claude-', '').replace(/-\d{8,}$/, ''),
    input: Math.round(m.inputTokens / 1000),
    output: Math.round(m.outputTokens / 1000),
    cacheWrite: Math.round(m.cacheWriteTokens / 1000),
    cacheRead: Math.round(m.cacheReadTokens / 1000),
    color: getColor(i),
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
        {data.models.slice(0, 3).map((m, i) => (
          <StatCard
            key={m.model}
            label={m.model.replace('claude-', '').replace(/-\d{8,}$/, '')}
            value={fmt$(m.cost)}
            sub={t('models.statSub', { tokens: fmtTokens(m.totalTokens), sessions: m.sessions })}
            color={getColor(i)}
          />
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <Card title={t('models.cardCostDist')}>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={pieData} dataKey="value" nameKey="name"
                cx="50%" cy="50%" outerRadius={90} innerRadius={45}
                label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                labelLine={false} fontSize={11}
              >
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip
                formatter={(v: number, _: string, props: { payload?: { fullName?: string } }) => [`$${v}`, props.payload?.fullName || '']}
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text2)' }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card title={t('models.cardTokenBreak')}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={barData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--text2)', fontSize: 10 }} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text2)', fontSize: 10 }} tickLine={false} tickFormatter={v => `${v}K`} width={45} />
              <Tooltip
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', fontSize: 11 }}
                formatter={(v: number, name: string) => [`${v}K`, name]}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text2)' }} />
              <Bar dataKey="input" stackId="a" fill="#6366f1" name={t('models.col.input')} />
              <Bar dataKey="output" stackId="a" fill="#10b981" name={t('models.col.output')} />
              <Bar dataKey="cacheWrite" stackId="a" fill="#f59e0b" name={t('models.col.cacheWrite')} />
              <Bar dataKey="cacheRead" stackId="a" fill="#3b82f6" name={t('models.col.cacheRead')} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title={t('models.cardPricing')}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
          {[
            t('models.col.model'),
            t('models.col.cost'),
            t('models.col.input'),
            t('models.col.output'),
            t('models.col.cacheWrite'),
            t('models.col.cacheRead'),
            t('models.col.sessions'),
          ].map((h, i) => (
            <div key={i} style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600 }}>{h}</div>
          ))}
        </div>
        {data.models.map((m, i) => {
          const pricing = PRICING[m.model];
          return (
            <div key={m.model} style={{
              display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8,
              padding: '9px 0', borderBottom: i < data.models.length - 1 ? '1px solid var(--border)' : 'none',
            }}>
              <div style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={m.model}>
                <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: getColor(i), marginRight: 6 }} />
                {m.model.replace('claude-', '').replace(/-\d{8,}$/, '')}
              </div>
              <div style={{ fontSize: 12, color: 'var(--accent2)', fontWeight: 600 }}>{fmt$(m.cost)}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>
                {fmtTokens(m.inputTokens)}
                {pricing && <div style={{ fontSize: 10, color: 'var(--text2)', opacity: 0.6 }}>${pricing.input}/M</div>}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>
                {fmtTokens(m.outputTokens)}
                {pricing && <div style={{ fontSize: 10, color: 'var(--text2)', opacity: 0.6 }}>${pricing.output}/M</div>}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>
                {fmtTokens(m.cacheWriteTokens)}
                {pricing && <div style={{ fontSize: 10, color: 'var(--text2)', opacity: 0.6 }}>${pricing.cacheWrite5m}/${pricing.cacheWrite1h}</div>}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>
                {fmtTokens(m.cacheReadTokens)}
                {pricing && <div style={{ fontSize: 10, color: 'var(--text2)', opacity: 0.6 }}>${pricing.cacheRead}/M</div>}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>{m.sessions}</div>
            </div>
          );
        })}
      </Card>
    </div>
  );
}

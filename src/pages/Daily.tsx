import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { AggregatedData, DailyStat } from '../lib/types';
import Card from '../components/ui/Card';
import { fmt$, fmtTokens, Empty } from '../components/ui/helpers';
import { format, parseISO, eachDayOfInterval, subDays } from 'date-fns';

interface Props { data: AggregatedData | null }

function HeatmapCell({ stat, max, onClick, selected }: { stat: DailyStat | null; max: number; onClick: () => void; selected: boolean }) {
  const intensity = stat && max > 0 ? stat.cost / max : 0;
  const alpha = Math.max(0.08, intensity);
  return (
    <div
      onClick={onClick}
      title={stat ? `${stat.date}: ${fmt$(stat.cost)}` : ''}
      style={{
        width: 28, height: 28, borderRadius: 4, cursor: stat ? 'pointer' : 'default',
        background: stat ? `rgba(99,102,241,${alpha})` : 'var(--bg3)',
        border: selected ? '2px solid var(--accent)' : '1px solid var(--border)',
        transition: 'all 0.1s',
      }}
    />
  );
}

export default function Daily({ data }: Props) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [metric, setMetric] = useState<'cost' | 'tokens'>('cost');

  if (!data) return <Empty message="Loading..." />;

  const dailyMap = new Map(data.daily.map(d => [d.date, d]));
  const maxCost = Math.max(...data.daily.map(d => d.cost), 0.0001);

  // Build 90-day calendar grid
  const today = new Date();
  const start = subDays(today, 89);
  const days = eachDayOfInterval({ start, end: today });

  // Pad to start on Sunday
  const firstDow = start.getDay();
  const paddedDays: (Date | null)[] = [...Array(firstDow).fill(null), ...days];
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < paddedDays.length; i += 7) weeks.push(paddedDays.slice(i, i + 7));

  const selectedStat = selectedDate ? dailyMap.get(selectedDate) : null;

  // Bar chart for selected date or last 30 days
  const barData = selectedDate
    ? [] // hourly would need raw data; show nothing for now
    : data.daily.slice(-30).map(d => ({
        date: format(parseISO(d.date), 'MM/dd'),
        value: metric === 'cost' ? +d.cost.toFixed(4) : Math.round((d.inputTokens + d.outputTokens) / 1000),
      }));

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const DAYS = ['S','M','T','W','T','F','S'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card title="Activity Heatmap — Last 90 Days">
        <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
          {DAYS.map(d => <div key={d} style={{ width: 28, textAlign: 'center', fontSize: 10, color: 'var(--text2)' }}>{d}</div>)}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {weeks.map((week, wi) => (
            <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {week.map((day, di) => {
                if (!day) return <div key={di} style={{ width: 28, height: 28 }} />;
                const dateStr = format(day, 'yyyy-MM-dd');
                const stat = dailyMap.get(dateStr) || null;
                return (
                  <HeatmapCell
                    key={di}
                    stat={stat}
                    max={maxCost}
                    selected={selectedDate === dateStr}
                    onClick={() => setSelectedDate(selectedDate === dateStr ? null : dateStr)}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 10, color: 'var(--text2)' }}>Less</span>
          {[0.08, 0.25, 0.5, 0.75, 1].map(a => (
            <div key={a} style={{ width: 14, height: 14, borderRadius: 3, background: `rgba(99,102,241,${a})` }} />
          ))}
          <span style={{ fontSize: 10, color: 'var(--text2)' }}>More</span>
        </div>
      </Card>

      {selectedStat && (
        <Card title={`${selectedDate} — Details`}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            {[
              { label: 'Cost', value: fmt$(selectedStat.cost) },
              { label: 'Input Tokens', value: fmtTokens(selectedStat.inputTokens) },
              { label: 'Output Tokens', value: fmtTokens(selectedStat.outputTokens) },
              { label: 'Sessions', value: String(selectedStat.sessions) },
            ].map(({ label, value }) => (
              <div key={label} style={{ background: 'var(--bg3)', borderRadius: 8, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 4 }}>{label}</div>
                <div style={{ fontSize: 18, fontWeight: 700 }}>{value}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card
        title="Daily Breakdown — Last 30 Days"
        action={
          <div style={{ display: 'flex', gap: 4 }}>
            {(['cost', 'tokens'] as const).map(m => (
              <button key={m} onClick={() => setMetric(m)} style={{
                padding: '3px 10px', borderRadius: 4, border: '1px solid',
                borderColor: metric === m ? 'var(--accent)' : 'var(--border)',
                background: metric === m ? 'var(--accent)' : 'transparent',
                color: metric === m ? '#fff' : 'var(--text2)', fontSize: 11, cursor: 'pointer',
              }}>{m === 'cost' ? 'Cost' : 'Tokens'}</button>
            ))}
          </div>
        }
      >
        {barData.length === 0 ? <Empty /> : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={barData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--text2)', fontSize: 10 }} tickLine={false} interval={4} />
              <YAxis tick={{ fill: 'var(--text2)', fontSize: 11 }} tickLine={false}
                tickFormatter={v => metric === 'cost' ? `$${v}` : `${v}K`} width={50} />
              <Tooltip
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12 }}
                formatter={(v: number) => metric === 'cost' ? [`$${v}`, 'Cost'] : [`${v}K tokens`, 'Tokens']}
              />
              <Bar dataKey="value" fill="var(--accent)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card>
    </div>
  );
}

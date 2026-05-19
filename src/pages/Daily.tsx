import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { AggregatedData, DailyStat, DateRangeValue } from '../lib/types';
import Card from '../components/ui/Card';
import { fmt$, fmtTokens, Empty } from '../components/ui/helpers';
import {
  format, parseISO, eachDayOfInterval, subDays, addDays, startOfDay, endOfDay,
} from 'date-fns';
import { parseAndAggregate } from '../lib/parser';
import { useT } from '../i18n/LocaleContext';
import type { TranslationKey } from '../i18n/en';

interface Props {
  data: AggregatedData | null;
  rawLines: string[];
  dateRange: DateRangeValue;
}

const GAP = 3;
const MAX_CELL = 30;
const DAY_LABEL_W = 24;
const LABEL_GAP = 4;

// How many weeks the heatmap shows for each top-bar selection. Shorter ranges
// keep ~4 months of context so cells stay big; longer ranges expand.
function weeksForRange(range: DateRangeValue): number {
  switch (range.type) {
    case 'today':
    case '7d': return 16;
    case '30d': return 22;
    case '90d': return 32;
    case 'all': return 53;
    case 'custom': {
      if (range.start && range.end) {
        const days = Math.ceil((range.end.getTime() - range.start.getTime()) / 86_400_000);
        if (days <= 7) return 16;
        if (days <= 30) return 22;
        if (days <= 90) return 32;
      }
      return 53;
    }
  }
}

function HeatmapCell({
  stat, max, onClick, selected, dim,
}: { stat: DailyStat | null; max: number; onClick: () => void; selected: boolean; dim: boolean }) {
  const intensity = stat && max > 0 ? stat.cost / max : 0;
  const alpha = Math.max(0.08, intensity);
  return (
    <div
      onClick={onClick}
      title={stat ? `${stat.date}: ${fmt$(stat.cost)}` : ''}
      style={{
        aspectRatio: '1 / 1',
        borderRadius: 3,
        cursor: stat ? 'pointer' : 'default',
        background: stat ? `rgba(99,102,241,${alpha})` : 'var(--bg3)',
        border: selected ? '2px solid var(--accent)' : '1px solid var(--border)',
        opacity: dim ? 0.22 : 1,
        transition: 'opacity 0.2s, border-color 0.1s',
        boxSizing: 'border-box',
      }}
    />
  );
}

// Resolve top-selector → absolute boundary dates for the spotlight band.
function spotlightBounds(range: DateRangeValue): { start: Date | null; end: Date | null } {
  const now = new Date();
  if (range.type === 'all') return { start: null, end: null };
  if (range.type === 'custom' && range.start && range.end) {
    return { start: startOfDay(range.start), end: endOfDay(range.end) };
  }
  const days = range.type === 'today' ? 0 : range.type === '7d' ? 7 : range.type === '30d' ? 30 : 90;
  return { start: startOfDay(subDays(now, days)), end: endOfDay(now) };
}

const RANGE_LABEL_KEY: Record<DateRangeValue['type'], TranslationKey> = {
  today: 'top.range.today',
  '7d': 'top.range.7d',
  '30d': 'top.range.30d',
  '90d': 'top.range.90d',
  all: 'top.range.all',
  custom: 'top.range.all',
};

export default function Daily({ data, rawLines, dateRange }: Props) {
  const t = useT();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [metric, setMetric] = useState<'cost' | 'tokens'>('cost');

  // Heatmap always reads unfiltered aggregate so the surrounding context shows
  // even when the top selector is a short range.
  const fullYear = useMemo(() => parseAndAggregate(rawLines, { type: 'all' }), [rawLines]);

  if (!data) return <Empty message={t('app.loadingShort')} />;

  const dailyMap = new Map(fullYear.daily.map(d => [d.date, d]));
  const maxCost = Math.max(...fullYear.daily.map(d => d.cost), 0.0001);

  // Build a calendar grid of exactly numWeeks columns ending at the Saturday
  // of the current week, starting on the matching Sunday numWeeks weeks back.
  const numWeeks = weeksForRange(dateRange);
  const today = new Date();
  const endSat = addDays(today, 6 - today.getDay());
  const startSun = subDays(endSat, numWeeks * 7 - 1);
  const allDays = eachDayOfInterval({ start: startSun, end: endSat });
  // Future dates (beyond today) become null padding so the trailing cells are blank.
  const paddedDays: (Date | null)[] = allDays.map(d => d > today ? null : d);
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < paddedDays.length; i += 7) weeks.push(paddedDays.slice(i, i + 7));

  const { start: spotStart, end: spotEnd } = spotlightBounds(dateRange);
  const inSpotlight = (d: Date | null): boolean => {
    if (!d) return false;
    if (!spotStart || !spotEnd) return true;
    return d >= spotStart && d <= spotEnd;
  };

  // Anchor each month label to the column whose first non-null day enters that month.
  const monthLabels: { col: number; text: string }[] = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const first = week.find(d => d !== null) || null;
    if (!first) return;
    if (first.getMonth() !== lastMonth) {
      monthLabels.push({ col: wi + 1, text: format(first, 'MMM') });
      lastMonth = first.getMonth();
    }
  });

  const dowAbbr = (i: number) => {
    const sample = new Date(2024, 0, 7 + i); // Jan 7 2024 was a Sunday
    return new Intl.DateTimeFormat(undefined, { weekday: 'narrow' }).format(sample);
  };
  const dowVisible = [false, true, false, true, false, true, false]; // Mon, Wed, Fri

  // Cap heatmap width at numWeeks × MAX_CELL so cells never grow uglier than ~30px.
  // When card is wider, the heatmap is centered with whitespace around it.
  const heatmapMaxWidth = numWeeks * MAX_CELL + (numWeeks - 1) * GAP;
  const innerMaxWidth = DAY_LABEL_W + LABEL_GAP + heatmapMaxWidth;

  const rangeLabel = t(RANGE_LABEL_KEY[dateRange.type]);
  const spotlightText = !spotStart || !spotEnd
    ? `${t('daily.spotlight.label')}: ${t('daily.spotlight.all')}`
    : t('daily.spotlight.range', {
        label: rangeLabel,
        start: format(spotStart, 'MMM d'),
        end: format(spotEnd, 'MMM d'),
      });

  const selectedStat = selectedDate ? dailyMap.get(selectedDate) : null;

  // Bar chart still respects the top selector (uses props.data, which is filtered).
  const barData = data.daily.slice(-30).map(d => ({
    date: format(parseISO(d.date), 'MM/dd'),
    value: metric === 'cost' ? +d.cost.toFixed(4) : Math.round((d.inputTokens + d.outputTokens) / 1000),
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card
        title={t('daily.heatmap')}
        action={<span style={{ fontSize: 11, color: 'var(--text2)' }}>{spotlightText}</span>}
      >
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: '100%', maxWidth: innerMaxWidth }}>
            {/* Month labels strip */}
            <div style={{ display: 'flex', marginBottom: 4 }}>
              <div style={{ width: DAY_LABEL_W, flexShrink: 0 }} />
              <div style={{ width: LABEL_GAP, flexShrink: 0 }} />
              <div style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: `repeat(${numWeeks}, 1fr)`,
                columnGap: GAP,
                fontSize: 10,
                color: 'var(--text2)',
                height: 14,
              }}>
                {monthLabels.map(l => (
                  <span
                    key={`${l.col}-${l.text}`}
                    style={{ gridColumn: l.col, whiteSpace: 'nowrap', lineHeight: 1 }}
                  >
                    {l.text}
                  </span>
                ))}
              </div>
            </div>

            {/* Day labels + heatmap grid */}
            <div style={{ display: 'flex', alignItems: 'stretch', gap: LABEL_GAP }}>
              <div style={{
                display: 'grid',
                gridTemplateRows: 'repeat(7, 1fr)',
                rowGap: GAP,
                width: DAY_LABEL_W - 4,
                fontSize: 10,
                color: 'var(--text2)',
                flexShrink: 0,
              }}>
                {Array.from({ length: 7 }, (_, i) => (
                  <div key={i} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    lineHeight: 1,
                  }}>{dowVisible[i] ? dowAbbr(i) : ''}</div>
                ))}
              </div>

              <div style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: `repeat(${numWeeks}, 1fr)`,
                gridTemplateRows: 'repeat(7, 1fr)',
                gridAutoFlow: 'column',
                gap: GAP,
                aspectRatio: `${numWeeks} / 7`,
              }}>
                {weeks.flatMap((week, wi) =>
                  week.map((day, di) => {
                    if (!day) {
                      return <div key={`${wi}-${di}`} style={{ aspectRatio: '1 / 1' }} />;
                    }
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const stat = dailyMap.get(dateStr) || null;
                    const dim = !inSpotlight(day);
                    return (
                      <HeatmapCell
                        key={`${wi}-${di}`}
                        stat={stat}
                        max={maxCost}
                        selected={selectedDate === dateStr}
                        dim={dim}
                        onClick={() => setSelectedDate(selectedDate === dateStr ? null : dateStr)}
                      />
                    );
                  })
                )}
              </div>
            </div>

            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 10, color: 'var(--text2)' }}>{t('daily.less')}</span>
              {[0.08, 0.25, 0.5, 0.75, 1].map(a => (
                <div key={a} style={{ width: 14, height: 14, borderRadius: 3, background: `rgba(99,102,241,${a})` }} />
              ))}
              <span style={{ fontSize: 10, color: 'var(--text2)' }}>{t('daily.more')}</span>
            </div>
          </div>
        </div>
      </Card>

      {selectedStat && (
        <Card title={t('daily.detailsTitle', { date: selectedDate || '' })}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            {[
              { label: t('daily.label.cost'), value: fmt$(selectedStat.cost) },
              { label: t('daily.label.inputTokens'), value: fmtTokens(selectedStat.inputTokens) },
              { label: t('daily.label.outputTokens'), value: fmtTokens(selectedStat.outputTokens) },
              { label: t('daily.label.sessions'), value: String(selectedStat.sessions) },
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
        title={t('daily.barTitle')}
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
        {barData.length === 0 ? <Empty message={t('app.empty')} /> : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={barData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--text2)', fontSize: 10 }} tickLine={false} interval={4} />
              <YAxis tick={{ fill: 'var(--text2)', fontSize: 11 }} tickLine={false}
                tickFormatter={v => metric === 'cost' ? `$${v}` : `${v}K`} width={50} />
              <Tooltip
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12 }}
                formatter={(v: number) => metric === 'cost' ? [`$${v}`, t('daily.tooltip.cost')] : [`${v}K tokens`, t('daily.tooltip.tokens')]}
              />
              <Bar dataKey="value" fill="var(--accent)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card>
    </div>
  );
}

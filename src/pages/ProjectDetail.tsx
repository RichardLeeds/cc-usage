import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import type { AggregatedData, ProjectStat } from '../lib/types';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import { fmt$, fmtTokens, getColor, Empty } from '../components/ui/helpers';
import { format, parseISO, eachDayOfInterval, subDays } from 'date-fns';
import { useT } from '../i18n/LocaleContext';

interface Props {
  data: AggregatedData | null;
  slug: string | null;
  onBack: () => void;
}

export default function ProjectDetail({ data, slug, onBack }: Props) {
  const t = useT();
  if (!data) return <Empty message={t('app.loadingShort')} />;
  if (!slug) {
    return <Empty message={t('app.empty')} />;
  }
  const project: ProjectStat | undefined = data.projects.find(p => p.slug === slug);
  if (!project) return <Empty message={t('app.empty')} />;

  const subSlugSet = new Set(project.subPaths.map(s => s.slug));

  // Records that belong to this project (any of its subpath slugs).
  const records = data.records.filter(r => subSlugSet.has(r.projectSlug));

  // Daily cost — last 30 days, scoped.
  const today = new Date();
  const start = subDays(today, 29);
  const days = eachDayOfInterval({ start, end: today });
  const costByDay = new Map<string, number>();
  for (const r of records) {
    const k = format(parseISO(r.timestamp), 'yyyy-MM-dd');
    costByDay.set(k, (costByDay.get(k) || 0) + r.cost);
  }
  const dailyData = days.map(d => {
    const k = format(d, 'yyyy-MM-dd');
    return { date: format(d, 'MM/dd'), cost: +(costByDay.get(k) || 0).toFixed(4) };
  });

  // Model split (already computed on project.models).
  const modelData = Object.entries(project.models)
    .sort((a, b) => b[1] - a[1])
    .map(([model, cost], i) => ({
      name: model.replace('claude-', '').replace(/-\d{8,}$/, ''),
      fullName: model,
      value: +cost.toFixed(4),
      color: getColor(i),
    }));

  // Sessions in this project.
  const projectSessions = data.sessions.filter(s => s.projectSlug === project.slug).slice(0, 50);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={onBack} style={{
          padding: '6px 14px',
          borderRadius: 6,
          border: '1px solid var(--border)',
          background: 'transparent',
          color: 'var(--text2)',
          fontSize: 12,
          cursor: 'pointer',
        }}>{t('projectDetail.back')}</button>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>{project.name}</span>
          <span style={{ fontSize: 11, color: 'var(--text2)', wordBreak: 'break-all' }}>{'/' + project.slug.replace(/-/g, '/')}</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <StatCard label={t('projectDetail.cost')} value={fmt$(project.cost)} color="var(--accent2)" />
        <StatCard label={t('projectDetail.tokens')} value={fmtTokens(project.totalTokens)} />
        <StatCard label={t('projectDetail.sessionCount')} value={String(project.sessions)} />
        <StatCard label={t('projectDetail.lastActive')} value={format(parseISO(project.lastActive), 'MM/dd HH:mm')} />
      </div>

      {project.subPaths.length > 1 && (
        <Card title={t('projectDetail.subPaths')}>
          {project.subPaths.map((sub, i) => {
            const pct = project.cost > 0 ? (sub.cost / project.cost) * 100 : 0;
            return (
              <div key={sub.slug} style={{
                padding: '8px 0',
                borderBottom: i < project.subPaths.length - 1 ? '1px solid var(--border)' : 'none',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }} title={'/' + sub.slug.replace(/-/g, '/')}>
                    /{sub.slug.replace(/-/g, '/')}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--accent2)', fontWeight: 600 }}>{fmt$(sub.cost)}</span>
                </div>
                <div style={{ height: 4, background: 'var(--bg3)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)' }} />
                </div>
              </div>
            );
          })}
        </Card>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <Card title={t('projectDetail.modelDist')}>
          {modelData.length === 0 ? <Empty message={t('app.empty')} /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={modelData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={40}
                  label={({ percent }) => `${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                  {modelData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip
                  formatter={(v: number, _name: string, props: { payload?: { fullName?: string } }) => [`$${v}`, props.payload?.fullName || '']}
                  contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', fontSize: 11 }}
                />
                <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text2)' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title={t('projectDetail.dailyCost')}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dailyData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--text2)', fontSize: 10 }} tickLine={false} interval={4} />
              <YAxis tick={{ fill: 'var(--text2)', fontSize: 11 }} tickLine={false} tickFormatter={v => `$${v}`} width={55} />
              <Tooltip
                contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12 }}
                formatter={(v: number) => [`$${v}`, t('daily.tooltip.cost')]}
              />
              <Bar dataKey="cost" fill="var(--accent)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title={t('projectDetail.sessions')}>
        {projectSessions.length === 0 ? <Empty message={t('app.empty')} /> : (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1fr 1fr', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
              {[
                t('sessions.col.model'),
                t('sessions.col.start'),
                t('sessions.col.cost'),
                t('sessions.col.tokens'),
                t('sessions.col.msgs'),
              ].map((h, i) => (
                <div key={i} style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600 }}>{h}</div>
              ))}
            </div>
            {projectSessions.map((s, i) => (
              <div key={s.sessionId} style={{
                display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1fr 1fr',
                gap: 8, padding: '8px 0',
                borderBottom: i < projectSessions.length - 1 ? '1px solid var(--border)' : 'none',
              }}>
                <div style={{ fontSize: 11, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {s.model.replace('claude-', '').replace(/-\d{8,}$/, '')}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text2)' }}>{format(parseISO(s.startTime), 'MM/dd HH:mm')}</div>
                <div style={{ fontSize: 12, color: 'var(--accent2)', fontWeight: 600 }}>{fmt$(s.cost)}</div>
                <div style={{ fontSize: 11, color: 'var(--text2)' }}>{fmtTokens(s.totalTokens)}</div>
                <div style={{ fontSize: 11, color: 'var(--text2)' }}>{s.messageCount}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

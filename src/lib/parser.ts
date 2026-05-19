import { calcCost, calcCacheSavings } from './pricing';
import type {
  UsageRecord, DailyStat, HourlyStat, ProjectStat,
  ModelStat, SessionStat, AggregatedData, DateRangeValue,
} from './types';
import { format, parseISO, isWithinInterval, startOfDay, endOfDay, subDays } from 'date-fns';

interface RawRecord {
  type: string;
  timestamp: string;
  sessionId: string;
  cwd: string;
  message?: {
    model?: string;
    usage?: {
      input_tokens?: number;
      output_tokens?: number;
      cache_creation_input_tokens?: number;
      cache_read_input_tokens?: number;
      cache_creation?: {
        ephemeral_5m_input_tokens?: number;
        ephemeral_1h_input_tokens?: number;
      };
      server_tool_use?: {
        web_search_requests?: number;
        web_fetch_requests?: number;
      };
    };
  };
}

function slugToName(slug: string): string {
  return decodeURIComponent(slug.replace(/^-/, '').replace(/-/g, '/'))
    .split('/')
    .filter(Boolean)
    .pop() || slug;
}

function slugToPath(slug: string): string {
  // Reconstruct an absolute path from a cwd-derived slug.
  // Slug was built by `cwd.replace(/\//g, '-').replace(/^-/, '')`, so prepending '/' inverts it.
  return '/' + slug.replace(/-/g, '/');
}

function getDateRange(range: DateRangeValue): { start: Date; end: Date } | null {
  const now = new Date();
  if (range.type === 'all') return null;
  if (range.type === 'custom' && range.start && range.end) {
    return { start: startOfDay(range.start), end: endOfDay(range.end) };
  }
  const days = range.type === 'today' ? 0 : range.type === '7d' ? 7 : range.type === '30d' ? 30 : 90;
  return { start: startOfDay(subDays(now, days)), end: endOfDay(now) };
}

export function parseAndAggregate(
  rawLines: string[],
  dateRange: DateRangeValue = { type: 'all' },
): AggregatedData {
  const range = getDateRange(dateRange);
  const records: UsageRecord[] = [];

  for (const line of rawLines) {
    if (!line.trim()) continue;
    let obj: RawRecord;
    try { obj = JSON.parse(line); } catch { continue; }
    if (obj.type !== 'assistant') continue;
    const usage = obj.message?.usage;
    if (!usage) continue;
    const model = obj.message?.model || 'unknown';
    if (model === '<synthetic>') continue;

    const ts = obj.timestamp;
    if (range) {
      const d = parseISO(ts);
      if (!isWithinInterval(d, range)) continue;
    }

    const inputTokens = usage.input_tokens || 0;
    const outputTokens = usage.output_tokens || 0;

    // Split cache writes by TTL when available; fall back to legacy field as 5m.
    const totalCacheWrite = usage.cache_creation_input_tokens || 0;
    const cw5m = usage.cache_creation?.ephemeral_5m_input_tokens;
    const cw1h = usage.cache_creation?.ephemeral_1h_input_tokens;
    let cacheWrite5mTokens: number;
    let cacheWrite1hTokens: number;
    if (cw5m !== undefined || cw1h !== undefined) {
      cacheWrite5mTokens = cw5m || 0;
      cacheWrite1hTokens = cw1h || 0;
    } else {
      cacheWrite5mTokens = totalCacheWrite;
      cacheWrite1hTokens = 0;
    }
    const cacheWriteTokens = cacheWrite5mTokens + cacheWrite1hTokens;
    const cacheReadTokens = usage.cache_read_input_tokens || 0;

    const cost = calcCost(
      model,
      inputTokens,
      outputTokens,
      cacheWrite5mTokens,
      cacheWrite1hTokens,
      cacheReadTokens,
    );
    const projectSlug = obj.cwd
      ? obj.cwd.replace(/\//g, '-').replace(/^-/, '')
      : (obj.sessionId || 'unknown');

    records.push({
      timestamp: ts,
      sessionId: obj.sessionId || '',
      projectSlug,
      projectName: slugToName(projectSlug),
      model,
      inputTokens,
      outputTokens,
      cacheWriteTokens,
      cacheWrite5mTokens,
      cacheWrite1hTokens,
      cacheReadTokens,
      cost,
      webSearchRequests: usage.server_tool_use?.web_search_requests || 0,
      webFetchRequests: usage.server_tool_use?.web_fetch_requests || 0,
    });
  }

  // Build path-prefix consolidation: each raw slug → its canonical (shortest path-prefix) slug.
  const allSlugs = Array.from(new Set(records.map(r => r.projectSlug)));
  const allPaths = allSlugs.map(s => ({ slug: s, path: slugToPath(s) }))
    .sort((a, b) => a.path.length - b.path.length);
  const canonicalSlugOf = new Map<string, string>();
  for (const { slug, path } of allPaths) {
    let canonical = slug;
    for (const ancestor of allPaths) {
      if (ancestor.slug === slug) break;
      if (path === ancestor.path) continue;
      if (path.startsWith(ancestor.path + '/')) { canonical = ancestor.slug; break; }
    }
    canonicalSlugOf.set(slug, canonical);
  }

  // Sub-project per-slug accumulator (for subPaths field on canonical projects).
  const subAccum = new Map<string, { slug: string; name: string; cost: number }>();
  for (const r of records) {
    const sub = subAccum.get(r.projectSlug) || { slug: r.projectSlug, name: r.projectName, cost: 0 };
    sub.cost += r.cost;
    subAccum.set(r.projectSlug, sub);
  }

  // Daily aggregation
  const dailyMap = new Map<string, DailyStat>();
  const hourlyMap = new Map<number, HourlyStat>();
  const projectMap = new Map<string, ProjectStat>();
  const modelMap = new Map<string, ModelStat>();
  const sessionMap = new Map<string, SessionStat>();

  for (const r of records) {
    const d = parseISO(r.timestamp);
    const dateKey = format(d, 'yyyy-MM-dd');
    const hour = d.getHours();

    // Daily
    if (!dailyMap.has(dateKey)) {
      dailyMap.set(dateKey, { date: dateKey, cost: 0, inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, totalTokens: 0, sessions: 0 });
    }
    const day = dailyMap.get(dateKey)!;
    day.cost += r.cost;
    day.inputTokens += r.inputTokens;
    day.outputTokens += r.outputTokens;
    day.cacheWriteTokens += r.cacheWriteTokens;
    day.cacheReadTokens += r.cacheReadTokens;
    day.totalTokens += r.inputTokens + r.outputTokens + r.cacheWriteTokens + r.cacheReadTokens;

    // Hourly
    if (!hourlyMap.has(hour)) {
      hourlyMap.set(hour, { hour, cost: 0, totalTokens: 0, sessions: 0 });
    }
    const h = hourlyMap.get(hour)!;
    h.cost += r.cost;
    h.totalTokens += r.inputTokens + r.outputTokens;

    // Project — aggregated under the canonical (shortest-prefix) slug.
    const canonSlug = canonicalSlugOf.get(r.projectSlug) || r.projectSlug;
    const canonName = canonSlug === r.projectSlug ? r.projectName : slugToName(canonSlug);
    if (!projectMap.has(canonSlug)) {
      projectMap.set(canonSlug, {
        slug: canonSlug, name: canonName, cost: 0,
        inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0,
        totalTokens: 0, sessions: 0, lastActive: r.timestamp, models: {}, dailyCosts: [],
        subPaths: [],
      });
    }
    const proj = projectMap.get(canonSlug)!;
    proj.cost += r.cost;
    proj.inputTokens += r.inputTokens;
    proj.outputTokens += r.outputTokens;
    proj.cacheWriteTokens += r.cacheWriteTokens;
    proj.cacheReadTokens += r.cacheReadTokens;
    proj.totalTokens += r.inputTokens + r.outputTokens + r.cacheWriteTokens + r.cacheReadTokens;
    if (r.timestamp > proj.lastActive) proj.lastActive = r.timestamp;
    proj.models[r.model] = (proj.models[r.model] || 0) + r.cost;

    // Model
    if (!modelMap.has(r.model)) {
      modelMap.set(r.model, { model: r.model, cost: 0, inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, totalTokens: 0, sessions: 0 });
    }
    const m = modelMap.get(r.model)!;
    m.cost += r.cost;
    m.inputTokens += r.inputTokens;
    m.outputTokens += r.outputTokens;
    m.cacheWriteTokens += r.cacheWriteTokens;
    m.cacheReadTokens += r.cacheReadTokens;
    m.totalTokens += r.inputTokens + r.outputTokens + r.cacheWriteTokens + r.cacheReadTokens;

    // Session — also tagged with canonical project slug for grouping.
    if (!sessionMap.has(r.sessionId)) {
      sessionMap.set(r.sessionId, {
        sessionId: r.sessionId, projectSlug: canonSlug, projectName: canonName,
        model: r.model, startTime: r.timestamp, endTime: r.timestamp,
        cost: 0, inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0,
        totalTokens: 0, messageCount: 0, webSearchRequests: 0, webFetchRequests: 0,
      });
    }
    const sess = sessionMap.get(r.sessionId)!;
    sess.cost += r.cost;
    sess.inputTokens += r.inputTokens;
    sess.outputTokens += r.outputTokens;
    sess.cacheWriteTokens += r.cacheWriteTokens;
    sess.cacheReadTokens += r.cacheReadTokens;
    sess.totalTokens += r.inputTokens + r.outputTokens + r.cacheWriteTokens + r.cacheReadTokens;
    sess.messageCount += 1;
    sess.webSearchRequests += r.webSearchRequests;
    sess.webFetchRequests += r.webFetchRequests;
    if (r.timestamp < sess.startTime) sess.startTime = r.timestamp;
    if (r.timestamp > sess.endTime) sess.endTime = r.timestamp;
  }

  // Attach subPaths (raw slug summary) onto each canonical project.
  const subPathsByCanon = new Map<string, { slug: string; name: string; cost: number }[]>();
  for (const sub of subAccum.values()) {
    const canon = canonicalSlugOf.get(sub.slug) || sub.slug;
    if (!subPathsByCanon.has(canon)) subPathsByCanon.set(canon, []);
    subPathsByCanon.get(canon)!.push(sub);
  }
  for (const [canonSlug, subs] of subPathsByCanon) {
    const proj = projectMap.get(canonSlug);
    if (!proj) continue;
    proj.subPaths = subs.sort((a, b) => b.cost - a.cost);
  }

  // Count unique sessions per day/hour/project/model
  const sessionsByDay = new Map<string, Set<string>>();
  const sessionsByHour = new Map<number, Set<string>>();
  const sessionsByProject = new Map<string, Set<string>>();
  const sessionsByModel = new Map<string, Set<string>>();
  for (const r of records) {
    const dateKey = format(parseISO(r.timestamp), 'yyyy-MM-dd');
    const hour = parseISO(r.timestamp).getHours();
    const canonSlug = canonicalSlugOf.get(r.projectSlug) || r.projectSlug;
    if (!sessionsByDay.has(dateKey)) sessionsByDay.set(dateKey, new Set());
    sessionsByDay.get(dateKey)!.add(r.sessionId);
    if (!sessionsByHour.has(hour)) sessionsByHour.set(hour, new Set());
    sessionsByHour.get(hour)!.add(r.sessionId);
    if (!sessionsByProject.has(canonSlug)) sessionsByProject.set(canonSlug, new Set());
    sessionsByProject.get(canonSlug)!.add(r.sessionId);
    if (!sessionsByModel.has(r.model)) sessionsByModel.set(r.model, new Set());
    sessionsByModel.get(r.model)!.add(r.sessionId);
  }
  dailyMap.forEach((v, k) => { v.sessions = sessionsByDay.get(k)?.size || 0; });
  hourlyMap.forEach((v, k) => { v.sessions = sessionsByHour.get(k)?.size || 0; });
  projectMap.forEach((v, k) => { v.sessions = sessionsByProject.get(k)?.size || 0; });
  modelMap.forEach((v, k) => { v.sessions = sessionsByModel.get(k)?.size || 0; });

  const daily = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  const hourly = Array.from({ length: 24 }, (_, i) => hourlyMap.get(i) || { hour: i, cost: 0, totalTokens: 0, sessions: 0 });
  const projects = Array.from(projectMap.values()).sort((a, b) => b.cost - a.cost);
  const models = Array.from(modelMap.values()).sort((a, b) => b.cost - a.cost);
  const sessions = Array.from(sessionMap.values()).sort((a, b) => b.startTime.localeCompare(a.startTime));

  const totalCost = records.reduce((s, r) => s + r.cost, 0);
  const totalInputTokens = records.reduce((s, r) => s + r.inputTokens, 0);
  const totalOutputTokens = records.reduce((s, r) => s + r.outputTokens, 0);
  const totalCacheWriteTokens = records.reduce((s, r) => s + r.cacheWriteTokens, 0);
  const totalCacheReadTokens = records.reduce((s, r) => s + r.cacheReadTokens, 0);
  const totalTokens = totalInputTokens + totalOutputTokens + totalCacheWriteTokens + totalCacheReadTokens;
  const cacheHitRate = totalInputTokens + totalCacheReadTokens > 0
    ? totalCacheReadTokens / (totalInputTokens + totalCacheReadTokens)
    : 0;
  const cacheSavings = records.reduce((s, r) => s + calcCacheSavings(r.model, r.cacheReadTokens), 0);

  return {
    records, daily, hourly, projects, models, sessions,
    totalCost, totalTokens, totalInputTokens, totalOutputTokens,
    totalCacheWriteTokens, totalCacheReadTokens,
    cacheHitRate, cacheSavings,
    activeProjects: projects.length,
    loadedAt: new Date().toISOString(),
  };
}

export function filterByDateRange(data: AggregatedData, range: DateRangeValue): AggregatedData {
  return parseAndAggregate(
    data.records.map(r => JSON.stringify({
      type: 'assistant',
      timestamp: r.timestamp,
      sessionId: r.sessionId,
      cwd: '/' + r.projectSlug.replace(/-/g, '/'),
      message: {
        model: r.model,
        usage: {
          input_tokens: r.inputTokens,
          output_tokens: r.outputTokens,
          cache_creation_input_tokens: r.cacheWriteTokens,
          cache_creation: {
            ephemeral_5m_input_tokens: r.cacheWrite5mTokens,
            ephemeral_1h_input_tokens: r.cacheWrite1hTokens,
          },
          cache_read_input_tokens: r.cacheReadTokens,
          server_tool_use: {
            web_search_requests: r.webSearchRequests,
            web_fetch_requests: r.webFetchRequests,
          },
        },
      },
    })),
    range,
  );
}

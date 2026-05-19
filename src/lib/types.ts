export interface UsageRecord {
  timestamp: string;
  sessionId: string;
  projectSlug: string;
  projectName: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;    // total cache writes (5m + 1h) — for display
  cacheWrite5mTokens: number;  // 5-minute ephemeral cache writes
  cacheWrite1hTokens: number;  // 1-hour ephemeral cache writes
  cacheReadTokens: number;
  cost: number;
  webSearchRequests: number;
  webFetchRequests: number;
}

export interface DailyStat {
  date: string; // YYYY-MM-DD
  cost: number;
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  totalTokens: number;
  sessions: number;
}

export interface HourlyStat {
  hour: number; // 0-23
  cost: number;
  totalTokens: number;
  sessions: number;
}

export interface ProjectStat {
  slug: string;
  name: string;
  cost: number;
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  totalTokens: number;
  sessions: number;
  lastActive: string;
  models: Record<string, number>; // model -> cost
  dailyCosts: DailyStat[];
  // Path-prefix consolidation: original cwd-derived slugs that fold into this project,
  // sorted by their individual cost desc. Includes the canonical slug itself.
  subPaths: { slug: string; name: string; cost: number }[];
}

export interface ModelStat {
  model: string;
  cost: number;
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  totalTokens: number;
  sessions: number;
}

export interface SessionStat {
  sessionId: string;
  projectSlug: string;
  projectName: string;
  model: string;
  startTime: string;
  endTime: string;
  cost: number;
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  totalTokens: number;
  messageCount: number;
  webSearchRequests: number;
  webFetchRequests: number;
}

export interface AggregatedData {
  records: UsageRecord[];
  daily: DailyStat[];
  hourly: HourlyStat[];
  projects: ProjectStat[];
  models: ModelStat[];
  sessions: SessionStat[];
  totalCost: number;
  totalTokens: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCacheWriteTokens: number;
  totalCacheReadTokens: number;
  cacheHitRate: number;
  cacheSavings: number;
  activeProjects: number;
  loadedAt: string;
}

export type DateRange = 'today' | '7d' | '30d' | '90d' | 'all' | 'custom';

export interface DateRangeValue {
  type: DateRange;
  start?: Date;
  end?: Date;
}

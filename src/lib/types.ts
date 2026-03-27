export interface UsageRecord {
  timestamp: string;
  sessionId: string;
  projectSlug: string;
  projectName: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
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

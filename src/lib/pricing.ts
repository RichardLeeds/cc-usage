export interface ModelPricing {
  input: number;    // per million tokens
  output: number;
  cacheWrite: number;
  cacheRead: number;
}

export const PRICING: Record<string, ModelPricing> = {
  'claude-opus-4-6':           { input: 15,   output: 75,  cacheWrite: 18.75, cacheRead: 1.50 },
  'claude-sonnet-4-6':         { input: 3,    output: 15,  cacheWrite: 3.75,  cacheRead: 0.30 },
  'claude-haiku-4-5-20251001': { input: 0.80, output: 4,   cacheWrite: 1,     cacheRead: 0.08 },
  'claude-haiku-4-5':          { input: 0.80, output: 4,   cacheWrite: 1,     cacheRead: 0.08 },
  'claude-opus-4-5':           { input: 15,   output: 75,  cacheWrite: 18.75, cacheRead: 1.50 },
  'claude-sonnet-4-5':         { input: 3,    output: 15,  cacheWrite: 3.75,  cacheRead: 0.30 },
};

const DEFAULT_PRICING: ModelPricing = { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.30 };

export function getPricing(model: string): ModelPricing {
  if (PRICING[model]) return PRICING[model];
  // fuzzy match
  for (const key of Object.keys(PRICING)) {
    if (model.includes(key) || key.includes(model)) return PRICING[key];
  }
  if (model.includes('opus')) return PRICING['claude-opus-4-6'];
  if (model.includes('haiku')) return PRICING['claude-haiku-4-5-20251001'];
  return DEFAULT_PRICING;
}

export function calcCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
  cacheWriteTokens: number,
  cacheReadTokens: number,
): number {
  const p = getPricing(model);
  return (
    (inputTokens * p.input +
      outputTokens * p.output +
      cacheWriteTokens * p.cacheWrite +
      cacheReadTokens * p.cacheRead) /
    1_000_000
  );
}

export function calcCacheSavings(
  model: string,
  cacheReadTokens: number,
): number {
  const p = getPricing(model);
  return (cacheReadTokens * (p.input - p.cacheRead)) / 1_000_000;
}

// Pricing per million tokens, sourced from Anthropic public pricing page.
// All numbers verified against https://platform.claude.com/docs/en/docs/about-claude/pricing.

export interface ModelPricing {
  input: number;        // $ per million tokens
  output: number;
  cacheWrite5m: number; // 5-minute ephemeral cache write
  cacheWrite1h: number; // 1-hour ephemeral cache write
  cacheRead: number;    // cache hit
}

const TABLE: Record<string, ModelPricing> = {
  // Opus 4.5+ — new lower tier
  'claude-opus-4-7':   { input: 5,    output: 25,   cacheWrite5m: 6.25,  cacheWrite1h: 10,   cacheRead: 0.50 },
  'claude-opus-4-6':   { input: 5,    output: 25,   cacheWrite5m: 6.25,  cacheWrite1h: 10,   cacheRead: 0.50 },
  'claude-opus-4-5':   { input: 5,    output: 25,   cacheWrite5m: 6.25,  cacheWrite1h: 10,   cacheRead: 0.50 },
  // Older Opus tier
  'claude-opus-4-1':   { input: 15,   output: 75,   cacheWrite5m: 18.75, cacheWrite1h: 30,   cacheRead: 1.50 },
  'claude-opus-4':     { input: 15,   output: 75,   cacheWrite5m: 18.75, cacheWrite1h: 30,   cacheRead: 1.50 },
  'claude-opus-3':     { input: 15,   output: 75,   cacheWrite5m: 18.75, cacheWrite1h: 30,   cacheRead: 1.50 },
  // Sonnet (all tiers same)
  'claude-sonnet-4-6': { input: 3,    output: 15,   cacheWrite5m: 3.75,  cacheWrite1h: 6,    cacheRead: 0.30 },
  'claude-sonnet-4-5': { input: 3,    output: 15,   cacheWrite5m: 3.75,  cacheWrite1h: 6,    cacheRead: 0.30 },
  'claude-sonnet-4':   { input: 3,    output: 15,   cacheWrite5m: 3.75,  cacheWrite1h: 6,    cacheRead: 0.30 },
  'claude-sonnet-3-7': { input: 3,    output: 15,   cacheWrite5m: 3.75,  cacheWrite1h: 6,    cacheRead: 0.30 },
  'claude-sonnet-3-5': { input: 3,    output: 15,   cacheWrite5m: 3.75,  cacheWrite1h: 6,    cacheRead: 0.30 },
  // Haiku
  'claude-haiku-4-5':  { input: 1,    output: 5,    cacheWrite5m: 1.25,  cacheWrite1h: 2,    cacheRead: 0.10 },
  'claude-haiku-3-5':  { input: 0.80, output: 4,    cacheWrite5m: 1,     cacheWrite1h: 1.6,  cacheRead: 0.08 },
  'claude-haiku-3':    { input: 0.25, output: 1.25, cacheWrite5m: 0.30,  cacheWrite1h: 0.50, cacheRead: 0.03 },
};

const DEFAULT_PRICING: ModelPricing = TABLE['claude-sonnet-4-6'];

// Backward-compatible export: components may read `cacheWrite` (legacy single-rate field).
// We expose the 5m rate there since that's the more common case in raw logs.
export const PRICING: Record<string, ModelPricing & { cacheWrite: number }> =
  Object.fromEntries(
    Object.entries(TABLE).map(([k, v]) => [k, { ...v, cacheWrite: v.cacheWrite5m }]),
  );

const warned = new Set<string>();
function warnFallback(model: string, target: string) {
  if (warned.has(model)) return;
  warned.add(model);
  // eslint-disable-next-line no-console
  console.warn(`[pricing] no exact match for model "${model}" — using ${target} rates`);
}

export function getPricing(model: string): ModelPricing {
  if (TABLE[model]) return TABLE[model];

  // Strip a trailing date suffix like "-20251001" or "-20250514"
  const stripped = model.replace(/-\d{8,}$/, '');
  if (TABLE[stripped]) return TABLE[stripped];

  // Newer naming: claude-{family}-{maj}-{min}
  // Older naming: claude-{maj}-{min}-{family}, e.g. claude-3-5-haiku
  const older = model.match(/claude-(\d+)-(\d+)-(opus|sonnet|haiku)/);
  if (older) {
    const key = `claude-${older[3]}-${older[1]}-${older[2]}`;
    if (TABLE[key]) return TABLE[key];
  }
  const olderShort = model.match(/claude-(\d+)-(opus|sonnet|haiku)/);
  if (olderShort) {
    const key = `claude-${olderShort[2]}-${olderShort[1]}`;
    if (TABLE[key]) return TABLE[key];
  }

  // Loose substring match (e.g. some prefixes like "anthropic/claude-...")
  for (const k of Object.keys(TABLE)) {
    if (model.includes(k) || k.includes(model)) return TABLE[k];
  }

  // Family heuristic — last resort. Use the latest tier per family.
  if (model.includes('opus'))   { warnFallback(model, 'claude-opus-4-7');  return TABLE['claude-opus-4-7']; }
  if (model.includes('haiku'))  { warnFallback(model, 'claude-haiku-4-5'); return TABLE['claude-haiku-4-5']; }
  if (model.includes('sonnet')) { warnFallback(model, 'claude-sonnet-4-6'); return TABLE['claude-sonnet-4-6']; }

  warnFallback(model, 'default Sonnet 4.6');
  return DEFAULT_PRICING;
}

export function calcCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
  cacheWrite5mTokens: number,
  cacheWrite1hTokens: number,
  cacheReadTokens: number,
): number {
  const p = getPricing(model);
  return (
    inputTokens * p.input +
    outputTokens * p.output +
    cacheWrite5mTokens * p.cacheWrite5m +
    cacheWrite1hTokens * p.cacheWrite1h +
    cacheReadTokens * p.cacheRead
  ) / 1_000_000;
}

export function calcCacheSavings(model: string, cacheReadTokens: number): number {
  const p = getPricing(model);
  return (cacheReadTokens * (p.input - p.cacheRead)) / 1_000_000;
}

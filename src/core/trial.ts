import type { TrialDef, ConfigPatch, GameConfig } from './config/types';
import type { GameCtx } from './context';

/**
 * Trials (spec 0162): a run at trial n plays the normal game with the first n twists on top. Each
 * twist is a patch on the config, so the rules, the bot and every text read the same numbers.
 */

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** `base` with `patch` laid over it: objects merge, everything else (lists too) is replaced. */
function merge(base: unknown, patch: unknown): unknown {
  if (!isObj(base) || !isObj(patch)) return patch;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(patch)) out[k] = merge(base[k], v);
  return out;
}

const patched = (config: GameConfig, patch: ConfigPatch): GameConfig => merge(config, patch) as GameConfig;

export const maxTrial = (ctx: GameCtx): number => ctx.config.trials.length;

const cache = new WeakMap<GameCtx, Map<number, GameCtx>>();

/** The game as trial `n` plays it. Safe to call on a context already at a trial, the same `n` or another. Trial 0 is the normal game. */
export function atTrial(ctx: GameCtx, n: number): GameCtx {
  if ((ctx.trial ?? 0) === n) return ctx;
  const base = ctx.base ?? ctx;
  if (n === 0) return base;
  if (!Number.isInteger(n) || n < 0 || n > maxTrial(base)) throw new Error(`no trial ${n}`);
  const known = cache.get(base) ?? new Map<number, GameCtx>();
  cache.set(base, known);
  const hit = known.get(n);
  if (hit) return hit;
  const config = base.config.trials.slice(0, n).reduce((c, a) => patched(c, a.patch), base.config);
  const made: GameCtx = { ...base, config, base, trial: n };
  known.set(n, made);
  return made;
}

/** What marks a fight as fought at this context's trial, to spread into its `BattleInput`. */
export const fightTrial = (ctx: GameCtx): { readonly trial?: number } =>
  ctx.trial ? { trial: ctx.trial } : {};

function read(config: GameConfig, path: string): string {
  const v = path.split('.').reduce<unknown>((o, k) => (isObj(o) ? o[k] : undefined), config);
  if (typeof v === 'number') return String(v);
  if (!Array.isArray(v)) throw new Error(`trial text: no number at ${path}`);
  const all = v.map((x) => `${String(x)}%`);
  return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1] ?? ''}` : (all[0] ?? '');
}

/** Trial `n`'s twist in words: `{path}` reads the config with it, `{was:path}` the config before it. */
export function trialText(ctx: GameCtx, n: number): string {
  const def: TrialDef | undefined = ctx.config.trials[n - 1];
  if (!def) throw new Error(`no trial ${n}`);
  return def.text.replace(/\{(was:)?([\w.]+)\}/g, (_, was: string | undefined, path: string) =>
    read(atTrial(ctx, was ? n - 1 : n).config, path),
  );
}

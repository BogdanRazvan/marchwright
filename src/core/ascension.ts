import type { AscensionDef, ConfigPatch, GameConfig } from './config/types';
import type { GameCtx } from './context';

/**
 * Ascensions (spec 0162): a run at ascension n plays the normal game with the first n twists on top. Each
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

export const maxAscension = (ctx: GameCtx): number => ctx.config.ascensions.length;

const cache = new WeakMap<GameCtx, Map<number, GameCtx>>();

/** The game as ascension `n` plays it. Safe to call on a context already ascended, to the same `n` or another. */
export function ascended(ctx: GameCtx, n: number): GameCtx {
  if ((ctx.ascension ?? 0) === n) return ctx;
  const base = ctx.base ?? ctx;
  if (n === 0) return base;
  if (!Number.isInteger(n) || n < 0 || n > maxAscension(base)) throw new Error(`no ascension ${n}`);
  const known = cache.get(base) ?? new Map<number, GameCtx>();
  cache.set(base, known);
  const hit = known.get(n);
  if (hit) return hit;
  const config = base.config.ascensions.slice(0, n).reduce((c, a) => patched(c, a.patch), base.config);
  const made: GameCtx = { ...base, config, base, ascension: n };
  known.set(n, made);
  return made;
}

/** What marks a fight as fought at this context's ascension, to spread into its `BattleInput`. */
export const fightAscension = (ctx: GameCtx): { readonly ascension?: number } =>
  ctx.ascension ? { ascension: ctx.ascension } : {};

function read(config: GameConfig, path: string): string {
  const v = path.split('.').reduce<unknown>((o, k) => (isObj(o) ? o[k] : undefined), config);
  if (typeof v === 'number') return String(v);
  if (!Array.isArray(v)) throw new Error(`ascension text: no number at ${path}`);
  const all = v.map((x) => `${String(x)}%`);
  return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1] ?? ''}` : (all[0] ?? '');
}

/** Ascension `n`'s twist in words: `{path}` reads the config with it, `{was:path}` the config before it. */
export function ascensionText(ctx: GameCtx, n: number): string {
  const def: AscensionDef | undefined = ctx.config.ascensions[n - 1];
  if (!def) throw new Error(`no ascension ${n}`);
  return def.text.replace(/\{(was:)?([\w.]+)\}/g, (_, was: string | undefined, path: string) =>
    read(ascended(ctx, was ? n - 1 : n).config, path),
  );
}

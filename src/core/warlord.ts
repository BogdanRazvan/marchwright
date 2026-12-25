import type { GameConfig, WarlordDef, WarlordId } from './config/types';
import type { GameCtx } from './context';
import { createRng, hashSeed } from './rng';
import { atTrial, patched } from './trial';

/**
 * Warlords (spec 0163): who leads a run. Like a trial, a warlord is a patch on the config, laid over the trial's;
 * what a number can't say (triggers in a fight, how factions count) stands in its entry.
 */

const cache = new WeakMap<GameCtx, Map<WarlordId, GameCtx>>();

/** The game as a run plays it: at its trial, led by its warlord. Safe to call on a context already made so. */
export function forRun(
  ctx: GameCtx,
  run: { readonly trial?: number; readonly warlord?: WarlordId } | null,
): GameCtx {
  const trial = run?.trial ?? 0;
  const id = run?.warlord;
  if ((ctx.trial ?? 0) === trial && ctx.warlord?.id === id) return ctx;
  const plain = atTrial(ctx.base ?? ctx, trial);
  if (id === undefined) return plain;
  const known = cache.get(plain) ?? new Map<WarlordId, GameCtx>();
  cache.set(plain, known);
  const hit = known.get(id);
  if (hit) return hit;
  const warlord = warlordDef(plain.config, id);
  if (!warlord) throw new Error(`no warlord ${id}`);
  const made: GameCtx = {
    ...plain,
    config: patched(plain.config, warlord.patch),
    base: plain.base ?? plain,
    warlord,
  };
  known.set(id, made);
  return made;
}

export const warlordDef = (config: GameConfig, id: WarlordId): WarlordDef | undefined =>
  config.warlords.find((w) => w.id === id);

/** What marks a fight as led by this context's warlord, to spread into the `BattleInput` of your warband's fights. */
export const fightWarlord = (ctx: GameCtx): { readonly warlord?: WarlordId } =>
  ctx.warlord ? { warlord: ctx.warlord.id } : {};

/** The warlords a run may pick from: by its seed alone, so a replayed seed offers the same. */
export function warlordOffers(ctx: GameCtx, seed: number): WarlordId[] {
  const ids = ctx.config.warlords.map((w) => w.id);
  return createRng(hashSeed(seed >>> 0, 'warlords'))
    .shuffle(ids)
    .slice(0, ctx.config.run.warlordOffers);
}

function numberAt(from: unknown, path: string): number {
  const v = path
    .split('.')
    .reduce<unknown>(
      (o, k) => (typeof o === 'object' && o !== null ? (o as Record<string, unknown>)[k] : undefined),
      from,
    );
  if (typeof v !== 'number') throw new Error(`warlord text: no number at ${path}`);
  return v;
}

/** A warlord's boon and price in words, at trial `trial` (see `src/content/warlords.ts` for the tokens). */
export function warlordText(
  ctx: GameCtx,
  id: WarlordId,
  trial = 0,
): { readonly boon: string; readonly price: string } {
  const before = forRun(ctx, { trial });
  const after = forRun(ctx, { trial, warlord: id });
  const def = after.warlord;
  if (!def) throw new Error(`no warlord ${id}`);
  const fill = (text: string): string =>
    text.replace(/\{(?:(own|less|more):)?([\w.]+)\}/g, (_, kind: string | undefined, path: string) => {
      if (kind === 'own') return String(numberAt(def, path));
      const now = numberAt(after.config, path);
      if (kind === undefined) return String(now);
      return String(Math.abs(now - numberAt(before.config, path)));
    });
  return { boon: fill(def.boon), price: fill(def.price) };
}

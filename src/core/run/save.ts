import type { GameCtx } from '../context';
import { RNG_STREAMS } from '../rng';
import { type Migration, RUN_STATE_VERSION, type RunState, type SaveFile } from './types';

/**
 * migrations[n] upgrades a run from version n to n + 1. Add an entry whenever RunState changes shape
 * and bump RUN_STATE_VERSION.
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  // v1 -> v2: the post-battle "pick 1 of 3" became a recruit budget. A save sitting on a v1 reward
  // screen keeps its three offers at 1 point each, with 1 point to spend (same as before).
  1: (old) => {
    const run = old as Record<string, unknown> & { phase?: Record<string, unknown> };
    const ph = run.phase;
    if (ph && ph.kind === 'reward') {
      const units = Array.isArray(ph.units) ? (ph.units as unknown[]) : [];
      const { units: _units, ...rest } = ph;
      run.phase = {
        ...rest,
        recruit: units.length
          ? { points: 1, offers: units.map((id) => ({ id, cost: 1, sold: false })), rerolls: 0 }
          : null,
      };
    }
    return { ...run, version: 2 };
  },
  // v2 -> v3: stars were replaced by evolution into new units. Starred units become their base
  // unit again (a 2★ or 3★ unit loses its extra copies); extra board slots and pending
  // evolutions start empty.
  2: (old) => {
    const run = old as Record<string, unknown>;
    const units = Array.isArray(run.units) ? (run.units as Record<string, unknown>[]) : [];
    const stats = (run.stats ?? {}) as Record<string, unknown>;
    return {
      ...run,
      units: units.map(({ star: _star, ...u }) => u),
      stats: { ...stats, unitsEvolved: [] },
      extraSlots: 0,
      evolution: null,
      version: 3,
    };
  },
  // v3 -> v4: the board grew from 6x6 to 8x8. Every placed cell moves one column right and one
  // row down, which keeps lineups centred and the two front lines touching (rows 3 and 4).
  // A finished battle can't be replayed on the new board with the same outcome, so it goes back
  // to its preparation step and is fought again.
  3: (old) => {
    const run = old as Record<string, unknown>;
    const shift = (c: unknown): unknown => {
      const cell = c as { x: number; y: number };
      return { x: cell.x + 1, y: cell.y + 1 };
    };
    const shiftSetups = (list: unknown): unknown =>
      Array.isArray(list)
        ? (list as Record<string, unknown>[]).map((u) => ({ ...u, cell: shift(u.cell) }))
        : list;
    const units = Array.isArray(run.units) ? (run.units as Record<string, unknown>[]) : [];
    const phase = (run.phase ?? {}) as Record<string, unknown>;
    let next: Record<string, unknown> = phase;
    if (phase.kind === 'prepare') next = { ...phase, enemy: shiftSetups(phase.enemy) };
    else if (phase.kind === 'battle') {
      const input = (phase.input ?? {}) as Record<string, unknown>;
      next = { kind: 'prepare', node: phase.node, enemy: shiftSetups(input.enemy), attempt: phase.attempt };
    }
    return {
      ...run,
      units: units.map((u) => {
        const slot = u.slot as Record<string, unknown> | undefined;
        return slot?.kind === 'board' ? { ...u, slot: { ...slot, ...(shift(slot) as object) } } : u;
      }),
      phase: next,
      version: 4,
    };
  },
  // v4 -> v5: units are bought before battles with gold (spec 0037). The reward screen is gone: a save on
  // it goes to the map (an elite component not yet picked is given, the first of the three); a battle
  // already fought carries its pay, zero here since the old rules credited it on the reward screen; the
  // run starts with no recruit row (the next battle node rolls one).
  4: (old) => {
    const run = old as Record<string, unknown>;
    const phase = (run.phase ?? {}) as Record<string, unknown>;
    let next: Record<string, unknown> = phase;
    const inventory = Array.isArray(run.inventory) ? [...(run.inventory as unknown[])] : [];
    if (phase.kind === 'reward') {
      const items = Array.isArray(phase.items) ? (phase.items as unknown[]) : [];
      if (items[0] !== undefined) inventory.push(items[0]);
      next = { kind: 'map' };
    } else if (phase.kind === 'battle') next = { ...phase, reward: { gold: 0, item: null } };
    return { ...run, inventory, phase: next, recruitRow: null, version: 5 };
  },
  // v5 -> v6: the starting picks moved from their own screen to over the first fight's board. A save in
  // the old draft goes to the map with its picks undone; the first fight starts them over.
  5: (old) => {
    const run = old as Record<string, unknown>;
    const phase = (run.phase ?? {}) as Record<string, unknown>;
    if (phase.kind !== 'draft') return { ...run, version: 6 };
    return { ...run, phase: { kind: 'map' }, units: [], version: 6 };
  },
  // v6 -> v7: no starting picks at all; units come from the recruit row from the first fight on. A save
  // in the picks keeps the units already picked and drops the rest of the picks.
  6: (old) => {
    const run = old as Record<string, unknown>;
    const phase = (run.phase ?? {}) as Record<string, unknown>;
    if (phase.kind !== 'prepare' || !('draft' in phase)) return { ...run, version: 7 };
    const rest = { ...phase };
    delete rest.draft;
    return { ...run, phase: rest, version: 7 };
  },
};

export function serializeSave(run: RunState, savedAt: number): string {
  const file: SaveFile = { version: RUN_STATE_VERSION, savedAt, run };
  return JSON.stringify(file);
}

export type LoadResult =
  | { readonly ok: true; readonly run: RunState; readonly savedAt: number }
  | { readonly ok: false; readonly reason: string };

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Parse, migrate and sanity-check a save. Never throws: callers start a new run on failure. */
export function loadSave(ctx: GameCtx, json: string | null, migrations = MIGRATIONS): LoadResult {
  if (!json) return { ok: false, reason: 'no save' };
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, reason: 'corrupt save (not JSON)' };
  }
  if (!isObj(raw) || !isObj(raw.run) || typeof raw.savedAt !== 'number')
    return { ok: false, reason: 'corrupt save' };
  let run: unknown = raw.run;
  let version = isObj(run) && typeof run.version === 'number' ? run.version : -1;
  if (version > RUN_STATE_VERSION) return { ok: false, reason: `save is from a newer version (${version})` };
  try {
    while (version < RUN_STATE_VERSION) {
      const m = migrations[version];
      if (!m) return { ok: false, reason: `no migration from version ${version}` };
      run = m(run);
      version += 1;
    }
  } catch (e) {
    return { ok: false, reason: `migration failed: ${String(e)}` };
  }
  const problem = checkRun(ctx, run);
  if (problem) return { ok: false, reason: `invalid save: ${problem}` };
  return { ok: true, run: run as RunState, savedAt: raw.savedAt };
}

const PHASES = new Set([
  'map',
  'actCleared',
  'prepare',
  'battle',
  'shop',
  'event',
  'rest',
  'treasure',
  'ended',
]);

/** Structural and referential checks: enough to guarantee the UI and reducer won't crash on it. */
function checkRun(ctx: GameCtx, v: unknown): string | null {
  if (!isObj(v)) return 'not an object';
  if (v.version !== RUN_STATE_VERSION) return 'version';
  for (const k of ['seed', 'act', 'lives', 'gold', 'nextUid'] as const)
    if (typeof v[k] !== 'number' || !Number.isFinite(v[k])) return `field ${k}`;
  if (!ctx.content.db.acts[v.act as number]) return 'unknown act';
  if (!isObj(v.rng) || RNG_STREAMS.some((n) => typeof (v.rng as Record<string, unknown>)[n] !== 'number'))
    return 'rng';
  if (!isObj(v.map) || !isObj(v.map.nodes) || !Array.isArray(v.map.start)) return 'map';
  const nodes = v.map.nodes;
  if (!Array.isArray(v.path) || v.path.some((p) => typeof p !== 'string' || !(p in nodes))) return 'path';
  if (!Array.isArray(v.units)) return 'units';
  for (const u of v.units) {
    if (!isObj(u) || typeof u.uid !== 'number' || typeof u.def !== 'string' || !ctx.content.db.units[u.def])
      return 'unit';
    if (!Array.isArray(u.items) || u.items.some((i) => typeof i !== 'string' || !ctx.content.db.items[i]))
      return 'unit items';
    if (!isObj(u.slot) || (u.slot.kind !== 'board' && u.slot.kind !== 'bench')) return 'unit slot';
    if (!isObj(u.bonus)) return 'unit bonus';
  }
  if (
    !Array.isArray(v.inventory) ||
    v.inventory.some((i) => typeof i !== 'string' || !ctx.content.db.items[i])
  )
    return 'inventory';
  if (!Array.isArray(v.seenEvents)) return 'seenEvents';
  if (typeof v.extraSlots !== 'number' || v.extraSlots < 0) return 'extraSlots';
  if (v.evolution !== null) {
    const ev = v.evolution;
    if (!isObj(ev) || !Array.isArray(ev.options) || !Array.isArray(ev.uids)) return 'evolution';
    if (ev.options.some((o) => typeof o !== 'string' || !ctx.content.db.units[o])) return 'evolution options';
  }
  if (!isObj(v.phase) || typeof v.phase.kind !== 'string' || !PHASES.has(v.phase.kind)) return 'phase';
  if ('node' in v.phase && !(String(v.phase.node) in nodes)) return 'phase node';
  if (
    v.phase.kind === 'actCleared' &&
    !(v.phase.act === v.act && typeof v.act === 'number' && ctx.content.db.acts[v.act + 1])
  )
    return 'phase act';
  if (!isObj(v.stats) || !Array.isArray(v.stats.livesLostByFloor)) return 'stats';
  if (v.recruitRow !== null) {
    const row = v.recruitRow;
    if (!isObj(row) || typeof row.locked !== 'boolean' || !Array.isArray(row.offers)) return 'recruit row';
    if (row.offers.some((o) => !isObj(o) || typeof o.id !== 'string' || !ctx.content.db.units[o.id]))
      return 'recruit offers';
  }
  if (v.phase.kind === 'battle' && !isObj(v.phase.reward)) return 'battle reward';
  return null;
}

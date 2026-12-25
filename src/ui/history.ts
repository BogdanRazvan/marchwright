/**
 * Run history (spec 0043): every run's fights, kept in the platform's store so a lost run can be looked at
 * afterwards. Each battle keeps its full input (both lineups, the dice, the ground), so it replays
 * exactly; `npm run history -- <file>` reads an exported run. The last `KEEP` runs stay.
 */
import { eventChoices } from '../core';
import { getPlatform } from '../platform';
import type { BattleInput, BattleReward, GameCtx, ItemId, NodeType, RunState, UnitId } from '../core';

export interface HistoryUnit {
  readonly def: UnitId;
  readonly items: readonly ItemId[];
  /** `board x,y` or `bench`. */
  readonly at: string;
}

export interface HistoryBattle {
  readonly act: number;
  readonly floor: number;
  readonly node: NodeType;
  readonly won: boolean;
  readonly input: BattleInput;
  readonly reward: BattleReward | null;
  readonly layout: string | null;
  /** Before the fight (records before spec 0059 step 1 hold `lives` instead). */
  readonly health?: number;
  readonly lives?: number;
  /** Health the fight took (absent on older records). */
  readonly healthLost?: number;
  readonly gold: number;
  /** The whole warband (board and bench) as it went in. */
  readonly warband: readonly HistoryUnit[];
}

/** An event choice (your call, 2026-12-02: events can cost health, so they belong in the record). */
export interface HistoryEvent {
  readonly act: number;
  readonly floor: number;
  readonly event: string;
  readonly title: string;
  readonly choice: string;
  /** Before the choice (records before spec 0059 step 1 hold `lives` instead). */
  readonly health?: number;
  readonly lives?: number;
  readonly gold: number;
}

/** What ended the run: the fight or event that took the last of your health, or the menu. */
export type HistoryEnd =
  | { readonly kind: 'battle'; readonly floor: number }
  | { readonly kind: 'event'; readonly floor: number; readonly title: string; readonly choice: string }
  | { readonly kind: 'boss' }
  | { readonly kind: 'abandoned' };

export interface HistoryRun {
  readonly id: string;
  readonly seed: number;
  /** The run's trial (spec 0162); absent on the normal game. */
  readonly trial?: number;
  /** Who led it (spec 0163); absent before warlords. */
  readonly warlord?: string;
  /** The day it was the daily of (spec 0164). */
  readonly daily?: string;
  readonly startedAt: number;
  endedAt: number | null;
  outcome: 'victory' | 'defeat' | 'abandoned' | null;
  /** Started before the history existed: the fights before it are missing. */
  readonly partial: boolean;
  readonly battles: HistoryBattle[];
  /** Event choices in order (missing in records made before 2026-12-02). */
  readonly events?: HistoryEvent[];
  /** How the run ended (missing in records made before 2026-12-02). */
  endCause?: HistoryEnd | null;
  /** The warband when the run ended. */
  finalWarband: HistoryUnit[] | null;
  /** The content version the run was played on (the save version), for replays. */
  readonly version: number;
}

export interface HistoryFile {
  readonly kind: 'marchwright-run';
  readonly exportedAt: number;
  readonly run: HistoryRun;
}

/** Runs kept (each battle is a few KB). */
const KEEP = 12;

/** What is kept: the runs, newest first, and the one being played. */
interface Kept {
  runs: HistoryRun[];
  active: string | null;
  /** Fields of a newer version, written back as they were (spec 0165). */
  rest?: Readonly<Record<string, unknown>>;
}

function load(): Kept {
  try {
    const v = JSON.parse(getPlatform().store.get('history') ?? 'null') as HistoryRun[] | Partial<Kept> | null;
    // Before spec 0165 the runs were kept alone.
    if (Array.isArray(v)) return { runs: v, active: null };
    const { runs, active, ...rest } = v ?? {};
    return { runs: Array.isArray(runs) ? runs : [], active: active ?? null, rest };
  } catch {
    return { runs: [], active: null };
  }
}

function save({ runs, active, rest }: Kept): void {
  const { store } = getPlatform();
  const first = (n: number): string => JSON.stringify({ ...rest, active, runs: runs.slice(0, n) });
  // Storage full: drop the oldest half and try once more, else the game plays on without them.
  if (!store.set('history', first(KEEP))) store.set('history', first(Math.floor(KEEP / 2)));
}

export function warbandOf(run: RunState): HistoryUnit[] {
  return run.units.map((u) => ({
    def: u.def,
    items: u.items,
    at: u.slot.kind === 'board' ? `board ${u.slot.x},${u.slot.y}` : 'bench',
  }));
}

/** Newest first. */
export function listRuns(): HistoryRun[] {
  return load().runs;
}

export function clearHistory(): void {
  save({ ...load(), runs: [], active: null });
}

/** A new run begins. */
export function startRecord(run: RunState, now: number): void {
  const rec: HistoryRun = {
    id: `${run.seed}-${now}`,
    seed: run.seed,
    ...(run.trial ? { trial: run.trial } : {}),
    ...(run.warlord !== undefined ? { warlord: run.warlord } : {}),
    ...(run.daily !== undefined ? { daily: run.daily } : {}),
    startedAt: now,
    endedAt: null,
    outcome: null,
    partial: false,
    battles: [],
    finalWarband: null,
    version: run.version,
  };
  const kept = load();
  save({ ...kept, runs: [rec, ...kept.runs], active: rec.id });
}

/** Whether a run of your own (not a daily) began after this moment. */
export const startedSince = (time: number): boolean =>
  listRuns().some((r) => r.daily === undefined && r.startedAt > time);

/**
 * The record of the run being played: the active one when its seed matches, else a new partial one. Its version
 * may be older: a converted run goes on with the record it had (spec 0165).
 */
function current(kept: Kept, run: RunState, now: number): HistoryRun {
  const mine = kept.runs.filter((r) => r.seed === run.seed && r.daily === run.daily && r.outcome === null);
  // A daily and a normal run can both be under way (spec 0164): the other's record is then the newest that fits.
  const found = mine.find((r) => r.id === kept.active) ?? mine[0];
  if (found) {
    kept.active = found.id;
    return found;
  }
  const rec: HistoryRun = {
    id: `${run.seed}-${now}`,
    seed: run.seed,
    ...(run.trial ? { trial: run.trial } : {}),
    ...(run.warlord !== undefined ? { warlord: run.warlord } : {}),
    ...(run.daily !== undefined ? { daily: run.daily } : {}),
    startedAt: now,
    endedAt: null,
    outcome: null,
    partial: true,
    battles: [],
    finalWarband: null,
    version: run.version,
  };
  kept.runs.unshift(rec);
  kept.active = rec.id;
  return rec;
}

/**
 * After each step of a run: a finished battle or an event choice is added; the end of the run closes the
 * record with what ended it.
 */
export function recordStep(ctx: GameCtx, prev: RunState, next: RunState, now: number): void {
  const ph = prev.phase;
  const finished = ph.kind === 'battle' && next.phase.kind !== 'battle';
  const chose =
    ph.kind === 'event' &&
    ph.chosen === null &&
    (next.phase.kind === 'ended' || (next.phase.kind === 'event' && next.phase.chosen !== null));
  const ended = next.phase.kind === 'ended' && prev.phase.kind !== 'ended';
  if (!finished && !ended && !chose) return;
  const kept = load();
  const rec = current(kept, prev, now);
  if (ph.kind === 'event' && chose) {
    const ev = ctx.content.db.events[ph.event];
    const choices = eventChoices(ctx, prev, ph);
    const index = next.phase.kind === 'event' ? next.phase.chosen : null;
    // The run ended on the choice: find it as the one whose outcomes took the last of your health.
    const choice =
      index !== null && index !== undefined
        ? choices[index]
        : choices.find((c) => c.outcomes.some((o) => o.kind === 'health' && o.amount < 0));
    const node = prev.map.nodes[ph.node];
    const entry: HistoryEvent = {
      act: prev.act,
      floor: node?.floor ?? 0,
      event: ph.event,
      title: ev?.title ?? ph.event,
      choice: choice?.label ?? '?',
      health: prev.health,
      gold: prev.gold,
    };
    (rec as { events?: HistoryEvent[] }).events = [...(rec.events ?? []), entry];
    if (ended) rec.endCause = { kind: 'event', floor: entry.floor, title: entry.title, choice: entry.choice };
  }
  if (ph.kind === 'battle' && finished) {
    const node = prev.map.nodes[ph.node];
    rec.battles.push({
      act: prev.act,
      floor: node?.floor ?? 0,
      node: node?.type ?? 'battle',
      won: ph.won,
      input: ph.input,
      reward: ph.reward,
      layout: ph.layout ?? null,
      health: prev.health,
      healthLost: prev.health - next.health,
      gold: prev.gold,
      warband: warbandOf(prev),
    });
  }
  if (ended && next.phase.kind === 'ended') {
    if (ph.kind === 'battle') {
      const node = prev.map.nodes[ph.node];
      rec.endCause = node?.type === 'boss' ? { kind: 'boss' } : { kind: 'battle', floor: node?.floor ?? 0 };
    }
    rec.outcome = next.phase.outcome;
    rec.endedAt = now;
    rec.finalWarband = warbandOf(next);
    kept.active = null;
  }
  save(kept);
}

/** The run was given up from the menu. */
export function recordAbandon(run: RunState, now: number): void {
  const kept = load();
  const rec = current(kept, run, now);
  rec.outcome = 'abandoned';
  rec.endCause = { kind: 'abandoned' };
  rec.endedAt = now;
  rec.finalWarband = warbandOf(run);
  kept.active = null;
  save(kept);
}

/** Download one run as a JSON file (to look at it, or to hand it over: `npm run history -- <file>`). */
export function exportRun(run: HistoryRun, now: number): void {
  const file: HistoryFile = { kind: 'marchwright-run', exportedAt: now, run };
  const blob = new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `marchwright-run-${run.seed}-${new Date(run.startedAt).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

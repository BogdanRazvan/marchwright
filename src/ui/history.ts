/**
 * Run history (spec 0043): every run's fights, kept in this browser so a lost run can be looked at
 * afterwards. Each battle keeps its full input (both lineups, the dice, the ground), so it replays
 * exactly; `npm run history -- <file>` reads an exported run. The last `KEEP` runs stay.
 */
import type { BattleInput, BattleReward, ItemId, NodeType, RunState, UnitId } from '../core';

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
  /** Before the fight. */
  readonly lives: number;
  readonly gold: number;
  /** The whole warband (board and bench) as it went in. */
  readonly warband: readonly HistoryUnit[];
}

export interface HistoryRun {
  readonly id: string;
  readonly seed: number;
  readonly startedAt: number;
  endedAt: number | null;
  outcome: 'victory' | 'defeat' | 'abandoned' | null;
  /** Started before the history existed: the fights before it are missing. */
  readonly partial: boolean;
  readonly battles: HistoryBattle[];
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

const KEY = 'marchwright:history';
const ACTIVE = 'marchwright:history:active';
/** Runs kept (each battle is a few KB). */
const KEEP = 12;

function load(): HistoryRun[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as HistoryRun[]) : [];
  } catch {
    return [];
  }
}

function save(runs: HistoryRun[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(runs.slice(0, KEEP)));
  } catch {
    // Storage full or blocked: drop the oldest half and try once more, else give up quietly.
    try {
      localStorage.setItem(KEY, JSON.stringify(runs.slice(0, Math.max(1, Math.floor(KEEP / 2)))));
    } catch {
      // The game plays on without a history.
    }
  }
}

function activeId(): string | null {
  try {
    return localStorage.getItem(ACTIVE);
  } catch {
    return null;
  }
}

function setActive(id: string | null): void {
  try {
    if (id) localStorage.setItem(ACTIVE, id);
    else localStorage.removeItem(ACTIVE);
  } catch {
    // ignore
  }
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
  return load();
}

export function clearHistory(): void {
  save([]);
  setActive(null);
}

/** A new run begins. */
export function startRecord(run: RunState, now: number): void {
  const rec: HistoryRun = {
    id: `${run.seed}-${now}`,
    seed: run.seed,
    startedAt: now,
    endedAt: null,
    outcome: null,
    partial: false,
    battles: [],
    finalWarband: null,
    version: run.version,
  };
  save([rec, ...load()]);
  setActive(rec.id);
}

/** The record of the run being played: the active one when its seed matches, else a new partial one. */
function current(runs: HistoryRun[], run: RunState, now: number): HistoryRun {
  const id = activeId();
  const found = runs.find((r) => r.id === id && r.seed === run.seed && r.outcome === null);
  if (found) return found;
  const rec: HistoryRun = {
    id: `${run.seed}-${now}`,
    seed: run.seed,
    startedAt: now,
    endedAt: null,
    outcome: null,
    partial: true,
    battles: [],
    finalWarband: null,
    version: run.version,
  };
  runs.unshift(rec);
  setActive(rec.id);
  return rec;
}

/** After each step of a run: a finished battle is added; the end of the run closes the record. */
export function recordStep(prev: RunState, next: RunState, now: number): void {
  const ph = prev.phase;
  const finished = ph.kind === 'battle' && next.phase.kind !== 'battle';
  const ended = next.phase.kind === 'ended' && prev.phase.kind !== 'ended';
  if (!finished && !ended) return;
  const runs = load();
  const rec = current(runs, prev, now);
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
      lives: prev.lives,
      gold: prev.gold,
      warband: warbandOf(prev),
    });
  }
  if (ended && next.phase.kind === 'ended') {
    rec.outcome = next.phase.outcome;
    rec.endedAt = now;
    rec.finalWarband = warbandOf(next);
    setActive(null);
  }
  save(runs);
}

/** The run was given up from the menu. */
export function recordAbandon(run: RunState, now: number): void {
  const runs = load();
  const rec = current(runs, run, now);
  rec.outcome = 'abandoned';
  rec.endedAt = now;
  rec.finalWarband = warbandOf(run);
  setActive(null);
  save(runs);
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

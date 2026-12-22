/**
 * The testing area's match model (spec 0078): a guess at how strong a team is, used to build two close
 * teams without fighting them first, and corrected by the fights that prove it wrong.
 *
 * A unit's strength is √(effective health × damage per second) from its stats with items and synergies,
 * times a learned factor for its kind and for each of its items. A side's chance is a logistic curve on
 * the log of the two sides' strength ratio, with a learned steepness. No DOM here: the trainer
 * (`npm run match-model`) and the tests use it too.
 */
import {
  previewStats,
  simulate,
  teamTraits,
  type BattleResult,
  type GameCtx,
  type ItemId,
  type Team,
  type UnitId,
} from '../core';
import {
  teamOf,
  toBattleInput,
  placeTeam,
  randomTeam,
  type BatchSummary,
  type TestSetup,
  type TestUnit,
} from './testing';

/** One prediction the fights proved wrong, and the model's reading of why. */
export interface MatchMiss {
  readonly at: string;
  readonly predicted: number;
  readonly measured: number;
  readonly fights: number;
  readonly reason: string;
  readonly player: readonly string[];
  readonly enemy: readonly string[];
}

export interface MatchModel {
  readonly version: 1;
  /** Steepness of the win curve: chance = 1 / (1 + (enemy / player) ^ k). */
  readonly k: number;
  /** Learned strength factors (1 = as its stats say). */
  readonly units: Readonly<Record<string, number>>;
  readonly items: Readonly<Record<string, number>>;
  /** Batches it has learned from. */
  readonly learned: number;
  /** The latest misses, newest last. */
  readonly misses: readonly MatchMiss[];
}

export const DEFAULT_MODEL: MatchModel = { version: 1, k: 3, units: {}, items: {}, learned: 0, misses: [] };

/** A miss is a measured win rate this far from the prediction. */
export const MISS_POINTS = 0.1;
const KEEP_MISSES = 60;
const FACTOR_MIN = 0.2;
const FACTOR_MAX = 5;

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** A unit's strength on its side (its items, its side's synergies), with the learned factors. */
export function unitPower(ctx: GameCtx, model: MatchModel, u: TestUnit, side: readonly TestUnit[]): number {
  const traits = teamTraits(
    ctx.content,
    side.map((x) => x.def),
  );
  const s = previewStats(ctx.content, ctx.config, u.def, u.items, {}, traits);
  if (!s) return 0;
  const K = ctx.config.battle.armorConstant;
  const ehp = s.maxHp * (1 + (s.armor + s.magicResist) / (2 * K));
  const dps = s.attackDamage * s.attackSpeed;
  let f = model.units[u.def] ?? 1;
  for (const it of u.items) f *= model.items[it] ?? 1;
  return Math.sqrt(Math.max(0, ehp) * Math.max(0, dps)) * f;
}

export function teamPower(ctx: GameCtx, model: MatchModel, team: readonly TestUnit[]): number {
  return team.reduce((sum, u) => sum + unitPower(ctx, model, u, team), 0);
}

/** Your side's predicted win rate. */
export function predict(ctx: GameCtx, model: MatchModel, setup: TestSetup): number {
  const p = teamPower(ctx, model, teamOf(setup, 'player'));
  const e = teamPower(ctx, model, teamOf(setup, 'enemy'));
  if (p <= 0 || e <= 0) return p > 0 ? 1 : e > 0 ? 0 : 0.5;
  return 1 / (1 + Math.pow(e / p, model.k));
}

/**
 * Two random teams the model calls even (spec 0078): a random team of yours, then the enemy among
 * `candidates` random teams whose predicted chance is nearest 50%. No fights: instant.
 */
export function instantEvenMatch(
  ctx: GameCtx,
  model: MatchModel,
  size: number,
  rand: () => number,
  withItems = true,
  candidates = 300,
): { setup: TestSetup; predicted: number } {
  const player = randomTeam(ctx, 'player', size, rand, withItems);
  let best: { setup: TestSetup; predicted: number } | null = null;
  for (let i = 0; i < candidates; i++) {
    const setup: TestSetup = { units: [...player, ...randomTeam(ctx, 'enemy', size, rand, withItems)] };
    const predicted = predict(ctx, model, setup);
    if (!best || Math.abs(predicted - 0.5) < Math.abs(best.predicted - 0.5)) best = { setup, predicted };
  }
  return best ?? { setup: { units: player }, predicted: 1 };
}

/** Your side's win rate over `fights` fights of a setup, seeds from `seed`. */
function winRate(ctx: GameCtx, setup: TestSetup, fights: number, seed = 1): number {
  let wins = 0;
  for (let i = 0; i < fights; i++)
    if (simulate(toBattleInput(setup, seed + i), ctx).winner === 'player') wins++;
  return wins / fights;
}

/**
 * Two random teams proven close by fighting (2026-12-08): the model rates units by their stats alone, so
 * skills, item effects (mana gain, double cast, passives) and synergies throw its guesses far off. The
 * enemy carries exactly your side's items, dealt to its own units, so items can't tip the match. The
 * model's best guess is the start; then one unit at a time, on either side, is swapped for a stronger or
 * weaker one, keeping a swap when the measured rate lands no further from 50%, until it is within `close` or `budget` fights are spent.
 */
export function measuredEvenMatch(
  ctx: GameCtx,
  model: MatchModel,
  size: number,
  rand: () => number,
  withItems = true,
  { fights = 32, budget = 640, close = 0.06 } = {},
): { setup: TestSetup; predicted: number } {
  const slots = ctx.config.run.itemSlots;
  const pool = Object.values(ctx.content.db.units).filter((u) => u.pool === 'player' && u.stars <= 2);
  const pickOf = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)] as T;
  const start = randomTeam(ctx, 'player', size, rand, withItems);
  // Each side's item sets by slot: yours as rolled, the enemy's the same items dealt round its slots.
  const mine = start.map((u) => u.items);
  const theirs: ItemId[][] = start.map(() => []);
  for (const it of mine.flat()) {
    const open = theirs.filter((h) => h.length < slots);
    pickOf(open.length ? open : theirs).push(it);
  }
  /** A unit's strength on its own, bare: only to steer which way a swap goes. */
  const alone = (def: UnitId): number => unitPower(ctx, model, { def, items: [], x: 0, y: 0 }, []);
  /** Both line-ups (unit ids by slot) as a setup, each slot keeping its items. */
  const setupOf = (p: readonly UnitId[], e: readonly UnitId[]): TestSetup => ({
    units: [
      ...placeTeam(
        ctx,
        'player',
        p.map((def, i) => ({ def, items: mine[i] ?? [] })),
      ),
      ...placeTeam(
        ctx,
        'enemy',
        e.map((def, i) => ({ def, items: theirs[i] ?? [] })),
      ),
    ],
  });
  let yours: UnitId[] = start.map((u) => u.def);
  // The start: the model's nearest guess among random enemy line-ups (instant, no fights).
  let foes: UnitId[] = [];
  let guess = Infinity;
  for (let i = 0; i < 120; i++) {
    const d = Array.from({ length: size }, () => pickOf(pool).id);
    const off = Math.abs(predict(ctx, model, setupOf(yours, d)) - 0.5);
    if (off < guess) [foes, guess] = [d, off];
  }
  let best = setupOf(yours, foes);
  let rate = winRate(ctx, best, fights);
  // Every reading has its own seeds, so no line-up is kept for doing well on one lucky set.
  for (let spent = fights; spent + fights <= budget && Math.abs(rate - 0.5) > close; spent += fights) {
    // Steer the swap: when you win too often, a weaker unit of yours or a stronger enemy, and the
    // other way round when you lose. Either side may change, so no one unit can lock the match.
    const onYours = rand() < 0.5;
    const d = [...(onYours ? yours : foes)];
    const at = Math.floor(rand() * d.length);
    const now = alone(d[at] as UnitId);
    const stronger = rate > 0.5 !== onYours;
    const side = pool.filter((u) => (stronger ? alone(u.id) > now : alone(u.id) < now));
    d[at] = pickOf(side.length ? side : pool).id;
    const [p, e] = onYours ? [d, foes] : [yours, d];
    const setup = setupOf(p, e);
    const r = winRate(ctx, setup, fights, 1 + spent);
    // Ties are kept too, so the search walks on across a flat stretch (a side winning every fight).
    if (Math.abs(r - 0.5) <= Math.abs(rate - 0.5)) [yours, foes, best, rate] = [p, e, setup, r];
  }
  return { setup: best, predicted: rate };
}

const nameOf = (ctx: GameCtx, def: UnitId): string => ctx.content.db.units[def]?.name ?? def;
const itemName = (ctx: GameCtx, id: ItemId): string => ctx.content.db.items[id]?.name ?? id;
const label = (ctx: GameCtx, u: TestUnit): string =>
  `${nameOf(ctx, u.def)} ${'★'.repeat(ctx.content.db.units[u.def]?.stars ?? 1)}${u.items.length ? ` [${u.items.map((i) => itemName(ctx, i)).join(', ')}]` : ''}`;

/** How a unit did against what the model expected of it: its share of its side's work over its share of its side's strength. */
interface UnitReading {
  readonly team: Team;
  readonly unit: TestUnit;
  readonly ratio: number;
}

/**
 * Work is damage dealt, healing and half the damage taken (a tank's work is standing in the way).
 * Ratios above 1: it did more than its strength share, so the model underrates it.
 */
function readUnits(ctx: GameCtx, model: MatchModel, setup: TestSetup, summary: BatchSummary): UnitReading[] {
  const out: UnitReading[] = [];
  for (const team of ['player', 'enemy'] as const) {
    const side = teamOf(setup, team);
    const lines = summary.units.filter((u) => u.team === team);
    const work = (u: (typeof lines)[number]): number => u.dealt + u.healed + u.taken / 2;
    const totalWork = lines.reduce((s, u) => s + work(u), 0);
    const powers = side.map((u) => unitPower(ctx, model, u, side));
    const totalPower = powers.reduce((s, p) => s + p, 0);
    if (totalWork <= 0 || totalPower <= 0) continue;
    for (const line of lines) {
      const unit = side[line.setup];
      const power = powers[line.setup];
      if (!unit || !power) continue;
      const ratio = clamp(work(line) / totalWork / (power / totalPower), 0.25, 4);
      out.push({ team, unit, ratio });
    }
  }
  return out;
}

/** Why the prediction missed, in a sentence or two. */
export function explain(
  ctx: GameCtx,
  model: MatchModel,
  setup: TestSetup,
  summary: BatchSummary,
  predicted: number,
): string {
  const measured = summary.playerWins / Math.max(1, summary.fights);
  const pct = (x: number): string => `${Math.round(x * 100)}%`;
  const head = `Predicted you win ${pct(predicted)}, measured ${pct(measured)}.`;
  if (Math.abs(measured - predicted) <= MISS_POINTS) return `${head} Close enough.`;
  const strong: Team = measured > predicted ? 'player' : 'enemy';
  const reads = readUnits(ctx, model, setup, summary);
  const sideName = strong === 'player' ? 'your side' : 'the enemy side';
  const under = reads.filter((r) => r.team === strong && r.ratio >= 1.3).sort((a, b) => b.ratio - a.ratio);
  const over = reads.filter((r) => r.team !== strong && r.ratio <= 0.77).sort((a, b) => a.ratio - b.ratio);
  const parts = [`The model underrated ${sideName}.`];
  if (under[0])
    parts.push(
      `Underrated: ${under
        .slice(0, 2)
        .map((r) => `${label(ctx, r.unit)} (${r.ratio.toFixed(1)}× its expected share)`)
        .join(', ')}.`,
    );
  if (over[0])
    parts.push(
      `Overrated: ${over
        .slice(0, 2)
        .map((r) => `${label(ctx, r.unit)} (${r.ratio.toFixed(1)}×)`)
        .join(', ')}.`,
    );
  if (!under[0] && !over[0]) parts.push('No single unit stands out: synergies or the line-up as a whole.');
  return `${head} ${parts.join(' ')}`;
}

/**
 * Learns from a batch (spec 0078): one step of logistic regression on the win rate. The model says
 * chance = σ(k · (ln S_you − ln S_enemy)), S a side's summed strength. Each unit's learned factor moves
 * by its share of its side's strength times the miss (measured − predicted), up for the side that beat
 * its prediction, down for the other; its items take half the step. k moves with the miss times the
 * strength gap: one-sided fights the model called close make the curve steeper.
 */
export function learn(
  ctx: GameCtx,
  model: MatchModel,
  setup: TestSetup,
  summary: BatchSummary,
  at: string,
  rate = 1,
): { model: MatchModel; predicted: number; reason: string; miss: boolean } {
  const predicted = predict(ctx, model, setup);
  const measured = summary.playerWins / Math.max(1, summary.fights);
  const reason = explain(ctx, model, setup, summary, predicted);
  const miss = Math.abs(measured - predicted) > MISS_POINTS;
  // Fewer fights, smaller steps: the measure itself is noisy.
  const step = rate * Math.min(1, summary.fights / 100);
  const diff = measured - predicted;
  const units: Record<string, number> = { ...model.units };
  const items: Record<string, number> = { ...model.items };
  let gap = 0;
  for (const team of ['player', 'enemy'] as const) {
    const side = teamOf(setup, team);
    const powers = side.map((u) => unitPower(ctx, model, u, side));
    const total = powers.reduce((a, b) => a + b, 0);
    if (total <= 0) continue;
    gap += (team === 'player' ? 1 : -1) * Math.log(total);
    side.forEach((u, i) => {
      const share = (powers[i] ?? 0) / total;
      const g = step * model.k * diff * share * (team === 'player' ? 1 : -1);
      const adj = Math.exp(clamp(g, -0.5, 0.5));
      units[u.def] = clamp((units[u.def] ?? 1) * adj, FACTOR_MIN, FACTOR_MAX);
      for (const it of u.items) items[it] = clamp((items[it] ?? 1) * Math.sqrt(adj), FACTOR_MIN, FACTOR_MAX);
    });
  }
  const k = clamp(model.k + step * diff * gap * 2, 0.5, 20);
  const entry: MatchMiss = {
    at,
    predicted: Math.round(predicted * 1000) / 1000,
    measured: Math.round(measured * 1000) / 1000,
    fights: summary.fights,
    reason,
    player: teamOf(setup, 'player').map((u) => label(ctx, u)),
    enemy: teamOf(setup, 'enemy').map((u) => label(ctx, u)),
  };
  return {
    model: {
      version: 1,
      k: Math.round(k * 1000) / 1000,
      units: roundAll(units),
      items: roundAll(items),
      learned: model.learned + 1,
      misses: miss ? [...model.misses, entry].slice(-KEEP_MISSES) : model.misses,
    },
    predicted,
    reason,
    miss,
  };
}

const roundAll = (r: Record<string, number>): Record<string, number> =>
  Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v * 1000) / 1000]));

/** A saved model from disk or storage, or the default when it doesn't read as one. */
export function parseModel(raw: unknown): MatchModel {
  const m = raw as Partial<MatchModel> | null;
  if (!m || m.version !== 1 || typeof m.k !== 'number') return DEFAULT_MODEL;
  const nums = (o: unknown): Record<string, number> =>
    Object.fromEntries(
      Object.entries((o as Record<string, unknown> | undefined) ?? {}).filter(
        (e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]),
      ),
    );
  return {
    version: 1,
    k: m.k,
    units: nums(m.units),
    items: nums(m.items),
    learned: typeof m.learned === 'number' ? m.learned : 0,
    misses: Array.isArray(m.misses) ? m.misses.slice(-KEEP_MISSES) : [],
  };
}

/** A trainer round's name in `at` starts so; anything else is a fight the user saved from the game. */
export const TRAINER = 'trainer';

/**
 * `trained` with the misses of `saved` that came from the game. The trainer's own misses are practice, and
 * they push the user's out of the short list while it learns, so the list is taken from the file instead.
 */
export function withSavedMisses(trained: MatchModel, saved: MatchModel): MatchModel {
  return { ...trained, misses: saved.misses.filter((m) => !m.at.startsWith(TRAINER)) };
}

/** Runs `fights` fights of a setup (seeds from `seed`) into a summary: for the trainer and the tests. */
export function measure(
  ctx: GameCtx,
  setup: TestSetup,
  fights: number,
  seed: number,
  add: (r: BattleResult) => void,
): void {
  for (let i = 0; i < fights; i++) add(simulate(toBattleInput(setup, seed + i), ctx));
}

/**
 * Matches proven close by fighting them (spec 0078): the testing area's instant even match draws from
 * here. Each records the balance it was measured on; a balance change makes it stale.
 */
export interface BankedMatch {
  readonly setup: TestSetup;
  /** Your side's measured win rate. */
  readonly rate: number;
  readonly fights: number;
  /** `fingerprint` of the content it was measured on. */
  readonly balance: string;
}

export interface MatchBank {
  readonly version: 1;
  readonly matches: readonly BankedMatch[];
}

export const EMPTY_BANK: MatchBank = { version: 1, matches: [] };
/** A banked match must land this close to 50% to count as close. */
export const CLOSE_POINTS = 0.1;

/** A short hash of everything that decides a fight: units (not their looks), abilities, items, traits, battle config. */
export function fingerprint(ctx: GameCtx): string {
  const db = ctx.content.db;
  const text = JSON.stringify(
    [db.units, db.abilities, db.items, db.traits, ctx.config.battle, ctx.config.run.itemSlots],
    (k, v: unknown) => (k === 'looks' ? undefined : v),
  );
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const sizeOf = (m: BankedMatch): number => teamOf(m.setup, 'player').length;

/** Whether any unit in the match carries an item. */
export const hasItems = (s: TestSetup): boolean => s.units.some((u) => u.items.length > 0);

/** The current-balance banked matches of `size` a side; `items` keeps only those with (or without) items. */
export function bankFor(bank: MatchBank, size: number, balance: string, items?: boolean): BankedMatch[] {
  return bank.matches.filter(
    (m) =>
      m.balance === balance && sizeOf(m) === size && (items === undefined || hasItems(m.setup) === items),
  );
}

/** Adds a match proven close (replacing the same line-up). */
export function bankAdd(bank: MatchBank, m: BankedMatch): MatchBank {
  const key = JSON.stringify(m.setup);
  return { version: 1, matches: [...bank.matches.filter((x) => JSON.stringify(x.setup) !== key), m] };
}

/** Drops a line-up (it turned out not close). */
export function bankDrop(bank: MatchBank, setup: TestSetup): MatchBank {
  const key = JSON.stringify(setup);
  return { version: 1, matches: bank.matches.filter((x) => JSON.stringify(x.setup) !== key) };
}

export function parseBank(raw: unknown): MatchBank {
  const b = raw as Partial<MatchBank> | null;
  if (!b || b.version !== 1 || !Array.isArray(b.matches)) return EMPTY_BANK;
  return {
    version: 1,
    matches: b.matches.filter(
      (m): m is BankedMatch =>
        typeof m === 'object' &&
        m !== null &&
        typeof (m as BankedMatch).rate === 'number' &&
        typeof (m as BankedMatch).balance === 'string' &&
        Array.isArray((m as BankedMatch).setup?.units),
    ),
  };
}

/**
 * The instant even match (spec 0078): a banked match of this size on the current balance, with items or
 * without as asked, when there is one (not `avoid`, the one on the board), else a match measured close now.
 */
export function evenMatch(
  ctx: GameCtx,
  model: MatchModel,
  bank: MatchBank,
  size: number,
  rand: () => number,
  withItems = true,
  avoid?: TestSetup,
): { setup: TestSetup; predicted: number; from: 'bank' | 'measured' } {
  const avoidKey = avoid ? JSON.stringify(avoid) : '';
  const pool = bankFor(bank, size, fingerprint(ctx), withItems).filter(
    (m) => JSON.stringify(m.setup) !== avoidKey,
  );
  const pick = pool[Math.floor(rand() * pool.length)];
  if (pick) return { setup: pick.setup, predicted: pick.rate, from: 'bank' };
  return { ...measuredEvenMatch(ctx, model, size, rand, withItems), from: 'measured' };
}

/** One saved batch as a Markdown entry for docs/playtest/fight-stats.md (spec 0078). */
export function fightStatsMarkdown(
  ctx: GameCtx,
  at: string,
  setup: TestSetup,
  summary: BatchSummary,
  seed: number,
  predicted: number,
  from: string,
  reason: string,
): string {
  const pct = (x: number): string => `${Math.round(x * 100)}%`;
  const win = summary.playerWins / Math.max(1, summary.fights);
  const line = (u: TestUnit): string => `${label(ctx, u)} @${u.x},${u.y}`;
  const rows = summary.units.map((u) => {
    const unit = teamOf(setup, u.team)[u.setup];
    const name = unit ? label(ctx, unit) : nameOf(ctx, u.def);
    return `| ${u.team === 'player' ? 'P' : 'E'} | ${name} | ${Math.round(u.dealt)} | ${Math.round(u.taken)} | ${Math.round(u.healed)} | ${pct(u.survived)} |`;
  });
  return [
    `## ${at} · you win ${pct(win)} over ${summary.fights} fights`,
    '',
    `Seeds ${seed} to ${seed + summary.fights - 1}, mean fight ${summary.seconds.toFixed(1)}s, balance ${fingerprint(ctx)}.`,
    `Predicted ${pct(predicted)} (${from}). ${reason}`,
    '',
    `- **Yours:** ${teamOf(setup, 'player').map(line).join('; ')}`,
    `- **Enemy:** ${teamOf(setup, 'enemy').map(line).join('; ')}`,
    '',
    '| Side | Unit | Dealt | Taken | Healed | Alive |',
    '| --- | --- | ---: | ---: | ---: | ---: |',
    ...rows,
  ].join('\n');
}

/**
 * The Fighting Pit's opponent check (spec 0105): npm run pit -- --runs 500 [--seed 1]
 * A greedy drafter (the best pick by its own worth, no counter picks, no noise) stands in for a human
 * with decent choices; it drafts against the pit's opponent and the fight plays out. The opponent is
 * tuned so this lands between 45% and 55%, overall and for each first picker and star level.
 */
import type { MapNode, PlayerAction, RunState } from '../core';
import { applyAction, autoPitPlacement, bestPick, createRng, draftDone, newRun } from '../core';
import { createGameCtx } from '../content';

const args = process.argv.slice(2);
const arg = (name: string, fallback: number): number => {
  const i = args.indexOf(`--${name}`);
  const v = i >= 0 ? Number(args[i + 1]) : NaN;
  return Number.isFinite(v) ? v : fallback;
};
const runs = arg('runs', 500);
const seed0 = arg('seed', 1);
const ctx = createGameCtx();
const p = ctx.config.places.pit;

const act = (s: RunState, a: PlayerAction): RunState => {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
};

type Tally = { n: number; won: number; draw: number };
const tally = (): Tally => ({ n: 0, won: 0, draw: 0 });
const all = tally();
const byFirst: Record<string, Tally> = { you: tally(), them: tally() };
const byStars: Record<string, Tally> = {};
const bySize: Record<string, Tally> = {};
const add = (t: Tally, out: string): void => {
  t.n++;
  if (out === 'won') t.won++;
  if (out === 'refund') t.draw++;
};

/** One pit at the given act floor: a fresh run standing in it, 9 gold to bet. */
function pitAt(seed: number, floor: number): RunState {
  const s = newRun(ctx, seed);
  const node = Object.values(s.map.nodes).find((n) => n.type !== 'boss' && n.floor > 0) as MapNode;
  const moved: MapNode = { ...node, type: 'pit', floor };
  return {
    ...s,
    gold: 9,
    map: { ...s.map, nodes: { ...s.map.nodes, [node.id]: moved } },
    path: [...s.path, node.id],
    phase: { kind: 'pit', node: node.id },
  };
}

const floors = ctx.content.db.acts[0]?.map.floors ?? 15;
for (let r = 0; r < runs; r++) {
  const floor = 2 + (r % (floors - 2));
  let s = act(pitAt(seed0 + r, floor), { type: 'pitMode', mode: 'join' });
  s = act(s, { type: 'pitBet', bet: p.bets[0] ?? 3 });
  let outcome = '';
  for (let i = 0; i < 200 && !outcome; i++) {
    const ph = s.phase;
    if (ph.kind === 'battle') s = act(s, { type: 'finishBattle' });
    else if (ph.kind === 'minigame' && ph.setup.game === 'pit') {
      const setup = ph.setup;
      const d = ph.state.draft;
      if (ph.state.stage === 'done') outcome = ph.state.outcome ?? '?';
      else if (!d) throw new Error('no draft');
      else if (!draftDone(setup, d)) {
        const pick = bestPick(ctx, setup, d, 'you', { counterWeight: 0, noise: 0 }, createRng(0));
        s = act(s, { type: 'pitPick', kind: pick.kind, index: pick.index });
      } else s = act(s, { type: 'pitFight', ...autoPitPlacement(ctx, setup, d) });
    } else throw new Error(`unexpected phase ${ph.kind}`);
  }
  const ph = s.phase;
  if (ph.kind !== 'minigame' || ph.setup.game !== 'pit') continue;
  const stars = p.stars.filter((row) => row.from <= floor).at(-1)?.stars ?? 1;
  add(all, outcome);
  add(byFirst[ph.setup.first] ?? tally(), outcome);
  add((byStars[`${stars} star`] ??= tally()), outcome);
  add((bySize[`${ph.setup.fighters.length} fighters`] ??= tally()), outcome);
}

const pct = (x: number, n: number): string => `${((100 * x) / Math.max(1, n)).toFixed(1)}%`;
const line = (name: string, t: Tally): string =>
  `${name.padEnd(14)} ${String(t.n).padStart(4)} pits   won ${pct(t.won, t.n).padStart(6)}   draws ${pct(t.draw, t.n)}`;
const ai = (a: { counterWeight: number; noise: number }): string =>
  `counter ${a.counterWeight}, noise ${a.noise}`;
console.log(
  `Fighting Pit: greedy drafter against the opponent (first: ${ai(p.ai.first)}; second: ${ai(p.ai.second)})`,
);
console.log(line('all', all));
for (const [k, t] of Object.entries(byFirst)) console.log(line(`${k} first`, t));
for (const [k, t] of Object.entries(byStars)) console.log(line(k, t));
for (const k of Object.keys(bySize).sort((a, b) => parseInt(a) - parseInt(b)))
  console.log(line(k, bySize[k] as Tally));

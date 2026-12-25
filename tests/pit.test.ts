import { describe, expect, it } from 'vitest';
import { generateMap } from '../src/core/map/generate';
import { autoPitPlacement, bestPick, draftDone, pitHalf } from '../src/core/minigames/pit';
import { MINIGAMES } from '../src/core/minigames';
import { createRng } from '../src/core/rng';
import { applyAction, newRun } from '../src/core/run/run';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { MinigamePhase, PlayerAction, RunState } from '../src/core/run/types';
import { ctx } from './helpers';

/** Spec 0105: the Fighting Pit. */

function ok(s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
}
function err(s: RunState, a: PlayerAction): string {
  const r = applyAction(ctx, s, a);
  if (r.ok) throw new Error(`${a.type} should have failed`);
  return r.error;
}

const pitCfg = ctx.config.places.pit;

/** Stand in a pit on `floor` of act 1 (its choice screen), holding `gold`. */
function atPit(seed: number, floor = 8, gold = 30): RunState {
  const s0 = newRun(ctx, seed);
  const nodes = Object.values(s0.map.nodes);
  const target = nodes.find((n) => n.floor === floor && nodes.some((p) => p.next.includes(n.id)))!;
  const parent = nodes.find((p) => p.next.includes(target.id))!;
  const { tolls: _t, ...free } = parent;
  const s: RunState = {
    ...s0,
    map: {
      ...s0.map,
      nodes: { ...s0.map.nodes, [target.id]: { ...target, type: 'pit' }, [parent.id]: free },
    },
    path: [s0.map.start[0]!, parent.id],
    phase: { kind: 'map' },
    recruitRow: null,
    gold,
  };
  return ok(s, { type: 'chooseNode', node: target.id });
}
const join = (seed: number, floor = 8, gold = 30): RunState =>
  ok(atPit(seed, floor, gold), { type: 'pitMode', mode: 'join' });

function pit(s: RunState): MinigamePhase & { setup: { game: 'pit' } } {
  if (s.phase.kind !== 'minigame' || s.phase.setup.game !== 'pit')
    throw new Error(`not in a pit: ${s.phase.kind}`);
  return s.phase as MinigamePhase & { setup: { game: 'pit' } };
}

/** Draft greedily to the end. */
function draftOut(s: RunState): RunState {
  for (let i = 0; i < 40; i++) {
    const ph = pit(s);
    const d = ph.state.draft!;
    if (draftDone(ph.setup, d)) return s;
    const p = bestPick(ctx, ph.setup, d, 'you', { counterWeight: 0, noise: 0 }, createRng(0));
    s = ok(s, { type: 'pitPick', kind: p.kind, index: p.index });
  }
  throw new Error('draft did not end');
}
/** Draft, place automatically, fight and come back from the battle. */
function fightOut(s: RunState): RunState {
  s = draftOut(s);
  const ph = pit(s);
  s = ok(s, { type: 'pitFight', ...autoPitPlacement(ctx, ph.setup, ph.state.draft!) });
  expect(s.phase.kind).toBe('battle');
  return ok(s, { type: 'finishBattle' });
}

describe('the pit place (AC-1, AC-2)', () => {
  it('opens on a choice of joining or wagering, and you may walk out', () => {
    const s = atPit(3);
    expect(s.phase.kind).toBe('pit');
    expect(ok(s, { type: 'leaveNode' }).phase.kind).toBe('map');
    expect(pit(ok(s, { type: 'pitMode', mode: 'join' })).state.stage).toBe('intro');
  });

  it('runs the old wager game from the pit, and the minigame place never rolls it (AC-3)', () => {
    const s = ok(atPit(3), { type: 'pitMode', mode: 'wager' });
    if (s.phase.kind !== 'minigame') throw new Error('expected the wager');
    expect(s.phase.game).toBe('wager');
    expect(MINIGAMES).not.toContain('wager');
    expect(MINIGAMES).not.toContain('pit');
  });

  it('no generated map has a shop or a caravan (AC-11, AC-12)', () => {
    for (const act of ctx.content.db.acts)
      for (let seed = 1; seed <= 40; seed++) {
        const m = generateMap(act, createRng(seed), ctx.config.places.hoard.prizeWeights);
        const kinds = new Set<string>(Object.values(m.nodes).map((n) => n.type));
        expect(kinds.has('shop')).toBe(false);
        expect(kinds.has('caravan')).toBe(false);
      }
  });
});

describe('the table (AC-4, AC-5)', () => {
  it('leans to common and rare on early act floors, higher later', () => {
    const lowShare = (floor: number): number => {
      let low = 0;
      for (let seed = 1; seed <= 80; seed++) {
        const r = Math.min(
          ...pit(join(seed, floor)).setup.fighters.map((id) => ctx.content.db.units[id]!.rarity),
        );
        if (r === 1) low++;
      }
      return low / 80;
    };
    const early = lowShare(2);
    expect(early).toBeGreaterThan(0.45);
    expect(early).toBeGreaterThan(lowShare(12) + 0.2);
  });

  it('rolls even counts in range, two of a kind at most, equal stars, two neighbouring rarities and one item tier', () => {
    const sizes = new Set<number>();
    const seen = new Set<number>();
    for (const floor of [3, 8, 12]) {
      for (let seed = 1; seed <= 25; seed++) {
        const { setup } = pit(join(seed, floor));
        const nf = setup.fighters.length;
        const ni = setup.items.length;
        sizes.add(nf);
        expect(nf % 2).toBe(0);
        expect(nf).toBeGreaterThanOrEqual(6);
        expect(nf).toBeLessThanOrEqual(16);
        expect(ni % 2).toBe(0);
        expect(ni).toBeGreaterThanOrEqual(2);
        expect(ni).toBeLessThanOrEqual(8);
        const row = <T extends { from: number }>(rows: readonly T[]): T =>
          rows.filter((r) => r.from <= floor).at(-1)!;
        const stars = row(pitCfg.stars).stars;
        // At most two of a kind on the table, so no side can draft three alike and star one up.
        const copies = new Map<string, number>();
        for (const id of setup.fighters) copies.set(id, (copies.get(id) ?? 0) + 1);
        expect(Math.max(...copies.values())).toBeLessThanOrEqual(2);
        for (const id of setup.fighters) {
          const u = ctx.content.db.units[id]!;
          expect(u.stars).toBe(stars);
        }
        // Two neighbouring rarities at most (evolved units keep their base's rarity).
        const rarities = [...new Set(setup.fighters.map((id) => ctx.content.db.units[id]!.rarity))];
        expect(Math.max(...rarities) - Math.min(...rarities)).toBeLessThanOrEqual(1);
        for (const r of rarities) seen.add(r);
        const tier = row(pitCfg.itemTier).tier;
        for (const id of setup.items) expect(ctx.content.db.items[id]?.tier).toBe(tier);
      }
    }
    expect(sizes.size).toBeGreaterThan(2);
    // Every rarity shows up somewhere, on any floor.
    expect([...seen].sort()).toEqual([1, 2, 3, 4]);
  });

  it('flips the coin both ways over seeds, and the same seed rolls the same table', () => {
    const firsts = new Set(Array.from({ length: 20 }, (_, i) => pit(join(i + 1)).setup.first));
    expect(firsts).toEqual(new Set(['you', 'them']));
    expect(pit(join(5)).setup).toEqual(pit(join(5)).setup);
  });
});

describe('the bet (AC-6)', () => {
  it('takes 0, 3, 6 or 9 and nothing else, and locks you in', () => {
    const s = join(4);
    expect(err(s, { type: 'pitBet', bet: 5 })).toMatch(/Pick a bet/);
    const bet = ok(s, { type: 'pitBet', bet: 6 });
    expect(bet.gold).toBe(24);
    expect(err(bet, { type: 'pitBet', bet: 3 })).toMatch(/placed/);
    expect(err(bet, { type: 'minigameChoose', choice: 'leave' })).toMatch(/fight it out/);
  });

  it('there is no watching: a 0 bet is refused, and under 3 gold you cannot join', () => {
    expect(err(join(4), { type: 'pitBet', bet: 0 })).toMatch(/Pick a bet/);
    expect(err(atPit(4, 8, 2), { type: 'pitMode', mode: 'join' })).toMatch(/3 gold/);
    expect(ok(atPit(4, 8, 2), { type: 'pitMode', mode: 'wager' }).phase.kind).toBe('minigame');
  });

  it('picks wait for the bet', () => {
    expect(err(join(4), { type: 'pitPick', kind: 'fighter', index: 0 })).toMatch(/bet/);
  });
});

describe('the draft (AC-7)', () => {
  it('goes one pick then two each, takes each pick once, and stops a side at half of each kind', () => {
    // A seed where you pick first, so your first pick is yours to make.
    const seed = Array.from({ length: 30 }, (_, i) => i + 1).find((x) => pit(join(x)).setup.first === 'you')!;
    let s = ok(join(seed), { type: 'pitBet', bet: 3 });
    const { setup } = pit(s);
    const half = pitHalf(setup);
    s = ok(s, { type: 'pitPick', kind: 'fighter', index: 0 });
    let d = pit(s).state.draft!;
    // The pit answered at once with its two, and your two are next.
    expect(d.them.fighters.length + d.them.items.length).toBe(2);
    expect(d.turn).toBe('you');
    expect(err(s, { type: 'pitPick', kind: 'fighter', index: 0 })).toMatch(/taken/);
    const one = setup.fighters.findIndex(
      (_, k) => !d.you.fighters.includes(k) && !d.them.fighters.includes(k),
    );
    const mid = pit(ok(s, { type: 'pitPick', kind: 'fighter', index: one })).state.draft!;
    expect(mid.turn).toBe('you');
    expect(mid.them).toEqual(d.them);
    // Take fighters until you hold half; the next fighter is refused with the reason.
    for (let i = 1; d.you.fighters.length < half.fighters; i++) {
      const free = setup.fighters.findIndex(
        (_, k) => !d.you.fighters.includes(k) && !d.them.fighters.includes(k),
      );
      s = ok(s, { type: 'pitPick', kind: 'fighter', index: free });
      d = pit(s).state.draft!;
      if (i > 20) throw new Error('loop');
    }
    const free = setup.fighters.findIndex(
      (_, k) => !d.you.fighters.includes(k) && !d.them.fighters.includes(k),
    );
    if (free >= 0) expect(err(s, { type: 'pitPick', kind: 'fighter', index: free })).toMatch(/take an item/);
    s = draftOut(s);
    d = pit(s).state.draft!;
    for (const side of ['you', 'them'] as const) {
      expect(d[side].fighters).toHaveLength(half.fighters);
      expect(d[side].items).toHaveLength(half.items);
    }
    expect(new Set([...d.you.fighters, ...d.them.fighters]).size).toBe(setup.fighters.length);
  });

  it('refuses a fight before the draft ends, and a placement off your half', () => {
    let s = ok(join(6), { type: 'pitBet', bet: 3 });
    expect(err(s, { type: 'pitFight', cells: [], items: [] })).toMatch(/draft/);
    s = draftOut(s);
    const ph = pit(s);
    const auto = autoPitPlacement(ctx, ph.setup, ph.state.draft!);
    const enemyHalf = auto.cells.map((c) => ({ x: c.x, y: 7 - c.y }));
    expect(err(s, { type: 'pitFight', cells: enemyHalf, items: auto.items })).toMatch(/your half/);
    const twice = auto.cells.map(() => auto.cells[0]!);
    expect(err(s, { type: 'pitFight', cells: twice, items: auto.items })).toMatch(/one cell/);
    const four = [[0, 1, 2, 3]];
    if (ph.state.draft!.you.items.length >= 4)
      expect(err(s, { type: 'pitFight', cells: auto.cells, items: four })).toMatch(/At most/);
  });
});

describe('items in the pit', () => {
  it('never combine: two parts of a recipe on one fighter fight as two items', () => {
    const recipe = ctx.content.db.recipes.find((r) => r.inputs.length === 2)!;
    const [a, b] = recipe.inputs;
    let s = draftOut(ok(join(6), { type: 'pitBet', bet: 3 }));
    const ph = pit(s);
    const d = ph.state.draft!;
    expect(d.you.items.length).toBeGreaterThanOrEqual(2);
    const items = [...ph.setup.items];
    items[d.you.items[0]!] = a!;
    items[d.you.items[1]!] = b!;
    s = { ...s, phase: { ...ph, setup: { ...ph.setup, items } } };
    const auto = autoPitPlacement(ctx, ph.setup, d);
    const give = auto.cells.map((_, i) => (i === 0 ? [0, 1] : []));
    s = ok(s, { type: 'pitFight', cells: auto.cells, items: give });
    if (s.phase.kind !== 'battle') throw new Error('expected battle');
    expect(s.phase.input.player[0]!.items).toEqual([a, b]);
  });
});

describe('the payout (AC-10)', () => {
  it('a win pays double the bet, a loss keeps it, a draw hands it back, the fight pays its purse; the run is untouched', () => {
    const { purse } = ctx.config.places.pit;
    const seen = new Set<string>();
    // A draw may turn up on the way (its payout is checked too): go on until a win and a loss were seen.
    for (let seed = 1; seed <= 40 && !(seen.has('won') && seen.has('lost')); seed++) {
      const start = ok(join(seed), { type: 'pitBet', bet: 6 });
      const before = { health: start.health, units: start.units, inventory: start.inventory };
      const s = fightOut(start);
      const ph = pit(s);
      expect(ph.state.stage).toBe('done');
      const out = ph.state.outcome!;
      seen.add(out);
      expect(s.gold).toBe(
        start.gold + (out === 'won' ? 12 + purse.win : out === 'refund' ? 6 + purse.loss : purse.loss),
      );
      expect({ health: s.health, units: s.units, inventory: s.inventory }).toEqual(before);
      expect(ok(s, { type: 'minigameChoose', choice: 'leave' }).phase.kind).toBe('map');
    }
    expect([...seen]).toEqual(expect.arrayContaining(['won', 'lost']));
  });
});

describe('saves (AC-2)', () => {
  it('a draft in progress saves and loads where it was', () => {
    let s = ok(join(9), { type: 'pitBet', bet: 3 });
    const ph = pit(s);
    const p = bestPick(ctx, ph.setup, ph.state.draft!, 'you', { counterWeight: 0, noise: 0 }, createRng(0));
    s = ok(s, { type: 'pitPick', kind: p.kind, index: p.index });
    const loaded = loadSave(ctx, serializeSave(s, 0));
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.run.phase).toEqual(s.phase);
  });

  it('the choice screen saves too', () => {
    const s = atPit(9);
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
  });
});

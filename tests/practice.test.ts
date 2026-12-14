import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { applyAction, choices, type NodeType } from '../src/core';
import { LEGEND_ORDER } from '../src/ui/format';
import {
  atSiegeFight,
  branchIsNext,
  onlyGameLeft,
  placeIsNext,
  practiceCtx,
  runBefore,
  runToFork,
} from '../src/tools/practice';

// Spec 0089: the testing area's places tab can reach every kind of place on the map.
describe('practice runs', () => {
  const ctx = createGameCtx();

  it('reaches a run with each kind of place one step away', { timeout: 60_000 }, () => {
    for (const type of LEGEND_ORDER as NodeType[]) {
      const s = runBefore(ctx, type, 7);
      expect(s, type).not.toBeNull();
      if (!s) continue;
      expect(placeIsNext(s, type)).toBe(true);
      expect(choices(s).some((id) => s.map.nodes[id]?.type === type)).toBe(true);
      expect(s.units.length).toBeGreaterThan(0);
    }
  });

  it('reaches a hoard that still holds its prize (spec 0107)', { timeout: 60_000 }, () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = runBefore(ctx, 'hoard', seed);
      if (!s) continue;
      expect(Object.values(s.map.nodes).some((n) => n.lost)).toBe(false);
    }
  });

  it('opens a legendary chest', { timeout: 60_000 }, () => {
    const s = runBefore(ctx, 'treasure', 1);
    expect(s).not.toBeNull();
    const node = choices(s!).find((id) => s!.map.nodes[id]?.type === 'treasure')!;
    const r = applyAction(practiceCtx(ctx, 'treasure'), s!, { type: 'chooseNode', node });
    expect(r.ok).toBe(true);
    const ph = r.ok ? r.state.phase : null;
    expect(ph?.kind === 'treasure' ? ph.rarity : 0).toBe(4);
    if (ph?.kind === 'treasure') for (const id of ph.items) expect(ctx.content.db.items[id]?.tier).toBe(4);
    // Only the testing area: the game's own chest odds are untouched.
    expect(practiceCtx(ctx, 'hoard')).toBe(ctx);
  });

  it('gives the same run for the same seed', () => {
    const a = runBefore(ctx, 'pit', 11);
    const b = runBefore(ctx, 'pit', 11);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('the game picker walks into the game it names', () => {
    const run = runBefore(ctx, 'minigame', 7);
    if (!run) throw new Error('no game place reached');
    const node = choices(run).find((id) => run.map.nodes[id]?.type === 'minigame')!;
    for (const game of ['catapult', 'bones'] as const) {
      const r = applyAction(ctx, onlyGameLeft(run, game), { type: 'chooseNode', node });
      expect(r.ok && r.state.phase.kind === 'minigame' && r.state.phase.game).toBe(game);
    }
  });

  it('stops at the fork of each kind of side path, with the road on as well', { timeout: 60_000 }, () => {
    for (const flavour of ['risky', 'mystery', 'quest', 'calm'] as const) {
      const s = runToFork(ctx, flavour, 7);
      expect(s, flavour).not.toBeNull();
      if (!s) continue;
      expect(branchIsNext(s, flavour)).toBe(true);
      const picks = choices(s).map((id) => s.map.nodes[id]);
      // A fork: the side path's first place and at least one other road.
      expect(picks.some((n) => n?.branch?.flavour === flavour)).toBe(true);
      expect(picks.length).toBeGreaterThan(1);
    }
  });
});

describe('practice siege picker (spec 0104)', () => {
  const ctx = createGameCtx();
  const intoSiege = () => {
    const run = runBefore(ctx, 'siege', 1);
    expect(run).not.toBeNull();
    const node = choices(run!).find((id) => run!.map.nodes[id]?.type === 'siege')!;
    const r = applyAction(ctx, run!, { type: 'chooseNode', node });
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };

  it('starts the siege at the courtyard or the keep, the dialog before that fight', () => {
    const s = intoSiege();
    expect(atSiegeFight(s, 0)).toBe(s);
    for (const fight of [1, 2] as const) {
      const at = atSiegeFight(s, fight);
      expect(at.phase.kind).toBe('siege');
      if (at.phase.kind !== 'siege') continue;
      expect(at.phase.fight).toBe(fight);
      // Going on from there fights that very fight.
      const r = applyAction(ctx, at, { type: 'siegeNext' });
      if (!r.ok) throw new Error(r.error);
      const ph = r.state.phase;
      expect(ph.kind === 'prepare' || ph.kind === 'battle').toBe(true);
      // The battle carries the siege as it stands after the fight: one on when it was won.
      if (ph.kind === 'battle') expect(ph.siege?.fight).toBe(ph.won ? fight + 1 : fight);
      if (ph.kind === 'prepare') expect(ph.siege?.fight).toBe(fight);
    }
  });
});

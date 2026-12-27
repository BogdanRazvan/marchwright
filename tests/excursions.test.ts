import { describe, expect, it } from 'vitest';
import type { NodeId, UnitId } from '../src/core/ids';
import { actNodes } from '../src/core/map/sites';
import { applyAction, newRun } from '../src/core/run/run';
import { loadSave, serializeSave } from '../src/core/run/save';
import { choices, lordItem, siteFog } from '../src/core/run/sites';
import { draftOf } from '../src/core/run/draft';
import type { PlayerAction, RunState } from '../src/core/run/types';
import { botStep, type BotLog } from '../src/tools/bot';
import { ctx } from './helpers';

// Spec 0071: entering a gate, the fog and scouts, moving inside, turning back, the lord, the save.

function ok(s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
}

/** A fresh run standing on the place a gate hangs off, on the map. */
function atGate(seed: number): { s: RunState; gate: NodeId; from: NodeId } {
  const run = newRun(ctx, seed);
  const gate = Object.keys(run.map.sites ?? {})[0]!;
  const from = actNodes(run.map).find((n) => n.next.includes(gate))!.id;
  return { s: { ...run, path: [...run.path, from], phase: { kind: 'map' } }, gate, from };
}

/** A bot run up to the first state inside a site. */
function botIntoSite(seed: number): { before: RunState; inside: RunState; log: BotLog } | null {
  const log: BotLog = { picks: [] };
  let s = newRun(ctx, seed);
  for (let i = 0; i < 5000 && s.phase.kind !== 'ended'; i++) {
    const next = botStep(ctx, s, log);
    if (next.site && !s.site) return { before: s, inside: next, log };
    s = next;
  }
  return null;
}

describe('entering a gate (spec 0071 AC-6, AC-7)', () => {
  it('opens the site at its way in, without moving the march or running place logic', () => {
    const { s, gate, from } = atGate(3);
    expect(choices(s)).toContain(gate);
    const before = { ...s };
    const r = ok(s, { type: 'chooseNode', node: gate });
    expect(r.site).toEqual({ gate, from, path: [], scouts: 0 });
    expect(r.takenGates).toEqual([gate]);
    expect(r.path).toEqual(before.path);
    expect(r.phase.kind).toBe('map');
    expect(r.gold).toBe(before.gold);
    expect(r.health).toBe(before.health);
    expect(choices(r)).toEqual(r.map.sites![gate]!.first);
  });

  it('moves inside one depth at a time, onto the site path, never onto the act path', () => {
    const { s, gate } = atGate(5);
    const inside = ok(s, { type: 'chooseNode', node: gate });
    const first = choices(inside)[0]!;
    const r = ok(inside, { type: 'chooseNode', node: first });
    expect(r.site!.path).toEqual([first]);
    expect(r.path).toEqual(s.path);
    expect(r.phase.kind).not.toBe('map');
    // An act place is not reachable from inside.
    const actNext = s.map.nodes[s.path[s.path.length - 1]!]!.next.find((id) => id !== gate)!;
    expect(applyAction(ctx, inside, { type: 'chooseNode', node: actNext }).ok).toBe(false);
  });
});

describe('fog and scouts (spec 0071 AC-8)', () => {
  it('shows one depth past where you stand, one more per scout, and refuses a third', () => {
    // A site of depth 4, so two scouts still leave something to show.
    let found: ReturnType<typeof atGate> | null = null;
    for (let seed = 1; seed < 200 && !found; seed++) {
      const g = atGate(seed);
      if (g.s.map.sites![g.gate]!.depth === 4) found = g;
    }
    const { s, gate } = found!;
    let r = ok(s, { type: 'chooseNode', node: gate });
    expect(siteFog(r)).toBe(1);
    r = ok(r, { type: 'scoutSite' });
    expect(siteFog(r)).toBe(2);
    r = ok(r, { type: 'scoutSite' });
    expect(siteFog(r)).toBe(3);
    expect(applyAction(ctx, r, { type: 'scoutSite' })).toEqual({ ok: false, error: 'No scouts left' });
  });

  it('refuses a scout when nothing is fogged, and outside a site', () => {
    let found: ReturnType<typeof atGate> | null = null;
    for (let seed = 1; seed < 200 && !found; seed++) {
      const g = atGate(seed);
      if (g.s.map.sites![g.gate]!.depth === 2) found = g;
    }
    const { s, gate } = found!;
    expect(applyAction(ctx, s, { type: 'scoutSite' }).ok).toBe(false);
    let r = ok(s, { type: 'chooseNode', node: gate });
    r = ok(r, { type: 'scoutSite' });
    expect(siteFog(r)).toBe(2);
    expect(applyAction(ctx, r, { type: 'scoutSite' })).toEqual({ ok: false, error: 'Nothing left to scout' });
  });
});

describe('turning back (spec 0071 AC-9, AC-10)', () => {
  it('puts you back on the place you left, with the gate never offered again', () => {
    const { s, gate, from } = atGate(7);
    const inside = ok(s, { type: 'chooseNode', node: gate });
    const back = ok(inside, { type: 'leaveSite' });
    expect(back.site).toBeNull();
    expect(back.path[back.path.length - 1]).toBe(from);
    expect(choices(back)).not.toContain(gate);
    expect(choices(back).length).toBe(choices(s).length - 1);
    expect(applyAction(ctx, back, { type: 'chooseNode', node: gate }).ok).toBe(false);
    expect(applyAction(ctx, back, { type: 'leaveSite' }).ok).toBe(false);
  });

  it('refuses to turn back in the middle of a place', () => {
    const { s, gate } = atGate(9);
    const inside = ok(s, { type: 'chooseNode', node: gate });
    const busy = ok(inside, { type: 'chooseNode', node: choices(inside)[0]! });
    expect(applyAction(ctx, busy, { type: 'leaveSite' }).ok).toBe(false);
  });
});

/** The last star of a unit's line. */
function grown(def: UnitId): UnitId {
  const next = ctx.content.db.units[def]!.evolvesInto[0];
  return next ? grown(next) : def;
}

describe('a site walked by the bot (spec 0071 AC-4, AC-5, AC-7, AC-13)', () => {
  it('goes to the lord and back, the march unmoved and the lord paying an item a tier up', () => {
    // The bot beats about 1 in 50 site lords, so it meets each one here with its units fully grown.
    let walked = 0;
    let lordsWon = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const got = botIntoSite(seed);
      if (!got) continue;
      walked++;
      const { before, log } = got;
      let s = got.inside;
      const gate = s.site!.gate;
      const site = s.map.sites![gate]!;
      for (let i = 0; i < 400 && s.site; i++) {
        const ph = s.phase;
        if (ph.kind === 'battle' && ph.node === site.last && ph.won) {
          lordsWon++;
          expect(ctx.content.db.items[ph.reward.item!]!.tier).toBe(2);
          // An item an event promised for this elite comes on top of his own (spec 0161).
          expect(ctx.content.db.items[ph.reward.promised!]!.tier).toBe(3);
        }
        // The march's clocks don't move inside, nor does the act path.
        expect(s.path).toEqual(before.path);
        const lordNext = ph.kind === 'prepare' && ph.node === site.last;
        if (lordNext && !s.omens?.some((o) => o.kind === 'harder' && o.at === site.last))
          s = {
            ...s,
            units: s.units.map((u) => ({ ...u, def: grown(u.def) })),
            omens: [{ kind: 'harder', on: 'elite', budgetMult: 1, gold: 0, itemTier: 3, at: site.last }],
          };
        s = botStep(ctx, s, log);
      }
      if (s.phase.kind === 'ended') continue;
      expect(s.site).toBeNull();
      expect(s.takenGates).toContain(gate);
      expect(choices(s)).not.toContain(gate);
    }
    expect(walked).toBeGreaterThan(5);
    expect(lordsWon).toBeGreaterThan(0);
  }, 60_000);

  it('caps the lord’s item at the top tier', () => {
    const s = draftOf(newRun(ctx, 1));
    expect(ctx.content.db.items[lordItem(ctx, s, 9)!]!.tier).toBe(4);
  });
});

describe('saves inside a site (spec 0071 AC-14)', () => {
  it('restores inside the site, and rejects a broken site record', () => {
    const { s, gate } = atGate(11);
    const inside = ok(ok(s, { type: 'chooseNode', node: gate }), { type: 'scoutSite' });
    const loaded = loadSave(ctx, serializeSave(inside, 1));
    expect(loaded.ok && loaded.run.site).toEqual(inside.site);
    const broken = JSON.parse(serializeSave(inside, 1)) as { run: RunState };
    const bad = { ...broken, run: { ...broken.run, site: { ...inside.site, gate: '1:1' } } };
    expect(loadSave(ctx, JSON.stringify(bad)).ok).toBe(false);
    const noTaken = { ...broken, run: { ...broken.run, takenGates: [] } };
    expect(loadSave(ctx, JSON.stringify(noTaken)).ok).toBe(false);
  });
});

describe('the march clocks inside a site (spec 0071 AC-5, review fixes)', () => {
  it('keeps what was scouted on the act map when you enter a site place', () => {
    const { s, gate } = atGate(5);
    const inside = ok(s, { type: 'chooseNode', node: gate });
    const site = inside.map.sites![gate]!;
    const gateFloor = inside.map.nodes[gate]!.floor;
    // An act place on the floor of the first site place, scouted.
    const ahead = actNodes(inside.map).find((n) => n.floor === gateFloor + 1)!;
    const seen = { ...inside, scouted: { [ahead.id]: { kind: 'enemy' as const, team: [] } } };
    const r = ok(seen, { type: 'chooseNode', node: site.first[0]! });
    expect(r.scouted[ahead.id]).toBeDefined();
  });

  it('books health lost inside a site on the gate floor', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const log: BotLog = { picks: [] };
      let s = newRun(ctx, seed);
      for (let i = 0; i < 5000 && s.phase.kind !== 'ended'; i++) {
        const next = botStep(ctx, s, log);
        const ph = s.phase;
        if (s.site && ph.kind === 'battle' && !ph.won && next.health < s.health) {
          const gateFloor = s.map.nodes[s.site.gate]!.floor;
          const placeFloor = s.map.nodes[ph.node]!.floor;
          const lost = s.health - next.health;
          expect(next.stats.healthLostByFloor[gateFloor]! - s.stats.healthLostByFloor[gateFloor]!).toBe(lost);
          expect(next.stats.healthLostByFloor[placeFloor]).toBe(s.stats.healthLostByFloor[placeFloor]);
          return;
        }
        s = next;
      }
    }
    throw new Error('no lost fight inside a site in 30 seeds');
  }, 60_000);
});

describe('save checks on a site (spec 0071 AC-14, review fixes)', () => {
  const inside = (): RunState => {
    const { s, gate } = atGate(11);
    return ok(s, { type: 'chooseNode', node: gate });
  };
  const load = (run: RunState): boolean => loadSave(ctx, serializeSave(run, 1)).ok;

  it('rejects scouts that are not a whole number within the act’s count', () => {
    const s = inside();
    expect(load({ ...s, site: { ...s.site!, scouts: 1.5 } })).toBe(false);
    expect(load({ ...s, site: { ...s.site!, scouts: 3 } })).toBe(false);
    expect(load({ ...s, site: { ...s.site!, scouts: 2 } })).toBe(true);
  });

  it('rejects a site path that is not a walk from depth 1', () => {
    const s = inside();
    const site = s.map.sites![s.site!.gate]!;
    expect(load({ ...s, site: { ...s.site!, path: [site.last] } })).toBe(false);
    expect(load({ ...s, site: { ...s.site!, path: [site.first[0]!] } })).toBe(true);
  });

  it('rejects a site place open while not in a site', () => {
    const s = inside();
    const r = ok(s, { type: 'chooseNode', node: choices(s)[0]! });
    expect(load(r)).toBe(true);
    expect(load({ ...r, site: null })).toBe(false);
  });
});

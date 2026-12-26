import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The reworked templars (spec 0004) do what their descriptions say. */
const units = ctx.content.db.units;
const spawned = (r: ReturnType<typeof battle>, team: 'player' | 'enemy', x: number, y: number): number =>
  eventsOf(r, 'unitSpawned').find((s) => s.team === team && s.cell.x === x && s.cell.y === y)!.uid;

describe('templars', () => {
  it('form four lines of three, common and rare, one upgrade each', () => {
    const line = (id: string): string[] => {
      const out = [id];
      for (let u = units[id]; u && u.evolvesInto.length; u = units[u.evolvesInto[0]!])
        out.push(u.evolvesInto[0]!);
      return out;
    };
    expect(line('squire')).toEqual(['squire', 'marshal', 'crusader']);
    expect(line('foot_archer')).toEqual(['foot_archer', 'longbowmen', 'crossbowmen']);
    expect(line('scout')).toEqual(['scout', 'knight', 'knight_brother']);
    expect(line('monk')).toEqual(['monk', 'priest', 'cardinal']);
    expect([
      units.squire?.rarity,
      units.foot_archer?.rarity,
      units.scout?.rarity,
      units.monk?.rarity,
    ]).toEqual([1, 1, 2, 2]);
    expect([
      units.foot_archer?.stats.range,
      units.longbowmen?.stats.range,
      units.crossbowmen?.stats.range,
    ]).toEqual([4, 6, 6]);
    expect([units.monk?.stats.range, units.priest?.stats.range, units.cardinal?.stats.range]).toEqual([
      4, 5, 6,
    ]);
  });

  it('Squire shields the allies beside him (orthogonally) with armor', () => {
    const r = battle(
      [setup('squire', 3, 5), setup('t_dummy', 3, 6), setup('t_dummy', 4, 6)],
      [setup('t_dummy', 3, 0)],
    );
    const side = spawned(r, 'player', 3, 6);
    const warded = eventsOf(r, 'statusApplied').filter((s) => s.status === 'squire_ward' && s.tick === 0);
    expect(warded.map((s) => s.uid)).toContain(side);
    expect(warded.map((s) => s.uid)).not.toContain(spawned(r, 'player', 4, 6));
  });

  it('a Squire and a Marshal beside one ally both shield it', () => {
    const r = battle(
      [setup('squire', 2, 5), setup('t_dummy', 3, 5), setup('marshal', 4, 5)],
      [setup('t_dummy', 3, 0)],
    );
    const ally = spawned(r, 'player', 3, 5);
    const at0 = eventsOf(r, 'statusApplied')
      .filter((s) => s.uid === ally && s.tick === 0)
      .map((s) => s.status);
    expect(at0).toContain('squire_ward');
    expect(at0).toContain('marshal_ward');
  });

  it('Crusader blocks the first three attacks of a fight', () => {
    const r = battle(
      [setup('crusader', 3, 5)],
      [setup('t_striker', 3, 4, { bonus: { flat: { maxHp: 5000 } } })],
    );
    const hits = eventsOf(r, 'damage').filter(
      (d) => d.target === uidOf(r, 'crusader') && d.cause === 'attack',
    );
    expect(hits.slice(0, 3).every((d) => d.amount === 0)).toBe(true);
    expect(hits.slice(3).some((d) => d.amount > 0)).toBe(true);
  });

  it('Longbowmen shoot the farthest enemy they can reach', () => {
    // Range 6: the far dummy stands 6 cells off, at the edge of his reach.
    const r = battle([setup('longbowmen', 3, 7)], [setup('t_dummy', 3, 5), setup('t_dummy', 3, 1)]);
    expect(eventsOf(r, 'attack').find((a) => a.uid === uidOf(r, 'longbowmen'))?.target).toBe(
      spawned(r, 'enemy', 3, 1),
    );
  });

  it('Scout rides for the nearest ranged enemy and forces its target to attack him', () => {
    const r = battle([setup('scout', 3, 5)], [setup('t_dummy', 3, 4), setup('t_archer', 6, 1)]);
    const me = uidOf(r, 'scout');
    const archer = uidOf(r, 't_archer', 'enemy');
    expect(eventsOf(r, 'attack').find((a) => a.uid === me)?.target).toBe(archer);
    expect(eventsOf(r, 'statusApplied').some((s) => s.uid === archer && s.status === 'taunt')).toBe(true);
    expect(eventsOf(r, 'statusApplied').some((s) => s.uid === archer && s.status === 'frost')).toBe(true);
  });

  it('Foot Archer stuns and shoves back the first melee attacker', () => {
    const r = battle([setup('foot_archer', 3, 5)], [setup('t_striker', 3, 4)]);
    const striker = uidOf(r, 't_striker', 'enemy');
    expect(eventsOf(r, 'statusApplied').filter((s) => s.uid === striker && s.status === 'stun')).toHaveLength(
      1,
    );
    expect(eventsOf(r, 'unitMoved').some((m) => m.uid === striker && m.forced)).toBe(true);
  });

  it('Monk gives medicine to the most hurt ally: a heal, then healing over time', () => {
    const r = battle([setup('monk', 3, 7), setup('t_dummy', 3, 5)], [setup('t_striker', 3, 4)]);
    expect(eventsOf(r, 'statusApplied').some((s) => s.status === 'remedy')).toBe(true);
    expect(eventsOf(r, 'heal').filter((h) => h.source === uidOf(r, 'monk')).length).toBeGreaterThan(1);
  });

  it('Cardinal never strikes an enemy: his attacks heal his allies', () => {
    const r = battle([setup('cardinal', 3, 7), setup('t_dummy', 3, 5)], [setup('t_striker', 3, 4)]);
    const me = uidOf(r, 'cardinal');
    expect(eventsOf(r, 'damage').some((d) => d.source === me)).toBe(false);
    expect(eventsOf(r, 'heal').some((h) => h.source === me)).toBe(true);
  });

  it('Knight Brother takes far less damage from anyone but his own target', () => {
    const r = battle([setup('knight_brother', 3, 5)], [setup('t_striker', 3, 4), setup('t_striker', 2, 4)]);
    const me = uidOf(r, 'knight_brother');
    // While his first target lives, he fights only it.
    const target = eventsOf(r, 'attack').find((a) => a.uid === me)!.target;
    const fell = eventsOf(r, 'unitDied').find((d) => d.uid === target)?.tick ?? Infinity;
    const hits = eventsOf(r, 'damage').filter(
      (d) => d.target === me && d.cause === 'attack' && d.amount > 0 && d.tick < fell,
    );
    const mine = hits.filter((d) => d.source === target).map((d) => d.amount);
    const others = hits.filter((d) => d.source !== target).map((d) => d.amount);
    expect(mine.length && others.length).toBeTruthy();
    expect(Math.max(...others)).toBeLessThan(Math.min(...mine));
  });
});

describe('Laying of Hands', () => {
  it("the Monk's attacks heal the most hurt ally within 2 cells for 30% of the damage dealt", () => {
    // He never casts, so every heal of his comes from the passive; a hurt dummy stands beside him.
    const r = battle(
      [
        setup('monk', 3, 7, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }),
        setup('t_dummy', 3, 6, { bonus: { flat: { moveSpeed: -100 } } }),
      ],
      [setup('t_striker', 3, 4, { bonus: { flat: { moveSpeed: -100 }, pct: { maxHp: 2000 } } })],
    );
    const monk = uidOf(r, 'monk');
    const hits = eventsOf(r, 'damage').filter((d) => d.source === monk && d.cause === 'attack');
    const heals = eventsOf(r, 'heal').filter((h) => h.source === monk);
    expect(hits.length).toBeGreaterThan(0);
    expect(heals.length).toBeGreaterThan(0);
    for (const h of heals) {
      const hit = hits.find((d) => d.tick === h.tick);
      expect(hit).toBeDefined();
      expect(h.amount).toBeLessThanOrEqual(Math.round(hit!.amount * 0.3) + 1);
    }
  });
});

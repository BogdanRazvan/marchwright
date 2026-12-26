import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { battle, ctx, eventsOf, setup, testDb, uidOf } from './helpers';

/** The Eastern Dynasty (spec 0013): roster shape and the mechanics its abilities brought in. */
const units = ctx.content.db.units;
const tempo = ctx.config.battle.attackTempo;
const mana = { bonus: { flat: { startingMana: 1000 } } };
const tough = { bonus: { pct: { maxHp: 2000 } } };
/** A target that stands still, so distances hold. */
const still = { bonus: { flat: { moveSpeed: -10 } } };

describe('Eastern Dynasty roster', () => {
  it('forms three lines of three, one upgrade each, ending at 3 stars', () => {
    const line = (id: string): string[] => {
      const out = [id];
      for (let u = units[id]; u && u.evolvesInto.length; u = units[u.evolvesInto[0]!])
        out.push(u.evolvesInto[0]!);
      return out;
    };
    expect(line('genin')).toEqual(['genin', 'chunin', 'jonin']);
    expect(line('samanera_monk')).toEqual(['samanera_monk', 'bhikkhu_monk', 'thera_monk']);
    expect(line('ashigaru')).toEqual(['ashigaru', 'gokenin', 'daimyo']);
    expect(['genin', 'samanera_monk', 'ashigaru'].map((id) => units[id]?.rarity)).toEqual([1, 2, 2]);
    expect(Object.values(units).some((u) => u.faction === 'ninjas')).toBe(false);
  });

  it('turns very fast (768), fast (624) or slow (336) as described', () => {
    for (const id of ['genin', 'chunin', 'jonin', 'samanera_monk', 'bhikkhu_monk'])
      expect(units[id]?.stats.turnSpeed, id).toBe(768);
    for (const id of ['ashigaru', 'gokenin', 'daimyo']) expect(units[id]?.stats.turnSpeed, id).toBe(624);
    expect(units.thera_monk?.stats.turnSpeed).toBe(336);
  });
});

describe('Eastern Dynasty mechanics', () => {
  it('First Strike: the bonus lands once per enemy', () => {
    // Two strikers in turn: the bonus opens on each of them, and never twice on one.
    const r = battle([setup('genin', 3, 5, tough)], [setup('t_striker', 3, 4), setup('t_striker', 2, 4)]);
    const me = uidOf(r, 'genin');
    const bonus = eventsOf(r, 'damage').filter((d) => d.source === me && d.cause === 'trait');
    expect(bonus).toHaveLength(2);
    expect(new Set(bonus.map((b) => b.target)).size).toBe(2);
  });

  it('sameTarget: the every-Nth count starts again on a new target', () => {
    // A test unit that stuns on every 2nd hit in a row on one target. Its first hit kills the frail unit,
    // so the count restarts on the dummy, and the stun lands on the dummy's 2nd hit, not its 1st.
    const cx = createGameCtx({
      ...testDb,
      units: {
        ...testDb.units,
        t_pair: {
          ...testDb.units.t_striker!,
          id: 't_pair',
          passive: {
            id: 't_pair',
            name: 'Pair',
            role: 'Test unit.',
            description: 'Stuns on every 2nd hit in a row on one target.',
            triggers: [
              {
                trigger: 'onAttackHit',
                everyN: 2,
                sameTarget: true,
                steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'stun', durationSec: 1 }] }],
              },
            ],
          },
        },
      },
    });
    const r = battle([setup('t_pair', 3, 5, tough)], [setup('t_frail', 3, 4), setup('t_dummy', 2, 4)], 1, cx);
    const me = uidOf(r, 't_pair');
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const onDummy = eventsOf(r, 'damage').filter(
      (d) => d.source === me && d.target === dummy && d.cause === 'attack',
    );
    const stun = eventsOf(r, 'statusApplied').find((s) => s.uid === dummy && s.status === 'stun');
    expect(stun?.tick).toBe(onDummy[1]?.tick);
  });

  it("Vanish: invisible, then a dash to the nearest enemy that isn't melee", () => {
    const r = battle([setup('genin', 3, 7, mana)], [setup('t_dummy', 3, 5), setup('t_archer', 6, 0)]);
    const me = uidOf(r, 'genin');
    expect(eventsOf(r, 'statusApplied').some((s) => s.uid === me && s.status === 'stealth')).toBe(true);
    const first = eventsOf(r, 'attack').find((a) => a.uid === me);
    expect(first?.target).toBe(uidOf(r, 't_archer', 'enemy'));
  });

  it('Substitution: under half health he leaves a decoy, leaps to the farthest enemy and hides, once', () => {
    const hurt = { bonus: { flat: { moveSpeed: -100 } } };
    const post = { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } };
    const r = battle(
      [setup('chunin', 3, 5, hurt)],
      [setup('t_striker', 3, 4, post), setup('t_dummy', 0, 0, post)],
    );
    const mine = eventsOf(r, 'unitSpawned').filter((e) => e.def === 'chunin');
    expect(mine).toHaveLength(2);
    const [me, decoy] = mine.map((e) => e.uid);
    const taunt = eventsOf(r, 'statusApplied').find((s) => s.status === 'taunt' && s.source === decoy);
    expect(taunt?.uid).toBe(uidOf(r, 't_striker', 'enemy'));
    expect(eventsOf(r, 'statusApplied').some((s) => s.uid === me && s.status === 'stealth')).toBe(true);
    const leap = eventsOf(r, 'unitMoved').find((e) => e.uid === me)!;
    expect(Math.max(leap.to.x, leap.to.y)).toBeLessThanOrEqual(1);
  });

  it('Shuriken: every 5th attack, without changing target', () => {
    const r = battle([setup('chunin', 3, 5, tough)], [setup('t_dummy', 3, 4), setup('t_dummy', 6, 0)]);
    const me = uidOf(r, 'chunin');
    const attacks = eventsOf(r, 'attack').filter((a) => a.uid === me);
    const casts = eventsOf(r, 'abilityCast').filter((c) => c.uid === me);
    expect(casts).toHaveLength(Math.floor(attacks.length / 5));
    expect(new Set(attacks.map((a) => a.target)).size).toBe(1);
  });

  it('Shadow Ward: two other allies survive one killing blow at 1 health', () => {
    const r = battle(
      [setup('jonin', 0, 7), setup('t_frail', 3, 5), setup('t_frail', 5, 5)],
      [setup('t_striker', 3, 4)],
    );
    const jonin = uidOf(r, 'jonin');
    const warded = eventsOf(r, 'statusApplied').filter((s) => s.status === 'ward');
    expect(warded).toHaveLength(2);
    expect(warded.some((s) => s.uid === jonin)).toBe(false);
    const firstHit = eventsOf(r, 'damage').find((d) => warded.some((w) => w.uid === d.target));
    expect(firstHit?.hp).toBe(1);
  });

  it('Call the Genin: two summons a cast, at most twice a battle', () => {
    const r = battle(
      [
        setup('jonin', 3, 7, {
          bonus: { flat: { startingMana: 1000, manaRegen: 100 }, pct: { maxHp: 2000 } },
        }),
      ],
      [setup('t_dummy', 3, 2)],
    );
    const casts = eventsOf(r, 'abilityCast').filter((c) => c.uid === uidOf(r, 'jonin'));
    expect(casts).toHaveLength(2);
    expect(eventsOf(r, 'unitSpawned').filter((s) => s.def === 'jonin_genin')).toHaveLength(4);
  });

  it('Still Mind: dodges more while only one enemy attacks him', () => {
    const rate = (enemies: number): number => {
      let dodged = 0;
      let swings = 0;
      for (let seed = 1; seed <= 16; seed++) {
        const foes = [setup('t_striker', 3, 4), setup('t_striker', 2, 4), setup('t_striker', 4, 4)];
        const r = battle([setup('samanera_monk', 3, 5, tough)], foes.slice(0, enemies), seed);
        const me = uidOf(r, 'samanera_monk');
        dodged += eventsOf(r, 'dodge').filter((d) => d.uid === me).length;
        swings += eventsOf(r, 'attack').filter((a) => a.target === me).length;
      }
      return dodged / swings;
    };
    // 25% against one attacker, 10% against three.
    expect(rate(1)).toBeGreaterThan(0.2);
    expect(rate(3)).toBeLessThan(0.15);
  });

  it('Flurry: three fast attacks on one enemy stun it', () => {
    const r = battle([setup('samanera_monk', 3, 5, mana)], [setup('t_dummy', 3, 4)]);
    const dummy = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'statusApplied').some((s) => s.uid === dummy && s.status === 'stun')).toBe(true);
    const me = uidOf(r, 'samanera_monk');
    // Exactly three attacks spend the three charges (every hit counts, not only the one that stuns).
    const on = eventsOf(r, 'statusApplied').find((s) => s.uid === me && s.status === 'flurry');
    const off = eventsOf(r, 'statusEnded').find((s) => s.uid === me && s.status === 'flurry');
    expect(off).toBeDefined();
    const hits = eventsOf(r, 'damage').filter(
      (d) =>
        d.source === me && d.cause === 'attack' && d.tick > (on?.tick ?? 0) && d.tick <= (off?.tick ?? 0),
    );
    expect(hits).toHaveLength(3);
  });

  it('a statue takes no spell damage and breaks after exactly 6 attacks, whatever its health', () => {
    const big = { bonus: { pct: { maxHp: 500 } } };
    const r = battle(
      [setup('thera_statue', 3, 5, big), setup('t_dummy', 0, 7)],
      [setup('t_zapper', 3, 3, { bonus: { flat: { startingMana: 1000 } } }), setup('t_striker', 3, 4)],
    );
    const statue = uidOf(r, 'thera_statue');
    const hits = eventsOf(r, 'damage').filter((d) => d.target === statue && d.amount > 0);
    expect(hits.every((d) => d.cause === 'attack')).toBe(true);
    expect(hits).toHaveLength(6);
  });

  it('Iron Palms: the first two attacks from each enemy are blocked', () => {
    const r = battle(
      [setup('bhikkhu_monk', 3, 5, tough)],
      [setup('t_striker', 3, 4), setup('t_striker', 2, 4)],
    );
    const me = uidOf(r, 'bhikkhu_monk');
    const hits = eventsOf(r, 'damage').filter((d) => d.target === me && d.cause === 'attack');
    for (const src of new Set(hits.map((h) => h.source))) {
      const mine = hits.filter((h) => h.source === src);
      expect(mine.slice(0, 2).every((h) => h.blocked)).toBe(true);
      expect(mine[2]?.blocked).toBeUndefined();
    }
  });

  it('Unbroken: blocks and sends back the first attack, hits harder when hurt, leaves a statue', () => {
    // A tough ally keeps the side in the fight once he falls (a summon alone never does).
    const r = battle(
      [setup('thera_monk', 3, 5), setup('t_dummy', 0, 7)],
      [setup('t_striker', 3, 4, { bonus: { pct: { attackDamage: 600, maxHp: 2000 } } })],
    );
    const me = uidOf(r, 'thera_monk');
    const striker = uidOf(r, 't_striker', 'enemy');
    expect(
      eventsOf(r, 'damage').some((d) => d.source === me && d.target === striker && d.cause === 'reflect'),
    ).toBe(true);
    const mine = eventsOf(r, 'damage').filter((d) => d.source === me && d.cause === 'attack');
    expect(Math.max(...mine.map((d) => d.amount))).toBeGreaterThan(mine[0]?.amount ?? Infinity);
    // He falls, and a statue stands in his place that breaks after exactly 6 attacks.
    const statue = eventsOf(r, 'unitSpawned').find((s) => s.def === 'thera_statue');
    expect(statue).toBeDefined();
    const chips = eventsOf(r, 'damage').filter((d) => d.target === statue?.uid && d.amount > 0);
    expect(chips.every((d) => d.amount === 1)).toBe(true);
    expect(chips).toHaveLength(6);
    expect(eventsOf(r, 'statusApplied').some((s) => s.uid === striker && s.status === 'taunt')).toBe(true);
  });

  it('Yari Reach: more damage on a target 2 cells away', () => {
    const hit = (y: number): number => {
      const r = battle([setup('ashigaru', 3, 5, tough)], [setup('t_dummy', 3, y, still)]);
      const me = uidOf(r, 'ashigaru');
      return eventsOf(r, 'damage').find((d) => d.source === me && d.cause === 'attack')?.amount ?? 0;
    };
    const ad = units.ashigaru?.stats.attackDamage ?? 0;
    expect(hit(4)).toBe(Math.round(ad / tempo));
    const reach = units.ashigaru?.passive?.stats?.flat?.reachBonus ?? 0;
    expect(reach).toBe(60);
    expect(hit(3)).toBe(Math.round((ad / tempo) * (1 + reach / 100)));
  });

  it('Shove: jabs an adjacent target and steps back to 2 cells, the target stays put', () => {
    const r = battle([setup('ashigaru', 3, 6, mana)], [setup('t_dummy', 3, 5, still)]);
    const me = uidOf(r, 'ashigaru');
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const cast = eventsOf(r, 'abilityCast').find((c) => c.uid === me);
    expect(cast).toBeDefined();
    expect(eventsOf(r, 'damage').some((d) => d.source === me && d.cause === 'ability' && d.amount > 0)).toBe(
      true,
    );
    const step = eventsOf(r, 'unitMoved').find((m) => m.uid === me && m.tick === cast?.tick);
    expect(step?.forced).toBe(false);
    expect(step?.to).toEqual({ x: 3, y: 7 });
    expect(eventsOf(r, 'unitMoved').some((m) => m.uid === dummy)).toBe(false);
  });

  it('Shove: no step back when the target is already 2 cells away', () => {
    const r = battle([setup('ashigaru', 3, 6, mana)], [setup('t_dummy', 3, 4, still)]);
    const me = uidOf(r, 'ashigaru');
    const cast = eventsOf(r, 'abilityCast').find((c) => c.uid === me);
    expect(cast).toBeDefined();
    expect(eventsOf(r, 'unitMoved').some((m) => m.uid === me && m.tick === cast?.tick)).toBe(false);
  });

  it('Spear Wall: an enemy that walks up beside the Gokenin is hurled back and rooted, once every 4s', () => {
    const r = battle(
      [
        setup('gokenin', 3, 6, {
          bonus: { flat: { maxMana: 100000, moveSpeed: -100 }, pct: { maxHp: 2000 } },
        }),
      ],
      [setup('t_striker', 3, 2, tough)],
    );
    const me = uidOf(r, 'gokenin');
    const striker = uidOf(r, 't_striker', 'enemy');
    const roots = eventsOf(r, 'statusApplied').filter(
      (s) => s.uid === striker && s.status === 'root' && s.source === me,
    );
    expect(roots.length).toBeGreaterThan(0);
    // Each root comes with a shove away: the striker ends that tick two cells off.
    const shove = eventsOf(r, 'unitMoved').findLast((m) => m.uid === striker && m.tick === roots[0]!.tick);
    expect(shove).toBeDefined();
    expect(Math.max(Math.abs(shove!.to.x - 3), Math.abs(shove!.to.y - 6))).toBe(2);
    const gaps = roots.slice(1).map((t, i) => t.tick - (roots[i]?.tick ?? 0));
    for (const g of gaps) expect(g).toBeGreaterThanOrEqual(4 * ctx.config.battle.ticksPerSecond);
  });

  it('Piercing Yari: each thrust bleeds and runs through to the enemy just behind the target', () => {
    const r = battle(
      [setup('daimyo', 3, 6, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } })],
      [setup('t_dummy', 3, 4, still), setup('t_dummy', 3, 3, still), setup('t_dummy', 5, 3, still)],
    );
    const me = uidOf(r, 'daimyo');
    const at = (x: number, y: number): number | undefined =>
      eventsOf(r, 'unitSpawned').find((e) => e.team === 'enemy' && e.cell.x === x && e.cell.y === y)?.uid;
    const front = at(3, 4);
    const behind = at(3, 3);
    const thrusts = eventsOf(r, 'damage').filter((d) => d.source === me && d.cause === 'attack');
    expect(thrusts.length).toBeGreaterThan(0);
    expect(thrusts.every((d) => d.target === front)).toBe(true);
    const pierced = eventsOf(r, 'damage').filter((d) => d.source === me && d.cause === 'trait');
    expect(pierced.length).toBe(thrusts.length);
    expect(pierced.every((d) => d.target === behind)).toBe(true);
    for (const u of [front, behind])
      expect(eventsOf(r, 'statusApplied').some((s) => s.uid === u && s.status === 'bleed')).toBe(true);
    // At 2 cells the yari's reach bonus applies.
    const ad = units.daimyo?.stats.attackDamage ?? 0;
    expect(thrusts[0]?.amount).toBe(Math.round((ad / tempo) * 1.8));
  });
});

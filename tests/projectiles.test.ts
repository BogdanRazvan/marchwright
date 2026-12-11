import { describe, expect, it } from 'vitest';
import { look3d } from '../src/art/look3d';
import { contentDb } from '../src/content';

/** What a unit shoots matches the weapon it holds (2026-12-02). */
const units = Object.values(contentDb.units);

describe('projectiles match their weapons', () => {
  it('bows shoot arrows, crossbows quarrels, thrown spears harpoons, machines their own ammo', () => {
    for (const u of units) {
      const l = look3d(u);
      const holds = (re: RegExp): boolean => l.props.some((p) => re.test(p));
      if (l.machine) expect(l.projectile, u.id).toBe('machine');
      // A dwarf's blunderbuss (spec 0112): the crossbow model stands in for it, and it shoots iron.
      else if (u.faction === 'dwarves' && holds(/Crossbow/)) expect(l.projectile, u.id).toBe('ball');
      else if (holds(/Crossbow/)) expect(l.projectile, u.id).toBe('quarrel');
      else if (holds(/^(Bow|Longbow)$/)) expect(l.projectile, u.id).toBe('bolt');
      else if (u.stats.range > 1 && holds(/^Spear$/) && l.projectile)
        expect(l.projectile, u.id).toBe('harpoon');
    }
  });

  it('only machines throw machine ammo, and only talisman casters throw ofuda', () => {
    for (const u of units) {
      const l = look3d(u);
      if (l.projectile === 'machine') expect(l.machine, u.id).not.toBeNull();
      if (l.projectile === 'ofuda')
        expect(['ofuda_scribe', 'onmyoji', 'grand_onmyoji'], u.id).toContain(u.id);
    }
  });
});

describe('Trebuchet splash (2026-12-02)', () => {
  it('enemies on the outer ring take edgePct of the shot', async () => {
    const { battle, eventsOf, setup, uidOf } = await import('./helpers');
    // Two dummies 2 cells apart, held in place: whichever it aims at, the other is on the outer ring.
    const still = { bonus: { flat: { moveSpeed: -100 } } };
    const r = battle(
      [setup('trebuchet', 3, 7)],
      [setup('t_dummy', 1, 1, still), setup('t_dummy', 3, 1, still)],
    );
    const me = uidOf(r, 'trebuchet');
    const edgePct = contentDb.units.trebuchet?.attackShape;
    expect(edgePct?.kind === 'splash' ? edgePct.edgePct : null).toBe(40);
    const first = eventsOf(r, 'damage').find((e) => e.source === me && e.cause === 'attack')!;
    const pair = eventsOf(r, 'damage').filter((e) => e.source === me && e.tick === first.tick);
    expect(pair).toHaveLength(2);
    const [lo, hi] = pair.map((e) => e.amount + e.absorbed).sort((a, b) => a - b);
    expect(lo! / hi!).toBeCloseTo(0.4, 1);
  });
});

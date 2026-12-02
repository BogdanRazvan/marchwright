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

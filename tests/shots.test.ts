import { describe, expect, it } from 'vitest';
import { look3d } from '../src/art/look3d';
import { SHOTS } from '../src/art/shots';
import { SHOT_PALETTE } from '../src/art/shots/brush';
import { orbArt, PROPS } from '../src/art/shots/props';
import { SPRITE_DEFS } from '../src/art/sprites';
import { contentDb } from '../src/content';

/** Each ranged unit shoots a thing of its own (spec 0167). */
const ranged = Object.values(contentDb.units).filter((u) => u.stats.range > 1 && look3d(u).projectile);

describe('shots', () => {
  it('every ranged unit has its own, and nothing else has one', () => {
    expect(Object.keys(SHOTS).sort()).toEqual(ranged.map((u) => u.id).sort());
  });

  it('no two units shoot the same drawing', () => {
    const seen = new Map<string, string>();
    const twins: string[] = [];
    for (const [id, art] of Object.entries(SHOTS)) {
      const look = JSON.stringify(art.frames[0]);
      const other = seen.get(look);
      if (other) twins.push(`${id} = ${other}`);
      seen.set(look, id);
    }
    expect(twins).toEqual([]);
  });

  it('are square drawings in the palette, small enough to fly past a unit', () => {
    for (const [id, art] of [...Object.entries(SHOTS), ...Object.entries(PROPS)]) {
      const [w, h] = [art.frames[0]?.[0]?.length ?? 0, art.frames[0]?.length ?? 0];
      expect(w, id).toBeGreaterThan(3);
      expect(w, id).toBeLessThanOrEqual(36);
      expect(h, id).toBeLessThanOrEqual(20);
      const bad = art.frames.flatMap((f) =>
        f.filter((r) => r.length !== w || [...r].some((c) => c !== '.' && !SHOT_PALETTE[c])),
      );
      expect(bad, id).toEqual([]);
      for (const c of [...art.burst, art.trail ?? 'W', art.motes ?? 'W'])
        expect(SHOT_PALETTE[c], `${id} ${c}`).toBeDefined();
    }
  });

  it("a spell's orb takes the spell's colour, and is drawn once per colour", () => {
    const o = orbArt('#ff0000');
    expect(orbArt('#ff0000')).toBe(o);
    expect(o.palette?.[4]).toBe('#ffffff');
    for (const r of o.frames.flat()) for (const c of r) if (c !== '.') expect(o.palette?.[c]).toBeDefined();
  });

  it('leave from in front of the shooter, at the height of its weapon', () => {
    for (const u of ranged) {
      const def = SPRITE_DEFS[u.id]!;
      const at = def.anims.attack.muzzle;
      if (look3d(u).machine) continue;
      expect(at, u.id).toBeDefined();
      expect(at![0], u.id).toBeGreaterThan(0);
      expect(at![1], u.id).toBeGreaterThan(8);
      expect(at![1], u.id).toBeLessThan(def.anchor.y);
    }
  }, 60_000);
});

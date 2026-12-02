import { describe, expect, it } from 'vitest';
import {
  BEARDS,
  BUILD_RANGES,
  EARS,
  EYES,
  faceSignature,
  figureSignature,
  GARB,
  HAIRS,
  HEAD_SHAPES,
  HEADWEAR,
  JAWS,
  MASKS,
  NOSES,
  type Build,
  type Figure,
} from '../src/art/figure';
import { BODIES, isMachine, look3d } from '../src/art/look3d';
import { contentDb } from '../src/content';

// Machines (spec 0047) have no figure: they are the forge's machines, not people.
const units = Object.values(contentDb.units).filter((u) => !isMachine(look3d(u)));
const figureOf = (id: string): Figure => {
  const def = contentDb.units[id];
  const f = def ? look3d(def).figure : null;
  if (!f) throw new Error(`${id} has no figure`);
  return f;
};
const HEX = /^#[0-9a-f]{6}$/i;
/** KayKit headgear is sized for the chibi head: a built head wears the figure's own. */
const KAYKIT_HEADGEAR = /^(Knight_Helmet|Mage_Hat|Barbarian_Hat|Skeleton_\w+_(Helmet|Hat|Hood))$/;

describe('figures (spec 0016)', () => {
  it('every unit has a figure', () => {
    for (const u of units) expect(look3d(u).figure, u.id).not.toBeNull();
  });

  it('no two units share a silhouette: figure signatures and gear are unique', () => {
    const seen = new Map<string, string>();
    for (const u of units) {
      const l = look3d(u);
      const sig = `${figureSignature(figureOf(u.id), l.body)}|${[...l.props].sort().join('+')}`;
      expect(seen.get(sig), `${u.id} looks like ${seen.get(sig)}`).toBeUndefined();
      seen.set(sig, u.id);
    }
  });

  it('no two units of a faction share a face', () => {
    const seen = new Map<string, string>();
    for (const u of units) {
      const face = faceSignature(figureOf(u.id));
      if (face === 'own') continue;
      const key = `${u.faction}|${face}`;
      expect(seen.get(key), `${u.id} has the face of ${seen.get(key)}`).toBeUndefined();
      seen.set(key, u.id);
    }
  });

  it('builds are adult, not chibi, and within their ranges', () => {
    for (const u of units) {
      const b = figureOf(u.id).build;
      for (const k of Object.keys(BUILD_RANGES) as (keyof Build)[]) {
        const [lo, hi] = BUILD_RANGES[k];
        expect(b[k], `${u.id} ${k}`).toBeGreaterThanOrEqual(lo);
        expect(b[k], `${u.id} ${k}`).toBeLessThanOrEqual(hi);
      }
      expect(b.head, u.id).toBeLessThanOrEqual(0.7);
      expect(b.legs, u.id).toBeGreaterThanOrEqual(1.3);
    }
  });

  it('uses only the known vocabulary and valid colours', () => {
    const one = <T extends string>(list: readonly T[], v: T | undefined, what: string): void => {
      if (v !== undefined) expect(list, what).toContain(v);
    };
    for (const u of units) {
      const f = figureOf(u.id);
      for (const gp of f.garb) {
        expect(GARB, u.id).toContain(gp.piece);
        expect(gp.color, u.id).toMatch(HEX);
      }
      if (f.head === 'own') continue;
      const h = f.head;
      expect(HEAD_SHAPES, u.id).toContain(h.shape);
      expect(h.skin, u.id).toMatch(HEX);
      one(NOSES, h.nose, u.id);
      one(JAWS, h.jaw, u.id);
      one(EYES, h.eyes, u.id);
      one(EARS, h.ears, u.id);
      one(HAIRS, h.hair, u.id);
      one(BEARDS, h.beard, u.id);
      one(MASKS, h.mask, u.id);
      one(HEADWEAR, h.headwear, u.id);
      for (const c of [h.hairColor, h.eyeColor, h.maskColor, h.headwearColor])
        if (c !== undefined) expect(c, u.id).toMatch(HEX);
    }
  });

  it('a built head wears no KayKit headgear', () => {
    for (const u of units) {
      if (figureOf(u.id).head === 'own') continue;
      for (const p of look3d(u).props) expect(KAYKIT_HEADGEAR.test(p), `${u.id} ${p}`).toBe(false);
    }
  });

  it('borrowed parts come from KayKit bodies (one shared rig)', () => {
    for (const u of units)
      for (const b of Object.values(figureOf(u.id).parts ?? {})) expect(BODIES, u.id).toContain(b);
  });
});

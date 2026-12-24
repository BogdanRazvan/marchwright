import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { composeFrame } from '../src/art/sprites/compose';
import { sameBodies } from './spriteBodies';

/** The Elves have a body to each line, and the wild answers with each star (specs 0144 and 0145). */
const LINES = [
  ['archer', 'swiftbow', 'galebow', 'stormbow'],
  ['ranger', 'stalker', 'manhunter', 'pale_hunter'],
  ['dancer', 'bladedancer', 'swordsinger', 'moonblade'],
  ['weaver', 'thornweaver', 'briarmage', 'thornking'],
  ['hunter', 'boarcaller', 'beastcaller', 'lord_of_the_hunt'],
] as const;
const people = LINES.flatMap(([, ...ids]) => ids);
const def = (id: string) => SPRITE_DEFS[id]!;

/** The letters drawn in the first idle frame. */
const letters = (id: string): string[] => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => [...parts.get(p.part)!.rows.join('')]).filter(
    (ch) => ch !== '.',
  );
};

const OAKS = ['oakheart', 'elder_oak', 'world_tree', 'oak_sapling'] as const;

/** Rows from the top of the drawing to its feet. */
const tall = (id: string): number => {
  const f = composeFrame(def(id), 'idle', 0, 'player');
  const top = f.rgba.findIndex((v, i) => i % 4 === 3 && v === 255);
  return def(id).anchor.y - Math.floor(top / 4 / f.w);
};

/** The share of a drawing's pixels that read as green. */
const green = (id: string): number => {
  const { rgba } = composeFrame(def(id), 'idle', 0, 'player');
  let all = 0;
  let n = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (!rgba[i + 3]) continue;
    all++;
    if (rgba[i + 1]! > rgba[i]! + 12 && rgba[i + 1]! > rgba[i + 2]! + 12) n++;
  }
  return n / all;
};

describe('the Elves', () => {
  it('every line has a body of its own, and the stag of the Hunt another', () => {
    for (const [body, ...ids] of LINES) for (const id of ids) expect(def(id).kit?.build, id).toBe(body);
    expect(def('great_stag').kit?.build).toBe('stag');
  });

  it('no two share a body: they differ with their weapons left out', () => {
    expect(sameBodies(people)).toEqual([]);
  });

  it('a third star fills more of the field than the first', () => {
    for (const [, first, , third] of LINES)
      expect(letters(third).length, third).toBeGreaterThan(letters(first).length);
  });

  it('every oak is a tree of its own, taller with each star, the sapling half as tall', () => {
    for (const id of OAKS) expect(def(id).kit?.build, id).toBe('tree');
    const [young, elder, world, sapling] = OAKS.map(tall) as [number, number, number, number];
    expect(elder).toBeGreaterThan(young);
    expect(world).toBeGreaterThan(elder);
    expect(sapling).toBeLessThan(young * 0.6);
  });

  it('wears no green: that is the Bramble Pact (spec 0145)', () => {
    for (const id of [...people, ...OAKS, 'great_stag']) expect(green(id), id).toBeLessThan(0.02);
    for (const id of ['thornstalker', 'thornwarden', 'briar_crone', 'thicket_that_walks'])
      expect(green(id), id).toBeGreaterThan(0.05);
  });

  it('shows its side in cloth on every unit', () => {
    for (const id of [...people, ...OAKS, 'great_stag']) {
      const team = new Set(
        Object.entries(def(id).keys)
          .filter(([, k]) => k.ramp === 'team')
          .map(([ch]) => ch),
      );
      expect(letters(id).filter((ch) => team.has(ch)).length, id).toBeGreaterThan(20);
    }
  });
});

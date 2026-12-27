import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS, SPRITE_PILOT } from '../src/art/sprites';
import { animLength, composeFrame, rampColor } from '../src/art/sprites/compose';
import { SPRITE_RAMPS, TEAM_RAMPS } from '../src/art/sprites/ramps';
import { FX_KEYS, SPRITE_ROLES, type SpriteDef } from '../src/art/sprites/types';
import { contentDb } from '../src/content';
import { TEAM_COLOR } from '../src/render3d/types';

const defs = Object.values(SPRITE_DEFS);

function hex(rgba: Uint8Array, i: number): string {
  return '#' + [0, 1, 2].map((c) => (rgba[i * 4 + c] as number).toString(16).padStart(2, '0')).join('');
}

describe('sprite ramps (spec 0026)', () => {
  it('hold 3 to 4 tones per material, about 48 colours in all', () => {
    let n = 0;
    for (const [name, tones] of Object.entries(SPRITE_RAMPS)) {
      if (name !== 'outline' && name !== 'white') {
        expect(tones.length, name).toBeGreaterThanOrEqual(3);
        expect(tones.length, name).toBeLessThanOrEqual(4);
      }
      n += tones.length;
    }
    expect(n).toBeGreaterThan(40);
    // the Barrow Host's grave green (spec 0050) made it 121; the Sultanate (spec 0114) 145; the Coven,
    // the Legion and the Orc Warbands (specs 0115 to 0117) 160; the Dragon Cult's ember (spec 0122) 172; the Mirror Order's silver (spec 0123) 176;
    // the Living Library's vellum (spec 0124) 180; the Hourglass Monks' ochre (spec 0125) 184; the Dreamwalkers'
    // mauve and moon (spec 0126) 191; the Chess Court's ivory and ebony (spec 0127) 199;
    // the Bramble Pact's six ramps and The Unlit's six (specs 0128 and 0129) 247;
    // the Barrow Host's ghost light (spec 0131) 251; the Frostborn's snow and blue skin (spec 0139) 258
    expect(n).toBeLessThan(262);
  });

  it('build the team ramps around the team colours', () => {
    expect(TEAM_RAMPS.player[1]).toBe(TEAM_COLOR.player);
    expect(TEAM_RAMPS.enemy[1]).toBe(TEAM_COLOR.enemy);
    expect(TEAM_RAMPS.player.length).toBe(SPRITE_RAMPS.team?.length);
    expect(TEAM_RAMPS.enemy.length).toBe(SPRITE_RAMPS.team?.length);
  });
});

describe.each(defs.map((d) => [d.unit, d] as [string, SpriteDef]))('sprite %s', (_, def) => {
  it('is a real unit', () => {
    expect(contentDb.units[def.unit]).toBeDefined();
  });

  it('keys name existing ramp tones and parts are rectangular', () => {
    for (const [ch, key] of Object.entries(def.keys)) {
      expect(ch.length).toBe(1);
      expect(ch).not.toBe('.');
      expect(() => rampColor(key.ramp, key.tone), ch).not.toThrow();
    }
    const ids = new Set<string>();
    // Collected and asserted once: an expect per pixel took minutes over every unit.
    const unknown = new Set<string>();
    for (const p of def.parts) {
      expect(ids.has(p.id), p.id).toBe(false);
      ids.add(p.id);
      const w = p.rows[0]?.length ?? 0;
      for (const row of p.rows) {
        if (row.length !== w) unknown.add(`${p.id}: a row of ${row.length}, not ${w}`);
        for (const ch of row)
          if (ch !== '.' && !((p.bare && FX_KEYS[ch]) || def.keys[ch])) unknown.add(`${p.id} '${ch}'`);
      }
    }
    expect([...unknown]).toEqual([]);
  });

  it('has every animation at 6 to 10 frames (hit 6), contact inside the range', () => {
    for (const role of SPRITE_ROLES) {
      const a = def.anims[role];
      expect(a.frames.length, role).toBeGreaterThanOrEqual(6);
      expect(a.frames.length, role).toBeLessThanOrEqual(10);
      expect(a.loop, role).toBe(role === 'idle' || role === 'run' || role === 'stunned');
      if (role === 'attack' || role === 'cast') expect(a.contact, role).toBeDefined();
      if (a.contact !== undefined) {
        expect(a.contact).toBeGreaterThanOrEqual(0);
        expect(a.contact).toBeLessThan(a.frames.length);
      }
      for (const f of a.frames) {
        for (const pl of f.parts)
          expect(
            def.parts.some((p) => p.id === pl.part),
            pl.part,
          ).toBe(true);
      }
    }
    expect(def.anims.hit.frames.length).toBe(6);
    expect(def.anims.hit.frames[0]?.flash).toBe(true);
    expect(animLength(def, 'idle')).toBeGreaterThan(def.anims.idle.frames.length);
  });

  it('composes every frame inside a one pixel transparent border, outlined', () => {
    const { w, h } = def.size;
    const outline = rampColor('outline', 0);
    const wrong: string[] = [];
    for (const role of SPRITE_ROLES) {
      def.anims[role].frames.forEach((_, i) => {
        const f = composeFrame(def, role, i);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const k = y * w + x;
            const opaque = f.rgba[k * 4 + 3] === 255;
            if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
              if (opaque) wrong.push(`${role}[${i}] border ${x},${y}`);
            }
            // Every opaque pixel on the silhouette edge is the outline, but for bare light.
            if (opaque && !f.bare[k] && (f.rgba[(k - 1) * 4 + 3] === 0 || f.rgba[(k + 1) * 4 + 3] === 0)) {
              if (hex(f.rgba, k) !== outline) wrong.push(`${role}[${i}] edge ${x},${y}`);
            }
          }
        }
      });
    }
    expect(wrong).toEqual([]);
  });

  it('stands at its size with its feet on the anchor', () => {
    const f = composeFrame(def, 'idle', 0);
    const { w, h } = def.size;
    let top = h;
    let bottom = -1;
    for (let i = 0; i < w * h; i++) {
      if (f.rgba[i * 4 + 3] !== 255) continue;
      const y = Math.floor(i / w);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    expect(bottom + 1).toBe(def.anchor.y);
    // A standing human about 44 tall; riders and big units (spec 0027) their own height.
    // A standing human about 44 tall (a spear or staff may rise above the head); riders and big
    // units (spec 0027) their own height. Canvases include headroom for raised weapons.
    // A four legged beast stands lower than a human.
    // The Carnival's lions (spec 0151) are big cats, boar height (its bear dances upright); so is the Dragon
    // Cult's whelp. The drake and the great dragon (spec 0154) stand as tall as their wings.
    const [lo, hi] =
      def.unit.endsWith('_boar') || ['circus_lion', 'great_lion', 'dragon_whelp'].includes(def.unit)
        ? [26, 42]
        : def.unit.endsWith('_turret') ||
            def.unit === 'oak_sapling' ||
            def.unit === 'black_cat' ||
            def.unit === 'dragon_egg'
          ? // The Tinkerer's machines (spec 0112), the Coven's cat (spec 0115) and the Cult's egg (spec 0122)
            // are knee high to waist high.
            [20, 36]
          : def.size.h <= 74
            ? // A dwarf (spec 0112) stands shorter than a human.
              [contentDb.units[def.unit]?.faction === 'dwarves' ? 33 : 36, 58]
            : def.size.h <= 102
              ? [50, 92]
              : // An act boss (spec 0153) wears a crown, a crest, horns or a halo well over its head.
                [70, contentDb.units[def.unit]?.bossSkills ? 122 : 100];
    expect(bottom - top + 1).toBeGreaterThanOrEqual(lo);
    expect(bottom - top + 1).toBeLessThanOrEqual(hi);
  });

  it('draws only ramp colours', () => {
    const allowed = new Set(
      [...Object.values(SPRITE_RAMPS), ...Object.values(TEAM_RAMPS)].flat().map((c) => c.toLowerCase()),
    );
    // Collect off-ramp colours and assert once: an expect per pixel made big sprites time out.
    const off = new Set<string>();
    for (const team of ['player', 'enemy'] as const) {
      for (const role of SPRITE_ROLES) {
        def.anims[role].frames.forEach((_, i) => {
          const f = composeFrame(def, role, i, team);
          for (let k = 0; k < f.w * f.h; k++) {
            if (f.rgba[k * 4 + 3] !== 255) continue;
            const c = hex(f.rgba, k);
            if (!allowed.has(c)) off.add(`${team} ${role} ${i}: ${c}`);
          }
        });
      }
    }
    expect([...off]).toEqual([]);
  });

  it('recolours team cloth per side and nothing else', () => {
    const p = composeFrame(def, 'idle', 0, 'player');
    const e = composeFrame(def, 'idle', 0, 'enemy');
    let teamPixels = 0;
    const wrong: string[] = [];
    for (let k = 0; k < p.w * p.h; k++) {
      const tone = p.team[k] as number;
      if (e.team[k] !== tone) wrong.push(`${k}: team tone`);
      if (tone >= 0) {
        teamPixels++;
        if (hex(p.rgba, k) !== TEAM_RAMPS.player[tone]) wrong.push(`${k}: player`);
        if (hex(e.rgba, k) !== TEAM_RAMPS.enemy[tone]) wrong.push(`${k}: enemy`);
      } else if (hex(p.rgba, k) !== hex(e.rgba, k)) wrong.push(`${k}: not cloth, yet recoloured`);
    }
    expect(wrong).toEqual([]);
    // A unit dressed without team cloth (the all black Genin) shows its side only in its ring and bar.
    const wearsTeam = Object.values(def.keys).some((k) => k.ramp === 'team');
    if (wearsTeam) expect(teamPixels).toBeGreaterThan(20);
    else expect(teamPixels).toBe(0);
  });
});

describe('composeFrame', () => {
  const def: SpriteDef = {
    unit: 'test',
    keys: { a: { ramp: 'steel', tone: 0 }, t: { ramp: 'team', tone: 1 } },
    parts: [{ id: 'p', rows: ['at', '.a'] }],
    size: { w: 8, h: 6 },
    anchor: { x: 4, y: 5 },
    anims: Object.fromEntries(
      SPRITE_ROLES.map((r) => [
        r,
        {
          loop: false,
          frames: [
            { parts: [{ part: 'p', x: 2, y: 2 }] },
            { parts: [{ part: 'p', x: 2, y: 2, flip: true }] },
          ],
        },
      ]),
    ) as unknown as SpriteDef['anims'],
  };

  it('puts a part pixel at its place and flip mirrors it', () => {
    const f = composeFrame(def, 'idle', 0);
    expect(hex(f.rgba, 2 * 8 + 2)).toBe(SPRITE_RAMPS.steel?.[0]);
    expect(f.team[2 * 8 + 3]).toBe(1);
    const m = composeFrame(def, 'idle', 1);
    expect(hex(m.rgba, 2 * 8 + 3)).toBe(SPRITE_RAMPS.steel?.[0]);
    expect(m.team[2 * 8 + 2]).toBe(1);
    expect(hex(m.rgba, 3 * 8 + 2)).toBe(SPRITE_RAMPS.steel?.[0]);
  });

  it('traces the outline around the silhouette', () => {
    const f = composeFrame(def, 'idle', 0);
    expect(hex(f.rgba, 2 * 8 + 1)).toBe(SPRITE_RAMPS.outline?.[0]);
    expect(hex(f.rgba, 1 * 8 + 2)).toBe(SPRITE_RAMPS.outline?.[0]);
    expect(f.rgba[1 * 8 * 4 + 1 * 4 + 3]).toBe(0); // diagonal stays clear
  });
});

describe('sprite pilot', () => {
  it('shows every drawn unit, each a real unit with its own sprite', () => {
    expect(SPRITE_PILOT.size).toBe(Object.keys(SPRITE_DEFS).length);
    for (const id of SPRITE_PILOT) {
      expect(SPRITE_DEFS[id]?.unit).toBe(id);
      expect(contentDb.units[id], id).toBeDefined();
    }
  });

  it('draws every unit as a pixel sprite: no unit falls back to its 3D model', () => {
    for (const def of Object.values(contentDb.units)) expect(SPRITE_PILOT.has(def.id), def.id).toBe(true);
  });
});

/** Each unit's first idle frame, drawn once: every unit is compared with every other. */
const drawn = new Map<string, ReturnType<typeof composeFrame>>();
const standing = (d: SpriteDef): ReturnType<typeof composeFrame> => {
  let f = drawn.get(d.unit);
  if (!f) drawn.set(d.unit, (f = composeFrame(d, 'idle', 0, 'player')));
  return f;
};

/**
 * Share of two idle figures that differ, stood on the same feet: pixels only one of them draws, or
 * drawn in clearly different colours, over the pixels either draws.
 */
function lookDistance(a: SpriteDef, b: SpriteDef): number {
  const fa = standing(a);
  const fb = standing(b);
  const at = (def: SpriteDef, f: typeof fa, x: number, y: number): number[] | null => {
    const fx = x + def.anchor.x;
    const fy = y + def.anchor.y;
    if (fx < 0 || fy < 0 || fx >= f.w || fy >= f.h) return null;
    const i = (fy * f.w + fx) * 4;
    return f.rgba[i + 3] ? [f.rgba[i] as number, f.rgba[i + 1] as number, f.rgba[i + 2] as number] : null;
  };
  const left = -Math.max(a.anchor.x, b.anchor.x);
  const right = Math.max(a.size.w - a.anchor.x, b.size.w - b.anchor.x);
  const top = -Math.max(a.anchor.y, b.anchor.y);
  const bottom = Math.max(a.size.h - a.anchor.y, b.size.h - b.anchor.y);
  let union = 0;
  let differ = 0;
  for (let y = top; y < bottom; y++)
    for (let x = left; x < right; x++) {
      const p = at(a, fa, x, y);
      const q = at(b, fb, x, y);
      if (!p && !q) continue;
      union++;
      if (!p || !q) differ++;
      else if (Math.abs(p[0]! - q[0]!) + Math.abs(p[1]! - q[1]!) + Math.abs(p[2]! - q[2]!) > 90) differ++;
    }
  return differ / union;
}

describe('sprites tell units apart', () => {
  /** Pairs meant to look alike: the Jonin's summoned genin is a genin, dressed like its master. */
  const ALIKE = new Set(['genin|jonin_genin', 'jonin|jonin_genin']);
  /** The Priest and the Ofuda Scribe stood at 0.235 when they read as one unit. */
  const MIN = 0.25;

  it('no two units read as the same figure', () => {
    const close: string[] = [];
    for (let i = 0; i < defs.length; i++)
      for (let j = i + 1; j < defs.length; j++) {
        const a = defs[i] as SpriteDef;
        const b = defs[j] as SpriteDef;
        const pair = [a.unit, b.unit].sort().join('|');
        if (ALIKE.has(pair)) continue;
        const d = lookDistance(a, b);
        if (d < MIN) close.push(`${pair} ${d.toFixed(3)}`);
      }
    expect(close).toEqual([]);
    // Every pair of units: slow on a busy machine, and slower with each new unit.
  }, 120_000);
});

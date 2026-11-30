import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS, SPRITE_PILOT } from '../src/art/sprites';
import { animLength, composeFrame, rampColor } from '../src/art/sprites/compose';
import { SPRITE_RAMPS, TEAM_RAMPS } from '../src/art/sprites/ramps';
import { SPRITE_ROLES, type SpriteDef } from '../src/art/sprites/types';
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
    expect(n).toBeLessThan(120);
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
    for (const p of def.parts) {
      expect(ids.has(p.id), p.id).toBe(false);
      ids.add(p.id);
      const w = p.rows[0]?.length ?? 0;
      for (const row of p.rows) {
        expect(row.length, p.id).toBe(w);
        for (const ch of row) if (ch !== '.') expect(def.keys[ch], `${p.id} '${ch}'`).toBeDefined();
      }
    }
  });

  it('has every animation at 6 to 10 frames (hit 6), contact inside the range', () => {
    for (const role of SPRITE_ROLES) {
      const a = def.anims[role];
      expect(a.frames.length, role).toBeGreaterThanOrEqual(6);
      expect(a.frames.length, role).toBeLessThanOrEqual(10);
      expect(a.loop, role).toBe(role === 'idle' || role === 'run');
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
    for (const role of SPRITE_ROLES) {
      def.anims[role].frames.forEach((_, i) => {
        const f = composeFrame(def, role, i);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const k = y * w + x;
            const opaque = f.rgba[k * 4 + 3] === 255;
            if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
              expect(opaque, `${role}[${i}] border ${x},${y}`).toBe(false);
            }
            // Every opaque pixel on the silhouette edge is the outline.
            if (opaque && (f.rgba[(k - 1) * 4 + 3] === 0 || f.rgba[(k + 1) * 4 + 3] === 0)) {
              expect(hex(f.rgba, k), `${role}[${i}] edge ${x},${y}`).toBe(outline);
            }
          }
        }
      });
    }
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
    const [lo, hi] = def.size.h <= 74 ? [36, 58] : def.size.h <= 102 ? [50, 92] : [70, 100];
    expect(bottom - top + 1).toBeGreaterThanOrEqual(lo);
    expect(bottom - top + 1).toBeLessThanOrEqual(hi);
  });

  it('draws only ramp colours', () => {
    const allowed = new Set(
      [...Object.values(SPRITE_RAMPS), ...Object.values(TEAM_RAMPS)].flat().map((c) => c.toLowerCase()),
    );
    for (const team of ['player', 'enemy'] as const) {
      for (const role of SPRITE_ROLES) {
        def.anims[role].frames.forEach((_, i) => {
          const f = composeFrame(def, role, i, team);
          for (let k = 0; k < f.w * f.h; k++) {
            if (f.rgba[k * 4 + 3] === 255) expect(allowed.has(hex(f.rgba, k))).toBe(true);
          }
        });
      }
    }
  });

  it('recolours team cloth per side and nothing else', () => {
    const p = composeFrame(def, 'idle', 0, 'player');
    const e = composeFrame(def, 'idle', 0, 'enemy');
    let teamPixels = 0;
    for (let k = 0; k < p.w * p.h; k++) {
      const tone = p.team[k] as number;
      expect(e.team[k]).toBe(tone);
      if (tone >= 0) {
        teamPixels++;
        expect(hex(p.rgba, k)).toBe(TEAM_RAMPS.player[tone]);
        expect(hex(e.rgba, k)).toBe(TEAM_RAMPS.enemy[tone]);
      } else {
        expect(hex(p.rgba, k)).toBe(hex(e.rgba, k));
      }
    }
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
    for (const id of Object.keys(contentDb.units)) expect(SPRITE_PILOT.has(id), id).toBe(true);
  });
});

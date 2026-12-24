/**
 * What the Deepforge Dwarves build (spec 0146), moved by the same joints and timings as their makers (`joints.ts`):
 *
 *   walker   a boiler on two legs with a dwarf in its hatch: a grate for a mouth, a stack, two piston fists
 *   turret   a clockwork head with one glass eye on a tripod
 *   cannon   the great gun, its muzzle a roaring dwarf
 *
 * The forge burns hotter here with each star too: one stack, then two, then fire out of both.
 */
import { at, frame } from '../build';
import type { SpriteDef, SpritePart, SpritePlacement } from '../types';
import {
  BRASS,
  cogwheel,
  DEEPER,
  drawHead,
  dwarfKeys,
  FAR_BRASS,
  FAR_IRON,
  FIRE,
  FLASH,
  IRON,
  puffs,
  SMOKE,
  STEEL,
  TEAM,
  type DwarfColours,
  type DwarfHead,
} from './dwarven';
import { FACTION_KIT, factionOf, SIGNATURE_PARTS } from './factions';
import { Ink, lerp, type Pt, type Tones } from './ink';
import {
  add,
  BOLT,
  drawnOnce,
  joint,
  jointAnims,
  SLASH,
  type Beat,
  type Hold,
  type Pose,
  type Rig,
} from './joints';

const BELT = SIGNATURE_PARTS['sig_dwarf_belt'] as SpritePart;

/** One drawing of a machine: what lies under its belt plate, where the plate goes, and what lies over it. */
interface Sheet {
  readonly under: Ink;
  readonly over: Ink;
  belt: Pt | null;
}

interface Works {
  readonly unit: string;
  readonly build: 'walker' | 'turret' | 'cannon';
  readonly weapon: string;
  readonly size: { readonly w: number; readonly h: number };
  readonly anchor: { readonly x: number; readonly y: number };
  readonly colours: DwarfColours;
  readonly holds: Record<Beat, Hold>;
  readonly style: 'melee' | 'shoot';
  /** From where `joints.ts` puts its effects to where they belong on this frame. */
  readonly fx: Pt;
  /** Where the flash of a shot, or the arc of a blow, lands. */
  readonly hits: Pt;
  readonly draw: (s: Sheet, p: Pose) => void;
  readonly wreck: (s: Sheet, smoke: boolean) => void;
}

/** Draws a piece that throws its shadow on what is behind it. */
const lay = (s: Sheet, over: boolean, draw: (ink: Ink) => void): void => {
  const beneath = (x: number, y: number): string => {
    const mark = s.belt ? BELT.rows[y - s.belt[1]]?.[x - s.belt[0]] : undefined;
    return over ? s.over.get(x, y) || (mark && mark !== '.' ? mark : s.under.get(x, y)) : s.under.get(x, y);
  };
  (over ? s.over : s.under).raise(1, draw, beneath, DEEPER);
};

function works(w: Works): SpriteDef {
  const floor = w.anchor.y - 2;
  const lazy = drawnOnce(1, w.size, w.anchor, () => {
    const parts = new Map<string, SpritePart>([
      ['bolt', { id: 'bolt', rows: BOLT }],
      ['slash', { id: 'slash', rows: SLASH }],
      ['arrow', { id: 'arrow', rows: FLASH }],
      [BELT.id, BELT],
    ]);
    const sheet = (): Sheet => ({
      under: new Ink(w.size.w, w.size.h, floor),
      over: new Ink(w.size.w, w.size.h, floor),
      belt: null,
    });
    const place = (s: Sheet, id: string): SpritePlacement[] => {
      const out: SpritePlacement[] = [];
      const put = (ink: Ink, name: string): void => {
        const cut = ink.toPart(name);
        if (!cut) return;
        parts.set(name, cut.part);
        out.push(at(name, cut.x, cut.y));
      };
      put(s.under, `${id}u`);
      if (s.belt) out.push(at(BELT.id, s.belt[0], s.belt[1]));
      put(s.over, `${id}o`);
      return out;
    };
    const seen = new Map<string, SpritePlacement[]>();
    const draw = (p: Pose): SpritePlacement[] => {
      const { fx = [], ...shape } = p;
      const key = JSON.stringify(shape);
      let got = seen.get(key);
      if (!got) {
        const s = sheet();
        w.draw(s, p);
        seen.set(key, (got = place(s, `p${seen.size}`)));
      }
      return [
        ...got,
        ...fx.map((f) =>
          f.part === 'bolt'
            ? { ...f, x: f.x + w.fx[0], y: f.y + w.fx[1] }
            : { ...f, x: w.hits[0], y: w.hits[1] },
        ),
      ];
    };
    const wrecks = [true, false].map((smoke, i) => {
      const s = sheet();
      w.wreck(s, smoke);
      return place(s, `wreck${i}`);
    }) as [SpritePlacement[], SpritePlacement[]];
    const rig: Rig = {
      holds: w.holds,
      style: w.style,
      hover: false,
      armBusy: false,
      shield: false,
      slashX: 0,
      draw,
      fall: (reel, pose) => [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, sink: 3, wave: 2 })),
        frame(
          [...pose('rest', { sink: 6, lean: 2, wave: 4 }), at('arrow', w.hits[0] - 36, w.hits[1] - 6)],
          2,
        ),
        frame(wrecks[0], 2),
        frame(wrecks[1]),
        frame(wrecks[0], 6),
      ],
    };
    return { anims: jointAnims(rig), parts: [...parts.values()] };
  });
  const faction = factionOf(w.unit);
  return {
    unit: w.unit,
    kit: {
      build: w.build,
      weapon: w.weapon,
      offhand: null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'brass', legs: 'darkSteel', garb: w.colours.garb, trim: 'brass', headwear: null },
    },
    keys: dwarfKeys(w.unit, w.colours),
    get parts() {
      return lazy.parts;
    },
    get anims() {
      return lazy.anims;
    },
    size: lazy.size,
    anchor: lazy.anchor,
  };
}

const rivets = (ink: Ink, a: Pt, b: Pt, n: number, ch = 's'): void => {
  for (let i = 0; i <= n; i++) ink.set(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), ch);
};
/** A stack with a flared lip, smoking or alight. */
const stack = (ink: Ink, foot: Pt, tall: number, r: number, wave: number, lit: boolean): void => {
  const top: Pt = [foot[0] - tall * 0.18, foot[1] - tall];
  ink.limb(foot, top, r, IRON);
  ink.limb([foot[0] - r, foot[1] - tall * 0.35], [foot[0] + r - 1, foot[1] - tall * 0.35], 0.8, BRASS);
  ink.limb([top[0] - r - 1.4, top[1]], [top[0] + r + 1.4, top[1]], 1.4, BRASS);
  if (lit)
    for (const [x, i] of [
      [-2, 0],
      [0.5, 1],
      [2.5, 2],
    ] as const)
      ink.limb(
        [top[0] + x, top[1] - 2],
        [top[0] + x - 1.4, top[1] - 5 - Math.sin(wave * 2 + i * 2) * 1.4 - (i === 1 ? 2.4 : 0)],
        1.1,
        FIRE,
      );
  else puffs(ink, top[0], top[1] - 4, wave, 1.9);
};

// --- The walkers ------------------------------------------------------------------------------------------

export interface Walker {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly driver: DwarfHead;
  readonly colours: DwarfColours;
}

const WALK: Record<Beat, Hold> = {
  rest: { main: [25, 20], off: [-18, 25], angle: 0 },
  up: { main: [15, 4], off: [-23, 17], angle: 1 },
  fwd: { main: [31, 9], off: [-21, 18], angle: 2 },
  strike: { main: [38, 9], off: [-24, 14], angle: 3 },
};

/** A walking boiler. It fights on the frames of a dwarf, scaled up; its driver is out of the wreck by the end. */
export function walker(k: Walker): SpriteDef {
  const { star } = k;
  const size = { w: 116, h: 100 };
  const anchor = { x: 42, y: 98 };
  const floor = 96;
  const rx = 15.5 + star * 1.5;
  const ry = 15 + star * 1.2;
  const legLong = 22;

  const fist = (ink: Ink, h: Pt, far: boolean): void => {
    const t: Tones = star === 1 ? (far ? ['t', 'u', 'v'] : STEEL) : far ? FAR_IRON : IRON;
    const r = 6 + star * 0.8;
    ink.blob(h[0], h[1], r + 0.6, r, t);
    // Knuckles, and what is set in them.
    for (const y of [-3.6, 0, 3.6]) {
      ink.blob(h[0] + r - 0.6, h[1] + y, 2, 1.8, t);
      if (star === 2) ink.limb([h[0] + r + 1, h[1] + y], [h[0] + r + 3.4, h[1] + y], 0.7, STEEL);
      if (star === 3) ink.blob(h[0] + r, h[1] + y, 1.5, 1.4, FIRE);
    }
    ink.limb([h[0] - r + 1, h[1] - r + 1.4], [h[0] - r + 1, h[1] + r - 1.4], 1.5, far ? FAR_BRASS : BRASS);
  };
  const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
    const elbow = joint(from, to, 13, 13, 1);
    ink.limb(from, elbow, 4.2 + star * 0.3, far ? FAR_BRASS : BRASS);
    // The piston: a sleeve and a bright rod.
    const mid: Pt = [lerp(elbow[0], to[0], 0.45), lerp(elbow[1], to[1], 0.45)];
    ink.limb(elbow, to, 1.8, STEEL);
    ink.limb(elbow, mid, 3.8 + star * 0.3, far ? FAR_IRON : IRON);
    ink.blob(elbow[0], elbow[1], 4, 4, far ? FAR_BRASS : BRASS);
    ink.set(elbow[0], elbow[1], 's');
    fist(ink, to, far);
  };
  const boiler = (ink: Ink, c: Pt, glow: boolean): void => {
    for (let y = -Math.ceil(ry); y <= ry; y++)
      for (let x = -Math.ceil(rx); x <= rx; x++) {
        const u = x / rx;
        const v = y / ry;
        if (Math.abs(u) ** 2.7 + Math.abs(v) ** 2.7 > 1) continue;
        const l = u * 1.1 + v * 0.6;
        const seam = Math.abs(Math.abs(y + 1) - ry * 0.62) < 1.1;
        const ch = seam
          ? l < -0.3
            ? '5'
            : l > 0.5
              ? '7'
              : '6'
          : 'GHIJ'.charAt(l < -0.72 ? 0 : l < 0.25 ? 1 : l < 0.85 ? 2 : 3);
        ink.set(c[0] + x, c[1] + y, ch);
      }
    for (const s of [-1, 1])
      rivets(ink, [c[0] - rx + 4, c[1] - 1 + s * ry * 0.62], [c[0] + rx - 4, c[1] - 1 + s * ry * 0.62], 6);
    // Its face: two gauges for eyes, the firebox for a mouth.
    const m: Pt = [c[0] + rx * 0.2, c[1]];
    for (const [i, x] of [-5.5, 5.5].entries()) {
      ink.blob(m[0] + x, m[1] - 4.5, 3.6, 3.6, star === 3 ? IRON : BRASS);
      ink.blob(m[0] + x, m[1] - 4.5, 2.4, 2.4, star === 3 ? FIRE : ['W', 'W', 'z']);
      ink.limb(
        [m[0] + x, m[1] - 4.5],
        [m[0] + x + (i ? 1 : -0.6), m[1] - 6],
        0.4,
        star === 3 ? ['W', 'W', 'W'] : ['O', 'O', 'O'],
      );
    }
    if (star > 1)
      // Iron brows.
      for (const x of [-1, 1])
        ink.limb([m[0] + x * 2, m[1] - 7 + (star === 3 ? 1.5 : 0.5)], [m[0] + x * 9, m[1] - 9.4], 1, IRON);
    const wide = 7 + star;
    for (let y = 0; y < 5 + star; y++)
      for (let x = -wide; x <= wide; x++) {
        const curve = Math.round((Math.abs(x) / wide) ** 2 * -2);
        const edge = Math.abs(x) >= wide - 1 || y === 0 || y === 4 + star;
        ink.set(
          m[0] + x,
          m[1] + 2 + y + curve,
          edge
            ? '6'
            : (x + 20) % 3 === 0
              ? '8'
              : !glow
                ? '8'
                : y < 2 + star / 2
                  ? 'K'
                  : y < 3 + star
                    ? 'O'
                    : 'q',
        );
      }
    if (star === 3)
      // Tusks of iron off the plough.
      for (const x of [-1, 1]) {
        ink.limb([m[0] + x * 8, m[1] + 9], [m[0] + x * 12, m[1] + 3], 1.6, STEEL);
        ink.limb([m[0] + x * 12, m[1] + 3], [m[0] + x * 12.4, m[1] - 2], 0.9, STEEL);
      }
  };

  /** A shoulder plate in the side's colour. */
  const plate = (ink: Ink, sh: Pt, far: boolean): void => {
    const dir = far ? 1 : -1;
    const r = 5 + star * 0.9;
    const m: Pt = [sh[0] + dir * (far ? 4 : 5), sh[1] - 1];
    if (star === 3)
      for (const x of [-3, 2]) ink.limb([m[0] + x, m[1] - r * 0.6], [m[0] + x + dir, m[1] - r - 3], 1, STEEL);
    ink.blob(m[0], m[1], r + 1, r * 0.85, far ? ['U', 'V', 'X'] : TEAM);
    ink.limb([m[0] - r, m[1] + r * 0.6], [m[0] + r, m[1] + r * 0.6], 1, far ? FAR_BRASS : BRASS);
  };

  return works({
    unit: k.unit,
    build: 'walker',
    weapon: 'piston',
    size,
    anchor,
    colours: k.colours,
    holds: WALK,
    style: 'melee',
    fx: [10, 24],
    hits: [94, 56],
    draw: (s, p) => {
      const wave = p.wave ?? 0;
      const flow = p.flow ?? 0;
      const dx = (p.dx ?? 0) * 1.2;
      const lean = (p.lean ?? 0) * 1.2;
      const c: Pt = [42 + dx + lean, floor - legLong - ry + 6 + (p.sink ?? 0) * 0.9];
      const top = c[1] - ry;
      const nearSh: Pt = [c[0] - rx + 3, c[1] - 5];
      const farSh: Pt = [c[0] + rx - 3, c[1] - 5];
      const from: Pt = [c[0], c[1] - 9];
      const hand = add(from, p.main);
      const off = add(from, p.off ?? [-9, 23]);
      const ink = s.under;

      stack(ink, [c[0] - rx + 5, c[1] - 8], 17 + star * 2, 3.2, wave, star === 3);
      if (star > 1) stack(ink, [c[0] - rx - 1, c[1] - 3], 15 + star * 2, 2.8, wave + 2, star === 3);

      // Legs: a hip, a bent knee, a foot like a flat iron.
      for (const [x, foot, far] of [
        [8, p.far ?? [0, 0], true],
        [-8, p.near ?? [0, 0], false],
      ] as const) {
        const hip: Pt = [c[0] + x, c[1] + ry - 5];
        const f: Pt = [42 + dx + x * 1.35 + foot[0] * 1.2, floor - 1 + foot[1] * 1.2];
        const knee = joint(hip, [f[0], f[1] - 3], 10.5, 10.5, -1);
        const t = far ? FAR_IRON : IRON;
        ink.limb(hip, knee, 4.2, far ? FAR_BRASS : BRASS);
        ink.limb(knee, [f[0], f[1] - 3], 2.8, t);
        ink.blob(knee[0], knee[1], 3.8, 3.8, t);
        ink.set(knee[0], knee[1], 's');
        ink.form(
          f[1] - 5,
          f[1] + 1,
          (v) => [f[0] - 5 - v * 1.5, f[0] + 3 + v * 6],
          far ? ['t', 'u', 'v'] : STEEL,
        );
        ink.limb([f[0] - 4, f[1] - 5], [f[0] + 3, f[1] - 5], 1, far ? FAR_BRASS : BRASS);
      }

      lay(s, false, (i) => arm(i, farSh, hand, true));
      lay(s, false, (i) => plate(i, farSh, true));

      // The driver in his hatch, then the boiler over him.
      const [hx, hy] = p.head ?? [0, 0];
      lay(s, false, (i) => drawHead(i, k.driver, Math.round(c[0] - 4 + hx), Math.round(top - 11 + hy), wave));
      lay(s, false, (i) => boiler(i, c, true));
      lay(s, false, (i) => {
        // The hatch's rim.
        i.limb([c[0] - 8, top + 1], [c[0] + 12, top + 1], 1.8, star === 1 ? BRASS : IRON);
        rivets(i, [c[0] - 7, top + 1], [c[0] + 11, top + 1], 6);
      });
      if (star === 3)
        // An armoured collar round him, spiked.
        lay(s, false, (i) => {
          i.form(top - 4, top + 1, (v) => [c[0] - 11 - v, c[0] - 5 + v], IRON);
          for (const x of [-10, -7]) i.limb([c[0] + x, top - 4], [c[0] + x - 1, top - 9], 0.8, STEEL);
        });

      // The side's cloth, hung from the belt between the legs.
      const by = Math.round(c[1] + ry * 0.62) - 1;
      lay(s, false, (i) => {
        const long = 12 + star;
        i.pleats(
          by + 3,
          Math.min(floor - 3, by + long),
          (t) => {
            const m = c[0] + 1 - flow * t * 2.4 + Math.sin(t * 3 + wave) * t;
            return [m - 9 - star - t * 2, m + 9 + star + t * 2];
          },
          'TUVX',
          wave,
        );
        const y = Math.min(floor - 3, by + long);
        for (let x = -30; x < 30; x++)
          if ('TUVX'.includes(i.get(Math.round(c[0] + x), Math.round(y)) || '-'))
            i.set(Math.round(c[0] + x), y, 'G');
      });
      s.belt = [Math.round(c[0]) - 9, by];

      lay(s, true, (i) => arm(i, nearSh, off, false));
      lay(s, true, (i) => plate(i, nearSh, false));
    },
    wreck: (s, smoke) => {
      const c: Pt = [42, floor - ry + 3];
      const ink = s.under;
      ink.limb([c[0] - rx + 2, c[1] - 6], [c[0] - rx - 7, c[1] - 16], 3, IRON);
      ink.limb([c[0] + rx - 2, floor - 4], [c[0] + rx + 13, floor - 3], 3, IRON);
      ink.form(floor - 9, floor, (v) => [c[0] + rx + 12, c[0] + rx + 17 + v], STEEL);
      lay(s, false, (i) => boiler(i, c, false));
      lay(s, false, (i) => {
        // The hatch thrown open, nobody in it.
        i.limb([c[0] - 7, c[1] - ry + 1], [c[0] + 10, c[1] - ry + 1], 1.8, IRON);
        i.blob(c[0] - 11, c[1] - ry - 4, 3, 7, BRASS);
      });
      lay(s, false, (i) =>
        i.pleats(c[1] + 4, floor, (t) => [c[0] - 16 - t * 8, c[0] - 2 - t * 5], 'TUVX', 1),
      );
      lay(s, true, (i) => {
        i.limb([c[0] - 14, c[1] - 2], [c[0] - 24, floor - 8], 4, BRASS);
        fist(i, [c[0] - 24, floor - 6], false);
        if (smoke) puffs(i, c[0] + 4, c[1] - ry - 4, 1, 3);
      });
    },
  });
}

// --- The turrets ------------------------------------------------------------------------------------------

const TURN: Record<Beat, Hold> = {
  rest: { main: [0, 0], angle: 0 },
  up: { main: [-1, 0], angle: -3 },
  fwd: { main: [1, 0], angle: -1 },
  strike: { main: [-5, 0], angle: -7 },
};

/** A clockwork gun: 1 a single barrel, 2 a pair and a drum of shot, 3 a plated head and a ring of barrels. */
export function turret(unit: string, star: 1 | 2 | 3): SpriteDef {
  const size = { w: 72, h: 52 };
  const anchor = { x: 30, y: 50 };
  const floor = 48;
  const r = 7 + star;
  return works({
    unit,
    build: 'turret',
    weapon: 'gun',
    size,
    anchor,
    colours: { garb: 'leather', hair: 'hairBrown', light: star === 3 ? 'ember' : 'frost' },
    holds: TURN,
    style: 'shoot',
    fx: [4, -18],
    hits: [41 + star * 3, floor - r - 17],
    draw: (s, p) => {
      const wave = p.wave ?? 0;
      const kick = p.main[0];
      const x0 = 28 + (p.dx ?? 0);
      const drop = Math.max(0, p.sink ?? 0);
      const [hx, hy] = p.head ?? [0, 0];
      const c: Pt = [x0 + kick * 0.6 + hx, floor - 11 - r + drop * 0.7 + hy];
      const ink = s.under;
      // The legs, splayed, and a cog to turn on.
      const foot = floor - 1;
      const hub: Pt = [x0, floor - 9 + drop * 0.6];
      ink.limb(hub, [x0 + 3, foot], 1.4, FAR_IRON);
      for (const x of [-1, 1]) {
        const knee: Pt = [x0 + x * (6 + star), floor - 7 + drop * 0.6];
        ink.limb(hub, knee, 1.7, IRON);
        ink.limb(knee, [x0 + x * (9 + star), foot], 1.4, STEEL);
        ink.limb([x0 + x * (9 + star) - 1.6, foot], [x0 + x * (9 + star) + 1.6, foot], 1, BRASS);
      }
      ink.form(hub[1] - 3, hub[1] + 1, () => [x0 - 5, x0 + 4], FAR_BRASS);
      // The key in its back, winding down.
      const turn = Math.cos(wave * 1.3 + p.angle);
      ink.limb([c[0] - r, c[1]], [c[0] - r - 5, c[1]], 1, STEEL);
      for (const y of [-1, 1])
        ink.blob(
          c[0] - r - 6,
          c[1] + y * 3.4 * Math.max(0.35, Math.abs(turn)),
          1.9,
          2.4 * Math.max(0.4, Math.abs(turn)) + 0.6,
          BRASS,
        );
      // Barrels.
      const tilt = Math.sin((-p.angle * Math.PI) / 180) * 12 + (p.angle === 0 && drop > 1.5 ? -4 : 0);
      const gun = (y: number, len: number, w: number, t: Tones): void =>
        lay(s, false, (i) => {
          const muzzle: Pt = [c[0] + len + kick, c[1] + y - tilt];
          i.limb([c[0] + 3, c[1] + y], muzzle, w, t);
          i.limb([muzzle[0] - 1, muzzle[1] - w], [muzzle[0] - 1, muzzle[1] + w], 1.3, BRASS);
          i.set(muzzle[0] + 1, muzzle[1], 'v');
        });
      if (star === 1) gun(2, 20, 2.2, STEEL);
      else if (star === 2) for (const y of [-0.6, 5]) gun(y, 22, 2, STEEL);
      else for (const y of [-3, 6, 1.5]) gun(y, 25, 1.9, y === 1.5 ? STEEL : IRON);
      if (star === 2)
        // The drum of shot on top.
        lay(s, false, (i) => {
          i.blob(c[0] - 1, c[1] - r - 1, 5.4, 3.6, IRON);
          rivets(i, [c[0] - 5, c[1] - r - 1], [c[0] + 3, c[1] - r - 1], 4, 'G');
        });
      // The head: a brass drum, a cap in the side's colour, one glass eye.
      lay(s, false, (i) => {
        i.blob(c[0], c[1], r + 0.4, r, BRASS);
        for (let y = -r; y <= 0; y++)
          for (let x = -r - 1; x <= r + 1; x++) {
            if ((x / (r + 1)) ** 2 + ((y + 0.5) / (r + 0.6)) ** 2 > 1 || y > -r * 0.3) continue;
            const l = x / r + (y / r) * 0.5;
            i.set(c[0] + x, c[1] + y, y > -r * 0.3 - 1.5 ? 'G' : l < -0.9 ? 'T' : l < 0.1 ? 'U' : 'V');
          }
        if (star === 3) {
          i.limb([c[0] - 1, c[1] - r], [c[0] - 1, c[1] - 3], 1.2, STEEL);
          // Vents, the fire showing through.
          for (const x of [-r + 2, -r + 5, -r + 8])
            i.limb(
              [c[0] + x, c[1] + 1],
              [c[0] + x + 0.6, c[1] + 5],
              0.8,
              Math.sin(wave * 2 + x) > 0 ? FIRE : ['O', 'q', 'q'],
            );
        }
      });
      lay(s, false, (i) => {
        const e: Pt = [c[0] + r * 0.42, c[1] - 0.6];
        i.blob(e[0], e[1], 3.4 + star * 0.2, 3.4 + star * 0.2, IRON);
        i.blob(e[0], e[1], 2.3 + star * 0.2, 2.3 + star * 0.2, ['W', 'a', 'b']);
        i.set(e[0] + 1, e[1], 'c');
      });
      // Its maker's plate across the tripod.
      s.belt = [Math.round(x0) - 11, Math.round(hub[1]) - 3];
    },
    wreck: (s, smoke) => {
      const ink = s.under;
      ink.limb([14, floor - 1], [24, floor - 5], 1.4, STEEL);
      ink.limb([36, floor - 6], [47, floor - 1], 1.4, IRON);
      ink.limb([33, floor - 7], [50, floor - 3], 2, STEEL);
      lay(s, false, (i) => {
        i.blob(29, floor - r * 0.7, r, r * 0.75, BRASS);
        i.blob(26, floor - r, r * 0.6, r * 0.5, TEAM);
        i.blob(33, floor - 5, 2.6, 2.6, ['8', '8', '8']);
      });
      ink.limb([30, floor - r * 1.4], [33, floor - r * 1.4 - 4], 0.5, STEEL);
      if (smoke) puffs(s.over, 31, floor - r * 1.6 - 4, 1, 1.8);
    },
  });
}

// --- The cannon -------------------------------------------------------------------------------------------

/** The roar at the muzzle: a dwarf's face cast in brass round the bore, seen from the side. */
const MASK = [
  '....GG......',
  '..GGGGGH....',
  '.GGHHHGGGH..',
  'GGHHHHHGGGH.',
  'GHoooHHHGGHH',
  'GHoKKoHHHGGH',
  'GHHooHHHHHGH',
  'HHIIIIIHHHHI',
  'HIIoooooIIII',
  'HIooOOOooo..',
  'IIoOKKKOo...',
  'IIoOKKKOo...',
  'IIooOOOooo..',
  'IIIoooooIII.',
  '.IJIIIIIIJ..',
  '.JJIJIIJIJ..',
  '..JJ.IJ.IJ..',
  '...J..J..J..',
];

export function greatCannon(unit: string): SpriteDef {
  const size = { w: 96, h: 70 };
  const anchor = { x: 42, y: 68 };
  const floor = 66;
  return works({
    unit,
    build: 'cannon',
    weapon: 'gun',
    size,
    anchor,
    colours: { garb: 'leather', hair: 'hairBrown', light: 'ember' },
    holds: {
      rest: { main: [0, 0], angle: 12 },
      up: { main: [0, 0], angle: 16 },
      fwd: { main: [1, 0], angle: 18 },
      strike: { main: [-9, 0], angle: 20 },
    },
    style: 'shoot',
    fx: [12, -4],
    hits: [66, floor - 36],
    draw: (s, p) => {
      const wave = p.wave ?? 0;
      const kick = p.main[0];
      const x = 40 + (p.dx ?? 0) + kick * 0.35;
      const sink = Math.max(0, p.sink ?? 0) * 0.5;
      const axle: Pt = [x, floor - 14];
      const a = ((p.angle + (p.head?.[1] ?? 0) * -3) * Math.PI) / 180;
      const dir: Pt = [Math.cos(a), -Math.sin(a)];
      const at2 = (t: number, u = 0): Pt => [
        axle[0] + dir[0] * (t + kick * 0.65) - dir[1] * u,
        axle[1] - 10 + sink + dir[1] * (t + kick * 0.65) + dir[0] * u,
      ];
      const spokes = (ink: Ink, m: Pt, r: number, far: boolean): void => {
        const wood: Tones = far ? ['x', 'y', 'y'] : ['w', 'x', 'y'];
        for (let i = 0; i < 5; i++) {
          const b = (i * Math.PI) / 5 + kick * 0.07 + 0.2;
          ink.limb(
            [m[0] - Math.cos(b) * r, m[1] - Math.sin(b) * r],
            [m[0] + Math.cos(b) * r, m[1] + Math.sin(b) * r],
            1,
            wood,
          );
        }
        for (let v = -r - 1; v <= r + 1; v++)
          for (let u = -r - 1; u <= r + 1; u++) {
            const d = Math.hypot(u, v);
            if (d > r + 0.4 || d < r - 3) continue;
            const l = u + v < -r * 0.5 ? 0 : u + v > r * 0.6 ? 2 : 1;
            ink.set(m[0] + u, m[1] + v, (d > r - 1 ? (far ? FAR_IRON : IRON) : wood)[l]);
          }
        ink.blob(m[0], m[1], 3.4, 3.4, far ? FAR_BRASS : BRASS);
        ink.set(m[0], m[1], 'W');
      };
      const ink = s.under;
      spokes(ink, [axle[0] + 9, axle[1] + 1], 12, true);
      // The side's banner on the trail.
      const pole: Pt = [x - 25, floor - 47];
      lay(s, false, (i) => {
        i.limb([x - 22, floor - 6], pole, 0.9, ['w', 'x', 'y']);
        for (let v = 0; v <= 17; v++) {
          const t = v / 17;
          for (let u = 0; u <= 11; u++) {
            const q = u / 11;
            if (v > 13 && Math.abs(u - 5.5) < (v - 13) * 1.1) continue;
            const f = Math.sin(q * 5 - wave * 1.1 + t);
            i.set(
              pole[0] - u,
              pole[1] + 2 + v + Math.sin(q * 3 - wave) * 1.6 * q,
              v === 0 ? 'G' : f > 0.45 ? 'V' : f < -0.35 ? 'T' : 'U',
            );
          }
        }
        i.stamp(['WWWWW', '.WWW.', '..W..', '.WWW.'], Math.round(pole[0]) - 8, Math.round(pole[1]) + 6);
        i.blob(pole[0], pole[1], 1.6, 1.6, BRASS);
      });
      // The trail: an oak beam down to the ground.
      lay(s, false, (i) => {
        i.limb([axle[0] + 6, axle[1] - 5 + sink], [x - 29, floor - 3], 3.4, ['w', 'x', 'y']);
        i.limb([x - 31, floor - 2.4], [x - 25, floor - 2.4], 2, IRON);
        for (const f of [0.35, 0.7]) {
          const m: Pt = [lerp(axle[0], x - 29, f), lerp(axle[1] - 4, floor - 3, f)];
          i.limb([m[0], m[1] - 3.6], [m[0] + 1.6, m[1] + 3.6], 1, IRON);
        }
      });
      // The barrel: thick at the breech, banded, the roaring face at its end.
      lay(s, false, (i) => {
        i.blob(...at2(-20), 3.2, 3.2, BRASS);
        for (let t = -18; t <= 22; t += 0.5) {
          const half = lerp(9.6, 7.6, (t + 18) / 40);
          i.limb(at2(t, -half + 1), at2(t, half - 1), 0.8, ['H', 'H', 'H']);
          for (const [u, ch] of [
            [-0.92, 'G'],
            [-0.7, 'G'],
            [-0.5, 'G'],
            [0.3, 'I'],
            [0.5, 'I'],
            [0.7, 'I'],
            [0.92, 'J'],
          ] as const) {
            const q = at2(t, u * half);
            i.set(q[0], q[1], ch);
          }
        }
        for (const t of [-15, -5, 9]) {
          const half = lerp(9.6, 7.6, (t + 18) / 40) + 0.8;
          i.limb(at2(t, -half), at2(t, half), 1.5, IRON);
          for (const u of [-0.7, 0, 0.7]) i.set(...at2(t, u * half), 's');
        }
        // The fuse.
        i.limb(at2(-12, -9), at2(-13, -13), 0.6, SMOKE);
        i.set(...at2(-13, -14), Math.sin(wave * 2) > 0 ? 'K' : 'O');
      });
      lay(s, false, (i) => {
        const m = at2(24);
        i.stamp(MASK, Math.round(m[0]) - 4, Math.round(m[1]) - 9);
      });
      s.belt = [Math.round(axle[0]) - 9, Math.round(axle[1]) - 6];
      lay(s, true, (i) => {
        spokes(i, [axle[0] - 1, axle[1] + 1], 13, false);
        cogwheel(i, axle[0] - 1, axle[1] + 1, 3, wave * 0.2, 7, 1.2);
      });
    },
    wreck: (s, smoke) => {
      const ink = s.under;
      ink.limb([8, floor - 2], [36, floor - 6], 3, ['w', 'x', 'y']);
      lay(s, false, (i) => i.pleats(floor - 9, floor, (t) => [12 - t * 4, 26 + t * 3], 'TUVX', 1));
      lay(s, false, (i) => {
        i.limb([30, floor - 14], [62, floor - 8], 8, BRASS);
        for (const f of [0.1, 0.45, 0.75])
          i.limb(
            [lerp(30, 62, f) + 1, lerp(-14, -8, f) + floor - 8],
            [lerp(30, 62, f) - 1, Math.min(floor, lerp(-14, -8, f) + floor + 8)],
            1.3,
            IRON,
          );
      });
      lay(s, false, (i) => i.stamp(MASK, 60, floor - 17, { K: '8', O: '8' }));
      lay(s, true, (i) => {
        for (let a = 0.4; a < 5; a += 0.05)
          i.blob(
            22 + Math.cos(a) * 12,
            floor - 5 + Math.sin(a) * 4.4,
            1.2,
            1,
            a < 2.6 ? IRON : ['w', 'x', 'y'],
          );
        i.blob(22, floor - 5, 2.6, 2, BRASS);
        if (smoke) puffs(i, 48, floor - 24, 1, 2.6);
      });
    },
  });
}

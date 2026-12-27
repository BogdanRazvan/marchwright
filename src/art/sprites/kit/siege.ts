/**
 * The Templars' siege engines (spec 0141), drawn from beams on hinges as `templar.ts` draws people from joints.
 * Each engine draws one `Stroke` of itself: how far its shot has gone, how it leans, where its cloth sways.
 * `siege` turns that into every animation the battle plays, on the same frame counts as the people's, with the
 * shot leaving on the contact frame. The holy light grows here too: plain oak, then gilt, then a lit shrine.
 */
import { anim, at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type {
  SpriteAnim,
  SpriteDef,
  SpriteFrame,
  SpriteKey,
  SpritePart,
  SpritePlacement,
  SpriteRole,
} from '../types';
import { FACTION_KIT, factionOf, signatureKeys, SIGNATURE_PARTS } from './factions';
import { deeper, Ink, lerp, type Pt, type Tones } from './ink';
import { BOLT, drawnOnce } from './joints';

/** One moment of an engine. */
export interface Stroke {
  /** The shot: 0 loaded, 1 let go, a little under 0 while the ropes strain. */
  readonly shot: number;
  readonly loaded: boolean;
  /** Degrees the whole engine leans (positive: forward), about the ground under its middle. */
  readonly tilt: number;
  readonly dx: number;
  /** How far its frame has sunk between the wheels. */
  readonly sag: number;
  /** Turn of the wheels, in radians. */
  readonly roll: number;
  readonly wave: number;
  /** How bright its light burns, 0 to 1. */
  readonly glow: number;
}

const DEEPER = deeper([
  'wxy',
  'efg',
  'ABCD',
  'ijkl',
  'GHIJ',
  'TUVX',
  'rst',
  '1234',
  'PQR',
  'abc',
  'LMN',
  '~!?',
]);
export const OAK: Tones = ['w', 'x', 'y'];
export const FAR_OAK: Tones = ['e', 'f', 'g'];
export const STEEL: Tones = ['A', 'B', 'C'];
export const IRON: Tones = ['i', 'j', 'k'];
export const GILT: Tones = ['G', 'H', 'I'];
export const TEAM: Tones = ['T', 'U', 'V'];
export const ROPE: Tones = ['r', 's', 't'];
export const STONE: Tones = ['1', '2', '3'];
export const HIDE: Tones = ['L', 'M', 'N'];
export const LIGHT: Tones = ['a', 'b', 'c'];

const ramp = (name: string, letters: string): Record<string, SpriteKey> => {
  const n = SPRITE_RAMPS[name]?.length ?? 1;
  return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp: name, tone: Math.min(i, n - 1) }]));
};
const KEYS: Readonly<Record<string, SpriteKey>> = {
  o: { ramp: 'outline', tone: 0 },
  W: { ramp: 'white', tone: 0 },
  ...ramp('wood', 'wxy'),
  ...ramp('umber', 'efg'),
  ...ramp('steel', 'ABCD'),
  ...ramp('darkSteel', 'ijkl'),
  ...ramp('gold', 'GHIJ'),
  ...ramp('team', 'TUVX'),
  ...ramp('cloth', 'rst'),
  ...ramp('stone', '1234'),
  ...ramp('linen', 'PQR'),
  ...ramp('leather', 'LMN'),
  a: { ramp: 'trimTemplars', tone: 0 },
  b: { ramp: 'gold', tone: 0 },
  c: { ramp: 'gold', tone: 1 },
};

/** The drawing hand of one stroke: every point leans and sinks with the engine. */
export class Hand {
  readonly under: Ink;
  readonly over: Ink;
  /** Where the faction's badge goes, by its middle. */
  badge: Pt = [0, 0];
  private ink: Ink;

  constructor(
    w: number,
    h: number,
    readonly floor: number,
    private readonly mid: number,
    readonly s: Stroke,
    /** How big it is built, 1 by default: it shrinks toward its feet, so the ground line holds. */
    private readonly scale = 1,
  ) {
    this.under = new Ink(w, h, floor);
    this.over = new Ink(w, h, floor);
    this.ink = this.under;
  }

  /** Everything drawn from here on lies over the badge. */
  front(): void {
    this.ink = this.over;
  }

  /** A point of the engine at rest, where the stroke has it now. */
  to([x, y]: Pt): Pt {
    const a = (this.s.tilt * Math.PI) / 180;
    const [dx, dy] = [(x - this.mid) * this.scale, (y - this.floor) * this.scale];
    return [
      this.mid + this.s.dx + dx * Math.cos(a) - dy * Math.sin(a),
      this.floor + dx * Math.sin(a) + dy * Math.cos(a) + this.s.sag,
    ];
  }

  /** Draws a piece that throws its shadow on what is behind it. */
  piece(draw: (ink: Ink) => void): void {
    const under = this.under;
    const over = this.over;
    const beneath = (x: number, y: number): string => over.get(x, y) || under.get(x, y);
    this.ink.raise(1, draw, this.ink === under ? (x, y) => under.get(x, y) : beneath, DEEPER);
  }

  /** A squared beam, sawn ends, grain along it, `r` its half width. */
  beam(a: Pt, b: Pt, r: number, t: Tones = OAK): void {
    const [p, q] = [this.to(a), this.to(b)];
    this.piece((ink) => beam(ink, p, q, r * this.scale, t));
  }

  /** Metal round a beam from a to b, at `k` along it. */
  band(a: Pt, b: Pt, k: number, r: number, t: Tones = IRON, thick = 1): void {
    const [p, q] = [this.to(a), this.to(b)];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [ux, uy] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const m: Pt = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
    this.piece((ink) =>
      beam(
        ink,
        [m[0] - ux * thick, m[1] - uy * thick],
        [m[0] + ux * thick, m[1] + uy * thick],
        r * this.scale + 0.8,
        t,
        false,
      ),
    );
  }

  rope(a: Pt, b: Pt, r = 0.5, t: Tones = ROPE): void {
    const [p, q] = [this.to(a), this.to(b)];
    this.piece((ink) => ink.limb(p, q, r * this.scale, t));
  }

  ball(c: Pt, r: number, t: Tones): void {
    const p = this.to(c);
    this.piece((ink) => ink.blob(p[0], p[1], r * this.scale, r * this.scale, t));
  }

  /** Pixel art hung by its middle. */
  stamp(rows: readonly string[], c: Pt): void {
    const p = this.to(c);
    const [w, h] = [rows[0]?.length ?? 0, rows.length];
    this.piece((ink) => ink.stamp(rows, Math.round(p[0] - w / 2), Math.round(p[1] - h / 2)));
  }

  /** A spoked wheel shod in iron, or in gilt. */
  wheel(c: Pt, radius: number, far = false, shoe: Tones = IRON): void {
    const { roll, dx } = this.s;
    const r = radius * this.scale;
    const [cx, cy] = [
      this.mid + (c[0] - this.mid) * this.scale + dx,
      this.floor + (c[1] - this.floor) * this.scale,
    ];
    const wood = far ? FAR_OAK : OAK;
    this.piece((ink) => {
      for (let i = 0; i < 8; i++) {
        const a = roll + (i * Math.PI) / 4;
        const b = a + Math.PI / 8;
        ink.limb([cx, cy], [cx + Math.cos(b) * (r - 2), cy + Math.sin(b) * (r - 2)], 0.7, wood);
      }
      for (let y = Math.floor(-r); y <= r; y++)
        for (let x = Math.floor(-r); x <= r; x++) {
          const d = Math.hypot(x, y);
          if (d > r + 0.2 || d < r - 3) continue;
          const lit = x + y < -r * 0.5 ? 0 : x + y > r * 0.55 ? 2 : 1;
          const t = d > r - 0.9 ? (far ? IRON : shoe) : wood;
          ink.set(cx + x, cy + y, t[far && d > r - 0.9 ? Math.min(2, lit + 1) : lit] as string);
        }
      ink.blob(cx, cy, r * 0.27, r * 0.27, far ? IRON : shoe);
      if (!far) ink.set(cx, cy, 'W');
    });
  }

  /** Cloth in the side's colour hung between two points, scalloped and edged in gilt. */
  drape(a: Pt, b: Pt, fall: number, lobe = 6, hem = true): void {
    const [p, q] = [this.to(a), this.to(b)];
    const drop = fall * this.scale;
    const n = Math.round(q[0] - p[0]);
    this.piece((ink) => {
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const top = lerp(p[1], q[1], u);
        const l = ((i % lobe) - lobe / 2) / (lobe / 2);
        const end = Math.round(top + drop - l * l * 2 + Math.sin(this.s.wave + u * 3) * 0.6);
        for (let y = Math.round(top); y <= end; y++) {
          const k = (y - top) / drop;
          const x = p[0] + i + Math.sin(this.s.wave + k * 2) * k * 1.2;
          const fold = Math.sin(i * 1.05 + 0.4) * (0.35 + k * 0.6) + u * 1.5 + 0.2;
          const ch =
            hem && y >= end
              ? 'G'
              : hem && y === end - 1
                ? 'H'
                : 'TUVX'.charAt(Math.max(0, Math.min(3, Math.round(fold))));
          ink.set(x, y, y === Math.round(top) && hem ? 'H' : ch);
        }
      }
    });
  }

  /** A flag that streams behind its pole, swallow tailed. */
  pennon(top: Pt, length: number, height: number): void {
    const p = this.to(top);
    const [long, tall] = [Math.round(length * this.scale), Math.round(height * this.scale)];
    this.piece((ink) => {
      for (let i = 1; i <= long; i++) {
        const t = i / long;
        const y0 = p[1] + Math.sin(t * 4.2 - this.s.wave * 1.2) * 1.7 * t + t * 2;
        const cut = t > 0.65 ? ((t - 0.65) / 0.35) * (tall / 2) : 0;
        const fold = Math.sin(t * 6.5 - this.s.wave * 1.2);
        for (let j = 0; j <= tall; j++) {
          if (cut && Math.abs(j - tall / 2) < cut) continue;
          const cross = Math.abs(j - tall / 2) < 1 || Math.abs(i - long * 0.32) < 1;
          const ch = j === 0 || j === tall ? 'H' : cross ? 'W' : fold > 0.45 ? 'V' : fold < -0.4 ? 'T' : 'U';
          ink.set(p[0] - i, y0 + j, ch);
        }
      }
    });
  }
}

function beam(ink: Ink, a: Pt, b: Pt, r: number, [lit, body, dark]: Tones, grain = true): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  // The side facing up and left is lit.
  const side = -uy * -1 + ux * -1 <= 0 ? 1 : -1;
  const pad = r + 1;
  for (let y = Math.floor(Math.min(a[1], b[1]) - pad); y <= Math.max(a[1], b[1]) + pad; y++)
    for (let x = Math.floor(Math.min(a[0], b[0]) - pad); x <= Math.max(a[0], b[0]) + pad; x++) {
      const [dx, dy] = [x - a[0], y - a[1]];
      const along = dx * ux + dy * uy;
      const across = (dy * ux - dx * uy) * side;
      if (along < -0.3 || along > len + 0.3 || Math.abs(across) > r) continue;
      let ch = across < -r * 0.35 ? lit : across > r * 0.4 ? dark : body;
      if (grain && r >= 2 && ch === body && Math.floor(along / 5 + across * 2) % 4 === 0) ch = dark;
      if (grain && (along < 1 || along > len - 1)) ch = across < 0 ? lit : body;
      ink.set(x, y, ch);
    }
}

export interface Engine {
  readonly unit: string;
  readonly size: { readonly w: number; readonly h: number };
  readonly anchor: { readonly x: number; readonly y: number };
  /** What it throws and what it is built like, for the faction looks. */
  readonly trim: 'trimTemplars' | 'gold';
  /** How far over it goes as it breaks, 1 by default: a low engine has less far to fall. */
  readonly fall?: number;
  /** How big it is built, 1 by default. Pixel art stamped on it keeps its size. */
  readonly scale?: number;
  readonly draw: (hand: Hand) => void;
  /** What is left of it on the ground, middle at `mid`. */
  readonly wreck: (hand: Hand) => void;
}

const REST: Stroke = { shot: 0, loaded: true, tilt: 0, dx: 0, sag: 0, roll: 0, wave: 0, glow: 0.3 };

/** The engine's sprite, drawn the first time it is shown. */
export function siege(e: Engine): SpriteDef {
  const floor = e.anchor.y - 2;
  const lazy = drawnOnce(1, e.size, e.anchor, () => {
    const badge = SIGNATURE_PARTS['sig_templar_badge'] as SpritePart;
    const parts = new Map<string, SpritePart>([
      ['bolt', { id: 'bolt', rows: BOLT }],
      [badge.id, badge],
    ]);
    const seen = new Map<string, SpritePlacement[]>();
    const lay = (h: Hand, id: string, mark: boolean): SpritePlacement[] => {
      const out: SpritePlacement[] = [];
      const add = (ink: Ink, name: string): void => {
        const cut = ink.toPart(name);
        if (!cut) return;
        parts.set(name, cut.part);
        out.push(at(name, cut.x, cut.y));
      };
      add(h.under, `${id}u`);
      if (mark) {
        const [x, y] = h.to(h.badge);
        out.push(at(badge.id, Math.round(x) - 4, Math.round(y) - 4));
      }
      add(h.over, `${id}o`);
      return out;
    };
    const pose = (p: Partial<Stroke> = {}): SpritePlacement[] => {
      const s = { ...REST, ...p };
      const key = JSON.stringify(s);
      let got = seen.get(key);
      if (!got) {
        const h = new Hand(e.size.w, e.size.h, floor, e.anchor.x, s, e.scale);
        e.draw(h);
        seen.set(key, (got = lay(h, `p${seen.size}`, true)));
      }
      return got;
    };
    const wreckHand = new Hand(e.size.w, e.size.h, floor, e.anchor.x, REST, e.scale);
    e.wreck(wreckHand);
    const wreck = lay(wreckHand, 'wreck', false);
    return { anims: animsOf(e, pose, wreck), parts: [...parts.values()] };
  });
  const faction = factionOf(e.unit);
  return {
    unit: e.unit,
    kit: {
      build: 'engine',
      weapon: 'none',
      offhand: null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'steel', legs: 'wood', garb: 'linen', trim: e.trim, headwear: null },
    },
    keys: { ...KEYS, ...signatureKeys(faction, SPRITE_RAMPS) },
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

function animsOf(
  e: Engine,
  pose: (p?: Partial<Stroke>) => SpritePlacement[],
  wreck: SpritePlacement[],
): Record<SpriteRole, SpriteAnim> {
  const rest = pose();
  const sway = (n: number, p: Partial<Stroke> = {}): SpritePlacement[] =>
    pose({ wave: n * 1.05, glow: 0.3 + 0.2 * Math.sin((n / 6) * Math.PI * 2), ...p });
  const empty = { loaded: false } as const;
  const { x, y } = e.anchor;
  const sparks = (n: number): SpritePlacement[] =>
    [-34, -14, 18, 36].map((dx, i) => at('bolt', x + dx, y - 24 - n * 7 - (i % 2) * 6));
  const throwing = (glow: number, fx: (n: number) => SpritePlacement[]): SpriteFrame[] => [
    frame([...pose({ glow }), ...fx(0)]),
    frame([...pose({ shot: -0.6, glow, wave: 0.5 }), ...fx(1)]),
    frame([...pose({ shot: -1, glow, tilt: -1, wave: 1 }), ...fx(2)], 2),
    frame([...pose({ shot: 0.55, tilt: 1, glow, wave: 1.6 }), ...fx(3)]),
    // The arm slams home and the whole engine kicks back and rocks to rest.
    frame([...pose({ ...empty, shot: 1, tilt: 3, dx: 1, glow, wave: 2.4 }), ...fx(4)]),
    frame(pose({ ...empty, shot: 0.9, tilt: -3, dx: -2, wave: 3 }), 2),
    frame(pose({ ...empty, shot: 0.95, tilt: 1.5, dx: 0, wave: 3.6 })),
    frame(pose({ ...empty, shot: 0.45, tilt: -0.6, wave: 4.2 }), 2),
    frame(rest),
  ];
  const hit = { tilt: -4, dx: -2 } as const;
  const fall = e.fall ?? 1;
  return {
    idle: anim(
      [0, 1, 2, 3, 4, 5].map((n) => frame(n === 0 ? rest : sway(n), 3)),
      true,
    ),
    run: anim(
      Array.from({ length: 8 }, (_, n) =>
        frame(pose({ roll: (n / 8) * (Math.PI / 4), wave: n * 0.79, tilt: n % 4 === 1 ? 0.6 : 0 })),
      ),
      true,
    ),
    attack: anim(
      throwing(0.5, () => []),
      false,
      4,
    ),
    cast: anim(throwing(1, sparks), false, 4),
    hit: anim(
      [
        frame(pose(hit), 1, true),
        frame(pose({ tilt: -5, dx: -3 })),
        frame(pose({ tilt: 2.5, dx: 1 })),
        frame(pose({ tilt: -1.5 })),
        frame(pose({ tilt: 0.8 })),
        frame(rest),
      ],
      false,
    ),
    guard: anim(
      [0, 1, 2, 3, 4, 5].map((n) => frame(n % 5 === 0 ? rest : pose({ sag: 1, wave: n }), 2)),
      false,
    ),
    death: anim(
      [
        frame(pose({ ...empty, ...hit }), 1, true),
        frame(pose({ ...empty, shot: 0.4, tilt: 7 * fall, dx: 2, sag: 2 * fall, wave: 2 })),
        frame(pose({ ...empty, shot: 0.7, tilt: 14 * fall, dx: 3, sag: 7 * fall, wave: 3, glow: 0 })),
        frame(pose({ ...empty, shot: 0.3, tilt: 22 * fall, dx: 4, sag: 16 * fall, wave: 4, glow: 0 })),
        frame(wreck.map((p) => ({ ...p, y: p.y - 1 }))),
        frame(wreck, 3),
      ],
      false,
    ),
    dodge: anim(
      [frame(rest), ...[-2, 2, -1, 1].map((tilt, n) => frame(pose({ tilt, wave: n }))), frame(rest)],
      false,
    ),
    victory: anim(
      [0, 1, 2, 3, 4, 5].map((n) =>
        frame(n === 0 ? rest : pose({ wave: n * 1.4, glow: 1, tilt: n % 2 ? -1 : 0 }), 2),
      ),
      false,
    ),
    stunned: anim(
      [2, 3, 2, 0, -1, 0].map((tilt, n) => frame(pose({ tilt, sag: 1, shot: 0.12, glow: 0, wave: n }), 3)),
      true,
    ),
  };
}

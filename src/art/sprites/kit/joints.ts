/**
 * What every body drawn from joints shares (specs 0131 and 0139): the pose, the bend of a limb, a weapon
 * turned to an angle, and the animations. A kit (`undead.ts`, `frostborn.ts`) draws one pose of its body;
 * `jointAnims` turns that into every animation the battle plays.
 */
import { anim, frame, scale2x } from '../build';
import type { SpriteAnim, SpriteDef, SpriteFrame, SpritePart, SpritePlacement, SpriteRole } from '../types';
import { stamped, weaponEnds, type Held, type Pt } from './ink';
import { finish, type Air, type RawAnim, type RawFrame } from './swing';
import { bowPart, curvedPart, isCurved, weaponPart, type CurvedKind, type WeaponKind } from './weapons';

/** The frame every jointed body is drawn on. */
export const W = 88;
export const H = 74;
/** The lowest drawn row; the outline sits under it, on the ground line. */
export const FLOOR = 70;
export const ANCHOR = { x: 26, y: 72 } as const;

export interface Pose {
  /** Body shift, and how far the hips sink. */
  readonly dx?: number;
  readonly sink?: number;
  /** Shoulders ahead of the hips. */
  readonly lean?: number;
  readonly head?: Pt;
  /** Near and far foot from where they stand. */
  readonly near?: Pt;
  readonly far?: Pt;
  /** The weapon hand and the other hand, from between the shoulders. */
  readonly main: Pt;
  readonly off?: Pt;
  readonly angle: number;
  readonly offAngle?: number;
  readonly drawn?: boolean;
  /** Where the hanging cloth is in its sway, and how hard it streams behind. */
  readonly wave?: number;
  readonly flow?: number;
  readonly gone?: number;
  /** The step of the run, 0 to 7: what a horse under the body gallops by. */
  readonly gait?: number;
  /** The weapon has left the hand. */
  readonly thrown?: boolean;
}

export interface Hold {
  readonly main: Pt;
  readonly off?: Pt;
  readonly angle: number;
  readonly offAngle?: number;
  readonly drawn?: boolean;
}
export type Beat = 'rest' | 'up' | 'fwd' | 'strike';

/** The pixel of a weapon furthest from the hand, on the side it points to. */
function tipOf(rows: readonly string[], grip: Pt, angle: number): Pt {
  const [ax, ay] = [Math.sin((angle * Math.PI) / 180), -Math.cos((angle * Math.PI) / 180)];
  let best: Pt = grip;
  let far = 0;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '.') continue;
      const [dx, dy] = [x - grip[0], y - grip[1]];
      const d = Math.hypot(dx, dy);
      if (dx * ax + dy * ay > d * 0.5 && d > far) {
        far = d;
        best = [x, y];
      }
    }
  });
  return best;
}

/** Weapons repeat their angles across frames and units, so each turn is drawn once. */
const turned = new Map<string, { part: SpritePart; grip: Pt }>();
export function weaponAt(
  kind: CurvedKind | WeaponKind | 'bow',
  angle: number,
  draw: Pt | null,
): { part: SpritePart; grip: Pt } {
  const id = `${kind}@${angle}${draw ? `:${draw.join(',')}` : ''}`;
  let w = turned.get(id);
  if (!w) {
    w =
      kind === 'bow'
        ? bowPart(34, angle, id, draw)
        : isCurved(kind)
          ? curvedPart(kind, angle, id)
          : weaponPart(kind, angle, id);
    turned.set(id, w);
    weaponEnds.set(w.part.rows, {
      grip: w.grip,
      tip: tipOf(w.part.rows, w.grip, kind === 'bow' ? angle + 90 : angle),
    });
  }
  return w;
}

/** The elbow or knee of a two-bone limb; `side` picks which way it bends. */
export function joint(a: Pt, b: Pt, upper: number, lower: number, side: 1 | -1): Pt {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.max(0.01, Math.hypot(dx, dy));
  const reach = Math.min(d, upper + lower - 0.01);
  const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along)) * side;
  return [a[0] + (dx / d) * along - (dy / d) * out, a[1] + (dy / d) * along + (dx / d) * out];
}

export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];

export const BOLT = ['..a..', '.aba.', 'abWba', '.aba.', '..a..'];

/** What a body must say of itself to be moved: how it holds its weapon, and how one pose of it is drawn. */
export interface Rig {
  readonly holds: Readonly<Record<Beat, Hold>>;
  /** `melee`: a blow. `shoot`: an arrow. `spell`: a bolt from the raised weapon. `throw`: the weapon itself. */
  readonly style: 'melee' | 'shoot' | 'spell' | 'throw';
  readonly hover: boolean;
  /** Both hands stay on the weapon, or the other hand carries something: that arm does not swing. */
  readonly armBusy: boolean;
  readonly shield: boolean;
  readonly draw: (p: Pose) => SpritePlacement[];
  /** The six frames of its death, from the reeling pose. */
  readonly fall: (reel: Partial<Pose>, pose: Posed) => SpriteFrame[];
}
export type Posed = (b: Beat, p?: Partial<Pose>) => SpritePlacement[];

/**
 * Every animation of a jointed body, on the same frame counts and timings for every kit. The body
 * may supply a part named `bolt`, whose colours its spells light up in (`swing.ts`).
 */
export function jointAnims(rig: Rig): Record<SpriteRole, RawAnim> {
  const { holds, hover, style } = rig;
  // Where the weapons of each drawn pose are, for the smears that follow them.
  const paths = new Map<SpritePlacement[], Held[]>();
  // A kit draws the same pose once and hands it out again: the weapons are remembered with it.
  const known = new Map<string, Held[]>();
  const pose: Posed = (b, p = {}) => {
    stamped.length = 0;
    const shape = { ...holds[b], ...p };
    const placed = rig.draw(shape);
    const key = JSON.stringify(shape);
    if (stamped.length || !known.has(key)) known.set(key, [...stamped]);
    paths.set(placed, known.get(key) ?? []);
    return placed;
  };
  /** Both hands moved together, from where a beat holds them. */
  const arms = (b: Beat, dx: number, dy: number): Partial<Pose> => {
    const { main, off } = holds[b];
    return { main: add(main, [dx, dy]), ...(off ? { off: add(off, [dx, dy]) } : {}) };
  };
  const lit = (parts: SpritePlacement[], air: readonly Air[], hold = 1): RawFrame => ({
    ...frame(parts, hold),
    air,
  });
  const track = (...at: SpritePlacement[][]): Held[][] => at.map((p) => paths.get(p) ?? []);

  const rest = pose('rest');
  const wide = { near: [-3, 0], far: [3, 0] } as const;
  const lunge = { near: [-6, 0], far: [6, 0] } as const;
  const crouch: Partial<Pose> = { sink: 2, ...wide };
  /** One turn of the hanging cloth, so a loop meets its own start. */
  const TURN = 5.236;

  // A breath: the body sinks, the hands and the head follow a beat later, and all rise the same way.
  const breath = hover ? [0, -1, -2, -3, -3, -2, -1, 0] : [0, 0, 1, 1, 1, 1, 0, 0];
  const idle = breath.map((sink, i) => {
    if (i === 0) return frame(rest, 2);
    const late = (breath[(i + 7) % 8] as number) - sink;
    return frame(
      pose('rest', {
        sink,
        wave: (i / 8) * TURN,
        ...arms('rest', 0, Math.sign(late)),
        head: [i > 2 && i < 7 ? 1 : 0, Math.sign(late)],
      }),
      2,
    );
  });

  // Eight steps: each foot planted and drawn back for half the cycle, lifted and swung for the rest.
  const step = (phase: number): Pt => {
    const t = (phase % 8) / 8;
    return t < 0.5 ? [9 - t * 36, 0] : [-9 + (t - 0.5) * 36, -Math.sin((t - 0.5) * Math.PI * 2) * 7];
  };
  const run = Array.from({ length: 8 }, (_, i): SpriteFrame => {
    const [nx, ny] = step(i);
    const [fx, fy] = step(i + 4);
    const swing = Math.sin((i / 8) * Math.PI * 2);
    // The body drops onto each foot and is thrown up off it; the head trails it.
    const bob = [1, 2, 1, -1][i % 4] as number;
    return frame(
      pose('rest', {
        dx: 1,
        lean: hover ? 5 : 4,
        sink: hover ? -1 + Math.round(swing) : bob,
        head: [1, i % 4 === 2 ? 1 : 0],
        near: [nx + 3, ny],
        far: [fx - 3, fy],
        wave: (i / 8) * TURN,
        gait: i,
        flow: hover ? 3 : 2.8,
        main: add(holds.rest.main, [Math.round(-swing * 2), i % 4 === 3 ? 1 : 0]),
        ...(!rig.armBusy
          ? {
              off: add(holds.rest.off ?? [-5, 13], [Math.round(swing * 4), -Math.round(Math.abs(swing) * 2)]),
            }
          : holds.rest.off
            ? { off: add(holds.rest.off, [Math.round(-swing * 2), i % 4 === 3 ? 1 : 0]) }
            : {}),
      }),
    );
  });

  // Every attack: a dip, the wind-up, a held coil, one tick of smear, the blow, its follow through.
  const ready = frame(pose('rest', { ...crouch, sink: 1, lean: 1 }));
  const shoot = (): RawFrame[] => {
    const loosed = pose('strike', { ...crouch, lean: -1 });
    return [
      frame(rest),
      frame(pose('up', { ...wide })),
      frame(pose('fwd', { ...crouch }), 2),
      frame(pose('fwd', { ...crouch, lean: -2, head: [-1, 0] })),
      lit(loosed, [{ kind: 'snap', path: track(loosed), size: 1 }]),
      lit(
        pose('strike', { ...crouch, dx: -1, lean: -3, head: [-1, 0], wave: 1 }),
        [{ kind: 'snap', path: track(loosed), size: 0.6 }],
        2,
      ),
      frame(pose('strike', { ...crouch, lean: -1, wave: 0.5 })),
      frame(pose('up', { ...wide })),
      frame(rest),
    ];
  };
  const swing = (): RawFrame[] => {
    const thrown = style === 'throw' ? { thrown: true } : {};
    const spell = style === 'spell';
    const coiled = pose('up', {
      ...wide,
      dx: -2,
      lean: spell ? -2 : -4,
      head: [-1, 0],
      wave: 1,
      sink: spell ? 0 : 1,
    });
    const over = pose('fwd', { ...lunge, dx: 1, sink: 1, lean: 4, head: [1, 0], flow: 2 });
    // The hands of a throw are empty at the blow: its smear follows the arm that was drawn holding.
    const landed = pose('strike', { ...lunge, dx: 3, sink: spell ? 2 : 3, lean: 5, flow: 2.5, ...thrown });
    const path = track(coiled, over, landed);
    const early = track(coiled, over);
    const tip = track(landed);
    const after = pose('strike', {
      ...lunge,
      dx: 3,
      sink: 4,
      lean: 6,
      head: [1, 1],
      flow: 1,
      ...arms('strike', 0, 1),
      ...thrown,
    });
    const blow: Air[] = spell
      ? [{ kind: 'flare', path: tip, size: 8 }]
      : style === 'throw'
        ? [{ kind: 'snap', path: early, size: 1 }]
        : [{ kind: 'arc', path, from: 0.35 }];
    const fading: Air[] = spell
      ? [{ kind: 'motes', path: tip, ring: 9, turn: 0.4 }]
      : style === 'throw'
        ? [{ kind: 'snap', path: early, size: 0.6 }]
        : [{ kind: 'arc', path, from: 0.7, thin: true }];
    return [
      ready,
      frame(pose('up', { ...crouch, dx: -1, lean: -1 })),
      spell ? lit(coiled, [{ kind: 'motes', path: track(coiled), ring: 9, turn: 0 }], 2) : frame(coiled, 2),
      lit(over, [{ kind: 'arc', path: early, from: 0, thin: spell }]),
      lit(landed, blow, 2),
      lit(after, fading, 2),
      frame(pose('strike', { ...crouch, dx: 2, lean: 3, ...arms('strike', -2, 1), ...thrown })),
      frame(pose('rest', { ...crouch, dx: 1, lean: 1, ...thrown })),
      frame(rest),
    ];
  };

  // Light gathers at the weapon's tip and bursts from it.
  const cast = (): RawFrame[] => {
    const spell = style === 'spell';
    const charged = (n: number, p: Partial<Pose>, hold: number): RawFrame => {
      const up = pose('up', { ...wide, sink: -1, wave: n, ...p });
      return lit(up, [{ kind: 'motes', path: track(up), ring: 17 - n * 5, turn: n * 0.7 }], hold);
    };
    const burst = pose(spell ? 'up' : 'strike', {
      ...(spell ? wide : lunge),
      sink: spell ? -1 : 2,
      lean: spell ? 1 : 4,
      head: [0, spell ? -1 : 0],
      wave: 4,
      flow: 1.5,
      ...(style === 'throw' ? { thrown: true } : {}),
    });
    const at = track(burst);
    return [
      frame(pose('rest', crouch)),
      charged(0, { sink: 0 }, 1),
      charged(1, {}, 2),
      charged(2, { head: [0, -1] }, 1),
      lit(
        burst,
        [
          { kind: 'flare', path: at, size: 11 },
          { kind: 'motes', path: at, ring: 11, turn: 0.2 },
        ],
        2,
      ),
      lit(
        pose(spell ? 'fwd' : 'strike', { ...wide, lean: 2, wave: 5 }),
        [{ kind: 'motes', path: at, ring: 18, turn: 0.5 }],
        2,
      ),
      frame(pose('rest', { ...crouch, wave: 1 })),
      frame(rest),
    ];
  };

  const { shield } = rig;
  const brace = (p: Partial<Pose>): SpritePlacement[] =>
    shield ? pose('rest', { ...p, off: [7, 4] }) : pose('fwd', p);
  const guard = [
    frame(pose('rest', crouch)),
    frame(brace({ ...crouch, dx: -1, sink: 3 })),
    frame(brace({ ...crouch, dx: -3, sink: 3, lean: -3, head: [-1, 1] }), 2),
    frame(brace({ ...crouch, dx: -2, lean: -1 }), 2),
    frame(pose('rest', { ...crouch, lean: 1 })),
    frame(rest),
  ];

  const reel: Partial<Pose> = { dx: -2, lean: -4, head: [-2, 1], ...arms('rest', 2, -1) };
  // Blown back, knees buckling, down: half a second from the blow to the ground (spec 0167).
  const swift = (f: SpriteFrame, i: number): SpriteFrame => {
    const { hold: _, flash: __, ...rest } = f;
    return { ...rest, ...(i === 0 ? { flash: true } : i === 5 ? { hold: 3 } : {}) };
  };
  return {
    idle: anim(idle, true),
    run: anim(run, true),
    attack: {
      ...anim(style === 'shoot' ? shoot() : swing(), false, 4),
      ...(style === 'melee' ? {} : { shot: style === 'spell' ? 'tip' : 'grip' }),
    },
    cast: anim(cast(), false, 4),
    hit: anim(
      [
        frame(pose('rest', reel), 1, true),
        frame(pose('rest', { ...reel, ...wide, sink: 2, lean: -5, head: [-3, 2] })),
        frame(pose('rest', { ...crouch, dx: -2, lean: -3, head: [-1, 1] })),
        frame(pose('rest', { ...crouch, dx: -1, lean: -1 })),
        frame(pose('rest', { sink: 1, lean: 1 })),
        frame(rest),
      ],
      false,
    ),
    guard: anim(guard, false),
    death: { ...anim(rig.fall(reel, pose).map(swift), false), topples: true },
    dodge: anim(
      [
        frame(pose('rest', { ...crouch, sink: 3, lean: 1 })),
        frame(pose('rest', { ...wide, dx: -3, lean: -3, flow: -1 })),
        frame(pose('rest', { dx: -4, sink: -1, near: [3, -5], far: [0, -4], lean: -3, flow: -2 })),
        frame(pose('rest', { ...crouch, dx: -3, sink: 4, lean: 1, head: [0, 1] })),
        frame(pose('rest', { ...crouch, dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    victory: anim(
      [
        frame(rest),
        frame(pose('rest', { ...crouch, sink: 3, lean: 1, head: [0, 1] })),
        frame(pose('up', { sink: -1, near: [-2, -4], far: [2, -3], head: [0, -1], wave: 1, flow: 1 }), 2),
        frame(pose('up', { ...crouch, sink: 3, wave: 2, head: [0, 1] })),
        frame(pose('up', { ...wide, wave: 3 }), 2),
        frame(pose('up', { ...wide, sink: 1, wave: 4, ...arms('up', 0, 1) }), 2),
        frame(pose('up', { ...wide, wave: 5, head: [0, -1] }), 3),
      ],
      false,
    ),
    // The head rolls round and the body follows it.
    stunned: anim(
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const dx = Math.round(Math.cos(a - 0.8));
        return frame(
          pose('rest', {
            ...crouch,
            dx,
            lean: Math.round(Math.cos(a) * 2),
            head: [Math.round(Math.cos(a) * 2), 1 + Math.round(Math.sin(a))],
            wave: (i / 8) * TURN,
            ...arms('rest', 0, i % 4 === 1 ? 1 : 0),
          }),
          2,
        );
      }),
      true,
    ),
  };
}

/**
 * Every animation of a thing stuck in the ground (a standard, a totem): it stirs, shudders when hit and falls,
 * and never moves or strikes. `upright` draws step `n` (0 to 5) of its stirring, leaning by `tilt`.
 */
export function plantedAnims(
  upright: (n: number, tilt?: number) => SpritePlacement[],
  down: SpritePlacement[],
): Record<SpriteRole, SpriteAnim> {
  const steps = [0, 1, 2, 3, 4, 5];
  const slow = steps.map((n) => frame(upright(n), 3));
  const quick = steps.map((n) => frame(upright(n)));
  const idle = anim(slow, true);
  const once = anim(slow, false);
  const act = anim(quick, false, 2);
  return {
    idle,
    run: idle,
    attack: act,
    cast: act,
    hit: anim(
      [
        frame(upright(2, -3), 1, true),
        frame(upright(2, -3), 2),
        frame(upright(3, 2)),
        frame(upright(4, -1)),
        frame(upright(5)),
        frame(upright(0)),
      ],
      false,
    ),
    guard: once,
    death: anim(
      [
        frame(upright(2, -3), 1, true),
        frame(upright(3, 5)),
        frame(upright(4, 12)),
        frame(down.map((p) => ({ ...p, y: p.y - 1 }))),
        frame(down),
        frame(down, 3),
      ],
      false,
    ),
    dodge: once,
    victory: once,
    stunned: idle,
  };
}

type Drawn = Pick<SpriteDef, 'parts' | 'anims'>;

/** A sprite drawn from joints the first time it is shown, at `scale` times its size (2 for a boss). */
export function drawnOnce(
  scale: 1 | 2,
  size: SpriteDef['size'],
  anchor: SpriteDef['anchor'],
  draw: () => Drawn,
): Pick<SpriteDef, 'parts' | 'anims' | 'size' | 'anchor'> {
  let drawn: Drawn | undefined;
  const get = (): Drawn => {
    if (drawn) return drawn;
    const { parts, anims } = draw();
    const big =
      scale === 1
        ? { parts, anims }
        : {
            parts: parts.map(scale2x),
            anims: Object.fromEntries(
              Object.entries(anims).map(([role, a]) => [
                role,
                {
                  ...a,
                  frames: a.frames.map((f) => ({
                    ...f,
                    // One pixel lower: the outline stays one pixel thick, so the feet would hang over the ground.
                    parts: f.parts.map((p) => ({ ...p, x: p.x * 2, y: p.y * 2 + 1 })),
                  })),
                },
              ]),
            ) as unknown as SpriteDef['anims'],
          };
    drawn = finish(big.parts, big.anims, {
      w: size.w * scale,
      h: size.h * scale,
      anchor: { x: anchor.x * scale, y: anchor.y * scale },
      scale,
    });
    return drawn;
  };
  return {
    get parts() {
      return get().parts;
    },
    get anims() {
      return get().anims;
    },
    size: { w: size.w * scale, h: size.h * scale },
    anchor: { x: anchor.x * scale, y: anchor.y * scale },
  };
}

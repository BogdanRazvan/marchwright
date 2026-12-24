/**
 * What every body drawn from joints shares (specs 0131 and 0139): the pose, the bend of a limb, a weapon
 * turned to an angle, and the animations. A kit (`undead.ts`, `frostborn.ts`) draws one pose of its body;
 * `jointAnims` turns that into every animation the battle plays.
 */
import { anim, at, frame, scale2x } from '../build';
import type { SpriteAnim, SpriteDef, SpriteFrame, SpritePart, SpritePlacement, SpriteRole } from '../types';
import type { Pt } from './ink';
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
  readonly fx?: readonly SpritePlacement[];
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
export const SLASH = [
  'WW....',
  '..WW..',
  '...WW.',
  '....WW',
  '....WW',
  '....WW',
  '...WW.',
  '..WW..',
  'WW....',
];
export const ARROW = ['..........k.', 'mk.kkkkkkkkk', '..........k.'];

/** What a body must say of itself to be moved: how it holds its weapon, and how one pose of it is drawn. */
export interface Rig {
  readonly holds: Readonly<Record<Beat, Hold>>;
  /** `melee`: a blow. `shoot`: an arrow. `spell`: a bolt from the raised weapon. `throw`: the weapon itself. */
  readonly style: 'melee' | 'shoot' | 'spell' | 'throw';
  readonly hover: boolean;
  /** Both hands stay on the weapon, or the other hand carries something: that arm does not swing. */
  readonly armBusy: boolean;
  readonly shield: boolean;
  /** Where the arc of a blow lands: just past the weapon's reach. */
  readonly slashX: number;
  readonly draw: (p: Pose) => SpritePlacement[];
  /** The six frames of its death, from the reeling pose. */
  readonly fall: (reel: Partial<Pose>, pose: Posed) => SpriteFrame[];
}
export type Posed = (b: Beat, p?: Partial<Pose>) => SpritePlacement[];

/**
 * Every animation of a jointed body, on the same frame counts and timings as the humanoid kit. The body
 * supplies parts named `bolt`, `slash` and `arrow` for the effects.
 */
export function jointAnims(rig: Rig): Record<SpriteRole, SpriteAnim> {
  const { holds, hover, style } = rig;
  const pose: Posed = (b, p = {}) => rig.draw({ ...holds[b], ...p });
  const rest = pose('rest');
  const wide = { near: [-3, 0], far: [3, 0] } as const;
  const lunge = { near: [-6, 0], far: [6, 0] } as const;
  const crouch: Partial<Pose> = { sink: 2, ...wide };

  const idle = hover
    ? [0, 1, 2, 3, 4, 5].map((i) =>
        frame(
          i === 0 ? rest : pose('rest', { sink: [0, -1, -2, -2, -2, -1][i] as number, wave: i * 1.05 }),
          3,
        ),
      )
    : [
        frame(rest, 3),
        frame(pose('rest', { wave: 0.8 }), 2),
        frame(pose('rest', { sink: 1, wave: 1.6, head: [0, 0] }), 3),
        frame(pose('rest', { sink: 1, wave: 2.4, head: [1, 0] }), 3),
        frame(pose('rest', { sink: 1, wave: 1.6 }), 2),
        frame(pose('rest', { wave: 0.8 }), 2),
      ];

  // Eight steps: each foot planted and drawn back for half the cycle, lifted and swung for the rest.
  const step = (phase: number): Pt => {
    const t = (phase % 8) / 8;
    return t < 0.5 ? [8 - t * 32, 0] : [-8 + (t - 0.5) * 32, -Math.sin((t - 0.5) * Math.PI * 2) * 6];
  };
  const run = Array.from({ length: 8 }, (_, i): SpriteFrame => {
    const [nx, ny] = step(i);
    const [fx, fy] = step(i + 4);
    const swing = Math.sin((i / 8) * Math.PI * 2);
    return frame(
      pose('rest', {
        dx: 1,
        lean: hover ? 5 : 3,
        sink: hover ? -1 + Math.round(swing) : i % 4 === 1 ? 2 : i % 4 === 3 ? 0 : 1,
        near: [nx + 3, ny],
        far: [fx - 3, fy],
        wave: i * 0.79,
        gait: i,
        flow: hover ? 3 : 2.5,
        main: add(holds.rest.main, [Math.round(-swing), 0]),
        ...(!rig.armBusy
          ? { off: add(holds.rest.off ?? [-5, 13], [Math.round(swing * 3), -Math.round(Math.abs(swing))]) }
          : {}),
      }),
    );
  });

  const slash = [at('slash', rig.slashX, 46)];
  const shot = [at('arrow', 58, 40)];
  // A thrown weapon in the air: the body's own `flight` part.
  const flight = style === 'throw' ? [at('flight', 60, 38)] : [];
  const bolt = (x: number, y: number): SpritePlacement[] => [at('bolt', x, y)];
  const attack: SpriteFrame[] =
    style === 'shoot'
      ? [
          frame(rest),
          frame(pose('up', { ...wide })),
          frame(pose('fwd', { ...crouch }), 2),
          frame(pose('fwd', { ...crouch, lean: -1, head: [0, 0] }), 2),
          frame(pose('strike', { ...crouch, lean: -1, fx: shot }), 2),
          frame(pose('strike', { ...crouch, lean: -1 })),
          frame(pose('up', { ...wide })),
          frame(rest, 2),
        ]
      : style === 'throw'
        ? [
            frame(rest),
            frame(pose('up', { ...wide, dx: -1, lean: -1 })),
            frame(pose('up', { ...wide, dx: -2, lean: -3, head: [-1, 0], wave: 1 }), 2),
            frame(pose('fwd', { ...lunge, dx: 1, lean: 2, flow: 1.5 })),
            frame(
              pose('strike', { ...lunge, dx: 3, sink: 2, lean: 4, flow: 2, thrown: true, fx: flight }),
              2,
            ),
            frame(pose('strike', { ...lunge, dx: 2, sink: 2, lean: 3, flow: 1, thrown: true }), 2),
            frame(pose('rest', { ...crouch, dx: 1, lean: 1, thrown: true })),
            frame(rest, 2),
          ]
        : style === 'spell'
          ? [
              frame(rest),
              frame(pose('up', { lean: -1, wave: 1 })),
              frame(pose('up', { lean: -2, wave: 2, fx: bolt(37, 6) }), 2),
              frame(pose('fwd', { ...wide, dx: 1, lean: 2, flow: 1 })),
              frame(pose('strike', { ...lunge, dx: 2, sink: 1, lean: 3, flow: 1.5, fx: bolt(68, 40) }), 2),
              frame(pose('strike', { ...lunge, dx: 2, sink: 1, lean: 3 })),
              frame(pose('fwd', { ...wide, dx: 1 })),
              frame(rest, 2),
            ]
          : [
              frame(rest),
              frame(pose('up', { ...crouch, dx: -1, lean: -1 })),
              frame(pose('up', { ...wide, dx: -2, lean: -3, head: [-1, 0], wave: 1 }), 2),
              frame(pose('fwd', { ...wide, dx: 1, lean: 3, flow: 1.5 })),
              frame(pose('strike', { ...lunge, dx: 3, sink: 3, lean: 4, flow: 2, fx: slash }), 2),
              frame(pose('strike', { ...lunge, dx: 2, sink: 3, lean: 4, flow: 1 }), 2),
              frame(pose('rest', { ...crouch, dx: 1, lean: 1 })),
              frame(rest, 2),
            ];

  // Soul fire gathers and rises, then leaves with the blow or the spell.
  const rise = (n: number): SpritePlacement[] =>
    [4, 11, 46].map((x, i) => at('bolt', x, 60 - n * 7 - (i % 2) * 6));
  const cast: SpriteFrame[] = [
    frame(pose('rest', crouch)),
    frame(pose('up', { ...wide, wave: 1, fx: rise(0) })),
    frame(pose('up', { ...wide, sink: -1, wave: 2, fx: rise(1) })),
    frame(pose('up', { ...wide, sink: -1, wave: 3, head: [0, -1], fx: rise(2) }), 2),
    frame(
      pose(style === 'spell' ? 'up' : 'strike', {
        ...(style === 'spell' ? wide : lunge),
        sink: style === 'spell' ? -1 : 2,
        lean: style === 'spell' ? 0 : 3,
        wave: 4,
        ...(style === 'throw' ? { thrown: true } : {}),
        fx: [
          ...rise(3),
          ...(style === 'melee'
            ? slash
            : style === 'shoot'
              ? shot
              : style === 'throw'
                ? flight
                : bolt(37, 6)),
        ],
      }),
      2,
    ),
    frame(pose(style === 'spell' ? 'fwd' : 'strike', { ...wide, lean: 1, wave: 5, fx: rise(4) }), 2),
    frame(pose('rest', { ...crouch, wave: 1 })),
    frame(rest, 2),
  ];

  const { shield } = rig;
  const brace = (p: Partial<Pose>): SpritePlacement[] =>
    shield ? pose('rest', { ...p, off: [7, 4] }) : pose('fwd', p);
  const guard = [
    frame(pose('rest', crouch)),
    frame(brace({ ...crouch, dx: -1 })),
    frame(brace({ ...crouch, dx: -2, lean: -1 }), 2),
    frame(brace({ ...crouch, dx: -3, lean: -2 }), 2),
    frame(brace({ ...crouch, dx: -2, lean: -1 }), 2),
    frame(pose('rest', crouch)),
  ];

  const reel: Partial<Pose> = { dx: -2, lean: -3, head: [-2, 1] };
  return {
    idle: anim(idle, true),
    run: anim(run, true),
    attack: anim(attack, false, 4),
    cast: anim(cast, false, 4),
    hit: anim(
      [
        frame(pose('rest', reel), 1, true),
        frame(pose('rest', reel)),
        frame(pose('rest', { ...crouch, dx: -2, lean: -2, head: [-1, 0] }), 2),
        frame(pose('rest', { ...crouch, dx: -1, lean: -1 })),
        frame(pose('rest', { dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    guard: anim(guard, false),
    death: anim(rig.fall(reel, pose), false),
    dodge: anim(
      [
        frame(pose('rest', crouch)),
        frame(pose('rest', { ...crouch, dx: -2, lean: -2 })),
        frame(pose('rest', { dx: -4, sink: -2, near: [2, -4], far: [-1, -3], lean: -2, flow: -1 })),
        frame(pose('rest', { ...crouch, dx: -3 })),
        frame(pose('rest', { ...crouch, dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    victory: anim(
      [
        frame(rest),
        frame(pose('rest', crouch)),
        frame(pose('up', { wave: 1 }), 2),
        frame(pose('up', { sink: -1, head: [0, -1], wave: 2 }), 2),
        frame(pose('up', { wave: 3 }), 2),
        frame(pose('up', { sink: -1, head: [0, -1], wave: 4 }), 3),
      ],
      false,
    ),
    stunned: anim(
      (
        [
          [0, 1, 1],
          [-1, 0, 2],
          [-1, -1, 1],
          [0, 0, 2],
          [1, 1, 1],
          [1, 0, 2],
        ] as const
      ).map(([dx, hx, hy], i) =>
        frame(pose('rest', { ...crouch, dx, lean: hx, head: [hx, hy], wave: i }), 3),
      ),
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
        frame(upright(2, -3)),
        frame(upright(3, 4)),
        frame(upright(4, 8), 2),
        frame(down, 2),
        frame(down, 3),
        frame(down, 4),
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
    drawn =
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

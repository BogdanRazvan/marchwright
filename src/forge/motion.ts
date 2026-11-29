/**
 * The forge's animations (spec 0024), keyed by hand: for each fighting stance, a pose for every
 * moment of each move. A pose turns bones from rest (radians, x then y then z, in the parent's
 * frame) and can shift the hips (`at`) or the whole figure (`root`, `lift`). Conventions, since
 * every bone rests unturned: a hanging limb swings forward with negative x; the spine leans forward
 * with positive x; a knee bends with positive x on the shin; the left arm lifts out with positive z,
 * the right with negative z; positive y turns toward the figure's left. Pure data.
 */
import type { Clips } from '../art/look3d';
import type { Bone } from './rig';
import type { V3 } from './sdf';

export type Pose = Partial<Record<Bone, V3>> & {
  /** Hips offset (metres). */
  readonly at?: V3;
  /** The whole figure's offset (metres), for falls. */
  readonly lift?: V3;
};

export interface Key {
  readonly t: number;
  readonly pose: Pose;
}

export interface Motion {
  readonly keys: readonly Key[];
  readonly loop: boolean;
}

export type Job = keyof Clips;
export type Stance = 'blade' | 'heavy' | 'pole' | 'caster' | 'archer' | 'gunner' | 'fist';

/** How a unit fights, from what it holds. */
export function stanceOf(props: readonly string[]): Stance {
  const has = (re: RegExp): boolean => props.some((p) => re.test(p));
  if (has(/Crossbow/)) return 'gunner';
  if (has(/^Bow$|Longbow|_Bow/)) return 'archer';
  if (has(/Staff|Wand|Spellbook|Tome/)) return 'caster';
  if (has(/Spear|Halberd|Pike/)) return 'pole';
  if (has(/2H_/)) return 'heavy';
  if (has(/Sword|Axe|Mace|Hammer|Knife|Dagger/)) return 'blade';
  return 'fist';
}

/** Add poses: each bone's turns summed, offsets summed. */
export function merge(...poses: readonly Pose[]): Pose {
  const out: Record<string, V3> = {};
  for (const p of poses)
    for (const [k, v] of Object.entries<V3>(p)) {
      const cur = out[k] ?? [0, 0, 0];
      out[k] = [cur[0] + v[0], cur[1] + v[1], cur[2] + v[2]];
    }
  return out;
}

/** A pose mirrored left to right (for the other side's dodge, the other leg's stride). */
export function mirror(p: Pose): Pose {
  const out: Record<string, V3> = {};
  for (const [k, v] of Object.entries<V3>(p)) {
    const other = k.endsWith('_l') ? `${k.slice(0, -2)}_r` : k.endsWith('_r') ? `${k.slice(0, -2)}_l` : k;
    out[other] = k === 'at' || k === 'lift' ? [-v[0], v[1], v[2]] : [v[0], -v[1], -v[2]];
  }
  return out;
}

const legs: Pose = {
  at: [0, -0.03, 0],
  // The arms rest out in an A pose; standing, they hang closer to the body.
  upperarm_l: [0, 0, -0.42],
  upperarm_r: [0, 0, 0.42],
  thigh_l: [-0.18, 0, 0.04],
  shin_l: [0.3, 0, 0],
  foot_l: [-0.12, 0, 0],
  thigh_r: [0.08, 0, -0.04],
  shin_r: [0.24, 0, 0],
  foot_r: [-0.14, 0, 0],
};

/** Each stance's guard: how it stands, weapon ready. */
export function stand(stance: Stance, shield: boolean): Pose {
  const off: Pose = shield
    ? { upperarm_l: [-0.55, 0, 0.2], forearm_l: [-0.95, 0, -0.5] }
    : { upperarm_l: [-0.12, 0, 0.16], forearm_l: [-0.4, 0, 0] };
  switch (stance) {
    case 'blade':
      return merge(legs, off, {
        spine: [0.04, 0.2, 0],
        chest: [0.05, 0, 0],
        upperarm_r: [-0.35, 0, -0.2],
        forearm_r: [-1.15, 0, 0],
        hand_r: [0.12, 0, 0],
      });
    case 'heavy':
      return merge(legs, {
        spine: [0.06, 0.32, 0],
        upperarm_r: [-0.55, 0, -0.08],
        forearm_r: [-1.25, 0, 0.45],
        upperarm_l: [-0.75, 0, 0.12],
        forearm_l: [-1.05, 0, -0.55],
      });
    case 'pole':
      return merge(legs, off, {
        spine: [0.04, 0.15, 0],
        upperarm_r: [-0.3, 0, -0.18],
        forearm_r: [-1.3, 0, 0],
      });
    case 'caster':
      return merge(legs, {
        spine: [0.02, 0.1, 0],
        upperarm_r: [-0.25, 0, -0.14],
        forearm_r: [-1.25, 0, 0],
        upperarm_l: [-0.3, 0, 0.14],
        forearm_l: [-0.95, 0, -0.25],
      });
    case 'archer':
      return merge(legs, {
        spine: [0.02, 0.1, 0],
        upperarm_l: [-0.25, 0, 0.14],
        forearm_l: [-0.6, 0, 0],
        upperarm_r: [-0.1, 0, -0.14],
        forearm_r: [-0.35, 0, 0],
      });
    case 'gunner':
      return merge(legs, {
        upperarm_r: [-0.5, 0, -0.1],
        forearm_r: [-1.0, 0, 0.3],
        upperarm_l: [-0.6, 0, 0.1],
        forearm_l: [-1.1, 0, -0.4],
      });
    case 'fist':
      return merge(legs, {
        spine: [0.06, 0.2, 0],
        upperarm_r: [-0.35, 0, -0.25],
        forearm_r: [-1.7, 0, 0.2],
        upperarm_l: [-0.45, 0, 0.25],
        forearm_l: [-1.75, 0, -0.2],
      });
  }
}

/** The swing of each attack, over the stance's guard. Three per stance. */
function attacks(stance: Stance, base: Pose): readonly Motion[] {
  const k = (t: number, ...p: readonly Pose[]): Key => ({ t, pose: merge(base, ...p) });
  const lunge: Pose = {
    at: [0, -0.06, 0.08],
    thigh_l: [-0.35, 0, 0],
    shin_l: [0.2, 0, 0],
    thigh_r: [0.25, 0, 0],
  };
  const once = (...keys: readonly Key[]): Motion => ({ keys, loop: false });
  switch (stance) {
    case 'blade':
    case 'fist':
    case 'pole': {
      const right = stance === 'fist' ? 1 : 1.25;
      return [
        // Overhead chop.
        once(
          k(0),
          k(0.26, { spine: [-0.12, -0.35, 0], upperarm_r: [-2.0 * right, 0, -0.15], forearm_r: [0.2, 0, 0] }),
          k(0.42, lunge, {
            spine: [0.3, 0.3, 0],
            upperarm_r: [-0.65, 0, 0.1],
            forearm_r: [1.0, 0, 0],
            hand_r: [0.35, 0, 0],
          }),
          k(0.8),
        ),
        // Sweeping slash.
        once(
          k(0),
          k(0.28, { spine: [0, -0.7, 0], upperarm_r: [-0.9, -0.4, -0.9], forearm_r: [0.5, 0, 0] }),
          k(0.44, lunge, { spine: [0.15, 0.75, 0], upperarm_r: [-1.0, 0.7, 0.05], forearm_r: [0.8, 0, 0] }),
          k(0.85),
        ),
        // Thrust.
        once(
          k(0),
          k(0.25, { spine: [0, -0.4, 0], upperarm_r: [0.15, 0, -0.1], forearm_r: [-0.6, 0, 0] }),
          k(0.4, lunge, {
            at: [0, 0, 0.06],
            spine: [0.2, 0.25, 0],
            upperarm_r: [-1.15, 0, 0.12],
            forearm_r: [1.05, 0, 0],
            hand_r: [1.1, 0, 0],
          }),
          k(0.75),
        ),
      ];
    }
    case 'heavy': {
      const both = (x: number): Pose => ({ upperarm_r: [x, 0, 0], upperarm_l: [x, 0, 0] });
      return [
        once(
          k(0),
          k(0.4, both(-1.6), { spine: [-0.2, -0.2, 0] }),
          k(0.58, lunge, both(0.5), { spine: [0.45, 0.2, 0], at: [0, -0.12, 0.1] }),
          k(1.05),
        ),
        once(
          k(0),
          k(0.38, { spine: [0, -0.9, 0] }, both(-0.5)),
          k(0.56, lunge, { spine: [0.2, 0.9, 0] }, both(-0.2)),
          k(1.0),
        ),
        once(
          k(0),
          k(0.35, both(-1.2), { spine: [-0.15, 0, 0] }),
          k(0.55, lunge, both(0.35), { spine: [0.5, 0, 0], at: [0, -0.14, 0.06] }),
          k(1.0),
        ),
      ];
    }
    case 'caster': {
      const cast = once(
        k(0),
        k(0.3, {
          spine: [-0.15, 0, 0],
          upperarm_r: [-0.9, 0, -0.1],
          upperarm_l: [-1.6, 0, 0.3],
          forearm_l: [0.3, 0, 0],
        }),
        k(0.5, lunge, {
          spine: [0.2, 0.1, 0],
          upperarm_r: [-0.3, 0, 0],
          upperarm_l: [-1.2, 0, -0.1],
          forearm_l: [0.95, 0, 0.25],
        }),
        k(0.95),
      );
      const strike = once(
        k(0),
        k(0.3, { upperarm_r: [-1.6, 0, 0.1], spine: [-0.1, -0.2, 0] }),
        k(0.48, lunge, { upperarm_r: [-0.4, 0, 0.1], forearm_r: [0.6, 0, 0], spine: [0.25, 0.2, 0] }),
        k(0.85),
      );
      return [cast, strike, cast];
    }
    case 'archer': {
      const shot = once(
        k(0),
        k(0.3, {
          spine: [0, -0.55, 0],
          upperarm_l: [-1.3, 0.3, -0.1],
          forearm_l: [0.6, 0, 0],
          upperarm_r: [-1.35, 0, -0.35],
          forearm_r: [-1.9, 0, 0.3],
        }),
        k(0.55, {
          spine: [0, -0.55, 0],
          upperarm_l: [-1.3, 0.3, -0.1],
          forearm_l: [0.6, 0, 0],
          upperarm_r: [-1.3, 0, -0.75],
          forearm_r: [-2.2, 0, 0.3],
        }),
        k(0.62, {
          spine: [0, -0.5, 0],
          upperarm_l: [-1.3, 0.3, -0.1],
          forearm_l: [0.6, 0, 0],
          upperarm_r: [-1.1, 0, -0.95],
          forearm_r: [-0.6, 0, 0],
        }),
        k(0.95),
      );
      return [shot, shot, shot];
    }
    case 'gunner': {
      const shot = once(
        k(0),
        k(0.25, {
          upperarm_r: [-0.9, 0, 0.1],
          upperarm_l: [-0.85, 0, -0.1],
          forearm_l: [0.5, 0, 0],
          forearm_r: [0.45, 0, 0],
        }),
        k(0.33, {
          spine: [-0.12, 0, 0],
          upperarm_r: [-1.05, 0, 0.1],
          upperarm_l: [-1.0, 0, -0.1],
          forearm_l: [0.5, 0, 0],
          forearm_r: [0.45, 0, 0],
        }),
        k(0.8),
      );
      return [shot, shot, shot];
    }
  }
}

/** Every move for a stance. */
export function motionsFor(stance: Stance, shield: boolean): Record<Job, Motion> {
  const base = stand(stance, shield);
  const k = (t: number, ...p: readonly Pose[]): Key => ({ t, pose: merge(base, ...p) });
  const loop = (...keys: readonly Key[]): Motion => ({ keys, loop: true });
  const once = (...keys: readonly Key[]): Motion => ({ keys, loop: false });
  const [a1, a2, a3] = attacks(stance, base);
  // Running: two strides, arms swinging against the legs.
  const stride: Pose = {
    at: [0, -0.02, 0],
    spine: [0.18, 0, 0],
    thigh_l: [-0.85, 0, 0],
    shin_l: [0.3, 0, 0],
    foot_l: [0.1, 0, 0],
    thigh_r: [0.55, 0, 0],
    shin_r: [0.8, 0, 0],
    foot_r: [0.3, 0, 0],
    upperarm_l: [0.35, 0, 0],
    upperarm_r: [-0.35, 0, 0],
  };
  const pass: Pose = {
    at: [0, 0.04, 0],
    spine: [0.18, 0, 0],
    thigh_l: [0.1, 0, 0],
    shin_l: [0.4, 0, 0],
    thigh_r: [-0.4, 0, 0],
    shin_r: [1.5, 0, 0],
  };
  const run = (p: Pose): Pose =>
    merge(
      stand(stance, shield),
      {
        thigh_l: [0.18, 0, -0.04],
        shin_l: [-0.3, 0, 0],
        thigh_r: [-0.08, 0, 0.04],
        shin_r: [-0.24, 0, 0],
        at: [0, 0.03, 0],
      },
      p,
    );
  const runFlip = (p: Pose): Pose => {
    const m = mirror(p);
    // Arms keep their stance pose; only the swing mirrors.
    return {
      ...m,
      upperarm_l: p.upperarm_r ? [-(p.upperarm_r[0] ?? 0), 0, 0] : [0, 0, 0],
      upperarm_r: p.upperarm_l ? [-(p.upperarm_l[0] ?? 0), 0, 0] : [0, 0, 0],
    };
  };
  const breathe: Pose = {
    chest: [-0.035, 0, 0],
    at: [0, 0.006, 0],
    upperarm_l: [0, 0, 0.03],
    upperarm_r: [0, 0, -0.03],
  };
  const fall = (dir: 1 | -1): Motion =>
    once(
      k(0),
      k(0.22, {
        spine: [-0.35 * dir, 0, 0],
        head: [-0.4 * dir, 0, 0],
        upperarm_l: [-0.6, 0, 0.6],
        upperarm_r: [-0.6, 0, -0.6],
        at: [0, -0.1, -0.05 * dir],
        thigh_l: [-0.3, 0, 0],
        shin_l: [0.7, 0, 0],
        thigh_r: [-0.3, 0, 0],
        shin_r: [0.7, 0, 0],
      }),
      {
        t: 0.65,
        pose: merge(base, {
          root: [-0.95 * dir, 0, 0],
          lift: [0, 0.06, 0],
          spine: [-0.2 * dir, 0, 0],
          thigh_l: [-0.4, 0, 0],
          shin_l: [0.6, 0, 0],
          thigh_r: [-0.2, 0, 0],
          shin_r: [0.4, 0, 0],
          upperarm_l: [-0.2, 0, 1.0],
          upperarm_r: [-0.2, 0, -1.0],
        }),
      },
      {
        t: 1.05,
        pose: {
          root: [-1.5 * dir, 0, 0],
          lift: [0, 0.12, 0],
          head: [0, 0.5, 0],
          spine: [0, 0.1, 0],
          thigh_l: [-0.15, 0, 0.12],
          shin_l: [0.25, 0, 0],
          thigh_r: [-0.05, 0, -0.1],
          shin_r: [0.15, 0, 0],
          upperarm_l: [0, 0, 1.2],
          forearm_l: [-0.3, 0, 0],
          upperarm_r: [-0.3, 0, -1.0],
          forearm_r: [-0.5, 0, 0],
        },
      },
    );
  const side = (s: 1 | -1): Motion => {
    const lean: Pose = {
      at: [0.2, -0.07, 0],
      spine: [0, 0, -0.25],
      thigh_l: [-0.1, 0, 0.35],
      shin_l: [0.3, 0, 0],
      thigh_r: [0.05, 0, 0.15],
      shin_r: [0.5, 0, 0],
    };
    return once(k(0), k(0.2, s > 0 ? lean : mirror(lean)), k(0.5));
  };
  const flinch = (s: number): Motion =>
    once(
      k(0),
      k(0.1 * s + 0.02, {
        spine: [-0.25 * s, 0.1, 0],
        chest: [-0.18 * s, 0, 0],
        head: [-0.35 * s, 0.2, 0],
        at: [0, -0.03 * s, -0.06 * s],
        upperarm_l: [-0.3, 0, 0.3],
        upperarm_r: [-0.2, 0, -0.3],
      }),
      k(0.42 * s),
    );
  return {
    idle: loop(k(0), k(1.1, breathe), k(2.2)),
    run: loop(
      { t: 0, pose: run(stride) },
      { t: 0.17, pose: run(pass) },
      { t: 0.34, pose: run(runFlip(stride)) },
      { t: 0.51, pose: run(mirror(pass)) },
      { t: 0.68, pose: run(stride) },
    ),
    attack: a1 ?? once(k(0), k(0.8)),
    attack2: a2 ?? once(k(0), k(0.8)),
    attack3: a3 ?? once(k(0), k(0.8)),
    cast: once(
      k(0),
      k(0.35, {
        spine: [-0.2, 0, 0],
        head: [-0.2, 0, 0],
        upperarm_l: [-2.4, 0, 0.3],
        forearm_l: [-0.3, 0, 0],
        upperarm_r: [-1.6, 0, -0.2],
      }),
      k(0.6, {
        spine: [0.2, 0, 0],
        upperarm_l: [-1.4, 0, 0.1],
        forearm_l: [0.8, 0, 0],
        upperarm_r: [-0.6, 0, 0],
      }),
      k(1.0),
    ),
    hit: flinch(1),
    hitHeavy: once(
      k(0),
      k(0.14, {
        spine: [-0.45, 0.2, 0],
        chest: [-0.25, 0, 0],
        head: [-0.5, 0.3, 0],
        at: [0, -0.1, -0.12],
        thigh_l: [-0.4, 0, 0],
        shin_l: [0.8, 0, 0],
        thigh_r: [-0.3, 0, 0],
        shin_r: [0.7, 0, 0],
        upperarm_l: [-0.6, 0, 0.6],
        upperarm_r: [-0.5, 0, -0.6],
      }),
      k(0.7),
    ),
    guard: once(
      k(0),
      k(0.15, {
        spine: [0.15, 0.2, 0],
        upperarm_l: [-0.9, 0, 0.1],
        forearm_l: [-0.6, 0, -0.7],
        upperarm_r: [-0.4, 0, 0],
        at: [0, -0.05, -0.04],
      }),
      k(0.5),
    ),
    death: fall(1),
    deathForward: fall(-1),
    dodge: side(1),
    dodgeRight: side(-1),
    dodgeBack: once(
      k(0),
      k(0.2, {
        at: [0, -0.06, -0.22],
        spine: [-0.25, 0, 0],
        thigh_l: [0.3, 0, 0],
        shin_l: [0.4, 0, 0],
        thigh_r: [0.25, 0, 0],
        shin_r: [0.4, 0, 0],
      }),
      k(0.5),
    ),
    victory: loop(
      k(0),
      k(0.4, { at: [0, 0.05, 0], upperarm_r: [-2.6, 0, -0.1], forearm_r: [0.6, 0, 0], head: [-0.25, 0, 0] }),
      k(0.8, { upperarm_r: [-2.4, 0, -0.1], forearm_r: [0.5, 0, 0], upperarm_l: [0, 0, 0.3] }),
      k(1.2, { at: [0, 0.05, 0], upperarm_r: [-2.6, 0, -0.1], forearm_r: [0.6, 0, 0], head: [-0.25, 0, 0] }),
      k(1.6),
    ),
  };
}

/** A move's length in seconds. */
export function lengthOf(m: Motion): number {
  return m.keys[m.keys.length - 1]?.t ?? 0;
}

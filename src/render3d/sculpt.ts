/**
 * The sculptor (spec 0023): Marchwright's own character engine. Each figure is sculpted in code
 * from smooth shapes (ellipsoids, tapered limbs, lathed skirts and hats, rounded plates), painted in
 * flat vertex colours with a soft top-lit gradient, and skinned to the kit skeleton's bones so the
 * animation library drives it. Everything is read from data the unit already has: its figure
 * (build, head shape, face, hair, beard, mask, headwear, garb and their colours, spec 0016), its
 * human look (cloth colours and body shape, spec 0022) and its props. One merged mesh per unit.
 */
import {
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Uint16BufferAttribute,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Figure, GarbPiece, Head } from '../art/figure';
import { clampLight, type HumanLook } from '../art/human';

/** The kit bones a sculpted figure is skinned to, in skeleton order. */
export const SCULPT_BONES = [
  'root',
  'pelvis',
  'spine_01',
  'spine_02',
  'spine_03',
  'neck_01',
  'Head',
  'clavicle_l',
  'upperarm_l',
  'lowerarm_l',
  'hand_l',
  'clavicle_r',
  'upperarm_r',
  'lowerarm_r',
  'hand_r',
  'thigh_l',
  'calf_l',
  'foot_l',
  'ball_l',
  'thigh_r',
  'calf_r',
  'foot_r',
  'ball_r',
] as const;
export type SculptBone = (typeof SCULPT_BONES)[number];

/** Where the bones are: at rest (the bind pose) and, for held gear, in the idle stance. */
export interface SculptFrame {
  /** A bone's rest world matrix, in the model's space. */
  rest(bone: string): Matrix4;
  /** A bone's idle world matrix; without it no held gear is sculpted. */
  idle?(bone: string): Matrix4;
}

export interface SculptInput {
  readonly figure: Figure;
  readonly human: HumanLook;
  readonly props: readonly string[];
}

/** Fixed materials, as flat colours. */
export const SCULPT_COLORS = {
  leather: '#5b3b25',
  boot: '#3a2a20',
  metal: '#9aa2ac',
  gold: '#c9a043',
  wood: '#6e4b2c',
  dark: '#17120f',
  white: '#ece4d4',
  paper: '#e6dcc0',
} as const;

/** How a part's vertices hang on bones: one bone, or a blend by position. */
type Weigh = SculptBone | ((p: Vector3) => readonly (readonly [SculptBone, number])[]);

const Y = new Vector3(0, 1, 0);

function mix(a: string, b: string, t: number): string {
  return `#${new Color(a).lerp(new Color(b), t).getHexString()}`;
}

/** Collects parts, each painted and weighted, and merges them into one skinned geometry. */
class Sculptor {
  private readonly parts: BufferGeometry[] = [];
  constructor(private readonly frame: SculptFrame) {}

  /** A bone's rest position. */
  p(bone: string): Vector3 {
    return new Vector3().setFromMatrixPosition(this.frame.rest(bone));
  }

  /**
   * Add a part (already placed in the model's rest space). Its colour darkens toward its bottom by
   * `shade`, a soft top light painted in, so flat colours still read as volumes.
   */
  add(geo: BufferGeometry, color: string, weigh: Weigh, shade = 0.24): void {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const name of Object.keys(g.attributes))
      if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    g.computeBoundingBox();
    const box = g.boundingBox;
    const lo = box?.min.y ?? 0;
    const span = Math.max(1e-4, (box?.max.y ?? 1) - lo);
    const pos = g.getAttribute('position');
    const n = pos.count;
    const base = new Color(color);
    const col = new Float32Array(n * 3);
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    const v = new Vector3();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i);
      const k = 1 - shade + shade * ((v.y - lo) / span);
      col[i * 3] = base.r * k;
      col[i * 3 + 1] = base.g * k;
      col[i * 3 + 2] = base.b * k;
      const ws = typeof weigh === 'string' ? ([[weigh, 1]] as const) : weigh(v);
      let total = 0;
      ws.forEach(([, w]) => (total += w));
      ws.slice(0, 4).forEach(([b, w], j) => {
        si[i * 4 + j] = SCULPT_BONES.indexOf(b);
        sw[i * 4 + j] = w / (total || 1);
      });
    }
    g.setAttribute('color', new Float32BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new Float32BufferAttribute(sw, 4));
    this.parts.push(g);
  }

  /**
   * Add a held part: sculpted in the idle stance (where hands are), carried back to the rest pose
   * through its bone, so it sits in the hand as the clips move it.
   */
  addHeld(geo: BufferGeometry, color: string, bone: SculptBone, shade = 0.15): void {
    const idle = this.frame.idle?.(bone);
    if (!idle) return;
    geo.applyMatrix4(this.frame.rest(bone).clone().multiply(idle.clone().invert()));
    this.add(geo, color, bone, shade);
  }

  /** An idle-stance position of a bone (for gripping), or null without an idle frame. */
  idleP(bone: string): Vector3 | null {
    const m = this.frame.idle?.(bone);
    return m ? new Vector3().setFromMatrixPosition(m) : null;
  }

  build(): BufferGeometry {
    const g = mergeGeometries(this.parts, false);
    if (!g) throw new Error('sculpt: parts do not merge');
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

// ---- Shapes: each returns geometry at the origin; `place` moves it. ----

function ellipsoid(r: Vector3, w = 16, h = 12): BufferGeometry {
  return new SphereGeometry(1, w, h).scale(r.x, r.y, r.z);
}

/** Part of an ellipsoid: theta from the top (0) down, phi around (π/2 is the front, +z). */
function shell(
  r: Vector3,
  theta: [number, number],
  phi: [number, number] = [0, Math.PI * 2],
): BufferGeometry {
  return new SphereGeometry(1, 20, 12, phi[0], phi[1], theta[0], theta[1]).scale(r.x, r.y, r.z);
}

/** A limb: rounded at both ends, radius r0 at its base (y 0) to r1 at its tip (y len). */
function limb(len: number, r0: number, r1: number, seg = 10): BufferGeometry {
  const pts: Vector2[] = [];
  for (let i = 0; i <= 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * (Math.PI / 2);
    pts.push(new Vector2(Math.cos(a) * r0, Math.sin(a) * r0));
  }
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    pts.push(new Vector2(Math.cos(a) * r1 + 1e-4, len + Math.sin(a) * r1));
  }
  pts[pts.length - 1]?.setX(0);
  return new LatheGeometry(pts, seg);
}

/** A lathed shape from [radius, height] pairs, bottom to top. */
function lathe(
  profile: readonly (readonly [number, number])[],
  seg = 20,
  phi: [number, number] = [0, Math.PI * 2],
): BufferGeometry {
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    seg,
    phi[0],
    phi[1],
  );
}

function rbox(w: number, h: number, d: number, r = 0.012): BufferGeometry {
  return new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
}

function cyl(rTop: number, rBottom: number, h: number, seg = 12): BufferGeometry {
  return new CylinderGeometry(rTop, rBottom, h, seg);
}

function cone(r: number, h: number, seg = 10): BufferGeometry {
  return new ConeGeometry(r, h, seg);
}

/** A ring lying flat (in the xz plane). */
function ring(radius: number, tube: number, arc = Math.PI * 2): BufferGeometry {
  return new TorusGeometry(radius, tube, 8, 28, arc).rotateX(Math.PI / 2);
}

interface Place {
  /** Where the shape's +y axis points. */
  readonly dir?: Vector3;
  /** Euler turn (x, y, z), applied before `dir`. */
  readonly rot?: readonly [number, number, number];
  readonly scale?: Vector3;
}

function place(g: BufferGeometry, at: Vector3, o: Place = {}): BufferGeometry {
  if (o.scale) g.scale(o.scale.x, o.scale.y, o.scale.z);
  if (o.rot) {
    g.rotateX(o.rot[0]);
    g.rotateY(o.rot[1]);
    g.rotateZ(o.rot[2]);
  }
  if (o.dir) g.applyQuaternion(new Quaternion().setFromUnitVectors(Y, o.dir.clone().normalize()));
  return g.translate(at.x, at.y, at.z);
}

/** A limb from point a to point b. */
function between(a: Vector3, b: Vector3, r0: number, r1: number): BufferGeometry {
  const d = b.clone().sub(a);
  return place(limb(d.length(), r0, r1), a, { dir: d });
}

// ---- The figure. ----

interface Palette {
  skin: string;
  hair: string;
  shirt: string;
  sleeve: string;
  trousers: string;
  boot: string;
  glove: string;
}

/** Garb colour by piece, if the figure wears it. */
function garbOf(f: Figure): Map<GarbPiece, string> {
  return new Map(f.garb.map((g) => [g.piece, readable(g.color)]));
}

/** Data colours lifted to a readable lightness: the figures' colours were picked dark for ink. */
export const SCULPT_LIGHT: readonly [number, number] = [0.26, 0.78];
function readable(hex: string): string {
  return clampLight(hex, SCULPT_LIGHT[0], SCULPT_LIGHT[1]);
}

function palette(f: Figure, hl: HumanLook, garb: Map<GarbPiece, string>): Palette {
  const head = f.head === 'own' ? null : f.head;
  const robe = garb.get('robe');
  return {
    skin: head?.skin ?? hl.skin,
    hair: head?.hairColor ?? hl.hairColor,
    shirt: robe ?? hl.cloth,
    sleeve: robe ?? hl.cloth,
    trousers: hl.cloth2,
    boot: SCULPT_COLORS.boot,
    glove: garb.has('plating') || garb.has('spikedPauldrons') ? SCULPT_COLORS.metal : hl.skin,
  };
}

const SIDES = [
  ['l', 1],
  ['r', -1],
] as const;

function body(s: Sculptor, f: Figure, hl: HumanLook, pal: Palette, garb: Map<GarbPiece, string>): void {
  const { chest: C, width: W, arms: A } = hl.shape;
  const female = hl.sex === 'Female';
  const cw = female ? 0.86 : 1;
  // Torso: hips, belly and chest as overlapping clay forms.
  const pelvis = s.p('pelvis');
  const sp1 = s.p('spine_01');
  const sp3 = s.p('spine_03');
  s.add(
    place(ellipsoid(new Vector3(0.15 * W, 0.12, 0.115 * W)), pelvis.clone().add(new Vector3(0, 0.05, 0.01))),
    pal.trousers,
    'pelvis',
  );
  s.add(
    place(ellipsoid(new Vector3(0.145 * W, 0.12, 0.11 * W)), sp1.clone().add(new Vector3(0, 0.05, 0.012))),
    pal.shirt,
    (p) => [
      ['spine_01', 1 - Math.min(1, Math.max(0, (p.y - sp1.y) / 0.15))],
      ['spine_02', Math.min(1, Math.max(0, (p.y - sp1.y) / 0.15))],
    ],
  );
  s.add(
    place(
      ellipsoid(new Vector3(0.19 * C * cw, 0.16, 0.125 * C)),
      sp3.clone().add(new Vector3(0, -0.01, 0.012)),
    ),
    pal.shirt,
    'spine_03',
  );
  // Neck.
  const neck = s.p('neck_01');
  const headB = s.p('Head');
  s.add(
    between(
      neck.clone().add(new Vector3(0, -0.04, 0)),
      headB.clone().add(new Vector3(0, 0.04, 0)),
      0.05,
      0.045,
    ),
    pal.skin,
    'neck_01',
    0.3,
  );
  const robe = garb.has('robe');
  for (const [side, sx] of SIDES) {
    const up = s.p(`upperarm_${side}`);
    const lo = s.p(`lowerarm_${side}`);
    const hand = s.p(`hand_${side}`);
    const out = new Vector3(sx, 0, 0);
    // Shoulder, upper arm, elbow, forearm, hand.
    s.add(
      place(
        ellipsoid(new Vector3(0.072, 0.07, 0.07).multiplyScalar(C)),
        up.clone().add(new Vector3(-0.01 * sx, 0, 0)),
      ),
      pal.sleeve,
      `upperarm_${side}`,
    );
    s.add(between(up, lo, 0.062 * A, 0.05 * A), pal.sleeve, `upperarm_${side}`, 0.1);
    s.add(
      place(ellipsoid(new Vector3(0.05, 0.05, 0.05).multiplyScalar(A)), lo),
      robe ? pal.sleeve : pal.skin,
      `lowerarm_${side}`,
    );
    if (robe) {
      // A wide sleeve flaring to the wrist.
      s.add(
        between(lo, hand.clone().add(out.clone().multiplyScalar(-0.02)), 0.052 * A, 0.085 * A),
        pal.sleeve,
        `lowerarm_${side}`,
        0.1,
      );
    } else {
      s.add(between(lo, hand, 0.048 * A, 0.038 * A), pal.skin, `lowerarm_${side}`, 0.1);
      const bracer = garb.get('bracers');
      if (bracer)
        s.add(
          between(lo.clone().lerp(hand, 0.3), hand.clone().lerp(lo, 0.05), 0.054 * A, 0.048 * A),
          bracer,
          `lowerarm_${side}`,
          0.15,
        );
    }
    s.add(
      place(rbox(0.1, 0.05, 0.085, 0.022), hand.clone().add(out.clone().multiplyScalar(0.055))),
      pal.glove,
      `hand_${side}`,
      0.15,
    );
    // Legs: thigh, knee, shin, boot, foot.
    const th = s.p(`thigh_${side}`);
    const ca = s.p(`calf_${side}`);
    const ft = s.p(`foot_${side}`);
    const toe = s.p(`ball_${side}`);
    s.add(
      between(th.clone().add(new Vector3(0, 0.03, 0)), ca, 0.088 * W, 0.064),
      pal.trousers,
      `thigh_${side}`,
      0.15,
    );
    s.add(place(ellipsoid(new Vector3(0.062, 0.06, 0.062)), ca), pal.trousers, `calf_${side}`);
    s.add(between(ca, ft, 0.058, 0.046), pal.trousers, `calf_${side}`, 0.1);
    const greaves = garb.get('greaves');
    s.add(
      between(ca.clone().lerp(ft, 0.38), ft.clone().add(new Vector3(0, 0.01, 0)), 0.066, 0.057),
      greaves ?? pal.boot,
      `calf_${side}`,
      0.2,
    );
    const len = toe.z - ft.z + 0.1;
    s.add(
      place(rbox(0.105, 0.09, len, 0.035), new Vector3(ft.x, 0.045, (ft.z + toe.z) / 2 + 0.03)),
      pal.boot,
      (p) => [
        [`foot_${side}`, p.z < toe.z - 0.02 ? 1 : 0.3],
        [`ball_${side}`, p.z < toe.z - 0.02 ? 0 : 0.7],
      ],
    );
  }
}

/** Heads a little large for the body, so faces read at battle distance. */
const HEAD_SIZE = 1.3;

function headOf(s: Sculptor, head: Head, hl: HumanLook, pal: Palette): void {
  const H = HEAD_SIZE * hl.shape.head;
  const hb = s.p('Head');
  const c = hb.clone().add(new Vector3(0, 0.1 * H, 0.015));
  const r =
    (
      {
        round: new Vector3(0.095, 0.115, 0.105),
        long: new Vector3(0.084, 0.13, 0.1),
        gaunt: new Vector3(0.08, 0.124, 0.098),
        broad: new Vector3(0.112, 0.11, 0.108),
        square: new Vector3(0.1, 0.112, 0.105),
      } as Partial<Record<string, Vector3>>
    )[head.shape]
      ?.clone()
      .multiplyScalar(H) ?? new Vector3(0.095, 0.115, 0.105).multiplyScalar(H);
  const at = (x: number, y: number, z: number): Vector3 => c.clone().add(new Vector3(x * H, y * H, z * H));
  const front = r.z / H;
  const skin = pal.skin;
  const shadow = mix(skin, '#3a2418', 0.35);
  const hw = head.headwear ?? 'none';
  const hwColor = readable(head.headwearColor ?? hl.cloth);
  const add = (g: BufferGeometry, col: string, shade = 0.2): void => s.add(g, col, 'Head', shade);
  // Skull.
  if (head.shape === 'square') add(place(rbox(r.x * 2, r.y * 2, r.z * 2, 0.05 * H), c), skin, 0.28);
  else add(place(ellipsoid(r, 20, 16), c), skin, 0.28);
  // Jaw.
  if (head.jaw === 'strong')
    add(place(rbox(0.14 * H, 0.07 * H, 0.12 * H, 0.025 * H), at(0, -0.075, 0.025)), skin, 0.3);
  if (head.jaw === 'heavy')
    add(place(rbox(0.175 * H, 0.085 * H, 0.13 * H, 0.03 * H), at(0, -0.078, 0.02)), skin, 0.3);
  if (head.jaw === 'pointed')
    add(place(cone(0.055 * H, 0.08 * H), at(0, -0.1, 0.035), { rot: [Math.PI, 0, 0] }), skin);
  // Face: eyes, brow, nose, mouth, ears, scar.
  const eyeY = 0.012;
  const eyeZ = front - 0.014;
  const eyes = head.eyes ?? 'dots';
  const eyeCol = head.eyeColor ?? SCULPT_COLORS.dark;
  for (const sx of [1, -1]) {
    const e = at(0.036 * sx, eyeY, eyeZ);
    if (eyes === 'patch' && sx < 0) {
      add(
        place(rbox(0.045 * H, 0.038 * H, 0.012 * H, 0.008 * H), e.clone().add(new Vector3(0, 0, 0.006 * H))),
        SCULPT_COLORS.dark,
        0,
      );
      continue;
    }
    if (eyes === 'slits') add(place(rbox(0.034 * H, 0.009 * H, 0.012 * H, 0.004 * H), e), eyeCol, 0);
    else if (eyes === 'hollow')
      add(
        place(ellipsoid(new Vector3(0.024, 0.021, 0.012).multiplyScalar(H), 10, 8), e),
        SCULPT_COLORS.dark,
        0,
      );
    else if (eyes === 'glow')
      add(
        place(ellipsoid(new Vector3(0.018, 0.014, 0.01).multiplyScalar(H), 10, 8), e),
        head.eyeColor ?? '#ffd860',
        0,
      );
    else if (eyes === 'visor' || eyes === 'lens') {
      if (sx > 0)
        add(
          place(rbox(0.12 * H, 0.03 * H, 0.02 * H, 0.008 * H), at(0, eyeY, eyeZ)),
          head.eyeColor ?? '#9fe0ff',
          0,
        );
    } else {
      // Dots: a white with a dark pupil, small and bright, so faces read at battle distance.
      add(
        place(ellipsoid(new Vector3(0.023, 0.021, 0.009).multiplyScalar(H), 10, 8), e),
        SCULPT_COLORS.white,
        0,
      );
      add(
        place(
          ellipsoid(new Vector3(0.012, 0.014, 0.006).multiplyScalar(H), 8, 6),
          e.clone().add(new Vector3(0, 0, 0.005 * H)),
        ),
        eyeCol,
        0,
      );
    }
  }
  const brow = head.brow ?? 0.4;
  if (brow > 0.05)
    add(
      place(rbox(0.1 * H, (0.014 + 0.02 * brow) * H, 0.03 * H, 0.008 * H), at(0, 0.04, front - 0.02)),
      mix(shadow, pal.hair, 0.4),
      0.1,
    );
  const nose = head.nose ?? 'small';
  const nz = front - 0.004;
  if (nose === 'small')
    add(place(ellipsoid(new Vector3(0.016, 0.02, 0.02).multiplyScalar(H), 10, 8), at(0, -0.012, nz)), skin);
  if (nose === 'broad')
    add(place(ellipsoid(new Vector3(0.028, 0.022, 0.022).multiplyScalar(H), 10, 8), at(0, -0.015, nz)), skin);
  if (nose === 'hook')
    add(
      place(cone(0.018 * H, 0.06 * H), at(0, -0.008, nz + 0.012), { rot: [Math.PI / 2 + 0.6, 0, 0] }),
      skin,
    );
  if (nose === 'long')
    add(
      place(cone(0.017 * H, 0.065 * H), at(0, -0.01, nz + 0.018), { rot: [Math.PI / 2 + 0.2, 0, 0] }),
      skin,
    );
  if (nose === 'snout')
    add(place(ellipsoid(new Vector3(0.045, 0.035, 0.045).multiplyScalar(H), 12, 10), at(0, -0.03, nz)), skin);
  const masked = head.mask !== undefined && head.mask !== 'none';
  const bearded = head.beard !== undefined && head.beard !== 'none' && head.beard !== 'stubble';
  if (!masked && !bearded)
    add(
      place(rbox(0.036 * H, 0.007 * H, 0.012 * H, 0.003 * H), at(0, -0.048, front - 0.016)),
      mix(shadow, '#5a1a14', 0.5),
      0,
    );
  if (head.ears === 'pointed')
    for (const sx of [1, -1])
      add(place(cone(0.02 * H, 0.08 * H), at(0.095 * sx, 0.01, -0.01), { rot: [0, 0, -sx * 1.0] }), skin);
  if (head.ears === 'big')
    for (const sx of [1, -1])
      add(
        place(
          ellipsoid(new Vector3(0.015, 0.038, 0.028).multiplyScalar(H), 10, 8),
          at((r.x / H + 0.008) * sx, 0, -0.005),
        ),
        skin,
      );
  if (head.scar)
    add(
      place(rbox(0.008 * H, 0.07 * H, 0.008 * H, 0.003 * H), at(0.04, 0.015, front - 0.006), {
        rot: [0, 0, 0.35],
      }),
      '#b0605a',
      0,
    );
  // Hair (under anything that covers it).
  const covered = ['hood', 'cowl', 'coif', 'greathelm', 'kabuto', 'turban', 'skullcap', 'crest'].includes(hw);
  const hair = head.hair ?? 'bald';
  const hc = pal.hair;
  const cap = (k = 1.06, low = 0.42): void => {
    add(
      place(
        shell(r.clone().multiplyScalar(k), [0, low * Math.PI]),
        c.clone().add(new Vector3(0, 0.004, -0.006)),
      ),
      hc,
      0.25,
    );
    add(
      place(
        shell(r.clone().multiplyScalar(k), [0.3 * Math.PI, 0.45 * Math.PI], [Math.PI, Math.PI]),
        c.clone().add(new Vector3(0, 0.004, -0.006)),
      ),
      hc,
      0.25,
    );
  };
  if (!covered && hair !== 'bald') {
    if (hair === 'shaved')
      add(place(shell(r.clone().multiplyScalar(1.02), [0, 0.4 * Math.PI]), c), mix(skin, hc, 0.45), 0.2);
    else if (hair === 'tonsure')
      add(place(shell(r.clone().multiplyScalar(1.05), [0.22 * Math.PI, 0.3 * Math.PI]), c), hc, 0.2);
    else if (hair === 'mohawk')
      add(place(rbox(0.03 * H, 0.07 * H, 0.22 * H, 0.012 * H), at(0, r.y / H + 0.01, -0.01)), hc, 0.25);
    else cap();
    if (hair === 'long' || hair === 'mane' || hair === 'braid')
      add(place(rbox(0.19 * H, 0.26 * H, 0.05 * H, 0.022 * H), at(0, -0.12, -0.085)), hc, 0.3);
    if (hair === 'mane')
      for (const sx of [1, -1])
        add(place(rbox(0.04 * H, 0.2 * H, 0.09 * H, 0.018 * H), at(0.1 * sx, -0.07, -0.03)), hc, 0.3);
    if (hair === 'topknot')
      add(
        place(
          ellipsoid(new Vector3(0.04, 0.045, 0.04).multiplyScalar(H), 10, 8),
          at(0, r.y / H + 0.03, -0.02),
        ),
        hc,
      );
    if (hair === 'bun')
      add(
        place(
          ellipsoid(new Vector3(0.048, 0.048, 0.042).multiplyScalar(H), 10, 8),
          at(0, 0.02, -front - 0.02),
        ),
        hc,
      );
    if (hair === 'braid')
      for (let i = 0; i < 4; i++)
        add(
          place(
            ellipsoid(new Vector3(0.028, 0.034, 0.028).multiplyScalar(H), 8, 6),
            at(0, -0.27 - i * 0.055, -0.1),
          ),
          hc,
        );
    if (hair === 'wild')
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        add(
          place(
            cone(0.03 * H, 0.09 * H),
            at(Math.cos(a) * 0.08, 0.06 + (i % 2) * 0.02, Math.sin(a) * 0.08 - 0.02),
            { rot: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9] },
          ),
          hc,
        );
      }
  }
  // Beard.
  const beard = head.beard ?? 'none';
  const bc = pal.hair;
  if (beard === 'stubble')
    add(
      place(shell(r.clone().multiplyScalar(1.015), [0.55 * Math.PI, 0.3 * Math.PI], [0.1, Math.PI - 0.2]), c),
      mix(skin, bc, 0.45),
      0.1,
    );
  if (beard === 'full' || beard === 'long' || beard === 'braided' || beard === 'forked')
    add(
      place(ellipsoid(new Vector3(0.1, 0.075, 0.075).multiplyScalar(H), 14, 10), at(0, -0.07, 0.045)),
      bc,
      0.3,
    );
  if (beard === 'long')
    add(place(cone(0.07 * H, 0.15 * H), at(0, -0.17, 0.065), { rot: [Math.PI, 0, 0] }), bc, 0.3);
  if (beard === 'braided')
    for (let i = 0; i < 3; i++)
      add(
        place(
          ellipsoid(new Vector3(0.026, 0.032, 0.026).multiplyScalar(H), 8, 6),
          at(0, -0.15 - i * 0.05, 0.075),
        ),
        bc,
      );
  if (beard === 'forked')
    for (const sx of [1, -1])
      add(
        place(cone(0.03 * H, 0.12 * H), at(0.03 * sx, -0.16, 0.065), { rot: [Math.PI, 0, -sx * 0.25] }),
        bc,
      );
  if (beard === 'goatee')
    add(place(cone(0.026 * H, 0.07 * H), at(0, -0.1, front - 0.03), { rot: [Math.PI, 0, 0] }), bc);
  if (beard === 'mustache' || beard === 'full' || beard === 'long')
    for (const sx of [1, -1])
      add(
        place(
          ellipsoid(new Vector3(0.032, 0.011, 0.013).multiplyScalar(H), 8, 6),
          at(0.022 * sx, -0.032, front - 0.004),
          { rot: [0, 0, sx * 0.3] },
        ),
        mix(bc, SCULPT_COLORS.dark, 0.15),
      );
  // Mask.
  const mask = head.mask ?? 'none';
  const mc = head.maskColor ? readable(head.maskColor) : SCULPT_COLORS.dark;
  if (mask === 'cloth' || mask === 'veil')
    add(
      place(
        shell(
          r.clone().multiplyScalar(1.07),
          [0.5 * Math.PI, mask === 'veil' ? 0.5 * Math.PI : 0.4 * Math.PI],
          [0.15, Math.PI - 0.3],
        ),
        c.clone().add(new Vector3(0, -0.004, 0.004)),
      ),
      mc,
      0.2,
    );
  if (mask === 'iron' || mask === 'oni' || mask === 'bone' || mask === 'menpo' || mask === 'grille') {
    const full = mask === 'iron' || mask === 'oni' || mask === 'bone';
    add(
      place(
        rbox(0.16 * H, (full ? 0.13 : 0.08) * H, 0.05 * H, 0.02 * H),
        at(0, full ? -0.02 : -0.06, front - 0.015),
      ),
      mask === 'bone' ? SCULPT_COLORS.white : mc,
      0.2,
    );
    if (mask === 'oni')
      for (const sx of [1, -1])
        add(
          place(cone(0.015 * H, 0.05 * H), at(0.05 * sx, 0.07, front - 0.02), { rot: [0, 0, -sx * 0.3] }),
          mc,
        );
  }
  if (mask === 'beak')
    add(place(cone(0.04 * H, 0.16 * H), at(0, -0.02, front + 0.06), { rot: [Math.PI / 2 + 0.25, 0, 0] }), mc);
  // Headwear.
  const top = at(0, r.y / H, 0);
  const gold = SCULPT_COLORS.gold;
  switch (hw) {
    case 'hood':
    case 'cowl':
    case 'coif': {
      const k = hw === 'coif' ? 1.14 : 1.3;
      const gap = hw === 'coif' ? 1.35 : 1.15;
      add(
        place(
          shell(r.clone().multiplyScalar(k), [0, 0.8 * Math.PI], [Math.PI / 2 + gap / 2, Math.PI * 2 - gap]),
          c.clone().add(new Vector3(0, 0.005, -0.012)),
        ),
        hwColor,
        0.3,
      );
      if (hw === 'hood')
        add(place(cone(0.05 * H, 0.12 * H), at(0, 0.03, -front - 0.05), { rot: [-2.2, 0, 0] }), hwColor, 0.2);
      // The drape over the shoulders.
      const sp3 = s.p('spine_03');
      s.add(
        place(
          lathe(
            [
              [0.25, -0.05],
              [0.18, 0.06],
              [0.11, 0.17],
            ],
            18,
          ),
          sp3.clone().add(new Vector3(0, 0.08, -0.005)),
        ),
        hwColor,
        'spine_03',
        0.3,
      );
      break;
    }
    case 'kabuto':
    case 'crest':
    case 'skullcap': {
      add(
        place(
          shell(r.clone().multiplyScalar(hw === 'skullcap' ? 1.08 : 1.2), [0, 0.5 * Math.PI]),
          c.clone().add(new Vector3(0, 0.01, -0.005)),
        ),
        hwColor,
        0.25,
      );
      if (hw === 'kabuto') {
        add(
          place(
            lathe(
              [
                [0.2, -0.07],
                [0.135, 0],
              ],
              18,
              [Math.PI * 0.75, Math.PI * 1.5],
            ).scale(H, H, H),
            c.clone().add(new Vector3(0, 0, -0.01)),
          ),
          hwColor,
          0.2,
        );
        for (const sx of [1, -1])
          add(
            place(cone(0.014 * H, 0.13 * H), at(0.045 * sx, 0.11, front - 0.01), {
              rot: [0.3, 0, -sx * 0.45],
            }),
            gold,
            0.1,
          );
      }
      if (hw === 'crest')
        add(
          place(
            rbox(0.03 * H, 0.08 * H, 0.24 * H, 0.012 * H),
            top.clone().add(new Vector3(0, 0.03 * H, -0.01)),
          ),
          mix(hl.cloth, '#a01818', 0.5),
          0.25,
        );
      break;
    }
    case 'greathelm': {
      add(place(cyl(0.125 * H, 0.13 * H, 0.27 * H, 16), at(0, 0.01, -0.005)), hwColor, 0.3);
      add(
        place(
          shell(new Vector3(0.125, 0.06, 0.125).multiplyScalar(H), [0, 0.5 * Math.PI]),
          at(0, 0.145, -0.005),
        ),
        hwColor,
        0.2,
      );
      add(place(rbox(0.16 * H, 0.016 * H, 0.03 * H, 0.006 * H), at(0, 0.03, 0.12)), SCULPT_COLORS.dark, 0);
      add(place(rbox(0.012 * H, 0.1 * H, 0.03 * H, 0.004 * H), at(0, -0.05, 0.12)), SCULPT_COLORS.dark, 0);
      break;
    }
    case 'crown':
    case 'circlet':
    case 'laurel':
    case 'bandana': {
      const col = hw === 'laurel' ? '#5a8a3a' : hw === 'bandana' ? hwColor : (head.headwearColor ?? gold);
      add(
        place(
          ring(0.1 * H, (hw === 'crown' ? 0.022 : 0.012) * H).scale(
            (r.x / (0.1 * H)) * 1.03,
            1,
            (r.z / (0.1 * H)) * 1.03,
          ),
          at(0, 0.045, -0.005),
        ),
        col,
        0.1,
      );
      if (hw === 'crown')
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          add(
            place(
              cone(0.016 * H, 0.05 * H),
              at((Math.cos(a) * r.x) / H, 0.085, (Math.sin(a) * r.z) / H - 0.005),
            ),
            col,
            0.1,
          );
        }
      if (hw === 'bandana')
        add(
          place(
            ellipsoid(new Vector3(0.03, 0.025, 0.025).multiplyScalar(H), 8, 6),
            at(0, 0.045, -front - 0.005),
          ),
          col,
        );
      break;
    }
    case 'widebrim':
    case 'pointed': {
      add(
        place(cyl(0.21 * H, 0.21 * H, 0.012 * H, 24), at(0, 0.07, -0.005), { rot: [-0.08, 0, 0] }),
        hwColor,
        0.1,
      );
      if (hw === 'widebrim')
        add(place(cyl(0.085 * H, 0.1 * H, 0.1 * H, 18), at(0, 0.12, -0.01)), hwColor, 0.25);
      else {
        add(place(cone(0.105 * H, 0.2 * H, 18), at(0, 0.17, -0.015), { rot: [-0.12, 0, 0] }), hwColor, 0.3);
        add(place(cone(0.05 * H, 0.14 * H, 12), at(0, 0.32, -0.06), { rot: [-0.55, 0, 0] }), hwColor, 0.2);
        add(place(ring(0.1 * H, 0.012 * H), at(0, 0.085, -0.008)), mix(hwColor, gold, 0.6), 0.1);
      }
      break;
    }
    case 'mitre':
    case 'eboshi': {
      const tall = hw === 'mitre' ? 0.24 : 0.2;
      add(
        place(cyl(0.065 * H, 0.09 * H, tall * H, 16).scale(1, 1, 0.7), at(0, 0.08 + tall / 2, -0.015), {
          rot: [hw === 'eboshi' ? -0.3 : 0, 0, 0],
        }),
        hwColor,
        0.3,
      );
      if (hw === 'mitre')
        add(place(rbox(0.02 * H, tall * H, 0.07 * H, 0.006 * H), at(0, 0.08 + tall / 2, 0.02)), gold, 0.1);
      break;
    }
    case 'turban':
      add(
        place(ellipsoid(new Vector3(0.12, 0.08, 0.12).multiplyScalar(H), 16, 12), at(0, 0.07, -0.01)),
        hwColor,
        0.3,
      );
      add(place(ring(0.1 * H, 0.03 * H), at(0, 0.04, -0.005)), hwColor, 0.2);
      break;
    case 'horns':
    case 'antlers':
      for (const sx of [1, -1]) {
        add(
          place(cone(0.028 * H, 0.17 * H), at(0.08 * sx, 0.08, -0.01), { rot: [0, 0, -sx * 0.7] }),
          hw === 'horns' ? SCULPT_COLORS.white : SCULPT_COLORS.wood,
          0.3,
        );
        if (hw === 'antlers')
          add(
            place(cone(0.016 * H, 0.1 * H), at(0.13 * sx, 0.15, 0), { rot: [0, 0, sx * 0.3] }),
            SCULPT_COLORS.wood,
            0.3,
          );
      }
      break;
    case 'feather':
      add(
        place(ellipsoid(new Vector3(0.016, 0.1, 0.035).multiplyScalar(H), 8, 10), at(0.06, 0.13, -0.05), {
          rot: [-0.5, 0, -0.3],
        }),
        hwColor,
        0.2,
      );
      break;
    case 'halo':
      add(
        place(ring(0.12 * H, 0.012 * H), at(0, r.y / H + 0.06, -0.02), { rot: [-0.2, 0, 0] }),
        head.headwearColor ?? '#ffe08a',
        0,
      );
      break;
    case 'antenna':
      add(place(cyl(0.006 * H, 0.006 * H, 0.14 * H, 6), at(0, r.y / H + 0.07, 0)), SCULPT_COLORS.metal, 0);
      add(
        place(ellipsoid(new Vector3(0.02, 0.02, 0.02).multiplyScalar(H), 8, 6), at(0, r.y / H + 0.15, 0)),
        hwColor,
        0,
      );
      break;
    default:
      break;
  }
}

function garbOn(s: Sculptor, hl: HumanLook, garb: Map<GarbPiece, string>, pal: Palette): void {
  const { chest: C, width: W } = hl.shape;
  const pelvis = s.p('pelvis');
  const sp1 = s.p('spine_01');
  const sp3 = s.p('spine_03');
  const neck = s.p('neck_01');
  const waist = sp1.y - 0.02;
  const chestZ = sp3.z + 0.125 * C + 0.012;
  for (const [piece, color] of garb) {
    switch (piece) {
      case 'robe':
      case 'skirt': {
        const bottom = piece === 'robe' ? 0.07 : pelvis.y - 0.42;
        const flare = piece === 'robe' ? 0.3 : 0.24;
        const h = waist - bottom;
        s.add(
          place(
            lathe(
              [
                [flare * W, 0],
                [0.22 * W, h * 0.45],
                [0.165 * W, h * 0.9],
                [0.14 * W, h],
              ],
              22,
            ),
            new Vector3(pelvis.x, bottom, pelvis.z + 0.01),
          ),
          color,
          (p) =>
            p.y > pelvis.y - 0.05
              ? [['pelvis', 1]]
              : [
                  ['pelvis', 0.75],
                  ['thigh_l', p.x > 0 ? 0.25 : 0],
                  ['thigh_r', p.x > 0 ? 0 : 0.25],
                ],
          0.32,
        );
        break;
      }
      case 'apron':
      case 'loincloth':
      case 'tabard': {
        const top = piece === 'tabard' ? sp3.y + 0.1 : waist;
        const bottom = piece === 'apron' ? pelvis.y - 0.38 : pelvis.y - 0.3;
        const wdt = piece === 'loincloth' ? 0.14 : 0.24 * W;
        for (const back of piece === 'tabard' ? [false, true] : [false]) {
          const z = back ? sp3.z - 0.13 * C : piece === 'tabard' ? chestZ - 0.005 : pelvis.z + 0.13 * W;
          const upper = rbox(wdt, top - waist, 0.018, 0.008);
          if (piece === 'tabard')
            s.add(place(upper, new Vector3(0, (top + waist) / 2, z)), color, 'spine_03', 0.15);
          s.add(
            place(
              rbox(wdt, waist - bottom, 0.018, 0.008),
              new Vector3(0, (waist + bottom) / 2, back ? pelvis.z - 0.13 * W : pelvis.z + 0.135 * W),
            ),
            color,
            'pelvis',
            0.25,
          );
        }
        break;
      }
      case 'belt':
      case 'sash': {
        s.add(
          place(ring(1, 0.022).scale(0.152 * W, 1, 0.118 * W), new Vector3(0, waist, sp1.z + 0.01)),
          color,
          'spine_01',
          0.1,
        );
        if (piece === 'belt')
          s.add(
            place(rbox(0.05, 0.04, 0.02, 0.006), new Vector3(0, waist, sp1.z + 0.13 * W)),
            SCULPT_COLORS.gold,
            'spine_01',
            0.1,
          );
        else
          s.add(
            place(rbox(0.05, 0.22, 0.015, 0.006), new Vector3(0.09 * W, waist - 0.12, sp1.z + 0.1 * W), {
              rot: [0, 0, 0.15],
            }),
            color,
            'pelvis',
            0.2,
          );
        break;
      }
      case 'bandolier':
      case 'chains':
        s.add(
          place(
            ring(1, piece === 'chains' ? 0.012 : 0.02).scale(0.2 * C, 1, 0.135 * C),
            new Vector3(0, sp3.y - 0.05, sp3.z + 0.01),
            { rot: [0, 0, 0.75] },
          ),
          color,
          'spine_03',
          0.1,
        );
        break;
      case 'mantle':
      case 'shoulderCape':
        s.add(
          place(
            shell(new Vector3(0.25 * C, 0.085, 0.165 * C), [0, 0.5 * Math.PI]),
            new Vector3(0, sp3.y + 0.1, sp3.z),
          ),
          color,
          'spine_03',
          0.3,
        );
        s.add(
          place(ring(1, 0.04).scale(0.11, 1, 0.1), new Vector3(0, neck.y - 0.01, neck.z)),
          mix(color, '#d8c8a8', 0.35),
          'spine_03',
          0.2,
        );
        if (piece === 'shoulderCape')
          s.add(
            place(rbox(0.36 * C, 0.3, 0.025, 0.01), new Vector3(0, sp3.y - 0.05, sp3.z - 0.15 * C)),
            color,
            'spine_03',
            0.3,
          );
        break;
      case 'pauldrons':
      case 'spikedPauldrons':
        for (const [side, sx] of SIDES) {
          const up = s.p(`upperarm_${side}`);
          s.add(
            place(
              shell(new Vector3(0.1, 0.075, 0.095).multiplyScalar(C), [0, 0.55 * Math.PI]),
              up.clone().add(new Vector3(0.01 * sx, 0.035, 0)),
              { rot: [0, 0, -sx * 0.35] },
            ),
            color,
            `upperarm_${side}`,
            0.25,
          );
          if (piece === 'spikedPauldrons')
            for (const dz of [-0.04, 0.04])
              s.add(
                place(cone(0.018, 0.08), up.clone().add(new Vector3(0.03 * sx, 0.1, dz)), {
                  rot: [0, 0, -sx * 0.4],
                }),
                SCULPT_COLORS.metal,
                `upperarm_${side}`,
                0.15,
              );
        }
        break;
      case 'plating':
        s.add(
          place(
            shell(
              new Vector3(0.2 * C, 0.165, 0.135 * C),
              [0.08 * Math.PI, 0.6 * Math.PI],
              [0.2, Math.PI - 0.4],
            ),
            sp3.clone().add(new Vector3(0, -0.01, 0.012)),
          ),
          color,
          'spine_03',
          0.25,
        );
        break;
      case 'tassets':
        for (const [side, sx] of SIDES) {
          const th = s.p(`thigh_${side}`);
          s.add(
            place(rbox(0.13, 0.2, 0.02, 0.008), th.clone().add(new Vector3(0.02 * sx, -0.1, 0.1 * W)), {
              rot: [-0.12, 0, 0],
            }),
            color,
            `thigh_${side}`,
            0.25,
          );
        }
        break;
      case 'gorget':
      case 'collar':
        s.add(
          place(
            lathe(
              [
                [0.12, 0],
                [0.085, 0.07],
              ],
              18,
            ),
            new Vector3(0, neck.y - 0.08, neck.z),
          ),
          color,
          'spine_03',
          0.2,
        );
        break;
      case 'scarf':
        s.add(
          place(ring(1, 0.035).scale(0.085, 1, 0.08), new Vector3(0, neck.y - 0.03, neck.z + 0.01)),
          color,
          'spine_03',
          0.15,
        );
        s.add(
          place(rbox(0.06, 0.24, 0.02, 0.008), new Vector3(0.06, neck.y - 0.17, sp3.z + 0.13 * C), {
            rot: [0, 0, 0.12],
          }),
          color,
          'spine_03',
          0.25,
        );
        break;
      case 'beads':
        for (let i = 0; i < 12; i++) {
          const a = Math.PI * 0.15 + (i / 11) * Math.PI * 0.7;
          s.add(
            place(
              ellipsoid(new Vector3(0.015, 0.015, 0.015), 6, 5),
              new Vector3(Math.cos(a) * 0.1, neck.y - 0.06 - Math.sin(a) * 0.08, neck.z + Math.sin(a) * 0.1),
            ),
            color,
            'spine_03',
            0,
          );
        }
        break;
      case 'quiver':
      case 'pipes':
      case 'banner': {
        const back = sp3.z - 0.13 * C;
        if (piece === 'quiver') {
          s.add(
            place(cyl(0.05, 0.045, 0.44, 10), new Vector3(0.06, sp3.y - 0.05, back - 0.04), {
              rot: [0, 0, -0.35],
            }),
            color,
            'spine_03',
            0.25,
          );
          for (const dx of [-0.02, 0, 0.02])
            s.add(
              place(cyl(0.005, 0.005, 0.12, 4), new Vector3(0.13 + dx, sp3.y + 0.2, back - 0.04), {
                rot: [0, 0, -0.35],
              }),
              SCULPT_COLORS.wood,
              'spine_03',
              0,
            );
        } else if (piece === 'pipes') {
          for (const dx of [-0.05, 0.05])
            s.add(
              place(cyl(0.03, 0.03, 0.4, 10), new Vector3(dx, sp3.y, back - 0.04)),
              color,
              'spine_03',
              0.2,
            );
        } else {
          s.add(
            place(cyl(0.01, 0.01, 0.9, 6), new Vector3(0, sp3.y + 0.25, back - 0.03)),
            SCULPT_COLORS.wood,
            'spine_03',
            0,
          );
          s.add(
            place(rbox(0.22, 0.32, 0.01, 0.004), new Vector3(0.11, sp3.y + 0.5, back - 0.03)),
            color,
            'spine_03',
            0.2,
          );
        }
        break;
      }
      case 'satchel':
      case 'tome':
      case 'lantern':
      case 'horn':
      case 'vials': {
        const at = new Vector3(-0.15 * W, waist - 0.08, sp1.z + 0.03);
        if (piece === 'horn') s.add(place(cone(0.035, 0.16), at, { rot: [0, 0, 1.2] }), color, 'pelvis', 0.2);
        else if (piece === 'vials')
          for (const dx of [-0.03, 0, 0.03])
            s.add(
              place(cyl(0.012, 0.014, 0.06, 8), new Vector3(dx + 0.08, waist - 0.05, sp1.z + 0.13 * W)),
              color,
              'pelvis',
              0,
            );
        else
          s.add(
            place(
              rbox(piece === 'lantern' ? 0.06 : 0.11, piece === 'lantern' ? 0.09 : 0.13, 0.06, 0.012),
              at,
            ),
            piece === 'lantern' ? mix(color, '#ffd060', 0.5) : color,
            'pelvis',
            0.2,
          );
        break;
      }
      case 'rivets':
        for (let i = 0; i < 6; i++)
          s.add(
            place(
              ellipsoid(new Vector3(0.012, 0.012, 0.01), 6, 5),
              new Vector3(((i % 3) - 1) * 0.07, sp3.y + (i < 3 ? 0.04 : -0.04), chestZ),
            ),
            color,
            'spine_03',
            0,
          );
        break;
      default:
        break;
    }
  }
  void pal;
}

// ---- Gear: weapons, shields and capes, sculpted too. ----

/** A held weapon, its grip at the origin and its tip up (+y); a shield faces +z. */
function weapon(name: string, accent: string): { geo: BufferGeometry; color: string }[] {
  const out: { geo: BufferGeometry; color: string }[] = [];
  const C = SCULPT_COLORS;
  const two = /2H_/.test(name);
  if (/Sword|Knife|Dagger/.test(name)) {
    const len = /Knife|Dagger/.test(name) ? 0.24 : two ? 0.95 : 0.66;
    out.push({ geo: cyl(0.016, 0.016, 0.13, 8), color: C.leather });
    out.push({
      geo: place(rbox(two ? 0.2 : 0.16, 0.025, 0.035, 0.008), new Vector3(0, 0.075, 0)),
      color: C.gold,
    });
    out.push({
      geo: place(rbox(0.05, len, 0.012, 0.005), new Vector3(0, 0.09 + len / 2, 0)),
      color: C.metal,
    });
    out.push({
      geo: place(cone(0.025, 0.06, 4), new Vector3(0, 0.09 + len + 0.03, 0), {
        scale: new Vector3(1, 1, 0.25),
        rot: [0, Math.PI / 4, 0],
      }),
      color: C.metal,
    });
    out.push({
      geo: place(ellipsoid(new Vector3(0.022, 0.022, 0.022), 8, 6), new Vector3(0, -0.075, 0)),
      color: C.gold,
    });
  } else if (/Axe|Mace|Hammer/.test(name)) {
    const len = two ? 1.0 : 0.62;
    out.push({ geo: place(cyl(0.018, 0.02, len, 8), new Vector3(0, len / 2 - 0.12, 0)), color: C.wood });
    if (/Axe/.test(name)) {
      out.push({
        geo: place(
          rbox(two ? 0.26 : 0.18, two ? 0.2 : 0.15, 0.026, 0.01),
          new Vector3(two ? 0.1 : 0.075, len - 0.2, 0),
        ),
        color: C.metal,
      });
      out.push({ geo: place(rbox(0.04, 0.07, 0.04, 0.01), new Vector3(0, len - 0.2, 0)), color: C.dark });
    } else
      out.push({ geo: place(rbox(0.13, 0.13, 0.13, 0.03), new Vector3(0, len - 0.17, 0)), color: C.metal });
  } else if (/Staff|Spear/.test(name)) {
    const spear = /Spear/.test(name);
    out.push({ geo: place(cyl(0.02, 0.022, 1.65, 8), new Vector3(0, 0.25, 0)), color: C.wood });
    if (spear)
      out.push({
        geo: place(cone(0.038, 0.22, 4), new Vector3(0, 1.18, 0), { scale: new Vector3(1, 1, 0.35) }),
        color: C.metal,
      });
    else {
      out.push({
        geo: place(ellipsoid(new Vector3(0.065, 0.065, 0.065), 12, 10), new Vector3(0, 1.13, 0)),
        color: accent,
      });
      out.push({ geo: place(ring(0.07, 0.012), new Vector3(0, 1.07, 0)), color: C.gold });
    }
  } else if (/Wand/.test(name)) {
    out.push({ geo: place(cyl(0.011, 0.014, 0.36, 8), new Vector3(0, 0.12, 0)), color: C.wood });
    out.push({
      geo: place(ellipsoid(new Vector3(0.026, 0.03, 0.026), 8, 6), new Vector3(0, 0.32, 0)),
      color: accent,
    });
  } else if (/Bow/.test(name) && !/Crossbow/.test(name)) {
    const R = /Long/.test(name) ? 0.58 : 0.45;
    out.push({
      geo: new TorusGeometry(R, 0.016, 6, 24, Math.PI * 0.85)
        .rotateZ(-Math.PI * 0.425)
        .translate(-R + 0.03, 0, 0),
      color: C.wood,
    });
    out.push({ geo: place(cyl(0.003, 0.003, R * 1.8, 4), new Vector3(-R * 0.12, 0, 0)), color: C.white });
  } else if (/Crossbow/.test(name)) {
    out.push({ geo: place(rbox(0.05, 0.45, 0.05, 0.012), new Vector3(0, 0.12, 0)), color: C.wood });
    out.push({
      geo: place(
        new TorusGeometry(0.22, 0.014, 6, 16, Math.PI * 0.8).rotateZ(Math.PI * 0.1),
        new Vector3(0, 0.15, 0),
      ),
      color: C.metal,
    });
  } else if (/Spellbook|Tome/.test(name)) {
    out.push({ geo: rbox(0.17, 0.22, 0.055, 0.01), color: mix(accent, C.dark, 0.35) });
    out.push({ geo: place(rbox(0.15, 0.2, 0.06, 0.006), new Vector3(0.01, 0, 0)), color: C.paper });
  } else if (/Throwable/.test(name)) {
    out.push({ geo: ellipsoid(new Vector3(0.04, 0.04, 0.04), 8, 6), color: C.dark });
  }
  return out;
}

function shieldParts(name: string, color: string): { geo: BufferGeometry; color: string }[] {
  const C = SCULPT_COLORS;
  if (/Round|Badge|Spike/.test(name))
    return [
      { geo: place(cyl(0.27, 0.27, 0.035, 24), new Vector3(), { rot: [Math.PI / 2, 0, 0] }), color },
      { geo: place(ring(0.27, 0.018), new Vector3(), { rot: [Math.PI / 2, 0, 0] }), color: C.metal },
      {
        geo: place(ellipsoid(new Vector3(0.06, 0.06, 0.04), 10, 8), new Vector3(0, 0, 0.02)),
        color: C.metal,
      },
    ];
  return [
    { geo: rbox(0.4, 0.56, 0.04, 0.03), color },
    { geo: place(rbox(0.44, 0.04, 0.045, 0.012), new Vector3(0, 0.22, 0.005)), color: C.metal },
    {
      geo: place(rbox(0.07, 0.42, 0.045, 0.012), new Vector3(0, -0.03, 0.006)),
      color: mix(color, '#f0e0b0', 0.55),
    },
  ];
}

function gear(s: Sculptor, input: SculptInput, pal: Palette): void {
  const { human: hl } = input;
  const sp3 = s.p('spine_03');
  const accent = mix(hl.cloth, '#ffffff', 0.25);
  for (const name of input.props) {
    if (/Cape|Cloak/.test(name)) {
      const color = mix(hl.cloth, SCULPT_COLORS.dark, 0.2);
      const top = sp3.y + 0.13;
      const h = top - 0.3;
      s.add(
        place(
          new CylinderGeometry(0.2 * hl.shape.chest, 0.34, h, 16, 4, true, Math.PI * 0.62, Math.PI * 0.76),
          new Vector3(0, top - h / 2, sp3.z - 0.02),
        ),
        color,
        'spine_03',
        0.35,
      );
      continue;
    }
    if (/Shield/.test(name)) {
      const lo = s.idleP('lowerarm_l');
      const hand = s.idleP('hand_l');
      if (!lo || !hand) continue;
      const at = lo.lerp(hand, 0.45).add(new Vector3(-0.06, 0, 0.02));
      const q = new Quaternion().setFromUnitVectors(
        new Vector3(0, 0, 1),
        new Vector3(-1, 0, 0.35).normalize(),
      );
      for (const p of shieldParts(name, mix(hl.cloth2, hl.cloth, 0.3)))
        s.addHeld(p.geo.applyQuaternion(q).translate(at.x, at.y, at.z), p.color, 'lowerarm_l');
      continue;
    }
    const left = /Offhand|Spellbook/.test(name);
    const side = left ? 'l' : 'r';
    const idx = s.idleP(`index_01_${side}`);
    const pk = s.idleP(`pinky_01_${side}`);
    const hand = s.idleP(`hand_${side}`);
    if (!idx || !pk || !hand) continue;
    const parts = weapon(name, accent);
    if (parts.length === 0) continue;
    // The grip: between the knuckles, a little into the palm, in the idle stance.
    const fwd = idx.add(pk).multiplyScalar(0.5).lerp(hand, 0.35);
    const out = side === 'r' ? 1 : -1;
    const dir = /Staff|Spear/.test(name)
      ? new Vector3(0, 1, 0.08)
      : /Bow/.test(name) && !/Crossbow/.test(name)
        ? new Vector3(0, 1, 0.1)
        : /Crossbow/.test(name)
          ? new Vector3(0, 0.1, 1)
          : /2H_/.test(name)
            ? new Vector3(-0.2 * out, 0.55, 0.8)
            : /Spellbook/.test(name)
              ? new Vector3(0, 1, 0)
              : /Knife|Wand|Throwable/.test(name)
                ? new Vector3(0, 0.3, 1)
                : new Vector3(0, 0.45, 1);
    const q = new Quaternion().setFromUnitVectors(Y, dir.normalize());
    for (const p of parts)
      s.addHeld(p.geo.applyQuaternion(q).translate(fwd.x, fwd.y, fwd.z), p.color, `hand_${side}`);
  }
  void pal;
}

/** Sculpt a unit: one skinned geometry on SCULPT_BONES, in the model's rest space (metres, +z forward). */
export function sculptFigure(input: SculptInput, frame: SculptFrame): BufferGeometry {
  const s = new Sculptor(frame);
  const f = input.figure;
  const garb = garbOf(f);
  const pal = palette(f, input.human, garb);
  body(s, f, input.human, pal, garb);
  if (f.head !== 'own') headOf(s, f.head, input.human, pal);
  garbOn(s, input.human, garb, pal);
  gear(s, input, pal);
  return s.build();
}

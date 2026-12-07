import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type Material,
} from 'three';
import { inkArena, type WorldLook } from './ink';

/**
 * The lineup bench (2026-12-07, design pick D "Wooden bench"): one long plank seat on legs, so the word
 * bench becomes the thing. Units stand on the seat; an empty place on it carries a chalk cross. The wood
 * goes through the world ink patch so it reads as part of the drawn land, and a soft contact shadow sits
 * it on the ground.
 */
export const BENCH_LOOK = {
  /** Seat: its top's height (units stand here), thickness, depth across the row and overhang past the end slots. */
  seat: { top: 0.3, thick: 0.08, depth: 0.76, overhang: 0.05 },
  /** Legs: square posts, one pair (front and back) every this many slots, at least two pairs. */
  leg: { size: 0.14, every: 2.4, inset: 0.15, depthInset: 0.1 },
  wood: { seat: 0x9a6a3c, leg: 0x7a5130 },
  /** Two ink lines along the seat split it into three planks. */
  plank: { at: [-0.13, 0.13] as const, width: 0.018, opacity: 0.45 },
  /** The chalk cross on an empty place: arm length, stroke width and opacity. */
  chalk: { arm: 0.42, width: 0.045, color: 0xfff6e1, opacity: 0.75 },
  shadow: { offset: [0.08, 0.12] as const, grow: 0.12, opacity: 0.22 },
} as const;

/** Which bench slots hold a unit, from the lineup's spots. */
export function benchTaken(
  size: number,
  spots: readonly { kind: 'board' | 'bench'; index?: number }[],
): boolean[] {
  const taken = Array.from({ length: Math.max(0, size) }, () => false);
  for (const s of spots)
    if (s.kind === 'bench' && s.index !== undefined && s.index >= 0 && s.index < size) taken[s.index] = true;
  return taken;
}

/** Where the leg pairs stand along a seat from x0 to x1 holding `slots` places. */
export function legXs(x0: number, x1: number, slots: number): number[] {
  const { every, inset } = BENCH_LOOK.leg;
  const pairs = Math.max(2, Math.round(slots / every) + 1);
  const a = x0 + inset;
  const b = x1 - inset;
  return Array.from({ length: pairs }, (_, k) => a + ((b - a) * k) / (pairs - 1));
}

export interface BenchSlots {
  readonly group: Group;
  /** Shows each slot as taken (bare wood) or empty (chalk cross). */
  setTaken(taken: readonly boolean[]): void;
  dispose(): void;
}

/** Builds the bench at these world positions (x, z on the ground), one place per position, in a row along x. */
export function buildBenchSlots(at: readonly { x: number; z: number }[], look: WorldLook): BenchSlots {
  const L = BENCH_LOOK;
  const group = new Group();
  const geos: { dispose(): void }[] = [];
  const mats: Material[] = [];
  const geo = <T extends { dispose(): void }>(g: T): T => (geos.push(g), g);
  const mat = <T extends Material>(m: T): T => (mats.push(m), m);
  const crosses: Mesh[][] = [];
  if (at.length > 0) {
    const xs = at.map((p) => p.x);
    const z = at.reduce((s, p) => s + p.z, 0) / at.length;
    const x0 = Math.min(...xs) - 0.5 + L.seat.overhang;
    const x1 = Math.max(...xs) + 0.5 - L.seat.overhang;
    const len = x1 - x0;
    const cx = (x0 + x1) / 2;
    const seatMat = mat(new MeshStandardMaterial({ color: L.wood.seat, roughness: 0.85, metalness: 0 }));
    const legMat = mat(new MeshStandardMaterial({ color: L.wood.leg, roughness: 0.9, metalness: 0 }));
    const flat = (m: Mesh, y: number): Mesh => {
      m.rotation.x = -Math.PI / 2;
      m.position.y = y;
      return m;
    };

    const shadow = flat(
      new Mesh(
        geo(new PlaneGeometry(len + L.shadow.grow, L.seat.depth + L.shadow.grow)),
        mat(
          new MeshBasicMaterial({
            color: 0x3c230a,
            transparent: true,
            opacity: L.shadow.opacity,
            depthWrite: false,
          }),
        ),
      ),
      0.004,
    );
    shadow.position.x = cx + L.shadow.offset[0];
    shadow.position.z = z + L.shadow.offset[1];
    shadow.renderOrder = -1;
    group.add(shadow);

    const legH = L.seat.top - L.seat.thick;
    const legGeo = geo(new BoxGeometry(L.leg.size, legH, L.leg.size));
    const dz = L.seat.depth / 2 - L.leg.depthInset;
    for (const lx of legXs(x0, x1, at.length))
      for (const side of [-1, 1]) {
        const leg = new Mesh(legGeo, legMat);
        leg.position.set(lx, legH / 2, z + side * dz);
        leg.castShadow = true;
        group.add(leg);
      }

    const seat = new Mesh(geo(new BoxGeometry(len, L.seat.thick, L.seat.depth)), seatMat);
    seat.position.set(cx, L.seat.top - L.seat.thick / 2, z);
    seat.castShadow = seat.receiveShadow = true;
    seat.name = 'bench-seat';
    group.add(seat);

    const lineMat = mat(
      new MeshBasicMaterial({
        color: 0x2a1f12,
        transparent: true,
        opacity: L.plank.opacity,
        depthWrite: false,
      }),
    );
    const lineGeo = geo(new PlaneGeometry(len, L.plank.width));
    for (const dzLine of L.plank.at) {
      const line = flat(new Mesh(lineGeo, lineMat), L.seat.top + 0.003);
      line.position.x = cx;
      line.position.z = z + dzLine;
      group.add(line);
    }

    const chalkMat = mat(
      new MeshBasicMaterial({
        color: L.chalk.color,
        transparent: true,
        opacity: L.chalk.opacity,
        depthWrite: false,
      }),
    );
    const armGeo = geo(new PlaneGeometry(L.chalk.arm, L.chalk.width));
    for (const p of at) {
      const pair = [Math.PI / 4, -Math.PI / 4].map((turn) => {
        const arm = new Mesh(armGeo, chalkMat);
        arm.rotation.set(-Math.PI / 2, 0, turn);
        arm.position.set(p.x, L.seat.top + 0.006, p.z);
        arm.renderOrder = 1;
        group.add(arm);
        return arm;
      });
      crosses.push(pair);
    }
  }
  inkArena(group, look);
  const setTaken = (taken: readonly boolean[]): void => {
    crosses.forEach((pair, i) => {
      for (const arm of pair) arm.visible = taken[i] !== true;
    });
  };
  setTaken([]);
  return {
    group,
    setTaken,
    dispose() {
      group.removeFromParent();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

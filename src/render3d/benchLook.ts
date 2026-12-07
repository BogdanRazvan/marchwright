import {
  BoxGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  SRGBColorSpace,
  type Material,
  type Texture,
} from 'three';
import { maskFloor, type WorldLook } from './ink';

/**
 * The lineup bench (2026-12-07, design pick A "Tidy slabs"): slabs in the board's sand tone instead of
 * bright paper, so the units on them read first. A taken slot is a solid slab with an ink square;
 * an empty one is a thin, half-clear slab with a dashed ink outline. A soft contact shadow sits each
 * slab on the ground.
 */
export const BENCH_LOOK = {
  /** Slab top colour: the board's sand, a step lighter. */
  color: 0xe6d3ad,
  taken: { size: 0.88, height: 0.07 },
  empty: { size: 0.88, height: 0.03, opacity: 0.45 },
  /** The ink square on a taken slab. */
  rim: { inner: 0.36, outer: 0.385, opacity: 0.4 },
  /** The dashed outline on an empty slab: dash and gap as a share of the side. */
  dash: { dash: 0.09, gap: 0.06, width: 0.018, inset: 0.12, opacity: 0.55 },
  shadow: { offset: [0.06, 0.08] as const, grow: 0.06, opacity: 0.22 },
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

/** A dashed square outline on a clear canvas (null where there is no DOM, as in tests). */
function dashTexture(): Texture | null {
  if (typeof document === 'undefined') return null;
  const n = 256;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  if (!g) return null;
  const { dash, gap, width, inset } = BENCH_LOOK.dash;
  const a = n * inset;
  const side = n - 2 * a;
  g.strokeStyle = '#2a1f12';
  g.lineWidth = n * width;
  g.setLineDash([side * dash, side * gap]);
  g.lineDashOffset = -side * gap * 0.5;
  g.strokeRect(a, a, side, side);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export interface BenchSlots {
  readonly group: Group;
  /** Shows each slot as taken or empty. */
  setTaken(taken: readonly boolean[]): void;
  dispose(): void;
}

/** Builds the bench's slabs at these world positions (x, z on the ground). */
export function buildBenchSlots(at: readonly { x: number; z: number }[], look: WorldLook): BenchSlots {
  const L = BENCH_LOOK;
  const group = new Group();
  const solid = new MeshStandardMaterial({ color: L.color, roughness: 0.9, metalness: 0 });
  const clear = new MeshStandardMaterial({
    color: L.color,
    roughness: 0.9,
    metalness: 0,
    transparent: true,
    opacity: L.empty.opacity,
    depthWrite: false,
  });
  const rimMat = new MeshBasicMaterial({
    color: 0x2a1f12,
    transparent: true,
    opacity: L.rim.opacity,
    depthWrite: false,
  });
  const tex = dashTexture();
  const dashMat = new MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: L.dash.opacity,
    depthWrite: false,
    ...(tex ? { map: tex } : { visible: false }),
  });
  const shadowMat = new MeshBasicMaterial({
    color: 0x3c230a,
    transparent: true,
    opacity: L.shadow.opacity,
    depthWrite: false,
  });
  const takenGeo = new BoxGeometry(L.taken.size, L.taken.height, L.taken.size);
  const emptyGeo = new BoxGeometry(L.empty.size, L.empty.height, L.empty.size);
  const rimGeo = new RingGeometry(L.rim.inner, L.rim.outer, 4, 1, Math.PI / 4);
  const dashGeo = new PlaneGeometry(L.empty.size, L.empty.size);
  const shadowGeo = new PlaneGeometry(L.taken.size + L.shadow.grow, L.taken.size + L.shadow.grow);
  const slots = at.map(({ x, z }) => {
    const shadow = new Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x + L.shadow.offset[0], 0.004, z + L.shadow.offset[1]);
    shadow.renderOrder = -1;
    const full = new Mesh(takenGeo, solid);
    full.position.set(x, L.taken.height / 2, z);
    full.receiveShadow = true;
    const rim = new Mesh(rimGeo, rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(x, L.taken.height + 0.005, z);
    const empty = new Mesh(emptyGeo, clear);
    empty.position.set(x, L.empty.height / 2, z);
    const dash = new Mesh(dashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, L.empty.height + 0.005, z);
    group.add(shadow, full, rim, empty, dash);
    return { full, rim, empty, dash };
  });
  maskFloor(group, look);
  const setTaken = (taken: readonly boolean[]): void => {
    slots.forEach((s, i) => {
      const on = taken[i] === true;
      s.full.visible = s.rim.visible = on;
      s.empty.visible = s.dash.visible = !on;
    });
  };
  setTaken([]);
  return {
    group,
    setTaken,
    dispose() {
      group.removeFromParent();
      for (const g of [takenGeo, emptyGeo, rimGeo, dashGeo, shadowGeo]) g.dispose();
      for (const m of [solid, clear, rimMat, dashMat, shadowMat] as Material[]) m.dispose();
      tex?.dispose();
    },
  };
}

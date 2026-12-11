/**
 * A chasm in the battlefield (spec 0112): a jagged black split with a glowing edge and broken earth
 * around it, as wide as `open` (0 to 1) says. One split runs the board's width; a second may cross it.
 */
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';

type At = { readonly x: number; readonly y: number };

/** The layers from the ground up: broken earth, ink, glowing rock, the dark. Half widths in cells. */
const LAYERS = [
  ['#b8a584', 0.46, 0.012],
  ['#2a211c', 0.38, 0.016],
  ['#c2561e', 0.32, 0.02],
  ['#150d0b', 0.25, 0.024],
] as const;

/** Steps of the jagged edge per cell. */
const STEPS = 4;

/** A repeatable 0..1 for edge point `i`, so a split looks the same on every replay. */
const noise = (i: number): number => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/** A jagged strip along +x, `length` cells long and centred, pointed at both ends. */
function strip(length: number, half: number, seed: number): BufferGeometry {
  const n = Math.round(length * STEPS);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * length;
    const taper = Math.min(1, (Math.min(i, n - i) + 0.6) / 2);
    // Every layer shares the edge's zigzag, so they stay nested.
    const up = half * taper + (noise(seed + i) - 0.5) * 0.18 * taper;
    const down = half * taper + (noise(seed + i + 500) - 0.5) * 0.18 * taper;
    pos.push(x, 0, -up, x, 0, down);
    if (i > 0) {
      const b = i * 2;
      idx.push(b - 2, b - 1, b, b - 1, b + 1, b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  return g;
}

export interface ChasmLook {
  readonly group: Group;
  /** How far open it is, 0 to 1. */
  open(k: number): void;
  dispose(): void;
}

/** The chasm over `cells`; `toWorld` gives a cell's place on the ground. */
export function buildChasm(cells: readonly At[], toWorld: (c: At) => Vector3): ChasmLook {
  const group = new Group();
  const splits: Group[] = [];
  const row = cells[0]?.y ?? 0;
  const across = cells.filter((c) => c.y === row);
  const rest = cells.filter((c) => c.y !== row);
  const col = rest.length > 0 ? [...rest, { x: rest[0]!.x, y: row }].sort((a, b) => a.y - b.y) : [];
  for (const line of [across, col]) {
    const first = line[0];
    const last = line[line.length - 1];
    if (!first || !last) continue;
    const a = toWorld(first);
    const b = toWorld(last);
    const split = new Group();
    split.position.set((a.x + b.x) / 2, Math.max(a.y, b.y), (a.z + b.z) / 2);
    if (line === col) split.rotation.y = Math.PI / 2;
    for (const [i, [color, half, lift]] of LAYERS.entries()) {
      const m = new Mesh(
        strip(line.length, half, first.x * 31 + first.y * 57),
        new MeshBasicMaterial({ color, depthWrite: false, transparent: true, opacity: i === 0 ? 0.8 : 1 }),
      );
      m.position.y = lift;
      // Layer by layer, so where two splits cross the dark of one covers the edge of the other.
      m.renderOrder = 1 + i * 0.1;
      split.add(m);
    }
    splits.push(split);
    group.add(split);
  }
  const all = splits.flatMap((s) => s.children as Mesh[]);
  return {
    group,
    open: (k) => {
      for (const s of splits) s.scale.z = Math.max(0.02, k);
    },
    dispose: () => {
      group.removeFromParent();
      for (const m of all) {
        m.geometry.dispose();
        (m.material as MeshBasicMaterial).dispose();
      }
    },
  };
}

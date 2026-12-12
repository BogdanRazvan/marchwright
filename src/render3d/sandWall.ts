/**
 * A wall of sand (spec 0114, the Sand Warden): a low ridge of packed sand along a row of cells, with a
 * lighter crest and a haze of blown sand over it. `rise` (0 to 1) lifts it out of the ground.
 */
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, type Vector3 } from 'three';

type At = { readonly x: number; readonly y: number };

/** Body, crest and haze: colour, height, depth across the row, opacity. */
const LAYERS = [
  ['#b98f55', 0.42, 0.34, 1],
  ['#e2c48a', 0.08, 0.26, 1],
  ['#f0dcae', 0.62, 0.5, 0.22],
] as const;

/** A repeatable 0..1 for cell `i`, so a wall looks the same on every replay. */
const noise = (i: number): number => {
  const s = Math.sin(i * 91.7 + 3.1) * 43758.5453;
  return s - Math.floor(s);
};

export interface SandWallLook {
  readonly group: Group;
  rise(k: number): void;
  dispose(): void;
}

export function buildSandWall(cells: readonly At[], toWorld: (c: At) => Vector3): SandWallLook {
  const group = new Group();
  const meshes: Mesh[] = [];
  for (const [i, c] of cells.entries()) {
    const p = toWorld(c);
    const h = 0.85 + noise(c.x * 7 + c.y * 13 + i) * 0.3;
    let y = 0;
    for (const [color, height, depth, opacity] of LAYERS) {
      const tall = height * h;
      const m = new Mesh(
        new BoxGeometry(0.98, tall, depth),
        new MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }),
      );
      // The haze stands over the whole wall; body and crest stack.
      const base = opacity < 1 ? 0 : y;
      m.position.set(p.x, p.y + base + tall / 2, p.z);
      if (opacity >= 1) y += tall;
      meshes.push(m);
      group.add(m);
    }
  }
  return {
    group,
    rise: (k) => {
      group.scale.y = Math.max(0.02, k);
    },
    dispose: () => {
      group.removeFromParent();
      for (const m of meshes) {
        m.geometry.dispose();
        (m.material as MeshBasicMaterial).dispose();
      }
    },
  };
}

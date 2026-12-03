import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { buildLife } from '../src/render3d/arenaLife';
import { ARENA_THEME_IDS } from '../src/render3d/arenaThemes';

/** Arena life (2026-12-03): every arena has something moving, as a pure function of time. */
describe('arena life', () => {
  const E = 4;
  const spots = { smoke: [new Vector3(5, 0.2, -2)], perches: [new Vector3(0, 0.56, -5)] };
  /** Every mesh's world position, and every instance's, flattened. */
  const snapshot = (life: ReturnType<typeof buildLife>): number[] => {
    const out: number[] = [];
    const m = new Matrix4();
    const p = new Vector3();
    for (const root of [life.group, life.air]) {
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        if (o instanceof InstancedMesh) {
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, m);
            p.setFromMatrixPosition(m);
            out.push(p.x, p.y, p.z);
          }
        } else if (o instanceof Mesh) {
          o.getWorldPosition(p);
          out.push(p.x, p.y, p.z);
        }
      });
    }
    return out;
  };

  it('gives every arena creatures or air, and moves them over time', () => {
    for (const id of ARENA_THEME_IDS) {
      const life = buildLife(id, E, spots);
      const a = snapshot(life);
      expect(a.length, id).toBeGreaterThan(0);
      life.update(3.7);
      const b = snapshot(life);
      expect(b.every(Number.isFinite), id).toBe(true);
      expect(
        b.some((v, i) => Math.abs(v - (a[i] ?? 0)) > 1e-4),
        `${id} moves`,
      ).toBe(true);
    }
  });

  it('draws the same frame for the same time', () => {
    for (const id of ARENA_THEME_IDS) {
      const one = buildLife(id, E, spots);
      const two = buildLife(id, E, spots);
      one.update(1.5);
      two.update(9);
      two.update(1.5);
      expect(snapshot(two), id).toEqual(snapshot(one));
    }
  });

  it('keeps the air in its own group, apart from the outlined creatures', () => {
    const barrow = buildLife('barrow_field', E, spots);
    expect(barrow.air.children.length).toBeGreaterThan(0);
    expect(barrow.group.children.length).toBeGreaterThan(0);
  });
});

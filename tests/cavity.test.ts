import { describe, expect, it } from 'vitest';
import { BoxGeometry, BufferAttribute, BufferGeometry } from 'three';
import { bakeCavity } from '../src/render3d/models';

const cavity = (g: BufferGeometry): Float32Array => {
  const a = g.getAttribute('mwCavity');
  if (!a) throw new Error('not baked');
  return a.array as Float32Array;
};

/** A V-shaped groove (two walls meeting at a valley along x), indexed, normals pointing up. */
function groove(): BufferGeometry {
  // Rows across the groove: left rim, valley floor, right rim; three columns along x.
  const pos: number[] = [];
  const nor: number[] = [];
  for (const x of [-1, 0, 1]) {
    for (const [z, y] of [
      [-1, 1],
      [0, 0],
      [1, 1],
    ] as const) {
      pos.push(x, y, z);
      nor.push(0, 1, 0);
    }
  }
  const index: number[] = [];
  for (let c = 0; c < 2; c++)
    for (let r = 0; r < 2; r++) {
      const a = c * 3 + r;
      const b = a + 1;
      const d = a + 3;
      const e = d + 1;
      index.push(a, d, b, b, d, e);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(index);
  return g;
}

describe('crease and edge bake', () => {
  it('marks the edges of a box as convex ridges (negative)', () => {
    const box = new BoxGeometry(1, 1, 1);
    bakeCavity(box);
    const c = cavity(box);
    expect(c.length).toBe(box.getAttribute('position').count);
    // Every box vertex is a corner: its neighbours across the edges fall away below its face.
    for (const v of c) expect(v).toBeLessThan(-0.2);
  });

  it('marks the floor of a groove as a crease (positive)', () => {
    const g = groove();
    bakeCavity(g);
    const c = cavity(g);
    // Valley floor vertices (the middle of each row of three) sit below their neighbours.
    for (const i of [1, 4, 7]) expect(c[i]).toBeGreaterThan(0.5);
  });

  it('stays in [-1, 1] and is computed once per geometry', () => {
    const g = groove();
    bakeCavity(g);
    const first = g.getAttribute('mwCavity');
    bakeCavity(g);
    expect(g.getAttribute('mwCavity')).toBe(first);
    for (const v of cavity(g)) {
      expect(v).toBeGreaterThanOrEqual(-1);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it('reads flat faces as neither', () => {
    const g = new BufferGeometry();
    g.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1]), 3),
    );
    g.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    bakeCavity(g);
    for (const v of cavity(g)) expect(Math.abs(v)).toBeLessThan(1e-6);
  });
});

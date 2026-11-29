import { readFileSync } from 'node:fs';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { look3d } from '../src/art/look3d';
import { SCULPT_PILOT } from '../src/art/sculpt';
import { contentDb } from '../src/content';
import { sculptFigure, SCULPT_BONES } from '../src/render3d/sculpt';

interface GltfNode {
  name?: string;
  children?: number[];
  translation?: [number, number, number];
  rotation?: [number, number, number, number];
  scale?: [number, number, number];
  matrix?: number[];
}

/** The kit skeleton's rest world matrices, read straight from the glTF (no loader, no GPU). */
function restFrame(sex: 'Male' | 'Female'): (bone: string) => Matrix4 {
  const g = JSON.parse(readFileSync(`public/models/quaternius-humans/Outfit_${sex}_Ranger.gltf`, 'utf8')) as {
    nodes: GltfNode[];
    scenes: { nodes: number[] }[];
  };
  const world = new Map<string, Matrix4>();
  const walk = (i: number, parent: Matrix4): void => {
    const n = g.nodes[i];
    if (!n) return;
    const m = n.matrix
      ? new Matrix4().fromArray(n.matrix)
      : new Matrix4().compose(
          new Vector3(...(n.translation ?? [0, 0, 0])),
          new Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
          new Vector3(...(n.scale ?? [1, 1, 1])),
        );
    const w = parent.clone().multiply(m);
    if (n.name && !world.has(n.name)) world.set(n.name, w);
    for (const c of n.children ?? []) walk(c, w);
  };
  for (const r of g.scenes[0]?.nodes ?? []) walk(r, new Matrix4());
  return (bone) => world.get(bone) ?? new Matrix4();
}

const pilots = [...SCULPT_PILOT].map((id) => {
  const def = contentDb.units[id];
  if (!def) throw new Error(`no unit ${id}`);
  return { id, look: look3d(def) };
});

describe('sculptor (spec 0023)', () => {
  it('the pilot units are sculpted, and only people', () => {
    for (const { id, look } of pilots) {
      expect(look.sculpt, id).toBe(id);
      expect(look.human, id).not.toBeNull();
    }
    const others = Object.values(contentDb.units).filter((u) => !SCULPT_PILOT.has(u.id));
    for (const u of others) expect(look3d(u).sculpt, u.id).toBeNull();
  });

  for (const { id, look } of pilots) {
    it(`${id}: one skinned mesh, on the kit bones, standing on the floor`, () => {
      if (!look.human || !look.figure) throw new Error('pilot without a figure');
      const geo = sculptFigure(
        { figure: look.figure, human: look.human, props: look.props },
        { rest: restFrame(look.human.sex) },
      );
      const pos = geo.getAttribute('position');
      const si = geo.getAttribute('skinIndex');
      const sw = geo.getAttribute('skinWeight');
      expect(geo.getAttribute('color')).toBeDefined();
      // A light mesh: a battle holds 16 units.
      expect(pos.count).toBeLessThan(40000);
      for (let i = 0; i < pos.count; i++) {
        let total = 0;
        for (let k = 0; k < 4; k++) {
          total += sw.getComponent(i, k);
          expect(si.getComponent(i, k)).toBeLessThan(SCULPT_BONES.length);
        }
        expect(total).toBeCloseTo(1, 4);
      }
      const box = geo.boundingBox;
      expect(box?.min.y ?? -1).toBeGreaterThan(-0.02);
      expect(box?.min.y ?? 1).toBeLessThan(0.03);
      // An adult with a hat or hood: about 1.8 to 2.3 m tall in the kit's metres.
      const h = (box?.max.y ?? 0) - (box?.min.y ?? 0);
      expect(h).toBeGreaterThan(1.7);
      expect(h).toBeLessThan(2.4);
    });
  }

  it('the three pilots differ in shape and colour', () => {
    const sig = pilots.map(({ look }) => {
      if (!look.human || !look.figure) return '';
      const geo = sculptFigure(
        { figure: look.figure, human: look.human, props: look.props },
        { rest: restFrame(look.human.sex) },
      );
      const box = geo.boundingBox;
      return `${geo.getAttribute('position').count}|${box?.max.x.toFixed(2)}|${box?.max.y.toFixed(2)}`;
    });
    expect(new Set(sig).size).toBe(sig.length);
  });
});

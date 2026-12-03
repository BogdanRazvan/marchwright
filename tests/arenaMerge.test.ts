import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
} from 'three';
import { describe, expect, it } from 'vitest';
import { mergeArena } from '../src/render3d/arena';

/** Spec 0018: the static arena is drawn as one mesh per material and shadow role. */
describe('arena merge', () => {
  it('merges meshes by material and shadow role, keeping tints and positions', () => {
    const stone = new MeshStandardMaterial();
    const wood = new MeshStandardMaterial();
    const src = new Group();
    const add = (mat: MeshStandardMaterial, x: number, cast: boolean, tint?: Color): void => {
      const m = new Mesh(new BoxGeometry(1, 1, 1), mat);
      m.position.x = x;
      m.castShadow = cast;
      if (tint) (m.userData as { tint?: Color }).tint = tint;
      src.add(m);
    };
    add(stone, 0, false, new Color(0.5, 0.25, 1));
    add(stone, 3, false);
    add(stone, 6, true);
    add(wood, 9, true);
    const out = mergeArena(src);
    expect(out.children).toHaveLength(3);
    const floor = out.children.find((c) => c instanceof Mesh && !c.castShadow) as Mesh;
    const col = floor.geometry.getAttribute('color');
    expect(col.getX(0)).toBeCloseTo(0.5);
    expect(col.getY(0)).toBeCloseTo(0.25);
    // The untinted piece stays white, and positions are baked in.
    expect(col.getX(col.count - 1)).toBeCloseTo(1);
    floor.geometry.computeBoundingBox();
    expect(floor.geometry.boundingBox?.max.x).toBeCloseTo(3.5);
    expect((floor.material as MeshStandardMaterial).vertexColors).toBe(true);
  });

  it('takes geometry without an index or uv, keeps what it cannot merge, and fixes mirrored pieces', () => {
    const mat = new MeshStandardMaterial();
    const src = new Group();
    // A bare triangle: no index, no uv.
    const tri = new BufferGeometry();
    tri.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
    src.add(new Mesh(tri, mat));
    // A mirrored copy of the same triangle: its winding must come back the right way round.
    const mirrored = new Mesh(tri.clone(), mat);
    mirrored.scale.x = -1;
    src.add(mirrored);
    // Several materials: kept as is.
    const multi = new Mesh(new BoxGeometry(1, 1, 1), [mat, new MeshStandardMaterial()]);
    src.add(multi);
    const out = mergeArena(src);
    expect(out.children).toHaveLength(2);
    expect(out.children).toContain(multi);
    const merged = out.children.find((c) => c !== multi) as Mesh;
    expect(merged.geometry.getAttribute('uv')).toBeDefined();
    const idx = merged.geometry.index;
    expect(idx?.count).toBe(6);
    // Second triangle (mirrored) has its last two corners swapped.
    expect([idx?.getX(3), idx?.getX(4), idx?.getX(5)]).toEqual([3, 5, 4]);
  });

  it('keeps a piece’s own vertex colours under its tint when it asks to', () => {
    const src = new Group();
    const geo = new BoxGeometry(1, 1, 1);
    const n = geo.getAttribute('position').count;
    geo.setAttribute('color', new BufferAttribute(new Float32Array(n * 3).fill(0.5), 3));
    const m = new Mesh(geo, new MeshStandardMaterial());
    (m.userData as { keepColors?: boolean; tint?: Color }).keepColors = true;
    (m.userData as { tint?: Color }).tint = new Color(1, 0.5, 1);
    src.add(m);
    const col = (mergeArena(src).children[0] as Mesh).geometry.getAttribute('color');
    expect(col.getX(0)).toBeCloseTo(0.5);
    expect(col.getY(0)).toBeCloseTo(0.25);
  });
});

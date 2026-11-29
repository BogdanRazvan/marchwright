import { readFileSync } from 'node:fs';
import { Mesh, Vector3, type Object3D } from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { describe, expect, it } from 'vitest';
import { look3d } from '../src/art/look3d';
import { PUPPET_BONES, puppetPoints } from '../src/art/puppet';
import { contentDb } from '../src/content';
import { buildPuppet, puppetFacer } from '../src/render3d/puppet';

const PILOT = ['marshal', 'mage_archmage', 'genin', 'ranger_warden', 'iron_shogun'];

/** A KayKit body parsed without its textures (Node has no image decoding). */
async function load(): Promise<GLTF> {
  const buf = readFileSync('public/models/kaykit/Knight.glb');
  const len = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + len).toString()) as Record<string, unknown>;
  delete json.images;
  delete json.textures;
  delete json.samplers;
  for (const m of (json.materials as
    { pbrMetallicRoughness?: { baseColorTexture?: unknown } }[] | undefined) ?? [])
    delete m.pbrMetallicRoughness?.baseColorTexture;
  const jb = Buffer.from(JSON.stringify(json));
  const jc = Buffer.concat([jb, Buffer.alloc((4 - (jb.length % 4)) % 4, 0x20)]);
  const bin = buf.subarray(20 + len);
  const head = Buffer.alloc(20);
  head.write('glTF', 0);
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(20 + jc.length + bin.length, 8);
  head.writeUInt32LE(jc.length, 12);
  head.write('JSON', 16);
  const glb = Buffer.concat([head, jc, bin]);
  return new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
}

describe('paper puppets (spec 0020)', () => {
  it('every unit is a puppet; the five pilots keep their hand drawings', () => {
    for (const u of Object.values(contentDb.units)) expect(look3d(u).puppet, u.id).not.toBeNull();
    for (const id of PILOT) {
      const def = contentDb.units[id];
      expect(def ? look3d(def).puppet?.pal.metal : undefined, id).toBeDefined();
    }
  });

  it('no two units share a puppet drawing', () => {
    const seen = new Map<string, string>();
    for (const u of Object.values(contentDb.units)) {
      const p = look3d(u).puppet;
      const sig = JSON.stringify(p?.pieces.map((x) => [x.bone, x.pts, p.pal[x.role]]));
      expect(seen.get(sig), `${u.id} draws like ${seen.get(sig)}`).toBeUndefined();
      seen.set(sig, u.id);
    }
  });

  it('every piece has a known bone, a palette colour and a real polygon', () => {
    for (const u of Object.values(contentDb.units)) {
      const id = u.id;
      const p = look3d(u).puppet;
      expect(p, id).not.toBeNull();
      for (const piece of p?.pieces ?? []) {
        expect(PUPPET_BONES, id).toContain(piece.bone);
        expect(p?.pal[piece.role], `${id} ${piece.role}`).toMatch(/^#[0-9a-f]{6}$/i);
        const pts = puppetPoints(piece);
        expect(pts.length, id).toBeGreaterThanOrEqual(3);
        for (const [x, y] of pts) {
          expect(Number.isFinite(x) && Number.isFinite(y), id).toBe(true);
          expect(y, id).toBeLessThanOrEqual(352);
          expect(y, id).toBeGreaterThan(-60);
        }
      }
    }
  });

  it('builds cards on the bones and hides the model’s own meshes', async () => {
    const knight = await load();
    const root = cloneSkinned(knight.scene);
    const def = contentDb.units.marshal;
    const p = def ? look3d(def).puppet : null;
    if (!p) throw new Error('no puppet');
    const idle = knight.animations.find((c) => c.name === 'Idle');
    const top = buildPuppet(root, p, idle);
    expect(top).toBeGreaterThan(0.5);
    const cards: Object3D[] = [];
    let ownShown = 0;
    root.traverse((o) => {
      if (o instanceof Mesh && o.name === 'puppet') cards.push(o);
      else if (o instanceof Mesh && o.visible) ownShown++;
    });
    // Merged per bone (glowing pieces apart): fewer meshes than pieces, at least one.
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.length).toBeLessThan(p.pieces.length);
    expect(ownShown).toBe(0);
    // Each card hangs under a bone, so clips drive it.
    for (const c of cards) expect((c.parent?.parent as { isBone?: boolean } | null)?.isBone).toBe(true);
  });

  it('faces side-on and flips like a card toward where the unit turns', () => {
    const root = { rotation: { y: 0 }, scale: { x: 1, y: 1, z: 1 } } as unknown as Object3D;
    const face = puppetFacer(root);
    const right = new Vector3(1, 0, 0);
    face(Math.PI / 2, right, 1); // turned toward screen right
    expect(root.rotation.y).toBeCloseTo(Math.PI / 2);
    expect(root.scale.z).toBeCloseTo(1, 2);
    face(-Math.PI / 2, right, 1); // turned toward screen left: mirrored
    expect(root.scale.z).toBeLessThan(-0.9);
  });
});

import { readFileSync } from 'node:fs';
import { AnimationMixer, SkinnedMesh, Box3, type Object3D } from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { describe, expect, it } from 'vitest';
import type { Figure } from '../src/art/figure';
import type { Body } from '../src/art/look3d';
import { buildFigure, figurePose, standOnGround } from '../src/render3d/figure';
import { nodeName } from '../src/render3d/mount';
import { atlasColour, rgbToHsl, type Palette } from '../src/render3d/palette';

/** A KayKit body, parsed without its textures (none are needed for the bones). */
async function load(body: Body): Promise<GLTF> {
  const buf = readFileSync(`public/models/kaykit/${body}.glb`);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  // No image decoding in Node: strip the textures before parsing.
  const len = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + len).toString()) as Record<string, unknown>;
  delete json.images;
  delete json.textures;
  delete json.samplers;
  for (const m of (json.materials as
    { pbrMetallicRoughness?: { baseColorTexture?: unknown } }[] | undefined) ?? [])
    delete m.pbrMetallicRoughness?.baseColorTexture;
  const jsonBytes = Buffer.from(JSON.stringify(json));
  const pad = (4 - (jsonBytes.length % 4)) % 4;
  const jsonChunk = Buffer.concat([jsonBytes, Buffer.alloc(pad, 0x20)]);
  const bin = Buffer.from(ab).subarray(20 + len);
  const head = Buffer.alloc(20);
  head.write('glTF', 0);
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(20 + jsonChunk.length + bin.length, 8);
  head.writeUInt32LE(jsonChunk.length, 12);
  head.write('JSON', 16);
  const glb = Buffer.concat([head, jsonChunk, bin]);
  const gltf = await loader.parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
  // As models.ts does at load: the identity scale tracks would undo the bone proportions.
  for (const c of gltf.animations) c.tracks = c.tracks.filter((t) => !t.name.endsWith('.scale'));
  return gltf;
}

const FIG: Figure = {
  build: { head: 0.5, legs: 2.0, torso: 1.25, arms: 1.1, bulk: 1.2, hips: 1.1, hunch: 0.2 },
  parts: { torso: 'Barbarian' },
  head: { shape: 'long', skin: '#b48c64', hair: 'short', headwear: 'pointed' },
  garb: [{ piece: 'robe', color: '#3a2448' }],
};

function lowest(root: Object3D): number {
  root.updateMatrixWorld(true);
  const box = new Box3();
  root.traverse((o) => {
    if (o instanceof SkinnedMesh) {
      o.skeleton.update();
      box.expandByObject(o, true);
    }
  });
  return box.min.y;
}

describe('figure build (spec 0016)', () => {
  it('sets the bone proportions, borrows parts and builds the head', async () => {
    const [knight, barb] = await Promise.all([load('Knight'), load('Barbarian')]);
    const bodies = new Map<Body, GLTF>([
      ['Knight', knight],
      ['Barbarian', barb],
    ]);
    const root = cloneSkinned(knight.scene);
    buildFigure(root, 'Knight', FIG, bodies);
    const bone = (n: string): Object3D | undefined => root.getObjectByName(nodeName(n));
    expect(bone('upperleg.l')?.scale.y).toBeCloseTo(FIG.build.legs / FIG.build.hips);
    // The head ends at its build size in the model: hips · spine · chest · head.
    const ws = bone('head')?.getWorldScale(bone('head')!.scale.clone());
    expect(ws?.x).toBeCloseTo(FIG.build.head, 3);
    expect(root.getObjectByName('Knight_Body')).toBeUndefined();
    expect(root.getObjectByName('Barbarian_Body')).toBeDefined();
    expect(root.getObjectByName('Knight_Head')).toBeUndefined();
    expect(root.getObjectByName('Figure_Hat')).toBeDefined();
  });

  it('the hunch never accumulates, and restore hands back the clip pose', async () => {
    const knight = await load('Knight');
    const root = cloneSkinned(knight.scene);
    buildFigure(root, 'Knight', FIG, new Map([['Knight', knight]]));
    const pose = figurePose(root);
    expect(pose).not.toBeNull();
    const spine = root.getObjectByName('spine')!;
    const bare = spine.quaternion.clone();
    pose!.apply();
    const once = spine.quaternion.clone();
    // No clip writes the bone between frames: the lean must not stack.
    pose!.apply();
    pose!.apply();
    expect(spine.quaternion.angleTo(once)).toBeLessThan(1e-6);
    pose!.restore();
    expect(spine.quaternion.angleTo(bare)).toBeLessThan(1e-6);
  });

  it('long legs sink below the floor until the figure stands on the ground', async () => {
    const knight = await load('Knight');
    const root = cloneSkinned(knight.scene);
    buildFigure(root, 'Knight', FIG, new Map([['Knight', knight]]));
    const idle = knight.animations.find((c) => c.name === 'Idle');
    const posed = (): number => {
      const mixer = new AnimationMixer(root);
      if (idle) mixer.clipAction(idle).play();
      mixer.update(0);
      const low = lowest(root);
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
      return low;
    };
    expect(posed()).toBeLessThan(-0.05);
    standOnGround(root, idle);
    expect(Math.abs(posed())).toBeLessThan(0.01);
  });
});

describe('atlas colours', () => {
  const base: Palette = { hue: 270, accent: null, tone: 1, gild: false, skin: '#7e5638', grim: false };
  const steel: [number, number, number] = [151, 143, 134];
  const skin: [number, number, number] = [246, 192, 156];
  const leather: [number, number, number] = [178, 112, 82];

  it('steel is not skin: kept as is, or gilded', () => {
    expect(atlasColour(...steel, base)).toBeNull();
    const gold = atlasColour(...steel, { ...base, gild: true });
    expect(gold).not.toBeNull();
    expect(rgbToHsl(...gold!)[0]).toBeCloseTo(42, 0);
  });

  it('brown leather is not skin', () => {
    const out = atlasColour(...leather, { ...base, hue: null });
    expect(out).toBeNull();
  });

  it('skin takes the figure tone and skips the grim grade', () => {
    const out = atlasColour(...skin, { ...base, grim: true });
    const [h] = rgbToHsl(...out!);
    expect(h).toBeCloseTo(rgbToHsl(0x7e / 255, 0x56 / 255, 0x38 / 255)[0], 0);
  });
});

describe('figure group cache', () => {
  it("a second model of a figure clones the first one's groups, sharing geometry", async () => {
    const knight = await load('Knight');
    const bodies = new Map<Body, GLTF>([['Knight', knight]]);
    const fig: Figure = { ...FIG, parts: {} };
    const a = cloneSkinned(knight.scene);
    const b = cloneSkinned(knight.scene);
    buildFigure(a, 'Knight', fig, bodies);
    buildFigure(b, 'Knight', fig, bodies);
    const geos = (root: Object3D): unknown[] => {
      const out: unknown[] = [];
      root.getObjectByName('figure-head')?.traverse((o) => {
        if ((o as { isMesh?: boolean }).isMesh) out.push((o as unknown as { geometry: unknown }).geometry);
      });
      return out;
    };
    expect(geos(a).length).toBeGreaterThan(0);
    expect(geos(b)).toEqual(geos(a));
    // Each model has its own head group and its own springy hat.
    expect(a.getObjectByName('figure-head')).not.toBe(b.getObjectByName('figure-head'));
    expect(a.getObjectByName('Figure_Hat')).not.toBe(b.getObjectByName('Figure_Hat'));
  });
});

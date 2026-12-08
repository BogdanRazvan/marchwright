/**
 * The siege's castle (spec 0097): the enemy half raised as a wall walk, its masonry face along the seam with
 * merlons on the cell borders, a curtain wall, two roofed towers and a keep beyond the enemy edge, and the
 * ladders your line throws up the face. Built in code from boxes, cylinders and cones; the arena inks it like
 * every other piece. The castle is built once per land; the wave's dressing (`siegeDressing`) adds the ladders
 * (columns 2 and 5, then 0 and 7) and, on wave 3, a fire on the front turret the camera sees.
 */
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from 'three';
import { BOARD_W } from '../core';

const stone = (c: string): MeshStandardMaterial =>
  new MeshStandardMaterial({ color: c, roughness: 0.92, metalness: 0 });

/** What the castle hands the arena: its pieces and where crows perch. */
export interface SiegeCastle {
  readonly group: Group;
  readonly perches: Vector3[];
}

/** One wave's dressing on the castle: its ladders, and the fire and smoke spots of a burning turret. */
export interface SiegeDressing {
  readonly group: Group;
  readonly flames: Vector3[];
  readonly smoke: Vector3[];
}

/** The front turrets' centres, just off the board at the seam's two ends. */
const turretX = (E: number, side: -1 | 1): number => side * (E + 0.45);
const TURRET_Z = -0.25;

/** How far the castle reaches behind the enemy edge: the land keeps this clear. */
export const CASTLE_DEPTH = 4.2;

/** Ladder columns for each wave: two, then four. */
export const LADDER_COLUMNS: Readonly<Record<1 | 2 | 3, readonly number[]>> = {
  1: [2, 5],
  2: [2, 5, 0, 7],
  3: [2, 5, 0, 7],
};

/**
 * The castle for a board of half extent `E` whose enemy half (z < 0) stands `raise` above the player's.
 * The board's top is at y 0.06; the land at -0.12.
 */
export function siegeCastle(E: number, raise: number): SiegeCastle {
  const group = new Group();
  const perches: Vector3[] = [];
  const wall = stone('#aaa494');
  const dark = stone('#8a8476');
  const light = stone('#c4beb0');
  const roof = stone('#a8382c');
  const wood = new MeshStandardMaterial({ color: '#8a5a32', roughness: 0.85, metalness: 0 });
  const cloth = new MeshStandardMaterial({ color: '#8e2e1c', roughness: 0.8, metalness: 0, side: 2 });
  const gate = stone('#2a1f16');
  const box = new BoxGeometry(1, 1, 1);
  const cyl = new CylinderGeometry(1, 1, 1, 14);
  const cone = new ConeGeometry(1, 1, 14);
  const put = (
    geo: BoxGeometry | CylinderGeometry | ConeGeometry,
    mat: MeshStandardMaterial,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    cast = true,
  ): Mesh => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = cast;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const ground = -0.12;
  const top = 0.06 + raise;

  // The wall walk: one block under the enemy half, its face on the seam (z = 0).
  const blockH = top - 0.1 - ground;
  put(box, wall, 0, ground + blockH / 2, -E / 2, 2 * E, blockH, E, false);
  // Masonry courses and staggered joints on the face.
  for (let k = 1; k < 3; k++) put(box, dark, 0, ground + (blockH * k) / 3, 0.005, 2 * E, 0.02, 0.02, false);
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < BOARD_W; i++) {
      const x = -E + i + (k % 2 ? 0.5 : 0) + 0.25;
      if (x > E - 0.05) continue;
      put(box, dark, x, ground + (blockH * (k + 0.5)) / 3, 0.005, 0.02, blockH / 3 - 0.02, 0.02, false);
    }
  // Merlons on the cell borders: along the face, and down both sides of the wall walk.
  for (let i = 0; i <= BOARD_W; i++) put(box, light, -E + i, top + 0.1, -0.08, 0.2, 0.22, 0.16);
  for (const side of [-1, 1])
    for (let j = 1; j <= E; j++) put(box, light, side * (E - 0.08), top + 0.1, -j, 0.16, 0.22, 0.2);
  // Turrets at the face's corners, just off the board.
  for (const side of [-1, 1] as const) {
    const x = turretX(E, side);
    put(cyl, wall, x, ground + (top + 0.9 - ground) / 2, TURRET_Z, 0.45, top + 0.9 - ground, 0.45);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      put(box, light, x + Math.cos(a) * 0.38, top + 0.98, TURRET_Z + Math.sin(a) * 0.38, 0.14, 0.18, 0.14);
    }
  }

  // The curtain wall behind the wall walk, and its merlons where crows perch.
  const backZ = -(E + 0.35);
  const wallH = 1.7;
  put(box, wall, 0, ground + wallH / 2, backZ, 2 * E + 1.6, wallH, 0.6);
  for (let i = 0; i <= 2 * E + 1; i++) {
    const x = -E - 0.6 + i;
    put(box, light, x, ground + wallH + 0.12, backZ + 0.2, 0.3, 0.24, 0.2);
    if (i % 3 === 1) perches.push(new Vector3(x, ground + wallH + 0.24, backZ + 0.2));
  }

  // Two towers at the back corners, with red roofs and banners.
  const towerH = 3.2;
  for (const side of [-1, 1]) {
    const x = side * (E + 1);
    const z = backZ - 0.1;
    put(cyl, wall, x, ground + towerH / 2, z, 0.8, towerH, 0.8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      put(box, light, x + Math.cos(a) * 0.72, ground + towerH + 0.12, z + Math.sin(a) * 0.72, 0.2, 0.24, 0.2);
    }
    put(box, gate, x, ground + towerH * 0.62, z + 0.78, 0.14, 0.34, 0.04, false);
    put(cone, roof, x, ground + towerH + 0.7, z, 0.95, 1.4, 0.95);
    put(cyl, wood, x, ground + towerH + 1.65, z, 0.025, 0.6, 0.025);
    put(box, cloth, x + 0.18, ground + towerH + 1.8, z, 0.34, 0.22, 0.01, false);
  }

  // The keep beyond the curtain wall: the tallest thing in the scene, with a banner over it.
  const keepZ = -(E + 2.8);
  const keepH = 3.9;
  put(box, light, 0, ground + keepH / 2, keepZ, 3.2, keepH, 2.4);
  for (let i = 0; i < 7; i++)
    put(box, light, -1.5 + i * 0.5, ground + keepH + 0.14, keepZ + 1.12, 0.26, 0.28, 0.18);
  for (const x of [-0.9, 0, 0.9])
    put(box, gate, x, ground + keepH * 0.66, keepZ + 1.21, 0.16, 0.42, 0.02, false);
  put(cyl, wood, 0, ground + keepH + 0.75, keepZ, 0.03, 1.2, 0.03);
  put(box, cloth, 0.3, ground + keepH + 1.15, keepZ, 0.56, 0.36, 0.01, false);

  return { group, perches };
}

/**
 * The wave's dressing for the castle of `siegeCastle(E, raise)`: ladders at `LADDER_COLUMNS[wave]`, and on wave 3
 * a fire on the +x front turret, the one nearest the camera (it orbits from +x, +z), so both the prepare and the
 * battle views show it. A handful of meshes, added to each arena clone, so a new wave needs no rebuild.
 */
export function siegeDressing(E: number, raise: number, wave: 1 | 2 | 3): SiegeDressing {
  const group = new Group();
  const flames: Vector3[] = [];
  const smoke: Vector3[] = [];
  const top = 0.06 + raise;
  const wood = new MeshStandardMaterial({ color: '#8a5a32', roughness: 0.85, metalness: 0 });
  const box = new BoxGeometry(1, 1, 1);

  // The ladders: two rails and rungs, from the low ground up the face to the merlons. The foot stands
  // 0.3 out from the face, short of the middle of row 4, so a unit there is not in the rails.
  const rise = top + 0.22 - 0.06;
  const run = 0.3;
  const len = Math.hypot(rise, run);
  const tilt = Math.atan2(run, rise);
  for (const col of LADDER_COLUMNS[wave]) {
    const x = col - (BOARD_W - 1) / 2;
    const ladder = new Group();
    for (const dx of [-0.16, 0.16]) {
      const rail = new Mesh(box, wood);
      rail.position.set(dx, len / 2, 0);
      rail.scale.set(0.045, len, 0.045);
      ladder.add(rail);
    }
    for (let k = 1; k < 6; k++) {
      const rung = new Mesh(box, wood);
      rung.position.set(0, (len * k) / 6, 0);
      rung.scale.set(0.32, 0.03, 0.03);
      ladder.add(rung);
    }
    ladder.position.set(x, 0.06, run + 0.02);
    ladder.rotation.x = -tilt;
    ladder.traverse((m) => {
      if (m instanceof Mesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    group.add(ladder);
  }

  if (wave === 3) {
    const x = turretX(E, 1);
    const y = top + 0.95;
    flames.push(
      new Vector3(x, y, TURRET_Z),
      new Vector3(x + 0.18, y - 0.05, TURRET_Z + 0.15),
      new Vector3(x - 0.15, y - 0.05, TURRET_Z - 0.15),
    );
    smoke.push(new Vector3(x, y + 0.3, TURRET_Z));
  }
  return { group, flames, smoke };
}

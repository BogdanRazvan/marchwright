/**
 * The siege's castle (spec 0097): the enemy half raised as a wall walk, its masonry face along the seam with
 * merlons on the cell borders, a curtain wall, two roofed towers and a keep beyond the enemy edge, and the
 * ladders your line throws up the face. Built in code from boxes, cylinders and cones; the arena inks it like
 * every other piece. The castle is built once per land; its dressing (`siegeDressing`) adds the wall's ladders
 * (spec 0104: the columns the climbers use) and a fire on the front turret the camera sees.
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
import { boulderMesh } from './boulder';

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
const turretX = (E: number, side: -1 | 1): number => side * (E + 0.55);
const TURRET_Z = -0.25;
/** The arrow towers' tops (spec 0104), where their archers shoot from. */
const TURRET_TOP = (raise: number): number => 0.06 + raise + 2.4;

/** Your catapult behind the lines (spec 0104): off the player's left flank, behind the front row. */
const CATAPULT = (E: number): { x: number; z: number } => ({ x: -(E + 1.4), z: E - 1 });

/** The catapult's arm (spec 0104): the view finds it by this name to swing it on each shot. */
export const CATAPULT_ARM = 'siegeCatapultArm';
/** The stone resting in the arm's cup: hidden from the throw until the arm is winched back. */
export const CATAPULT_STONE = 'siegeCatapultStone';
/** The arm's angle about its axle: cocked back over the rear, and thrown forward against the stop. */
export const CATAPULT_COCKED = 1.3;
export const CATAPULT_THROWN = -0.2;
const ARM_LEN = 1.15;
const AXLE = { y: 0.46, z: 0.2 };

/** Which way the catapult faces: its front (local -z) turned toward the castle's middle. */
const catapultYaw = (E: number): number => {
  const c = CATAPULT(E);
  return Math.atan2(-(0 - c.x), -(-E / 2 - c.z));
};

/** A point in the catapult's own frame (front is -z), in world units. */
const catapultPoint = (E: number, x: number, y: number, z: number): Vector3 => {
  const c = CATAPULT(E);
  const yaw = catapultYaw(E);
  return new Vector3(
    c.x + x * Math.cos(yaw) + z * Math.sin(yaw),
    y - 0.12,
    c.z - x * Math.sin(yaw) + z * Math.cos(yaw),
  );
};

/**
 * Your catapult (spec 0104): a wheeled base, a twisted rope bundle between two uprights as the spring, a
 * padded stop bar in front, and the throwing arm (named `CATAPULT_ARM`) with a cup and its stone. Its front
 * faces the castle; the arm rests cocked back and the view swings it forward on each shot.
 */
function catapult(E: number, wood: MeshStandardMaterial): Group {
  const c = CATAPULT(E);
  const cat = new Group();
  const dark = new MeshStandardMaterial({ color: '#6a4224', roughness: 0.9, metalness: 0 });
  const rope = new MeshStandardMaterial({ color: '#c9b083', roughness: 0.95, metalness: 0 });
  const leather = new MeshStandardMaterial({ color: '#5a3a2a', roughness: 0.8, metalness: 0 });
  const iron = new MeshStandardMaterial({ color: '#55524c', roughness: 0.6, metalness: 0.3 });
  const box = new BoxGeometry(1, 1, 1);
  const put = (
    into: Group,
    mat: MeshStandardMaterial,
    sx: number,
    sy: number,
    sz: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
  ): Mesh => {
    const m = new Mesh(box, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.x = rx;
    m.castShadow = true;
    m.receiveShadow = true;
    into.add(m);
    return m;
  };
  // The base: two long side beams on three cross beams, riding on four spoked wheels.
  for (const dx of [-0.36, 0.36]) put(cat, wood, 0.1, 0.1, 2.0, dx, 0.24, 0);
  for (const dz of [-0.92, 0.2, 0.92]) put(cat, wood, 0.82, 0.09, 0.09, 0, 0.24, dz);
  const rim = new CylinderGeometry(0.24, 0.24, 0.07, 16);
  const hub = new CylinderGeometry(0.06, 0.06, 0.12, 8);
  for (const dx of [-0.46, 0.46])
    for (const dz of [-0.66, 0.66]) {
      const w = new Mesh(rim, dark);
      w.rotation.z = Math.PI / 2;
      w.position.set(dx, 0.24, dz);
      w.castShadow = true;
      cat.add(w);
      const h = new Mesh(hub, iron);
      h.rotation.z = Math.PI / 2;
      h.position.set(dx + Math.sign(dx) * 0.03, 0.24, dz);
      cat.add(h);
      for (let k = 0; k < 3; k++) {
        const spoke = put(cat, dark, 0.03, 0.42, 0.03, dx, 0.24, dz);
        spoke.rotation.x = (k * Math.PI) / 3;
      }
    }
  // The uprights holding the axle, braced fore and aft, and the rope bundle twisted between them.
  for (const dx of [-0.3, 0.3]) {
    put(cat, wood, 0.09, 0.42, 0.09, dx, AXLE.y, AXLE.z);
    put(cat, wood, 0.06, 0.4, 0.06, dx, 0.42, AXLE.z + 0.2, -0.6);
    put(cat, wood, 0.06, 0.4, 0.06, dx, 0.42, AXLE.z - 0.2, 0.6);
  }
  const bundle = new Mesh(new CylinderGeometry(0.1, 0.1, 0.52, 12), rope);
  bundle.rotation.z = Math.PI / 2;
  bundle.position.set(0, AXLE.y, AXLE.z);
  bundle.castShadow = true;
  cat.add(bundle);
  for (const dx of [-0.36, 0.36]) {
    const cap = new Mesh(new CylinderGeometry(0.12, 0.12, 0.05, 12), iron);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(dx, AXLE.y, AXLE.z);
    cat.add(cap);
  }
  // The stop: two posts in front with a padded bar that the arm slams into.
  const stopZ = AXLE.z - 0.27;
  for (const dx of [-0.32, 0.32]) put(cat, wood, 0.09, 0.9, 0.09, dx, 0.7, stopZ);
  put(cat, wood, 0.74, 0.1, 0.1, 0, 1.1, stopZ);
  put(cat, leather, 0.26, 0.16, 0.1, 0, 1.1, stopZ + 0.07);
  // The winch at the back that hauls the arm down again.
  const drum = new Mesh(new CylinderGeometry(0.07, 0.07, 0.6, 10), rope);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 0.36, 0.84);
  cat.add(drum);

  // The arm turns about the axle: along its own +y, cocked back toward the rear (+z).
  const arm = new Group();
  arm.name = CATAPULT_ARM;
  arm.position.set(0, AXLE.y, AXLE.z);
  put(arm, wood, 0.1, ARM_LEN, 0.1, 0, ARM_LEN / 2, 0);
  const cup = new Mesh(new CylinderGeometry(0.17, 0.1, 0.1, 12, 1, true), leather);
  cup.material.side = 2;
  cup.position.set(0, ARM_LEN, 0);
  cup.rotation.x = -Math.PI / 2;
  arm.add(cup);
  // The same stone the shot throws (`boulderMesh`), so the one in the cup is the one that flies.
  const stone = boulderMesh();
  stone.name = CATAPULT_STONE;
  stone.position.set(0, ARM_LEN + 0.02, -0.1);
  arm.add(stone);
  arm.rotation.x = CATAPULT_COCKED;
  cat.add(arm);

  cat.position.set(c.x, -0.12, c.z);
  cat.rotation.y = catapultYaw(E);
  return cat;
}

/**
 * Where a siege wall's off-board shooters stand (spec 0104), in world units: the two arrow towers' tops and
 * the catapult's arm. The battle view launches their shots from here.
 */
export function batterySpot(
  E: number,
  raise: number,
  spot: 'leftTower' | 'rightTower' | 'catapult',
): Vector3 {
  if (spot === 'catapult')
    // The cup at the top of the throw, where the stone leaves the arm.
    return catapultPoint(
      E,
      0,
      AXLE.y + ARM_LEN * Math.cos(CATAPULT_THROWN),
      AXLE.z + ARM_LEN * Math.sin(CATAPULT_THROWN),
    );
  return new Vector3(turretX(E, spot === 'leftTower' ? -1 : 1), TURRET_TOP(raise) + 0.2, TURRET_Z);
}

/** How far the castle reaches behind the enemy edge: the land keeps this clear. */
export const CASTLE_DEPTH = 4.2;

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
  const courses = Math.max(3, Math.round(blockH / 0.19));
  for (let k = 1; k < courses; k++)
    put(box, dark, 0, ground + (blockH * k) / courses, 0.005, 2 * E, 0.02, 0.02, false);
  for (let k = 0; k < courses; k++)
    for (let i = 0; i < BOARD_W; i++) {
      const x = -E + i + (k % 2 ? 0.5 : 0) + 0.25;
      if (x > E - 0.05) continue;
      put(
        box,
        dark,
        x,
        ground + (blockH * (k + 0.5)) / courses,
        0.005,
        0.02,
        blockH / courses - 0.02,
        0.02,
        false,
      );
    }
  // Merlons on the cell borders: along the face, and down both sides of the wall walk.
  for (let i = 0; i <= BOARD_W; i++) put(box, light, -E + i, top + 0.1, -0.08, 0.2, 0.22, 0.16);
  for (const side of [-1, 1])
    for (let j = 1; j <= E; j++) put(box, light, side * (E - 0.08), top + 0.1, -j, 0.16, 0.22, 0.2);
  // The arrow towers at the face's corners, just off the board (spec 0104): their archers shoot from the top.
  for (const side of [-1, 1] as const) {
    const x = turretX(E, side);
    const h = TURRET_TOP(raise) - ground;
    put(cyl, wall, x, ground + h / 2, TURRET_Z, 0.5, h, 0.5);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      put(
        box,
        light,
        x + Math.cos(a) * 0.43,
        ground + h + 0.08,
        TURRET_Z + Math.sin(a) * 0.43,
        0.15,
        0.2,
        0.15,
      );
    }
    // Arrow slits down the tower's front.
    for (const y of [0.5, 0.75]) put(box, gate, x, ground + h * y, TURRET_Z + 0.5, 0.06, 0.3, 0.02, false);
  }

  // The curtain wall behind the wall walk, and its merlons where crows perch.
  const backZ = -(E + 0.35);
  // Option L (spec 0104): the castle at its real size, far taller than the soldiers storming it.
  const wallH = raise + 3.1;
  put(box, wall, 0, ground + wallH / 2, backZ, 2 * E + 1.6, wallH, 0.6);
  for (let i = 0; i <= 2 * E + 1; i++) {
    const x = -E - 0.6 + i;
    put(box, light, x, ground + wallH + 0.12, backZ + 0.2, 0.3, 0.24, 0.2);
    if (i % 3 === 1) perches.push(new Vector3(x, ground + wallH + 0.24, backZ + 0.2));
  }

  // Two towers at the back corners, with red roofs and banners.
  const towerH = raise + 6.3;
  for (const side of [-1, 1]) {
    const x = side * (E + 1);
    const z = backZ - 0.1;
    put(cyl, wall, x, ground + towerH / 2, z, 1.1, towerH, 1.1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      put(box, light, x + Math.cos(a) * 1.0, ground + towerH + 0.12, z + Math.sin(a) * 1.0, 0.24, 0.28, 0.24);
    }
    for (const y of [0.45, 0.62, 0.8])
      put(box, gate, x, ground + towerH * y, z + 1.08, 0.14, 0.4, 0.04, false);
    put(cone, roof, x, ground + towerH + 1.0, z, 1.3, 2, 1.3);
    put(cyl, wood, x, ground + towerH + 2.3, z, 0.03, 0.8, 0.03);
    put(box, cloth, x + 0.24, ground + towerH + 2.5, z, 0.44, 0.28, 0.01, false);
  }

  // The keep beyond the curtain wall: the tallest thing in the scene, with a banner over it.
  const keepZ = -(E + 3.0);
  const keepH = raise + 8.1;
  put(box, light, 0, ground + keepH / 2, keepZ, 4.2, keepH, 2.6);
  for (let i = 0; i < 9; i++)
    put(box, light, -2 + i * 0.5, ground + keepH + 0.16, keepZ + 1.22, 0.28, 0.32, 0.2);
  for (const y of [0.5, 0.7])
    for (const x of [-1.2, 0, 1.2])
      put(box, gate, x, ground + keepH * y, keepZ + 1.31, 0.18, 0.5, 0.02, false);
  put(cyl, wood, 0, ground + keepH + 1, keepZ, 0.04, 1.6, 0.04);
  put(box, cloth, 0.4, ground + keepH + 1.5, keepZ, 0.76, 0.48, 0.01, false);

  return { group, perches };
}

/**
 * The dressing for the castle of `siegeCastle(E, raise)` (spec 0104): a ladder at each of `ladders`, the wall's
 * climbing columns, and a fire on the +x front turret, the one nearest the camera (it orbits from +x, +z), so
 * both the prepare and the battle views show it. A handful of meshes added to each arena clone.
 */
export function siegeDressing(E: number, raise: number, ladders: readonly number[]): SiegeDressing {
  const group = new Group();
  const flames: Vector3[] = [];
  const smoke: Vector3[] = [];
  const top = 0.06 + raise;
  const wood = new MeshStandardMaterial({ color: '#8a5a32', roughness: 0.85, metalness: 0 });
  const box = new BoxGeometry(1, 1, 1);

  // The ladders: two rails and rungs, from the low ground up the face and past the merlons. The foot stands
  // 0.3 out from the face, short of the middle of row 4, so a unit there is not in the rails.
  const rise = top + 0.45 - 0.06;
  const run = 0.3;
  const len = Math.hypot(rise, run);
  const tilt = Math.atan2(run, rise);
  for (const col of ladders) {
    const x = col - (BOARD_W - 1) / 2;
    const ladder = new Group();
    for (const dx of [-0.16, 0.16]) {
      const rail = new Mesh(box, wood);
      rail.position.set(dx, len / 2, 0);
      rail.scale.set(0.045, len, 0.045);
      ladder.add(rail);
    }
    const rungs = Math.round(len / 0.13);
    for (let k = 1; k < rungs; k++) {
      const rung = new Mesh(box, wood);
      rung.position.set(0, (len * k) / rungs, 0);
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

  // Your catapult (spec 0104): a torsion catapult on wheels, turned to face the castle, its arm cocked.
  group.add(catapult(E, wood));

  {
    const x = turretX(E, 1);
    const y = TURRET_TOP(raise) + 0.05;
    flames.push(
      new Vector3(x, y, TURRET_Z),
      new Vector3(x + 0.18, y - 0.05, TURRET_Z + 0.15),
      new Vector3(x - 0.15, y - 0.05, TURRET_Z - 0.15),
    );
    smoke.push(new Vector3(x, y + 0.3, TURRET_Z));
  }
  return { group, flames, smoke };
}

/**
 * The courtyard (spec 0104): the bailey's curtain walls on all four sides of the board, round towers at the
 * corners, a gatehouse behind your edge (the way you came in) and doors on the other sides (where the
 * defenders pour in from). Crows perch on the merlons.
 */
export function courtyardWalls(E: number): SiegeCastle {
  const group = new Group();
  const perches: Vector3[] = [];
  const wall = stone('#a8a292');
  const light = stone('#c2bcae');
  const gate = stone('#2a1f16');
  const wood = new MeshStandardMaterial({ color: '#7a4e2c', roughness: 0.85, metalness: 0 });
  const roof = stone('#a8382c');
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
  ): void => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  };
  const ground = -0.12;
  const d = E + 1.1;
  const h = 3.2;
  // The four walls: the back (z < 0) and both sides full height; the front low, so the camera sees in.
  const sides: { x: number; z: number; len: number; along: 'x' | 'z'; h: number }[] = [
    { x: 0, z: -d, len: 2 * d, along: 'x', h },
    { x: -d, z: 0, len: 2 * d, along: 'z', h },
    { x: d, z: 0, len: 2 * d, along: 'z', h },
    { x: 0, z: d + 0.8, len: 2 * d, along: 'x', h: 0.9 },
  ];
  for (const w of sides) {
    const sx = w.along === 'x' ? w.len : 0.6;
    const sz = w.along === 'z' ? w.len : 0.6;
    put(box, wall, w.x, ground + w.h / 2, w.z, sx, w.h, sz);
    const n = Math.round(w.len / 0.8);
    for (let i = 0; i <= n; i++) {
      const t = -w.len / 2 + (i * w.len) / n;
      const mx = w.along === 'x' ? w.x + t : w.x;
      const mz = w.along === 'z' ? w.z + t : w.z;
      put(box, light, mx, ground + w.h + 0.13, mz, 0.26, 0.26, 0.26);
      if (w.h > 1 && i % 3 === 1) perches.push(new Vector3(mx, ground + w.h + 0.28, mz));
    }
  }
  // The doors the defenders come through: the back and both sides.
  put(box, gate, 0, ground + 0.75, -d + 0.31, 1.2, 1.5, 0.04);
  put(box, wood, 0, ground + 0.75, -d + 0.33, 1.0, 1.3, 0.03);
  for (const side of [-1, 1]) {
    put(box, gate, side * (d - 0.31), ground + 0.75, -0.5, 0.04, 1.5, 1.2);
    put(box, wood, side * (d - 0.33), ground + 0.75, -0.5, 0.03, 1.3, 1.0);
  }
  // Round towers at the corners, roofed.
  for (const [x, z] of [
    [-d, -d],
    [d, -d],
  ] as const) {
    put(cyl, wall, x, ground + 2.4, z, 0.85, 4.8, 0.85);
    put(cone, roof, x, ground + 5.4, z, 1.05, 1.3, 1.05);
  }
  // The keep looms over the back wall: where the last fight waits.
  put(box, light, 0, ground + 4.5, -d - 2.6, 3.6, 9, 2.4);
  for (let i = 0; i < 7; i++) put(box, light, -1.5 + i * 0.5, ground + 9.15, -d - 1.45, 0.28, 0.3, 0.2);
  return { group, perches };
}

/**
 * The keep's great hall (spec 0104): a carpet from your edge to the back, and the lord's throne on a dais
 * behind the enemy edge, under his banner.
 */
export function keepThrone(E: number): Group {
  const group = new Group();
  const gold = new MeshStandardMaterial({ color: '#c9a04a', roughness: 0.45, metalness: 0.4 });
  const red = new MeshStandardMaterial({ color: '#7e2018', roughness: 0.9, metalness: 0 });
  const dais = stone('#8a8070');
  const box = new BoxGeometry(1, 1, 1);
  const put = (
    mat: MeshStandardMaterial,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ): void => {
    const m = new Mesh(box, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  };
  const z = -(E + 0.9);
  put(dais, 0, -0.05, z, 2.4, 0.2, 1.2);
  put(dais, 0, 0.1, z - 0.15, 1.6, 0.16, 0.8);
  put(red, 0, 0.4, z - 0.15, 0.7, 0.14, 0.6);
  put(gold, 0, 0.95, z - 0.42, 0.8, 1.2, 0.1);
  put(gold, 0, 1.6, z - 0.42, 0.34, 0.24, 0.1);
  for (const dx of [-0.38, 0.38]) put(gold, dx, 0.55, z - 0.15, 0.08, 0.36, 0.6);
  // The carpet runs past the board's edge toward you.
  put(red, 0, -0.1, E + 1.2, 1.1, 0.02, 2.2);
  return group;
}

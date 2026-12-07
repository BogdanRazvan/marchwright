import {
  AdditiveBlending,
  CircleGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { inkArena, type WorldLook } from './ink';

/**
 * The sell barrel (spec 0094): a stave barrel of water standing past the bench's end. Its wood and iron go
 * through the world ink patch like the bench, so it reads as part of the drawn land. It lights while a
 * unit is carried (brighter with the unit over it) and splashes when one is dropped in.
 */
export const BARREL_LOOK = {
  /** The whole barrel's size against the measures below. */
  scale: 1.45,
  /** Height, radius at the ends and at the belly, and how many staves (flat faces) round it. */
  height: 0.62,
  rEnd: 0.21,
  rBelly: 0.27,
  staves: 14,
  wood: 0x8f5a2c,
  inner: 0x5a3818,
  iron: 0x3b3631,
  water: 0x3f7799,
  /** Iron hoops: their heights (share of the barrel's height) and thickness. */
  hoops: [0.16, 0.5, 0.84] as const,
  hoopThick: 0.02,
  /** The water's surface, below the rim. */
  waterDrop: 0.05,
  /** The lit ring on the ground while a unit is carried: colour, radius, opacity (carried, then over). */
  glow: { color: 0xffd36e, inner: 0.34, outer: 0.5, opacity: [0.35, 0.75] as const },
  /** Gold the wood and water glow with: carried, then over. */
  emissive: [0x2a1a04, 0x5a3c08] as const,
  shadow: { r: 0.36, opacity: 0.24 },
  /** The splash: a squash of the barrel and a ripple on the water, in seconds. */
  bob: 0.42,
  ripple: 0.55,
} as const;

export interface SellBarrel3D {
  readonly group: Group;
  /** World point on the water's surface (where the splash starts). */
  readonly mouth: Vector3;
  /** 0: at rest, 1: a unit is carried, 2: a unit is over the barrel. */
  setLit(level: 0 | 1 | 2): void;
  /** Start the squash and the ripple at `now` (seconds). */
  splash(now: number): void;
  /** Per frame: the glow's pulse, the squash and the ripple. */
  update(now: number): void;
  dispose(): void;
}

/** Radius of the barrel's side at height share `t` (0 bottom, 1 top): a smooth belly. */
export function barrelRadius(t: number): number {
  const { rEnd, rBelly } = BARREL_LOOK;
  const k = 1 - (2 * t - 1) ** 2;
  return rEnd + (rBelly - rEnd) * k;
}

/** Builds the barrel standing at (x, z) on the ground. */
export function buildSellBarrel(x: number, z: number, look: WorldLook): SellBarrel3D {
  const L = BARREL_LOOK;
  const group = new Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(L.scale);
  const body = new Group();
  group.add(body);
  const geos: { dispose(): void }[] = [];
  const mats: Material[] = [];
  const geo = <T extends { dispose(): void }>(g: T): T => (geos.push(g), g);
  const mat = <T extends Material>(m: T): T => (mats.push(m), m);

  // The side: a lathe with few segments and flat shading, so each stave is one flat face.
  const profile = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return new Vector2(barrelRadius(t), t * L.height);
  });
  const wood = mat(
    new MeshStandardMaterial({ color: L.wood, roughness: 0.85, metalness: 0, flatShading: true }),
  );
  const side = new Mesh(geo(new LatheGeometry(profile, L.staves)), wood);
  side.castShadow = side.receiveShadow = true;
  body.add(side);
  // The inside wall above the water, darker.
  const innerMat = mat(
    new MeshStandardMaterial({ color: L.inner, roughness: 0.9, metalness: 0, side: DoubleSide }),
  );
  const innerProfile = [
    new Vector2(L.rEnd - 0.02, L.height - L.waterDrop - 0.01),
    new Vector2(L.rEnd - 0.02, L.height),
  ];
  body.add(new Mesh(geo(new LatheGeometry(innerProfile, L.staves)), innerMat));

  const iron = mat(new MeshStandardMaterial({ color: L.iron, roughness: 0.6, metalness: 0.3 }));
  for (const h of L.hoops) {
    const hoop = new Mesh(
      geo(new TorusGeometry(barrelRadius(h) + 0.004, L.hoopThick, 6, L.staves * 2)),
      iron,
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = h * L.height;
    body.add(hoop);
  }
  const rim = new Mesh(geo(new TorusGeometry(L.rEnd - 0.005, 0.022, 6, L.staves * 2)), wood);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = L.height;
  body.add(rim);

  const waterMat = mat(new MeshStandardMaterial({ color: L.water, roughness: 0.25, metalness: 0.05 }));
  const water = new Mesh(geo(new CircleGeometry(L.rEnd - 0.02, L.staves * 2)), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = L.height - L.waterDrop;
  body.add(water);

  // A ripple on the water after a splash.
  const rippleMat = mat(
    new MeshBasicMaterial({ color: 0xe8f4fa, transparent: true, opacity: 0, depthWrite: false }),
  );
  const ripple = new Mesh(geo(new RingGeometry(0.8, 1, 32)), rippleMat);
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = water.position.y + 0.004;
  ripple.visible = false;
  body.add(ripple);

  const shadow = new Mesh(
    geo(new CircleGeometry(L.shadow.r, 24)),
    mat(
      new MeshBasicMaterial({
        color: 0x3c230a,
        transparent: true,
        opacity: L.shadow.opacity,
        depthWrite: false,
      }),
    ),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.05, 0.004, 0.07);
  shadow.renderOrder = -1;
  group.add(shadow);

  // The glow on the ground while a unit is carried (not inked: it is light).
  const glowMat = mat(
    new MeshBasicMaterial({
      color: L.glow.color,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  const glow = new Mesh(geo(new RingGeometry(L.glow.inner, L.glow.outer, 40)), glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.01;
  glow.visible = false;
  group.add(glow);

  inkArena(body, look);

  let lit: 0 | 1 | 2 = 0;
  let splashAt = -Infinity;
  const mouth = new Vector3(x, water.position.y * L.scale, z);
  return {
    group,
    mouth,
    setLit(level) {
      lit = level;
      glow.visible = level > 0;
      const e = level === 2 ? L.emissive[1] : level === 1 ? L.emissive[0] : 0x000000;
      wood.emissive.setHex(e);
      waterMat.emissive.setHex(level === 2 ? 0x6a4a10 : 0x000000);
    },
    splash(now) {
      splashAt = now;
    },
    update(now) {
      if (lit > 0) {
        const base = lit === 2 ? L.glow.opacity[1] : L.glow.opacity[0];
        glowMat.opacity = base * (0.8 + 0.2 * Math.cos(now * 5));
      }
      const t = now - splashAt;
      // A quick squash and stretch, settling.
      if (t >= 0 && t < L.bob) {
        const k = t / L.bob;
        const wob = Math.cos(k * Math.PI * 3) * (1 - k);
        body.scale.set(1 + 0.08 * wob, 1 - 0.1 * wob, 1 + 0.08 * wob);
      } else body.scale.set(1, 1, 1);
      if (t >= 0 && t < L.ripple) {
        const k = t / L.ripple;
        ripple.visible = true;
        ripple.scale.setScalar(0.04 + (L.rEnd - 0.04) * k);
        rippleMat.opacity = 0.9 * (1 - k);
      } else ripple.visible = false;
    },
    dispose() {
      group.removeFromParent();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

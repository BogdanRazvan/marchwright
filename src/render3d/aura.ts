/**
 * Rarity aura around a unit, so evolved units read as special at a glance: a soft ground glow
 * for rares, plus orbiting motes for uniques, plus a slow rising halo for legendaries and bosses.
 * Lives in world space (the caller moves `group` to the unit's feet), so it can sit in the
 * effects scene and stay out of the ambient-occlusion pass.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  RingGeometry,
  type Texture,
} from 'three';
import type { Look3D } from '../art/look3d';

export interface Aura {
  readonly group: Group;
  update(sec: number): void;
  dispose(): void;
}

let glowTex: Texture | null = null;
function glow(): Texture {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  glowTex = new CanvasTexture(c);
  return glowTex;
}

/** Build the aura for a look, or null for commons. `height` is the model's world height. */
export function createAura(look: Look3D, height: number): Aura | null {
  const tier = look.boss ? 4 : look.rarity;
  if (tier < 2) return null;
  const color = new Color(look.color).lerp(new Color('#ffffff'), 0.15);
  const group = new Group();
  const owned: { dispose(): void }[] = [];
  const add = <T extends Mesh | Points>(o: T): T => {
    o.renderOrder = 2;
    group.add(o);
    owned.push(o.geometry, o.material as MeshBasicMaterial);
    return o;
  };
  const r = height * 0.42;

  const pool = add(
    new Mesh(
      new CircleGeometry(r * 1.35, 32),
      new MeshBasicMaterial({
        map: glow(),
        color,
        transparent: true,
        opacity: tier >= 4 ? 0.75 : tier === 3 ? 0.6 : 0.45,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.012;

  let motes: Points | null = null;
  const n = tier >= 4 ? 22 : 12;
  const seeds = Array.from({ length: n }, (_, i) => ({
    a: (i / n) * Math.PI * 2,
    sp: 0.5 + ((i * 37) % 10) / 14,
    rr: 0.75 + ((i * 53) % 10) / 22,
    ph: ((i * 71) % 100) / 100,
  }));
  if (tier >= 3) {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    motes = add(
      new Points(
        geo,
        new PointsMaterial({
          map: glow(),
          color,
          size: height * (tier >= 4 ? 0.09 : 0.07),
          transparent: true,
          opacity: 0.9,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
  }

  let halo: Mesh | null = null;
  if (tier >= 4) {
    halo = add(
      new Mesh(
        new RingGeometry(r * 0.95, r * 1.08, 48),
        new MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.6,
          blending: AdditiveBlending,
          depthWrite: false,
          side: 2,
        }),
      ),
    );
    halo.rotation.x = -Math.PI / 2;
  }

  return {
    group,
    update(sec: number): void {
      const pulse = 0.85 + Math.sin(sec * 2.4) * 0.15;
      pool.scale.setScalar(pulse);
      if (motes) {
        const pos = motes.geometry.getAttribute('position') as BufferAttribute;
        seeds.forEach((s, i) => {
          const t = (sec * 0.35 * s.sp + s.ph) % 1;
          const a = s.a + sec * 0.9 * s.sp;
          const rad = r * s.rr * (1 - t * 0.35);
          pos.setXYZ(i, Math.cos(a) * rad, t * height * 1.1, Math.sin(a) * rad);
        });
        pos.needsUpdate = true;
        (motes.material as PointsMaterial).opacity = 0.9;
      }
      if (halo) {
        const t = (sec * 0.45) % 1;
        halo.position.y = t * height * 1.05;
        halo.scale.setScalar(1 - t * 0.25);
        (halo.material as MeshBasicMaterial).opacity = 0.55 * Math.sin(t * Math.PI);
      }
    },
    dispose(): void {
      group.removeFromParent();
      for (const o of owned) o.dispose();
    },
  };
}

/**
 * Stun stars: three small stars circling a stunned unit's head for as long as the stun lasts,
 * whatever its body or sprite is doing. Built once per unit, shown and moved by the battle view.
 */
import { CanvasTexture, Group, SRGBColorSpace, Sprite, SpriteMaterial, type Texture } from 'three';

const STARS = 3;
/** Radius of the circle around the head, and how far it tilts (y squash, so it reads as a ring). */
const RADIUS = 0.24;
const TILT = 0.35;
/** Turns per second. */
const SPEED = 0.9;
const SIZE = 0.12;
const COLOR = '#f6d055';

let shared: Texture | null = null;

function starTexture(): Texture {
  if (shared) return shared;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    g.translate(32, 32);
    g.fillStyle = '#fff';
    g.strokeStyle = '#16140f';
    g.lineWidth = 4;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 11 : 27;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.stroke();
    g.fill();
  }
  shared = new CanvasTexture(c);
  shared.colorSpace = SRGBColorSpace;
  return shared;
}

export class StunStars {
  readonly group = new Group();
  private readonly stars: Sprite[] = [];

  constructor() {
    const mat = new SpriteMaterial({
      map: starTexture(),
      color: COLOR,
      transparent: true,
      depthWrite: false,
    });
    for (let i = 0; i < STARS; i++) {
      const s = new Sprite(mat);
      s.scale.setScalar(SIZE);
      s.renderOrder = 10;
      this.stars.push(s);
      this.group.add(s);
    }
    this.group.visible = false;
  }

  /**
   * Show or hide the ring; when shown, circle it over (x, top, z) in the group's parent space, `t`
   * seconds into the battle.
   */
  update(on: boolean, x: number, top: number, z: number, t: number): void {
    this.group.visible = on;
    if (!on) return;
    this.group.position.set(x, top, z);
    this.stars.forEach((s, i) => {
      const a = t * SPEED * Math.PI * 2 + (i * Math.PI * 2) / STARS;
      const depth = Math.sin(a);
      s.position.set(Math.cos(a) * RADIUS, depth * RADIUS * TILT, depth * RADIUS);
    });
  }

  dispose(): void {
    this.group.removeFromParent();
    this.stars[0]?.material.dispose();
  }
}

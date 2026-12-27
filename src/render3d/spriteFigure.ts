/**
 * The sprite card (spec 0026): a pilot unit's pixel sprite, drawn 1 to 1 in the pixel look. It is
 * a flat card facing the camera, a child of the unit's group beside its 3D model; the model keeps
 * playing its clips (hidden in the pixel look) and the card shows the matching sprite frame.
 *
 * The card writes alpha exactly `SPRITE_MASK` with blending off, so the pixel pipeline knows a
 * sprite pixel and leaves its colour as drawn (no tone mapping, grade, outline or palette snap).
 */
import {
  CircleGeometry,
  Color,
  CustomBlending,
  DataTexture,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  NoBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  RGBAFormat,
  ShaderMaterial,
  SrcAlphaFactor,
  UnsignedByteType,
  Vector2,
  Vector3,
  ZeroFactor,
  type AnimationAction,
  type AnimationMixer,
  type Camera,
} from 'three';
import type { Clips } from '../art/look3d';
import { composeFrame } from '../art/sprites/compose';
import {
  frameAtTicks,
  isLoopRole,
  loopFrame,
  oneShotFrame,
  pickPlaying,
  roleOfClip,
  swingFrame,
  totalTicks,
  type SwingPhase,
} from '../art/sprites/pick';
import type { SpriteTeam } from '../art/sprites/ramps';
import { SPRITE_ROLES, type SpriteDef, type SpriteRole } from '../art/sprites/types';
import { contactFraction } from './clipTiming';
import { PIXEL, SPRITE_MASK } from './pixel';

/** Blob shadow: an ellipse this many cells across and deep, at this opacity (palette ink). */
const SHADOW = { w: 0.7, d: 0.35, opacity: 0.45, y: 0.072 } as const;
/** Facing flips only past this much sideways turn (no flicker when a unit faces the camera). */
const FLIP_DEADBAND = 0.15;

interface Atlas {
  readonly texture: DataTexture;
  /** Each role's frames: top left texel of the frame in the atlas. */
  readonly cells: Readonly<Record<SpriteRole, readonly [number, number][]>>;
}

/** Keyed by the def itself: a unit's other form (a Moonbound's wolf) shares its `unit` id but not its frames. */
const atlases = new WeakMap<SpriteDef, Map<SpriteTeam, Atlas>>();

/** Every composed frame of one def for one side, in one texture (built once, shared). */
function atlasFor(def: SpriteDef, team: SpriteTeam): Atlas {
  const byTeam = atlases.get(def) ?? new Map<SpriteTeam, Atlas>();
  atlases.set(def, byTeam);
  const have = byTeam.get(team);
  if (have) return have;
  const { w, h } = def.size;
  const count = SPRITE_ROLES.reduce((n, r) => n + def.anims[r].frames.length, 0);
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const aw = cols * w;
  const ah = rows * h;
  const data = new Uint8Array(aw * ah * 4);
  const cells = {} as Record<SpriteRole, [number, number][]>;
  let n = 0;
  for (const role of SPRITE_ROLES) {
    cells[role] = [];
    def.anims[role].frames.forEach((_, i) => {
      const ox = (n % cols) * w;
      const oy = Math.floor(n / cols) * h;
      n++;
      cells[role].push([ox, oy]);
      const f = composeFrame(def, role, i, team);
      for (let y = 0; y < h; y++) {
        data.set(f.rgba.subarray(y * w * 4, (y + 1) * w * 4), ((oy + y) * aw + ox) * 4);
      }
    });
  }
  const texture = new DataTexture(data, aw, ah, RGBAFormat, UnsignedByteType);
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.flipY = false;
  texture.needsUpdate = true;
  const atlas = { texture, cells };
  byTeam.set(team, atlas);
  return atlas;
}

const VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const FRAG = `
precision highp float;
uniform sampler2D tAtlas;
uniform vec2 uCell;
uniform vec2 uSize;
uniform float uFlip;
uniform vec3 uTint;
uniform vec3 uAdd;
uniform vec3 uRim;
uniform float uDissolve;
uniform float uStealth;
uniform float uMask;
uniform float uLean;
uniform float uAnchorY;
varying vec2 vUv;
// Ordered fade: every 4 by 4 block of sprite pixels loses its pixels in the same order.
float mwBayer(ivec2 p) {
  int x = p.x & 3;
  int y = p.y & 3;
  int a = x ^ y;
  return float(((a & 1) << 3) | ((y & 1) << 2) | (a & 2) | ((y & 2) >> 1)) / 16.0;
}
vec3 mwLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
void main() {
  ivec2 size = ivec2(uSize);
  ivec2 t = clamp(ivec2(floor(vUv * uSize)), ivec2(0), size - 1);
  t.y = size.y - 1 - t.y;
  // Lean (spec 0070 C): each row above the feet shifts a whole sprite pixel at a time, the pixel
  // artist's lean, so pixels stay square.
  t.x -= int(floor(uLean * max(0.0, uAnchorY - float(t.y)) + 0.5));
  if (t.x < 0 || t.x >= size.x) discard;
  if (uFlip > 0.5) t.x = size.x - 1 - t.x;
  vec4 c = texelFetch(tAtlas, ivec2(uCell) + t, 0);
  if (c.a < 0.5) {
    // A lit figure (a hovered line) wears a glowing rim one sprite pixel wide around its silhouette.
    if (uRim == vec3(0.0)) discard;
    float near = 0.0;
    for (int dy = -1; dy <= 1; dy++)
      for (int dx = -1; dx <= 1; dx++) {
        ivec2 q = t + ivec2(dx, dy);
        if (q.x < 0 || q.y < 0 || q.x >= size.x || q.y >= size.y) continue;
        near = max(near, texelFetch(tAtlas, ivec2(uCell) + q, 0).a);
      }
    if (near < 0.5) discard;
    gl_FragColor = vec4(uRim, uMask);
    return;
  }
  // Stealth: every other sprite pixel left out (a checker).
  if (uStealth > 0.5 && ((t.x + t.y) & 1) == 1) discard;
  // The dead fade in whole sprite pixels, evenly over the body.
  if (mwBayer(t) < uDissolve) discard;
  // A flash whitens the figure but stops short of the bloom, which would hide the blow in a halo.
  vec3 col = min(mwLinear(c.rgb) * uTint + uAdd, vec3(0.9));
  gl_FragColor = vec4(col, uMask);
}`;

export interface SpriteShade {
  /** Light tint per channel (0.85..1.15), the same on every pixel. */
  readonly tint: Color;
  /** Hit glow colour times strength, plus status glow (both linear, added). */
  readonly add: Color;
  /** The rim round the silhouette (linear), black for none: a lit figure of a hovered line. */
  readonly rim: Color;
  readonly dissolve: number;
  readonly stealth: boolean;
}

export class SpriteCard {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  readonly shadow: Mesh<CircleGeometry, MeshBasicMaterial>;
  private readonly atlas: Atlas;
  /** The standing figure's height in world units (feet to the top of the idle frame). */
  readonly height: number;
  /** 1 facing right on screen, -1 left. */
  facing = 1;
  private readonly uni: {
    uCell: { value: Vector2 };
    uFlip: { value: number };
    uTint: { value: Color };
    uAdd: { value: Color };
    uRim: { value: Color };
    uDissolve: { value: number };
    uStealth: { value: number };
    uLean: { value: number };
    uAnchorY: { value: number };
  };
  private readonly at = new Vector3();
  private readonly dir = new Vector3();

  constructor(
    readonly def: SpriteDef,
    team: SpriteTeam,
  ) {
    this.atlas = atlasFor(def, team);
    const idle = composeFrame(def, 'idle', 0);
    let top = def.anchor.y;
    for (let i = 0; i < def.size.w * def.size.h; i++) {
      if (idle.rgba[i * 4 + 3] === 255) {
        top = Math.floor(i / def.size.w);
        break;
      }
    }
    this.height = (def.anchor.y - top) * PIXEL.worldPerSpritePixel;
    const material = new ShaderMaterial({
      uniforms: {
        tAtlas: { value: this.atlas.texture },
        uCell: { value: new Vector2() },
        uSize: { value: new Vector2(def.size.w, def.size.h) },
        uFlip: { value: 0 },
        uTint: { value: new Color(1, 1, 1) },
        uAdd: { value: new Color(0, 0, 0) },
        uRim: { value: new Color(0, 0, 0) },
        uDissolve: { value: 0 },
        uStealth: { value: 0 },
        uMask: { value: SPRITE_MASK },
        uLean: { value: 0 },
        uAnchorY: { value: def.anchor.y },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      blending: NoBlending,
      side: DoubleSide,
      depthWrite: true,
    });
    this.uni = material.uniforms as unknown as SpriteCard['uni'];
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.name = 'spriteCard';
    const shadowMat = new MeshBasicMaterial({
      color: PIXEL.palette[0],
      transparent: true,
      opacity: SHADOW.opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      // The floor's mask stays 0: colour blends, the scene image's alpha is kept.
      blending: CustomBlending,
      blendSrc: SrcAlphaFactor,
      blendDst: OneMinusSrcAlphaFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
    });
    this.shadow = new Mesh(new CircleGeometry(0.5, 20), shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    const fit = PIXEL.worldPerSpritePixel / PIXEL.worldPerPixel;
    this.shadow.scale.set(SHADOW.w * fit, SHADOW.d * fit, 1);
    this.shadow.castShadow = false;
    this.shadow.receiveShadow = false;
    this.setVisible(false);
  }

  setVisible(on: boolean): void {
    this.mesh.visible = on;
    this.shadow.visible = on;
  }

  /**
   * The sprite frame the model's playing clip calls for. `moving`: the unit is travelling; when its
   * clip still reads as idle (a rider sits its idle while the horse runs), the sprite runs anyway,
   * its cycle timed by `sec` (battle effects seconds) at 16 frames a second.
   */
  pickFrame(
    mixer: AnimationMixer,
    clips: Clips,
    moving = false,
    sec = 0,
    stunned = false,
    swing: { action: AnimationAction; phase: SwingPhase } | null = null,
  ): { role: SpriteRole; index: number } {
    const picked = this.pickFromClip(mixer, clips, swing);
    // Stunned: the daze loop, unless a one-shot (a hit, a death) is playing over it.
    if (stunned && (picked.role === 'idle' || picked.role === 'run')) {
      const n = totalTicks(this.def, 'stunned');
      return { role: 'stunned', index: frameAtTicks(this.def, 'stunned', Math.floor(sec * 16) % n) };
    }
    if (moving && picked.role === 'idle') {
      const n = totalTicks(this.def, 'run');
      return { role: 'run', index: frameAtTicks(this.def, 'run', Math.floor(sec * 16) % n) };
    }
    return picked;
  }

  private pickFromClip(
    mixer: AnimationMixer,
    clips: Clips,
    swing: { action: AnimationAction; phase: SwingPhase } | null,
  ): { role: SpriteRole; index: number } {
    // three keeps a mixer's actions in a private list; the card reads it (never writes). Actions
    // that were made but never started (or were stopped) are listed too: only scheduled ones play.
    const actions = (mixer as unknown as { _actions: AnimationAction[] })._actions;
    const playing = pickPlaying(
      clips,
      actions.map((a) => ({
        action: a,
        name: a.getClip().name,
        enabled: a.enabled && a.isScheduled(),
        weight: a.getEffectiveWeight(),
        time: a.time,
      })),
    );
    if (!playing) return { role: 'idle', index: 0 };
    const role = roleOfClip(clips, playing.name);
    // A driven swing shows the drawing of its phase, not of its clip's time (spec 0167).
    if (swing && swing.action === playing.action)
      return { role, index: swingFrame(this.def, role, swing.phase) };
    const clip = playing.action.getClip();
    const index = isLoopRole(role)
      ? loopFrame(this.def, role, playing.time, clip.duration)
      : oneShotFrame(this.def, role, playing.time, clip.duration, contactFraction(clip.name));
    return { role, index };
  }

  /**
   * Per frame, right after the camera snap: show `frame`, face left or right by `yaw`, and place the
   * card so the sprite's feet land on a whole scene pixel at `anchor` (world), facing the camera.
   * `groupPos` is the parent group's world position (the group is never rotated or scaled).
   */
  place(
    frame: { role: SpriteRole; index: number },
    anchor: Vector3,
    groupPos: Vector3,
    yaw: number,
    cam: Camera,
    right: Vector3,
    up: Vector3,
    motion: { snap?: number; lean?: number; bob?: number } = {},
  ): void {
    const cell = this.atlas.cells[frame.role][frame.index] ?? this.atlas.cells.idle[0] ?? [0, 0];
    this.uni.uCell.value.set(cell[0], cell[1]);
    const side = this.dir.set(Math.sin(yaw), 0, Math.cos(yaw)).dot(right);
    if (side > FLIP_DEADBAND) this.facing = 1;
    else if (side < -FLIP_DEADBAND) this.facing = -1;
    this.uni.uFlip.value = this.facing < 0 ? 1 : 0;
    // Positive lean tips the top the way the figure faces (sprite pixels per row).
    this.uni.uLean.value = (motion.lean ?? 0) * this.facing;
    const px = PIXEL.worldPerSpritePixel;
    const { w, h } = this.def.size;
    // The anchor onto the pixel grid (the camera is snapped so pixel edges sit on multiples of the
    // screen pixel). Snapping to whole screen pixels rather than whole sprite pixels (spec 0070 B)
    // moves a figure smoothly while its art stays in square blocks.
    const snap = motion.snap ?? PIXEL.worldPerPixel;
    const a = this.at.copy(anchor).addScaledVector(up, (motion.bob ?? 0) * px);
    const r = a.dot(right);
    const u = a.dot(up);
    a.addScaledVector(right, Math.round(r / snap) * snap - r);
    a.addScaledVector(up, Math.round(u / snap) * snap - u);
    // The frame's feet point sits at the anchor; a flipped frame mirrors around the canvas centre.
    const ax = this.facing < 0 ? w - this.def.anchor.x : this.def.anchor.x;
    a.addScaledVector(right, (w / 2 - ax) * px);
    a.addScaledVector(up, (this.def.anchor.y - h / 2) * px);
    this.mesh.position.copy(a).sub(groupPos);
    this.mesh.quaternion.copy(cam.quaternion);
    this.mesh.scale.set(w * px, h * px, 1);
    this.shadow.position.set(anchor.x - groupPos.x, SHADOW.y - groupPos.y, anchor.z - groupPos.z);
  }

  shade(s: SpriteShade): void {
    this.uni.uTint.value.copy(s.tint);
    this.uni.uAdd.value.copy(s.add);
    this.uni.uRim.value.copy(s.rim);
    this.uni.uDissolve.value = s.dissolve;
    this.uni.uStealth.value = s.stealth ? 1 : 0;
    this.shadow.material.opacity = SHADOW.opacity * (1 - s.dissolve);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
  }
}

/**
 * The light tint where a unit stands (spec 0026): ambient plus each torch's falloff, divided per
 * channel by the board mean, clamped to 0.85..1.15. The sun and rim are left out (their shading is
 * drawn into the pixels).
 */
export function lightAt(
  pos: Vector3,
  ambient: Color,
  torches: readonly { color: Color; intensity: number; distance: number; position: Vector3 }[],
  out: Color,
): Color {
  out.copy(ambient);
  for (const t of torches) {
    const d = pos.distanceTo(t.position);
    const k = t.intensity / (1 + (d / Math.max(0.001, t.distance)) ** 2);
    out.r += t.color.r * k;
    out.g += t.color.g * k;
    out.b += t.color.b * k;
  }
  return out;
}

export function tintFrom(light: Color, mean: Color, out: Color): Color {
  const c = (v: number, m: number): number => Math.min(1.15, Math.max(0.85, m > 0 ? v / m : 1));
  return out.setRGB(c(light.r, mean.r), c(light.g, mean.g), c(light.b, mean.b));
}

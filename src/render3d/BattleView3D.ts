/**
 * Three.js battlefield. Same contract as the Pixi BattleView: it replays a precomputed battle's
 * events (never decides outcomes), advancing a tick cursor at 1x/2x/4x. Characters are CC0 KayKit
 * models with real skeletal animation (idle, run, attack, cast, hit, death, cheer) timed so a
 * swing or shot lands on the core's hit tick. HP bars, numbers and labels are an HTML overlay
 * projected from 3D, so text stays crisp at any resolution.
 */
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  LoopOnce,
  LoopRepeat,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  RingGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  AdditiveBlending,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type AnimationAction,
  type AnimationClip,
  type Object3D,
  type BufferGeometry,
  type Material,
  PMREMGenerator,
  Vector2,
  WebGLRenderTarget,
  HalfFloatType,
  Plane,
  Raycaster,
  OrthographicCamera,
  DepthTexture,
  type Camera,
  type Texture,
} from 'three';
import { BENCH_LOOK, benchTaken, buildBenchSlots, type BenchSlots } from './benchLook';
import { BARREL_LOOK, buildSellBarrel, type SellBarrel3D } from './barrelLook';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildArena, type Arena } from './arena';
import type { ArenaLife } from './arenaLife';
import { arenaTheme, groundTop } from './arenaThemes';
import { ATMOSPHERE } from './atmosphere';
import type { SwingPhase } from '../art/sprites/pick';
import { look3d, pickAttack, type Feel, type Look3D } from '../art/look3d';
import { SPRITE_DEFS, SPRITE_PILOT } from '../art/sprites';
import { WOLF_FORMS } from '../art/sprites/units/moonbound';
import type { SpriteDef } from '../art/sprites/types';
import type { AbilityDef, BattleEvent, BattleInput, BattleResult, TerrainKind, UnitDef } from '../core';
import { BOARD_H, BOARD_W, HALF } from '../core';
import {
  PREP_SEC,
  TEAM_COLOR,
  TRAVELER_COLOR,
  type BattleSpeed,
  type BattleViewOptions,
  type LineupSpot,
  type LineupUnit,
  type UnitInspect,
} from './types';
import { palette, rarityColors } from '../ui/theme';
import { createAura, type Aura } from './aura';
import { createFloorMarks, disposeFloorMarks, FLOOR_MARKS, floorMarksTurn } from './floorMarks';
import { createHexRing, HEX_COLOR, type HexRing } from './hexRing';

/** Shield wall pips (spec 0116): one mark per neighbour the wall can count, in Legion gold. */
const WALL_COLOR = '#f2c27a';
/** The moonlight a Moonbound turns in (spec 0120). */
const MOON_COLOR = '#c8d4f0';
/** Rage marks (spec 0117): one mark per stack up to the team's cap, in blood red. */
const RAGE_COLOR = '#e0402a';
import { buildChasm, type ChasmLook } from './chasm';
import { buildSandWall, type SandWallLook } from './sandWall';
import { Fx3D } from './fx3d';
import { shotOfUnit, type Shot } from './shots';
import { SpellFx } from './spellFx';
import { playCast } from './castFx';
import { spellLook, type School } from '../art/spellLook';
import {
  bearingOf,
  DEATH_LANDS_SEC,
  dissolveProgress,
  dodgeClip,
  dotSchool,
  GUARD_COLOR,
  PLAIN_COLOR,
  SOUL_CHAIN_COLOR,
  planHit,
  schoolGlow,
  vary,
  type DamageCause,
} from '../art/reaction';
import { BodyRig, restDrive, type RigDrive } from './bodyRig';
import { createWorldLook, inkArena } from './ink';
import { buildTerrain, disposeTerrain } from './terrain';
import { StunStars } from './dizzy';
import {
  PIXEL,
  PixelCopyShader,
  PixelAoShader,
  PixelGradeShader,
  PixelOutlineShader,
  PixelToneShader,
  PixelUpscaleShader,
  WheelSteps,
  clampLevel,
  defaultPixelScale,
  lowResSize,
  orthoHalfHeight,
  pixelLevels,
  snapToPixels,
  stepLevel,
} from './pixel';
import { cockedOf, contactOf } from './clipTiming';
import { TRAIT_MARKS } from '../art/traitMarks';
import { SpriteCard, lightAt, tintFrom } from './spriteFigure';
import { DIRECTOR, finalBlow, finalWeight, slowFactor, sweepAt } from './director';
import { stepBob, weightedStep } from './motion';
import {
  GRAPHICS,
  calmMotion,
  capAllows,
  nextLevel,
  onGraphics,
  frameIn,
  resolutionRatio,
  resolutionSize,
  startLevel,
} from './graphics';
import { clipDuration, createUnitModel, preloadBodies, type UnitModel } from './models';
import { batterySpot, CATAPULT_ARM, CATAPULT_COCKED, CATAPULT_STONE, CATAPULT_THROWN } from './siegeCastle';

const WEAPON_NAMES = /(Sword|Axe|Knife|Dagger|Mace|Hammer|Spear)/;

/** Chebyshev cells between two units' cells (1 when either is unknown). */
const cellsBetween = (a?: { x: number; y: number }, b?: { x: number; y: number }): number =>
  a && b ? Math.max(1, Math.abs(a.x - b.x), Math.abs(a.y - b.y)) : 1;

/** The first visible melee weapon mesh, with its blade's base and tip in the mesh's own space. */
function findWeapon(root: Object3D): { obj: Object3D; base: Vector3; tip: Vector3 } | null {
  const meshes: Mesh[] = [];
  root.traverse((o) => {
    if (
      o instanceof Mesh &&
      o.visible &&
      WEAPON_NAMES.test(o.name) &&
      !(o.userData as { outline?: boolean }).outline
    )
      meshes.push(o as Mesh);
  });
  const m = meshes[0];
  if (!m) return null;
  const geo = m.geometry;
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  if (!bb) return null;
  const size = new Vector3();
  bb.getSize(size);
  // The blade runs along the longest axis; its tip is the end farthest from the grip (origin).
  const axis: 'x' | 'y' | 'z' = size.x > size.y && size.x > size.z ? 'x' : size.y > size.z ? 'y' : 'z';
  const lo = bb.min[axis];
  const hi = bb.max[axis];
  const tipAt = Math.abs(hi) > Math.abs(lo) ? hi : lo;
  const tip = new Vector3();
  bb.getCenter(tip);
  const base = tip.clone();
  tip[axis] = tipAt;
  base[axis] = tipAt * 0.35;
  return { obj: m, base, tip };
}

const TAIL_SEC = 1.2;
/** Vertical field of view of the battle camera, in degrees. */
const BASE_FOV = 25;
/** Torch light at the middle of its flicker. */
const TORCH_BASE = 2.6;
/**
 * Fog starts this far past the look target and is full this much further on, measured from the
 * camera each frame: the board and its near surroundings stay clear at any orbit distance, only
 * the far walls and floor fade into the dark (a fixed start fogged half the board when zoomed out).
 */
const FOG_CLEAR = 7;
const FOG_SPAN = 15;
/** Narrowest view (width / height) the base lens frames the board for; narrower views widen it. */
const MIN_ASPECT = 1220 / 900;

interface Orbit {
  azimuthDeg: number;
  pitchDeg: number;
  distance: number;
}
/** The battle camera's starting angle: the player's own pick (2026-11-30), the board seen corner on. */
const DEFAULT_ORBIT: Readonly<Orbit> = { azimuthDeg: 58, pitchDeg: 38, distance: 22 };
/**
 * The starting zoom frames this share of the home view's height: about 8.3 world units, measured from
 * the player's chosen view (2026-11-30). The zoom is a whole number scale, so the nearest one is used.
 */
const BATTLE_FRAMING = 0.85;
/**
 * The lineup's fitted camera (angle, distance, look point). A fight starts from exactly this view, the
 * player's call (2026-11-30): the board looks the same the moment Fight is pressed. Without a lineup
 * before it (a battle resumed from a save), the fight falls back to `DEFAULT_ORBIT` and `BATTLE_FRAMING`.
 */
let lineupHome: { orbit: Orbit; x: number; z: number } | null = null;
/**
 * Where the player left that lineup's camera (its turn and pixel zoom) when the lineup closed. Fight
 * carries it over, the player's call (2026-11-30): pressing Fight never resets the view.
 */
let lineupLeft: { orbit: Orbit; k: number; ratio: number; room: number; inset: number } | null = null;
/** The view the player last left the camera at; kept between battles. */
const savedOrbit: Orbit = { ...DEFAULT_ORBIT };
const ORBIT_LIMITS = { pitchMin: 16, pitchMax: 78 } as const;
/** Lineup bench row: its centre's distance past the board's middle, along the player's side. */
const BENCH_Z = (BOARD_H - 1) / 2 + 1.75;
/** The recruit rail (spec 0057), in layout px: step along the edge, distance out from it, first step. */
const RAIL = { gap: 128, out: 104, start: 10 };

/** World z at the middle of the wall walk's front row, the row a click on the castle's face picks (spec 0097). */
const WALL_FRONT_Z = HALF - 1 - (BOARD_H - 1) / 2;

function orbitPosition(
  o: { azimuthDeg: number; pitchDeg: number; distance: number },
  target: Vector3,
): Vector3 {
  const az = (o.azimuthDeg * Math.PI) / 180;
  const pitch = (o.pitchDeg * Math.PI) / 180;
  const flat = Math.cos(pitch) * o.distance;
  return new Vector3(
    target.x + Math.sin(az) * flat,
    target.y + Math.sin(pitch) * o.distance,
    target.z + Math.cos(az) * flat,
  );
}

/**
 * A scheduled attack or ability clip. The battle is precomputed, so the view looks ahead and
 * starts each clip early enough that its contact frame (blade connects, arrow or spell leaves)
 * lands exactly on the tick the core resolves it.
 */
interface Cue {
  readonly uid: number;
  readonly target: number | null;
  /** Battle tick the clip starts. */
  readonly at: number;
  /** Battle tick its contact frame lands on. */
  readonly contact: number;
  readonly clip: string;
  readonly timeScale: number;
  /** Clip seconds to start from (skips part of a long wind-up when there is no room). */
  readonly offset: number;
  readonly melee: boolean;
  /** Cells to the target as the blow lands: a reach weapon (a spear at range 2) steps in farther. */
  readonly cells: number;
  /** A basic attack (casts don't re-aim the body: the battle turns it first when it must). */
  readonly attack: boolean;
}

/**
 * Timeline of a scheduled clip in battle seconds: wind-up (slow build, fast finish), a short hold
 * on the contact frame, then a quick recovery that settles.
 */
interface Drive {
  readonly action: AnimationAction;
  readonly start: number;
  /** Battle seconds: cocked pose reached, coil ends (the strike begins). */
  readonly cocked: number;
  readonly strike: number;
  readonly contact: number;
  readonly hold: number;
  readonly end: number;
  /** Clip seconds: where playback starts, the cocked frame, the contact frame, the clip's end. */
  readonly from: number;
  readonly cockT: number;
  readonly contactT: number;
  readonly dur: number;
  readonly melee: boolean;
  /** World units the body steps in with the blow. */
  readonly reach: number;
  /** Dust kicked up at the moment of contact (once). */
  puffed: boolean;
}

/** How long a blow is in the air, in battle seconds: long enough to see its smear once (spec 0167). */
const STRIKE_SEC = 0.075;

const easeOut = (u: number): number => 1 - (1 - u) ** 3;
const easeIn = (u: number): number => u ** 2.2;
const recoverCurve = (v: number): number => 1 - (1 - v) ** 2.2;

/** The Chess Court's beams that stay (spec 0166). */
const BEAM_COLOR = '#f4ecd4';
/** The Sundial Keeper's beams (spec 0166). */
const SUN_COLOR = '#ffd08a';
/** Ground a dragon's breath left burning (spec 0166). */
const FIRE_COLOR = '#ff8a3a';
/** Light off a mirror and shards of glass (spec 0166). */
const GLASS_COLOR = '#cfe4f5';
/** The Sandman's cloud (spec 0166). */
const SAND_COLOR = '#e6c987';
/** The Bramble Pact's briars, thorn traps and thickets (spec 0166). */
const BRIAR_COLOR = '#7f9a4e';

/** Crowd control, damage over time and stealth; anything else a unit puts on itself is a buff. */
const CONTROL_STATUSES = new Set([
  'stun',
  // Silenced by the Living Library (spec 0124): can't cast.
  'silence',
  // Lit, smoked or cut off by the Unlit (spec 0166).
  'unlit_candle',
  'unlit_smoke',
  'unlit_cut_off',
  // Woken with the Sandman's sand in the eyes (spec 0166).
  'sand_in_eyes',
  // On a Lich's soul chain (spec 0137), or bound by a Bramble Archer (spec 0166).
  'soul_chain',
  'tied',
  // Asleep in the Dream (spec 0126).
  'asleep',
  'root',
  'taunt',
  'fire',
  'poison',
  'frost',
  'bleed',
  'stealth',
  // Lifted after a catch (spec 0044): not a buff.
  'lifted',
  // Underground, or carrying a bomb (spec 0112).
  'tunnel',
  'bomb',
  // Slowed by a Mountain King's Aftershock (spec 0112).
  'aftershock',
]);

/** Whether the unit is playing a hit reaction (a new blow may restart one, never an attack or a cast). */
const reacting = (u: Unit): boolean => {
  const name = u.oneShot?.getClip().name;
  const c = u.look.clips;
  return name !== undefined && (name === c.hit || name === c.hitHeavy || name === c.guard);
};

/** A floating damage or heal number (spec 0070 G). */
interface FloatNum {
  readonly el: HTMLDivElement;
  readonly uid: number;
  /** Effects-clock second it appeared, and how long it stays. */
  readonly at: number;
  readonly life: number;
  /** Fan-out offset and the sideways fall of its arc (px). */
  readonly lane: number;
  readonly drift: number;
  readonly lift: number;
  readonly big: boolean;
  /** Its unit's last place on screen (kept when the unit is gone). */
  x: number;
  y: number;
}

interface Unit {
  readonly uid: number;
  readonly team: 'player' | 'enemy';
  readonly def: UnitDef;
  readonly look: Look3D;
  /** What it shoots (spec 0167); null for one that fights hand to hand. */
  readonly shot: Shot | null;
  /** Umbriel's copy of a chosen unit (spec 0173): faded all fight. */
  readonly shade: boolean;
  readonly model: UnitModel;
  readonly group: Group;
  /** Its faction and class painted on the board in front of it (spec 0171), on a lineup board. */
  floorMarks?: Group;
  /** Star aura (in the effects scene), null at 1 star. */
  readonly aura: Aura | null;
  base: AnimationAction | null;
  baseName: string;
  oneShot: AnimationAction | null;
  /** Mixer time at which the one-shot starts blending back to the base loop. */
  oneShotReturnAt: number;
  /** Blend-out length for the current one-shot, in mixer seconds. */
  oneShotBlend: number;
  /** Death and victory hold their last pose instead of returning to the base loop. */
  oneShotHold: boolean;
  /** Fx second until which this unit's animation is held for a beat of impact. */
  impactUntil: number;
  /** A scheduled clip whose time is driven by battle time through a punchy curve. */
  drive: Drive | null;
  /** Smoothed run lean and turn bank, radians. */
  runLean: number;
  bank: number;
  /** Battle second of the last footstep puff. */
  stepAt: number;
  /** Idle breathing phase. */
  readonly breath: number;
  /** Buffs the unit gave itself (shown as a lingering aura while active). */
  readonly buffs: Set<string>;
  /** Fx second of the last lingering status particle. */
  statusFxAt: number;
  /** Materials currently faded for stealth. */
  ghosted: boolean;
  /** Hidden in forest (spec 0036): drawn faded with a leaf mark until it reveals itself. */
  covered: boolean;
  /** Stars circling the head while stunned (made on the first stun). */
  stunStars: StunStars | null;
  /** Second copy of each one-shot clip, so a clip that repeats back to back can crossfade into itself. */
  readonly altClips: Map<string, AnimationClip>;
  yaw: number;
  targetYaw: number;
  /** A turn in place from the battle (unitTurned): yaw sweeps from `from` to `to` over its ticks. */
  turn: { from: number; to: number; start: number; end: number } | null;
  /** The current step eases in from rest and out to rest (spec 0070 C), and owes a dust puff on arrival. */
  easeIn: boolean;
  easeOut: boolean;
  arrivePuff: boolean;
  /** Step progress (0..1) this frame, for the sprite's bob. */
  stepM: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  moveStart: number;
  moveEnd: number;
  hp: number;
  maxHp: number;
  shield: number;
  mana: number;
  maxMana: number;
  alive: boolean;
  deadAt: number;
  readonly statuses: Set<string>;
  /** The Lich whose soul chain it is on (spec 0137), while it has that status. */
  chainedBy: number | null;
  /** The Bramble Archer whose briar binds it (spec 0166). */
  tiedBy: number | null;
  /** Ailment stack counts by element (spec 0055). */
  readonly stacks: Map<string, number>;
  /** Procedural spine / chest / head layer (null if the model lacks the bones). */
  readonly rig: BodyRig | null;
  /** What the layer is asked to do this frame (reused). */
  readonly rigIn: RigDrive;
  /** Unit this one is watching (its target, or whoever just hit it). */
  focus: number | null;
  /** The hex ring at its feet (spec 0115), made on its first hex. */
  hexRing: HexRing | null;
  /** Shield wall pips (spec 0116) and rage marks (spec 0117), made on their first status. */
  wallRing: HexRing | null;
  rageRing: HexRing | null;
  /** Idle loop speed: a few percent off 1 per unit, so a crowd never breathes in step. */
  readonly idleRate: number;
  /** Hit glow, on the fx clock: start, length, peak, colour, and the world direction toward the blow. */
  hitAt: number;
  hitSec: number;
  hitPeak: number;
  /** The glow opens with a one-frame white pop (blows, not damage ticks). */
  hitPop: boolean;
  readonly hitColor: Color;
  readonly hitFrom: Vector3;
  /** Shake of the struck body along the blow (world units, decays fast). */
  shakeAmt: number;
  /** Fallen body: shadow already dropped for the dissolve. */
  dissolving: boolean;
  /** Whether the model is currently drawn see-through for stealth. */
  stealthed: boolean;
  /** Melee weapon mesh with its blade's base and tip in its own space (for swing trails). */
  readonly weapon: { obj: Object3D; base: Vector3; tip: Vector3 } | null;
  trailUntil: number;
  /** Fx second the weapon trail starts (the strike, not the wind-up). */
  trailFrom: number;
  /** Normalised model scale, before animation squash. */
  readonly baseScale: number;
  /** Fx-clock second the unit drops onto the board (staggered intro). */
  spawnAt: number;
  /** Melee lunge, in battle seconds. */
  /** World units the body stands towards its target right now. */
  lunge: number;
  readonly lungeDir: Vector3;
  /** Hit knockback, on the fx clock: start, length and peak offset along `knockDir`. */
  knockAt: number;
  knockSec: number;
  knockAmt: number;
  readonly knockDir: Vector3;
  /** Caster lift ends at this battle second. */
  castUntil: number;
  /** Victory hop start (fx clock), -1 if none. */
  winAt: number;
  spawnFx: boolean;
  /**
   * The pixel sprite card of a pilot unit (spec 0026), shown in the pixel look instead of the model.
   * A Moonbound swaps it for its wolf when it turns (spec 0120).
   */
  sprite: SpriteCard | null;
  /** Present on the board: dropped in, or fallen (the intro and death rule both looks share). */
  shown: boolean;
  readonly el: HTMLDivElement;
  readonly hpEl: HTMLDivElement;
  /** The ghost chunk behind the health (spec 0070 G), and the share it shows. */
  readonly ghEl: HTMLDivElement;
  ghostF: number;
  readonly shEl: HTMLDivElement;
  readonly mnEl: HTMLElement;
  readonly stEl: HTMLDivElement;
}

const STYLE_ID = 'mw-battle3d-style';
const CSS = `
.mw3-overlay{position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:var(--font-body, sans-serif)}
.mw3-cine{position:absolute;left:0;right:0;background:#050403;pointer-events:none;transform:scaleY(0);transition:transform .4s cubic-bezier(.3,0,.2,1)}
.mw3-cine.top{top:0;transform-origin:top}
.mw3-cine.bottom{bottom:0;transform-origin:bottom}
.mw3-bar{position:absolute;left:0;top:0;width:62px;will-change:transform}
.mw3-bar .frame{height:9px;background:rgba(14,11,8,.88);border:1px solid rgba(0,0,0,.9);border-radius:3px;position:relative;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.6)}
.mw3-bar .hp,.mw3-bar .gh,.mw3-bar .sh{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:left center}
.mw3-bar .hp{border-radius:2px;transition:transform .12s linear}
.mw3-bar .gh{background:#fff1d6;opacity:.85;transition:transform .45s cubic-bezier(.4,0,.6,1) .32s}
.mw3-bar .sh{background:#5f86ad;box-shadow:inset 0 0 0 1px #d6e6f5;border-radius:2px}
.mw3-bar .mn{height:3px;margin-top:2px;background:rgba(14,11,8,.8);border-radius:2px;overflow:hidden}
.mw3-bar .mn i{display:block;height:100%;width:100%;background:#5aa0e6;transform-origin:left center}
.mw3-bar .pips{position:absolute;left:50%;top:-15px;transform:translateX(-50%);font-size:14px;line-height:1;letter-spacing:0;text-shadow:0 1px 2px #000}
.mw3-bar .st{position:absolute;left:100%;top:-3px;margin-left:3px;display:flex;gap:2px}
.mw3-bar .st b{width:11px;height:11px;border-radius:50%;border:1px solid #000;display:block;font:700 14px/14px sans-serif;color:#000;text-align:center}
.mw3-bar .st b:not(:empty){width:auto;min-width:16px;height:16px;border-radius:8px;padding:0 2px;margin-top:-2px;box-sizing:border-box}
.mw3-num{position:absolute;left:0;top:0;font-weight:800;font-size:22px;color:#fff;text-shadow:0 2px 0 #000,0 0 6px rgba(0,0,0,.8);white-space:nowrap;will-change:transform,opacity;opacity:0}
.mw3-num.crit{color:#ffd65a;-webkit-text-stroke:1px #5a3a00;text-shadow:0 2px 0 #000,0 0 10px rgba(255,190,60,.75)}
.mw3-num.small{font-size:16px}
.mw3-num.big{font-size:28px}
.mw3-label{position:absolute;transform:translate(-50%,-100%);font-family:var(--font-display, serif);font-size:20px;color:#f6e7c4;text-shadow:0 2px 0 #000,0 0 10px rgba(0,0,0,.9),0 0 16px var(--glow, transparent),0 0 4px var(--glow, transparent);animation:mw3label 1.2s ease-out forwards;white-space:nowrap;letter-spacing:.04em}
.mw3-banner{position:absolute;left:0;right:0;top:44%;text-align:center;font-family:var(--font-display, serif);font-size:54px;color:#f0c96a;text-shadow:0 3px 0 #000,0 0 30px rgba(0,0,0,.9);animation:mw3banner 2.2s ease-out forwards;letter-spacing:.08em}
/* A traveler (spec 0095): an amber frame and a name tag over his bar. */
.mw3-bar.traveler .frame{border-color:#7a4d06;box-shadow:0 0 0 1px #e0a12c,0 1px 3px rgba(0,0,0,.6)}
.mw3-bar.traveler::before{content:'Traveler';position:absolute;left:50%;bottom:100%;transform:translateX(-50%);margin-bottom:3px;font:700 14px/1 var(--font-body, sans-serif);letter-spacing:.06em;color:#ffd98a;text-shadow:0 1px 0 #000,0 0 4px #000;white-space:nowrap}
.mw3-bar.traveler:has(.pips)::before{bottom:calc(100% + 15px)}
/* A storm's bolt (spec 0095): the field whitens for a moment. */
.mw3-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 30%,rgba(255,250,225,.55),rgba(255,250,225,.12) 60%,transparent);animation:mw3flash .42s ease-out forwards}
@keyframes mw3flash{0%{opacity:0}12%{opacity:1}30%{opacity:.35}45%{opacity:.8}100%{opacity:0}}
@media (prefers-reduced-motion: reduce){.mw3-flash{animation:none;opacity:.25}}
@keyframes mw3label{0%{opacity:0;margin-top:8px}15%{opacity:1;margin-top:0}75%{opacity:1}100%{opacity:0;margin-top:-14px}}
@keyframes mw3banner{0%{opacity:0;scale:1.15}15%{opacity:1;scale:1}75%{opacity:1}100%{opacity:0}}
.mw3-count{position:absolute;left:0;right:0;top:38%;text-align:center;font-family:var(--font-display, serif);font-size:120px;line-height:1;color:#f6e7c4;text-shadow:0 4px 0 #000,0 0 40px rgba(0,0,0,.9);animation:mw3count 1s ease-out forwards;pointer-events:none}
.mw3-count.go{color:#f0c96a;font-size:96px;letter-spacing:.08em;animation-duration:1.1s}
@keyframes mw3count{0%{opacity:0;scale:1.6}18%{opacity:1;scale:1}75%{opacity:1}100%{opacity:0;scale:.9}}
@media (prefers-reduced-motion: reduce){.mw3-label,.mw3-banner,.mw3-count{animation-duration:.01s}}
`;

/** The Heralds' call (spec 0169): horn brass. */
const CALL_COLOR = '#e8c33a';
const STATUS_COLOR: Record<string, string> = {
  mirror: '#cfe4f5',
  mimic: '#9fb8d8',
  /** A shard of glass in it, a heal shared with its twin, what a copy took from it (spec 0166). */
  lodged_shard: '#bcd9ee',
  twin_light: '#e6eef7',
  copied_out: '#7f93ad',
  silence: '#6a5a8a',
  rewritten: '#a02a24',
  // The Hourglass Monks (spec 0125): the order turned back a few seconds.
  rewind: '#b49a52',
  // The Dreamwalkers (spec 0126): asleep in the Dream, and members stepped into it.
  asleep: '#c07a9a',
  /** Its time is held (spec 0166): what it takes waits. */
  held_time: '#b49a52',
  dream: '#8a7ad0',
  /** Mana held back by Hesh, damage owed to Sable (spec 0173). */
  hushed: '#9fb8c4',
  indebted: '#f1d9a0',
  stun: '#f1c94b',
  root: '#7fae4a',
  fire: '#f0803a',
  poison: '#8fd14f',
  bleed: '#c2312b',
  frost: '#9fd6f5',
  taunt: '#d65a4a',
  stealth: '#9a8fb0',
  prey: '#62a548',
  /** Called to arms by a Herald's bonus (spec 0169). */
  called: CALL_COLOR,
  /** The Widow's warband (spec 0163), after a fall. */
  vengeance: '#7d7396',
  /** Turned to the other side (spec 0114, the Grand Vizier). */
  charmed: '#b070e0',
  /** On a Lich's chain (spec 0137). */
  soul_chain: SOUL_CHAIN_COLOR,
  /** Bound to another by a briar (spec 0166, the Bramble Archer). */
  tied: BRIAR_COLOR,
  /** The Coven's hex (spec 0115). */
  hex: HEX_COLOR,
};

/** Model opacity while stealthed. */
const STEALTH_OPACITY = 0.35;
/** Model opacity while hidden in forest (spec 0036). */
const FOREST_OPACITY = 0.45;

/** Runes glow frost blue, the Northmen's magic (spec 0040). */
const RUNE_COLOR = '#9ad8ff';
/** The ground under a stone about to fall (spec 0045). */
const STRIKE_COLOR = '#ff5a3c';

const CROWN_POINT_Y = 0.09;

/** The catapult's throw (spec 0104), in seconds: the whip, when it rests at the stop, the winch back. */
const CAT_WHIP = 0.18;
const CAT_REST = 0.75;
const CAT_WINCH = 1.3;

/** A small gold crown floating over a unit `height` tall: a band and five points (spec 0104). */
function lordCrown(height: number): Group {
  const gold = new MeshBasicMaterial({ color: '#f2c64a' });
  const crown = new Group();
  const band = new Mesh(new CylinderGeometry(0.17, 0.15, 0.09, 20, 1, true), gold);
  band.material.side = 2;
  crown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const point = new Mesh(new ConeGeometry(0.035, 0.1, 6), gold);
    // Heights here are the crown's own, over its band: it floats over the head, not the ground.
    point.position.set(Math.cos(a) * 0.16, CROWN_POINT_Y, Math.sin(a) * 0.16);
    crown.add(point);
  }
  crown.position.y = height + 0.18;
  return crown;
}

function disposeMesh(m: Mesh): void {
  m.removeFromParent();
  m.geometry.dispose();
  (m.material as Material).dispose();
}

/**
 * WebGL renderers are pooled (2026-12-03): making one is a new GL context, and with it every
 * shader compiled again and every mesh uploaded again, the bulk of a map's load. A view borrows
 * one and hands it back; the next view finds its programs and its environment light ready.
 */
interface PooledRenderer {
  readonly renderer: WebGLRenderer;
  /** The image-based ambient light, built once per renderer. */
  readonly env: Texture;
}
const RENDERER_POOL: PooledRenderer[] = [];
/** Point lights in every battle scene: the most flames an arena has (the cathedral's 13). */
export const ARENA_POINT_LIGHTS = 13;
/** Two: a library or battle view and the one replacing it can overlap for a moment. */
const RENDERER_POOL_MAX = 2;

/** Arenas whose shaders a pooled renderer already compiled (spec 0070 A). */
const WARMED = new Set<string>();
/** Real views open now (warm-up views don't count). */
let liveViews = 0;
const idle = (fn: () => void): void => {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 5000 });
  else setTimeout(fn, 300);
};

function takeRenderer(): PooledRenderer {
  const free = RENDERER_POOL.pop();
  if (free) return free;
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.domElement.style.display = 'block';
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return { renderer, env };
}

function giveBackRenderer(p: PooledRenderer): void {
  p.renderer.setRenderTarget(null);
  if (RENDERER_POOL.length < RENDERER_POOL_MAX) RENDERER_POOL.push(p);
  else {
    p.env.dispose();
    p.renderer.dispose();
  }
}

/** Fight playback runs under real time (10% slower on 2026-12-07, 15% more on 2026-12-27), at every speed setting. */
const PLAYBACK_PACE = 0.765;

export class BattleView3D {
  onProgress: ((tick: number, totalTicks: number) => void) | null = null;
  onEnd: (() => void) | null = null;
  /** An act boss used a skill for the first time this fight (spec 0153); never while skipping. */
  onBossSkill: ((uid: number, skill: string) => void) | null = null;
  /** Settings (spec 0042): camera shake on heavy blows, and the floating damage and heal numbers. */
  shakeScale = 1;
  showNumbers = true;
  /** Each event as it plays live (not on a skip), with where it happens on screen, -1 left .. 1 right (spec 0041). */
  onCue: ((e: BattleEvent, pan: number) => void) | null = null;
  /** The enemy's act boss (spec 0153): health, most health and shield, a few times a second. */
  onBoss: ((hp: number, maxHp: number, shield: number) => void) | null = null;
  /**
   * A click on a unit (its uid) or on empty ground (null). While set, units can be picked: the
   * cursor shows a hand over them and the picked one wears a gold ring.
   */
  onSelect: ((uid: number | null) => void) | null = null;
  private selected: number | null = null;
  private selectRing: Mesh | null = null;
  /** Where the current press started: a press that ends near it is a click, not a camera drag. */
  private press: { x: number; y: number } | null = null;

  private readonly opts: BattleViewOptions;
  private readonly tps: number;
  private renderer: WebGLRenderer | null = null;
  private readonly scene = new Scene();
  /** The battlefield's terrain pieces (spec 0036), if any. */
  private terrainGroup: Group | null = null;
  /** The grid `terrainGroup` was built from, to skip rebuilding the same ground. */
  private terrainGrid: readonly string[] | null = null;
  /** Effects render in their own pass straight after the scene, depth tested against it. */
  private readonly fxScene = new Scene();
  private readonly camera: PerspectiveCamera;
  private readonly overlay = document.createElement('div');
  private readonly fx = new Fx3D();
  private readonly sfx = new SpellFx();
  private readonly units = new Map<number, Unit>();
  private result: BattleResult | null = null;
  private next = 0;
  private cursor = 0;
  private fxSec = 0;
  private speed: BattleSpeed = 1;
  private paused = false;
  private ended = true;
  private lastProgress = -1;
  private raf = 0;
  private lastTime = 0;
  private destroyed = false;
  /** The camera's jolt (spec 0070 G): size, when (effects clock), and its direction on screen. */
  private shakeAmp = 0;
  private shakeAt = -1e9;
  private shakeDx = 1;
  private shakeDy = 0;
  /**
   * Camera on an orbit around the board: `azimuth` is the angle from straight behind the
   * player's side (0 = centred, positive swings toward the right-hand corner), `pitch` the
   * angle above the floor, `distance` from the look target.
   */
  /** Current (smoothed) and wanted orbit; the player rotates and zooms the wanted one. */
  private readonly camOrbit = { ...savedOrbit };
  private readonly camGoal = { ...savedOrbit };
  private readonly camBase = orbitPosition(this.camOrbit, new Vector3(0, 0, 0.6));
  private drag: { x: number; y: number } | null = null;
  private detachInput: (() => void) | null = null;
  /** Battle seconds advanced this frame (unit motion is frame-rate independent). */
  private stepDt = 0;
  private readonly torches: PointLight[] = [];
  /** Sprite light tint (spec 0026): the ambient term, and the board's mean light (per channel). */
  private readonly spriteAmbient = new Color(0, 0, 0);
  private readonly spriteMean = new Color(1, 1, 1);
  private readonly spriteLight = new Color();
  private readonly spriteShade = {
    tint: new Color(1, 1, 1),
    add: new Color(),
    rim: new Color(),
    dissolve: 0,
    stealth: false,
  };
  private readonly spriteAnchor = new Vector3();
  private readonly spriteGlow = new Color();
  /** The rim of a lit sprite: warm gold, a little over 1 so the bloom catches it. */
  private readonly rimGold = new Color('#ffd36e').multiplyScalar(1.4);
  private readonly flames: Vector3[] = [];
  /** The arena's weather and creatures, moved each frame. */
  private life: ArenaLife | null = null;
  /** The pooled renderer this view borrowed (`takeRenderer`), handed back on destroy. */
  private pooled: PooledRenderer | null = null;
  /** The key light, whose shadow map shrinks on a slow machine. */
  private sun: DirectionalLight | null = null;
  /** Quality level 0 to 2 (see `applyQuality`); auto steps it with the frame rate (spec 0070 A). */
  private quality = startLevel(GRAPHICS.quality);
  private perf = { frames: 0, ms: 0, since: 0 };
  /** When auto quality last stepped down: it waits a while before trying a step up. */
  private droppedAt = -1e9;
  private offGraphics: (() => void) | null = null;
  /** The battle director (spec 0070 H): handed back to the player for this fight by a drag or wheel. */
  private directorOff = false;
  /** Its layer over the orbit: the sweep's extra azimuth, and the look point's nudge (current and wanted). */
  private dirAz = 0;
  private readonly dirLook = new Vector3();
  private readonly dirLookGoal = new Vector3();
  private dirLookUntil = 0;
  private dirNudgeAt = -1e9;
  /** The final blow (battle ticks) and who falls, the push-in scale now, and the letterbox bars. */
  private final: { tick: number; uid: number } | null = null;
  private push = 1;
  private readonly cine: HTMLDivElement[] = [];
  /** Battle from a lineup: the lineup's inset share, easing to 0 as the fight begins (spec 0070 E). */
  private introInset = 0;
  /** Counted in `liveViews` (a real view, not a warm-up). */
  private counted = false;
  /** Last frame drawn (for the frame cap). */
  private drawnAt = 0;
  private resizeObs: ResizeObserver | null = null;
  private lastPr = 0;
  private flameAt = 0;
  private dustAt = 0;
  private sparkleAt = 0;
  private readonly v = new Vector3();
  /** Effects-clock seconds advanced this frame. */
  private fxDt = 0;
  /** Each caster's latest spell school, so its spell damage glows in the right colour. */
  private readonly castSchool = new Map<number, { school: School; at: number }>();
  private readonly hitDirView = new Vector3();
  private readonly white = new Color('#fff4e0');
  private readonly trailTip = new Vector3();
  private readonly bodyOff = new Vector3();
  /** Real seconds left before battle time starts moving. */
  private prep = 0;
  private cues: Cue[] = [];
  /** For each step of a chained walk, where the following step goes (for smoother facing). */
  private moveAhead = new Map<BattleEvent, { x: number; y: number }>();
  private cueNext = 0;
  private prepShown = -1;
  private readonly lookTarget = new Vector3(0, 0, 0.6);
  private hitstop = 0;
  private readonly trailBase = new Vector3();
  /** Lineup mode: a static board (and bench) for arranging units; no playback. */
  private readonly lineup: boolean;
  private readonly benchSize: number;
  /** Lineup mode: the fitted view, where double-click returns to. */
  private homeOrbit: Orbit = { ...DEFAULT_ORBIT };
  /** True when this battle started from the lineup's view (see `lineupHome`). */
  private fromLineup = false;
  private lineupShown = false;
  /** Lineup mode: the unit carried in a drag, hidden from its spot (spec 0066). */
  private liftedKey: number | null = null;
  /** Lineup mode: DOM hit targets kept over each unit's figure (drag, click, tooltip). */
  private readonly handles = new Map<number, HTMLElement>();
  private rail: readonly HTMLElement[] = [];
  /** Lineup mode: kept just past the bench's lower end on screen (the sell barrel), or none. */
  private benchEnd: HTMLElement | null = null;
  private readonly benchEndAt = new Vector3();
  private readonly marks = new Map<number, Mesh>();
  /** Quarter turns that keep the painted faction and class marks facing the camera (spec 0171). */
  private marksTurn = 0;
  /** Runes carved on the ground (spec 0040), by rune id. */
  private readonly runeMarks = new Map<number, Mesh>();
  /** Ground marks of strikes in the air (spec 0045), by strike id. */
  /** Chasms open in the ground (spec 0112), by id, and the last Aftershock shown (its tick). */
  private readonly chasms = new Map<number, { look: ChasmLook; from: number; to: number }>();
  private readonly sandWalls = new Map<number, { look: SandWallLook; from: number }>();
  private quakeTick = -1;
  private readonly strikeMarks = new Map<
    number,
    { group: Group; from: number; to: number; cells: readonly { x: number; y: number }[] }
  >();
  /** The catapult's marked cells (spec 0104), shown until its stone lands. */
  /** The siege catapult's arm and the stone in its cup (spec 0104), and when it last threw. */
  private catArm: Object3D | null = null;
  private catStone: Object3D | null = null;
  private catThrownAt = -Infinity;
  private batteryMarks: { group: Group; to: number; cells: readonly { x: number; y: number }[] }[] = [];
  /** The tick of each unit's latest shaped shot: its strike mark needs no stone of its own. */
  private readonly lastShotTick = new Map<number, number>();
  /** Floating numbers per unit: how many are up right now, so new ones fan out instead of stacking. */
  private readonly numStack = new Map<number, { n: number; at: number }>();
  private bossAt = 0;
  private markSelected: number | null = null;
  private markTargets: readonly number[] = [];
  private markLine: readonly number[] = [];
  private hoverTile: Mesh | null = null;
  /** Lineup mode: the spots lit while something is dragged (where it may go). */
  private readonly glowTiles: Mesh[] = [];
  private benchSlots: BenchSlots | null = null;
  /** The sell barrel past the bench's end (spec 0094). */
  private sellBarrel: SellBarrel3D | null = null;
  private readonly raycaster = new Raycaster();
  private readonly floor = new Plane(new Vector3(0, 1, 0), -0.06);
  /** The raised enemy half's top, as a picking plane (spec 0097); the floor's own when nothing is raised. */
  private readonly rampart: Plane;
  /** How much higher the enemy half stands on a siege (spec 0097); 0 elsewhere. */
  private readonly raise: number;
  /**
   * The battlefield is drawn in the pixel look only (spec 0025, ink removed 2026-11-30): an
   * orthographic camera and a low resolution pipeline. The perspective camera still frames the
   * views (lens, lineup fit) and sets the zoom's default scale.
   */
  private readonly ortho = new OrthographicCamera(-1, 1, 1, -1, PIXEL.near, PIXEL.far);
  /** This view's switches on the arena's shader patch: hatching off, floor mask on. */
  private readonly worldLook = createWorldLook();
  private readonly background = new Color('#120d09');
  /** The theme's flame particle colours. */
  private get sparks(): readonly [string, string] {
    return arenaTheme(this.opts.theme).sparks;
  }
  private pixel: {
    composer: EffectComposer;
    sceneTarget: WebGLRenderTarget;
    ao: ShaderPass;
    bloom: UnrealBloomPass;
    grade: ShaderPass;
    outline: ShaderPass;
    upscale: ShaderPass;
    k: number;
    w: number;
    h: number;
  } | null = null;
  /** The pixel look's zoom (spec 0026): the scale k (0 = the default), and the default itself. */
  private pixelK = 0;
  private pixelDefaultK = 1;
  /** The drawing pixels per screen pixel `pixelK` was picked at, and whether it is still the opening zoom. */
  private pixelRatio = 0;
  private atOpeningZoom = false;
  /**
   * The lineup's opening view, as a share of its zoom level: 1, or just less, so the whole board stands clear
   * of the panels over it (a zoom level is often half the size). A fight eases back to 1; a wheel step ends it.
   */
  private room = 1;
  private readonly wheelSteps = new WheelSteps();
  private readonly camRight = new Vector3();
  private readonly shakeOff = new Vector3();
  private readonly camUp = new Vector3();
  private readonly headAt = new Vector3();
  private readonly dirLookAt = new Vector3();
  /** Floating numbers in flight (spec 0070 G), moved each frame on the effects clock. */
  private readonly nums: FloatNum[] = [];

  private constructor(opts: BattleViewOptions) {
    this.opts = { ...opts };
    this.raise = arenaTheme(opts.theme).raise ?? 0;
    this.rampart = new Plane(new Vector3(0, 1, 0), -(0.06 + this.raise));
    // Ground effects stand on the floor under them: the wall walk on a siege, the board elsewhere.
    this.fx.floor = this.sfx.floor = (z) => this.groundY(z) - 0.06;
    this.lineup = opts.mode === 'lineup';
    this.benchSize = this.lineup ? (opts.benchSize ?? 0) : 0;
    this.tps = opts.ctx.config.battle.ticksPerSecond;
    this.camera = new PerspectiveCamera(BASE_FOV, opts.width / opts.height, 0.1, 100);
    if (!this.lineup) this.fitLens();
  }

  /** The camera the scene is drawn, picked and laid out with. */
  private get cam(): Camera {
    return this.ortho;
  }

  /**
   * The zoom a view opens at (and double-click returns to): the default scale, except the new
   * floor's board, which opens one level closer (the player's call, 2026-11-30).
   */
  private startK(): number {
    const closer = this.lineup && this.opts.focus !== 'player' ? 1 : 0;
    return stepLevel(this.pixelLevels(), this.pixelDefaultK, -closer + (this.opts.zoomOut ?? 0));
  }

  /** Screen pixels per scene pixel: the zoom level, less what the lineup's panels take. */
  private screenK(): number {
    return Math.max(1, this.pixel?.k ?? 1) * this.room;
  }

  /**
   * Lineup mode under a top panel: centre the board, its tallest figures and the bench in the uncovered part
   * of the view, and set `room` so they fit it at level `k`, `bufferHeight` drawing pixels tall.
   */
  private makeRoom(k: number, bufferHeight: number): void {
    this.room = 1;
    if (!this.lineup || this.opts.focus === 'player' || !this.opts.insetTop) return;
    const x = BOARD_W / 2;
    const z = BOARD_H / 2;
    const far = this.groundY(0.5 - z) - 0.06;
    const pts = [
      // Heads of the units on the outer cells, then the board's near corners and the bench.
      ...[0.5 - x, x - 0.5].map((at) => new Vector3(at, 1.1 + far, 0.5 - z)),
      ...[-x, x].map((at) => new Vector3(at, 0, z)),
      ...(this.benchSize > 0 ? [new Vector3(-this.benchSize / 2, 0, BENCH_Z + 0.5)] : []),
    ];
    // The sell barrel, with its label under it.
    if (this.sellBarrel) pts.push(this.sellBarrel.group.position.clone().add(new Vector3(0, 0, 0.6)));
    const back = orbitPosition(this.homeOrbit, new Vector3()).normalize();
    const up = new Vector3(0, 1, 0).addScaledVector(back, -back.y).normalize();
    const at = pts.map((p) => p.dot(up));
    const lo = Math.min(...at);
    const hi = Math.max(...at);
    // The look point slides along the ground, straight up or down the screen.
    const ground = new Vector3(up.x, 0, up.z);
    const by = ((lo + hi) / 2 - this.lookTarget.dot(up)) / ground.lengthSq();
    this.lookTarget.addScaledVector(ground, by);
    this.camBase.copy(orbitPosition(this.camOrbit, this.lookTarget));
    if (lineupHome) lineupHome = { ...lineupHome, x: this.lookTarget.x, z: this.lookTarget.z };
    const free = (bufferHeight * this.visibleHeight()) / Math.max(1, this.opts.height);
    this.room = Math.min(1, (free * PIXEL.worldPerPixel) / (k * (hi - lo)));
  }

  /** The pixel look's zoom levels around this view's default scale. */
  private pixelLevels(): number[] {
    return pixelLevels(this.pixelDefaultK);
  }

  /** The scene for the pixel look: no hatching, the floor masked out, no sky colour (alpha 0). */
  private applyLook(): void {
    // The board keeps its ink hatching (it is not pixel art); only the characters are.
    this.worldLook.hatch.value = 1;
    this.worldLook.floorMask.value = 1;
    this.scene.background = null;
    this.ensurePixel();
  }

  /** A unit for the pixel look: no hatching, and its ink outline shells off (they would double the outline). */
  private applyLookToUnit(u: Unit): void {
    u.model.shading.hatch.value = 1;
    u.group.traverse((o) => {
      if ((o.userData as { outline?: boolean }).outline) o.visible = false;
    });
  }

  /**
   * Battle mode: the view's size changed (its container was resized). The scene is redrawn at
   * the new size, and the lens widens on narrow views so the board's width still fits.
   */
  /** Lineup mode: the panels' cover at the top less the bottom's, as a share of the view's height. */
  private insetShare(): number {
    if (!this.lineup) return 0;
    const inset = Math.max(0, this.opts.insetTop ?? 0) - Math.max(0, this.opts.insetBottom ?? 0);
    return inset / Math.max(1, this.opts.height);
  }

  /** Lineup mode: the view's height left uncovered by panels over its top and bottom (layout pixels). */
  private visibleHeight(): number {
    if (!this.lineup) return Math.max(1, this.opts.height);
    const bottom = Math.max(0, this.opts.insetBottom ?? 0, this.opts.fitInsetBottom ?? 0);
    const covered = Math.max(0, this.opts.insetTop ?? 0) + bottom;
    return Math.max(1, this.opts.height - covered);
  }

  /** Lineup mode: a panel now covers `px` layout pixels at the top; reframe below it. */
  setInsetTop(px: number): void {
    if (!this.lineup || (this.opts.insetTop ?? 0) === px) return;
    this.opts.insetTop = px;
    this.resize(this.opts.width, this.opts.height);
  }

  /** Lineup mode: a dock now covers `px` layout pixels at the bottom; reframe above it. */
  setInsetBottom(px: number): void {
    if (!this.lineup || (this.opts.insetBottom ?? 0) === px) return;
    this.opts.insetBottom = px;
    this.resize(this.opts.width, this.opts.height);
  }

  /** Lineup mode: the zoom is fitted as if `px` layout pixels were covered at the bottom (at least). */
  setFitInsetBottom(px: number): void {
    if (!this.lineup || (this.opts.fitInsetBottom ?? 0) === px) return;
    this.opts.fitInsetBottom = px;
    this.resize(this.opts.width, this.opts.height);
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (this.destroyed) return;
    this.opts.width = w;
    this.opts.height = h;
    if (!this.lineup) this.fitLens();
    else {
      // A new shape needs a new framing for the board and bench (this resets any turn or zoom),
      // and so a new pixel scale: the old one was picked for the old size.
      this.fitLineupCamera();
      this.pixelK = 0;
    }
    // Force a refit: the on-screen scale may have changed even when the size did not.
    this.lastPr = 0;
    this.fitResolution();
  }

  /** Vertical field of view: the base one, widened when the view is narrower than the design. */
  private fitLens(): void {
    const aspect = this.opts.width / this.opts.height;
    const half = (BASE_FOV * Math.PI) / 360;
    this.camera.aspect = aspect;
    this.camera.fov =
      aspect >= MIN_ASPECT ? BASE_FOV : (Math.atan((Math.tan(half) * MIN_ASPECT) / aspect) * 360) / Math.PI;
    this.camera.updateProjectionMatrix();
  }

  static async create(parent: HTMLElement, opts: BattleViewOptions): Promise<BattleView3D> {
    const view = new BattleView3D(opts);
    const [, arena] = await Promise.all([preloadBodies(), buildArena(opts.theme, opts.land, opts.ladders)]);
    if (view.destroyed) return view;
    view.init(parent, arena);
    // Compile the scene's shaders off the main thread where the browser can (a pooled renderer
    // already holds most of them), then start drawing: no frozen first frame.
    const r = view.renderer;
    if (r) {
      view.fx.prewarm();
      try {
        await Promise.all([r.compileAsync(view.scene, view.cam), r.compileAsync(view.fxScene, view.cam)]);
      } catch {
        // Compiling ahead is only a head start: the first frame compiles whatever is left.
      }
      view.fx.clear();
    }
    if (!view.destroyed) view.start();
    return view;
  }

  /**
   * Opens and closes an arena view off screen (in idle time at start up), so the pooled renderer
   * already holds the arena's, the ink's and the pixel passes' shaders when the first real view opens.
   */
  static async warmUp(ctx: BattleViewOptions['ctx'], theme: string, force = false): Promise<void> {
    if (RENDERER_POOL.length > 0 && !force) return;
    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:480px;height:320px;pointer-events:none;';
    document.body.appendChild(host);
    try {
      const view = await BattleView3D.create(host, {
        ctx,
        width: 480,
        height: 320,
        mode: 'lineup',
        focus: 'board',
        benchSize: 0,
        theme,
        warm: true,
      });
      // Two frames: the scene and the passes all draw once.
      await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
      view.destroy();
    } finally {
      host.remove();
    }
  }

  /**
   * Warms each arena's shaders once (spec 0070 A), one at a time in idle moments, and only while no
   * real view is open, so a battle on any arena opens with nothing left to compile.
   */
  static warmArenas(ctx: BattleViewOptions['ctx'], themes: readonly string[]): void {
    const todo = themes.filter((t) => !WARMED.has(t));
    const step = (): void => {
      const theme = todo.shift();
      if (!theme) return;
      if (liveViews > 0) {
        todo.unshift(theme);
        setTimeout(() => idle(step), 4000);
        return;
      }
      WARMED.add(theme);
      void BattleView3D.warmUp(ctx, theme, true)
        .catch(() => undefined)
        .then(() => idle(step));
    };
    idle(step);
  }

  play(result: BattleResult): void {
    if (this.destroyed || !this.renderer) return;
    if (this.selected !== null) this.onSelect?.(null);
    this.select(null);
    this.liftedKey = null;
    for (const u of this.units.values()) this.removeUnit(u);
    this.units.clear();
    this.castSchool.clear();
    this.clearRunes();
    this.fx.clear();
    this.sfx.clear();
    this.overlay.querySelectorAll('.mw3-num,.mw3-label,.mw3-banner,.mw3-count').forEach((n) => n.remove());
    this.nums.length = 0;
    // The director starts each fight afresh (spec 0070 H): the opening sweep, the final blow to watch for.
    this.directorOff = false;
    this.final = finalBlow(result.events);
    this.dirLook.set(0, 0, 0);
    this.dirLookGoal.set(0, 0, 0);
    this.dirAz = 0;
    this.result = result;
    this.next = 0;
    this.cursor = 0;
    this.cues = this.buildCues(result);
    this.moveAhead = this.buildMoveAhead(result);
    this.cueNext = 0;
    this.prep = PREP_SEC;
    this.prepShown = -1;
    this.ended = false;
    this.lastProgress = -1;
    // Only the lineups appear during the countdown; orders and opening shots wait for "Fight!".
    this.applyUpTo(0, true, true);
  }

  /**
   * Before the result arrives (spec 0070 E): stand both lineups where they will start, so the board is
   * never empty while the fight is simulated. `play` replaces them with the battle's own units.
   */
  preview(input: BattleInput): void {
    if (this.destroyed || !this.renderer || this.result) return;
    let uid = -1;
    for (const [team, list] of [
      ['player', input.player],
      ['enemy', input.enemy],
    ] as const)
      for (const setup of list) {
        const def = this.opts.ctx.content.db.units[setup.def];
        if (!def) continue;
        const id = uid--;
        this.spawnUnit({
          type: 'unitSpawned',
          tick: 0,
          uid: id,
          team,
          def: setup.def,
          stars: def.stars,
          cell: setup.cell,
          maxHp: 1,
          maxMana: 0,
          mana: 0,
        });
        const u = this.units.get(id);
        if (u) u.el.style.display = 'none';
      }
  }

  setSpeed(speed: BattleSpeed): void {
    this.speed = speed;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  skipToEnd(): void {
    const r = this.result;
    if (!r || this.ended || this.destroyed) return;
    this.prep = 0;
    this.cueNext = this.cues.length;
    this.overlay.querySelectorAll('.mw3-count').forEach((n) => n.remove());
    for (const u of this.units.values()) {
      u.rig?.restore();
      u.model.unpose();
    }
    this.applyUpTo(Number.POSITIVE_INFINITY, false);
    this.cursor = r.ticks + TAIL_SEC * this.tps;
    this.fx.clear();
    this.sfx.clear();
    // Place everyone once, at rest: no spring time passes on a skip.
    this.fxDt = 0;
    for (const u of this.units.values()) {
      if (!u.alive) u.group.visible = false;
      this.placeUnit(u);
    }
    this.finish(r);
  }

  // ------------------------------------------------------------------------- lineup mode

  /**
   * Lineup mode: show these units standing on their cells. Units already shown with the same key
   * and def just move to their new cell; new ones drop in; the rest are removed.
   */
  /** Lay this battlefield's terrain on the board (spec 0036); undefined clears it to open ground. */
  setTerrain(grid: readonly TerrainKind[] | undefined): void {
    if (this.destroyed) return;
    const same =
      grid === undefined
        ? this.terrainGrid === null
        : this.terrainGrid !== null &&
          grid.length === this.terrainGrid.length &&
          grid.every((k, i) => k === this.terrainGrid?.[i]);
    if (same) return;
    if (this.terrainGroup) disposeTerrain(this.terrainGroup);
    this.terrainGroup = null;
    this.terrainGrid = grid ? [...grid] : null;
    // A siege fights on the castle's stone: no terrain is laid there (spec 0097).
    if (!grid || this.raise > 0) return;
    const g = buildTerrain(grid);
    this.scene.add(g);
    inkArena(g, this.worldLook);
    this.terrainGroup = g;
  }

  showLineup(list: readonly LineupUnit[]): void {
    if (!this.lineup || this.destroyed || !this.renderer) return;
    const keep = new Set<number>();
    for (const l of list) {
      keep.add(l.key);
      const u = this.units.get(l.key);
      const at = this.spotCell(l.spot);
      if (u && u.def.id === l.def && u.team === l.team) {
        u.fromX = u.toX = at.x;
        u.fromY = u.toY = at.y;
        continue;
      }
      const def = this.opts.ctx.content.db.units[l.def];
      if (!def) continue;
      this.spawnUnit({
        type: 'unitSpawned',
        tick: 0,
        uid: l.key,
        team: l.team,
        def: l.def,
        stars: def.stars,
        cell: at,
        maxHp: 1,
        maxMana: 0,
        mana: 0,
      });
      const s = this.units.get(l.key);
      if (!s) continue;
      // No health or mana bars outside battle.
      s.el.style.display = 'none';
      s.floorMarks = createFloorMarks(def.faction, def.class, s.look.boss, l.god);
      this.fxScene.add(s.floorMarks);
      // The opening lineup drops in staggered; later placements land at once.
      if (this.lineupShown) s.spawnAt = this.fxSec;
    }
    for (const [k, u] of this.units)
      if (!keep.has(k)) {
        this.removeUnit(u);
        this.units.delete(k);
      }
    this.benchSlots?.setTaken(
      benchTaken(
        this.benchSize,
        list.map((l) => l.spot),
      ),
    );
    this.lineupShown = true;
  }

  /**
   * Lineup mode (spec 0057): keep these elements in a row along the board edge that meets the bench
   * at the board's lowest corner on screen, from that corner up, outside the board. Empty stops it.
   */
  setRail(els: readonly HTMLElement[]): void {
    this.rail = els;
  }

  /** Lineup mode: keep `el` over the sell barrel (its hit area and label); null stops it. */
  setBenchEnd(el: HTMLElement | null): void {
    this.benchEnd = el;
  }

  /** Lineup mode: light the sell barrel, 1 while a unit is carried, 2 while it is over the barrel (spec 0094). */
  setBarrelLit(level: 0 | 1 | 2): void {
    this.sellBarrel?.setLit(level);
  }

  /** Lineup mode: a unit dropped in the sell barrel: water thrown up, foam, a ripple and a squash. */
  splashBarrel(): void {
    const b = this.sellBarrel;
    if (!b) return;
    const now = this.fxSec;
    b.splash(now);
    const at = b.mouth.clone();
    at.y += 0.02;
    // Water thrown up and falling back, then white foam over the rim.
    this.fx.particlesAt(at, '#3f8fc0', now, {
      count: 30,
      spread: 0.2,
      speed: 1.1,
      rise: 2.8,
      gravity: 7,
      life: 0.85,
      size: 0.14,
    });
    this.fx.particlesAt(at, '#7cc4e8', now, {
      count: 16,
      spread: 0.15,
      speed: 0.7,
      rise: 2,
      gravity: 6,
      life: 0.7,
      size: 0.11,
    });
    this.fx.particlesAt(at, '#f2fbff', now, {
      count: 10,
      spread: 0.23,
      speed: 0.5,
      rise: 0.8,
      gravity: 2,
      life: 0.5,
      size: 0.1,
    });
  }

  /** Lineup mode: keep `el` positioned over the unit with this key (null stops tracking). */
  setHandle(key: number, el: HTMLElement | null): void {
    if (el) this.handles.set(key, el);
    else this.handles.delete(key);
  }

  /** Lineup mode: ring the selected unit (gold) and the units an item would fuse with (blue). */
  setMarks(selected: number | null, targets: readonly number[]): void {
    this.markSelected = selected;
    this.markTargets = targets;
  }

  /** Lineup mode: light up your units of one evolution line (under a hovered recruit or unit), glowing gold. */
  setLineMarks(keys: readonly number[]): void {
    this.markLine = keys;
  }

  /**
   * Lineup mode: hide the unit carried in a drag (spec 0066), or none. Letting it go replays its drop-in,
   * so it lands with a bounce where it was put (or back home on a cancelled drag).
   */
  setLifted(key: number | null): void {
    if (key === this.liftedKey) return;
    const was = this.liftedKey === null ? undefined : this.units.get(this.liftedKey);
    if (was) {
      was.group.visible = true;
      was.spawnAt = this.fxSec;
    }
    this.liftedKey = key;
    // The whole group, so its team disc and rarity ring leave the spot too.
    const now = key === null ? undefined : this.units.get(key);
    if (now) now.group.visible = false;
  }

  /** Lineup mode: highlight one spot (where a unit or item would land), or none. */
  setHover(spot: LineupSpot | null): void {
    if (!this.hoverTile) {
      const tile = new Mesh(
        new PlaneGeometry(0.94, 0.94),
        new MeshBasicMaterial({
          color: 0xe8b04a,
          transparent: true,
          opacity: 0.32,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      tile.rotation.x = -Math.PI / 2;
      tile.renderOrder = 2;
      this.scene.add(tile);
      this.hoverTile = tile;
    }
    this.hoverTile.visible = spot !== null;
    if (spot) {
      const cell = this.spotCell(spot);
      this.cellToWorld(cell.x, cell.y, this.v);
      this.hoverTile.position.set(this.v.x, this.v.y + 0.02, this.v.z);
    }
  }

  /** Lineup mode: softly light these spots (free bench slots while a unit is dragged), or none. */
  setGlow(spots: readonly LineupSpot[]): void {
    while (this.glowTiles.length < spots.length) {
      const tile = new Mesh(
        new PlaneGeometry(0.86, 0.86),
        new MeshBasicMaterial({
          color: 0x7fd0a0,
          transparent: true,
          opacity: 0.38,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      tile.rotation.x = -Math.PI / 2;
      tile.renderOrder = 2;
      this.scene.add(tile);
      this.glowTiles.push(tile);
    }
    this.glowTiles.forEach((tile, i) => {
      const spot = spots[i];
      tile.visible = spot !== undefined;
      if (!spot) return;
      const cell = this.spotCell(spot);
      this.cellToWorld(cell.x, cell.y, this.v);
      tile.position.set(this.v.x, this.v.y + 0.04, this.v.z);
    });
  }

  /** The board square or bench slot under a screen point (client px), or null. */
  spotAt(clientX: number, clientY: number): LineupSpot | null {
    const el = this.renderer?.domElement;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null;
    const ndc = new Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.cam);
    if (this.benchSize > 0) {
      // The bench is a raised seat: test the ray against its top first.
      const seat = this.raycaster.ray.intersectPlane(
        new Plane(new Vector3(0, 1, 0), -BENCH_LOOK.seat.top),
        this.v,
      );
      if (seat && Math.abs(seat.z - BENCH_Z) <= 0.5) {
        const index = Math.round(seat.x + (this.benchSize - 1) / 2);
        if (index >= 0 && index < this.benchSize) return { kind: 'bench', index };
      }
    }
    // A raised enemy half (spec 0097): its top where the ray meets it there, else the low floor; a ray that
    // meets neither on its own half strikes the wall's face, so it picks the wall walk's front row.
    const high = this.raise > 0 ? this.raycaster.ray.intersectPlane(this.rampart, new Vector3()) : null;
    let hit = high && high.z < 0 ? high : this.raycaster.ray.intersectPlane(this.floor, new Vector3());
    if (!hit) return null;
    if (this.raise > 0 && hit.z < 0 && hit !== high) hit = hit.setZ(WALL_FRONT_Z);
    if (this.benchSize > 0 && Math.abs(hit.z - BENCH_Z) <= 0.5) return null;
    const x = Math.round(hit.x + (BOARD_W - 1) / 2);
    const y = Math.round(hit.z + (BOARD_H - 1) / 2);
    return x >= 0 && x < BOARD_W && y >= 0 && y < BOARD_H ? { kind: 'board', x, y } : null;
  }

  /** A spot as (fractional) board coordinates: bench slots sit on a row past the last rank. */
  private spotCell(spot: LineupSpot): { x: number; y: number } {
    return spot.kind === 'board'
      ? { x: spot.x, y: spot.y }
      : { x: spot.index + (BOARD_W - this.benchSize) / 2, y: BENCH_Z + (BOARD_H - 1) / 2 };
  }

  /** The bench row: a wooden plank bench on legs along the board's edge, one place per slot (design pick D). */
  private buildBench(): void {
    if (this.benchSize <= 0) return;
    const at = Array.from({ length: this.benchSize }, (_, i) => {
      const c = this.spotCell({ kind: 'bench', index: i });
      this.cellToWorld(c.x, c.y, this.v);
      return { x: this.v.x, z: this.v.z };
    });
    this.benchSlots = buildBenchSlots(at, this.worldLook);
    this.scene.add(this.benchSlots.group);
    // Spec 0094: the sell barrel, a slot and a third past the bench's last place.
    const end = this.spotCell({ kind: 'bench', index: this.benchSize + 0.35 });
    this.cellToWorld(end.x, end.y, this.v);
    this.sellBarrel = buildSellBarrel(this.v.x, this.v.z, this.worldLook);
    this.scene.add(this.sellBarrel.group);
  }

  /**
   * Fixed camera for the lineup: the battle's viewing angle, pulled back just far enough that the
   * framed rows (with standing figures) fit the view.
   */
  private fitLineupCamera(): void {
    // Framed in the view's uncovered part (between `insetTop` and `insetBottom`): its shape sets the fit.
    this.camera.aspect = this.opts.width / this.visibleHeight();
    this.camera.updateProjectionMatrix();
    const fx = this.opts.frame?.x ?? 0.97;
    const fy = this.opts.frame?.y ?? 0.95;
    const [r0, r1] = this.opts.focus === 'player' ? [HALF, BOARD_H - 1] : [0, BOARD_H - 1];
    const zNear = this.benchSize > 0 ? BENCH_Z + 0.5 : r1 - (BOARD_H - 1) / 2 + 0.5;
    const zFar = r0 - (BOARD_H - 1) / 2 - 0.5;
    // A siege's raised far rows stand higher (spec 0097).
    const up = this.groundY(zFar + 0.5) - 0.06;
    const halfW = Math.max(BOARD_W, this.benchSize) / 2;
    // The board's corners, plus the head height of a figure on the far row.
    const pts = [
      new Vector3(-halfW, 0, zNear),
      new Vector3(halfW, 0, zNear),
      new Vector3(-halfW, up, zFar),
      new Vector3(halfW, up, zFar),
      new Vector3(-halfW + 0.5, 1.1 + up, zFar + 0.5),
      new Vector3(halfW - 0.5, 1.1 + up, zFar + 0.5),
    ];
    // Spec 0094: the sell barrel by the bench, with room for its label under it.
    if (this.sellBarrel) {
      const at = this.sellBarrel.group.position;
      pts.push(new Vector3(at.x, 0, at.z + 0.6));
    }
    // Seen from the battle camera's default angle, so the board looks the same before and during the fight.
    const orbit = { azimuthDeg: DEFAULT_ORBIT.azimuthDeg, pitchDeg: DEFAULT_ORBIT.pitchDeg, distance: 8 };
    const p = new Vector3();
    const target = new Vector3();
    const fits = (): boolean => {
      this.camera.position.copy(orbitPosition(orbit, target));
      this.camera.lookAt(target);
      this.camera.updateMatrixWorld(true);
      return pts.every((c) => {
        p.copy(c).project(this.camera);
        return Math.abs(p.x) <= fx && Math.abs(p.y) <= fy;
      });
    };
    /** How far off-centre (vertically) the framed points sit at the current camera. */
    const offCentre = (): number => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const c of pts) {
        p.copy(c).project(this.camera);
        lo = Math.min(lo, p.y);
        hi = Math.max(hi, p.y);
      }
      return Math.abs(lo + hi);
    };
    // The closest camera that frames it all; among look points that allow (about) that distance,
    // the one that centres the board.
    const options: { d: number; z: number; off: number }[] = [];
    // A camera further back only frames more, so the closest fitting distance on the 0.1 grid
    // from 6 to 40 is found by halving (9 tries, not up to 340: this ran on every view's open).
    const STEPS = 340;
    const at = (k: number): boolean => {
      orbit.distance = 6 + k * 0.1;
      return fits();
    };
    for (let z = zFar; z <= zNear; z += 0.1) {
      target.set(0, 0, z);
      if (!at(STEPS - 1)) continue;
      let lo = 0;
      let hi = STEPS - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (at(mid)) hi = mid;
        else lo = mid + 1;
      }
      at(lo);
      options.push({ d: orbit.distance, z, off: offCentre() });
    }
    const minD = Math.min(...options.map((o) => o.d));
    const best = options.filter((o) => o.d <= minD + 0.4).sort((a, b) => a.off - b.off)[0];
    orbit.distance = best?.d ?? DEFAULT_ORBIT.distance;
    // Centre the board itself across the screen (2026-12-03): the bench runs diagonally down one side
    // at this angle, and centring the board and bench together pushed the board off to the other side.
    // Slide the look point sideways until the board's middle sits on the screen's middle, then back
    // off only as far as it takes for everything to fit again.
    target.set(0, 0, best?.z ?? 0);
    const mid = new Vector3(0, 0, (r0 + r1) / 2 - (BOARD_H - 1) / 2);
    const right = new Vector3();
    for (let i = 0; i < 24; i++) {
      fits();
      p.copy(mid).project(this.camera);
      if (Math.abs(p.x) < 0.005) break;
      right.setFromMatrixColumn(this.camera.matrixWorld, 0).setY(0).normalize();
      target.addScaledVector(right, p.x * orbit.distance * 0.35);
    }
    // With a margin: the pixel look's whole number zoom may round in a little.
    const margin = (): boolean => {
      if (!fits()) return false;
      return pts.every((c) => {
        p.copy(c).project(this.camera);
        return Math.abs(p.x) <= fx * 0.88 && Math.abs(p.y) <= fy * 0.9;
      });
    };
    for (let extra = 0; extra < 80 && !margin(); extra++) orbit.distance += 0.1;
    this.lookTarget.copy(target);
    Object.assign(this.camOrbit, orbit);
    Object.assign(this.camGoal, orbit);
    this.homeOrbit = { ...orbit };
    this.camBase.copy(orbitPosition(orbit, this.lookTarget));
    if (this.opts.focus !== 'player') {
      lineupHome = { orbit: { ...orbit }, x: this.lookTarget.x, z: this.lookTarget.z };
      lineupLeft = null;
    }
  }

  /** Battle mode: start from the lineup's view, when there was one. */
  private startFromLineup(): void {
    if (this.lineup || !lineupHome) return;
    this.fromLineup = true;
    this.homeOrbit = { ...lineupHome.orbit };
    this.lookTarget.set(lineupHome.x, 0, lineupHome.z);
    // The player's own turn and zoom from the lineup, else its home view.
    const start = lineupLeft?.orbit ?? this.homeOrbit;
    if (lineupLeft) {
      this.pixelK = lineupLeft.k;
      this.pixelRatio = lineupLeft.ratio;
    }
    this.room = lineupLeft?.room ?? 1;
    // The board starts exactly where the lineup showed it (framed between its panels) and eases to the
    // battle's centre once the panels are gone (spec 0070 E).
    this.introInset = lineupLeft?.inset ?? 0;
    Object.assign(this.camOrbit, start);
    Object.assign(this.camGoal, start);
    this.camBase.copy(orbitPosition(start, this.lookTarget));
  }

  /** Lineup mode, per frame: move the DOM handles over their figures, and draw the marks. */
  private layoutLineup(now: number): void {
    const head = new Vector3();
    for (const [key, el] of this.handles) {
      const u = this.units.get(key);
      if (!u) {
        el.style.display = 'none';
        continue;
      }
      const feet = this.project(u.group.position);
      const behind = this.v.z > 1;
      head.set(u.group.position.x, u.group.position.y + this.heightOf(u) + 0.1, u.group.position.z);
      const top = this.project(head);
      const h = Math.max(24, feet.y - top.y);
      // Off the view (rotated or zoomed away): no handle, so nothing outside the board catches the pointer.
      const { width, height } = this.opts;
      if (behind || feet.x < 0 || feet.x > width || top.y > height || feet.y < 0) {
        el.style.display = 'none';
        continue;
      }
      el.style.display = '';
      el.style.left = `${feet.x}px`;
      el.style.top = `${top.y}px`;
      el.style.height = `${h}px`;
      el.style.width = `${Math.max(36, h * 0.62)}px`;
      // Nearer units sit on top, as they do in the scene.
      el.style.zIndex = String(Math.round(feet.y));
    }
    this.marksTurn = floorMarksTurn(this.camOrbit.azimuthDeg, this.marksTurn);
    for (const u of this.units.values()) {
      if (!u.floorMarks) continue;
      u.floorMarks.visible = u.group.visible;
      u.floorMarks.position.copy(u.group.position);
      u.floorMarks.rotation.y = (this.marksTurn * Math.PI) / 2;
      const onBench = Math.abs(u.group.position.z - BENCH_Z) <= 0.5;
      u.floorMarks.scale.setScalar(onBench ? FLOOR_MARKS.benchScale : 1);
    }
    this.layoutRail();
    this.layoutBenchEnd();
    const want = new Map<number, string>();
    for (const k of this.markTargets) want.set(k, '#6fb8ff');
    if (this.markSelected !== null) want.set(this.markSelected, '#f0c45a');
    // A carried unit's rings leave with it (spec 0066).
    if (this.liftedKey !== null) want.delete(this.liftedKey);
    for (const [k, m] of this.marks)
      if (!want.has(k) || !this.units.has(k)) {
        disposeMesh(m);
        this.marks.delete(k);
      }
    for (const [k, color] of want) {
      const u = this.units.get(k);
      if (!u) continue;
      let m = this.marks.get(k);
      const mat = m?.material as MeshBasicMaterial | undefined;
      if (!m || !mat || `#${mat.color.getHexString()}` !== color) {
        if (m) disposeMesh(m);
        m = new Mesh(
          new RingGeometry(0.4, 0.49, 48),
          new MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.9,
            blending: AdditiveBlending,
            depthWrite: false,
          }),
        );
        m.rotation.x = -Math.PI / 2;
        this.scene.add(m);
        this.marks.set(k, m);
      }
      m.position.set(u.group.position.x, this.groundY(u.group.position.z) + 0.025, u.group.position.z);
      const pulse = k === this.markSelected ? 0.9 : 0.55 + 0.35 * Math.sin(now * 0.008);
      (m.material as MeshBasicMaterial).opacity = pulse;
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.lineup && this.opts.focus !== 'player' && this.pixelK > 0)
      lineupLeft = {
        orbit: { ...this.camGoal },
        k: this.pixelK,
        ratio: this.pixelRatio,
        room: this.room,
        inset: this.insetShare(),
      };
    this.onEnd = null;
    this.onBossSkill = null;
    this.onCue = null;
    this.onProgress = null;
    this.onBoss = null;
    cancelAnimationFrame(this.raf);
    if (this.counted) liveViews--;
    this.counted = false;
    this.offGraphics?.();
    this.detachInput?.();
    for (const u of this.units.values()) this.removeUnit(u);
    this.units.clear();
    for (const m of this.marks.values()) disposeMesh(m);
    this.marks.clear();
    this.clearRunes();
    if (this.hoverTile) disposeMesh(this.hoverTile);
    this.benchSlots?.dispose();
    this.sellBarrel?.dispose();
    this.handles.clear();
    this.fx.dispose();
    this.sfx.dispose();
    this.overlay.remove();
    for (const b of this.cine) b.remove();
    this.resizeObs?.disconnect();
    if (this.pixel) {
      this.pixel.composer.dispose();
      this.pixel.sceneTarget.depthTexture?.dispose();
      this.pixel.sceneTarget.dispose();
      this.pixel = null;
    }
    if (this.renderer) {
      this.renderer.domElement.remove();
      if (this.pooled) giveBackRenderer(this.pooled);
      else this.renderer.dispose();
      this.pooled = null;
      this.renderer = null;
    }
  }

  // ----------------------------------------------------------------------------- setup

  private init(parent: HTMLElement, arena: Arena): void {
    const { width, height } = this.opts;
    const pooled = takeRenderer();
    const renderer = pooled.renderer;
    this.counted = !this.opts.warm;
    if (this.counted) liveViews++;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height);
    this.pooled = pooled;
    this.renderer = renderer;

    if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
    parent.appendChild(renderer.domElement);
    this.overlay.className = 'mw3-overlay';
    parent.appendChild(this.overlay);
    if (!this.lineup)
      for (const side of ['top', 'bottom'] as const) {
        // Letterbox bars for the final blow (spec 0070 H), under the battle's HUD.
        const bar = document.createElement('div');
        bar.className = `mw3-cine ${side}`;
        bar.style.height = `${DIRECTOR.bars * 100}%`;
        parent.appendChild(bar);
        this.cine.push(bar);
      }
    if (!document.getElementById(STYLE_ID)) {
      const st = document.createElement('style');
      st.id = STYLE_ID;
      st.textContent = CSS;
      document.head.appendChild(st);
    }

    this.buildScene(arena);
    if (import.meta.env.DEV && !this.lineup) (window as unknown as { __mw3d?: BattleView3D }).__mw3d = this;
    if (this.lineup) {
      this.buildBench();
      this.fitLineupCamera();
    } else this.startFromLineup();
    this.applyLook();
    // Render at the canvas's real on-screen size: the stage scales the UI, and a 3D scene drawn
    // at the design size and stretched up looks soft.
    this.resizeObs = new ResizeObserver(() => this.fitResolution());
    this.resizeObs.observe(renderer.domElement);
    this.fitResolution();
    this.camera.position.copy(this.camBase);
    this.camera.lookAt(this.lookTarget);
    this.dirLookAt.copy(this.lookTarget);
    // Lineup mode too: dragging the board or floor turns the camera, while units are dragged by
    // their DOM handles, which sit outside this element.
    this.attachCameraInput(parent);
    this.offGraphics = onGraphics(this.graphicsChanged);
  }

  /** Starts drawing, once `create` has the shaders ready. */
  private start(): void {
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private buildScene(arena: Arena): void {
    const s = this.scene;
    const th = arenaTheme(this.opts.theme);
    this.background.set(th.background);
    const bg = this.background;
    s.background = bg;
    s.fog = new Fog(bg, th.fog?.[0] ?? 17, th.fog?.[1] ?? 32);

    // Image-based ambient light gives the flat-shaded models soft, believable shading.
    if (this.pooled) {
      s.environment = this.pooled.env;
      s.environmentIntensity = 0.25;
    }
    const hemi = new HemisphereLight(th.sky, th.groundLight, th.light?.hemi ?? 0.9);
    s.add(hemi);
    this.spriteAmbient.copy(hemi.color).multiplyScalar(hemi.intensity);
    const sun = new DirectionalLight(th.sun, th.light?.sun ?? 2.2);
    this.sun = sun;
    sun.position.set(-3.2, 8.5, 5);
    sun.castShadow = true;
    // 2048 from the start (spec 0070 A); the lowest quality drops it to 1024.
    const shadow = this.quality >= 1 ? 2048 : 1024;
    sun.shadow.mapSize.set(shadow, shadow);
    sun.shadow.camera.left = -7;
    sun.shadow.camera.right = 7;
    sun.shadow.camera.top = 7;
    sun.shadow.camera.bottom = -7;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 3;
    s.add(sun);
    const rim = new DirectionalLight(0x9fc2ff, 0.55);
    rim.position.set(2.5, 4, -7);
    s.add(rim);

    s.add(arena.group);
    this.catArm = arena.group.getObjectByName(CATAPULT_ARM) ?? null;
    this.catStone = arena.group.getObjectByName(CATAPULT_STONE) ?? null;
    s.add(arena.life.group);
    this.fxScene.add(arena.life.air);
    this.life = arena.life;
    // The arena is inked too, its hatching fixed in the world (spec 0017).
    inkArena(arena.group, this.worldLook);
    // Its creatures too (spec 0088), but never floor masked: they keep their outlines like figures.
    inkArena(arena.life.group, { hatch: this.worldLook.hatch, floorMask: { value: 0 } });
    // A faint glowing seam between the halves.
    const mid = new Mesh(
      new PlaneGeometry(BOARD_W, 0.04),
      new MeshBasicMaterial({
        color: th.seam,
        transparent: true,
        opacity: 0.45,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    mid.rotation.x = -Math.PI / 2;
    // On a siege it runs along the wall walk's front edge (spec 0097).
    mid.position.set(0, 0.075 + this.raise, this.raise > 0 ? -0.04 : 0);
    s.add(mid);

    for (const f of arena.flames) {
      const light = new PointLight(th.flame, 4.2, 6.5, 1.8);
      light.position.copy(f).add(new Vector3(0, 0.12, 0));
      s.add(light);
      this.torches.push(light);
      this.flames.push(f);
    }
    // Every arena carries the same number of point lights, the spare ones dark: three.js builds
    // its shaders per light count, so one set then serves every arena and none compiles anew.
    for (let i = arena.flames.length; i < ARENA_POINT_LIGHTS; i++) {
      const spare = new PointLight(0x000000, 0, 0.01);
      spare.position.set(0, -50, 0);
      s.add(spare);
    }
    this.fxScene.add(this.fx.group, this.sfx.group);
    this.measureSpriteLight();
    // Spikes are solid, lit and cast shadows: they live in the main scene.
    this.scene.add(this.sfx.solid);
  }

  /** The board's mean sprite light (spec 0026), over the 64 cell centres at the torches' middle flicker. */
  private measureSpriteLight(): void {
    const torches = this.torches.map((t) => ({
      color: t.color,
      intensity: TORCH_BASE,
      distance: t.distance,
      position: t.getWorldPosition(new Vector3()),
    }));
    const sum = new Color(0, 0, 0);
    const p = new Vector3();
    const c = new Color();
    for (let y = 0; y < BOARD_H; y++) {
      for (let x = 0; x < BOARD_W; x++) {
        lightAt(this.cellToWorld(x, y, p), this.spriteAmbient, torches, c);
        sum.add(c);
      }
    }
    this.spriteMean.copy(sum).multiplyScalar(1 / (BOARD_W * BOARD_H));
  }

  /**
   * Per frame, right after the camera snap (spec 0026): each pilot unit's sprite frame from its
   * model's playing clip, its placement on whole scene pixels, its light tint and glows.
   */
  private placeSprites(): void {
    const cam = this.ortho;
    const calm = calmMotion();
    const torches = this.torches.map((t) => ({
      color: t.color,
      intensity: t.intensity,
      distance: t.distance,
      position: t.position,
    }));
    for (const u of this.units.values()) {
      const card = u.sprite;
      if (!card?.mesh.visible) continue;
      u.group.updateMatrixWorld(true);
      // The model root's offset from the group, translation only: lunges, knockback, hops, the
      // caster's rise and the spawn drop carry over; squash, lean and turns never stretch the card.
      const anchor = this.spriteAnchor.copy(u.group.position).add(u.model.root.position);
      card.place(
        card.pickFrame(
          u.model.mixer,
          u.look.clips,
          u.alive && this.cursor < u.moveEnd && u.moveEnd - u.moveStart > 3,
          this.fxSec,
          u.alive && u.statuses.has('stun'),
          u.drive ? { action: u.drive.action, phase: this.swingOf(u.drive) } : null,
        ),
        anchor,
        u.group.position,
        u.yaw,
        cam,
        this.camRight,
        this.camUp,
        {
          // Moved on whole screen pixels, so a walk glides between sprite pixels (spec 0070 B).
          snap: PIXEL.worldPerPixel / this.screenK(),
          // Leaning into a walk and a small hop per cell (spec 0070 C).
          lean: u.alive ? u.runLean * 0.45 : 0,
          bob: calm || !u.alive ? 0 : stepBob(u.stepM) * 1.2,
        },
      );
      const sh = u.model.shading;
      const out = this.spriteShade;
      tintFrom(lightAt(anchor, this.spriteAmbient, torches, this.spriteLight), this.spriteMean, out.tint);
      out.add.copy(sh.hitColor.value).multiplyScalar(sh.hitAmt.value);
      const mat = u.model.materials[0];
      if (mat) out.add.add(this.spriteGlow.copy(mat.emissive).multiplyScalar(mat.emissiveIntensity));
      if (this.isLit(u))
        out.rim.copy(this.rimGold).multiplyScalar(calmMotion() ? 1 : 0.8 + 0.2 * Math.sin(this.fxSec * 5));
      else out.rim.setRGB(0, 0, 0);
      out.dissolve = sh.dissolve.value;
      out.stealth = u.ghosted;
      card.shade(out);
    }
  }

  /**
   * Automatic quality (spec 0070 A): measured over 3 second windows once loading settles; steps down
   * when frames stay slow and back up when they stay fast. A fixed quality from the menu never moves.
   */
  private adaptQuality(now: number, dtMs: number): void {
    const p = this.perf;
    if (GRAPHICS.quality !== 'auto') return;
    if (p.since === 0) p.since = now + 2000; // let loading and shader compiles settle first
    // A hidden tab (or a hitch long enough to hit the cap) says nothing about rendering speed:
    // the browser throttles hidden tabs. Start the measurement over.
    if (document.hidden || dtMs >= 99) {
      p.frames = 0;
      p.ms = 0;
      p.since = Math.max(p.since, now + 500);
      return;
    }
    if (now < p.since) return;
    p.frames++;
    p.ms += dtMs;
    if (now - p.since < 3000) return;
    const avg = p.ms / p.frames;
    p.frames = 0;
    p.ms = 0;
    p.since = now;
    // A frame cap makes every frame look slow-ish: judge against the cap's own pace.
    const capMs = GRAPHICS.frameCap ? 1000 / GRAPHICS.frameCap : 0;
    const level = nextLevel(this.quality, Math.max(0, avg - Math.max(0, capMs - 16.7)), now - this.droppedAt);
    if (level === this.quality) return;
    if (level < this.quality) this.droppedAt = now;
    this.applyQuality(level);
    if (import.meta.env.DEV) console.info(`[battle] ${avg.toFixed(1)} ms a frame: quality ${level}`);
  }

  /**
   * Quality level: 2 = full; 1 = no bloom and at most 1.5x resolution; 0 = also a 1024 shadow map and
   * at most 1x resolution.
   */
  private applyQuality(level: number): void {
    this.quality = level;
    if (this.pixel) {
      this.pixel.bloom.enabled = level >= 2;
      this.pixel.ao.enabled = level >= 1;
    }
    const size = level >= 1 ? 2048 : 1024;
    if (this.sun && this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.lastPr = 0;
    this.fitResolution();
  }

  /** The menu's graphics settings changed: a fixed quality applies at once, auto starts measuring again. */
  private readonly graphicsChanged = (): void => {
    if (this.destroyed) return;
    this.perf = { frames: 0, ms: 0, since: 0 };
    this.applyQuality(GRAPHICS.quality === 'auto' ? this.quality : startLevel(GRAPHICS.quality));
  };

  private fitResolution(): void {
    const r = this.renderer;
    if (!r) return;
    const rect = r.domElement.getBoundingClientRect();
    const onScreen = rect.width > 0 ? rect.width / this.opts.width : 1;
    // Quantise so sub-pixel layout jitter never triggers a resize loop. The scene draws at a low
    // resolution, so the quality steps leave the canvas alone.
    // The quality level caps it (2, 1.5, 1), and the menu's resolution scale shrinks it.
    const cap = this.quality >= 2 ? 2 : this.quality === 1 ? 1.5 : 1;
    const native = Math.min(cap, Math.max(1, (window.devicePixelRatio || 1) * Math.max(onScreen, 0.75)));
    // A chosen resolution (spec 0081) sets the pixels outright, within twice the quality cap.
    const size = resolutionSize(GRAPHICS.resolution);
    const frameH = frameIn(window.innerWidth, window.innerHeight, GRAPHICS.resolution).h;
    const full = size ? Math.min(cap * 2, resolutionRatio(size.h, frameH, onScreen, native)) : native;
    const pr = Math.round(Math.max(0.5, full * GRAPHICS.resolutionScale) * 4) / 4;
    if (pr === this.lastPr) return;
    this.lastPr = pr;
    r.setPixelRatio(pr);
    r.setSize(this.opts.width, this.opts.height, false);
    r.domElement.style.width = `${this.opts.width}px`;
    r.domElement.style.height = `${this.opts.height}px`;
    this.fitPixel();
  }

  /** Build the pixel pipeline (spec 0025), once. */
  private ensurePixel(): void {
    const r = this.renderer;
    if (!r || this.pixel) return;
    const sceneTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    sceneTarget.depthTexture = new DepthTexture(1, 1);
    const composer = new EffectComposer(r, new WebGLRenderTarget(1, 1, { type: HalfFloatType }));
    composer.setPixelRatio(1);
    // The scene image is drawn by hand (see renderPixel); the composer starts from a copy of it, so
    // the passes below never touch the figure mask or the depth.
    const copy = new ShaderPass(PixelCopyShader);
    (copy.uniforms as { tSrc: { value: unknown } }).tSrc.value = sceneTarget.texture;
    composer.addPass(copy);
    // Contact shadows from the depth (spec 0070 J), at medium quality and up.
    const ao = new ShaderPass(PixelAoShader);
    const au = ao.uniforms as { tDepth: { value: unknown }; tMask: { value: unknown } };
    au.tDepth.value = sceneTarget.depthTexture;
    au.tMask.value = sceneTarget.texture;
    ao.enabled = this.quality >= 1;
    composer.addPass(ao);
    const bloom = new UnrealBloomPass(
      new Vector2(1, 1),
      PIXEL.bloomStrength,
      PIXEL.bloomRadius,
      PIXEL.bloomThreshold,
    );
    bloom.enabled = this.quality >= 2;
    composer.addPass(bloom);
    // Tone mapping that leaves sprite pixels as drawn (spec 0026); it reads them before bloom.
    const tone = new ShaderPass(PixelToneShader);
    const tu = tone.uniforms as { tScene: { value: unknown }; toneMappingExposure: { value: number } };
    tu.tScene.value = sceneTarget.texture;
    tu.toneMappingExposure.value = r.toneMappingExposure;
    composer.addPass(tone);
    const grade = new ShaderPass(PixelGradeShader);
    const gu = grade.uniforms as {
      uGrain: { value: number };
      uVignette: { value: number };
      tMask: { value: unknown };
    };
    gu.uGrain.value = 0;
    gu.uVignette.value = PIXEL.vignette;
    gu.tMask.value = sceneTarget.texture;
    // The arena's colour grade (spec 0070 J).
    const air = ATMOSPHERE[arenaTheme(this.opts.theme).id];
    const gg = grade.uniforms as {
      uLift: { value: Vector3 };
      uGain: { value: Vector3 };
      uSat: { value: number };
    };
    gg.uLift.value.set(...air.grade.lift);
    gg.uGain.value.set(...air.grade.gain);
    gg.uSat.value = air.grade.sat;
    composer.addPass(grade);
    const outline = new ShaderPass(PixelOutlineShader);
    const ou = outline.uniforms as { tMask: { value: unknown }; tDepth: { value: unknown } };
    ou.tMask.value = sceneTarget.texture;
    ou.tDepth.value = sceneTarget.depthTexture;
    composer.addPass(outline);
    // No palette snap or dither: only the characters are pixel art (their sprites are drawn as
    // exact k by k blocks); the board and scenery render smooth at the screen's resolution.
    const upscale = new ShaderPass(PixelUpscaleShader);
    composer.addPass(upscale);
    this.pixel = { composer, sceneTarget, ao, bloom, grade, outline, upscale, k: 0, w: 0, h: 0 };
    // Sky pixels clear to alpha 0: not a figure.
    r.setClearColor(this.background, 0);
    this.fitPixel();
  }

  /**
   * Size the pixel pipeline to the drawing buffer at the current zoom (spec 0026): a whole number
   * scale k from the zoom levels; the default is the scale whose view best matches the perspective camera's
   * framing at the home orbit. A resize picks the default again and clamps the current level.
   */
  private fitPixel(): void {
    const r = this.renderer;
    const px = this.pixel;
    if (!r || !px) return;
    const bw = r.domElement.width;
    const bh = r.domElement.height;
    const sameAsLineup = this.lineup || this.fromLineup;
    const home = sameAsLineup ? this.homeOrbit.distance : DEFAULT_ORBIT.distance;
    const framing = sameAsLineup ? 1 : BATTLE_FRAMING;
    // The lineup fit is for the uncovered part of the view: its buffer height picks the scale.
    const fitH = Math.round((bh * this.visibleHeight()) / this.opts.height);
    this.pixelDefaultK = defaultPixelScale(fitH, 2 * framing * orthoHalfHeight(home, this.camera.fov));
    // The automatic quality changes how fine the canvas is drawn: the same level would then be another size.
    const ratio = r.getPixelRatio();
    if (this.pixelK > 0 && ratio !== this.pixelRatio)
      this.pixelK = this.atOpeningZoom ? 0 : Math.max(1, Math.round((this.pixelK * ratio) / this.pixelRatio));
    this.pixelRatio = ratio;
    if (this.pixelK > 0) this.pixelK = clampLevel(this.pixelLevels(), this.pixelK);
    else {
      this.pixelK = this.startK();
      this.atOpeningZoom = true;
      if (this.lineup) this.makeRoom(this.pixelK, bh);
    }
    const k = this.pixelK;
    // The scene renders at the full buffer size; k only sets how many screen pixels one sprite pixel
    // covers (the view box below), so characters are k by k blocks over a smooth board.
    const { w, h } = lowResSize(bw, bh, 1);
    (px.grade.uniforms as { uRes: { value: Vector2 } }).uRes.value.set(w, h);
    (px.ao.uniforms as { uRadius: { value: number } }).uRadius.value = Math.max(
      3,
      Math.round(4 * r.getPixelRatio()),
    );
    const up = px.upscale.uniforms as { uK: { value: number }; uBufferHeight: { value: number } };
    up.uK.value = 1;
    up.uBufferHeight.value = bh;
    if (k === px.k && w === px.w && h === px.h) return;
    px.k = k;
    px.w = w;
    px.h = h;
    px.sceneTarget.setSize(w, h);
    px.composer.setSize(w, h);
  }

  /** One frame of the pixel look: the scene and effects into the low resolution image, then the passes. */
  private renderPixel(): void {
    const r = this.renderer;
    const px = this.pixel;
    if (!r || !px) return;
    const cam = this.ortho;
    const ou = px.outline.uniforms as { uCrease: { value: number } };
    ou.uCrease.value = (PIXEL.creaseDepth * PIXEL.worldPerPixel) / this.screenK();
    r.setRenderTarget(px.sceneTarget);
    r.clear();
    r.render(this.scene, cam);
    // Effects draw over the scene but never into the figure mask (alpha), so they get no outline.
    const gl = r.getContext();
    const color = r.state.buffers.color;
    const autoClear = r.autoClear;
    r.autoClear = false;
    gl.colorMask(true, true, true, false);
    color.setLocked(true);
    r.render(this.fxScene, cam);
    color.setLocked(false);
    gl.colorMask(true, true, true, true);
    r.autoClear = autoClear;
    r.setRenderTarget(null);
    px.composer.render();
  }

  /**
   * The orthographic camera for this frame: the orbit's position (no idle drift), aimed at the look
   * target, its view box exactly the low resolution image times `worldPerPixel` (square scene
   * pixels, spec 0026), then the shake, then snapped so the world lands on whole scene pixels.
   */
  private placeOrtho(shake: Vector3): void {
    const o = this.ortho;
    // One screen pixel in world units: a sprite pixel (worldPerPixel) spans k of them.
    const px = PIXEL.worldPerPixel / this.screenK();
    const lowW = this.pixel?.w ?? 1;
    const lowH = this.pixel?.h ?? 1;
    // Panels over the top and bottom: the view box slides by half the difference of the covered
    // heights (whole pixels), so the look target sits in the middle of the uncovered part.
    const share = this.lineup ? this.insetShare() : this.introInset;
    const shift = Math.round((share * lowH) / 2) * px;
    o.top = (lowH * px) / 2 + shift;
    o.bottom = -(lowH * px) / 2 + shift;
    o.right = (lowW * px) / 2;
    o.left = -o.right;
    o.updateProjectionMatrix();
    o.position.copy(this.camBase);
    o.lookAt(this.dirLookAt);
    if (this.scene.fog instanceof Fog) {
      const d = this.camBase.distanceTo(this.dirLookAt);
      this.scene.fog.near = d + FOG_CLEAR;
      this.scene.fog.far = d + FOG_CLEAR + FOG_SPAN;
    }
    o.position.add(shake);
    o.updateMatrixWorld(true);
    this.camRight.setFromMatrixColumn(o.matrixWorld, 0).normalize();
    this.camUp.setFromMatrixColumn(o.matrixWorld, 1).normalize();
    snapToPixels(o.position, this.camRight, this.camUp, px, (lowW % 2) / 2, (lowH % 2) / 2);
    o.updateMatrixWorld(true);
    this.placeSprites();
  }

  // ----------------------------------------------------------------------------- loop

  private readonly frame = (now: number): void => {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.frame);
    // The menu's frame cap (spec 0070 N): skip display frames until the cap's interval has passed.
    if (!capAllows(now, this.drawnAt, GRAPHICS.frameCap)) return;
    this.drawnAt = now;
    const dtMs = Math.min(100, now - this.lastTime);
    this.lastTime = now;
    this.adaptQuality(now, dtMs);
    const r = this.result;
    let dtBattle = this.paused || !r ? 0 : (dtMs / 1000) * this.speed * PLAYBACK_PACE;
    // Pre-fight pause: the lineups stand ready for a few seconds with a countdown.
    if (r && !this.ended && this.prep > 0) {
      if (!this.paused) this.prep = Math.max(0, this.prep - dtMs / 1000);
      dtBattle = 0;
      this.showCountdown();
    }
    if (this.hitstop > 0) {
      this.hitstop -= dtMs / 1000;
      dtBattle *= 0.12;
    }
    if (!this.lineup) dtBattle *= this.direct(dtMs);
    if (!this.lineup && this.room < 1) {
      this.room = 1 - (1 - this.room) * Math.exp(-(dtMs / 1000) * 3.2);
      if (this.room > 0.998) this.room = 1;
    }
    if (this.introInset !== 0) {
      this.introInset *= Math.exp(-(dtMs / 1000) * 3.2);
      if (Math.abs(this.introInset) < 0.002) this.introInset = 0;
    }
    // A fight looks at the board's middle: from where the lineup framed it (with the bench, under its
    // panels), the look point eases there with the panels' inset, so the board sits mid screen.
    if (!this.lineup && (this.lookTarget.x !== 0 || this.lookTarget.z !== 0)) {
      const k = Math.exp(-(dtMs / 1000) * 3.2);
      this.lookTarget.x *= k;
      this.lookTarget.z *= k;
      if (Math.hypot(this.lookTarget.x, this.lookTarget.z) < 0.002) this.lookTarget.set(0, 0, 0);
    }
    this.fxDt = this.paused ? 0 : (dtMs / 1000) * Math.sqrt(this.speed) * PLAYBACK_PACE;
    this.fx.particleScale = calmMotion() ? 0.5 : 1;
    this.fxSec += this.fxDt;
    this.swingCatapult();
    // Take the bone layer off before events start or stop clips: the mixer remembers a bone's
    // pose when a clip first binds it, and that must be the clip pose, not the layered one.
    for (const u of this.units.values()) {
      u.rig?.restore();
      u.model.unpose();
    }
    if (r && !this.ended) {
      this.cursor = Math.min(r.ticks + TAIL_SEC * this.tps, this.cursor + dtBattle * this.tps);
      if (this.prep > 0) this.applyUpTo(this.cursor, true, true);
      else {
        this.fireCues(this.cursor);
        this.applyUpTo(this.cursor, true);
      }
    }
    if (this.selectRing?.parent) {
      const m = this.selectRing.material as MeshBasicMaterial;
      m.opacity = 0.65 + 0.3 * Math.sin(this.fxSec * 5);
    }
    // Units idle in real time while battle time is held: the countdown, and the lineup board.
    const holding = this.prep > 0 || this.lineup;
    this.stepDt = this.paused ? 0 : holding ? dtMs / 1000 : dtBattle;
    for (const u of this.units.values()) {
      // Idle keeps breathing during the pre-fight countdown, when battle time is held.
      if (u.drive) this.applyDrive(u, u.drive);
      const hold = this.fxSec < u.impactUntil ? 0.1 : 1;
      u.rig?.restore();
      u.model.unpose();
      u.model.mixer.update(this.paused ? 0 : holding ? dtMs / 1000 : dtBattle * hold);
      u.model.pose();
      u.model.mount?.update();
      this.settleOneShot(u);
      this.placeUnit(u);
      if (u.weapon && u.alive && this.fxSec >= u.trailFrom && this.fxSec < u.trailUntil) {
        u.group.updateMatrixWorld(true);
        const tip = u.weapon.obj.localToWorld(this.trailTip.copy(u.weapon.tip));
        const base = u.weapon.obj.localToWorld(this.trailBase.copy(u.weapon.base));
        // Only the outer half of the blade leaves a streak.
        base.lerp(tip, 0.5);
        this.fx.trailPoint(u.uid, tip, base, u.look.stars >= 3 ? u.look.color : '#fff2d8', this.fxSec);
      }
    }
    this.fx.update(this.fxSec, this.cursor, this.camera);
    this.sfx.update(this.fxSec);
    if (this.fxSec - this.dustAt > 0.12) {
      // Dust motes drifting through the torchlight.
      this.dustAt = this.fxSec;
      this.v.set((Math.random() - 0.5) * 9, 0.2 + Math.random() * 1.6, (Math.random() - 0.5) * 8 - 0.5);
      this.fx.particlesAt(this.v, '#ffcf8a', this.fxSec, {
        count: 1,
        spread: 0,
        speed: 0.06,
        rise: 0.04,
        life: 4,
        size: 0.035,
      });
    }
    if (this.fxSec - this.sparkleAt > 0.22) {
      // 3 and 4 star units (and bosses) shimmer in the stars' gold.
      this.sparkleAt = this.fxSec;
      for (const u of this.units.values()) {
        if (!u.alive || !u.group.visible || (u.look.stars < 3 && !u.look.boss)) continue;
        const color = u.look.boss || u.look.stars >= 4 ? '#ffd36a' : '#f3e2a6';
        this.v.set(
          u.group.position.x,
          u.group.position.y + Math.random() * this.heightOf(u),
          u.group.position.z,
        );
        this.fx.particlesAt(this.v, color, this.fxSec, {
          count: u.look.stars >= 4 || u.look.boss ? 2 : 1,
          spread: 0.3,
          speed: 0.05,
          rise: 0.35,
          life: 0.9,
          size: 0.07,
          star: true,
        });
      }
    }
    if (this.fxSec - this.flameAt > 0.05) {
      this.flameAt = this.fxSec;
      for (const f of this.flames)
        this.fx.particlesAt(f, Math.random() < 0.5 ? this.sparks[0] : this.sparks[1], this.fxSec, {
          count: 1,
          spread: 0.08,
          speed: 0.05,
          rise: 0.7,
          life: 0.55,
          size: 0.2,
        });
    }
    this.life?.update(this.fxSec);
    for (let i = 0; i < this.torches.length; i++) {
      const t = this.torches[i];
      if (t)
        t.intensity = TORCH_BASE + Math.sin(now * 0.011 + i * 1.7) * 0.35 + Math.sin(now * 0.027 + i) * 0.2;
    }
    // Ease the camera toward the player's chosen orbit.
    const ease = 1 - Math.exp(-(dtMs / 1000) * 12);
    let dAz = this.camGoal.azimuthDeg - this.camOrbit.azimuthDeg;
    dAz = ((dAz + 540) % 360) - 180;
    this.camOrbit.azimuthDeg += dAz * ease;
    this.camOrbit.pitchDeg += (this.camGoal.pitchDeg - this.camOrbit.pitchDeg) * ease;
    this.camOrbit.distance += (this.camGoal.distance - this.camOrbit.distance) * ease;
    // The director's layer (spec 0070 H): the sweep turns the orbit, the nudge slides the look point.
    const look = this.dirLookAt.copy(this.lookTarget).add(this.dirLook);
    const orbit =
      this.dirAz !== 0
        ? { ...this.camOrbit, azimuthDeg: this.camOrbit.azimuthDeg + this.dirAz }
        : this.camOrbit;
    this.camBase.copy(orbitPosition(orbit, look));
    // A small shake on heavy blows (the orthographic camera snaps it to whole scene pixels).
    this.camera.position.copy(this.camBase);
    this.camera.lookAt(look);
    const shake = this.shakeOff.set(0, 0, 0);
    // Directional shake (spec 0070 G): a jolt along the blow that rings down, a little wobble across it.
    const st = this.fxSec - this.shakeAt;
    if (this.shakeAmp > 0 && st < 0.7) {
      const env = this.shakeAmp * Math.exp(-st * 9) * this.shakeScale;
      const along = Math.cos(st * 44) * env;
      const across = Math.sin(st * 61 + 1.3) * 0.25 * env;
      shake
        .copy(this.camRight)
        .multiplyScalar(this.shakeDx * along - this.shakeDy * across)
        .addScaledVector(this.camUp, this.shakeDy * along + this.shakeDx * across);
    }
    if (this.pixel) {
      this.placeOrtho(shake);
      this.renderPixel();
    }
    this.layoutOverlay();
    if (this.lineup) this.layoutLineup(now);
    else if (now - this.bossAt > 120 && this.onBoss) {
      this.bossAt = now;
      const boss = [...this.units.values()].find((u) => u.team === 'enemy' && u.def.bossSkills);
      if (boss) this.onBoss(boss.alive ? boss.hp : 0, boss.maxHp, boss.alive ? boss.shield : 0);
    }

    if (r && !this.ended) {
      const tick = Math.min(Math.floor(this.cursor), r.ticks);
      if (tick !== this.lastProgress) {
        this.lastProgress = tick;
        this.onProgress?.(tick, r.ticks);
      }
      if (this.next >= r.events.length && this.cursor >= r.ticks + TAIL_SEC * this.tps) this.finish(r);
    }
  };

  /** The director is on: the setting, not reduced motion, not handed back, a battle (not the lineup). */
  private directing(): boolean {
    return GRAPHICS.director && !this.directorOff && !this.lineup && !calmMotion();
  }

  /** A drag or wheel takes the camera back from the director for the rest of this fight. */
  private takeCamera(): void {
    this.directorOff = true;
  }

  /**
   * The director's moves this frame (spec 0070 H): the opening sweep and the cast nudge ease out, the
   * final blow's push-in and letterbox follow its window. Returns the battle time factor (slow motion).
   */
  private direct(dtMs: number): number {
    const dt = dtMs / 1000;
    const on = this.directing();
    // The opening sweep: a swing out and back over the countdown, so it starts and ends on the view the
    // board was placed in (spec 0070 E); a hand-back lets it settle at once.
    if (on && this.prep > 0 && !this.ended) this.dirAz = sweepAt(1 - this.prep / PREP_SEC);
    else this.dirAz *= Math.exp(-(on ? DIRECTOR.sweepRate : 8) * dt);
    if (!on || this.fxSec > this.dirLookUntil) this.dirLookGoal.set(0, 0, 0);
    this.dirLook.lerp(this.dirLookGoal, 1 - Math.exp(-DIRECTOR.nudgeRate * dt));
    let w = 0;
    if (on && this.final && !this.ended && this.prep <= 0)
      w = finalWeight(this.cursor / this.tps, this.final.tick / this.tps);
    // The push-in grows with the slow motion and lets go gently once the blow has passed.
    const pushGoal = 1 + (DIRECTOR.push - 1) * w;
    this.push += (pushGoal - this.push) * (1 - Math.exp(-(pushGoal > this.push ? 6 : 2.5) * dt));
    const bars = on && this.final && (w > 0 || (this.cursor >= this.final.tick && !this.ended));
    for (const b of this.cine) b.style.transform = `scaleY(${bars ? 1 : 0})`;
    this.applyPush();
    return slowFactor(w);
  }

  /** Scale the canvas and its overlay about the falling unit (CSS, so the pixel grid is untouched). */
  private applyPush(): void {
    const canvas = this.renderer?.domElement;
    if (!canvas) return;
    if (Math.abs(this.push - 1) < 0.001) {
      if (canvas.style.transform) {
        canvas.style.transform = '';
        this.overlay.style.transform = '';
      }
      return;
    }
    const u = this.final ? this.units.get(this.final.uid) : undefined;
    const o = u
      ? this.project(this.chest(u, this.headAt))
      : { x: this.opts.width / 2, y: this.opts.height / 2 };
    const origin = `${Math.round(o.x)}px ${Math.round(o.y)}px`;
    const t = `scale(${this.push.toFixed(4)})`;
    canvas.style.transformOrigin = origin;
    canvas.style.transform = t;
    this.overlay.style.transformOrigin = origin;
    this.overlay.style.transform = t;
  }

  /** Lean the camera a little toward a caster (spec 0070 H), at most every few seconds. */
  private nudgeToward(u: Unit): void {
    if (!this.directing() || this.prep > 0 || this.fxSec - this.dirNudgeAt < DIRECTOR.nudgeGap) return;
    this.dirNudgeAt = this.fxSec;
    this.dirLookUntil = this.fxSec + DIRECTOR.nudgeHold;
    this.dirLookGoal
      .set(u.group.position.x - this.lookTarget.x, 0, u.group.position.z - this.lookTarget.z)
      .multiplyScalar(DIRECTOR.nudge);
  }

  /** Jolt the camera by `k` along `dir` (world, the way the blow travels), unless a bigger jolt is still ringing. */
  private kick(k: number, dir?: Vector3): void {
    const amp = k * 0.16 * (calmMotion() ? 0.3 : 1);
    const left = this.shakeAmp * Math.exp(-(this.fxSec - this.shakeAt) * 9);
    if (amp < left) return;
    this.shakeAmp = amp;
    this.shakeAt = this.fxSec;
    let dx = dir ? dir.dot(this.camRight) : Math.random() - 0.5;
    let dy = dir ? dir.dot(this.camUp) : Math.random() - 0.5;
    const len = Math.hypot(dx, dy);
    if (len < 1e-4) {
      dx = 1;
      dy = 0;
    } else {
      dx /= len;
      dy /= len;
    }
    // The camera moves against the blow, so the picture jolts with it.
    this.shakeDx = -dx;
    this.shakeDy = -dy;
  }

  /** Hold the fight a beat on a heavy blow (hitstop); none under reduced motion. */
  private stall(sec: number): void {
    if (calmMotion()) return;
    this.hitstop = Math.max(this.hitstop, sec);
  }

  private finish(r: BattleResult): void {
    this.ended = true;
    this.onProgress?.(r.ticks, r.ticks);
    this.onEnd?.();
  }

  private applyUpTo(cursor: number, withFx: boolean, spawnsOnly = false): void {
    const events = this.result?.events;
    if (!events) return;
    while (this.next < events.length) {
      const e = events[this.next];
      if (!e || e.tick > cursor || (spawnsOnly && e.type !== 'unitSpawned')) break;
      this.next++;
      this.apply(e, withFx);
    }
    this.landBatteryStones(cursor, withFx);
    for (const w of this.sandWalls.values()) w.look.rise(Math.min(1, (cursor - w.from) / (0.3 * this.tps)));
    for (const c of this.chasms.values()) {
      // It tears open fast and draws shut over its last moments.
      const k = Math.min(1, (cursor - c.from) / (0.25 * this.tps), (c.to - cursor) / (0.2 * this.tps));
      c.look.open(Math.max(0, k));
    }
  }

  /**
   * The catapult's throw (spec 0104): the arm whips forward against the stop, the stone leaves the cup,
   * the arm bounces, rests, then is winched back down with a fresh stone in the cup.
   */
  private swingCatapult(): void {
    const arm = this.catArm;
    if (!arm) return;
    const t = this.fxSec - this.catThrownAt;
    let a = CATAPULT_COCKED;
    if (t >= 0 && t < CAT_WHIP) {
      const k = t / CAT_WHIP;
      a = CATAPULT_COCKED + (CATAPULT_THROWN - CATAPULT_COCKED) * k * k;
    } else if (t >= CAT_WHIP && t < CAT_WHIP + 0.24) {
      a = CATAPULT_THROWN + 0.09 * Math.sin((Math.PI * (t - CAT_WHIP)) / 0.24);
    } else if (t >= CAT_WHIP + 0.24 && t < CAT_REST) {
      a = CATAPULT_THROWN;
    } else if (t >= CAT_REST && t < CAT_REST + CAT_WINCH) {
      const k = (t - CAT_REST) / CAT_WINCH;
      a = CATAPULT_THROWN + (CATAPULT_COCKED - CATAPULT_THROWN) * (k * k * (3 - 2 * k));
    }
    arm.rotation.x = a;
    if (this.catStone) this.catStone.visible = !(t >= CAT_WHIP * 0.8 && t < CAT_REST + CAT_WINCH);
  }

  /** Earth thrown up along a chasm (spec 0112). */
  private chasmDust(cells: readonly { x: number; y: number }[], count: number, rise: number): void {
    for (const c of cells)
      this.fx.particlesAt(
        this.atGround(this.cellToWorld(c.x, c.y, new Vector3()), 0.08),
        '#7a5f42',
        this.fxSec,
        { count, spread: 0.4, speed: 0.5, rise, gravity: 3, life: 0.7, size: 0.15 },
      );
  }

  /** A powder blast over a cell (spec 0112): fire, smoke and a ring as wide as it reaches. */
  private explode(cell: { x: number; y: number }, radius: number): void {
    const now = this.fxSec;
    const at = this.atGround(this.cellToWorld(cell.x, cell.y, new Vector3()), 0.25);
    for (const [color, count, speed, size] of [
      ['#ffd08a', 14, 1.5, 0.16],
      ['#ff5a1a', 16, 1.1, 0.2],
      ['#5a5048', 12, 0.6, 0.26],
    ] as const)
      this.fx.particlesAt(at, color, now, {
        count: Math.round(count * Math.max(1, radius)),
        spread: 0.3 * Math.max(1, radius),
        speed,
        rise: 0.9,
        gravity: 1.2,
        life: 0.7,
        size,
      });
    this.fx.ring(this.atGround(at.clone(), 0.04), 0.3, radius + 0.6, '#ff8a3a', now, 0.45);
    this.kick(0.35);
  }

  private dropMark(g: Group): void {
    for (const o of g.children) disposeMesh(o as Mesh);
    this.scene.remove(g);
  }

  /** Clear the catapult's marks whose stone has landed by `tick`, with a puff of dust (spec 0104). */
  private landBatteryStones(tick: number, withFx: boolean): void {
    if (this.batteryMarks.length === 0) return;
    const now = this.fxSec;
    this.batteryMarks = this.batteryMarks.filter((mark) => {
      if (mark.to > tick) return true;
      this.dropMark(mark.group);
      const mid = mark.cells[Math.floor(mark.cells.length / 2)];
      if (withFx && mid) {
        const at = this.cellToWorld(mid.x, mid.y, new Vector3());
        this.fx.ring(at, 0.2, 2.2, '#c8a878', now, 0.5, 0.7);
        this.fx.particlesAt(this.atGround(at, 0.15), '#b49a78', now, {
          count: 12,
          spread: 1.6,
          speed: 0.8,
          rise: 0.5,
          life: 0.6,
          size: 0.14,
        });
      }
      return false;
    });
  }

  /** The cells a shot will fall on, red on the ground until it lands (specs 0045 and 0104). */
  private markCells(cells: readonly { x: number; y: number }[]): Group {
    const g = new Group();
    for (const c of cells) {
      const m = new Mesh(
        new PlaneGeometry(0.92, 0.92),
        new MeshBasicMaterial({
          color: STRIKE_COLOR,
          transparent: true,
          opacity: 0.32,
          // Normal blending: added light would turn white on the pale ground where marks overlap.
          depthWrite: false,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 2;
      const at = this.cellToWorld(c.x, c.y, new Vector3());
      m.position.set(at.x, this.groundY(at.z) + 0.025, at.z);
      g.add(m);
    }
    this.scene.add(g);
    return g;
  }

  // ----------------------------------------------------------------------------- geometry

  private clearRunes(): void {
    for (const m of this.runeMarks.values()) disposeMesh(m);
    this.runeMarks.clear();
    for (const mark of this.strikeMarks.values()) {
      for (const o of mark.group.children) disposeMesh(o as Mesh);
      this.scene.remove(mark.group);
    }
    this.strikeMarks.clear();
    for (const c of this.chasms.values()) c.look.dispose();
    this.chasms.clear();
    for (const w of this.sandWalls.values()) w.look.dispose();
    this.sandWalls.clear();
    this.quakeTick = -1;
    this.catThrownAt = -Infinity;
    for (const mark of this.batteryMarks) this.dropMark(mark.group);
    this.batteryMarks = [];
    this.lastShotTick.clear();
  }

  private cellToWorld(x: number, y: number, out: Vector3): Vector3 {
    const z = y - (BOARD_H - 1) / 2;
    // Lineup units on the bench stand on its wooden seat (design pick D).
    const onBench = this.benchSize > 0 && Math.abs(z - BENCH_Z) <= 0.5;
    return out.set(x - (BOARD_W - 1) / 2, onBench ? BENCH_LOOK.seat.top : this.groundY(z), z);
  }

  /** `v` at height `y` over the ground under it (`y` as on the flat floor, whose top is 0.06). */
  private atGround(v: Vector3, y: number): Vector3 {
    return v.setY(this.groundY(v.z) + y - 0.06);
  }

  /** The ground's top at world depth `z`: on a siege the enemy half (z < 0) stands raised (spec 0097). */
  private groundY(z: number): number {
    return groundTop(this.opts.theme, z);
  }

  /** How tall the unit stands as shown: its sprite in the pixel look when it has one, else its model. */
  private heightOf(u: Unit): number {
    return u.sprite ? u.sprite.height : u.model.height;
  }

  private chest(u: Unit, out = new Vector3()): Vector3 {
    return out.set(u.group.position.x, u.group.position.y + this.heightOf(u) * 0.55, u.group.position.z);
  }

  /** Where a unit's shots leave it: its sprite's bow, staff tip or hand, wherever it stands and faces. */
  private muzzle(u: Unit): Vector3 {
    const at = u.sprite?.def.anims.attack.muzzle;
    if (!u.sprite || !at) return this.chest(u);
    const px = PIXEL.worldPerSpritePixel;
    return u.group.position
      .clone()
      .addScaledVector(this.camRight, at[0] * px * u.sprite.facing)
      .addScaledVector(this.camUp, at[1] * px);
  }

  /** A unit as it stands now, for the inspector (null if there is no such unit). */
  inspect(uid: number): UnitInspect | null {
    const u = this.units.get(uid);
    if (!u) return null;
    return {
      uid,
      def: u.def.id,
      team: u.team,
      hp: Math.max(0, u.hp),
      maxHp: u.maxHp,
      shield: u.shield,
      mana: u.mana,
      maxMana: u.maxMana,
      alive: u.alive,
      statuses: [...u.statuses],
      stacks: Object.fromEntries(u.stacks),
      tick: Math.floor(this.cursor),
    };
  }

  /** Mark a unit as picked (a gold ring at its feet), or none. */
  select(uid: number | null): void {
    this.selected = uid;
    this.selectRing?.removeFromParent();
    const u = uid === null ? undefined : this.units.get(uid);
    if (!u) return;
    if (!this.selectRing) {
      this.selectRing = new Mesh(
        new RingGeometry(0.47, 0.54, 56),
        new MeshBasicMaterial({
          color: '#ffd36a',
          transparent: true,
          opacity: 0.9,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      this.selectRing.rotation.x = -Math.PI / 2;
      this.selectRing.position.y = 0.075;
    }
    // Sized to the figure (a rider's horse is longer than a cell).
    this.selectRing.scale.setScalar(Math.min(1.4, u.look.scale) * (u.model.mount ? 1.3 : 1));
    u.group.add(this.selectRing);
  }

  /**
   * The unit under a point on the canvas (client pixels), or null: the standing unit whose body,
   * as seen on screen, is nearest the point and close enough to it.
   */
  private unitAt(clientX: number, clientY: number): number | null {
    const el = this.renderer?.domElement;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const toScreen = (v: Vector3): [number, number] => {
      v.project(this.cam);
      return [rect.left + ((v.x + 1) / 2) * rect.width, rect.top + ((1 - v.y) / 2) * rect.height];
    };
    let best: number | null = null;
    let bestScore = 1;
    const p = new Vector3();
    for (const u of this.units.values()) {
      if (!u.alive || !u.group.visible) continue;
      const [fx, fy] = toScreen(p.copy(u.group.position));
      const [hx, hy] = toScreen(
        p.set(u.group.position.x, u.group.position.y + this.heightOf(u), u.group.position.z),
      );
      // Distance from the segment feet..head, against a reach that follows the figure's size on screen.
      const sx = hx - fx;
      const sy = hy - fy;
      const len2 = Math.max(1, sx * sx + sy * sy);
      const t = Math.max(0, Math.min(1, ((clientX - fx) * sx + (clientY - fy) * sy) / len2));
      const d = Math.hypot(clientX - (fx + sx * t), clientY - (fy + sy * t));
      const reach = Math.max(18, Math.sqrt(len2) * 0.45);
      const score = d / reach;
      if (score < bestScore) {
        bestScore = score;
        best = u.uid;
      }
    }
    return best;
  }

  private placeUnit(u: Unit): void {
    const c = this.cursor;
    const span = u.moveEnd - u.moveStart;
    let m = span > 0 ? Math.min(1, Math.max(0, (c - u.moveStart) / span)) : 1;
    // Dashes and pushes (a few ticks) ease in and out instead of sliding at a constant rate; walks
    // ease in from rest and out to rest, and carry their speed through the cells between (spec 0070 C).
    m = span <= 3 ? weightedStep(m, true, true) : weightedStep(m, u.easeIn, u.easeOut);
    u.stepM = span > 3 && c < u.moveEnd ? m : 0;
    if (u.arrivePuff && c >= u.moveEnd && u.alive) {
      u.arrivePuff = false;
      // Planting both feet at the end of a walk kicks up a little dust.
      const at = this.atGround(this.cellToWorld(u.toX, u.toY, this.v), 0.08);
      this.fx.ring(at.clone(), 0.12, 0.4, '#cbb89a', this.fxSec, 0.35, 0.35);
      this.fx.particlesAt(at, '#bfae92', this.fxSec, {
        count: calmMotion() ? 2 : 5,
        spread: 0.16,
        speed: 0.35,
        rise: 0.12,
        life: 0.45,
        size: 0.1,
      });
    }
    this.cellToWorld(u.fromX + (u.toX - u.fromX) * m, u.fromY + (u.toY - u.fromY) * m, this.v);
    // A move across the castle's edge (spec 0097) hops: up or down from one height to the other on an arc,
    // walks, leaps and knockbacks alike.
    const half = BOARD_H / 2;
    const climb =
      this.raise > 0 &&
      u.fromX === u.toX &&
      u.fromY === half &&
      u.toY === half - 1 &&
      (this.opts.ladders?.includes(u.fromX) ?? false);
    if (climb && m > 0 && m < 1) {
      // Up a siege ladder (spec 0104): to its foot, up the rungs against the face, then over onto the walk.
      const y0 = this.groundY(u.fromY - (BOARD_H - 1) / 2);
      const y1 = this.groundY(u.toY - (BOARD_H - 1) / 2);
      const z0 = u.fromY - (BOARD_H - 1) / 2;
      const z1 = u.toY - (BOARD_H - 1) / 2;
      const foot = 0.34;
      const top = 0.04;
      if (m < 0.12) {
        this.v.z = z0 + (foot - z0) * (m / 0.12);
        this.v.y = y0;
      } else if (m < 0.88) {
        const k = (m - 0.12) / 0.76;
        this.v.z = foot + (top - foot) * k;
        this.v.y = y0 + (y1 - y0) * k;
      } else {
        this.v.z = top + (z1 - top) * ((m - 0.88) / 0.12);
        this.v.y = y1;
      }
    } else if (this.raise > 0 && m > 0 && m < 1 && u.fromY < half !== u.toY < half) {
      const y0 = this.groundY(u.fromY - (BOARD_H - 1) / 2);
      const y1 = this.groundY(u.toY - (BOARD_H - 1) / 2);
      this.v.y = y0 + (y1 - y0) * m + 4 * m * (1 - m) * (this.raise * 0.6 + 0.1);
    }
    u.group.position.set(this.v.x, this.v.y, this.v.z);
    // Run while travelling a normal step; dashes are too quick to animate.
    const moving = c < u.moveEnd && span > 3;
    if (u.alive) this.setBase(u, moving ? u.look.clips.run : u.look.clips.idle);
    // A horse's gait follows the travel speed (slowed by frost and chill, as the cycles are).
    let gaitSpeed = 0;
    if (u.base) {
      // Feet stay planted: the run cycle's stride covers ~1.3 model heights per second at 1x, so
      // its cadence follows the actual travel speed (no ice skating).
      const cells = Math.hypot(u.toX - u.fromX, u.toY - u.fromY);
      const speed = moving ? cells / (span / this.tps) : 0;
      // At rest: the unit's own idle rate, slower with every frost stack (spec 0055).
      const chilled = 1 - 0.09 * Math.min(6, u.stacks.get('frost') ?? 0);
      gaitSpeed = speed * chilled;
      // A rider sits its idle while the horse does the running.
      u.base.timeScale =
        moving && !u.model.mount
          ? Math.min(2.6, Math.max(0.7, speed / (1.3 * u.model.height))) * chilled
          : u.idleRate * chilled;
    }
    const dt = this.stepDt;
    let turn: number;
    if (u.turn) {
      // A turn in place decided by the battle: sweep from where the body was to the new facing over
      // exactly the battle's turn ticks, so a big turn visibly costs time.
      const tr = u.turn;
      const k = Math.min(1, Math.max(0, (c - tr.start) / Math.max(1, tr.end - tr.start)));
      let span = tr.to - tr.from;
      while (span > Math.PI) span -= Math.PI * 2;
      while (span < -Math.PI) span += Math.PI * 2;
      const next = tr.from + span * k;
      turn = next - u.yaw;
      u.yaw = next;
      if (k >= 1) u.turn = null;
    } else {
      // Turn toward the target yaw: eased, frame-rate independent, with a capped turn speed.
      let d = u.targetYaw - u.yaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      const maxTurn = 11 * dt;
      turn = Math.max(-maxTurn, Math.min(maxTurn, d * (1 - Math.exp(-(moving ? 14 : 10) * dt))));
      u.yaw += turn;
    }
    // A machine turns only its top; its base stays where it stood (spec 0047).
    if (u.model.aim) u.model.aim(u.yaw);
    else u.model.root.rotation.y = u.yaw;
    // Bank into turns in proportion to the turn rate.
    const rate = dt > 0 ? turn / dt : 0;
    // A horse steps round when it turns on the spot instead of spinning on planted hooves.
    if (u.alive && u.model.mount && dt > 0)
      u.model.mount.gait(Math.max(gaitSpeed, Math.min(0.4, Math.abs(rate) * 0.25)));
    u.bank += (Math.max(-0.12, Math.min(0.12, -rate * 0.025)) - u.bank) * (1 - Math.exp(-10 * dt));
    this.animateBody(u);
    if (u.aura) {
      u.aura.group.position.copy(u.group.position);
      u.aura.group.visible = u.alive && u.shown && u.group.visible;
      u.aura.update(this.fxSec);
    }
    this.shadeUnit(u);
    this.statusVisuals(u);
  }

  /** Lineup mode: is this unit of the hovered line (and not carried in a drag)? */
  private isLit(u: Unit): boolean {
    return this.markLine.includes(u.uid) && this.liftedKey !== u.uid;
  }

  /** Hit glow, status tints and the fallen body's dissolve, written to the unit's shader inputs. */
  private shadeUnit(u: Unit): void {
    const sh = u.model.shading;
    const age = this.fxSec - u.hitAt;
    if (age >= 0 && age < u.hitSec) {
      // A white pop on the frame of the blow, then the blow's own colour fading out.
      const pop = u.hitPop && age < 0.045;
      const k = 1 - age / u.hitSec;
      sh.hitAmt.value = u.hitPeak * (pop ? 1 : k * k);
      sh.hitColor.value.copy(pop ? this.white : u.hitColor);
      sh.hitDir.value.copy(this.hitDirView.copy(u.hitFrom).transformDirection(this.cam.matrixWorldInverse));
    } else sh.hitAmt.value = 0;
    // Lasting tints: frost chills, a burn flickers, the rarest units carry their own glow.
    const frozen = u.alive && u.statuses.has('frost');
    const burning = u.alive && u.statuses.has('fire');
    const own = u.look.stars >= 4 || u.look.boss;
    // A unit of the hovered line (lineup mode) glows gold itself, breathing unless motion is calm.
    // A pixel sprite wears a gold rim instead (placeSprites): a flat glow would wash its pixels out.
    const lit = !u.sprite && this.isLit(u);
    const tint = lit ? '#ffd36e' : frozen ? '#6fb8ff' : burning ? '#ff6a1f' : own ? u.look.color : null;
    const glow = lit
      ? calmMotion()
        ? 0.42
        : 0.36 + 0.14 * Math.sin(this.fxSec * 5)
      : frozen
        ? 0.22
        : burning
          ? 0.1 + 0.09 * (0.5 + 0.5 * Math.sin(this.fxSec * 17 + u.uid * 1.7))
          : own
            ? 0.08
            : 0;
    for (const mat of u.model.materials) {
      if (tint) mat.emissive.set(tint);
      mat.emissiveIntensity = glow;
    }
    if (u.alive || u.deadAt < 0) return;
    // The fallen fade once the body has landed.
    const k = dissolveProgress(this.fxSec - u.deadAt);
    if (k === null) return;
    if (!u.dissolving) {
      u.dissolving = true;
      u.model.root.traverse((o) => {
        if (o instanceof Mesh) o.castShadow = false;
      });
    }
    sh.dissolve.value = k;
    if (k >= 1) {
      u.group.visible = false;
      return;
    }
  }

  /**
   * Statuses that last show for as long as they last: circling stars while stunned, vines at the
   * feet while rooted, a translucent body while unseen, motes rising from a unit's own buffs.
   */
  private statusVisuals(u: Unit): void {
    const now = this.fxSec;
    // Lifted after a catch (spec 0044) fades like stealth while it is held out of reach.
    // In the Dream (spec 0126), asleep or stepped in, a unit fades like one in forest cover.
    const ghost =
      u.alive &&
      (u.statuses.has('stealth') ||
        u.covered ||
        u.statuses.has('lifted') ||
        u.shade ||
        u.statuses.has('asleep') ||
        u.statuses.has('dream'));
    if (ghost !== u.ghosted) {
      u.ghosted = ghost;
      // Stealth is near invisible; forest cover (spec 0036) a little less so.
      const faded = u.statuses.has('stealth') ? STEALTH_OPACITY : FOREST_OPACITY;
      for (const m of u.model.materials) {
        m.transparent = ghost;
        m.opacity = ghost ? faded : 1;
        m.depthWrite = !ghost;
        m.needsUpdate = true;
      }
      // The ink outline shells fade with the body.
      u.model.root.traverse((o) => {
        if (!(o instanceof Mesh) || !(o.userData as { outline?: boolean }).outline) return;
        const m = o.material as MeshBasicMaterial;
        m.transparent = ghost;
        m.opacity = ghost ? 0.2 : 1;
        m.needsUpdate = true;
      });
    }
    // Stunned: stars circle the head every frame, whatever the body or sprite is playing.
    const stunned = u.alive && u.statuses.has('stun');
    if (stunned && !u.stunStars) {
      u.stunStars = new StunStars();
      // With the other effects: drawn over the battlefield in both looks, never inked or pixelated.
      this.fxScene.add(u.stunStars.group);
    }
    if (u.stunStars) {
      const g = u.group.position;
      const r = u.model.root.position;
      u.stunStars.update(stunned, g.x + r.x, g.y + r.y + this.heightOf(u) + 0.12, g.z + r.z, now);
    }
    if (!u.alive || now - u.statusFxAt < 0.12) return;
    u.statusFxAt = now;
    const p = u.group.position;
    // Underground (spec 0112): earth kicked up over him. A bomb on it: a fizzing fuse overhead.
    if (u.statuses.has('tunnel'))
      this.fx.particlesAt(this.atGround(p.clone(), 0.05), '#7a5a3a', now, {
        count: 7,
        spread: 0.28,
        speed: 0.3,
        rise: 0.7,
        gravity: 2.4,
        life: 0.5,
        size: 0.15,
      });
    if (u.statuses.has('bomb')) {
      this.v.set(p.x, p.y + this.heightOf(u) + 0.1, p.z);
      this.fx.particlesAt(this.v, Math.floor(now * 8) % 2 ? '#ffd08a' : '#ff5a1a', now, {
        count: 2,
        spread: 0.06,
        speed: 0.25,
        rise: 0.5,
        gravity: 0.6,
        life: 0.3,
        size: 0.13,
      });
    }
    if (u.covered && Math.floor(now / 0.5) !== Math.floor((now - 0.12) / 0.5)) {
      // The leaf mark over a unit hidden in forest.
      this.v.set(p.x, p.y + this.heightOf(u) + 0.2, p.z);
      this.fx.particlesAt(this.v, '#6fbf5a', now, {
        count: 1,
        spread: 0.05,
        speed: 0,
        rise: 0.05,
        life: 0.5,
        size: 0.13,
      });
    }
    if (u.statuses.has('root')) {
      this.atGround(this.v.set(p.x, 0, p.z), 0.12);
      this.fx.particlesAt(this.v, '#7fae4a', now, {
        count: 2,
        spread: 0.3,
        speed: 0.05,
        rise: 0.35,
        life: 0.5,
        size: 0.1,
      });
      if (Math.floor(now / 0.6) !== Math.floor((now - 0.12) / 0.6))
        this.fx.ring(p.clone(), 0.42, 0.32, '#7fae4a', now, 0.55, 0.7);
    }
    if (u.buffs.size > 0) {
      this.atGround(this.v.set(p.x, 0, p.z), 0.15);
      this.fx.particlesAt(this.v, u.look.color, now, {
        count: 1,
        spread: 0.3,
        speed: 0.05,
        rise: 0.9,
        life: 0.7,
        size: 0.08,
      });
    }
  }

  /** Link each walking step to the next one of the same unit when they chain without a pause. */
  private buildMoveAhead(result: BattleResult): Map<BattleEvent, { x: number; y: number }> {
    const out = new Map<BattleEvent, { x: number; y: number }>();
    const last = new Map<number, Extract<BattleEvent, { type: 'unitMoved' }>>();
    for (const e of result.events) {
      if (e.type !== 'unitMoved' || e.forced === true) continue;
      const prev = last.get(e.uid);
      if (prev && e.tick <= prev.arriveTick + 1) out.set(prev, e.to);
      last.set(e.uid, e);
    }
    return out;
  }

  /** End a one-shot clip now, blending back to the base loop (used when the unit starts walking). */
  private releaseOneShot(u: Unit, blend: number): void {
    const a = u.oneShot;
    if (!a || u.oneShotHold || !u.alive) return;
    a.fadeOut(blend);
    u.drive = null;
    if (u.base) {
      u.base.enabled = true;
      u.base.play();
      u.base.stopFading().fadeIn(blend);
    }
    u.oneShot = null;
  }

  /** Look ahead over the whole battle and schedule every attack and ability clip. */
  private buildCues(result: BattleResult): Cue[] {
    const tps = this.tps;
    const db = this.opts.ctx.content.db;
    const releaseTicks = Math.max(1, Math.round(this.opts.ctx.config.battle.rangedWindupSec * tps));
    const looks = new Map<number, Look3D>();
    const freeAt = new Map<number, number>();
    const out: Cue[] = [];
    const cellOf = new Map<number, { x: number; y: number }>();
    for (const e of result.events) {
      if (e.type === 'unitSpawned') {
        const def = db.units[e.def];
        if (def) looks.set(e.uid, look3d(def));
        cellOf.set(e.uid, e.cell);
      } else if (e.type === 'unitMoved') {
        cellOf.set(e.uid, e.to);
        // Never start a swing while still running into place.
        freeAt.set(e.uid, Math.max(freeAt.get(e.uid) ?? 0, e.arriveTick));
      } else if (e.type === 'unitTurned') {
        // ...nor while still turning to face the target. A machine winds up while its top turns
        // (spec 0047), so its long swing plays at its own pace and lets go on its release.
        if (!looks.get(e.uid)?.machine) freeAt.set(e.uid, Math.max(freeAt.get(e.uid) ?? 0, e.untilTick));
      } else if (e.type === 'attack' || e.type === 'abilityCast') {
        const look = looks.get(e.uid);
        if (!look) continue;
        // One of the unit's three attacks (seeded by unit and tick); the cue keeps it, so its swing
        // and its contact timing match.
        const clip = e.type === 'attack' ? pickAttack(look.clips, e.uid, e.tick) : look.clips.cast;
        const dur = clipDuration(look.body, clip, look);
        if (!dur) continue;
        // A reach weapon (range 2 with nothing to shoot, the Ashigaru's spear) strikes like melee: a
        // lunge and a driven blow that lands with the damage.
        const melee = e.type === 'attack' && (!e.ranged || !look.projectile);
        const contact = e.type === 'attack' ? (melee ? e.hitTick : e.tick + releaseTicks) : e.tick;
        // Ticks from the clip's first frame to its contact frame at natural speed.
        // Melee clips open with a slow, barely moving approach to the drawn-back pose; skip its
        // first part so the unit idles until the wind-up reads as one.
        const skip = melee ? cockedOf(look, clip) * dur * 0.3 : 0;
        const lead = (contactOf(look, clip) * dur - skip) * tps;
        const earliest = Math.max(0, freeAt.get(e.uid) ?? 0);
        let timeScale = 1;
        let offset = skip;
        let at = contact - lead;
        if (at < earliest) {
          // Not enough room at natural speed: play a little faster, and if that still isn't
          // enough, start part-way into the wind-up (the crossfade hides the skipped frames).
          const room = Math.max(1, contact - earliest);
          timeScale = Math.min(1.6, lead / room);
          const extra = Math.max(0, (lead - room * timeScale) / tps);
          offset = skip + extra;
          at = contact - (lead - extra * tps) / timeScale;
        }
        out.push({
          uid: e.uid,
          target: e.type === 'attack' ? e.target : (e.targets[0] ?? null),
          at,
          contact,
          clip,
          timeScale,
          offset,
          melee,
          cells: cellsBetween(cellOf.get(e.uid), e.type === 'attack' ? cellOf.get(e.target) : undefined),
          attack: e.type === 'attack',
        });
        // The next clip may begin shortly after this one connects; the follow-through is
        // fast-forwarded through the crossfade (see oneShot), so nothing is cut short.
        const follow = ((1 - contactOf(look, clip)) * dur * tps) / timeScale;
        const recover = this.opts.ctx.config.battle.attackRecoverSec * tps;
        freeAt.set(e.uid, contact + Math.min(follow, recover));
      }
    }
    return out.sort((a, b) => a.at - b.at);
  }

  private fireCues(cursor: number): void {
    while (this.cueNext < this.cues.length) {
      const c = this.cues[this.cueNext];
      if (!c || c.at > cursor) break;
      this.cueNext++;
      const u = this.units.get(c.uid);
      if (!u || !u.alive) continue;
      const t = c.target !== null ? this.units.get(c.target) : undefined;
      if (c.attack && t && t !== u) this.face(u, t);
      this.oneShot(u, c.clip, null, false, { timeScale: c.timeScale, offset: c.offset, blend: 0.08 });
      const lead = (c.contact - c.at) / this.tps;
      const action = u.oneShot;
      // A machine's clip plays at its own pace: the cue started it so its release lands on contact
      // (spec 0047). Everyone else's is driven: ready, coil, strike.
      if (action && !u.model.rigid) {
        const dur = action.getClip().duration;
        const contactT = contactOf(u.look, c.clip) * dur;
        const from = Math.min(contactT, c.offset);
        const cockT = Math.max(from, Math.min(contactT, cockedOf(u.look, c.clip) * dur));
        const hold = c.melee ? 0.06 : 0.03;
        // Ready, coil, strike: the ready eases into the drawn-back pose, a short coil holds it, and the
        // strike is one snap, the length of the sprite's smear.
        const windup = lead;
        const strikeSec = Math.min(windup * 0.4, STRIKE_SEC);
        const readySec = (windup - strikeSec) * 0.8;
        const t0 = c.at / this.tps;
        // Recover a little quicker than the clip's own follow-through: snappy, then settle.
        const recover = (dur - contactT) / (1.3 * c.timeScale);
        action.timeScale = 0;
        u.drive = {
          action,
          start: t0,
          cocked: t0 + readySec,
          strike: c.contact / this.tps - strikeSec,
          contact: c.contact / this.tps,
          hold,
          end: c.contact / this.tps + hold + recover,
          from,
          cockT,
          contactT,
          dur,
          melee: c.melee,
          // A spear two cells off steps in most of the gap; one cell off, a hard step into the blow.
          reach: c.melee && t ? 0.2 + 0.33 * Math.max(0, c.cells - 1) : 0,
          puffed: false,
        };
      }
      if (c.attack && t) {
        u.lungeDir
          .set(t.group.position.x - u.group.position.x, 0, t.group.position.z - u.group.position.z)
          .normalize();
      }
      if (c.melee && u.weapon) {
        const k = 1 / Math.sqrt(this.speed);
        u.trailFrom = this.fxSec + Math.max(0, lead - 0.2) * k;
        u.trailUntil = this.fxSec + (lead + 0.14) * k;
      }
    }
  }

  /** Drag to rotate (any button), wheel to zoom, double-click to reset the view. */
  private attachCameraInput(el: HTMLElement): void {
    const g = this.camGoal;
    // The battle remembers its camera between fights; the lineup keeps its own.
    const save = (): void => {
      if (!this.lineup) Object.assign(savedOrbit, g);
    };
    const down = (e: PointerEvent): void => {
      this.drag = { x: e.clientX, y: e.clientY };
      this.press = e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent): void => {
      if (!this.drag) {
        // Over a unit that can be inspected: a hand.
        if (this.onSelect) el.style.cursor = this.unitAt(e.clientX, e.clientY) !== null ? 'pointer' : 'grab';
        return;
      }
      if (Math.abs(e.clientX - this.drag.x) + Math.abs(e.clientY - this.drag.y) > 0) this.takeCamera();
      // The placement board is smaller on screen, so it turns a little slower per pixel.
      g.azimuthDeg -= (e.clientX - this.drag.x) * (this.lineup ? 0.2 : 0.3);
      g.pitchDeg = Math.min(
        ORBIT_LIMITS.pitchMax,
        Math.max(ORBIT_LIMITS.pitchMin, g.pitchDeg + (e.clientY - this.drag.y) * 0.25),
      );
      this.drag = { x: e.clientX, y: e.clientY };
      save();
    };
    const up = (e: PointerEvent): void => {
      this.drag = null;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      el.style.cursor = 'grab';
      // A press that barely moved is a click: pick the unit under it (or none).
      const p = this.press;
      this.press = null;
      if (p && this.onSelect && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) {
        const uid = this.unitAt(e.clientX, e.clientY);
        this.select(uid);
        this.onSelect(uid);
      }
    };
    const wheel = (e: WheelEvent): void => {
      e.preventDefault();
      this.takeCamera();
      // Zoom changes the pixel size (spec 0026): wheel delta adds up, one level per notch.
      const n = this.wheelSteps.add(e.deltaY);
      if (n === 0) return;
      // The first step in from a view that made room is up to its own level.
      const out = this.room < 1 && n < 0 ? n + 1 : n;
      this.room = 1;
      this.pixelK = stepLevel(this.pixelLevels(), this.pixelK || this.pixelDefaultK, out);
      this.atOpeningZoom = false;
      this.fitPixel();
    };
    const reset = (): void => {
      Object.assign(g, this.lineup || this.fromLineup ? this.homeOrbit : DEFAULT_ORBIT);
      this.pixelK = 0;
      this.room = 1;
      this.fitPixel();
      save();
    };
    const menu = (e: Event): void => e.preventDefault();
    el.style.cursor = 'grab';
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('dblclick', reset);
    el.addEventListener('contextmenu', menu);
    this.detachInput = () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('dblclick', reset);
      el.removeEventListener('contextmenu', menu);
    };
  }

  /** 3, 2, 1, then "Fight!" as the pause ends. */
  private showCountdown(): void {
    const n = Math.ceil(this.prep);
    if (n === this.prepShown) return;
    this.prepShown = n;
    this.overlay.querySelectorAll('.mw3-count').forEach((el) => el.remove());
    const el = document.createElement('div');
    el.className = n > 0 ? 'mw3-count' : 'mw3-count go';
    el.textContent = n > 0 ? String(n) : 'Fight!';
    this.overlay.appendChild(el);
    window.setTimeout(() => el.remove(), n > 0 ? 1000 : 1100);
  }

  /** Set a scheduled clip's frame from battle time (see Drive). */
  private applyDrive(u: Unit, d: Drive): void {
    const sec = this.cursor / this.tps;
    const k = (a: number, b: number): number => Math.min(1, Math.max(0, (sec - a) / Math.max(0.001, b - a)));
    let t: number;
    if (sec < d.cocked) t = d.from + (d.cockT - d.from) * easeOut(k(d.start, d.cocked));
    else if (sec < d.strike) t = d.cockT;
    else if (sec < d.contact) t = d.cockT + (d.contactT - d.cockT) * easeIn(k(d.strike, d.contact));
    else if (sec < d.contact + d.hold) t = d.contactT;
    else t = d.contactT + (d.dur - d.contactT) * recoverCurve(k(d.contact + d.hold, d.end));
    d.action.time = Math.min(d.dur - 0.001, t);
  }

  /** How far a swing carries the body towards its target (behind it below 0), in world units. */
  private lungeOf(d: Drive, sec: number): number {
    const k = (a: number, b: number): number => Math.min(1, Math.max(0, (sec - a) / Math.max(0.001, b - a)));
    if (!d.melee) return sec < d.contact ? 0 : -0.07 * (1 - k(d.contact, d.contact + 0.22)) ** 2;
    const back = -0.06;
    if (sec < d.strike) return back * easeOut(k(d.start, d.cocked));
    if (sec < d.contact) return back + (d.reach - back) * easeIn(k(d.strike, d.contact));
    const held = d.contact + 0.1;
    return sec < held ? d.reach : d.reach * (1 - easeOut(k(held, held + 0.24)));
  }

  /** Where a driven swing stands, for the sprite's frame (`swingFrame`). */
  private swingOf(d: Drive): SwingPhase {
    const sec = this.cursor / this.tps;
    if (sec >= d.contact) return { at: 'hit', sec: sec - d.contact };
    if (sec >= d.strike) return { at: 'strike', k: 0 };
    if (sec >= d.cocked) return { at: 'coil', k: 0 };
    return { at: 'ready', k: (sec - d.start) / Math.max(0.001, d.cocked - d.start) };
  }

  /** Lean (forward +) contributed by the current action: wind back, drive through, recover. */
  private actionLean(u: Unit): number {
    const d = u.drive;
    if (!d || !d.melee) return 0;
    const sec = this.cursor / this.tps;
    const k = (a: number, b: number): number => Math.min(1, Math.max(0, (sec - a) / Math.max(0.001, b - a)));
    if (sec < d.strike) return -0.05 * easeOut(k(d.start, d.cocked));
    if (sec < d.contact) return -0.05 + 0.14 * easeIn(k(d.strike, d.contact));
    if (sec < d.contact + d.hold) return 0.09;
    return 0.09 * (1 - recoverCurve(k(d.contact + d.hold, d.end)));
  }

  /** Procedural motion layered over the skeletal clips: intro drop, lunge, knockback, lift, hop. */
  private animateBody(u: Unit): void {
    const off = this.bodyOff.set(0, 0, 0);
    let sx = 1;
    let sy = 1;
    const sec = this.cursor / this.tps;
    // Intro: drop in from above with a little overshoot, staggered per unit.
    const ts = this.fxSec - u.spawnAt;
    // Underground (spec 0112) only the earth he kicks up is seen.
    u.shown = !u.alive || (ts >= 0 && !u.statuses.has('tunnel'));
    const spriteOn = u.sprite !== null;
    u.model.root.visible = u.shown && !spriteOn;
    u.sprite?.setVisible(u.shown && spriteOn);
    if (ts >= 0 && ts < 0.45) {
      const t = ts / 0.45;
      const fall = 1 - t * t;
      off.y += fall * 0.9;
      if (t > 0.6) {
        const k = Math.sin(((t - 0.6) / 0.4) * Math.PI);
        sy -= 0.14 * k;
        sx += 0.08 * k;
      }
      if (u.spawnFx && t > 0.6) {
        u.spawnFx = false;
        this.fx.ring(u.group.position.clone(), 0.15, 0.55, '#d9c3a0', this.fxSec, 0.45, 0.55);
      }
    }
    if (u.model.rigid) {
      // A machine (spec 0047) never lunges, is shoved, rises, hops, leans or squashes: a blow only
      // shudders it (its clip jolts the top).
      if (u.shakeAmt > 0.0005) {
        off.addScaledVector(u.knockDir, Math.sin(this.fxSec * 95) * u.shakeAmt);
        u.shakeAmt *= Math.exp(-this.fxDt * 14);
      } else u.shakeAmt = 0;
      u.model.root.position.copy(off);
      u.model.root.rotation.x = 0;
      u.model.root.rotation.z = 0;
      u.model.root.scale.setScalar(u.baseScale);
      return;
    }
    // Melee: a small step back, a snap into the blow, a beat held there, and an easy step home. A shot kicks
    // its shooter back a little. A swing cut short (a hit) lets the body slide home instead of jumping.
    if (u.drive) u.lunge = this.lungeOf(u.drive, sec);
    else u.lunge *= Math.exp(-this.stepDt * 18);
    if (Math.abs(u.lunge) > 0.002) off.addScaledVector(u.lungeDir, u.lunge);
    // Knockback: a fast shove along the blow that eases back, with a squash. The body shakes
    // along the blow while the impact holds (heavy blows).
    const tk = (this.fxSec - u.knockAt) / u.knockSec;
    let kk = 0;
    if (tk >= 0 && tk < 1) {
      kk = tk < 0.18 ? easeOut(tk / 0.18) : (1 - (tk - 0.18) / 0.82) ** 2;
      off.addScaledVector(u.knockDir, u.knockAmt * kk);
      const sq = Math.min(1.5, u.knockAmt / 0.07);
      sy -= 0.065 * sq * kk;
      sx += 0.04 * sq * kk;
    }
    if (u.shakeAmt > 0.0005) {
      off.addScaledVector(u.knockDir, Math.sin(this.fxSec * 95) * u.shakeAmt);
      u.shakeAmt *= Math.exp(-this.fxDt * 14);
    } else u.shakeAmt = 0;
    // Casters rise slightly while channelling.
    if (sec < u.castUntil) off.y += 0.07 * Math.min(1, (u.castUntil - sec) / 0.15, 1);
    // Winners hop.
    if (u.winAt >= 0) {
      const t = this.fxSec - u.winAt;
      if (t < 2.4) off.y += Math.abs(Math.sin(t * 5.5)) * 0.13 * (1 - t / 2.4);
    }
    // Lean and bank: into runs and turns, into strikes, back from blows, back while casting.
    const moving = this.cursor < u.moveEnd && u.moveEnd - u.moveStart > 3 && u.alive;
    u.runLean += ((moving ? 0.13 : 0) - u.runLean) * (1 - Math.exp(-9 * this.stepDt));
    let lean = u.runLean + this.actionLean(u);
    let roll = u.bank;
    if (kk > 0 && u.alive) {
      // The whole body tips away from the blow, in its own frame: back from the front, sideways
      // from the side.
      const tip = 0.13 * kk * Math.min(1.5, u.knockAmt / 0.07);
      const sin = Math.sin(u.yaw);
      const cos = Math.cos(u.yaw);
      lean += tip * (u.knockDir.x * sin + u.knockDir.z * cos);
      roll -= tip * (u.knockDir.x * cos - u.knockDir.z * sin);
    }
    if (sec < u.castUntil) lean -= 0.06;
    u.model.root.rotation.x = u.alive ? lean : 0;
    u.model.root.rotation.z = u.alive ? roll : 0;
    // A beat of squash as a melee blow lands; a stretch through the strike.
    const d = u.drive;
    if (d?.melee) {
      if (sec >= d.contact && sec < d.contact + d.hold + 0.08) {
        sy -= 0.06;
        sx += 0.04;
        if (!d.puffed) {
          d.puffed = true;
          // The planted foot scuffs the floor as the blow lands.
          this.fx.particlesAt(this.atGround(this.v.copy(u.group.position), 0.1), '#c2ae90', this.fxSec, {
            count: 4,
            spread: 0.12,
            speed: 0.45,
            rise: 0.18,
            life: 0.4,
            size: 0.1,
          });
        }
      } else if (sec >= d.strike && sec < d.contact) sy += 0.04;
    }
    // Breathing at rest: mostly in the chest (rig), a touch in the whole body.
    const resting = !u.oneShot && !moving && u.alive;
    if (resting) sy += 0.005 * Math.sin(this.fxSec * 2.4 + u.breath);
    // Footstep puffs while running.
    if (moving && sec - u.stepAt > 0.26) {
      u.stepAt = sec;
      this.fx.particlesAt(this.atGround(this.v.copy(u.group.position), 0.1), '#b9a78c', this.fxSec, {
        count: 2,
        spread: 0.08,
        speed: 0.25,
        rise: 0.15,
        life: 0.45,
        size: 0.09,
      });
    }
    u.model.root.position.copy(off);
    u.model.root.scale.set(u.baseScale * sx, u.baseScale * sy, u.baseScale * sx);
    if (u.rig) {
      const r = u.rigIn;
      r.time = this.fxSec;
      r.look = u.alive ? (moving ? 0.35 : 1) : 0;
      r.lookYaw = this.lookYaw(u);
      r.coil = u.alive ? this.coil(u) : 0;
      r.daze = u.alive && u.statuses.has('stun') ? 1 : 0;
      r.shiver = !u.alive ? 0 : Math.min(1, (u.stacks.get('frost') ?? 0) / 3);
      r.breath = resting ? 1 : 0;
      const span = u.moveEnd - u.moveStart;
      const pace = moving
        ? Math.hypot(u.toX - u.fromX, u.toY - u.fromY) / Math.max(0.05, span / this.tps)
        : 0;
      r.run = Math.min(1, (pace * this.speed) / 3);
      r.lean = u.model.root.rotation.x;
      r.roll = u.model.root.rotation.z;
      // The flinch waits out the impact freeze, then snaps.
      u.rig.update(this.fxDt * (this.fxSec < u.impactUntil ? 0.12 : 1), r);
    }
  }

  /**
   * Soul Chains (spec 0137): chain links from the unit just chained to each one already on that Lich's
   * chain. They follow both and go when either falls or comes off it. A Bramble Archer's briar (spec 0166)
   * is a rope between those she tied.
   */
  private drawBond(u: Unit, e: Extract<BattleEvent, { type: 'statusApplied' }>, now: number): void {
    const by = e.status === 'tied' ? 'tiedBy' : 'chainedBy';
    const color = e.status === 'tied' ? BRIAR_COLOR : SOUL_CHAIN_COLOR;
    u[by] = e.source;
    const dur = e.untilTick === null ? 5 : (e.untilTick - e.tick) / this.tps;
    const on = (o: Unit): boolean => o.alive && o.statuses.has(e.status) && o[by] === e.source;
    this.fx.ring(u.group.position.clone(), 0.2, 0.7, color, now, 0.5);
    for (const o of this.units.values()) {
      if (o === u || !on(o)) continue;
      const at = (x: Unit) => () => (on(u) && on(o) && x.group.visible ? this.chest(x) : null);
      this.sfx.strand(at(o), at(u), e.status === 'tied' ? 'rope' : 'chain', color, this.fxSec, {
        dur,
        reach: 0.2,
      });
    }
  }

  /**
   * Colour a blow glows in: a shield's blue when the shield took it, the element of a damage tick,
   * the school of the caster's latest spell, else the attacker's faction impact colour.
   */
  private blowColor(cause: DamageCause, src: Unit | undefined, u: Unit, tier: string): string {
    if (tier === 'guard') return GUARD_COLOR;
    if (cause === 'dot') {
      const school = dotSchool(u.statuses);
      return school ? schoolGlow(school) : PLAIN_COLOR;
    }
    if (cause === 'chained') return SOUL_CHAIN_COLOR;
    if (cause === 'ability' && src) {
      const c = this.castSchool.get(src.uid);
      if (c && this.fxSec - c.at < 2) return schoolGlow(c.school);
    }
    return src ? src.look.feel.impact : PLAIN_COLOR;
  }

  /** Bearing of what the unit watches, in its own frame (0 if nothing to watch). */
  private lookYaw(u: Unit): number {
    const f = u.focus !== null ? this.units.get(u.focus) : undefined;
    if (!f || !f.alive || !f.group.visible) return 0;
    const dx = f.group.position.x - u.group.position.x;
    const dz = f.group.position.z - u.group.position.z;
    if (Math.abs(dx) + Math.abs(dz) < 0.01) return 0;
    return bearingOf(dx, dz, u.yaw);
  }

  /** Chest twist through a melee strike: coil away during the wind-up, unwind through the blow. */
  private coil(u: Unit): number {
    const d = u.drive;
    if (!d || !d.melee) return 0;
    const sec = this.cursor / this.tps;
    const k = (a: number, b: number): number => Math.min(1, Math.max(0, (sec - a) / Math.max(0.001, b - a)));
    const w = 0.2 * Math.min(1.3, u.look.feel.weight);
    if (sec < d.strike) return -w * easeOut(k(d.start, d.cocked));
    if (sec < d.contact) return -w + 1.6 * w * easeIn(k(d.strike, d.contact));
    if (sec < d.contact + d.hold) return 0.6 * w;
    return 0.6 * w * (1 - recoverCurve(k(d.contact + d.hold, d.end)));
  }

  private face(u: Unit, target: Unit | Vector3): void {
    const p = target instanceof Vector3 ? target : target.group.position;
    const dx = p.x - u.group.position.x;
    const dz = p.z - u.group.position.z;
    if (Math.abs(dx) + Math.abs(dz) > 0.001) u.targetYaw = Math.atan2(dx, dz);
  }

  // ----------------------------------------------------------------------------- animation

  /**
   * The looping base clip (idle or run). While a one-shot is playing the new base starts at
   * zero weight and is blended in when the one-shot hands back, so a move never cuts a swing.
   */
  private setBase(u: Unit, name: string): void {
    if (u.baseName === name) return;
    const clip = u.model.clips.get(name) ?? u.model.clips.get('Idle');
    if (!clip) return;
    u.rig?.restore();
    u.model.unpose();
    const next = u.model.mixer.clipAction(clip);
    // Note: an action's weight stays 1; fades scale it, and a finished fade-out disables it.
    next.setLoop(LoopRepeat, Infinity);
    next.stopFading().setEffectiveWeight(1).play();
    if (u.oneShot) {
      // Parked until the one-shot hands back (settleOneShot fades it in).
      next.enabled = false;
      if (u.base && u.base !== next) u.base.enabled = false;
    } else if (!u.base) {
      // First pose (spawn): on at full weight, never blended up from the rest pose.
      next.enabled = true;
    } else {
      next.enabled = true;
      // Into a run quickly (feet must catch up with the body), back to idle a touch softer.
      const blend = name === u.look.clips.run ? 0.06 : 0.16;
      next.fadeIn(blend);
      if (u.base !== next) u.base.fadeOut(blend);
    }
    u.base = next;
    u.baseName = name;
  }

  /**
   * Play a clip once, lasting `dur` battle seconds (or its natural length). It plays to the end:
   * the hand-back to the base loop is a crossfade timed to finish exactly as the clip does, so
   * no pose ever snaps.
   */
  private oneShot(
    u: Unit,
    name: string,
    dur: number | null,
    hold = false,
    opts: { timeScale?: number; snap?: boolean; offset?: number; blend?: number } = {},
  ): void {
    const base = u.model.clips.get(name);
    if (!base) return;
    u.rig?.restore();
    u.model.unpose();
    u.drive = null;
    let clip = base;
    // The same action can't fade into itself (a fade-in restarts from zero weight), so a clip
    // that is still visible plays from its twin copy instead.
    const visible = (x: AnimationAction): boolean => x.enabled && x.getEffectiveWeight() > 0.001;
    if (visible(u.model.mixer.clipAction(base))) {
      let alt = u.altClips.get(name);
      if (!alt) {
        alt = base.clone();
        u.altClips.set(name, alt);
      }
      clip = alt;
    }
    const a = u.model.mixer.clipAction(clip);
    const timeScale = opts.timeScale ?? (dur ? Math.min(2.2, Math.max(0.7, clip.duration / dur)) : 1);
    // A snap (hit reaction) starts just in; a scheduled clip may skip part of its wind-up.
    const startAt = opts.snap ? clip.duration * 0.04 : Math.min(clip.duration * 0.9, opts.offset ?? 0);
    const length = (clip.duration - startAt) / timeScale;
    // Interrupting a clip that is still playing (an ability right after a swing lands) blends
    // through its follow-through instead of cutting it.
    const prev = u.oneShot;
    const prevLeft =
      prev && prev.enabled ? (prev.getClip().duration - prev.time) / Math.max(0.01, prev.timeScale) : 0;
    // A snap (hit reaction) shows the flinch at once: a very short blend, starting just in.
    const blendIn = opts.snap
      ? 0.04
      : opts.blend !== undefined
        ? opts.blend
        : Math.min(length * 0.4, Math.max(Math.min(0.1, length * 0.2), Math.min(0.25, prevLeft)));
    a.reset();
    a.time = startAt;
    a.setLoop(LoopOnce, 1);
    a.clampWhenFinished = true;
    a.timeScale = timeScale;
    // Crossfade from whatever is on screen; if nothing is (rare), start at full weight rather
    // than blending up from the rest pose.
    const covered =
      (u.base !== null && visible(u.base)) || (u.oneShot !== null && u.oneShot !== a && visible(u.oneShot));
    a.stopFading().setEffectiveWeight(1).play();
    a.enabled = true;
    if (covered) a.fadeIn(blendIn);
    if (u.oneShot && u.oneShot !== a) {
      // Fast-forward the interrupted clip so it still reaches its final pose as it fades out.
      const p = u.oneShot;
      const leftClip = p.getClip().duration - p.time;
      if (leftClip > 0) p.timeScale = Math.max(p.timeScale, leftClip / Math.max(0.05, blendIn));
      p.fadeOut(blendIn);
    }
    if (u.base) u.base.fadeOut(blendIn);
    u.oneShot = a;
    u.oneShotHold = hold;
    u.oneShotBlend = Math.min(0.18, length * 0.3);
    u.oneShotReturnAt = u.model.mixer.time + length - u.oneShotBlend;
  }

  /** Hand a finishing one-shot back to the base loop with a crossfade that ends with the clip. */
  private settleOneShot(u: Unit): void {
    const a = u.oneShot;
    if (!a || u.oneShotHold || !u.alive) return;
    if (u.drive) {
      if (this.cursor / this.tps < u.drive.end - u.oneShotBlend) return;
      u.drive = null;
    } else if (u.model.mixer.time < u.oneShotReturnAt) return;
    a.fadeOut(u.oneShotBlend);
    if (u.base) {
      u.base.enabled = true;
      u.base.play();
      u.base.stopFading().fadeIn(u.oneShotBlend);
    }
    u.oneShot = null;
  }

  // ----------------------------------------------------------------------------- overlay

  private spawnUnit(e: Extract<BattleEvent, { type: 'unitSpawned' }>): void {
    const def = this.opts.ctx.content.db.units[e.def];
    if (!def) return;
    const prev = this.units.get(e.uid);
    if (prev) this.removeUnit(prev);
    const look = look3d(def);
    const model = createUnitModel(look);
    // Yaw first, then lean and bank in the unit's own frame.
    model.root.rotation.order = 'YXZ';
    const group = new Group();
    group.add(model.root);
    // Pilot units also carry their pixel sprite (spec 0026); the look decides which one shows.
    const spriteDef = SPRITE_PILOT.has(def.id) ? SPRITE_DEFS[def.id] : undefined;
    const sprite = spriteDef ? new SpriteCard(spriteDef, e.team) : null;
    if (sprite) group.add(sprite.mesh, sprite.shadow);

    // Team base disc and rarity ring under the feet; a traveler (spec 0095) stands on amber, whoever he fights for.
    const disc = new Mesh(
      new CircleGeometry(0.32 * Math.min(1.4, look.scale), 32),
      new MeshBasicMaterial({
        color: e.traveler ? TRAVELER_COLOR : TEAM_COLOR[e.team],
        transparent: true,
        opacity: e.traveler ? 0.34 : 0.16,
        depthWrite: false,
      }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.065;
    group.add(disc);
    // The ring shows rarity (rare and up) in its colour; stars show in the aura, sparkles and bar.
    if (def.rarity >= 2 || look.boss || e.traveler) {
      const rc = e.traveler
        ? TRAVELER_COLOR
        : look.boss
          ? '#e3a33b'
          : (rarityColors[def.rarity - 1] ?? '#ffffff');
      const ring = new Mesh(
        new RingGeometry(0.38 * Math.min(1.4, look.scale), 0.44 * Math.min(1.4, look.scale), 40),
        new MeshBasicMaterial({
          color: rc,
          transparent: true,
          opacity: 0.85,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.07;
      group.add(ring);
    }
    // The castle's lord (spec 0104) wears a gold crown over his head.
    if (e.lord) {
      const fit = sprite ? PIXEL.worldPerSpritePixel / PIXEL.worldPerPixel : 1;
      group.add(lordCrown(model.height * Math.min(1.4, look.scale) * fit));
    }
    this.scene.add(group);
    const aura = createAura(look, model.height);
    if (aura) this.fxScene.add(aura.group);

    const el = document.createElement('div');
    el.className = 'mw3-bar';
    const frame = document.createElement('div');
    frame.className = 'frame';
    const hpEl = document.createElement('div');
    hpEl.className = 'hp';
    hpEl.style.background = e.traveler ? TRAVELER_COLOR : e.team === 'player' ? palette.heal : palette.life;
    if (e.traveler) el.classList.add('traveler');
    const shEl = document.createElement('div');
    shEl.className = 'sh';
    // The ghost chunk (spec 0070 G): the health just lost, held a moment, then drained.
    const ghEl = document.createElement('div');
    ghEl.className = 'gh';
    frame.append(ghEl, hpEl, shEl);
    const mn = document.createElement('div');
    mn.className = 'mn';
    const mnEl = document.createElement('i');
    mn.appendChild(mnEl);
    const stEl = document.createElement('div');
    stEl.className = 'st';
    el.append(frame, mn, stEl);
    if (look.stars >= 2) {
      // Stars over the health bar: one per star.
      const pips = document.createElement('div');
      pips.className = 'pips';
      pips.style.color = '#ffd36a';
      pips.textContent = '★'.repeat(look.stars);
      el.appendChild(pips);
    }
    this.overlay.appendChild(el);

    const u: Unit = {
      uid: e.uid,
      team: e.team,
      def,
      look,
      shot: shotOfUnit(e.def, look.projectile),
      shade: e.shade === true,
      model,
      group,
      base: null,
      baseName: '',
      oneShot: null,
      oneShotReturnAt: 0,
      oneShotBlend: 0.2,
      oneShotHold: false,
      impactUntil: -1,
      drive: null,
      runLean: 0,
      bank: 0,
      stepAt: 0,
      breath: Math.random() * Math.PI * 2,
      buffs: new Set(),
      statusFxAt: 0,
      ghosted: false,
      covered: false,
      stunStars: null,
      altClips: new Map(),
      yaw: e.team === 'player' ? Math.PI : 0,
      targetYaw: e.team === 'player' ? Math.PI : 0,
      turn: null,
      easeIn: true,
      easeOut: true,
      arrivePuff: false,
      stepM: 0,
      fromX: e.cell.x,
      fromY: e.cell.y,
      toX: e.cell.x,
      toY: e.cell.y,
      moveStart: 0,
      moveEnd: 0,
      hp: e.hp ?? e.maxHp,
      maxHp: e.maxHp,
      shield: 0,
      mana: e.mana,
      maxMana: e.maxMana,
      alive: true,
      deadAt: -1,
      statuses: new Set(),
      chainedBy: null,
      tiedBy: null,
      stacks: new Map(),
      rig: BodyRig.create(model.root, vary(e.uid, 1) * Math.PI * 2),
      rigIn: restDrive(),
      focus: null,
      hexRing: null,
      wallRing: null,
      rageRing: null,
      idleRate: 0.94 + vary(e.uid, 2) * 0.12,
      hitAt: -10,
      hitSec: 0.2,
      hitPeak: 0,
      hitPop: true,
      hitColor: new Color('#ffffff'),
      hitFrom: new Vector3(0, 0, 1),
      shakeAmt: 0,
      dissolving: false,
      stealthed: false,
      // A sprite draws its own smears (spec 0167): the hidden model's weapon would streak beside them.
      weapon: look.projectile || spriteDef ? null : findWeapon(model.root),
      aura,
      trailUntil: -1,
      trailFrom: -1,
      baseScale: model.root.scale.x,
      // Pre-battle units drop in staggered, unless they already stood on the lineup board (Fight keeps
      // the view: they are simply there); mid-battle summons appear at once.
      spawnAt:
        e.tick > 0 ? this.fxSec : this.fromLineup ? this.fxSec - 1 : this.fxSec + this.units.size * 0.07,
      lunge: 0,
      lungeDir: new Vector3(),
      knockAt: -10,
      knockSec: 0.22,
      knockAmt: 0,
      knockDir: new Vector3(),
      castUntil: -10,
      winAt: -1,
      spawnFx: true,
      sprite,
      shown: false,
      el,
      hpEl,
      ghEl,
      ghostF: 1,
      shEl,
      mnEl,
      stEl,
    };
    // Desync idle loops so a crowd never breathes in step: each unit starts at its own phase and
    // runs its idle a few percent faster or slower (seeded by its id, so replays match).
    this.setBase(u, look.clips.idle);
    if (u.base) u.base.time = vary(e.uid, 3) * u.base.getClip().duration;
    u.model.mount?.reseed(e.uid);
    this.units.set(e.uid, u);
    this.applyLookToUnit(u);
    this.updateBars(u);
    // A unit called in mid-battle (a summoned construct) lands in a column of light.
    if (e.tick > 0 && !this.lineup) {
      const at = this.cellToWorld(e.cell.x, e.cell.y, new Vector3());
      this.sfx.pillar(at, look.color, this.fxSec, { radius: 0.35, height: 4, dur: 0.6 });
      this.fx.ring(at, 0.2, 0.8, look.color, this.fxSec, 0.45);
    }
  }

  private removeUnit(u: Unit): void {
    // The pick ring is shared: keep it out of the unit's disposal.
    if (this.selectRing?.parent === u.group) this.selectRing.removeFromParent();
    u.model.mixer.stopAllAction();
    u.aura?.dispose();
    u.stunStars?.dispose();
    if (u.floorMarks) disposeFloorMarks(u.floorMarks);
    this.scene.remove(u.group);
    u.group.traverse((o) => {
      if (o instanceof Mesh && o.parent === u.group) {
        (o.geometry as BufferGeometry).dispose();
        (o.material as MeshBasicMaterial).dispose();
      }
    });
    for (const m of u.model.materials) m.dispose();
    u.el.remove();
  }

  /**
   * A Moonbound turns (spec 0120): its pixel sprite becomes its wolf, with a pale flash and a ring of
   * moonlight at its feet. Units without a drawn wolf keep their sprite.
   */
  private turnWolf(u: Unit, now: number, fx: boolean): void {
    const wolf = WOLF_FORMS[u.def.id];
    if (wolf) this.setSprite(u, wolf);
    if (!fx) return;
    const at = this.atGround(u.group.position.clone(), 0.06);
    this.fx.ring(at, 0.15, 0.9, MOON_COLOR, now, 0.5, 0.9);
  }

  /** Swap a sprite unit's card for `def`'s, in its own team colours (a wolf, a mimic's borrowed look). */
  private setSprite(u: Unit, def: SpriteDef): void {
    if (!u.sprite || u.sprite.def === def) return;
    const old = u.sprite;
    u.group.remove(old.mesh, old.shadow);
    old.dispose();
    const card = new SpriteCard(def, u.team);
    u.group.add(card.mesh, card.shadow);
    u.sprite = card;
  }

  /** Its own look again after a mimic (spec 0123): its wolf if it turned, else its sprite. */
  private ownSprite(u: Unit): void {
    const def = (u.statuses.has('wolf') ? WOLF_FORMS[u.def.id] : undefined) ?? SPRITE_DEFS[u.def.id];
    if (def) this.setSprite(u, def);
  }

  private updateBars(u: Unit): void {
    u.hexRing?.set(u.alive ? (u.stacks.get('hex') ?? 0) : 0);
    u.wallRing?.set(u.alive ? (u.stacks.get('wall') ?? 0) : 0);
    u.rageRing?.set(u.alive ? (u.stacks.get('bloodlust') ?? 0) : 0);
    const total = Math.max(u.maxHp, u.hp + u.shield, 1);
    const hp = Math.max(0, u.hp) / total;
    u.hpEl.style.transform = `scaleX(${hp})`;
    u.shEl.style.transform = `translateX(${hp * 100}%) scaleX(${Math.max(0, u.shield) / total})`;
    u.mnEl.style.transform = `scaleX(${u.maxMana > 0 ? Math.min(u.mana, u.maxMana) / u.maxMana : 0})`;
    // Lost health stays as a pale chunk that drains after a beat; healing pulls it up at once.
    if (hp !== u.ghostF) {
      u.ghEl.style.transition = hp > u.ghostF ? 'none' : '';
      u.ghEl.style.transform = `scaleX(${hp})`;
      u.ghostF = hp;
    }
    u.el.style.display = u.alive ? '' : 'none';
    this.applyStealth(u);
    u.stEl.replaceChildren(
      ...[...u.statuses]
        .filter((s) => STATUS_COLOR[s])
        .map((s) => {
          const b = document.createElement('b');
          b.style.background = STATUS_COLOR[s] ?? '#fff';
          const n = u.stacks.get(s) ?? 0;
          b.title = n > 1 ? `${s} ×${n}` : s;
          if (n > 1) b.textContent = String(n);
          return b;
        }),
    );
  }

  /** Stealthed units turn see-through; restored when the status ends, on death or revive. */
  private applyStealth(u: Unit): void {
    const on = u.alive && u.statuses.has('stealth');
    if (on === u.stealthed) return;
    u.stealthed = on;
    u.model.root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        const mat = m as Material;
        mat.transparent = on;
        mat.opacity = on ? STEALTH_OPACITY : 1;
        mat.depthWrite = !on;
        mat.needsUpdate = true;
      }
    });
  }

  /** Where an event happens across the screen, -1 (left edge) to 1 (right edge), for sound panning. */
  private panOf(e: BattleEvent): number {
    const uid =
      e.type === 'damage' || e.type === 'heal' || e.type === 'shield' ? e.target : 'uid' in e ? e.uid : null;
    const u = uid === null ? undefined : this.units.get(uid);
    if (!u || this.opts.width <= 0) return 0;
    return Math.max(-1, Math.min(1, (this.project(u.group.position).x / this.opts.width) * 2 - 1));
  }

  /**
   * Lineup mode: the rail (spec 0057), mirroring the bench. The edge is the board side whose near
   * corner (on the player's rank) is lowest on screen; the row starts by that corner and climbs the
   * edge in steps of fixed screen length, so it reads the same at any zoom.
   */
  private layoutRail(): void {
    if (this.rail.length === 0) return;
    const w = BOARD_W / 2;
    const h = BOARD_H / 2;
    const a = this.project(new Vector3(w, 0, h));
    const b = this.project(new Vector3(-w, 0, h));
    const sign = a.y >= b.y ? 1 : -1;
    const p0 = sign === 1 ? a : b;
    const p1 = this.project(new Vector3(sign * w, 0, -h));
    const mid = this.project(new Vector3(sign * w, 0, 0));
    const out = this.project(new Vector3(sign * (w + 1), 0, 0));
    const len = Math.max(1, Math.hypot(p1.x - p0.x, p1.y - p0.y));
    const dx = (p1.x - p0.x) / len;
    const dy = (p1.y - p0.y) / len;
    const ol = Math.max(1, Math.hypot(out.x - mid.x, out.y - mid.y));
    const ox = (out.x - mid.x) / ol;
    const oy = (out.y - mid.y) / ol;
    const { gap, out: off, start } = RAIL;
    this.rail.forEach((el, k) => {
      const along = start + k * gap;
      const x = p0.x + ox * off + dx * along;
      const y = p0.y + oy * off + dy * along;
      el.style.left = `${Math.round(x)}px`;
      el.style.top = `${Math.round(y)}px`;
      el.style.zIndex = String(Math.round(y));
    });
  }

  /** Lineup mode: the bench-end element over the sell barrel, as tall as the barrel on screen. */
  private layoutBenchEnd(): void {
    const b = this.sellBarrel;
    b?.update(this.fxSec);
    const el = this.benchEnd;
    if (!el || !b) return;
    const pos = b.group.position;
    const foot = this.project(this.benchEndAt.set(pos.x, 0, pos.z));
    const top = this.project(this.benchEndAt.set(pos.x, BARREL_LOOK.height * BARREL_LOOK.scale, pos.z));
    const h = Math.max(56, foot.y - top.y) * 1.4;
    el.style.left = `${Math.round(foot.x)}px`;
    el.style.top = `${Math.round(foot.y)}px`;
    el.style.height = `${Math.round(h)}px`;
    el.style.width = `${Math.round(h * 1.15)}px`;
    el.style.zIndex = String(Math.round(foot.y));
  }

  private project(p: Vector3): { x: number; y: number } {
    this.v.copy(p).project(this.cam);
    return { x: ((this.v.x + 1) / 2) * this.opts.width, y: ((1 - this.v.y) / 2) * this.opts.height };
  }

  private layoutOverlay(): void {
    const head = this.headAt;
    for (const u of this.units.values()) {
      if (!u.alive || !u.group.visible) continue;
      head.set(u.group.position.x, u.group.position.y + this.heightOf(u) + 0.3, u.group.position.z);
      const s = this.project(head);
      if (u.sprite) {
        // A sprite faces the camera, so a tall one reaches higher on screen than its height above the ground
        // does: keep the bar over its top (the Iron Shogun's horns, spec 0142).
        const top = head.copy(u.group.position).addScaledVector(this.camUp, u.sprite.height + 0.04);
        s.y = Math.min(s.y, this.project(top).y);
      }
      // Moved with a transform (no layout), on whole pixels so the bar's edges stay crisp.
      u.el.style.transform = `translate3d(${Math.round(s.x)}px,${Math.round(s.y)}px,0) translate(-50%,-100%)`;
    }
    this.layoutNumbers();
  }

  /** Sparks of a blow, in the attacker's faction style. */
  private debris(feel: Feel, at: Vector3, now: number): void {
    const n = Math.round(5 * feel.weight);
    this.fx.particlesAt(at, '#fff4dc', now, {
      count: 2,
      spread: 0.02,
      speed: 1.6,
      rise: 0.2,
      life: 0.2,
      size: 0.09,
    });
    switch (feel.debris) {
      case 'holy':
      case 'arcane':
        this.fx.particlesAt(at, feel.impact, now, {
          count: n,
          spread: 0.06,
          speed: 1,
          rise: 0.5,
          life: 0.5,
          size: 0.09,
          star: true,
        });
        break;
      case 'shadow':
        this.fx.particlesAt(at, '#6a3d9a', now, {
          count: n,
          spread: 0.1,
          speed: 0.5,
          rise: 0.4,
          life: 0.55,
          size: 0.14,
        });
        break;
      case 'tech':
        this.fx.particlesAt(at, feel.impact, now, {
          count: n + 3,
          spread: 0.02,
          speed: 2.2,
          rise: 0.4,
          gravity: 5,
          life: 0.35,
          size: 0.05,
        });
        break;
      case 'nature':
        this.fx.particlesAt(at, feel.impact, now, {
          count: n,
          spread: 0.08,
          speed: 0.9,
          rise: 0.5,
          gravity: 1.4,
          life: 0.7,
          size: 0.08,
        });
        break;
      default:
        this.fx.particlesAt(at, feel.impact, now, {
          count: n,
          spread: 0.04,
          speed: 1.4,
          rise: 0.2,
          life: 0.3,
          size: 0.09,
        });
    }
  }

  private text(u: Unit, text: string, color: string, size: '' | 'small' | 'big' | 'crit' = ''): void {
    if (!this.showNumbers) return;
    const el = document.createElement('div');
    el.className = size === 'crit' ? 'mw3-num big crit' : `mw3-num ${size}`;
    el.textContent = text;
    if (size !== 'crit') el.style.color = color;
    // Numbers that arrive together fan out left, right and up instead of piling on one spot.
    const t = this.fxSec;
    const st = this.numStack.get(u.uid);
    const n = st && t - st.at < 0.42 ? st.n + 1 : 0;
    this.numStack.set(u.uid, { n, at: t });
    const lane = [0, -1, 1, -0.5, 0.5][n % 5] ?? 0;
    this.overlay.appendChild(el);
    this.nums.push({
      el,
      uid: u.uid,
      at: t,
      life: size === 'crit' ? 1.25 : size === 'big' ? 1.1 : 0.95,
      lane: lane * 28 + (Math.random() - 0.5) * 8,
      drift: (lane || (Math.random() < 0.5 ? -0.5 : 0.5)) * 22,
      lift: Math.floor(n / 3) * 16,
      big: size === 'crit' || size === 'big',
      x: Number.NaN,
      y: Number.NaN,
    });
  }

  /**
   * Floating numbers (spec 0070 G): each follows its unit, rises in an arc that falls off to the side,
   * pops in and fades out, all on the effects clock, so pause holds them and speed hurries them.
   */
  private layoutNumbers(): void {
    const calm = calmMotion();
    let w = 0;
    for (const f of this.nums) {
      const age = this.fxSec - f.at;
      if (age >= f.life) {
        f.el.remove();
        continue;
      }
      this.nums[w++] = f;
      const u = this.units.get(f.uid);
      if (u && u.group.visible) {
        this.headAt.set(u.group.position.x, u.group.position.y + this.heightOf(u) * 0.8, u.group.position.z);
        const s = this.project(this.headAt);
        f.x = s.x;
        f.y = s.y;
      }
      if (Number.isNaN(f.x)) continue;
      const p = age / f.life;
      const rise = calm ? 0 : (f.big ? 78 : 62) * (2 * p - p * p);
      const side = calm ? 0 : f.drift * p * p;
      const pop = calm ? 1 : age < 0.1 ? 1.35 - 3.5 * age : 1;
      const alpha = age < 0.06 ? age / 0.06 : p > 0.7 ? (1 - p) / 0.3 : 1;
      f.el.style.opacity = String(Math.max(0, Math.min(1, alpha)));
      f.el.style.transform = `translate3d(${Math.round(f.x + f.lane + side)}px,${Math.round(f.y - f.lift - rise)}px,0) translate(-50%,-50%) scale(${pop})`;
    }
    this.nums.length = w;
  }

  private label(u: Unit, text: string, color?: string): void {
    const head = new Vector3(
      u.group.position.x,
      u.group.position.y + this.heightOf(u) + 0.4,
      u.group.position.z,
    );
    const s = this.project(head);
    const el = document.createElement('div');
    el.className = 'mw3-label';
    el.textContent = text;
    // The spell's name carries its school's colour, so it matches what the player sees.
    if (color) el.style.setProperty('--glow', color);
    el.style.left = `${s.x}px`;
    el.style.top = `${Math.max(28, s.y)}px`;
    this.overlay.appendChild(el);
    window.setTimeout(() => el.remove(), 1250);
  }

  // ----------------------------------------------------------------------------- events

  /** A cast on screen: the caster turns to it, its name rises and the skill's look plays (`fx` off: seeking). */
  private showCast(
    u: Unit,
    ability: Pick<AbilityDef, 'id' | 'steps'> | undefined,
    label: string,
    targetIds: readonly number[],
    tick: number,
    fx: boolean,
  ): void {
    u.castUntil = tick / this.tps + 0.6;
    const watch = targetIds.find((id) => id !== u.uid);
    if (watch !== undefined) u.focus = watch;
    if (!fx) return;
    const now = this.fxSec;
    this.nudgeToward(u);
    const look = spellLook(ability, u.def.faction);
    this.castSchool.set(u.uid, { school: look.school, at: now });
    this.label(u, label, look.glow);
    const targets = targetIds.flatMap((id) => {
      const t = this.units.get(id);
      return t ? [t] : [];
    });
    playCast(
      {
        fx: this.fx,
        sfx: this.sfx,
        now,
        tick,
        tps: this.tps,
        chest: (c) => this.chest(c as Unit),
        muzzle: (c) => this.muzzle(c as Unit),
        groundY: (z) => this.groundY(z),
        shake: (k) => {
          this.kick(k);
        },
      },
      look,
      u,
      targets,
    );
  }

  private apply(e: BattleEvent, fx: boolean): void {
    const now = this.fxSec;
    if (fx && this.onCue) this.onCue(e, this.panOf(e));
    switch (e.type) {
      case 'unitSpawned':
        this.spawnUnit(e);
        return;
      case 'traitsActive':
      case 'itemProc':
        return;
      case 'unitTurned': {
        const u = this.units.get(e.uid);
        if (!u) return;
        const to = (e.facing * Math.PI) / 180;
        u.turn = { from: u.yaw, to, start: e.tick, end: e.untilTick };
        u.targetYaw = to;
        return;
      }
      case 'mana': {
        const u = this.units.get(e.uid);
        if (!u) return;
        u.mana = e.mana;
        this.updateBars(u);
        return;
      }
      case 'unitMoved': {
        const u = this.units.get(e.uid);
        if (!u) return;
        // A walk that carries on from the step before needs no ease in; one that goes on needs no ease out.
        const walking = e.forced !== true && e.arriveTick - e.tick > 3;
        u.easeIn = !(walking && u.moveEnd - u.moveStart > 3 && e.tick <= u.moveEnd + 1);
        u.easeOut = !this.moveAhead.has(e);
        u.arrivePuff = walking && u.easeOut;
        u.fromX = e.from.x;
        u.fromY = e.from.y;
        u.toX = e.to.x;
        u.toY = e.to.y;
        u.moveStart = e.tick;
        u.moveEnd = e.arriveTick;
        if (e.forced === true) {
          // Shoved: keep facing the fight, kick up a little dust instead of a dash streak.
          if (fx)
            this.fx.particlesAt(this.cellToWorld(e.from.x, e.from.y, new Vector3()), '#b5a890', now, {
              count: 6,
              spread: 0.2,
              speed: 0.3,
              rise: 0.2,
              life: 0.5,
              size: 0.12,
            });
          return;
        }
        // Walking: cut any lingering attack or spell recovery, so nobody glides in a combat pose.
        if (e.arriveTick - e.tick > 3) this.releaseOneShot(u, 0.1);
        // Face along the path, looking one step ahead so zig-zag paths don't wobble.
        const ahead = this.moveAhead.get(e) ?? e.to;
        this.face(u, this.cellToWorld((e.to.x + ahead.x) / 2, (e.to.y + ahead.y) / 2, new Vector3()));
        if (fx && e.arriveTick - e.tick <= 3) {
          const a = this.cellToWorld(e.from.x, e.from.y, new Vector3());
          const b = this.cellToWorld(e.to.x, e.to.y, new Vector3());
          for (let i = 0; i <= 6; i++) {
            const p = new Vector3().lerpVectors(a, b, i / 6);
            p.y += this.heightOf(u) * 0.5;
            this.fx.particlesAt(p, u.look.color, now + i * 0.015, {
              count: 2,
              spread: 0.06,
              speed: 0.1,
              life: 0.35,
              size: 0.16,
              rise: 0,
            });
          }
        }
        return;
      }
      case 'attack': {
        const a = this.units.get(e.uid);
        const t = this.units.get(e.target);
        if (!a || !t) return;
        this.face(a, t);
        a.focus = t.uid;
        // The swing or draw itself was started ahead of time by its cue (see buildCues).
        const releaseTicks = e.ranged
          ? Math.max(1, Math.round(this.opts.ctx.config.battle.rangedWindupSec * this.tps))
          : 0;
        if (e.shape) this.lastShotTick.set(a.uid, e.tick);
        if (fx && e.ranged && a.look.projectile && e.shape && e.cells) {
          // A shaped shot (spec 0045) flies at cells fixed when it left: a bolt on to the board's edge
          // (a flash along its line as it passes), a stone onto the cell the target stood on.
          const end = e.shape === 'line' ? e.cells[e.cells.length - 1] : { x: t.toX, y: t.toY };
          const to = end ? this.atGround(this.cellToWorld(end.x, end.y, new Vector3()), 0.3) : this.chest(t);
          const release = e.tick + releaseTicks;
          this.fx.shots.shoot(
            a.shot ?? 'bolt',
            () => this.muzzle(a),
            () => to,
            e.tick,
            e.hitTick,
            a.look.color,
            release,
          );
          if (e.shape === 'line')
            this.fx.beam(this.muzzle(a), to, '#fff1cf', now + releaseTicks / this.tps, 0.3, 0.04);
        } else if (fx && e.ranged && a.look.projectile) {
          this.fx.shots.shoot(
            a.shot ?? 'bolt',
            () => this.muzzle(a),
            () => (t.group.visible ? this.chest(t) : null),
            e.tick,
            e.hitTick,
            a.look.color,
            e.tick + releaseTicks,
          );
        }
        return;
      }
      case 'abilityCast': {
        const u = this.units.get(e.uid);
        if (!u) return;
        const ability = this.opts.ctx.content.db.abilities[e.ability];
        const name = ability?.name ?? e.ability;
        this.showCast(u, ability, e.echo ? `${name} ×2` : name, e.targets, e.tick, fx);
        return;
      }
      case 'bossSkill': {
        // An act boss's skill (spec 0153) shows as a cast; its name joins the banner on its first use.
        const u = this.units.get(e.uid);
        const skill = u?.def.bossSkills?.find((k) => k.id === e.skill);
        if (!u || !skill) return;
        this.showCast(u, skill, skill.name, e.targets, e.tick, fx);
        if (fx && e.joined) this.onBossSkill?.(e.uid, skill.id);
        return;
      }
      case 'damage': {
        const u = this.units.get(e.target);
        if (!u) return;
        u.hp = e.hp;
        u.shield = Math.max(0, u.shield - e.absorbed);
        this.updateBars(u);
        const src = e.source !== null ? this.units.get(e.source) : undefined;
        if (!fx) return;
        const amount = Math.round(e.amount);
        const minor = e.cause === 'dot' || e.cause === 'chained' || e.cause === 'overtime';
        const color =
          e.damageType === 'magic' ? '#c9a8ff' : e.damageType === 'true' ? palette.gold : '#ffffff';
        // A critical hit (spec 0034): large, yellow, with a '!'.
        if (amount > 0 && e.crit) this.text(u, `${amount}!`, '#ffd65a', 'crit');
        else if (amount > 0)
          this.text(u, String(amount), color, minor ? 'small' : amount >= 300 ? 'big' : '');
        else if (e.blocked) this.text(u, 'blocked', '#cfe4f5', 'small');
        else if (e.absorbed > 0) this.text(u, String(Math.round(e.absorbed)), '#cfe4f5', 'small');
        if (amount <= 0 && e.absorbed <= 0 && !e.blocked) return;
        // How this blow lands: its tier (graze, hit, heavy, guard, kill), which way it pushes the
        // body, and the colour it glows in.
        const from = src && src !== u ? src.group.position : null;
        const dx = from ? u.group.position.x - from.x : 0;
        const dz = from ? u.group.position.z - from.z : 0;
        const away = Math.hypot(dx, dz) > 0.01;
        if (away) u.knockDir.set(dx, 0, dz).normalize();
        else u.knockDir.set(-Math.sin(u.yaw), 0, -Math.cos(u.yaw));
        const plan = planHit({
          amount: e.amount,
          absorbed: e.absorbed,
          maxHp: u.maxHp,
          cause: e.cause,
          weight: src?.look.feel.weight ?? 1,
          bearing: away ? bearingOf(-dx, -dz, u.yaw) : null,
          lethal: e.hp <= 0 && e.amount > 0,
          ...(e.blocked ? { blocked: true } : {}),
          uid: u.uid,
          tick: e.tick,
        });
        u.hitColor.set(this.blowColor(e.cause, src, u, plan.tier));
        u.hitFrom.copy(u.knockDir).negate();
        u.hitAt = now;
        u.hitSec = plan.flashSec;
        u.hitPeak = plan.flash;
        // A damage tick glows in its element's colour from the first frame (no white pop).
        u.hitPop = !minor;
        u.knockAt = now;
        u.knockSec = plan.knockSec;
        u.knockAmt = plan.knock;
        u.shakeAmt = Math.max(u.shakeAmt, plan.shake);
        u.impactUntil = Math.max(u.impactUntil, now + plan.hold);
        u.rig?.kick(plan.pitch, plan.roll, plan.twist);
        // Whoever hits you gets a look.
        if (src && src !== u && u.alive && !minor) u.focus = src.uid;
        if (plan.tier === 'heavy' || plan.tier === 'kill') {
          // A heavy blow or a kill stalls the fight a beat and nudges the camera.
          this.stall(plan.tier === 'kill' ? 0.085 : 0.06);
          this.kick(plan.tier === 'kill' ? 0.14 : 0.1, u.knockDir);
          // A shockwave on the ground and a white flash on the struck body (spec 0070 G).
          const feet = this.atGround(this.v.copy(u.group.position), 0.09);
          this.fx.ring(feet.clone(), 0.2, plan.tier === 'kill' ? 0.7 : 0.55, '#fff6e6', now, 0.2, 0.55);
          u.hitPop = true;
          u.hitPeak = Math.max(u.hitPeak, 1.4);
        }
        if (plan.tier === 'guard')
          this.fx.bubble(this.chest(u), 0.4, 0.56, GUARD_COLOR, now, 0.28, 0.5, () =>
            u.group.visible ? this.chest(u) : null,
          );
        // React on the frame of the blow with a clip (a graze is the bone flinch alone, so a flurry
        // never restarts one; a kill falls instead). Busy units keep their action and flinch.
        if (plan.clip && plan.tier !== 'kill') {
          if (away) u.model.mount?.flinch(bearingOf(-dx, -dz, u.yaw));
          const walking = this.cursor < u.moveEnd && u.moveEnd - u.moveStart > 3;
          if (!walking && (!u.oneShot || reacting(u))) {
            const dur = plan.tier === 'heavy' ? 0.55 : plan.tier === 'guard' ? 0.5 : 0.4;
            this.oneShot(u, u.look.clips[plan.clip], dur, false, { snap: true });
          }
        }
        if (minor) {
          if (e.cause === 'dot' && amount > 0)
            this.fx.particlesAt(this.chest(u), `#${u.hitColor.getHexString()}`, now, {
              count: 3,
              spread: 0.15,
              speed: 0.15,
              rise: 0.8,
              life: 0.6,
              size: 0.12,
            });
          return;
        }
        const ownBlow =
          src?.drive !== null && src?.drive !== undefined && e.tick / this.tps <= src.drive.contact + 0.03;
        if (e.cause === 'attack' && src && !src.look.projectile && src.alive && !ownBlow) {
          // An extra strike (a flurry or a passive) has no swing of its own: snap one in, from the
          // drawn-back pose straight to the blow.
          const clip = pickAttack(src.look.clips, src.uid, e.tick);
          const dur = src.model.clips.get(clip)?.duration ?? 1;
          this.oneShot(src, clip, null, false, {
            timeScale: 2.2,
            offset: cockedOf(src.look, clip) * dur,
            blend: 0.05,
          });
          if (src.weapon) {
            src.trailFrom = now;
            src.trailUntil = now + 0.18;
          }
        }
        if (e.cause === 'attack' && src && !src.look.projectile) {
          const feel = src.look.feel;
          // A hard star where the blow lands, in the attacker's faction colour: the swing's own smear is
          // drawn with the attacker (spec 0167).
          const dir = this.v.set(
            u.group.position.x - src.group.position.x,
            0,
            u.group.position.z - src.group.position.z,
          );
          const at = this.chest(u).addScaledVector(dir.normalize(), -0.22);
          const tint = src.look.stars >= 3 ? src.look.color : feel.impact;
          if (plan.tier !== 'guard') this.fx.shots.pop(at, '#ffffff', tint, now);
          if (feel.weight >= 1.25) {
            // Heavy blows stall the fight a beat and thump the ground under the target.
            this.stall(0.04 * feel.weight);
            const ground = this.atGround(u.group.position.clone(), 0.08);
            this.fx.ring(ground, 0.15, 0.45 * feel.weight, '#d8c4a0', now, 0.35, 0.55);
            this.fx.particlesAt(ground, '#b5a38a', now, {
              count: 6,
              spread: 0.2,
              speed: 0.6,
              rise: 0.25,
              gravity: 1,
              life: 0.5,
              size: 0.12,
            });
          }
          this.kick(0.04 * feel.weight, u.knockDir);
        }
        if (e.cause === 'attack' && src) this.debris(src.look.feel, this.chest(u), now);
        else if (e.cause === 'attack')
          this.fx.particlesAt(this.chest(u), '#fff0d0', now, {
            count: 6,
            spread: 0.04,
            speed: 1.4,
            rise: 0.2,
            life: 0.3,
            size: 0.09,
          });
        else if (plan.tier !== 'guard' && plan.tier !== 'graze') {
          // Spells and other blows burst in their own colour where they land.
          this.fx.particlesAt(this.chest(u), `#${u.hitColor.getHexString()}`, now, {
            count: plan.tier === 'hit' ? 5 : 9,
            spread: 0.1,
            speed: 0.9,
            rise: 0.3,
            life: 0.35,
            size: 0.09,
          });
        }
        return;
      }
      case 'dodge': {
        const u = this.units.get(e.uid);
        if (!u) return;
        // Step away from the attacker: to a side, or back from a blow straight ahead.
        const a = this.units.get(e.attacker);
        const bearing = a
          ? bearingOf(a.group.position.x - u.group.position.x, a.group.position.z - u.group.position.z, u.yaw)
          : null;
        if (!u.oneShot) this.oneShot(u, u.look.clips[dodgeClip(bearing, u.uid, e.tick)], 0.4);
        if (fx) this.text(u, 'dodge', palette.dust, 'small');
        return;
      }
      case 'miss': {
        // A cursed swing goes wide: the word shows over the unit it missed.
        const u = this.units.get(e.target);
        if (u && fx) this.text(u, 'miss', palette.dust, 'small');
        return;
      }
      case 'heal': {
        const u = this.units.get(e.target);
        if (!u) return;
        u.hp = e.hp;
        this.updateBars(u);
        const amount = Math.round(e.amount);
        if (fx && amount > 0) {
          this.text(u, `+${amount}`, '#8fe08a', 'small');
          this.fx.particlesAt(this.atGround(u.group.position.clone(), 0.2), '#7ee07a', now, {
            count: amount > 60 ? 8 : 3,
            spread: 0.25,
            speed: 0.1,
            rise: 0.9,
            life: 0.9,
            size: 0.1,
          });
        }
        return;
      }
      case 'shield': {
        const u = this.units.get(e.target);
        if (!u) return;
        u.shield = e.total;
        this.updateBars(u);
        if (fx && e.amount > 0) {
          this.text(u, `+${Math.round(e.amount)}`, '#cfe4f5', 'small');
          this.fx.bubble(this.chest(u), 0.45, 0.62, '#9fd0ff', now, 0.8, 0.4, () =>
            u.group.visible ? this.chest(u) : null,
          );
        }
        return;
      }
      case 'statusApplied': {
        const u = this.units.get(e.uid);
        if (!u || !u.alive) return;
        const fresh = !u.statuses.has(e.status);
        u.statuses.add(e.status);
        if (e.stacks !== undefined) u.stacks.set(e.status, e.stacks);
        if (!CONTROL_STATUSES.has(e.status)) u.buffs.add(e.status);
        if (e.status === 'wolf' && fresh) this.turnWolf(u, now, fx);
        // A mimic (spec 0123) wears the look of the unit it copies, the status's source.
        if (e.status === 'mimic') {
          const model = this.units.get(e.source);
          const look = model ? SPRITE_DEFS[model.def.id] : undefined;
          if (look) this.setSprite(u, look);
          if (fx)
            this.fx.ring(this.atGround(u.group.position.clone(), 0.06), 0.15, 0.9, '#cfe4f5', now, 0.4, 0.8);
        }
        if (e.status === 'hex' && !u.hexRing) {
          u.hexRing = createHexRing(this.opts.ctx.config.ailments.hex.cap);
          u.group.add(u.hexRing.group);
        }
        if (e.status === 'wall' && !u.wallRing && e.cap) {
          u.wallRing = createHexRing(e.cap, 0.82, WALL_COLOR);
          u.group.add(u.wallRing.group);
        }
        if (e.status === 'bloodlust' && !u.rageRing && e.cap) {
          u.rageRing = createHexRing(e.cap, 1.18, RAGE_COLOR);
          u.group.add(u.rageRing.group);
        }
        // Full rage (spec 0117): one red flash at the orc's feet.
        if (e.status === 'bloodlust_full' && fx) {
          const at = this.atGround(u.group.position.clone(), 0.06);
          this.fx.ring(at, 0.15, 0.85, RAGE_COLOR, now, 0.45, 0.9);
        }
        // Called to arms (spec 0169): a brass ring closes on the unit the call went to.
        if (e.status === 'called' && fresh && fx)
          this.fx.ring(this.atGround(u.group.position.clone(), 0.06), 0.9, 0.3, CALL_COLOR, now, 0.4, 0.9);
        this.updateBars(u);
        // Aftershock (spec 0112): the whole ground jolts once, earth jumps under each enemy.
        if (e.status === 'aftershock' && fx) {
          if (this.quakeTick !== e.tick) this.kick(0.45);
          this.quakeTick = e.tick;
          const at = this.atGround(u.group.position.clone(), 0.06);
          this.fx.ring(at, 0.15, 0.75, '#c8a878', now, 0.4, 0.8);
          this.fx.particlesAt(at, '#8a6e50', now, {
            count: 9,
            spread: 0.3,
            speed: 0.5,
            rise: 1.1,
            gravity: 3,
            life: 0.6,
            size: 0.13,
          });
        }
        if (!fx || !fresh) return;
        const head = new Vector3(
          u.group.position.x,
          u.group.position.y + this.heightOf(u) + 0.05,
          u.group.position.z,
        );
        if (e.status === 'stun')
          this.fx.particlesAt(head, '#f6d055', now, {
            count: 6,
            spread: 0.18,
            speed: 0.15,
            rise: 0.05,
            life: 1.1,
            size: 0.13,
            star: true,
          });
        else if (e.status === 'fire')
          this.fx.particlesAt(this.chest(u), '#ff7a30', now, {
            count: 8,
            spread: 0.18,
            speed: 0.2,
            rise: 1,
            life: 0.6,
            size: 0.13,
          });
        else if (e.status === 'frost')
          this.fx.particlesAt(head, '#bfe8ff', now, {
            count: 8,
            spread: 0.3,
            speed: 0.1,
            rise: -0.4,
            life: 0.9,
            size: 0.09,
            star: true,
          });
        else if (e.status === 'poison')
          this.fx.particlesAt(this.chest(u), '#8fd14f', now, {
            count: 8,
            spread: 0.2,
            speed: 0.08,
            rise: 0.5,
            life: 0.9,
            size: 0.11,
          });
        else if (e.status === 'bleed')
          this.fx.particlesAt(this.chest(u), '#c2312b', now, {
            count: 7,
            spread: 0.15,
            speed: 0.15,
            rise: 0.1,
            gravity: 1.2,
            life: 0.7,
            size: 0.09,
          });
        else if (e.status === 'root') this.fx.ring(u.group.position.clone(), 0.7, 0.35, '#7fae4a', now, 0.5);
        // The Unlit (spec 0166): a dark maw opens round him; a candle is set on an enemy.
        else if (e.status === 'swallow')
          this.fx.ring(u.group.position.clone(), 1.6, 0.3, '#262a36', now, 0.7);
        else if (e.status === 'unlit_candle')
          this.fx.ring(u.group.position.clone(), 0.2, 0.6, '#cdbb88', now, 0.6);
        else if (e.status === 'soul_chain' || e.status === 'tied') this.drawBond(u, e, now);
        else if (e.status === 'charmed') {
          this.fx.ring(u.group.position.clone(), 0.2, 0.8, '#b070e0', now, 0.6);
          this.label(u, 'Turned', '#b070e0');
        } else if (e.status === 'stealth')
          this.fx.particlesAt(this.chest(u), '#b5a890', now, {
            count: 12,
            spread: 0.3,
            speed: 0.3,
            rise: 0.2,
            life: 0.7,
            size: 0.16,
          });
        else if (e.status === 'taunt') this.fx.ring(u.group.position.clone(), 0.3, 1.2, '#d65a4a', now, 0.5);
        else if (e.status === 'untouchable') {
          // A Paladin's last stand (spec 0046): a ring of light and a slow golden rise for its 2s.
          this.fx.ring(u.group.position.clone(), 0.4, 1.1, '#ffe7a0', now, 0.6);
          this.fx.particlesAt(this.chest(u), '#ffd970', now, {
            count: 24,
            spread: 0.45,
            speed: 0.05,
            rise: 0.6,
            life: 2,
            size: 0.12,
          });
          this.label(u, 'Last stand', '#ffe7a0');
        } else if (!CONTROL_STATUSES.has(e.status))
          this.fx.particlesAt(this.atGround(u.group.position.clone(), 0.15), u.look.color, now, {
            count: 10,
            spread: 0.3,
            speed: 0.1,
            rise: 1,
            life: 0.8,
            size: 0.1,
          });
        return;
      }
      case 'statusEnded': {
        const u = this.units.get(e.uid);
        if (!u) return;
        u.statuses.delete(e.status);
        u.stacks.delete(e.status);
        u.buffs.delete(e.status);
        if (e.status === 'mimic') this.ownSprite(u);
        this.updateBars(u);
        // He digs up (spec 0112): earth flies where he comes out, the cell he was just moved to.
        if (e.status === 'tunnel' && fx)
          this.fx.particlesAt(
            this.atGround(this.cellToWorld(u.toX, u.toY, new Vector3()), 0.1),
            '#7a5a3a',
            now,
            { count: 26, spread: 0.35, speed: 0.9, rise: 1.4, gravity: 3, life: 0.8, size: 0.17 },
          );
        return;
      }
      case 'unitDied': {
        const u = this.units.get(e.uid);
        if (!u) return;
        u.alive = false;
        u.statuses.clear();
        u.stacks.clear();
        u.shield = 0;
        this.updateBars(u);
        // Back into his machine (spec 0112): gone, in a puff of steam, not dead.
        if (e.left) {
          u.group.visible = false;
          if (fx)
            this.fx.particlesAt(this.chest(u), '#e8e2d8', now, {
              count: 24,
              spread: 0.35,
              speed: 0.4,
              rise: 1,
              life: 0.9,
              size: 0.18,
            });
          return;
        }
        // It falls the way it faces, at once: turning a sprite as it fell would flip it over mid-air.
        u.turn = null;
        this.oneShot(u, u.look.clips.death, null, true, { blend: 0.04 });
        if (u.base) u.base.fadeOut(0.1);
        u.model.mount?.die();
        if (fx) {
          u.deadAt = now;
          // A little dust where the body lands, and nothing else over it.
          const lands = now + DEATH_LANDS_SEC / Math.sqrt(this.speed);
          this.fx.particlesAt(this.atGround(u.group.position.clone(), 0.08), '#b5a890', lands, {
            count: 7,
            spread: 0.34,
            speed: 0.5,
            rise: 0.12,
            gravity: 0.4,
            life: 0.4,
            size: 0.11,
          });
        } else u.group.visible = false;
        return;
      }
      case 'unitRevived': {
        const u = this.units.get(e.uid);
        if (!u) return;
        u.alive = true;
        u.hp = e.hp;
        u.deadAt = -1;
        u.group.visible = true;
        if (u.dissolving) {
          u.dissolving = false;
          u.model.root.traverse((o) => {
            if (o instanceof Mesh && !(o.userData as { outline?: boolean }).outline) o.castShadow = true;
          });
        }
        u.model.shading.dissolve.value = 0;
        u.statuses.clear();
        u.oneShot?.stop();
        u.oneShot = null;
        u.oneShotHold = false;
        u.baseName = '';
        this.setBase(u, u.look.clips.idle);
        u.model.mount?.revive();
        this.updateBars(u);
        if (fx) {
          this.fx.ring(u.group.position.clone(), 0.2, 1.1, palette.gold, now, 0.7);
          this.fx.particlesAt(this.chest(u), palette.gold, now, {
            count: 20,
            spread: 0.3,
            speed: 0.6,
            rise: 1.2,
            life: 0.9,
            size: 0.14,
          });
          this.text(u, 'revived', palette.gold);
        }
        return;
      }
      case 'lightning': {
        // A storm's bolt (spec 0095): a white-gold stroke from the sky, a ring where it lands, a flash.
        const u = this.units.get(e.uid);
        if (!u || !fx) return;
        const at = u.group.position.clone();
        const sky = at.clone().add(new Vector3(0.6, 9, -0.4));
        this.fx.beam(sky, at, '#fff3b8', now, 0.32, 0.14);
        this.fx.beam(sky, at, '#ffffff', now, 0.18, 0.05);
        this.fx.ring(at.clone(), 0.15, 1.1, '#ffe27a', now, 0.5, 0.8);
        this.fx.particlesAt(at, '#fff3b8', now);
        const flash = document.createElement('div');
        flash.className = 'mw3-flash';
        this.overlay.appendChild(flash);
        window.setTimeout(() => flash.remove(), 420);
        return;
      }
      case 'overtimeStarted': {
        if (!fx) return;
        const el = document.createElement('div');
        el.className = 'mw3-banner';
        el.textContent = 'Overtime';
        this.overlay.appendChild(el);
        window.setTimeout(() => el.remove(), 2300);
        return;
      }
      case 'risen': {
        // The Barrow Host (spec 0050): bones pull together out of the ground.
        const u = this.units.get(e.uid);
        if (!u || !fx) return;
        this.fx.particlesAt(this.atGround(u.group.position.clone(), 0.1), '#b9c7a0', now, {
          count: 18,
          spread: 0.35,
          speed: 0.3,
          rise: 1.1,
          life: 0.9,
          size: 0.1,
        });
        this.fx.ring(u.group.position.clone(), 0.2, 0.8, '#7e9a6a', now, 0.5);
        this.label(u, 'Risen', '#d8e2c4');
        return;
      }
      case 'god': {
        // A god acts (spec 0173): its name over the chosen one, and its colour on whoever it reached.
        const u = this.units.get(e.uid);
        if (!u || !fx) return;
        const mark = TRAIT_MARKS[e.god];
        const color = mark?.coin ?? '#8a5a00';
        const name = this.opts.ctx.content.db.traits[e.god]?.name ?? e.god;
        this.label(u, name.replace(/,.*/, ''), mark?.mark ?? '#fff1c2');
        this.fx.ring(u.group.position.clone(), 0.2, 0.9, color, now, 0.5);
        const on = e.target === undefined ? undefined : this.units.get(e.target);
        if (on) {
          this.fx.ring(on.group.position.clone(), 0.2, 0.7, color, now, 0.5);
          this.fx.particlesAt(this.chest(on), mark?.mark ?? color, now, {
            count: 12,
            spread: 0.25,
            speed: 0.7,
            rise: 0.8,
            life: 0.6,
            size: 0.11,
            star: true,
          });
        }
        return;
      }
      case 'collapsed': {
        // Reassemble or Phylactery (spec 0052): it falls, and lies there until it stands or breaks.
        const u = this.units.get(e.uid);
        if (!u) return;
        u.hp = 0;
        u.statuses.clear();
        u.shield = 0;
        this.updateBars(u);
        this.oneShot(u, u.look.clips.death, null, true, { blend: 0.06 });
        if (u.base) u.base.fadeOut(0.1);
        if (!fx) return;
        const tint = e.look === 'pile' ? '#d8d0bc' : '#7cf0a8';
        this.fx.particlesAt(this.atGround(u.group.position.clone(), 0.15), tint, now, {
          count: 16,
          spread: 0.3,
          speed: 0.4,
          rise: 0.3,
          gravity: 0.6,
          life: 0.9,
          size: 0.12,
        });
        this.fx.ring(u.group.position.clone(), 0.2, 0.9, tint, now, 0.6);
        this.label(u, e.look === 'pile' ? 'Bone pile' : 'Phylactery', tint);
        return;
      }
      case 'bombBurst': {
        // A Sapper's bomb goes off (spec 0112): fire, smoke and a ring as wide as the blast.
        const u = this.units.get(e.uid);
        if (!u || !fx) return;
        this.explode(e.cell, e.radius);
        return;
      }
      case 'plagueBurst': {
        // Corpse Burst (spec 0052): a green cloud bursts from the plague corpse.
        const u = this.units.get(e.uid);
        if (!u || !fx) return;
        this.fx.particlesAt(this.chest(u), '#8fd45a', now, {
          count: 24,
          spread: 0.5,
          speed: 1,
          rise: 0.5,
          gravity: 0.4,
          life: 1,
          size: 0.16,
        });
        this.fx.ring(u.group.position.clone(), 0.2, 1.6, '#6fae3c', now, 0.6);
        return;
      }
      case 'boneBurst': {
        // Dig at the cap (spec 0133): the old minion flies apart, bones over every cell it hits.
        const u = this.units.get(e.uid);
        if (!u || !fx) return;
        this.fx.particlesAt(this.chest(u), '#e4dcc6', now, {
          count: 26,
          spread: 0.3,
          speed: 1.5,
          rise: 0.6,
          gravity: 2,
          life: 0.8,
          size: 0.13,
        });
        this.fx.ring(u.group.position.clone(), 0.2, e.radius + 0.6, '#d8d0bc', now, 0.45);
        return;
      }
      case 'shattered': {
        // The Fimbul King's winter (spec 0049): the chilled enemy breaks like ice.
        const u = this.units.get(e.uid);
        if (!u || !fx) return;
        this.fx.particlesAt(this.chest(u), '#d6f0ff', now, {
          count: 22,
          spread: 0.3,
          speed: 1.4,
          rise: 0.4,
          gravity: 2.2,
          life: 0.7,
          size: 0.1,
        });
        this.fx.ring(u.group.position.clone(), 0.2, 1, '#bfe6ff', now, 0.4);
        this.label(u, 'Shattered!', '#d6f0ff');
        return;
      }
      case 'caught': {
        // A Valkyrie catches the fallen (spec 0044): a burst of light where it fell, and a word.
        const u = this.units.get(e.uid);
        if (!u || !fx) return;
        this.fx.particlesAt(this.chest(u), '#fff4d0', now, {
          count: 14,
          spread: 0.25,
          speed: 0.6,
          rise: 0.8,
          life: 0.8,
          size: 0.12,
          star: true,
        });
        this.label(u, 'Caught!', '#fff4d0');
        return;
      }
      case 'hidden': {
        const u = this.units.get(e.uid);
        if (u) u.covered = e.hidden;
        return;
      }
      case 'strikeMarked': {
        // The cells a stone will fall on (spec 0045): red on the ground until it lands.
        const g = this.markCells(e.cells);
        this.strikeMarks.set(e.id, { group: g, from: e.tick, to: e.landTick, cells: e.cells });
        // A strike from an ability (Great Stone) throws its own stone; a basic attack's is already in the air.
        const u = this.units.get(e.uid);
        if (fx && u && this.lastShotTick.get(u.uid) !== e.tick && u.look.projectile) {
          const mid = e.cells[Math.floor(e.cells.length / 2)];
          if (mid) {
            const to = this.atGround(this.cellToWorld(mid.x, mid.y, new Vector3()), 0.3);
            this.fx.shots.shoot(
              u.shot ?? 'boulder',
              () => this.muzzle(u),
              () => to,
              e.tick,
              e.landTick,
              u.look.color,
            );
          }
        }
        return;
      }
      case 'strikeLanded': {
        const mark = this.strikeMarks.get(e.id);
        this.strikeMarks.delete(e.id);
        if (!mark) return;
        for (const o of mark.group.children) disposeMesh(o as Mesh);
        this.scene.remove(mark.group);
        if (fx) {
          const mid = mark.cells[Math.floor(mark.cells.length / 2)];
          if (mid) {
            const at = this.cellToWorld(mid.x, mid.y, new Vector3());
            const r = Math.max(1, Math.sqrt(mark.cells.length)) * 0.5;
            // A gunpowder shell (spec 0112) bursts in fire.
            if (this.units.get(e.uid)?.look.projectile === 'ball') this.explode(mid, r - 0.5);
            this.fx.ring(at, 0.2, r + 0.4, '#c8a878', now, 0.5, 0.7);
            this.fx.particlesAt(this.atGround(at, 0.15), '#b49a78', now, {
              count: 10,
              spread: r,
              speed: 0.8,
              rise: 0.4,
              life: 0.6,
              size: 0.14,
            });
          }
        }
        return;
      }
      case 'chasmOpened': {
        const look = buildChasm(e.cells, (c) => this.cellToWorld(c.x, c.y, new Vector3()));
        look.open(0);
        this.scene.add(look.group);
        this.chasms.set(e.id, { look, from: e.tick, to: e.untilTick });
        if (fx) {
          this.kick(0.6);
          this.chasmDust(e.cells, 7, 1.5);
        }
        return;
      }
      case 'wallRaised': {
        const look = buildSandWall(e.cells, (c) => this.cellToWorld(c.x, c.y, new Vector3()));
        look.rise(0);
        this.scene.add(look.group);
        this.sandWalls.set(e.id, { look, from: e.tick });
        if (fx) this.chasmDust(e.cells, 4, 0.8);
        return;
      }
      case 'wallFell': {
        this.sandWalls.get(e.id)?.look.dispose();
        this.sandWalls.delete(e.id);
        return;
      }
      case 'chasmClosed': {
        this.chasms.get(e.id)?.look.dispose();
        this.chasms.delete(e.id);
        if (fx) {
          if (e.slam) this.kick(0.7);
          this.chasmDust(e.cells, e.slam ? 9 : 3, e.slam ? 1.9 : 0.5);
        }
        return;
      }
      case 'zonePulsed': {
        if (!fx) return;
        const at = this.cellToWorld(e.cell.x, e.cell.y, new Vector3());
        if (e.shape === 'diagonals') {
          // The Cardinal's beams (spec 0166): every square of both diagonals lights up, outward from the middle.
          for (let y = 0; y < BOARD_H; y++)
            for (let x = 0; x < BOARD_W; x++) {
              const d = Math.abs(x - e.cell.x);
              if (d !== Math.abs(y - e.cell.y)) continue;
              const p = this.cellToWorld(x, y, new Vector3());
              this.fx.ring(p, 0.15, 0.5, BEAM_COLOR, now + d * 0.03, 0.55);
              this.fx.particlesAt(p, BEAM_COLOR, now, {
                count: 3,
                spread: 0.2,
                speed: 0.1,
                rise: 1.2,
                life: 0.6,
                size: 0.1,
              });
            }
          return;
        }
        if (this.units.get(e.uid)?.def.faction === 'dream') {
          // The Sandman's cloud (spec 0166): sand drifts down over the patch for as long as it lies there.
          this.fx.particlesAt(at, SAND_COLOR, now, {
            count: 14,
            spread: e.radius + 0.4,
            speed: 0.25,
            rise: 0.5,
            life: 0.9,
            size: 0.12,
          });
          this.fx.ring(at, e.radius + 0.3, e.radius + 0.5, SAND_COLOR, now, 0.6);
          return;
        }
        if (this.units.get(e.uid)?.def.faction === 'cult') {
          // Dragon fire left on the ground (spec 0166): the cell burns until its next pulse.
          this.fx.particlesAt(at, FIRE_COLOR, now, {
            count: 10,
            spread: 0.35,
            speed: 0.12,
            rise: 0.9,
            life: 0.8,
            size: 0.13,
          });
          this.fx.ring(at, 0.3, 0.5, FIRE_COLOR, now, 0.8);
          return;
        }
        // Thorns shoot up over the whole patch (spec 0166, the Bramble Pact's storm and thicket).
        const r = e.radius + 0.5;
        this.sfx.spikes(at, 'thorn', now, {
          count: 6 + 5 * e.radius,
          radius: r,
          height: 0.5,
          inner: true,
          dur: 0.8,
        });
        this.fx.ring(at, 0.3, r, BRIAR_COLOR, now, 0.5);
        return;
      }
      case 'beamsTurned': {
        // Light turns around him like the hand of a sundial (spec 0166).
        const u = this.units.get(e.uid);
        if (!fx || !u) return;
        const start = this.fxSec;
        const dur = Math.max(0.1, (e.untilTick - e.tick) / this.tps);
        const origin = this.cellToWorld(0, 0, new Vector3());
        for (let b = 0; b < e.beams; b++) {
          const tip = (): Vector3 | null => {
            if (!u.alive) return null;
            const turn = (e.from + b * 2 + 4 * Math.min(1, (this.fxSec - start) / dur)) % 4;
            const f = turn % 1;
            const [x, y] = [
              [f, f - 1],
              [1 - f, f],
              [-f, 1 - f],
              [f - 1, -f],
            ][Math.floor(turn)] as [number, number];
            const n = (e.reach + 0.4) / Math.hypot(x, y);
            const way = this.cellToWorld(x * n, y * n, new Vector3()).sub(origin);
            return this.atGround(way.add(u.group.position), 0.25);
          };
          const from = (): Vector3 | null => (u.alive && u.group.visible ? this.chest(u) : null);
          this.sfx.strand(from, tip, 'beam', SUN_COLOR, start, { dur: dur * 1.25, reach: 0.12 });
        }
        return;
      }
      case 'beamsHeld': {
        const u = this.units.get(e.uid);
        const o = this.units.get(e.target);
        if (!fx || !u || !o) return;
        const dur = Math.max(0.3, (e.untilTick - e.tick) / this.tps);
        const at = (x: Unit) => () => (u.alive && o.alive && x.group.visible ? this.chest(x) : null);
        const color = e.glass ? GLASS_COLOR : SUN_COLOR;
        this.sfx.strand(at(u), at(o), 'beam', color, this.fxSec, { dur, reach: e.glass ? 0.06 : 0.1 });
        this.fx.ring(o.group.position.clone(), 0.2, 0.7, color, now, 0.5);
        return;
      }
      case 'runePlaced': {
        // A frost-blue ring with a glyph bar, flat on the cell, until it goes off (spec 0040).
        const color = this.units.get(e.owner)?.def.faction === 'bramble' ? BRIAR_COLOR : RUNE_COLOR;
        const g = new RingGeometry(0.18, 0.34, 6, 1);
        const m = new Mesh(
          g,
          new MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.75,
            blending: AdditiveBlending,
            depthWrite: false,
          }),
        );
        m.rotation.x = -Math.PI / 2;
        m.renderOrder = 2;
        const at = this.cellToWorld(e.cell.x, e.cell.y, new Vector3());
        m.position.set(at.x, this.groundY(at.z) + 0.03, at.z);
        this.scene.add(m);
        this.runeMarks.set(e.id, m);
        if (fx) this.fx.ring(at, 0.1, 0.5, color, now, 0.35);
        return;
      }
      case 'runeEnded': {
        const m = this.runeMarks.get(e.id);
        const color = m ? `#${(m.material as MeshBasicMaterial).color.getHexString()}` : RUNE_COLOR;
        if (m) disposeMesh(m);
        this.runeMarks.delete(e.id);
        if (fx && e.how !== 'faded') {
          const at = this.cellToWorld(e.cell.x, e.cell.y, new Vector3());
          this.fx.ring(at, 0.2, e.how === 'burst' ? 1.5 : 0.9, color, now, 0.45);
          this.fx.particlesAt(at, color, now);
        }
        return;
      }
      case 'batteryShot': {
        // A siege tower's arrow or your catapult's stone (spec 0104), from its spot off the board.
        const siege = this.opts.ctx.config.places.siege;
        const unit = e.spot === 'catapult' ? siege.catapult.unit : siege.tower.unit;
        const def = this.opts.ctx.content.db.units[unit];
        const look = def ? look3d(def) : null;
        const E = Math.max(BOARD_W, BOARD_H) / 2;
        const from = batterySpot(E, this.raise, e.spot);
        if (e.cells)
          this.batteryMarks.push({ group: this.markCells(e.cells), to: e.impactTick, cells: e.cells });
        if (!fx || !look?.projectile) return;
        // The catapult's arm swings now; its stone leaves the cup at the top of the whip.
        const release = e.spot === 'catapult' ? Math.round(CAT_WHIP * 0.8 * this.tps) : 0;
        if (e.spot === 'catapult') this.catThrownAt = now;
        const t = this.units.get(e.target);
        const cell = e.cell;
        const to = cell
          ? () => this.atGround(this.cellToWorld(cell.x, cell.y, new Vector3()), 0.3)
          : () => (t?.group.visible ? this.chest(t) : null);
        this.fx.shots.shoot(
          e.spot === 'catapult' ? 'boulder' : 'bolt',
          from,
          to,
          e.tick,
          e.impactTick,
          look.color,
          e.tick + release,
        );
        return;
      }
      case 'hexBurst': {
        const u = this.units.get(e.target);
        if (!u || !fx) return;
        this.fx.ring(u.group.position.clone(), 0.2, 1.2, HEX_COLOR, now, 0.55);
        this.fx.particlesAt(this.chest(u), HEX_COLOR, now, {
          count: 14,
          spread: 0.3,
          speed: 0.9,
          rise: 0.6,
          life: 0.55,
          size: 0.15,
        });
        return;
      }
      case 'battleEnded': {
        for (const uid of e.survivors) {
          const u = this.units.get(uid);
          if (u) {
            this.oneShot(u, u.look.clips.victory, null);
            u.winAt = this.fxSec;
          }
        }
        return;
      }
      default: {
        const _x: never = e;
        return _x;
      }
    }
  }
}

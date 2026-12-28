import type { WarlordDef } from '../config/types';
import { atTrial } from '../trial';
import { warlordDef } from '../warlord';
import type { GameCtx } from '../context';
import type { AbilityDef, BossSkill, PieceKind, TraitThreshold, UnitDef } from '../defs';
import {
  AILMENT_ELEMENTS,
  type AilmentElement,
  type Amount,
  type BuffSpec,
  type DamageType,
  type Effect,
  type EffectStep,
  type MinionBurst,
  type TargetSelector,
  type Trigger,
  type TriggeredEffect,
} from '../effects/types';
import { weaker } from '../effects/weaker';
import { withGods } from '../gods';
import type { BattleUid, Cell, ItemId, StatusId, TraitId, UnitId } from '../ids';
import { createRng, type Rng } from '../rng';
import { atLevel, scaleMods } from '../scalar';
import type { FightMods, StatKey, StatMods, Stats } from '../stats';
import {
  type ActiveTrait,
  applyMods,
  baseStats,
  isRanged,
  pctScale,
  teamTraits,
  traitEffectsFor,
} from '../units';
import { Gods } from './gods';
import type {
  Battery,
  BattleEvent,
  BattleInput,
  BattleResult,
  BattleUnitSetup,
  StatSnapshot,
  Team,
} from './types';

import { areaCells, BOARD_H, BOARD_W, cannonSpot, HALF, lineCells } from '../board';
import {
  blocksWalk,
  placeable,
  terrainAt,
  terrainStepOk,
  WALK_STEPS,
  type TerrainGrid,
  type TerrainKind,
} from '../terrain';
export { BOARD_H, BOARD_W };

type DamageCause =
  | 'attack'
  | 'ability'
  | 'item'
  | 'trait'
  | 'dot'
  | 'reflect'
  | 'overtime'
  | 'shared'
  | 'chained'
  | 'weather'
  | 'battery';
type ProcCause = 'ability' | 'item' | 'trait';

interface StatusInst {
  readonly id: StatusId;
  until: number | null;
  charges: number | null;
  stats: StatMods | undefined;
  source: BattleUid;
  regs: TriggerReg[];
  /** The buff it came from, for its rules (spec 0166). */
  spec?: BuffSpec;
}

type Origin =
  | { readonly kind: 'item'; readonly item: ItemId }
  | { readonly kind: 'trait'; readonly trait: TraitId }
  | { readonly kind: 'status'; readonly status: StatusInst }
  | { readonly kind: 'passive' };

interface TriggerReg {
  readonly te: TriggeredEffect;
  readonly origin: Origin;
  count: number;
  fired: boolean;
  nextTick: number;
  /** Times fired per other unit (perUnitLimit). */
  seen: Map<BattleUid, number>;
  /** Event target of the last counted occurrence (sameTarget). */
  lastTarget: Unit | null;
  /** Tick before which it cannot fire again (cooldownSec). */
  readyAt: number;
}

/** Heal over time (`hot`): heals `perPulse` every half second until `until`. */
interface Dot {
  readonly id: StatusId;
  readonly source: Unit;
  perPulse: number;
  until: number;
  nextPulse: number;
}

/** One stack of an ailment (spec 0055): its applier and half its damage per second. */
interface Stack {
  readonly source: Unit;
  readonly perPulse: number;
  /** Copied by a spread or a burst: never spreads or bursts again. */
  readonly copied: boolean;
  /** Order it landed, for ties and kill credit. */
  readonly seq: number;
}

/** A target's shared pile of one element (spec 0055). */
interface Pile {
  stacks: Stack[];
  until: number;
  nextPulse: number;
  /** Any stack asked to spread on death. */
  spreads: boolean;
  /** Largest Corpse Burst radius any stack asked for (0 = none). */
  burst: number;
  /** Its bearer passes copies on each time it casts, too (spec 0166). */
  coughs: boolean;
  /** Each stack, old or new, deals at least this a pulse (`worsen`). */
  floor: number;
}

interface Shield {
  amount: number;
  until: number | null;
  /** Who cast it, and what runs when damage breaks it. */
  readonly caster: Unit | null;
  readonly onBreak: readonly EffectStep[] | undefined;
}

/** Facing (degrees) from one cell toward another: 0 is +y, 90 is +x. */
export function facingTo(from: Cell, to: Cell): number {
  const a = (Math.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI;
  return a < 0 ? a + 360 : a;
}

/** Signed shortest turn from `b` to `a`, in degrees (-180..180]. */
export function angleDiff(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/** How long a summon sent at an enemy out of its reach walks to it before it picks for itself again. */
const RALLY_WALK_SEC = 3;

export interface Unit {
  readonly uid: BattleUid;
  /** The side it fights for now: a charm (spec 0114) turns it for a while. */
  team: Team;
  readonly def: UnitDef;
  /** What it casts: its own, or its wolf's once it turns (spec 0121). */
  ability: AbilityDef;
  abilityNeedsTarget: boolean;
  /** Stars: indexes per-level ability values. */
  readonly level: number;
  /** Grows for an heir (spec 0173). */
  items: readonly ItemId[];
  readonly base: Stats;
  /** Grows once mid fight: a wolf form's stats join (spec 0120). */
  readonly permMods: FightMods[];
  /** Turned into its wolf form this fight (spec 0120): range 1, never turns back. */
  wolf: boolean;
  /** Mirrors left (spec 0123): each sends the next enemy skill that would hurt it back at the caster. */
  mirror: number;
  /** Who gave the mirrors it got from skills, oldest first; the newest go first (spec 0166, the Mirror Monk). */
  mirrorBy: Unit[];
  /** Heals on it reach `with` too, until this tick (spec 0166, the Silvered Sister). */
  twin: { with: Unit; until: number; pct: number; mirrors: boolean } | null;
  /** Times a summon broke in its place (spec 0166, the Shattered One). */
  standIns: number;
  /** It already rose again from an offering (spec 0166). */
  returned: boolean;
  /** Its glass decoy, while it stands (spec 0166, Doppel). */
  decoy: Unit | null;
  /** Only stands there: never moves, attacks or casts (spec 0166, a glass double). */
  idle: boolean;
  /** How much of a reflected skill goes back, in % (spec 0123: the trait tier's `mirror.pct`, else 100). */
  mirrorPct: number;
  /** Copies enemy casts (spec 0123, the Mirror Order's top tier). */
  copyCasts: boolean;
  /** The enemy skill its next cast copies (spec 0123), if any. */
  copied: AbilityDef | null;
  /** Can't cast its skill before this tick (spec 0124, a silence); its mana still fills. */
  silenceUntil: number;
  /** What happens when its mana fills while silenced (spec 0166, Vespera), and who silenced it. */
  choke: { readonly by: Unit; readonly steps: readonly EffectStep[] } | null;
  /** Eats the next enemy skill cast near it (spec 0166, Swallow Light). */
  swallow: { readonly until: number; readonly radius: number; readonly steps: readonly EffectStep[] } | null;
  /**
   * Where it stood, its health and its mana every half second (spec 0125), newest last, kept only while a team
   * can rewind and only as far back as the longest rewind.
   */
  past: { readonly tick: number; readonly hp: number; readonly mana: number; readonly cell: Cell }[];
  /** Asleep, in the Dream, until this tick (spec 0126), or -1. */
  sleepUntil: number;
  /** What its sleep's owner does when it wakes or dies asleep (spec 0166). */
  sleepWakes: { readonly by: Unit; readonly steps: readonly EffectStep[]; readonly depth: number } | null;
  /** Damage waiting for it when it wakes, by who dealt it (spec 0166, The Unsleeping). */
  echoes: Map<Unit, number>;
  /** The sleeper whose dream it hides in (spec 0166, the Mare Queen): untouchable until that one wakes. */
  refuge: Unit | null;
  /** What it entered the fight as, if it did not join later (spec 0166, the Storyteller writes it back). */
  readonly enteredAs: BattleUnitSetup | null;
  /** It fades at this tick, without a killer (spec 0166). */
  fadeAt: number;
  /** Times it ran a step with `allEvery` (spec 0166). */
  picks: number;
  /** Has written its fallen ally back (spec 0166). */
  wroteBack: boolean;
  /** Its time is held: what it takes waits here (spec 0166). */
  hold: Hold | null;
  /** Ticks of stun waiting for it when it wakes (spec 0126: hit in the Dream by a team with `wakeStunSec`). */
  wakeStun: number;
  /** The piece it moves as (spec 0127, the Chess Court), or null; a promoted pawn becomes a queen. */
  piece: PieceKind | null;
  /** Its last move was a piece move (spec 0127): its next basic attack is a capture. */
  capture: boolean;
  readonly meleeLocked: boolean;
  /** Index in its team's setup list (spec 0059 step 4); absent for units made mid fight. */
  setup?: number | undefined;
  stats: Stats;
  cell: Cell;
  alive: boolean;
  /** Inside its own death resolution (onDeath triggers running); blocks re-entrant deaths. */
  dying: boolean;
  hp: number;
  mana: number;
  shields: Shield[];
  /** Basic attacks still to be blocked outright (block effect). */
  blocks: number;
  /** Basic attacks blocked so far from each enemy (blockFirstAttacks). */
  blockedBy: Map<BattleUid, number>;
  /** Basic attacks made (for `everyAttacks` abilities) and casts made (for `maxCasts`). */
  attacks: number;
  casts: number;
  /** The target of the current run of attacks, and how many in a row (rampAttackSpeed). */
  streakTarget: Unit | null;
  streak: number;
  /** Death ward: the next lethal hit leaves it at 1 health. */
  ward: boolean;
  /** Allies it can still catch this fight (spec 0044, the Valkyrie line). */
  catchesLeft: number;
  /** Threw its pilot out, or is the pilot (spec 0112): the machine, and when he is done rebuilding it. */
  machine: UnitId | null;
  rebuildAt: number;
  rebuiltOnce: boolean;
  /** Whose effect summoned it (spec 0112): the one its `onSummonDeath` goes to. */
  maker: Unit | null;
  /** Underground (spec 0112): off the grid and lifted until it digs up. */
  tunnel: Tunnel | null;
  /** Leaping from enemy to enemy (the Moonblade). */
  leapChain: LeapChain | null;
  /** How long its last tunnel took. */
  undergroundTicks: number;
  /** Caught once this fight already (never twice). */
  caught: boolean;
  /** Lifted out of reach until this tick after a catch: untouchable, idle, its timers paused. */
  liftedUntil: number;
  /** Who caught it: it lands beside them. */
  liftedBy: Unit | null;
  /**
   * No damage and no control effects from enemies until this tick: a lift (spec 0044) or a Paladin's last
   * stand (spec 0046). One check for both.
   */
  untouchableUntil: number;
  /** Martyr's Oath (spec 0046): health it lost taking blows for allies this fight, capped. */
  absorbed: number;
  /** Its last stand was used this fight. */
  lastStandUsed: boolean;
  /** The tick its last stand ends and the heal goes out, or -1. */
  standEndsAt: number;
  /** Fimbulwinter (spec 0049): the board row it chilled last, or null. */
  winterLastRow: number | null;
  /** Rose from a death (spec 0050): never rises again. */
  risen: boolean;
  /** The Bone Archer or Gravedigger that raised it, or null (for their caps). */
  riser: Unit | null;
  /** Down as a bone pile or phylactery until this tick (spec 0052), or -1; hits left to break it. */
  downUntil: number;
  downHits: number;
  /** Went down once this fight already (the next death is real). */
  downUsed: boolean;
  /** Ethereal (spec 0052): hidden from enemies until this tick. */
  etherealUntil: number;
  /** Soul Chains (spec 0137): the Lich who chained it, until when, and the share it takes of the others' hurt. */
  soulChain: {
    readonly by: Unit;
    readonly until: number;
    readonly sharePct: number;
    readonly raises?: UnitId | undefined;
  } | null;
  /** A duel (spec 0153): the one enemy it may attack, until when. */
  duel: { readonly foe: Unit; readonly until: number } | null;
  /** An act boss's skills (spec 0153), or null. */
  readonly boss: BossState | null;
  /** The tick of his latest Soul Chains cast: a new one lets the old chain go. */
  chainedAt: number;
  readyAt: number;
  busyUntil: number;
  /** Degrees: 0 faces +y (toward the player's side), 90 faces +x. Turning takes time. */
  facing: number;
  target: Unit | null;
  /** Sent at `to` by a `summonsOnly` rally on tick `at`: it walks there past nearer enemies until `until`. */
  rallied: { to: Unit; at: number; until: number } | null;
  stunUntil: number;
  taunt: { by: Unit; until: number } | null;
  /** Entangled until this tick: no moving. */
  rootUntil: number;
  /** Enemies it has killed this fight (spec 0166). */
  kills: number;
  /** The trap its root leaves under it when it ends (spec 0166), and who set it. */
  rootLeaves: { readonly by: Unit; readonly spec: RuneEffect; readonly depth: number } | null;
  /** Damage its thorns dealt since its last release (spec 0166, the Bramble Imp). */
  stored: number;
  /** Knives thrown this fight (spec 0166, the Knife Juggler's torches). */
  knives: number;
  /** Sprinting to a dash target; the ability's remaining steps run on arrival. */
  charge: Charge | null;
  /** Untargetable by enemies until this tick, or until it lands a basic attack. */
  stealthUntil: number;
  /** Turned to the other side (spec 0114): until this tick (null: until it dies), and the side it left. */
  /** `killer`: whoever kills it is charmed by `by` for `sec` (spec 0166). */
  charm: {
    until: number | null;
    readonly home: Team;
    readonly killer?: { readonly by: Unit; readonly sec: number };
  } | null;
  /** Has attacked, cast or taunted this battle: forest no longer hides it (spec 0036). */
  revealed: boolean;
  /** Hidden by forest right now (the last state sent as a `hidden` event). */
  covered: boolean;
  /** Created mid-battle (turrets): does not keep its team in the fight. */
  readonly summoned: boolean;
  statuses: StatusInst[];
  dots: Dot[];
  /** The shield wall count last reported to the view (spec 0116); -1 before the first. */
  wallShown: number;
  /** Ailment piles by element (spec 0055); always walked in `AILMENT_ELEMENTS` order. */
  piles: Partial<Record<AilmentElement, Pile>>;
  /** Travelling between cells until this tick (bleed hurts double, spec 0055). */
  travelUntil: number;
  regs: TriggerReg[];
  dmgDealt: number;
  dmgTaken: number;
  healing: number;
}

/** A boss's three skills for this fight (spec 0153), in the order they join. */
interface BossState {
  readonly skills: readonly BossSkill[];
  /** How many have joined: one from the start, one more at each health mark. */
  joined: number;
  /** Marks reached, whether or not their skills have joined yet; healing takes none back. */
  reached: number;
  /** The tick of each skill's next use; only read once it has joined. */
  readonly nextAt: number[];
  readonly used: boolean[];
}

/** Leaps still to come (the Moonblade). */
interface LeapChain {
  left: number;
  nextAt: number;
  readonly every: number;
  readonly seen: Set<BattleUid>;
  readonly steps: readonly EffectStep[];
  readonly depth: number;
}

interface Charge {
  readonly target: Unit;
  readonly until: number;
  steps: readonly EffectStep[];
  readonly pc: ProcCtx;
}

type RuneEffect = Extract<Effect, { type: 'rune' }>;

/** A rune on the ground (spec 0040). */
interface Rune {
  readonly id: number;
  readonly owner: Unit;
  readonly cell: Cell;
  readonly until: number;
  readonly spec: RuneEffect;
  readonly depth: number;
}

type TieEffect = Extract<Effect, { type: 'tie' }>;
type ZoneEffect = Extract<Effect, { type: 'zone' }>;

/** Enemies bound together (spec 0166, the Bramble Archer), and where each stood when last looked at. */
interface Tie {
  readonly owner: Unit;
  readonly spec: TieEffect;
  readonly at: Map<Unit, Cell>;
  until: number;
  readonly depth: number;
}

/** Ground that hurts (spec 0166): it pulses where it lies, or under the unit it follows. */
interface Zone {
  readonly owner: Unit;
  readonly on: Unit | null;
  readonly cell: Cell;
  readonly spec: ZoneEffect;
  /** With `once`: who already took it. */
  readonly seen: Set<Unit>;
  /** It lights the next cell at its next pulse (`spreads`). */
  leads: boolean;
  left: number;
  nextAt: number;
  readonly depth: number;
}

/** Damage waiting on a unit whose time is held (spec 0166). */
interface Hold {
  readonly by: Unit;
  readonly until: number;
  readonly spec: Extract<Effect, { type: 'hold' }>;
  readonly dealers: Set<Unit>;
  amount: number;
}

/** Beams turning around their owner (spec 0166), then resting on `on`. */
interface Sweep {
  readonly owner: Unit;
  readonly spec: Extract<Effect, { type: 'sweep' }>;
  /** Where they start, see `turnOf`. */
  readonly from: number;
  readonly since: number;
  readonly until: number;
  /** Who each beam has hit. */
  readonly seen: readonly Set<Unit>[];
  readonly depth: number;
  on: Unit | null;
  left: number;
  nextAt: number;
}

type ChasmEffect = Extract<Effect, { type: 'chasm' }>;

/** A wall of sand (spec 0114): enemy shots across it at its maker's allies hit the sand instead. */
interface SandWall {
  readonly id: number;
  readonly owner: Unit;
  readonly row: number;
  readonly x0: number;
  readonly x1: number;
  readonly until: number;
  readonly onBlock: readonly Effect[];
  readonly onFall: readonly Effect[];
  readonly depth: number;
}

/** A chasm in the ground (spec 0112). */
interface Chasm {
  readonly id: number;
  readonly owner: Unit;
  readonly cells: readonly Cell[];
  readonly until: number;
  readonly spec: ChasmEffect;
  readonly depth: number;
}

/** A unit on its way underground (spec 0112). */
interface Tunnel {
  readonly steps: readonly EffectStep[];
  readonly since: number;
  readonly stepTicks: number;
  nextStep: number;
  mark: Unit;
}

export interface ProcCtx {
  readonly cause: ProcCause;
  readonly eventSource?: Unit | null;
  readonly eventTarget?: Unit | null;
  readonly eventDamage?: number;
  readonly depth: number;
  /** The middle of the strike landing (spec 0112), for an outward push. */
  readonly blast?: Cell;
  /** Targets in the current step, for `split` amounts. */
  readonly share?: number;
  /** The cast this comes from (spec 0115): a hex lands once per enemy per cast. */
  readonly castId?: number;
  /** The hit was an `extraAttack` (spec 0166). */
  readonly extra?: boolean;
}

/** A hex pile at its cap, waiting to burst once the hit that capped it has resolved (spec 0115). */
interface HexBurst {
  readonly target: Unit;
  readonly hexer: Unit;
  /** The capping stacks came from a spread: this burst does not spread again. */
  readonly fromSpread: boolean;
}

/**
 * A blow landing on cells rather than on one unit (spec 0045): a shaped basic attack (a bolt's line, a
 * stone's splash) or a `strike` effect. The cells are fixed when it is fired; whoever stands in them
 * when it lands is hit. It lands even if its owner has died (the stone is in the air).
 */
interface Strike {
  readonly id: number;
  readonly owner: Unit;
  /** The enemy it was aimed at (a miss names it). */
  readonly aimed: Unit;
  /** The cell it was aimed at, fixed when fired: the centre of a splash. */
  readonly center: Cell;
  readonly cells: ReadonlySet<number>;
  readonly landTick: number;
  /** Marked on the ground (a strikeMarked event went out): its landing is announced too. */
  readonly marked: boolean;
  /** A basic attack (each enemy hit takes the attack's damage), or an ability's effects. */
  readonly effects: readonly Effect[] | 'attack';
  readonly depth: number;
  /** What the one it was aimed at takes if it got away (spec 0166). */
  readonly left?: readonly Effect[];
}

/** An off-board shooter's timer (spec 0104): its unit's 1 star stats plus its bonus. */
interface BatteryGun {
  readonly b: Battery;
  readonly def: UnitDef;
  readonly stats: Stats;
  /** Ticks between shots: one over the unit's attack rate. */
  readonly interval: number;
  readyAt: number;
}

/** A battery's arrow or stone in the air (spec 0104): an arrow names its target, a stone its cells. */
interface BatteryShot {
  readonly gun: BatteryGun;
  readonly target: Unit;
  readonly landTick: number;
  readonly amount: number;
  readonly splash?: {
    readonly center: Cell;
    readonly cells: ReadonlySet<number>;
    readonly edge: number;
    readonly radius: number;
  };
}

/** A bomb stuck to a unit (spec 0112). */
interface Bomb {
  readonly owner: Unit;
  readonly on: Unit;
  readonly at: number;
  readonly spec: Extract<Effect, { type: 'bomb' }>;
  readonly depth: number;
}

interface PendingHit {
  readonly at: number;
  readonly attacker: Unit;
  readonly target: Unit;
  readonly extra: boolean;
  /** A capture (spec 0127): the first attack after a piece move. */
  readonly capture?: boolean;
  /** A healer's swing at an ally. */
  readonly heals?: boolean;
}

const MAX_DEPTH = 3;

/** How much a buff changes, whichever way: to tell the stronger of two with the same id. */
const strength = (mods: StatMods | undefined): number =>
  [mods?.flat, mods?.pct].reduce(
    (n, part) => n + Object.values(part ?? {}).reduce((sum, v) => sum + Math.abs(v), 0),
    0,
  );

/** `x` with every number that differs by star settled at `level`. */
function atStar<T>(x: T, level: number): T {
  if (Array.isArray(x))
    return (
      x.length > 0 && x.every((v) => typeof v === 'number')
        ? atLevel(x, level)
        : x.map((v: unknown) => atStar(v, level))
    ) as T;
  if (typeof x !== 'object' || x === null) return x;
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, atStar(v, level)])) as T;
}

/** The Chess Court's moves (spec 0127): a knight's eight jumps, the four diagonals and the four straight lines. */
const KNIGHT_JUMPS: readonly (readonly [number, number])[] = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];
/** Every this many basic attacks, a member's hit is a capture (spec 0127). */
const CAPTURE_EVERY = 3;
const DIAGONALS: readonly (readonly [number, number])[] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const ORTHOGONALS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Control effects an untouchable unit shrugs off from enemies (spec 0046). */
const CONTROL: ReadonlySet<Effect['type']> = new Set([
  'stun',
  'root',
  'taunt',
  'knockback',
  'pull',
  'hurl',
  'sleep',
]);

export const cheb = (a: Cell, b: Cell): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Whether a unit carries a status or an ailment pile with this id (`targetHas`). */
const carries = (u: Unit, id: StatusId): boolean =>
  u.statuses.some((s) => s.id === id) || (u.piles[id as AilmentElement]?.stacks.length ?? 0) > 0;
/**
 * Which way (dx, dy) points, as quarter turns clockwise from straight up the board: 0 to 4. Even steps between the
 * axes, not true angles, so it needs no trigonometry and is the same on every machine.
 */
export const turnOf = (dx: number, dy: number): number => {
  const n = Math.abs(dx) + Math.abs(dy);
  if (n === 0) return 0;
  if (dx >= 0 && dy < 0) return dx / n;
  if (dx > 0) return 1 + dy / n;
  if (dy > 0) return 2 - dx / n;
  return 3 - dy / n;
};
/** Whether `c` lies on the straight way between `a` and `b`, neither of them (spec 0166, a tie). */
const between = (c: Cell, a: Cell, b: Cell): boolean => {
  const [x, y] = [b.x - a.x, b.y - a.y];
  const [px, py] = [c.x - a.x, c.y - a.y];
  const len = x * x + y * y;
  const along = px * x + py * y;
  const off = px * y - py * x;
  return along > 0 && along < len && 4 * off * off <= len;
};
const cellKey = (c: Cell): number => c.y * BOARD_W + c.x;
const inBounds = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H;

function stepNeedsTarget(step: EffectStep | undefined): boolean {
  if (!step) return false;
  const t = step.target;
  return (
    t.kind === 'currentTarget' || t.kind === 'line' || (t.kind === 'area' && t.center === 'currentTarget')
  );
}

export class Battle {
  readonly rng: Rng;
  readonly tps: number;
  readonly events: BattleEvent[] = [];
  /** Every unit's effective stats, at spawn and whenever they change (see `BattleResult.statLog`). */
  readonly statLog: StatSnapshot[] = [];
  private readonly loggedStats = new Map<BattleUid, Stats>();
  readonly units: Unit[] = [];
  /** The units with boss skills (spec 0153). */
  readonly bosses: Unit[] = [];
  /** Order stacks landed in (spec 0055). */
  private stackSeq = 0;
  /** Unrest per team (spec 0050): the active rule, and rises left this fight. */
  readonly rise: Record<Team, NonNullable<TraitThreshold['rise']> | null> = { player: null, enemy: null };
  readonly risesLeft: Record<Team, number> = { player: 0, enemy: 0 };
  /** The Coven's hex per team (spec 0115): the tier's rule and the trait whose members hex. */
  /**
   * Capped stacks a team's active trait tier sets (spec 0117, Bloodlust): by buff id, the cap and the at-cap
   * stats. Every grant of that buff to the team's units, from the trait or a unit, uses them.
   */
  readonly stackRule: Record<Team, Map<string, { maxStacks: number; atCap: StatMods | undefined }>> = {
    player: new Map(),
    enemy: new Map(),
  };
  readonly hexRule: Record<Team, { trait: string; rule: NonNullable<TraitThreshold['hex']> } | null> = {
    player: null,
    enemy: null,
  };
  /** Applause per team (spec 0119): the tier's rule, the trait whose members perform, and the meter. */
  readonly applauseRule: Record<Team, { trait: string; need: number } | null> = { player: null, enemy: null };
  readonly applause: Record<Team, number> = { player: 0, enemy: 0 };
  private castSeq = 0;
  /** `castId:uid` pairs already hexed, so a cast hexes each enemy once. */
  private readonly hexSeen = new Set<string>();
  private hexQueue: HexBurst[] = [];
  /** Summons placed later (spec 0115, Nine Lives): at this tick, if the owner still stands. */
  /** Steps that wait for their moment (spec 0166, the Winter Lord's second strike). */
  private laters: { at: number; owner: Unit; steps: readonly EffectStep[]; depth: number }[] = [];
  private laterSummons: { at: number; owner: Unit; e: Extract<Effect, { type: 'summon' }>; pc: ProcCtx }[] =
    [];

  /** Every boss of every act (spec 0049: a boss never shatters). */
  private bossCache: ReadonlySet<string> | null = null;
  get bossIds(): ReadonlySet<string> {
    this.bossCache ??= new Set(this.ctx.content.db.acts.flatMap((a) => a.bosses.map((b) => b.unit)));
    return this.bossCache;
  }
  private oathCache: Unit[] | null = null;
  /** Units with Martyr's Oath (spec 0046), found once: the oath check runs on every blow. */
  get oathBearers(): Unit[] {
    this.oathCache ??= this.units.filter((u) => u.def.passive?.oath !== undefined);
    return this.oathCache;
  }
  readonly grid = new Map<number, Unit>();
  pending: PendingHit[] = [];
  /** Strikes in the air (spec 0045): shaped shots and `strike` effects. */
  strikes: Strike[] = [];
  nextStrikeId = 1;
  /** Bombs ticking on units (spec 0112). */
  bombs: Bomb[] = [];
  /** Each team's faction cannon (spec 0112), and what a member's cast takes off its reload, in ticks. */
  readonly cannons: Record<
    Team,
    { readonly unit: Unit; readonly trait: string; readonly reload: number } | null
  > = {
    player: null,
    enemy: null,
  };
  /**
   * Each team's dragon egg (spec 0122): the egg, the dragon it hatches into and how much a member's cast
   * feeds it; `dragon` once it hatched.
   */
  readonly eggs: Record<
    Team,
    {
      readonly unit: Unit;
      readonly hatch: UnitId;
      readonly feed: number;
      readonly starPct: number;
      dragon: Unit | null;
    } | null
  > = {
    player: null,
    enemy: null,
  };
  /**
   * The Living Library (spec 0124): each team's ink faction (the trait with `ink.pages` active) and the page it
   * holds, the enemy skill the next member to cast also casts.
   */
  readonly ink: Record<
    Team,
    { readonly faction: string; page: AbilityDef | null; readonly power: number } | null
  > = {
    player: null,
    enemy: null,
  };
  /**
   * The Hourglass Monks (spec 0125): each team's rewind (the trait with `rewind` active): how far back it goes,
   * whether the enemies' mana goes back too, and whether it was spent this fight.
   */
  readonly rewind: Record<
    Team,
    { readonly faction: string; readonly sec: number; readonly enemyMana: boolean; used: boolean } | null
  > = {
    player: null,
    enemy: null,
  };
  /**
   * The Dreamwalkers (spec 0126): each team's Dream (the trait with `dream` active), and whether it is open now:
   * an enemy of that team sleeps, so its members are in the Dream with it.
   */
  readonly dream: Record<
    Team,
    {
      readonly faction: string;
      readonly openSleepSec: number;
      readonly openCount: number;
      readonly wakeStunSec: number;
      readonly vsSleepersPct: number;
    } | null
  > = {
    player: null,
    enemy: null,
  };
  readonly dreamOpen: Record<Team, boolean> = { player: false, enemy: false };
  /**
   * The Chess Court (spec 0127): each team's chess rule (the trait with `chess` active): the capture bonus, the
   * check stun, the royal bonus and whether the last king fell.
   */
  readonly chess: Record<
    Team,
    {
      readonly faction: string;
      readonly capturePct: number;
      readonly checkStunSec: number;
      readonly royalPct: number;
      fallen: boolean;
    } | null
  > = { player: null, enemy: null };
  /**
   * The Unlit (spec 0129): each team's veil rule (the trait with `veil` active): its faction and the bonus a
   * member's attack from stealth deals.
   */
  readonly veil: Record<Team, { readonly faction: string; readonly strikePct: number } | null> = {
    player: null,
    enemy: null,
  };
  /** Whether anyone fell asleep this fight: until then every unit is in the waking world (a fast path). */
  anySleep = false;
  tick = 0;
  nextUid = 1;
  traits: Record<Team, ActiveTrait[]> = { player: [], enemy: [] };
  /** teamOnce trait triggers already registered, keyed by team. */
  readonly teamOnceTaken = new Set<string>();
  /** Who leads the player's side (spec 0163). */
  readonly warlord: WarlordDef | undefined;
  /** Runes on the ground (spec 0040), oldest first. */
  runes: Rune[] = [];
  /** Ties between enemies, and ground that hurts (spec 0166). */
  ties: Tie[] = [];
  zones: Zone[] = [];
  sweeps: Sweep[] = [];
  /** Offered summons that rise again (spec 0166, the Charnel Pontiff). */
  returns: { readonly at: number; readonly unit: Unit; readonly cell: Cell }[] = [];
  /** The first of each team to die (spec 0166, the Storyteller). */
  readonly firstFallen: Record<Team, Unit | null> = { player: null, enemy: null };
  /** Enemies the owner killed since the steps running now began (`gainMana.perKill`). */
  stepKills = 0;
  /** Someone's time is or was held this fight: only then does a blow look for a holder. */
  anyHold = false;
  /** Held damage is landing: none of it is held again. */
  releasing = false;
  /** How far back a skill of someone here reaches (spec 0166, `restore`). */
  restoreSec = 0;
  nextRune = 1;
  /** Chasms open now (spec 0112), and the cells they cover. */
  chasms: Chasm[] = [];
  nextChasm = 1;
  walls: SandWall[] = [];
  chasmCells = new Set<number>();
  /** The step before the one running killed one of its targets (spec 0052, Devour). */
  prevKilled = false;
  /** How many targets the previous step had (spec 0117, Bellow's shield). */
  prevCount = 0;

  /** The battlefield (spec 0036); undefined is open ground. */
  readonly terrain: TerrainGrid | undefined;

  /** A siege's wall fight (spec 0104): the seam between rows HALF - 1 and HALF is a wall, open at ladders. */
  readonly wall: boolean;
  readonly ladders: ReadonlySet<number>;
  /** Who is on each ladder, and the tick they reach the top: one climber at a time. */
  readonly onLadder = new Map<number, { readonly uid: BattleUid; readonly until: number }>();
  /** The wall's towers and catapult (spec 0104), and their shots in the air. */
  readonly guns: BatteryGun[] = [];
  batteryShots: BatteryShot[] = [];

  /** The god factions (spec 0173). */
  readonly gods: Gods;

  constructor(
    readonly input: BattleInput,
    readonly ctx: GameCtx,
  ) {
    this.gods = new Gods(this);
    this.wall = input.siege?.stage === 'wall';
    this.ladders = new Set(this.wall ? (input.siege?.ladders ?? []) : []);
    this.terrain = input.terrain;
    this.warlord = input.warlord === undefined ? undefined : warlordDef(ctx.config, input.warlord);
    this.rng = createRng(input.seed);
    this.tps = ctx.config.battle.ticksPerSecond;
    for (const b of this.wall ? (input.siege?.batteries ?? []) : []) {
      const def = ctx.content.db.units[b.unit];
      if (!def) throw new Error(`Unknown battery unit: ${b.unit}`);
      const stats = applyMods(baseStats(ctx.config, def), b.bonus ? [b.bonus] : [], false);
      if (stats.attackSpeed <= 0) continue;
      const interval = Math.max(
        1,
        Math.round(this.tps / (stats.attackSpeed * ctx.config.battle.attackTempo)),
      );
      this.guns.push({ b, def, stats, interval, readyAt: interval });
    }
  }

  terrainAt(x: number, y: number): TerrainKind {
    return terrainAt(this.terrain, x, y);
  }

  /** River, rock or an open chasm: no unit can come to stand there. */
  blocked(x: number, y: number): boolean {
    if (this.chasmCells.has(y * BOARD_W + x)) return true;
    return this.terrain !== undefined && blocksWalk(this.terrainAt(x, y));
  }

  /** Whether the line from `a` to `b` crosses the siege wall (spec 0104): one on the wall walk, one below. */
  crossesWall(a: Cell, b: Cell): boolean {
    return this.wall && a.y < HALF !== b.y < HALF;
  }

  /**
   * Whether `b` is within `range` of `a` (spec 0104): Chebyshev distance, except that a reach of 1 never
   * reaches over the siege wall. The one reach rule for pathing, attacks, targets and charges.
   */
  within(a: Cell, b: Cell, range: number): boolean {
    return cheb(a, b) <= range && !(range < 2 && this.crossesWall(a, b));
  }

  /** The ladder at column `x` is taken: a living climber has not reached the top yet. */
  ladderBusy(x: number): boolean {
    const c = this.onLadder.get(x);
    if (!c || this.tick >= c.until) return false;
    return this.units.some((o) => o.uid === c.uid && o.alive);
  }

  /** A climb up the wall (spec 0104): a player unit's straight step up at a ladder column. */
  isClimb(u: Unit, from: Cell, to: Cell): boolean {
    return (
      this.wall &&
      u.team === 'player' &&
      from.y === HALF &&
      to.y === HALF - 1 &&
      from.x === to.x &&
      this.ladders.has(from.x)
    );
  }

  /**
   * Where a climber lands (spec 0104, AC-8): the ladder's top, else the nearest free cell of the wall walk
   * (nearest first, then the lower row, then the lower column). Null when the wall walk is full.
   */
  landingFor(top: Cell): Cell | null {
    if (!this.grid.has(cellKey(top))) return top;
    let best: Cell | null = null;
    let bestD = Infinity;
    for (let y = HALF - 1; y >= 0; y--)
      for (let x = 0; x < BOARD_W; x++) {
        if (this.grid.has(y * BOARD_W + x) || this.blocked(x, y)) continue;
        const d = cheb(top, { x, y });
        if (d < bestD || (d === bestD && best && (y < best.y || (y === best.y && x < best.x)))) {
          best = { x, y };
          bestD = d;
        }
      }
    return best;
  }

  /** A free cell somewhere on the wall walk (spec 0104): a climber has somewhere to land. */
  wallWalkHasRoom(): boolean {
    for (let y = 0; y < HALF; y++)
      for (let x = 0; x < BOARD_W; x++)
        if (!this.grid.has(y * BOARD_W + x) && !this.blocked(x, y)) return true;
    return false;
  }

  /** A cell a summon or a risen unit may appear on: on the wall fight, the same side as `near`. */
  sameSide(near: Cell, x: number, y: number): boolean {
    return !this.crossesWall(near, { x, y });
  }

  /** Forest hides a unit until it first attacks, casts or taunts (spec 0036). Sends `hidden` on change. */
  updateCover(u: Unit): void {
    const covered = u.alive && !u.revealed && this.terrainAt(u.cell.x, u.cell.y) === 'forest';
    if (covered === u.covered) return;
    u.covered = covered;
    this.emit({ type: 'hidden', tick: this.tick, uid: u.uid, hidden: covered });
  }

  /** It attacked, cast or taunted: forest hides it no more this battle. */
  reveal(u: Unit): void {
    if (u.revealed) return;
    u.revealed = true;
    this.updateCover(u);
  }

  sec(s: number): number {
    return Math.max(1, Math.round(s * this.tps));
  }

  emit(e: BattleEvent): void {
    this.events.push(e);
  }

  // ---------- act bosses (spec 0153) ----------

  /** How long a stun, sleep, root or silence of `ticks` lasts on `u`: shorter on a boss. */
  controlTicks(u: Unit, ticks: number): number {
    return this.bossIds.has(u.def.id)
      ? Math.max(1, Math.round(ticks * this.ctx.config.battle.bossDebuffMult))
      : ticks;
  }

  /** An act boss is never moved or taunted by its enemies (2026-12-28). */
  unmoved(u: Unit): boolean {
    return this.bossIds.has(u.def.id);
  }

  /** What an enemy's `spec` does to a boss: its stat cuts `bossDebuffMult` times as strong, its rules as short. */
  onBoss(spec: BuffSpec, level: number): BuffSpec {
    const k = this.ctx.config.battle.bossDebuffMult;
    const rule = spec.shortSight || spec.healsCaster;
    return {
      ...spec,
      ...(spec.stats ? { stats: scaleMods(spec.stats, k) } : {}),
      ...(spec.atCap ? { atCap: scaleMods(spec.atCap, k) } : {}),
      ...(rule && spec.durationSec !== undefined
        ? { durationSec: atLevel(spec.durationSec, level) * k }
        : {}),
    };
  }

  /** The boss's three skills: the setup's, else the first three of its five. Null for everyone else. */
  bossState(def: UnitDef, picked: readonly string[] | undefined): BossState | null {
    const all = def.bossSkills;
    if (!all) return null;
    const marks = this.ctx.config.battle.bossPhasesPct.length;
    const skills = picked
      ? picked.map((id) => {
          const k = all.find((x) => x.id === id);
          if (!k) throw new Error(`battle: ${def.id} has no skill ${id}`);
          return k;
        })
      : all.slice(0, marks + 1);
    return {
      skills,
      joined: 1,
      reached: 0,
      nextAt: skills.map(() => this.tick + this.sec(this.ctx.config.battle.bossFirstUseSec)),
      used: skills.map(() => false),
    };
  }

  /** The marks the boss has reached, those whose skill has yet to join included. */
  marksReached(u: Unit, b: BossState): number {
    b.reached = Math.max(b.reached, b.joined - 1);
    while (b.reached < b.skills.length - 1 && u.hp <= this.markAt(u, b.reached)) b.reached++;
    return b.reached;
  }

  /** The health of a boss's mark `i`. */
  markAt(u: Unit, i: number): number {
    return Math.ceil(((this.ctx.config.battle.bossPhasesPct[i] ?? 0) * this.maxHp(u)) / 100);
  }

  /**
   * The health a blow can't take `u` under: a boss's next mark not yet reached. Past the last one, 1 while a
   * skill it reached has yet to join, so no string of blows in one action ends it before its last skill.
   */
  holdsAt(u: Unit): number {
    const b = u.boss;
    if (!b) return 0;
    const n = this.marksReached(u, b);
    if (n < b.skills.length - 1) return this.markAt(u, n);
    return n > b.joined - 1 ? 1 : 0;
  }

  /**
   * Every boss that reached a mark gains its next skill and uses it at once, stunned or silenced or not,
   * though it healed since. Called between actions, never inside one: every blow of it resolves first.
   */
  startPhases(): void {
    for (const u of this.bosses)
      while (
        u.alive &&
        u.hp > 0 &&
        u.boss &&
        !this.lifted(u) &&
        this.marksReached(u, u.boss) >= u.boss.joined
      )
        this.useSkill(u, u.boss, u.boss.joined++);
  }

  /** The skills due now. A silence holds back a repeat until it ends; nothing else does. */
  runSkills(u: Unit, b: BossState): void {
    for (let i = 0; i < b.joined && u.alive; i++) {
      if (this.tick < (b.nextAt[i] ?? 0)) continue;
      if (b.used[i] && this.tick < u.silenceUntil) continue;
      this.useSkill(u, b, i);
    }
  }

  useSkill(u: Unit, b: BossState, i: number): void {
    const k = b.skills[i];
    if (!k) return;
    const joined = !b.used[i];
    b.used[i] = true;
    b.nextAt[i] = this.tick + this.sec(k.everySec);
    // Between targets: a skill aimed at one picks the next now.
    if (!u.target || !u.target.alive || u.target.team === u.team) u.target = this.pickTarget(u);
    const pc: ProcCtx = { cause: 'ability', depth: 0, castId: this.castSeq++ };
    const first = k.steps[0];
    const firstTargets = first ? this.select(u, first.target, pc, []) : [];
    const targets = firstTargets.map((x) => x.uid);
    this.emit({ type: 'bossSkill', tick: this.tick, uid: u.uid, skill: k.id, joined, targets });
    this.reveal(u);
    this.runSteps(u, k.steps, pc, firstTargets);
    this.burstHexes();
    this.gods.judge(u);
  }

  /** Whether a duel may pick `u`: a fighter of its own, never a boss, a statue or anything summoned. */
  duellable(u: Unit): boolean {
    return (
      u.alive && !u.summoned && u.stats.hitsToBreak <= 0 && !this.bossIds.has(u.def.id) && !this.isEgg(u)
    );
  }

  /** Owner and target can only attack each other for `sec` seconds; either's older duel ends. */
  startDuel(owner: Unit, target: Unit, sec: number): void {
    if (!owner.alive || owner.team === target.team || !this.duellable(target)) return;
    this.endDuel(owner);
    this.endDuel(target);
    const until = this.tick + this.sec(sec);
    this.reveal(owner);
    for (const [a, foe] of [
      [owner, target],
      [target, owner],
    ] as const) {
      a.duel = { foe, until };
      a.charge = null;
      if (a.def.targeting !== 'allies') a.target = foe;
      this.emit({
        type: 'statusApplied',
        tick: this.tick,
        uid: a.uid,
        status: 'duel',
        untilTick: until,
        source: owner.uid,
      });
    }
  }

  /** The duel `u` is in ends, for both. */
  endDuel(u: Unit): void {
    const d = u.duel;
    if (!d) return;
    for (const a of [u, d.foe]) {
      if (a.duel?.foe !== (a === u ? d.foe : u)) continue;
      a.duel = null;
      if (a.alive) this.emit({ type: 'statusEnded', tick: this.tick, uid: a.uid, status: 'duel' });
    }
  }

  duelStands(d: NonNullable<Unit['duel']>, u: Unit): boolean {
    return this.tick < d.until && u.alive && d.foe.alive && d.foe.team !== u.team;
  }

  /** Who `u` must fight: its living duel foe. A healer goes on healing. */
  duelFoe(u: Unit): Unit | null {
    const d = u.duel;
    if (!d || u.def.targeting === 'allies') return null;
    return this.duelStands(d, u) ? d.foe : null;
  }

  // ---------- setup ----------

  spawn(): void {
    const ix = this.ctx.content;
    const teams: Record<Team, readonly BattleUnitSetup[]> = {
      player: this.input.player,
      enemy: this.input.enemy,
    };
    const traits = {
      player: withGods(
        ix,
        teamTraits(
          ix,
          teams.player.map((s) => s.def),
          this.warlord?.traits,
        ),
        teams.player.map((s) => s.god),
      ),
      enemy: withGods(
        ix,
        teamTraits(
          ix,
          teams.enemy.map((s) => s.def),
        ),
        teams.enemy.map((s) => s.god),
      ),
    };
    this.traits = traits;
    // Unrest (spec 0050): how many of each team rise this fight, from the highest tier met.
    for (const team of ['player', 'enemy'] as const)
      for (const a of traits[team]) {
        const rise = a.level >= 0 ? ix.db.traits[a.trait]?.thresholds[a.level]?.rise : undefined;
        if (rise) {
          this.rise[team] = rise;
          this.risesLeft[team] = rise.count;
        }
        // The hex (spec 0115): only the tier met, so an even Coven count hexes nothing.
        const hex = a.level >= 0 ? ix.db.traits[a.trait]?.thresholds[a.level]?.hex : undefined;
        if (hex) this.hexRule[team] = { trait: a.trait, rule: hex };
        const clap = a.level >= 0 ? ix.db.traits[a.trait]?.thresholds[a.level]?.applause : undefined;
        if (clap) this.applauseRule[team] = { trait: a.trait, need: clap.need };
        const th = a.level >= 0 ? ix.db.traits[a.trait]?.thresholds[a.level] : undefined;
        for (const te of [...(th?.triggers ?? []), ...(th?.memberTriggers ?? [])])
          for (const step of te.steps)
            for (const e of step.effects)
              if (e.type === 'buff' && e.buff.maxStacks !== undefined)
                this.stackRule[team].set(e.buff.id, { maxStacks: e.buff.maxStacks, atCap: e.buff.atCap });
      }
    // Interleave uids so neither side always acts first within a tick.
    const order: { team: Team; setup: BattleUnitSetup; index: number }[] = [];
    const n = Math.max(teams.player.length, teams.enemy.length);
    for (let i = 0; i < n; i++) {
      const p = teams.player[i];
      const e = teams.enemy[i];
      if (p) order.push({ team: 'player', setup: p, index: i });
      if (e) order.push({ team: 'enemy', setup: e, index: i });
    }
    for (const { team, setup, index } of order) {
      if (
        !inBounds(setup.cell.x, setup.cell.y) ||
        this.grid.has(cellKey(setup.cell)) ||
        this.blocked(setup.cell.x, setup.cell.y)
      )
        throw new Error(`battle: bad or duplicate cell for ${setup.def}`);
      this.makeUnit(team, setup, false, index);
    }
    for (const team of ['player', 'enemy'] as const) this.placeCannon(team);
    for (const team of ['player', 'enemy'] as const) this.placeEgg(team);
    for (const team of ['player', 'enemy'] as const) this.armMirrors(team);
    for (const team of ['player', 'enemy'] as const) this.openInk(team);
    for (const team of ['player', 'enemy'] as const) this.armRewind(team);
    for (const team of ['player', 'enemy'] as const) this.armDream(team);
    for (const team of ['player', 'enemy'] as const) this.openDream(team);
    for (const team of ['player', 'enemy'] as const) this.armChess(team);
    for (const team of ['player', 'enemy'] as const) this.armVeil(team);
    for (const team of ['player', 'enemy'] as const)
      this.emit({
        type: 'traitsActive',
        tick: 0,
        team,
        traits: traits[team].map((t) => ({ trait: t.trait, count: t.count, level: t.level })),
      });
    this.gods.start();
  }

  /** The faction cannon (spec 0112): on the cell asked for, else the free cell of the half nearest it. */
  placeCannon(team: Team): void {
    for (const a of this.traits[team]) {
      const spec =
        a.level >= 0 ? this.ctx.content.db.traits[a.trait]?.thresholds[a.level]?.cannon : undefined;
      if (!spec) continue;
      const cell = cannonSpot(team, team === 'player' ? this.input.cannon : undefined, (x, y) =>
        Boolean(this.grid.has(y * BOARD_W + x) || !placeable(this.terrainAt(x, y))),
      );
      if (!cell) return;
      const pct = atLevel(spec.starPct ?? 0, this.memberStars(team, a.trait));
      const bonus: StatMods = { pct: { maxHp: pct, attackDamage: pct } };
      const unit = this.makeUnit(team, { def: spec.unit, items: [], cell, bonus }, true);
      const reload = spec.reloadSec ? this.sec(spec.reloadSec) : 0;
      this.cannons[team] = { unit, trait: a.trait, reload };
      return;
    }
  }

  /** The most stars any of a team's members of `trait` has: what its cannon or dragon grows by. */
  memberStars(team: Team, trait: string): number {
    const members = this.units.filter(
      (u) => u.team === team && u.def.faction === trait && u.def.pool !== 'summon',
    );
    return Math.max(1, ...members.map((u) => u.level));
  }

  /** The dragon egg (spec 0122): on the free cell of the team's half nearest the middle of its back row. */
  placeEgg(team: Team): void {
    for (const a of this.traits[team]) {
      const spec = a.level >= 0 ? this.ctx.content.db.traits[a.trait]?.thresholds[a.level]?.egg : undefined;
      if (!spec) continue;
      const cell = cannonSpot(team, undefined, (x, y) =>
        Boolean(this.grid.has(y * BOARD_W + x) || !placeable(this.terrainAt(x, y))),
      );
      if (!cell) return;
      const unit = this.makeUnit(team, { def: spec.unit, items: [], cell }, true);
      const starPct = atLevel(spec.starPct ?? 0, this.memberStars(team, a.trait));
      this.eggs[team] = { unit, hatch: spec.hatch, feed: spec.feed, starPct, dragon: null };
      return;
    }
  }

  /** The Mirror Order (spec 0123): each member of a team with the trait starts with its mirrors. */
  armMirrors(team: Team): void {
    for (const a of this.traits[team]) {
      const spec =
        a.level >= 0 ? this.ctx.content.db.traits[a.trait]?.thresholds[a.level]?.mirror : undefined;
      if (!spec) continue;
      for (const u of this.units)
        if (u.team === team && u.alive && u.def.faction === a.trait) {
          if (spec.copy) u.copyCasts = true;
          u.mirrorPct = spec.pct ?? 100;
          this.addMirrors(u, spec.charges);
        }
    }
  }

  /** The Living Library (spec 0124): a team whose ink trait copies pages starts with an empty one. */
  openInk(team: Team): void {
    for (const a of this.traits[team]) {
      const spec = a.level >= 0 ? this.ctx.content.db.traits[a.trait]?.thresholds[a.level]?.ink : undefined;
      if (spec?.pages) this.ink[team] = { faction: a.trait, page: null, power: (spec.pagePct ?? 100) / 100 };
    }
  }

  /**
   * A member of an ink team just cast `ability` (spec 0124): it casts the page it found, if any, then copies the
   * skill of the first enemy its own skill aimed at (else its current target) as the next page.
   */
  turnPage(u: Unit, targets: readonly Unit[]): void {
    const ink = this.ink[u.team];
    if (!ink || u.def.faction !== ink.faction || u.def.pool === 'summon') return;
    const page = ink.page;
    ink.page = null;
    if (page && u.alive) {
      const pc: ProcCtx = { cause: 'ability', depth: 0, castId: this.castSeq++ };
      const first = page.steps[0];
      const firstTargets = first ? this.select(u, first.target, pc, []) : [];
      this.emit({
        type: 'abilityCast',
        tick: this.tick,
        uid: u.uid,
        ability: page.id,
        targets: firstTargets.map((x) => x.uid),
        echo: true,
      });
      this.runSteps(u, page.steps, pc, firstTargets);
      this.burstHexes();
    }
    const foe =
      targets.find((x) => x.team !== u.team) ?? (u.target && u.target.team !== u.team ? u.target : undefined);
    if (
      foe &&
      foe.stats.maxMana > 0 &&
      foe.ability.steps.length > 0 &&
      foe.ability.everyAttacks === undefined
    )
      ink.page = weaker(foe.ability, ink.power);
  }

  /** The Hourglass Monks (spec 0125): a team whose trait rewinds keeps a clock for it, unspent. */
  armRewind(team: Team): void {
    for (const a of this.traits[team]) {
      const spec =
        a.level >= 0 ? this.ctx.content.db.traits[a.trait]?.thresholds[a.level]?.rewind : undefined;
      if (spec)
        this.rewind[team] = {
          faction: a.trait,
          sec: spec.sec,
          enemyMana: spec.enemyMana === true,
          used: false,
        };
    }
  }

  /**
   * Every half second while a team can rewind (spec 0125): each living unit's place, health and mana, kept as far
   * back as the longest rewind and half a second more.
   */
  notePast(): void {
    const half = Math.max(1, Math.round(this.tps / 2));
    if (this.tick % half !== 0) return;
    const keep = Math.max(this.rewind.player?.sec ?? 0, this.rewind.enemy?.sec ?? 0, this.restoreSec);
    if (keep <= 0) return;
    const oldest = this.tick - this.sec(keep + 0.5);
    for (const u of this.units) {
      if (!u.alive) continue;
      u.past.push({ tick: this.tick, hp: u.hp, mana: u.mana, cell: { x: u.cell.x, y: u.cell.y } });
      while (u.past.length > 0 && (u.past[0]?.tick ?? 0) < oldest) u.past.shift();
    }
  }

  /** What `u` was `sec` seconds ago (spec 0125): the newest note at or before then, else its oldest. */
  pastOf(u: Unit, sec: number): Unit['past'][number] | undefined {
    const at = this.tick - this.sec(sec);
    let best: Unit['past'][number] | undefined;
    for (const p of u.past) if (p.tick <= at) best = p;
    return best ?? u.past[0];
  }

  /**
   * Rewind (spec 0125): `dying`, a member of a team whose rewind is unspent, would die. Every living member (and
   * `dying`) goes back `sec` seconds: to the cell it stood on, if free, its mana then, and its health then (never
   * less than it has now; `dying` gets its health then outright). Their ailments end. With `enemyMana`, every
   * enemy's mana goes back too, never up. Returns whether `dying` stands again.
   */
  turnBack(dying: Unit): boolean {
    const r = this.rewind[dying.team];
    if (!r || r.used || dying.def.faction !== r.faction || dying.summoned) return false;
    const then = this.pastOf(dying, r.sec);
    if (!then || then.hp <= 0) return false;
    r.used = true;
    const t = this.tick;
    const until = t + this.sec(0.6);
    const members = this.units
      .filter(
        (m) => (m.alive || m === dying) && m.team === dying.team && m.def.faction === r.faction && !m.tunnel,
      )
      .sort((a, b) => a.uid - b.uid);
    for (const m of members) {
      const p = this.pastOf(m, r.sec);
      if (!p) continue;
      if (m === dying) m.hp = Math.min(this.maxHp(m), Math.max(1, Math.round(p.hp)));
      else if (p.hp > m.hp) {
        const gain = Math.min(this.maxHp(m), Math.round(p.hp)) - m.hp;
        m.hp += gain;
        this.emit({ type: 'heal', tick: t, source: dying.uid, target: m.uid, amount: gain, hp: m.hp });
      }
      if (m.mana !== p.mana) {
        m.mana = Math.min(m.stats.maxMana, p.mana);
        this.emit({ type: 'mana', tick: t, uid: m.uid, mana: m.mana });
      }
      for (const d of m.dots) this.emit({ type: 'statusEnded', tick: t, uid: m.uid, status: d.id });
      m.dots = [];
      if (this.clearPiles(m)) this.recompute(m);
      const home = this.grid.get(cellKey(p.cell));
      if (
        (p.cell.x !== m.cell.x || p.cell.y !== m.cell.y) &&
        (home === undefined || !home.alive) &&
        !this.blocked(p.cell.x, p.cell.y)
      )
        this.hop(m, { x: p.cell.x, y: p.cell.y });
      this.emit({
        type: 'statusApplied',
        tick: t,
        uid: m.uid,
        status: 'rewind',
        untilTick: until,
        source: dying.uid,
      });
    }
    if (r.enemyMana)
      for (const o of this.units) {
        if (!o.alive || o.team === dying.team) continue;
        const p = this.pastOf(o, r.sec);
        if (!p || p.mana >= o.mana) continue;
        o.mana = p.mana;
        this.emit({ type: 'mana', tick: t, uid: o.uid, mana: o.mana });
      }
    return dying.hp > 0;
  }

  // ---------- the Dream (spec 0126) ----------

  /** The Dreamwalkers (spec 0126): a team whose trait has `dream` keeps its Dream, shut until an enemy sleeps. */
  armDream(team: Team): void {
    for (const a of this.traits[team]) {
      const spec = a.level >= 0 ? this.ctx.content.db.traits[a.trait]?.thresholds[a.level]?.dream : undefined;
      if (spec)
        this.dream[team] = {
          faction: a.trait,
          openSleepSec: spec.openSleepSec,
          openCount: spec.openCount,
          wakeStunSec: spec.wakeStunSec ?? 0,
          vsSleepersPct: spec.vsSleepersPct ?? 0,
        };
    }
  }

  /** The Chess Court (spec 0127): the team's chess rule, from the tier met. */
  armChess(team: Team): void {
    for (const a of this.traits[team]) {
      const spec = a.level >= 0 ? this.ctx.content.db.traits[a.trait]?.thresholds[a.level]?.chess : undefined;
      if (spec)
        this.chess[team] = {
          faction: a.trait,
          capturePct: spec.capturePct,
          checkStunSec: spec.checkStunSec ?? 0,
          royalPct: spec.royalPct ?? 0,
          fallen: false,
        };
    }
    // The opening move: every member's first hit of the fight is a capture.
    const c = this.chess[team];
    if (c) for (const u of this.units) if (u.team === team && u.def.faction === c.faction) u.capture = true;
  }

  /** The Unlit (spec 0129): the team's veil rule, from the tier met. */
  armVeil(team: Team): void {
    for (const a of this.traits[team]) {
      const spec = a.level >= 0 ? this.ctx.content.db.traits[a.trait]?.thresholds[a.level]?.veil : undefined;
      if (spec) this.veil[team] = { faction: a.trait, strikePct: spec.strikePct };
    }
  }

  /** Lit by a candle (spec 0166): attacking it doesn't end the attacker's stealth. */
  candlelit(u: Unit): boolean {
    return u.statuses.some((s) => s.spec?.keepsStealth);
  }

  /** A silenced unit whose mana is full loses it all, and pays for it (spec 0166, Vespera). */
  chokeTick(u: Unit, c: NonNullable<Unit['choke']>): void {
    if (this.tick >= u.silenceUntil) u.choke = null;
    else if (u.alive && u.stats.maxMana > 0 && u.mana >= u.stats.maxMana) {
      this.setMana(u, 0);
      this.runSteps(c.by, c.steps, { cause: 'trait', eventTarget: u, depth: 1 });
    }
  }

  /** The nearest enemy of `u` that swallows the skill it is casting (spec 0166), if any: it is used up. */
  swallowed(u: Unit): boolean {
    let by: Unit | null = null;
    for (const o of this.units) {
      if (!o.alive || o.team === u.team || !o.swallow || this.tick >= o.swallow.until) continue;
      const d = cheb(o.cell, u.cell);
      if (d <= o.swallow.radius && (!by || d < cheb(by.cell, u.cell))) by = o;
    }
    const eaten = by?.swallow;
    if (!by || !eaten) return false;
    by.swallow = null;
    this.emit({ type: 'statusEnded', tick: this.tick, uid: by.uid, status: 'swallow' });
    this.runSteps(by, eaten.steps, { cause: 'trait', eventSource: u, depth: 1 });
    return true;
  }

  /** The bonus a team's veil rule gives an attack from stealth by `u` (spec 0129). */
  veilMult(u: Unit): number {
    const v = this.veil[u.team];
    return v && v.faction === u.def.faction ? 1 + v.strikePct / 100 : 1;
  }

  /**
   * A piece move (spec 0127): a member of a team with the chess rule moves as its piece, in the time of one step,
   * when that brings it closer to reach than a step would (a pawn: when a step ahead brings it closer at all). A
   * knight leaps in an L over anyone; a bishop, a rook and a queen slide until a unit, the edge or rough ground
   * stops them. Never in a siege, underground or in a charge. Its next basic attack is a capture.
   */
  pieceMove(u: Unit, goal: Unit | undefined, speedMult: number, reach: number): boolean {
    const kind = u.piece;
    if (!kind || kind === 'king' || !this.chess[u.team] || u.charge || u.tunnel || this.wall) return false;
    const foes = goal ? [goal] : this.units.filter((o) => o.alive && o.team !== u.team);
    if (foes.length === 0) return false;
    const range = goal ? reach : u.stats.range;
    const need = (c: Cell): number => {
      let best = Infinity;
      for (const e of foes) best = Math.min(best, Math.max(0, cheb(c, e.cell) - range));
      return best;
    };
    const here = need(u.cell);
    if (here <= 0) return false;
    const open = (x: number, y: number): boolean =>
      inBounds(x, y) && !this.grid.has(cellKey({ x, y })) && !this.blocked(x, y);
    const cands: Cell[] = [];
    const { x, y } = u.cell;
    if (kind === 'pawn') {
      const f = u.team === 'player' ? -1 : 1;
      for (const dx of [0, -1, 1]) if (open(x + dx, y + f)) cands.push({ x: x + dx, y: y + f });
    } else if (kind === 'knight') {
      for (const [dx, dy] of KNIGHT_JUMPS) if (open(x + dx, y + dy)) cands.push({ x: x + dx, y: y + dy });
    } else {
      const rays =
        kind === 'bishop' ? DIAGONALS : kind === 'rook' ? ORTHOGONALS : [...DIAGONALS, ...ORTHOGONALS];
      for (const [dx, dy] of rays)
        for (let i = 1; open(x + dx * i, y + dy * i); i++) {
          // Rough ground stops a slide (spec 0036): mud ends it on that cell.
          cands.push({ x: x + dx * i, y: y + dy * i });
          if (this.terrainAt(x + dx * i, y + dy * i) === 'mud') break;
        }
    }
    let to: Cell | null = null;
    let toNeed = Infinity;
    for (const c of cands) {
      const n = need(c);
      if (n < toNeed || (n === toNeed && to !== null && cheb(u.cell, c) < cheb(u.cell, to))) {
        to = c;
        toNeed = n;
      }
    }
    if (!to || toNeed >= here - (kind === 'pawn' ? 0 : 1)) return false;
    const from = u.cell;
    this.grid.delete(cellKey(from));
    u.cell = to;
    this.grid.set(cellKey(to), u);
    u.facing = facingTo(from, to);
    const dur = Math.max(1, Math.round(this.tps / Math.max(0.1, u.stats.moveSpeed * speedMult)));
    u.busyUntil = this.tick + dur;
    this.emit({
      type: 'unitMoved',
      tick: this.tick,
      uid: u.uid,
      from,
      to,
      arriveTick: this.tick + dur,
      ...(kind === 'knight' ? { leap: true } : {}),
    });
    this.updateCover(u);
    this.moved(u, this.tick + dur);
    this.entered(u, [to]);
    u.capture = true;
    return true;
  }

  /** A member of a team with the chess rule (spec 0127). */
  isMember(u: Unit): boolean {
    const c = this.chess[u.team];
    return c !== null && u.def.faction === c.faction;
  }

  /** Promotion (spec 0127): a pawn on the enemy's back row becomes a queen, bigger and with the health it gains. */
  promote(u: Unit): void {
    const pct = u.def.passive?.piece?.promotePct;
    if (u.piece !== 'pawn' || !pct || !u.alive) return;
    if (u.cell.y !== (u.team === 'player' ? 0 : BOARD_H - 1)) return;
    u.piece = 'queen';
    const before = this.maxHp(u);
    u.permMods.push({ pct: { maxHp: pct, attackDamage: pct } });
    this.recompute(u);
    u.hp = Math.min(this.maxHp(u), u.hp + Math.max(0, this.maxHp(u) - before));
    this.callPawn(u);
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: u.uid,
      status: 'promoted',
      untilTick: -1,
      source: u.uid,
    });
  }

  /** The Iron Pawn's promotion (spec 0166) calls a new pawn to his own back row. */
  callPawn(u: Unit): void {
    const def = u.def.passive?.piece?.promoteCalls;
    const at = def ? this.freeNear({ x: u.cell.x, y: u.team === 'player' ? BOARD_H - 1 : 0 }) : null;
    if (!def || !at) return;
    const s = this.makeUnit(u.team, { def, items: [], cell: at }, true);
    this.fire(s, 'onBattleStart', { cause: 'item', depth: 1 });
  }

  /** Checkmate (spec 0127): the team's last king fell, and its members lose the royal bonus. */
  kingFell(u: Unit): void {
    const c = this.chess[u.team];
    if (!c || c.fallen || c.royalPct <= 0 || u.def.passive?.piece?.kind !== 'king') return;
    if (
      this.units.some((o) => o.alive && o !== u && o.team === u.team && o.def.passive?.piece?.kind === 'king')
    )
      return;
    c.fallen = true;
    for (const o of this.units)
      if (o.alive && o !== u && o.team === u.team && o.def.faction === c.faction) {
        o.permMods.push({ undo: true, pct: { maxHp: -c.royalPct, attackDamage: -c.royalPct } });
        this.recompute(o);
        this.emit({
          type: 'statusApplied',
          tick: this.tick,
          uid: o.uid,
          status: 'checkmate',
          untilTick: -1,
          source: u.uid,
        });
      }
  }

  /** The fight opens with the team's Dream (spec 0126): the enemies with the most attack damage fall asleep. */
  openDream(team: Team): void {
    const d = this.dream[team];
    if (!d || d.openCount <= 0 || d.openSleepSec <= 0) return;
    const foes = this.units
      .filter((o) => o.alive && o.team !== team && !this.isEgg(o) && !o.summoned)
      // A boss last: its sleep is over at once.
      .sort(
        (a, b) =>
          Number(this.unmoved(a)) - Number(this.unmoved(b)) ||
          b.stats.attackDamage - a.stats.attackDamage ||
          a.uid - b.uid,
      );
    const caster = this.units.find((o) => o.alive && o.team === team && o.def.faction === d.faction);
    if (!caster) return;
    for (const f of foes.slice(0, d.openCount)) this.sleep(caster, f, d.openSleepSec);
  }

  /** Asleep now (spec 0126). */
  asleep(u: Unit): boolean {
    return this.tick < u.sleepUntil;
  }

  /**
   * In the Dream now (spec 0126): asleep, or a member of a team whose Dream is open (a sleeping enemy), unless it
   * stays awake (`wakeful`).
   */
  dreaming(u: Unit): boolean {
    if (!this.anySleep) return false;
    if (this.asleep(u)) return true;
    const d = this.dream[u.team];
    if (!d || !this.dreamOpen[u.team] || u.def.faction !== d.faction) return false;
    const w = u.def.passive?.dreamer;
    return !w?.wakeful;
  }

  /**
   * Whether `viewer` and `u` are in the same world (spec 0126): both in the Dream or both awake. A unit that sees
   * both worlds while awake (`seesBoth`, every Dreamwalker) reaches either.
   */
  sameWorld(viewer: Unit, u: Unit): boolean {
    if (!this.anySleep) return true;
    if (viewer.def.passive?.dreamer?.seesBoth && !this.dreaming(viewer)) return true;
    return this.dreaming(viewer) === this.dreaming(u);
  }

  /**
   * `target` falls asleep for `sec` (spec 0126): into the Dream. A unit that never sleeps (`wakeful`),
   * an egg, or one untouchable shrugs it off. The Dream of the sleeper's enemies opens at once.
   */
  sleep(owner: Unit, target: Unit, sec: number, wakes?: readonly EffectStep[], depth = 0): void {
    if (!target.alive || sec <= 0 || this.isEgg(target) || this.steady(target)) return;
    const w = target.def.passive?.dreamer;
    if (w?.wakeful) return;
    const until = this.tick + this.controlTicks(target, this.sec(sec));
    if (until <= target.sleepUntil) return;
    if (this.gods.on && this.gods.wakes(owner, target, sec)) return;
    target.sleepUntil = until;
    if (wakes) target.sleepWakes = { by: owner, steps: wakes, depth: depth + 1 };
    this.anySleep = true;
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: target.uid,
      status: 'asleep',
      untilTick: until,
      source: owner.uid,
    });
    this.updateDreams();
  }

  /** Whether `u` carries `id` now: a status, an ailment, a root, a sleep or a silence. */
  marked(u: Unit, id: StatusId): boolean {
    if (id === 'root') return this.tick < u.rootUntil;
    if (id === 'asleep') return this.asleep(u);
    if (id === 'silence') return this.tick < u.silenceUntil;
    return carries(u, id);
  }

  /** Whether `u` can't be stunned, rooted or put to sleep now (spec 0166, the Waking Lord). */
  steady(u: Unit): boolean {
    return u.statuses.some((s) => s.spec?.steady);
  }

  /** A sleep ended, by waking or by death (spec 0166): who sent it there gets to answer. */
  sleepEnded(u: Unit): void {
    const w = u.sleepWakes;
    u.sleepWakes = null;
    if (w?.by.alive && w.depth <= MAX_DEPTH)
      this.runSteps(w.by, w.steps, { cause: 'ability', eventTarget: u, depth: w.depth });
  }

  /** The owner hides in `target`'s dream (spec 0166, the Mare Queen). */
  hideInDream(owner: Unit, target: Unit): void {
    if (!owner.alive || !this.asleep(target)) return;
    owner.refuge = target;
    owner.untouchableUntil = Infinity;
    owner.etherealUntil = Infinity;
    for (const o of this.units) if (o.team !== owner.team && o.target === owner) o.target = null;
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: owner.uid,
      status: 'ethereal',
      untilTick: null,
      source: owner.uid,
    });
  }

  /** Out of the dream she hid in, once its sleeper woke or died. */
  leaveDream(u: Unit): void {
    if (!u.refuge || (u.refuge.alive && this.asleep(u.refuge))) return;
    u.refuge = null;
    u.untouchableUntil = this.tick;
    u.etherealUntil = this.tick;
    this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: 'ethereal' });
  }

  /** A sleeper wakes (spec 0126): at its sleep's end, or roused. A wake stun waiting for it lands now. */
  wake(u: Unit, early: boolean): void {
    if (early) u.sleepUntil = this.tick;
    this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: 'asleep' });
    const stun = early ? 0 : u.wakeStun;
    u.wakeStun = 0;
    if (stun > 0 && u.alive && this.tick + stun > u.stunUntil) {
      u.stunUntil = this.tick + stun;
      this.emit({
        type: 'statusApplied',
        tick: this.tick,
        uid: u.uid,
        status: 'stun',
        untilTick: u.stunUntil,
        source: u.uid,
      });
    }
    this.updateDreams();
    this.sleepEnded(u);
    const echoes = [...u.echoes];
    u.echoes.clear();
    for (const [by, amount] of echoes) if (u.alive) this.damage(by, u, amount, 'true', 'trait', MAX_DEPTH);
  }

  /**
   * Open or shut each team's Dream (spec 0126): open while an enemy of the team sleeps. The view sees members step
   * in (a `dream` status) and out.
   */
  updateDreams(): void {
    if (!this.anySleep) return;
    for (const team of ['player', 'enemy'] as const) {
      const d = this.dream[team];
      if (!d) continue;
      const open = this.units.some((o) => o.alive && o.team !== team && this.asleep(o));
      if (open === this.dreamOpen[team]) continue;
      this.dreamOpen[team] = open;
      for (const m of this.units) {
        if (!m.alive || m.team !== team || m.def.faction !== d.faction) continue;
        const w = m.def.passive?.dreamer;
        if (w?.wakeful) continue;
        if (open)
          this.emit({
            type: 'statusApplied',
            tick: this.tick,
            uid: m.uid,
            status: 'dream',
            untilTick: null,
            source: m.uid,
          });
        else this.emit({ type: 'statusEnded', tick: this.tick, uid: m.uid, status: 'dream' });
      }
    }
  }

  /** The owner's most hurt ally and `foe` trade health shares, up to `maxPct` (spec 0166, Errata). */
  tradeHealth(owner: Unit, foe: Unit, maxPct: number): void {
    if (!foe.alive || this.bossIds.has(foe.def.id) || foe.stats.hitsToBreak > 0) return;
    const ally = this.mostHurt(
      this.alliesOf(owner).filter((a) => !this.isEgg(a) && a.stats.hitsToBreak <= 0),
    );
    if (!ally) return;
    const gap = foe.hp / this.maxHp(foe) - ally.hp / this.maxHp(ally);
    const share = Math.min(maxPct / 100, gap);
    if (share <= 0) return;
    this.heal(owner, ally, this.maxHp(ally) * share);
    this.damage(owner, foe, this.maxHp(foe) * share, 'true', 'trait', MAX_DEPTH);
  }

  /** The first of `owner`'s team to die returns beside it, once a fight (spec 0166, the Storyteller). */
  writeBack(owner: Unit, hpPct: number): void {
    const fallen = this.firstFallen[owner.team];
    if (owner.wroteBack || !owner.alive || !fallen?.enteredAs || fallen.alive) return;
    const cell = this.freeNear(owner.cell);
    if (!cell) return;
    owner.wroteBack = true;
    this.firstFallen[owner.team] = null;
    const s = this.makeUnit(owner.team, { ...fallen.enteredAs, cell, hpPct }, false);
    this.takeOver(fallen, s);
    this.emit({ type: 'risen', tick: this.tick, uid: s.uid, from: fallen.uid });
    this.fire(s, 'onBattleStart', { cause: 'item', depth: 1 });
  }

  /** `n` more mirrors on `u` (spec 0123); the view shows the count. */
  addMirrors(u: Unit, n: number, by?: Unit, shared = false): void {
    if (!u.alive || n <= 0) return;
    // Twin Light (spec 0166): its twin is silvered too.
    const twin = shared || !by ? null : u.twin;
    if (twin?.mirrors && this.tick < twin.until) this.addMirrors(twin.with, n, by, true);
    u.mirror += n;
    if (by) for (let i = 0; i < n; i++) u.mirrorBy.push(by);
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: u.uid,
      status: 'mirror',
      untilTick: null,
      source: u.uid,
      stacks: u.mirror,
    });
  }

  /** After an enemy's cast, every unit of the other side that copies casts (spec 0123) holds that skill for its next. */
  noteCast(u: Unit, ability: AbilityDef): void {
    for (const a of this.units)
      if (a.alive && a.copyCasts && a.team !== u.team && !this.isEgg(a)) a.copied = ability;
  }

  /** Whether `u` is its team's dragon egg, still unhatched (spec 0122). */
  isEgg(u: Unit): boolean {
    return this.eggs[u.team]?.unit === u;
  }

  /** Feed the team's egg `amount` (spec 0122); full, it hatches at once. Once hatched, the dragon gets the mana. */
  feedEgg(team: Team, amount: number): void {
    const e = this.eggs[team];
    if (!e || amount <= 0) return;
    if (e.dragon) {
      this.gainMana(e.dragon, amount);
      return;
    }
    if (!e.unit.alive) return;
    const egg = e.unit;
    this.setMana(egg, Math.min(egg.stats.maxMana, egg.mana + amount));
    if (egg.mana >= egg.stats.maxMana) this.hatch(team);
  }

  /** A member's cast feeds the egg (spec 0122). */
  feedFromCast(u: Unit): void {
    const e = this.eggs[u.team];
    if (e && u !== e.unit && u.def.faction === this.traitOfEgg(u.team)) this.feedEgg(u.team, e.feed);
  }

  /** The trait that brought the team's egg. */
  traitOfEgg(team: Team): string | undefined {
    for (const a of this.traits[team])
      if (a.level >= 0 && this.ctx.content.db.traits[a.trait]?.thresholds[a.level]?.egg) return a.trait;
    return undefined;
  }

  /**
   * The egg hatches (spec 0122): it leaves the board, and its dragon stands in its cell, at full health, with
   * every Dragon's Hoard on the team; then every ally hears `onEggHatch`.
   */
  hatch(team: Team): void {
    const e = this.eggs[team];
    if (!e || e.dragon || !e.unit.alive) return;
    const egg = e.unit;
    egg.alive = false;
    this.grid.delete(cellKey(egg.cell));
    this.emit({ type: 'unitDied', tick: this.tick, uid: egg.uid, killer: null, left: true });
    for (const b of this.bombs.filter((x) => x.on === egg)) this.burstBomb(b);
    let pct = e.starPct;
    for (const a of this.units)
      if (a.alive && a.team === team && a.def.passive?.hoard)
        pct += atLevel(a.def.passive.hoard.pct, a.level);
    const bonus: StatMods | undefined = pct !== 0 ? { pct: { maxHp: pct, attackDamage: pct } } : undefined;
    const dragon = this.makeUnit(
      team,
      { def: e.hatch, items: [], cell: { ...egg.cell }, ...(bonus ? { bonus } : {}) },
      true,
    );
    dragon.facing = egg.facing;
    e.dragon = dragon;
    this.fire(dragon, 'onBattleStart', { cause: 'item', depth: 1 });
    for (const a of this.alliesOf(dragon))
      if (a !== dragon) this.fire(a, 'onEggHatch', { cause: 'item', eventTarget: dragon, depth: 1 });
  }

  /** A trait member's cast brings its cannon's next shot sooner (spec 0112). */
  hurryCannon(u: Unit): void {
    const c = this.cannons[u.team];
    if (c && c.reload > 0 && c.unit.alive && (u.def.faction === c.trait || u.def.class === c.trait))
      c.unit.readyAt = Math.max(this.tick, c.unit.readyAt - c.reload);
  }

  /** Create a unit on a free cell: at spawn, or mid-battle for a summon. */
  makeUnit(team: Team, setup: BattleUnitSetup, summoned: boolean, index?: number): Unit {
    const ix = this.ctx.content;
    const def = ix.db.units[setup.def];
    const ability = def ? ix.db.abilities[def.ability] : undefined;
    if (!def || !ability) throw new Error(`battle: unknown unit ${setup.def}`);
    for (const s of ability.steps)
      for (const e of s.effects) if (e.type === 'restore') this.restoreSec = Math.max(this.restoreSec, e.sec);
    const base = baseStats(this.ctx.config, def);
    const permMods: FightMods[] = [];
    const regs: TriggerReg[] = [];
    if (setup.bonus) permMods.push(setup.bonus);
    // A gale (spec 0095): everyone walks slower.
    if (this.input.weather === 'wind')
      permMods.push({ pct: { moveSpeed: -this.ctx.config.fightEvents.wind.movePct } });
    for (const itemId of this.gods.worn(team, setup)) {
      const item = ix.db.items[itemId];
      if (!item) throw new Error(`battle: unknown item ${itemId}`);
      permMods.push(item.stats);
      for (const te of item.triggers ?? []) regs.push(this.reg(te, { kind: 'item', item: itemId }));
    }
    if (def.passive) {
      if (def.passive.stats) permMods.push(def.passive.stats);
      for (const te of def.passive.triggers ?? []) regs.push(this.reg(te, { kind: 'passive' }));
    }
    for (const { trait, threshold, member } of traitEffectsFor(ix, def, this.traits[team])) {
      if (threshold.stats) permMods.push(threshold.stats);
      if (member && threshold.memberStats) permMods.push(threshold.memberStats);
      const triggers = [...(threshold.triggers ?? []), ...(member ? (threshold.memberTriggers ?? []) : [])];
      triggers.forEach((te, i) => {
        if (te.teamOnce) {
          const key = `${team}:${trait}:${i}`;
          if (this.teamOnceTaken.has(key)) return;
          this.teamOnceTaken.add(key);
        }
        regs.push(this.reg(te, { kind: 'trait', trait }));
      });
    }
    // What the warlord gives each of your units (spec 0163); a summon is not one of them.
    if (team === 'player' && !summoned)
      for (const te of this.warlord?.triggers ?? []) regs.push(this.reg(te, { kind: 'passive' }));
    const meleeLocked = !this.ctx.config.battle.rangeModsAffectMelee && !isRanged(def);
    const stats = applyMods(base, permMods, meleeLocked);
    const u: Unit = {
      uid: this.nextUid++,
      team,
      def,
      ability,
      abilityNeedsTarget: stepNeedsTarget(ability.steps[0]),
      level: def.stars,
      items: setup.items,
      base,
      permMods,
      wolf: false,
      mirror: 0,
      mirrorPct: 100,
      mirrorBy: [],
      twin: null,
      standIns: 0,
      decoy: null,
      idle: false,
      returned: false,
      copyCasts: false,
      copied: null,
      silenceUntil: -1,
      choke: null,
      kills: 0,
      rootLeaves: null,
      stored: 0,
      knives: 0,
      swallow: null,
      past: [],
      sleepUntil: -1,
      wakeStun: 0,
      enteredAs: summoned ? null : setup,
      fadeAt: -1,
      picks: 0,
      wroteBack: false,
      hold: null,
      sleepWakes: null,
      echoes: new Map(),
      refuge: null,
      piece: def.passive?.piece?.kind ?? null,
      capture: false,
      meleeLocked,
      ...(index !== undefined ? { setup: index } : {}),
      stats,
      cell: { x: setup.cell.x, y: setup.cell.y },
      alive: true,
      dying: false,
      hp:
        setup.hpPct !== undefined && setup.hpPct < 100
          ? Math.max(1, Math.round((stats.maxHp * Math.max(0, setup.hpPct)) / 100))
          : Math.round(stats.maxHp),
      mana: Math.min(stats.maxMana, stats.startingMana),
      shields: [],
      blocks: 0,
      blockedBy: new Map(),
      attacks: 0,
      casts: 0,
      streakTarget: null,
      streak: 0,
      ward: false,
      catchesLeft:
        def.passive?.catches !== undefined
          ? Math.max(0, Math.round(atLevel(def.passive.catches, def.stars)))
          : 0,
      caught: false,
      machine: null,
      rebuildAt: -1,
      rebuiltOnce: false,
      maker: null,
      tunnel: null,
      leapChain: null,
      undergroundTicks: 0,
      liftedUntil: -1,
      liftedBy: null,
      untouchableUntil: -1,
      absorbed: 0,
      lastStandUsed: false,
      standEndsAt: -1,
      winterLastRow: null,
      risen: false,
      riser: null,
      downUntil: -1,
      downHits: 0,
      downUsed: false,
      etherealUntil: -1,
      soulChain: null,
      duel: null,
      boss: this.bossState(def, setup.skills),
      chainedAt: -1,
      readyAt: 0,
      busyUntil: 0,
      // Each side starts facing the other.
      facing: team === 'player' ? 180 : 0,
      target: null,
      rallied: null,
      stunUntil: -1,
      taunt: null,
      rootUntil: -1,
      charge: null,
      stealthUntil: -1,
      charm: null,
      revealed: false,
      covered: false,
      summoned,
      statuses: [],
      dots: [],
      wallShown: -1,
      piles: {},
      travelUntil: -1,
      regs,
      dmgDealt: 0,
      dmgTaken: 0,
      healing: 0,
    };
    this.units.push(u);
    if (u.boss) this.bosses.push(u);
    this.grid.set(cellKey(u.cell), u);
    this.logStats(u);
    this.emit({
      type: 'unitSpawned',
      tick: this.tick,
      uid: u.uid,
      team,
      def: def.id,
      stars: u.level,
      cell: { ...u.cell },
      maxHp: Math.round(stats.maxHp),
      ...(u.hp < Math.round(stats.maxHp) ? { hp: u.hp } : {}),
      maxMana: stats.maxMana,
      mana: u.mana,
      ...(setup.traveler ? { traveler: true as const } : {}),
      ...(setup.lord ? { lord: true as const } : {}),
      ...(setup.shade ? { shade: true as const } : {}),
    });
    this.gods.join(u, setup);
    this.updateCover(u);
    return u;
  }

  reg(te: TriggeredEffect, origin: Origin): TriggerReg {
    return {
      te,
      origin,
      count: 0,
      fired: false,
      // A unit called mid fight pulses as it lands, then every interval: never once for each it missed.
      nextTick: te.intervalSec
        ? this.tick + (this.tick > 0 && origin.kind !== 'status' ? 1 : this.sec(te.intervalSec))
        : 0,
      seen: new Map(),
      lastTarget: null,
      readyAt: 0,
    };
  }

  // ---------- stats ----------

  /** Every modifier on `u` now. */
  modsOf(u: Unit): FightMods[] {
    const mods: FightMods[] = [...u.permMods];
    // Named by their status, so stacks of one debuff add up and different debuffs multiply.
    for (const s of u.statuses) if (s.stats) mods.push({ ...s.stats, source: s.id });
    const rules = this.ctx.config.ailments;
    for (const el of AILMENT_ELEMENTS) {
      const n = u.piles[el]?.stacks.length ?? 0;
      const per = rules[el].perStack;
      if (n > 0 && (per.attackSpeed !== 0 || per.moveSpeed !== 0))
        mods.push({ source: el, pct: { attackSpeed: per.attackSpeed * n, moveSpeed: per.moveSpeed * n } });
      if (n > 0 && (per.healingTakenPct || per.damageTakenPct)) {
        // A hex counts as its hexers' tier says (spec 0115): the hexers are the other team.
        const k =
          el === 'hex' ? (this.hexRule[u.team === 'player' ? 'enemy' : 'player']?.rule.perStackMult ?? 1) : 1;
        mods.push({
          source: el,
          pct: {
            healingTakenMult: (per.healingTakenPct ?? 0) * n * k,
            damageTakenMult: (per.damageTakenPct ?? 0) * n * k,
          },
        });
      }
    }
    return mods;
  }

  /** The flat modifier that moves `u`'s final `k` by `delta`: its percent bonuses scale a flat one too. */
  flatFor(u: Unit, k: StatKey, delta: number): number {
    const scale = pctScale(this.modsOf(u), k);
    return scale > 0 ? delta / scale : 0;
  }

  recompute(u: Unit): void {
    u.stats = applyMods(u.base, this.modsOf(u), u.meleeLocked);
    // A wolf fights up close, whatever its items say (spec 0120).
    if (u.wolf || u.statuses.some((s) => s.spec?.shortSight)) u.stats = { ...u.stats, range: 1, minRange: 0 };
    u.hp = Math.min(u.hp, Math.round(u.stats.maxHp));
    this.logStats(u);
  }

  /** Log the unit's stats if any value differs from the last logged (slows recompute every tick). */
  logStats(u: Unit): void {
    const last = this.loggedStats.get(u.uid);
    if (last && (Object.keys(u.stats) as (keyof Stats)[]).every((k) => last[k] === u.stats[k])) return;
    this.loggedStats.set(u.uid, u.stats);
    this.statLog.push({ tick: this.tick, uid: u.uid, stats: u.stats });
  }

  maxHp(u: Unit): number {
    return Math.round(u.stats.maxHp);
  }

  /** A lightning storm (spec 0095): every few seconds a bolt hits one random standing unit, either side. */
  storm(t: number): void {
    const cfg = this.ctx.config.fightEvents.storm;
    const every = this.sec(cfg.everySec);
    if (t === 0 || t % every !== 0) return;
    const standing = this.units.filter((u) => u.alive && !this.untouchable(u));
    if (standing.length === 0) return;
    const hit = this.rng.pick(standing);
    this.emit({ type: 'lightning', tick: t, uid: hit.uid });
    this.damage(null, hit, (this.maxHp(hit) * cfg.hitPct) / 100, 'true', 'weather', 0);
  }

  // ---------- siege batteries (spec 0104) ----------

  /** Where a battery stands, in board cells: towers past the enemy edge, the catapult past yours. */
  batteryCell(spot: Battery['spot']): Cell {
    if (spot === 'leftTower') return { x: 0, y: -2 };
    if (spot === 'rightTower') return { x: BOARD_W - 1, y: -2 };
    return { x: -1, y: BOARD_H };
  }

  /** A unit a battery may shoot: alive, on the other side, and not stealthed, covered, lifted or down. */
  batteryMark(team: Team, u: Unit): boolean {
    if (!u.alive || u.team === team || this.lifted(u) || this.down(u) || u.covered) return false;
    // A battery fires in the waking world (spec 0126): nobody in the Dream.
    if (this.dreaming(u)) return false;
    return this.tick >= u.stealthUntil && this.tick >= u.etherealUntil;
  }

  /**
   * Land the battery shots due, then fire every battery whose timer is up: after the units act, before
   * the next tick's statuses (AC-12). Nothing stuns or targets a battery; it fires until the fight ends.
   */
  batteries(): void {
    if (this.guns.length === 0) return;
    const t = this.tick;
    const due = this.batteryShots.filter((s) => s.landTick <= t);
    if (due.length > 0) {
      this.batteryShots = this.batteryShots.filter((s) => s.landTick > t);
      for (const s of due) this.landBattery(s);
    }
    const b = this.ctx.config.battle;
    for (const gun of this.guns) {
      if (t < gun.readyAt) continue;
      gun.readyAt = t + gun.interval;
      const marks = this.units.filter((u) => this.batteryMark(gun.b.team, u));
      if (marks.length === 0) continue;
      const target = this.rng.pick(marks);
      const amount = (gun.stats.attackDamage / b.attackTempo) * (gun.b.damagePct / 100);
      const shape = gun.def.attackShape;
      if (shape?.kind === 'splash') {
        const cells = areaCells(target.cell, shape.radius);
        const landTick = t + Math.max(1, this.sec(shape.delaySec ?? b.rangedWindupSec));
        const edge = shape.edgePct !== undefined && shape.radius >= 2 ? shape.edgePct / 100 : 1;
        this.emit({
          type: 'batteryShot',
          tick: t,
          spot: gun.b.spot,
          target: target.uid,
          impactTick: landTick,
          cell: { ...target.cell },
          cells: cells.map((c) => ({ ...c })),
        });
        this.batteryShots.push({
          gun,
          target,
          landTick,
          amount,
          splash: {
            center: { ...target.cell },
            cells: new Set(cells.map(cellKey)),
            edge,
            radius: shape.radius,
          },
        });
      } else {
        const from = this.batteryCell(gun.b.spot);
        const landTick =
          t +
          Math.max(
            1,
            this.sec(b.rangedWindupSec) +
              Math.round(b.projectileSecPerCell * this.tps * cheb(from, target.cell)),
          );
        this.emit({
          type: 'batteryShot',
          tick: t,
          spot: gun.b.spot,
          target: target.uid,
          impactTick: landTick,
        });
        this.batteryShots.push({ gun, target, landTick, amount });
      }
    }
  }

  /** A battery's arrow hits its target, or its stone hits everyone of the other side in the marked cells. */
  landBattery(s: BatteryShot): void {
    const type = s.gun.def.attackDamageType ?? 'physical';
    const sp = s.splash;
    if (!sp) {
      if (this.batteryMark(s.gun.b.team, s.target)) this.damage(null, s.target, s.amount, type, 'battery', 0);
      return;
    }
    const victims = this.units.filter(
      (o) => o.alive && o.team !== s.gun.b.team && !this.lifted(o) && sp.cells.has(cellKey(o.cell)),
    );
    for (const v of victims) {
      if (!v.alive) continue;
      const ring = cheb(sp.center, v.cell) >= sp.radius ? sp.edge : 1;
      this.damage(null, v, s.amount * ring, type, 'battery', 0);
    }
  }

  // ---------- main loop ----------

  run(): BattleResult {
    const cfg = this.ctx.config.battle;
    this.spawn();
    for (const u of this.units) this.fire(u, 'onBattleStart', { cause: 'item', depth: 0 });

    const overtimeAt = this.sec(cfg.overtimeStartSec);
    const hardCap = this.sec(cfg.hardCapSec);
    let overtimeDamage = cfg.overtimeDamageBase;
    let winner: Team | null = this.winner();

    while (winner === null) {
      const t = this.tick;
      this.resolvePending();
      this.resolveStrikes();
      this.startPhases();
      for (const b of this.bombs.filter((x) => x.at <= t)) {
        this.burstBomb(b);
        this.startPhases();
      }
      for (const w of this.sweeps.slice()) this.turnBeams(w);
      for (const z of this.zones.slice())
        if (t >= z.nextAt) {
          this.pulseZone(z);
          this.startPhases();
        }
      this.upkeep();
      this.startPhases();
      this.updateDreams();
      this.gods.tick();
      this.notePast();
      if (t === overtimeAt) this.emit({ type: 'overtimeStarted', tick: t });
      if (t >= overtimeAt && (t - overtimeAt) % this.tps === 0) {
        // Only who stands now: two Gravecaller's Horns would raise a guard for each guard it fells, forever.
        for (const u of [...this.units])
          if (u.alive) this.damage(null, u, overtimeDamage, 'true', 'overtime', 0);
        overtimeDamage *= cfg.overtimeDamageGrowth;
      }
      if (this.input.weather === 'storm') this.storm(t);
      this.startPhases();
      for (const u of this.units) {
        if (u.alive && !this.gods.waits(u)) this.act(u);
        this.startPhases();
      }
      this.batteries();
      this.startPhases();
      this.reportWalls();
      winner = this.winner();
      if (winner === null && t >= hardCap) winner = 'enemy';
      if (winner === null) this.tick++;
    }

    // Summons don't decide the battle (see winner()), so the losing side can still have some
    // standing: they shut down with their side instead of outliving the fight.
    for (const u of this.units) if (u.alive && u.summoned && u.team !== winner) this.shutDown(u);

    const survivors = this.units.filter((u) => u.alive).map((u) => u.uid);
    this.emit({ type: 'battleEnded', tick: this.tick, winner, survivors });
    return {
      winner,
      ticks: this.tick,
      events: this.events,
      statLog: this.statLog,
      stats: this.units.map((u) => ({
        uid: u.uid,
        team: u.team,
        def: u.def.id,
        damageDealt: u.dmgDealt,
        damageTaken: u.dmgTaken,
        healing: u.healing,
        survived: u.alive,
        // A unit still standing keeps at least 1%: 0 means it fell (spec 0059 step 4).
        hpEnd: u.alive
          ? Math.max(
              1,
              // A pilot out of his machine (spec 0112) counts as a quarter of it.
              Math.min(100, Math.round(((u.machine ? 25 : 100) * Math.max(0, u.hp)) / this.maxHp(u))),
            )
          : 0,
        ...(u.setup !== undefined ? { setup: u.setup } : {}),
      })),
    };
  }

  winner(): Team | null {
    let p = 0;
    let e = 0;
    for (const u of this.units) {
      // Summons and turned units do not keep a side in the fight.
      if (!u.alive || u.summoned || u.charm) continue;
      if (u.team === 'player') p++;
      else e++;
    }
    if (p > 0 && e > 0) return null;
    return p > 0 ? 'player' : 'enemy'; // simultaneous wipe = enemy win
  }

  upkeep(): void {
    const t = this.tick;
    const pulse = this.sec(0.5);
    this.burstHexes();
    this.raiseOffered();
    for (const l of this.laterSummons.filter((l) => t >= l.at)) {
      this.laterSummons.splice(this.laterSummons.indexOf(l), 1);
      this.build(l.owner, { ...l.e, delaySec: 0 }, l.pc);
    }
    for (const l of this.laters.filter((x) => t >= x.at)) {
      this.laters.splice(this.laters.indexOf(l), 1);
      if (l.owner.alive) this.runSteps(l.owner, l.steps, { cause: 'ability', depth: l.depth });
    }
    for (const r of this.runes.slice()) if (t >= r.until) this.burstRune(r);
    for (const c of this.chasms.slice()) if (t >= c.until) this.closeChasm(c);
    for (const tie of this.ties.slice()) if (t >= tie.until) this.untie(tie);
    for (const w of this.walls.slice()) if (t >= w.until || !w.owner.alive) this.dropWall(w);
    for (const u of this.units) {
      this.startPhases();
      if (!u.alive) continue;
      if (u.duel && !this.duelStands(u.duel, u)) this.endDuel(u);
      if (u.charm && u.charm.until !== null && t >= u.charm.until) {
        u.team = u.charm.home;
        u.charm = null;
        this.turned(u);
        this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'charmed' });
      }
      if (u.soulChain && t >= u.soulChain.until) this.unchain(u);
      // Lifted after a catch (spec 0044): it lands when the lift ends; until then its clocks stand still.
      if (u.tunnel) this.dig(u, u.tunnel);
      else if (u.liftedUntil === t && u.liftedBy) this.land(u);
      if (u.rebuildAt >= 0 && t >= u.rebuildAt) {
        this.rebuild(u);
        continue;
      }
      if (u.standEndsAt === t) this.endLastStand(u);
      if (u.downUntil === t) this.standUp(u);
      if (u.etherealUntil === t) this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'ethereal' });
      if (this.lifted(u) || this.down(u)) {
        if (this.down(u)) this.rot(u);
        this.pauseOneTick(u);
        continue;
      }
      // statuses
      if (u.leapChain) this.nextLeap(u, u.leapChain);
      let changed = false;
      for (const s of u.statuses.slice()) {
        if (s.until !== null && t >= s.until) {
          this.removeStatus(u, s);
          changed = true;
        }
      }
      if (changed) this.recompute(u);
      const before = u.shields.length;
      u.shields = u.shields.filter((s) => s.amount > 0 && (s.until === null || t < s.until));
      if (u.shields.length !== before) {
        const total = u.shields.reduce((sum, x) => sum + x.amount, 0);
        this.emit({ type: 'shield', tick: t, source: u.uid, target: u.uid, amount: 0, total });
      }
      if (u.stunUntil === t) this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'stun' });
      if (u.silenceUntil === t) this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'silence' });
      if (u.choke) this.chokeTick(u, u.choke);
      if (u.swallow && t >= u.swallow.until) {
        u.swallow = null;
        this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'swallow' });
      }
      if (u.sleepUntil === t) this.wake(u, false);
      if (u.refuge) this.leaveDream(u);
      if (u.twin && (t >= u.twin.until || !u.twin.with.alive)) this.untwin(u);
      if (u.fadeAt === t) this.die(u, null);
      if (u.hold && t >= u.hold.until) this.release(u, u.hold);
      if (u.taunt && (t >= u.taunt.until || !u.taunt.by.alive)) {
        u.taunt = null;
        this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'taunt' });
      }
      if (u.rootUntil === t) {
        this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'root' });
        this.leaveTrap(u);
      }
      if (u.stealthUntil === t) this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'stealth' });
      // heal over time
      for (const d of u.dots.slice()) {
        // A last stand (spec 0046) holds the clock: it waits, nothing ticks.
        if (this.untouchable(u) && d.until > t) {
          d.until += 1;
          d.nextPulse += 1;
          continue;
        }
        // Its last half second counts: 40 a second for 3 seconds is 120.
        if (t >= d.nextPulse && u.alive) {
          d.nextPulse += pulse;
          this.heal(d.source, u, d.perPulse);
        }
        if (t >= d.until) {
          u.dots.splice(u.dots.indexOf(d), 1);
          this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: d.id });
        }
      }
      // ailments (spec 0055)
      let thawed = false;
      for (const el of AILMENT_ELEMENTS) {
        const pile = u.piles[el];
        if (!pile) continue;
        if (this.untouchable(u) && pile.until > t) {
          pile.until += 1;
          pile.nextPulse += 1;
          continue;
        }
        if (t >= pile.nextPulse && u.alive) {
          pile.nextPulse += pulse;
          // A hex (spec 0115) deals nothing of its own: no pulse to run.
          if (el !== 'hex') this.pulsePile(u, el, pile);
        }
        // After its last pulse, unless that killed the bearer, or stood it up again without the pile.
        if (t >= pile.until && u.piles[el] === pile) {
          delete u.piles[el];
          thawed = true;
          this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: el });
        }
      }
      if (thawed && u.alive) this.recompute(u);
      // Decay (the Barrow Host's risen): a share of max health crumbles away every half second.
      if (u.alive && u.stats.decayPct > 0 && t % pulse === 0)
        this.damage(null, u, (this.maxHp(u) * u.stats.decayPct) / 200, 'true', 'overtime', 0);
      if (u.alive && u.stats.manaRegen > 0)
        this.gainMana(u, (u.stats.manaRegen / this.tps) * u.stats.manaGainMult);
      // intervals
      for (const r of u.regs.slice()) {
        if (!u.alive) break;
        if (r.te.trigger !== 'onInterval') continue;
        if (r.te.withoutCannon && this.cannons[u.team]?.unit.alive) {
          r.nextTick = t + this.sec(r.te.intervalSec ?? 1);
          continue;
        }
        if (t < r.nextTick) continue;
        r.nextTick += this.sec(r.te.intervalSec ?? 1);
        this.fireReg(u, r, { cause: this.causeOf(r), depth: 0 });
      }
      if (u.boss && u.alive) this.runSkills(u, u.boss);
    }
  }

  /** A bomb goes off where its carrier stands, or fell (spec 0112). */
  burstBomb(b: Bomb): void {
    if (!this.bombs.includes(b)) return;
    this.bombs = this.bombs.filter((x) => x !== b);
    const t = this.tick;
    if (b.on.alive && !this.bombs.some((x) => x.on === b.on))
      this.emit({ type: 'statusEnded', tick: t, uid: b.on.uid, status: 'bomb' });
    this.emit({ type: 'bombBurst', tick: t, uid: b.on.uid, cell: { ...b.on.cell }, radius: b.spec.radius });
    const hit = this.units.filter(
      (o) =>
        o.alive && o.team !== b.owner.team && !this.lifted(o) && cheb(o.cell, b.on.cell) <= b.spec.radius,
    );
    const pc: ProcCtx = { cause: 'ability', depth: b.depth };
    for (const o of hit) for (const e of b.spec.effects) if (o.alive) this.apply(b.owner, o, e, pc, 0);
  }

  /** Land every strike due now (spec 0045), in the order they were fired. */
  resolveStrikes(): void {
    const due = this.strikes.filter((s) => s.landTick <= this.tick);
    if (due.length === 0) return;
    this.strikes = this.strikes.filter((s) => s.landTick > this.tick);
    for (const s of due) {
      this.startPhases();
      if (s.marked) this.emit({ type: 'strikeLanded', tick: this.tick, id: s.id, uid: s.owner.uid });
      // A lifted unit (spec 0044) is out of reach of a strike too.
      const victims = this.units.filter(
        (o) => o.alive && o.team !== s.owner.team && !this.lifted(o) && s.cells.has(cellKey(o.cell)),
      );
      if (s.effects === 'attack') this.landShot(s, victims);
      else {
        const pc: ProcCtx = { cause: 'ability', depth: s.depth, blast: s.center };
        // Thrown outward (spec 0112): the outermost go first, so nobody blocks the one behind.
        if (s.effects.some((e) => e.type === 'knockback' && e.outward))
          victims.sort((a, b) => cheb(s.center, b.cell) - cheb(s.center, a.cell) || a.uid - b.uid);
        for (const v of victims) for (const e of s.effects) if (v.alive) this.apply(s.owner, v, e, pc, 0);
        if (s.left && s.aimed.alive && !this.lifted(s.aimed) && !s.cells.has(cellKey(s.aimed.cell)))
          for (const e of s.left) this.apply(s.owner, s.aimed, e, pc, 0);
      }
    }
  }

  /** A shaped basic attack lands: every enemy hit takes its own roll, crit and dodge (spec 0045). */
  landShot(s: Strike, victims: readonly Unit[]): void {
    const a = s.owner;
    const hidden = this.tick < a.stealthUntil;
    if (hidden && !this.candlelit(s.aimed)) {
      a.stealthUntil = -1;
      this.emit({ type: 'statusEnded', tick: this.tick, uid: a.uid, status: 'stealth' });
    }
    if (victims.length === 0) return;
    if (this.wallStops(a, s.aimed)) return;
    // A cursed shot misses outright, once for the whole shot.
    if (a.stats.missChance > 0 && this.rng.chance(a.stats.missChance)) {
      this.emit({ type: 'miss', tick: this.tick, uid: a.uid, target: s.aimed.uid });
      if (a.alive) this.fire(a, 'onMiss', { cause: 'item', eventTarget: s.aimed, depth: 0 });
      this.missed(a);
      return;
    }
    const hurt = 1 - Math.max(0, a.hp) / this.maxHp(a);
    const shape = a.def.attackShape;
    // The outer ring of a wide splash takes less (2026-12-02, the Trebuchet).
    const edge =
      shape?.kind === 'splash' && shape.edgePct !== undefined && shape.radius >= 2 ? shape.edgePct / 100 : 1;
    for (const v of victims) {
      if (!v.alive) continue;
      const dist = cheb(a.cell, v.cell);
      const ring = shape?.kind === 'splash' && cheb(s.center, v.cell) >= shape.radius ? edge : 1;
      const amount =
        (a.stats.attackDamage / this.ctx.config.battle.attackTempo) *
        (1 + (a.stats.damagePerCell / 100) * dist) *
        (dist >= 2 ? 1 + a.stats.reachBonus / 100 : 1) *
        (dist <= 1 ? 1 + a.stats.adjacentDamageBonus / 100 : 1) *
        (1 + (a.stats.damageWhenHurt / 100) * hurt) *
        ring *
        (hidden ? this.veilMult(a) : 1);
      const r = this.damage(a, v, amount, a.def.attackDamageType ?? 'physical', 'attack', 0);
      if (r.dodged || !a.alive) continue;
      this.fire(a, 'onAttackHit', { cause: 'item', eventTarget: v, eventDamage: r.dealt, depth: 0 });
      this.allyHit(a, v, r.dealt);
    }
  }

  /** Put a strike in the air; a marked one is shown on the ground until it lands. */
  launch(
    owner: Unit,
    aimed: Unit,
    cells: readonly Cell[],
    landTick: number,
    marked: boolean,
    effects: Strike['effects'],
    depth: number,
    left?: readonly Effect[],
  ): void {
    const id = this.nextStrikeId++;
    this.strikes.push({
      id,
      owner,
      aimed,
      center: { ...aimed.cell },
      cells: new Set(cells.map(cellKey)),
      landTick,
      marked,
      effects,
      depth,
      ...(left ? { left } : {}),
    });
    if (marked)
      this.emit({
        type: 'strikeMarked',
        tick: this.tick,
        id,
        uid: owner.uid,
        cells: cells.map((c) => ({ ...c })),
        landTick,
      });
  }

  resolvePending(): void {
    const now = this.pending.filter((h) => h.at <= this.tick);
    if (now.length === 0) return;
    this.pending = this.pending.filter((h) => h.at > this.tick);
    for (const h of now) {
      this.startPhases();
      if (!h.target.alive || !h.attacker.alive) continue;
      // A blow in flight at a unit lifted after a catch (spec 0044) comes to nothing.
      if (this.lifted(h.target) || this.lifted(h.attacker)) continue;
      // One of the two changed sides with the blow in the air (a charm): it comes to nothing.
      if ((h.target.team === h.attacker.team) !== (h.heals ?? false)) continue;
      if (h.heals) {
        // A healer's attack (targeting 'allies') mends its ally instead of striking.
        this.heal(h.attacker, h.target, h.attacker.stats.attackDamage / this.ctx.config.battle.attackTempo);
        continue;
      }
      const dist = cheb(h.attacker.cell, h.target.cell);
      const a = h.attacker;
      const hurt = 1 - Math.max(0, a.hp) / this.maxHp(a);
      const hidden = this.tick < a.stealthUntil;
      const amount =
        (a.stats.attackDamage / (h.extra ? 1 : this.ctx.config.battle.attackTempo)) *
        (1 + (a.stats.damagePerCell / 100) * dist) *
        (dist >= 2 ? 1 + a.stats.reachBonus / 100 : 1) *
        (dist <= 1 ? 1 + a.stats.adjacentDamageBonus / 100 : 1) *
        (1 + (a.stats.damageWhenHurt / 100) * hurt) *
        (h.capture ? 1 + (this.chess[a.team]?.capturePct ?? 0) / 100 : 1) *
        (hidden ? this.veilMult(a) : 1);
      if (hidden && !this.candlelit(h.target)) {
        h.attacker.stealthUntil = -1;
        this.emit({ type: 'statusEnded', tick: this.tick, uid: h.attacker.uid, status: 'stealth' });
      }
      if (this.wallStops(a, h.target)) continue;
      // A cursed attacker can miss outright: no damage, no on-hit procs, its onMiss fires.
      if (a.stats.missChance > 0 && this.rng.chance(a.stats.missChance)) {
        this.emit({ type: 'miss', tick: this.tick, uid: a.uid, target: h.target.uid });
        this.fire(a, 'onMiss', { cause: 'item', eventTarget: h.target, depth: 0 });
        this.missed(a);
        continue;
      }
      const r = this.damage(
        h.attacker,
        h.target,
        amount,
        h.attacker.def.attackDamageType ?? 'physical',
        'attack',
        0,
      );
      if (r.dodged) continue;
      // Check (spec 0127): a capture stuns.
      const check = h.capture ? (this.chess[a.team]?.checkStunSec ?? 0) : 0;
      if (check > 0 && h.target.alive)
        this.apply(a, h.target, { type: 'stun', durationSec: check }, { cause: 'item', depth: 0 }, 0);
      this.fire(h.attacker, 'onAttackHit', {
        cause: 'item',
        eventTarget: h.target,
        eventDamage: r.dealt,
        depth: 0,
        extra: h.extra,
      });
      this.allyHit(a, h.target, r.dealt);
    }
  }

  /** A basic attack landed: the attacker's whole team hears it (spec 0166, Driven Thorns). */
  missed(a: Unit): void {
    for (const o of this.enemiesOf(a))
      this.fire(o, 'onEnemyMiss', { cause: 'item', eventTarget: a, depth: 0 });
  }

  allyHit(attacker: Unit, target: Unit, dealt: number): void {
    for (const o of this.alliesOf(attacker))
      this.fire(o, 'onAllyHit', {
        cause: 'item',
        eventSource: attacker,
        eventTarget: target,
        eventDamage: dealt,
        depth: 0,
      });
  }

  // ---------- unit behaviour ----------

  act(u: Unit): void {
    const t = this.tick;
    if (this.lifted(u) || this.down(u)) return;
    // The egg only waits to hatch (spec 0122).
    if (this.isEgg(u)) return;
    if (u.idle || t < u.stunUntil || t < u.busyUntil) return;
    // Asleep in the Dream (spec 0126): it can't fight back.
    if (t < u.sleepUntil) return;
    if (u.charge && this.chargeStep(u, u.charge)) return;
    if (u.def.passive?.piece?.noAttack) {
      this.reign(u);
      return;
    }

    // Targeting: a taunt overrides. Otherwise a unit sticks to its target while it lives, stays in
    // reach and can be attacked; then it picks again (see pickTarget).
    const healer = u.def.targeting === 'allies';
    // A taunt from an enemy too close to aim at is ignored (spec 0045: a siege machine's blind spot).
    // ...and one from the other world (spec 0126): a dreamer can't answer a waking taunt.
    const tauntHolds =
      u.taunt?.by.alive &&
      (u.stats.minRange <= 0 || this.canHit(u, u.taunt.by)) &&
      this.sameWorld(u, u.taunt.by);
    // Sent at an enemy out of its reach (rally): it keeps that one while it can walk there.
    const sent =
      u.rallied !== null &&
      u.rallied.to === u.target &&
      t < u.rallied.until &&
      t >= u.rootUntil &&
      u.stats.moveSpeed > 0;
    // A duel (spec 0153) comes before any taunt: its foe or nobody.
    const foe = this.duelFoe(u);
    if (foe) u.target = this.canBeAttacked(u, foe) ? foe : null;
    else if (u.taunt && tauntHolds && !healer) u.target = u.taunt.by;
    else if (
      u.def.targeting === 'lowestHp' || // health changes all the time: look again at every act
      !u.target ||
      u.target === u ||
      !(healer ? u.target.alive && u.target.team === u.team : this.canBeAttacked(u, u.target)) ||
      (!this.canHit(u, u.target) && !sent) ||
      (healer && u.target.hp >= this.maxHp(u.target) && this.hurtAllies(u).length > 0)
    )
      u.target = this.pickTarget(u);
    else if (u.def.targeting === 'adjacentFirst' && cheb(u.cell, u.target.cell) > 1) {
      // Bow by default, but an enemy that steps up gets the blade.
      const close = this.enemiesInReach(u).filter((o) => cheb(u.cell, o.cell) <= 1);
      if (close.length > 0) u.target = this.pickNearest(u, close);
    }
    const target = u.target;
    if (!target) {
      if (foe) return;
      // Every enemy left is hidden in forest (spec 0036): walk at the nearest one to find it.
      if (!healer && t >= u.rootUntil && u.stats.moveSpeed > 0) {
        const lurker = this.nearestOf(
          u,
          this.units.filter((o) => o.alive && o.team !== u.team && o.covered),
        );
        if (lurker) this.moveToward(u, lurker, 1, 1);
      }
      return;
    }
    // In a duel, a foe too close to aim at is not swapped for another: it is not attacked at all.
    const blind = foe !== null && cheb(u.cell, target.cell) < u.stats.minRange;
    const inRange = !blind && this.canHit(u, target);

    const castsLeft = u.ability.maxCasts === undefined || u.casts < u.ability.maxCasts;
    const silenced = t < u.silenceUntil;
    if (
      castsLeft &&
      !silenced &&
      u.stats.maxMana > 0 &&
      u.mana >= u.stats.maxMana &&
      (inRange || !u.abilityNeedsTarget)
    ) {
      // A targeted spell is aimed: face the target first.
      if (u.abilityNeedsTarget && this.turnToward(u, target)) return;
      this.cast(u, false);
      return;
    }
    if (inRange) {
      // The unit squares up when it is ready to strike, so a turn delays that strike.
      if (t >= u.readyAt && !this.turnToward(u, target)) this.attack(u, target);
      return;
    }
    // Still riding (reposition, which keeps attacking on the way): no new walk until it arrives.
    if (t < u.rootUntil || u.stats.moveSpeed <= 0 || t < u.travelUntil) return;
    if (foe) {
      if (!blind) this.moveToward(u, foe, 1, u.stats.range);
      return;
    }
    // A healer walks until its ally is in reach, a unit hunting ranged enemies or sent at one walks at its prey;
    // everyone else walks into range of any enemy (or does, when the way to its pick is blocked).
    const chase = healer || sent || u.def.targeting === 'rangedFirst';
    if (chase && this.moveToward(u, target, 1, u.stats.range)) return;
    if (healer) return;
    if (chase) {
      // The prey can't be reached: take on whoever is in the way (kept until it dies or leaves).
      const alt = this.pickNearest(u);
      if (alt) u.target = alt;
      if (alt && this.within(u.cell, alt.cell, u.stats.range)) return;
    }
    this.moveToward(u);
  }

  /** The turn of a unit that never attacks nor walks (the King, spec 0127): no target, only its cast when its mana is full. */
  reign(u: Unit): void {
    u.target = null;
    const castsLeft = u.ability.maxCasts === undefined || u.casts < u.ability.maxCasts;
    if (castsLeft && this.tick >= u.silenceUntil && u.stats.maxMana > 0 && u.mana >= u.stats.maxMana)
      this.cast(u, false);
  }

  /**
   * Turn in place to face `target`, if not already facing it. Returns true when a turn started:
   * the unit is busy until it completes, then acts again.
   */
  turnToward(u: Unit, target: Unit): boolean {
    if (target === u) return false;
    const want = facingTo(u.cell, target.cell);
    const diff = Math.abs(angleDiff(want, u.facing));
    if (diff < 1) return false;
    const perTick = this.turnSpeed(u) / this.tps;
    const ticks = perTick > 0 ? Math.max(1, Math.ceil(diff / perTick)) : 0;
    const from = u.facing;
    u.facing = want;
    if (ticks === 0) return false;
    u.busyUntil = Math.max(u.busyUntil, this.tick + ticks);
    this.emit({
      type: 'unitTurned',
      tick: this.tick,
      uid: u.uid,
      from,
      facing: want,
      untilTick: this.tick + ticks,
    });
    return true;
  }

  /** Degrees per second this unit turns (its character's turn speed, after modifiers). */
  turnSpeed(u: Unit): number {
    return u.stats.turnSpeed;
  }

  /** Stealthed, or hidden in forest (spec 0036): enemies cannot pick it as a target from afar. */
  hidden(u: Unit): boolean {
    return this.tick < u.stealthUntil || u.covered || this.lifted(u);
  }

  /** One tick of a lift: every running timer of `u` moves on by a tick, so none runs out while it is lifted. */
  pauseOneTick(u: Unit): void {
    const t = this.tick;
    const later = (until: number): number => (until > t ? until + 1 : until);
    u.stunUntil = later(u.stunUntil);
    u.rootUntil = later(u.rootUntil);
    u.stealthUntil = later(u.stealthUntil);
    u.silenceUntil = later(u.silenceUntil);
    u.sleepUntil = later(u.sleepUntil);
    u.fadeAt = later(u.fadeAt);
    if (u.twin) u.twin.until = later(u.twin.until);
    u.readyAt = later(u.readyAt);
    u.busyUntil = later(u.busyUntil);
    if (u.taunt) u.taunt.until = later(u.taunt.until);
    for (const s of u.statuses) if (s.until !== null) s.until = later(s.until);
    for (const d of u.dots)
      if (d.until > t) {
        d.until += 1;
        d.nextPulse += 1;
      }
    for (const el of AILMENT_ELEMENTS) {
      const pile = u.piles[el];
      if (pile && pile.until > t) {
        pile.until += 1;
        pile.nextPulse += 1;
      }
    }
    for (const s of u.shields) if (s.until !== null) s.until = later(s.until);
    for (const r of u.regs) if (r.te.trigger === 'onInterval') r.nextTick = later(r.nextTick);
    if (u.boss) u.boss.nextAt.forEach((at, i, all) => (all[i] = later(at)));
  }

  /** Lifted after a catch (spec 0044): out of reach, idle, untouchable. */
  lifted(u: Unit): boolean {
    return this.tick < u.liftedUntil;
  }

  /**
   * The enemy with the most enemies within 1 cell of it (spec 0049, Blizzard): ties nearest the owner,
   * then uid.
   */
  densest(owner: Unit): Unit | null {
    const foes = this.enemiesOf(owner).filter((u) => !this.untouchable(u));
    let best: Unit | null = null;
    let bestN = -1;
    let bestD = Infinity;
    for (const f of foes) {
      const n = foes.filter((o) => o !== f && cheb(o.cell, f.cell) <= 1).length;
      const d = cheb(owner.cell, f.cell);
      if (n > bestN || (n === bestN && (d < bestD || (d === bestD && best !== null && f.uid < best.uid)))) {
        best = f;
        bestN = n;
        bestD = d;
      }
    }
    return best;
  }

  /** Fimbulwinter (spec 0049): the next row of living enemies, front to back, takes the chill. */
  winterPulse(owner: Unit, effects: readonly Effect[], pc: ProcCtx): void {
    const foes = this.enemiesOf(owner).filter((u) => !this.untouchable(u));
    if (foes.length === 0) return;
    // Front first: the enemy rows nearest the owner's half (the player's half is the high rows).
    const front = owner.team === 'player' ? -1 : 1;
    const rows = [...new Set(foes.map((u) => u.cell.y))].sort((a, b) => (a - b) * front);
    const last = owner.winterLastRow;
    const next = last === null ? rows[0] : (rows.find((r) => (r - last) * front > 0) ?? rows[0]);
    if (next === undefined) return;
    owner.winterLastRow = next;
    for (const u of foes.filter((o) => o.cell.y === next))
      for (const e of effects) if (u.alive) this.apply(owner, u, e, pc, 0);
  }

  /** Chilled (spec 0048, 0055): carries at least config `chilledAt` frost stacks. */
  chilled(u: Unit): boolean {
    const pile = u.piles.frost;
    return (
      !!pile &&
      pile.until > this.tick &&
      pile.stacks.length >= (this.ctx.config.ailments.frost.chilledAt ?? 1)
    );
  }

  /** Hew breaks the ice (spec 0048): the frost on `u` ends now, its slow lifted at once. */
  breakChill(u: Unit): void {
    if (!u.piles.frost) return;
    delete u.piles.frost;
    this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: 'frost' });
    this.recompute(u);
  }

  /** One pulse of a pile: each applier deals its own stacks, in the order its first stack landed. */
  pulsePile(u: Unit, el: AilmentElement, pile: Pile): void {
    const rule = this.ctx.config.ailments[el];
    const mult = rule.movingMult !== undefined && this.tick < u.travelUntil ? rule.movingMult : 1;
    const bySource = new Map<Unit, { amount: number; seq: number }>();
    for (const s of pile.stacks) {
      const cur = bySource.get(s.source);
      if (cur) {
        cur.amount += s.perPulse;
        cur.seq = Math.min(cur.seq, s.seq);
      } else bySource.set(s.source, { amount: s.perPulse, seq: s.seq });
    }
    const order = [...bySource.entries()].sort((a, b) => a[1].seq - b[1].seq);
    for (const [src, v] of order) {
      if (!u.alive) return;
      this.damage(src, u, v.amount * mult, rule.damageType, 'dot', 0);
      this.startPhases();
    }
  }

  /**
   * Add stacks to `target`'s pile (spec 0055): up to the cap, then each new stack replaces the weakest
   * (the oldest among equals) when stronger. Every application resets the timer.
   */
  addStacks(
    target: Unit,
    el: AilmentElement,
    adds: readonly { readonly source: Unit; readonly perPulse: number }[],
    opts: { spreads: boolean; burst: number; copied: boolean; coughs?: boolean },
  ): void {
    const first = adds[0];
    if (!first) return;
    const t = this.tick;
    const rule = this.ctx.config.ailments[el];
    const until = t + this.sec(rule.durationSec);
    let pile = target.piles[el];
    const before = pile?.stacks.length ?? 0;
    if (!pile) {
      pile = {
        stacks: [],
        until,
        nextPulse: t + this.sec(0.5),
        spreads: false,
        burst: 0,
        coughs: false,
        floor: 0,
      };
      target.piles[el] = pile;
    }
    pile.until = until;
    if (!opts.copied) {
      pile.spreads ||= opts.spreads;
      pile.burst = Math.max(pile.burst, opts.burst);
      pile.coughs ||= opts.coughs ?? false;
    }
    for (const add of adds) {
      const { source } = add;
      const perPulse = Math.max(add.perPulse, pile.floor);
      const stack: Stack = { source, perPulse, copied: opts.copied, seq: this.stackSeq++ };
      if (pile.stacks.length < rule.cap) {
        pile.stacks.push(stack);
        continue;
      }
      let weak = 0;
      for (let j = 1; j < pile.stacks.length; j++) {
        const a = pile.stacks[j];
        const w = pile.stacks[weak];
        if (a && w && (a.perPulse < w.perPulse || (a.perPulse === w.perPulse && a.seq < w.seq))) weak = j;
      }
      const w = pile.stacks[weak];
      if (w && perPulse > w.perPulse) pile.stacks[weak] = stack;
    }
    this.emitPile(target, el, pile, first.source);
    if (pile.stacks.length !== before) this.recompute(target);
  }

  /** Every stack on `target` deals at least `perPulse` from now on (Plague Flask), and so does each new one. */
  worsenPile(source: Unit, target: Unit, el: AilmentElement, perPulse: number): void {
    const pile = target.piles[el];
    if (!pile) return;
    pile.floor = Math.max(pile.floor, perPulse);
    pile.stacks = pile.stacks.map((s) => ({ ...s, perPulse: Math.max(s.perPulse, pile.floor) }));
    this.emitPile(target, el, pile, source);
  }

  emitPile(target: Unit, el: AilmentElement, pile: Pile, source: Unit): void {
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: target.uid,
      status: el,
      untilTick: pile.until,
      source: source.uid,
      stacks: pile.stacks.length,
      damagePerSec: pile.stacks.reduce((sum, s) => sum + s.perPulse, 0) * 2,
    });
  }

  /** Drop every ailment on `u` (death, a revive, a collapse), with an end event per pile. */
  clearPiles(u: Unit): boolean {
    let any = false;
    for (const el of AILMENT_ELEMENTS) {
      if (!u.piles[el]) continue;
      delete u.piles[el];
      any = true;
      this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: el });
    }
    return any;
  }

  /** Takes no damage and no control effects from enemies (a lift, or a last stand, spec 0046). */
  untouchable(u: Unit): boolean {
    return this.tick < u.untouchableUntil;
  }

  /**
   * The Paladin who takes a share of a blow on `target` (spec 0046): its nearest living ally with an oath
   * in reach (ties by uid), never itself, never for a summon or another oath bearer, not while lifted or
   * untouchable.
   */
  oathFor(target: Unit): Unit | null {
    if (target.summoned || target.def.passive?.oath) return null;
    let best: Unit | null = null;
    let bestD = Infinity;
    for (const o of this.oathBearers) {
      const oath = o.def.passive?.oath;
      if (!oath || !o.alive || o === target || o.team !== target.team || this.untouchable(o)) continue;
      const d = cheb(o.cell, target.cell);
      if (d > oath.radius) continue;
      if (d < bestD || (d === bestD && best !== null && o.uid < best.uid)) {
        best = o;
        bestD = d;
      }
    }
    return best;
  }

  /** The enemy of `owner` nearest `from` that can be hit and passes `ok` (ties by uid). */
  nearestFoe(owner: Unit, from: Cell, ok: (o: Unit) => boolean): Unit | null {
    let best: Unit | null = null;
    for (const o of this.enemiesOf(owner)) {
      if (!o.alive || this.lifted(o) || this.hiddenFrom(owner, o) || !ok(o)) continue;
      const d = cheb(o.cell, from) - (best ? cheb(best.cell, from) : Infinity);
      if (d < 0 || (d === 0 && best !== null && o.uid < best.uid)) best = o;
    }
    return best;
  }

  /** A Hew that broke the ice goes on from one chilled enemy to the next within `reach`, once each (Frostbane). */
  hewOn(
    owner: Unit,
    first: Unit,
    e: Extract<Effect, { type: 'damage' }>,
    reach: number,
    pc: ProcCtx,
    prevDamage: number,
  ): number {
    const blow: Effect = { ...e, breakChill: { bonusPct: e.breakChill?.bonusPct ?? 0 } };
    const seen = new Set([first]);
    let dealt = 0;
    for (let from: Unit | null = first; from && owner.alive;) {
      const at: Cell = from.cell;
      from = this.nearestFoe(owner, at, (o) => !seen.has(o) && cheb(o.cell, at) <= reach && this.chilled(o));
      if (!from) break;
      seen.add(from);
      dealt += this.apply(owner, from, blow, pc, prevDamage);
    }
    return dealt;
  }

  /** The last stand ends (spec 0046): every ally beside it is healed by a share of what it took for them. */
  endLastStand(u: Unit): void {
    const t = this.tick;
    u.standEndsAt = -1;
    this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'untouchable' });
    const oath = u.def.passive?.oath;
    if (!oath || !u.alive || this.lifted(u)) return;
    this.fire(u, 'onStandEnd', { cause: 'item', depth: 0 });
    const amount = u.absorbed * atLevel(oath.lastStand.healShare, u.level);
    if (amount <= 0) return;
    for (const a of this.alliesOf(u))
      if (a !== u && !a.summoned && !this.lifted(a) && cheb(a.cell, u.cell) <= oath.radius)
        this.heal(u, a, amount);
  }

  /**
   * Who catches `target` when it would die (spec 0044): its living ally with catches left, nearest to it
   * (ties by uid), never itself, never for a summon or a unit caught before.
   */
  catcherFor(target: Unit): Unit | null {
    if (target.summoned || target.caught) return null;
    let best: Unit | null = null;
    let bestD = Infinity;
    for (const o of this.units) {
      if (!o.alive || o === target || o.team !== target.team || o.catchesLeft <= 0) continue;
      const d = cheb(o.cell, target.cell);
      if (d < bestD) {
        best = o;
        bestD = d;
      }
    }
    return best;
  }

  /** `catcher` catches `u` (left at 1 health by the caller): lifted for a moment, then set down beside them. */
  catchUnit(catcher: Unit, u: Unit): void {
    const t = this.tick;
    catcher.catchesLeft -= 1;
    u.caught = true;
    u.liftedBy = catcher;
    u.liftedUntil = t + this.sec(1.5);
    u.untouchableUntil = Math.max(u.untouchableUntil, u.liftedUntil);
    u.target = null;
    u.charge = null;
    this.emit({ type: 'caught', tick: t, uid: u.uid, catcher: catcher.uid });
    this.emit({
      type: 'statusApplied',
      tick: t,
      uid: u.uid,
      status: 'lifted',
      untilTick: u.liftedUntil,
      source: catcher.uid,
    });
  }

  /** The lift ends: set down on the free cell nearest the catcher (else where it was), then `onCatch`. */
  land(u: Unit): void {
    const t = this.tick;
    const by = u.liftedBy;
    u.liftedBy = null;
    this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'lifted' });
    if (!u.alive || !by) return;
    let to: Cell = u.cell;
    let bestD = cheb(u.cell, by.cell);
    for (let y = 0; y < BOARD_H; y++)
      for (let x = 0; x < BOARD_W; x++) {
        if (this.grid.has(y * BOARD_W + x) || this.blocked(x, y) || !this.sameSide(u.cell, x, y)) continue;
        const d = cheb({ x, y }, by.cell);
        if (d < bestD) {
          bestD = d;
          to = { x, y };
        }
      }
    if (to !== u.cell) {
      const from = u.cell;
      this.grid.delete(cellKey(from));
      u.cell = to;
      this.grid.set(cellKey(to), u);
      u.facing = facingTo(to, by.cell);
      this.emit({ type: 'unitMoved', tick: t, uid: u.uid, from, to, arriveTick: t + 1, leap: true });
      this.moved(u, t + 1);
      this.updateCover(u);
    }
    u.target = null;
    const steps = by.def.passive?.onCatch;
    if (steps?.length) this.runSteps(by, steps, { cause: 'trait', depth: 0, eventTarget: u }, [u]);
  }

  /** The enemy a tunnel heads for: the farthest it can pick (ties at random), else any enemy alive. */
  tunnelMark(u: Unit): Unit | null {
    const alive = this.enemiesOf(u).filter((o) => o.alive);
    const seen = alive.filter((o) => this.canBeAttacked(u, o) && !this.down(o));
    const cands = seen.length > 0 ? seen : alive;
    const far = Math.max(...cands.map((o) => cheb(u.cell, o.cell)));
    const tied = cands.filter((o) => cheb(u.cell, o.cell) === far);
    return tied.length > 1 ? this.rng.pick(tied) : (tied[0] ?? null);
  }

  /** One tick underground (spec 0112): a cell toward its mark on each step, and up once beside it. */
  dig(u: Unit, tun: Tunnel): void {
    const t = this.tick;
    // Its mark died: on to the next one, the nearest to where it is now.
    if (!tun.mark.alive) {
      const next = this.nearestOf(
        u,
        this.enemiesOf(u).filter((o) => o.alive),
      );
      if (next) tun.mark = next;
    }
    if (tun.mark.alive && cheb(u.cell, tun.mark.cell) > 1) {
      if (t < tun.nextStep) return;
      const from = u.cell;
      const to = {
        x: from.x + Math.sign(tun.mark.cell.x - from.x),
        y: from.y + Math.sign(tun.mark.cell.y - from.y),
      };
      u.cell = to;
      tun.nextStep = t + tun.stepTicks;
      this.emit({ type: 'unitMoved', tick: t, uid: u.uid, from, to, arriveTick: tun.nextStep });
      return;
    }
    if (t >= tun.nextStep) this.digUp(u, tun);
  }

  /** Come up on the free cell nearest the mark (spec 0112), then run the tunnel's steps on it. */
  digUp(u: Unit, tun: Tunnel): void {
    const t = this.tick;
    const mark = tun.mark;
    u.tunnel = null;
    u.undergroundTicks = t - tun.since;
    u.liftedUntil = t;
    u.untouchableUntil = t;
    let to: Cell | null = null;
    let bestD = Infinity;
    for (let y = 0; y < BOARD_H; y++)
      for (let x = 0; x < BOARD_W; x++) {
        if (this.grid.has(y * BOARD_W + x) || this.blocked(x, y)) continue;
        // Nearest the mark first, then nearest where it dug to.
        const d = cheb({ x, y }, mark.cell) * 100 + cheb({ x, y }, u.cell);
        if (d < bestD) {
          bestD = d;
          to = { x, y };
        }
      }
    const from = u.cell;
    if (to) u.cell = to;
    this.grid.set(cellKey(u.cell), u);
    u.facing = facingTo(u.cell, mark.cell);
    this.emit({ type: 'unitMoved', tick: t, uid: u.uid, from, to: u.cell, arriveTick: t + 1, leap: true });
    this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: 'tunnel' });
    this.moved(u, t + 1);
    this.updateCover(u);
    u.target = mark.alive ? mark : null;
    this.runSteps(u, tun.steps, { cause: 'trait', depth: 0, eventTarget: mark });
  }

  /** A blow from a unit with a minimum range (a siege machine) more than a cell away (spec 0045). */
  fromAfar(src: Unit | null, target: Unit): boolean {
    return src !== null && src.stats.minRange > 0 && cheb(src.cell, target.cell) > 1;
  }

  /** Hidden from `viewer`: a unit hidden in forest can still be picked by an enemy right next to it. */
  hiddenFrom(viewer: Unit, u: Unit): boolean {
    if (this.lifted(u)) return true;
    // The Dream (spec 0126): a unit in the other world can't be picked.
    if (this.anySleep && !this.sameWorld(viewer, u)) return true;
    if (this.tick < u.stealthUntil || this.tick < u.etherealUntil) return true;
    return u.covered && cheb(viewer.cell, u.cell) > 1;
  }

  /**
   * Whether `viewer` may target this unit with an attack: alive and not hidden from it. Any future
   * reason a unit can't be attacked (invulnerability, ...) belongs here.
   */
  canBeAttacked(viewer: Unit, u: Unit): boolean {
    return u.alive && !this.hiddenFrom(viewer, u);
  }

  /**
   * A new target: the nearest enemy within reach (adjacent for melee, within range for ranged), a
   * random one of the equally near; with none in reach, the nearest enemy, to walk toward.
   */
  pickTarget(u: Unit): Unit | null {
    const how = u.def.targeting ?? 'nearest';
    const lord = u.riser;
    if (lord?.def.passive?.graveMark?.hunt) {
      const marked = this.nearestOf(
        u,
        this.units.filter(
          (o) =>
            o.team !== u.team &&
            this.canBeAttacked(u, o) &&
            o.statuses.some((s) => s.id === 'grave_mark' && s.source === lord.uid),
        ),
      );
      if (marked) return marked;
    }
    if (how === 'allies') return this.pickAlly(u);
    if (how === 'rangedFirst') {
      // Straight for the nearest enemy that attacks from range, wherever it stands.
      const ranged = this.nearestOf(
        u,
        this.units.filter((o) => o.team !== u.team && this.canBeAttacked(u, o) && o.stats.range > 1),
      );
      if (ranged) return ranged;
    }
    const reach = this.enemiesInReach(u);
    if (how === 'adjacentFirst') {
      const close = reach.filter((o) => cheb(u.cell, o.cell) <= 1);
      if (close.length > 0) return this.pickNearest(u, close);
    }
    if (how === 'farthestInReach' && reach.length > 0) {
      // The farthest enemy it can hit without moving (ties: a random one of them).
      const far = Math.max(...reach.map((o) => cheb(u.cell, o.cell)));
      const best = reach.filter((o) => cheb(u.cell, o.cell) === far);
      return best.length === 1 ? (best[0] ?? null) : this.rng.pick(best);
    }
    if (how === 'lowestHp' && reach.length > 0) {
      const least = Math.min(...reach.map((o) => o.hp));
      const weak = reach.filter((o) => o.hp === least);
      // On a tie it stays on the one it is already shooting, so two equal foes don't make it dither.
      return u.target && weak.includes(u.target) ? u.target : this.nearestOf(u, weak);
    }
    return this.pickNearest(u, reach);
  }

  /** Enemies this unit can attack from where it stands (uid order). */
  enemiesInReach(u: Unit): Unit[] {
    return this.units.filter((o) => o.team !== u.team && this.canBeAttacked(u, o) && this.canHit(u, o));
  }

  /**
   * Whether `target` is within this unit's reach from where it stands: no farther than its range and no
   * nearer than its minimum range (spec 0045). The one rule for picking and keeping a target.
   */
  canHit(u: Unit, target: Unit): boolean {
    return this.within(u.cell, target.cell, u.stats.range) && !this.tooClose(u, target);
  }

  /**
   * Nearer than the minimum range while another enemy stands farther out. With every enemy it could
   * pick that close, a siege machine fires point blank instead of standing idle (2026-12-11).
   */
  tooClose(u: Unit, target: Unit): boolean {
    const min = u.stats.minRange;
    if (min <= 0 || cheb(u.cell, target.cell) >= min) return false;
    return this.units.some(
      (o) =>
        o.team !== u.team &&
        this.canBeAttacked(u, o) &&
        cheb(u.cell, o.cell) >= min &&
        this.within(u.cell, o.cell, u.stats.range),
    );
  }

  /**
   * The default pick: the nearest enemy in reach (a random one of the equally near, 2026-12-13; it was
   * any enemy in reach, spec 0003), else the nearest enemy. A unit with a minimum range (spec 0045)
   * never falls back to one it can't hit.
   */
  pickNearest(u: Unit, reach: readonly Unit[] = this.enemiesInReach(u)): Unit | null {
    if (reach.length === 1) return reach[0] ?? null;
    if (reach.length > 1) {
      const near = Math.min(...reach.map((o) => cheb(u.cell, o.cell)));
      const best = reach.filter((o) => cheb(u.cell, o.cell) === near);
      // `this.units` is in uid order, so the draw is stable.
      return best.length === 1 ? (best[0] ?? null) : this.rng.pick(best);
    }
    if (u.stats.minRange > 0 || u.def.targeting === 'randomShot') return null;
    return this.nearestEnemy(u);
  }

  /** Hurt allies (not itself) within this unit's reach. */
  hurtAllies(u: Unit): Unit[] {
    return this.units.filter(
      (o) =>
        o.alive &&
        o.team === u.team &&
        o !== u &&
        o.hp < this.maxHp(o) &&
        this.within(u.cell, o.cell, u.stats.range),
    );
  }

  /** The unit in `cands` nearest to `u` (ties: the lowest uid), or null. */
  nearestOf(u: Unit, cands: readonly Unit[]): Unit | null {
    let best: Unit | null = null;
    let bestD = Infinity;
    for (const o of cands) {
      const d = cheb(u.cell, o.cell);
      if (d < bestD) {
        best = o;
        bestD = d;
      }
    }
    return best;
  }

  /**
   * A healer's target: among allies in reach, the hurt ones before the unhurt and melee before
   * ranged (a random one of the best group); with none in reach, the nearest ally, to walk toward.
   * Never itself.
   */
  pickAlly(u: Unit): Unit | null {
    const allies = this.units.filter((o) => o.alive && o.team === u.team && o !== u);
    const reach = allies.filter((o) => cheb(u.cell, o.cell) <= u.stats.range);
    const hurt = reach.filter((o) => o.hp < this.maxHp(o));
    const base = hurt.length > 0 ? hurt : reach;
    const melee = base.filter((o) => o.stats.range <= 1);
    const pool = melee.length > 0 ? melee : base;
    if (pool.length === 1) return pool[0] ?? null;
    if (pool.length > 1) return this.rng.pick(pool);
    return this.nearestOf(u, allies);
  }

  /** A unit set off to a new cell, on its own or by force: it travels until `arrive` (bleed, spec 0055). */
  moved(u: Unit, arrive: number): void {
    u.travelUntil = Math.max(u.travelUntil, arrive);
    if (u.piece === 'pawn') this.promote(u);
    if (this.ties.length > 0) this.strainTies(u);
  }

  // ---------- held time and beams (spec 0166) ----------

  /** Hold `target`'s time; one already held stays as it is. */
  holdTime(owner: Unit, target: Unit, spec: Hold['spec']): void {
    if (!target.alive || target.hold || target.stats.hitsToBreak > 0) return;
    const until = this.tick + this.sec(atLevel(spec.durationSec, owner.level));
    target.hold = { by: owner, until, spec, dealers: new Set(), amount: 0 };
    this.anyHold = true;
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: target.uid,
      status: 'held_time',
      untilTick: until,
      source: owner.uid,
    });
  }

  /** Whose held time a blow on `u` waits in: its own, or that of an ally next to it. */
  holdOver(u: Unit): Hold | null {
    if (!this.anyHold || this.releasing) return null;
    if (u.hold) return u.hold;
    const by = this.alliesOf(u).find((a) => a.alive && a.hold?.spec.allies && cheb(a.cell, u.cell) <= 1);
    return by?.hold ?? null;
  }

  /** The clock strikes: what was held lands. */
  release(u: Unit, h: Hold): void {
    u.hold = null;
    this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: 'held_time' });
    if (!u.alive) return;
    this.releasing = true;
    const foes = h.spec.toDealers
      ? [...h.dealers].filter((o) => o.alive && o.team !== u.team && !this.lifted(o))
      : this.enemiesOf(u).filter((o) => !this.lifted(o) && cheb(o.cell, u.cell) <= 1);
    const each = (h.amount * (h.spec.aroundPct ?? 0)) / 100 / Math.max(1, foes.length);
    for (const o of foes) if (o.alive) this.damage(u, o, each, 'true', 'trait', MAX_DEPTH);
    const by = h.by.team === u.team ? null : h.by;
    this.damage(by, u, (h.amount * h.spec.selfPct) / 100, 'true', 'dot', MAX_DEPTH);
    this.releasing = false;
  }

  /** Beams start to turn around `owner`, from where `target` stands. */
  startSweep(owner: Unit, target: Unit, spec: Sweep['spec'], depth: number): void {
    const from = turnOf(target.cell.x - owner.cell.x, target.cell.y - owner.cell.y);
    const until = this.tick + Math.max(1, this.sec(atLevel(spec.durationSec, owner.level)));
    const beams = spec.beams ?? 1;
    const w: Sweep = {
      owner,
      spec,
      from,
      since: this.tick,
      until,
      seen: Array.from({ length: beams }, () => new Set()),
      depth: depth + 1,
      on: null,
      left: spec.settle?.pulses ?? 0,
      nextAt: until,
    };
    this.sweeps.push(w);
    const { reach } = spec;
    this.emit({
      type: 'beamsTurned',
      tick: this.tick,
      uid: owner.uid,
      from,
      reach,
      beams,
      untilTick: until,
    });
    this.turnBeams(w);
  }

  /** One tick of a sweep: hit who the beams passed, then rest them on the most hurt enemy. */
  turnBeams(w: Sweep): void {
    const { owner, spec } = w;
    const pc: ProcCtx = { cause: 'ability', depth: w.depth };
    const inReach = (): Unit[] =>
      this.enemiesOf(owner).filter((o) => !this.lifted(o) && cheb(o.cell, owner.cell) <= spec.reach);
    const over = (): void => {
      this.sweeps = this.sweeps.filter((x) => x !== w);
    };
    if (!owner.alive) return over();
    const done = Math.min(1, (this.tick - w.since) / (w.until - w.since));
    // At rest they only hurt the one they rest on.
    if (this.tick <= w.until)
      w.seen.forEach((seen, beam) => {
        for (const o of inReach()) {
          const at = turnOf(o.cell.x - owner.cell.x, o.cell.y - owner.cell.y);
          if (seen.has(o) || (at - w.from - beam * 2 + 8) % 4 > done * 4) continue;
          seen.add(o);
          for (const e of spec.effects) if (o.alive) this.apply(owner, o, e, pc, 0);
        }
      });
    if (this.tick < w.nextAt) return;
    if (!spec.settle || w.left <= 0) return over();
    if (!w.on?.alive || cheb(w.on.cell, owner.cell) > spec.reach) {
      w.on = this.mostHurt(inReach());
      if (!w.on) return over();
      const untilTick = this.tick + this.sec(spec.settle.everySec) * (w.left - 1) + 1;
      this.emit({ type: 'beamsHeld', tick: this.tick, uid: owner.uid, target: w.on.uid, untilTick });
    }
    w.left -= 1;
    w.nextAt = this.tick + this.sec(spec.settle.everySec);
    for (const e of spec.settle.effects) if (w.on.alive) this.apply(owner, w.on, e, pc, 0);
  }

  // ---------- ties, zones and traps (spec 0166) ----------

  /** Bind `target` to the enemy of `owner` nearest it; with nobody there, nothing. */
  tie(owner: Unit, target: Unit, spec: TieEffect, depth: number): void {
    if (!target.alive || target.team === owner.team) return;
    const next = this.tieable(owner, target, []);
    if (!next) return;
    for (const old of this.ties.filter((x) => x.owner === owner)) this.untie(old);
    const until = this.tick + this.sec(atLevel(spec.durationSec, owner.level));
    const tie: Tie = { owner, spec, at: new Map(), until, depth: depth + 1 };
    this.ties.push(tie);
    this.bind(tie, target);
    this.bind(tie, next);
  }

  /** The unit nearest `to` on its side that `owner` can see and that is not in `out`. */
  tieable(owner: Unit, to: Unit, out: readonly Unit[]): Unit | null {
    return this.nearestOf(
      to,
      this.units.filter(
        (o) =>
          o.alive &&
          o !== to &&
          o.team === to.team &&
          !out.includes(o) &&
          !this.lifted(o) &&
          !this.down(o) &&
          !this.hiddenFrom(owner, o),
      ),
    );
  }

  bind(tie: Tie, u: Unit): void {
    tie.at.set(u, u.cell);
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: u.uid,
      status: 'tied',
      untilTick: tie.until,
      source: tie.owner.uid,
    });
  }

  untie(tie: Tie): void {
    this.ties = this.ties.filter((x) => x !== tie);
    for (const u of tie.at.keys())
      if (u.alive && !this.ties.some((x) => x.at.has(u)))
        this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: 'tied' });
  }

  /** `u` changed cells: its ties hurt for each cell it went away, and a tie it stepped into catches it. */
  strainTies(u: Unit): void {
    for (const tie of this.ties.slice()) {
      const pc: ProcCtx = { cause: 'ability', depth: tie.depth };
      const hurt = (o: Unit): void => {
        if (o.team !== tie.owner.team) for (const e of tie.spec.effects) this.apply(tie.owner, o, e, pc, 0);
      };
      const from = tie.at.get(u);
      const others = [...tie.at.keys()].filter((o) => o !== u && o.alive);
      if (from) {
        tie.at.set(u, u.cell);
        for (const o of others) {
          const cells = cheb(u.cell, o.cell) - cheb(from, o.cell);
          for (let i = 0; i < cells; i++) {
            hurt(u);
            hurt(o);
          }
        }
      } else if (
        tie.spec.catches &&
        u.alive &&
        u.team !== tie.owner.team &&
        others.some((a) => others.some((b) => a.uid < b.uid && between(u.cell, a.cell, b.cell)))
      ) {
        this.bind(tie, u);
        hurt(u);
      }
    }
  }

  /** A bound unit fell: the tie loosens, or drags the others to it and takes the next enemy. */
  tiedDied(u: Unit): void {
    for (const tie of this.ties.filter((x) => x.at.has(u))) {
      tie.at.delete(u);
      const left = [...tie.at.keys()].filter((o) => o.alive && o.team !== tie.owner.team);
      const first = left[0];
      if (tie.spec.drags && first) {
        for (const o of left)
          if (!this.untouchable(o) && !this.down(o)) this.slide(o, u, BOARD_H + BOARD_W, true, true);
        const next = this.tieable(tie.owner, first, left);
        if (next) {
          tie.until = this.tick + this.sec(atLevel(tie.spec.durationSec, tie.owner.level));
          for (const o of [...left, next]) this.bind(tie, o);
        }
      }
      if (tie.at.size < 2) this.untie(tie);
    }
  }

  /** Fire on every cell from the target to `beyond` cells behind it, seen from the owner (the Ember Monk). */
  setAblaze(owner: Unit, target: Unit, e: Extract<Effect, { type: 'blaze' }>, depth: number): void {
    const near = cheb(owner.cell, target.cell);
    const cells = lineCells(owner.cell, target.cell)
      .filter((c) => {
        const d = cheb(owner.cell, c);
        return d >= near && d <= near + e.beyond;
      })
      .sort((a, b) => cheb(owner.cell, a) - cheb(owner.cell, b));
    const { spreads, ...still } = e.zone;
    cells.forEach((c, i) =>
      this.openZone(owner, c, spreads && i === cells.length - 1 ? e.zone : still, depth),
    );
  }

  /** The fire at the head of the line lights the next cell toward the nearest enemy not yet in it, and leads from there. */
  spreadZone(z: Zone): void {
    const from = z.cell;
    const lit = new Set(this.zones.filter((o) => o.owner === z.owner).map((o) => cellKey(o.cell)));
    const foes = this.units.filter(
      (o) => o.alive && o.team !== z.owner.team && !this.lifted(o) && !lit.has(cellKey(o.cell)),
    );
    let near: Unit | null = null;
    for (const o of foes) {
      const d = cheb(from, o.cell);
      if (d > 0 && (!near || d < cheb(from, near.cell))) near = o;
    }
    if (!near) return;
    const cell = { x: from.x + Math.sign(near.cell.x - from.x), y: from.y + Math.sign(near.cell.y - from.y) };
    if (lit.has(cellKey(cell)) || this.blocked(cell.x, cell.y)) return;
    z.leads = false;
    this.zones.push({
      ...z,
      cell,
      seen: new Set(),
      leads: true,
      nextAt: this.tick + this.sec(z.spec.everySec),
    });
  }

  erupt(owner: Unit, e: Extract<Effect, { type: 'erupt' }>, pc: ProcCtx): number {
    const mine = this.zones.filter((z) => z.owner === owner);
    if (mine.length === 0) return 0;
    this.zones = this.zones.filter((z) => z.owner !== owner);
    for (const z of mine)
      this.emit({
        type: 'zonePulsed',
        tick: this.tick,
        uid: owner.uid,
        cell: { ...z.cell },
        radius: 1,
        untilTick: this.tick,
      });
    let dealt = 0;
    for (const o of this.enemiesOf(owner))
      if (!this.lifted(o) && mine.some((z) => cheb(z.cell, o.cell) <= 1))
        for (const f of e.effects) if (o.alive) dealt += this.apply(owner, o, f, pc, 0);
    return dealt;
  }

  openZone(owner: Unit, cell: Cell, spec: ZoneEffect, depth: number, on: Unit | null = null): void {
    const zone: Zone = {
      owner,
      on,
      cell: { ...cell },
      leads: spec.spreads ?? false,
      spec,
      seen: new Set(),
      left: Math.round(atLevel(spec.pulses, owner.level)),
      nextAt: this.tick,
      depth: depth + 1,
    };
    this.zones.push(zone);
    this.pulseZone(zone);
  }

  pulseZone(z: Zone): void {
    z.left -= 1;
    z.nextAt = this.tick + this.sec(z.spec.everySec);
    if (z.left <= 0) this.zones = this.zones.filter((x) => x !== z);
    else if (z.leads) this.spreadZone(z);
    const cell = { ...(z.on ? z.on.cell : z.cell) };
    this.emit({
      type: 'zonePulsed',
      tick: this.tick,
      uid: z.owner.uid,
      cell,
      radius: z.spec.radius,
      ...(z.spec.shape ? { shape: z.spec.shape } : {}),
      untilTick: z.left > 0 ? z.nextAt : this.tick,
    });
    const pc: ProcCtx = { cause: 'ability', depth: z.depth };
    const inside = (c: Cell): boolean =>
      z.spec.shape === 'diagonals'
        ? Math.abs(c.x - cell.x) === Math.abs(c.y - cell.y)
        : cheb(c, cell) <= z.spec.radius;
    const hit = this.units.filter((o) => o.alive && !this.lifted(o) && inside(o.cell));
    for (const o of hit) {
      if (z.spec.once && z.seen.has(o)) continue;
      z.seen.add(o);
      const effects = o.team === z.owner.team ? (z.spec.allies ?? []) : z.spec.effects;
      for (const e of effects) if (o.alive) this.apply(z.owner, o, e, pc, 0);
    }
  }

  /** A root that leaves a trap ended (the Thorn Matriarch): the trap stays where `u` stands. */
  leaveTrap(u: Unit): void {
    const trap = u.rootLeaves;
    u.rootLeaves = null;
    if (!trap || !trap.by.alive || trap.by.team === u.team) return;
    if (this.runes.some((r) => cellKey(r.cell) === cellKey(u.cell))) return;
    this.placeRune(trap.by, u.cell, trap.spec, trap.depth);
  }

  /** All the damage an ailment still had to deal, now (the Bramble Stalker). */
  detonate(owner: Unit, target: Unit, e: Extract<Effect, { type: 'detonate' }>, pc: ProcCtx): number {
    const pile = target.piles[e.element];
    if (!target.alive || !pile) return 0;
    const total = this.pileLeft(target, e.element);
    delete target.piles[e.element];
    this.emit({ type: 'statusEnded', tick: this.tick, uid: target.uid, status: e.element });
    this.recompute(target);
    const damageType = this.ctx.config.ailments[e.element].damageType;
    const dealt = this.apply(owner, target, { type: 'damage', amount: { flat: total }, damageType }, pc, 0);
    if (e.healPct !== undefined && dealt > 0)
      this.heal(owner, owner, (dealt * atLevel(e.healPct, owner.level)) / 100);
    return dealt;
  }

  /** What an ailment on `u` still has to deal if it stands still. */
  pileLeft(u: Unit, el: AilmentElement): number {
    const pile = u.piles[el];
    if (!pile) return 0;
    const pulses = Math.max(
      0,
      Math.floor((pile.until - Math.max(this.tick, pile.nextPulse)) / this.sec(0.5)) + 1,
    );
    return pile.stacks.reduce((n, s) => n + s.perPulse, 0) * pulses;
  }

  nearestEnemy(u: Unit): Unit | null {
    let best: Unit | null = null;
    let bestD = Infinity;
    for (const o of this.units) {
      if (o.team === u.team || !this.canBeAttacked(u, o)) continue;
      const d = cheb(u.cell, o.cell);
      if (d < bestD) {
        best = o;
        bestD = d;
      }
    }
    return best;
  }

  attack(u: Unit, target: Unit): void {
    if (u.def.passive?.piece?.noAttack) return;
    const t = this.tick;
    const ranged = u.stats.range > 1;
    const b = this.ctx.config.battle;
    const delay = Math.max(
      1,
      ranged
        ? this.sec(b.rangedWindupSec) +
            Math.round(b.projectileSecPerCell * this.tps * cheb(u.cell, target.cell))
        : this.sec(b.meleeWindupSec),
    );
    // Attacks in a row on the same target speed up (rampAttackSpeed), up to the cap.
    if (u.streakTarget === target) u.streak++;
    else {
      u.streakTarget = target;
      u.streak = 1;
    }
    const ramp = 1 + Math.min(u.stats.rampCap, u.stats.rampAttackSpeed * (u.streak - 1)) / 100;
    // Bogged down in mud: slower attacks (spec 0036).
    const bog = this.terrainAt(u.cell.x, u.cell.y) === 'mud' ? 1 - this.ctx.config.terrain.mudAttackSpeed : 1;
    u.readyAt = t + this.tps / (u.stats.attackSpeed * bog * b.attackTempo * ramp);
    // Committed to the swing until it lands (or the shot leaves), then a short recovery: no
    // casting or moving mid-attack, so every swing reads in full.
    const committed = ranged ? this.sec(b.rangedWindupSec) : delay;
    u.busyUntil = Math.max(u.busyUntil, t + committed + this.sec(b.attackRecoverSec));
    const shape = target.team !== u.team ? u.def.attackShape : undefined;
    if (shape) {
      // A shaped shot (spec 0045): the bolt's line or the stone's cells, fixed now. A marked stone lands
      // after its warning; the rest after the flight, never longer than the windup and half a second.
      const cells =
        shape.kind === 'line' ? lineCells(u.cell, target.cell) : areaCells(target.cell, shape.radius);
      const marked = shape.kind === 'splash' && shape.delaySec !== undefined;
      const land =
        shape.kind === 'splash' && shape.delaySec !== undefined
          ? t + this.sec(shape.delaySec)
          : t + Math.min(delay, this.sec(b.rangedWindupSec + 0.5));
      this.emit({
        type: 'attack',
        tick: t,
        uid: u.uid,
        target: target.uid,
        ranged,
        hitTick: land,
        shape: shape.kind,
        cells: cells.map((c) => ({ ...c })),
      });
      this.launch(u, target, cells, land, marked, 'attack', 0);
      this.reveal(u);
    } else {
      this.emit({ type: 'attack', tick: t, uid: u.uid, target: target.uid, ranged, hitTick: t + delay });
      this.reveal(u);
      this.pending.push({
        at: t + delay,
        attacker: u,
        target,
        extra: false,
        // Every third hit captures too (spec 0127).
        capture: u.capture || (this.isMember(u) && (u.attacks + 1) % CAPTURE_EVERY === 0),
        heals: target.team === u.team,
      });
    }
    u.capture = false;
    this.gainMana(u, (b.manaPerAttack / b.attackTempo) * u.stats.manaGainMult);
    // A healer's swing at an ally is a heal, not an attack: no attack procs.
    if (target.team !== u.team) this.fire(u, 'onAttack', { cause: 'item', eventTarget: target, depth: 0 });
    // An ability cast every Nth attack (Chūnin's shuriken): free, instant, the target stays.
    if (this.cannons[u.team]?.unit === u)
      for (const a of this.alliesOf(u))
        if (a !== u) this.fire(a, 'onCannonFire', { cause: 'item', eventTarget: target, depth: 0 });
    u.attacks++;
    const every = u.ability.everyAttacks;
    if (every && u.attacks % every === 0 && u.alive && this.tick >= u.silenceUntil) this.castFree(u);
    // Every shot at a new random enemy (spec 0045): the next act picks again.
    if (u.def.targeting === 'randomShot') u.target = null;
  }

  /** Cast the ability without mana, cast lock or a change of target. */
  castFree(u: Unit): void {
    const pc: ProcCtx = { cause: 'ability', depth: 0, castId: this.castSeq++ };
    const first = u.ability.steps[0];
    const firstTargets = first ? this.select(u, first.target, pc, []) : [];
    this.emit({
      type: 'abilityCast',
      tick: this.tick,
      uid: u.uid,
      ability: u.ability.id,
      targets: firstTargets.map((x) => x.uid),
      echo: false,
    });
    this.reveal(u);
    this.runSteps(u, u.ability.steps, pc, firstTargets);
    this.burstHexes();
    this.hurryCannon(u);
    this.feedFromCast(u);
    this.noteCast(u, u.ability);
    if (u.alive) this.fire(u, 'onCast', { cause: 'item', depth: 0 });
    this.teamCast(u);
    this.gods.judge(u);
  }

  /** `u` casts `ability`, a weaker one of its own, for a choir (spec 0173): free, and nothing hears it as a cast. */
  castShare(u: Unit, ability: AbilityDef): void {
    const pc: ProcCtx = { cause: 'ability', depth: 0, castId: this.castSeq++ };
    const first = ability.steps[0];
    if (stepNeedsTarget(first) && (!u.target || !u.target.alive || u.target.team === u.team))
      u.target = this.pickTarget(u);
    const firstTargets = first ? this.select(u, first.target, pc, []) : [];
    this.emit({
      type: 'abilityCast',
      tick: this.tick,
      uid: u.uid,
      ability: ability.id,
      targets: firstTargets.map((x) => x.uid),
      echo: true,
    });
    this.reveal(u);
    this.runSteps(u, ability.steps, pc, firstTargets);
    this.burstHexes();
  }

  /** An heir picks up a fallen ally's items (spec 0173): their stats, health with them, and their effects. */
  takeItems(u: Unit, items: readonly ItemId[]): void {
    const before = this.maxHp(u);
    const regs: TriggerReg[] = [];
    for (const id of items) {
      const item = this.ctx.content.db.items[id];
      if (!item) continue;
      u.permMods.push(item.stats);
      for (const te of item.triggers ?? []) regs.push(this.reg(te, { kind: 'item', item: id }));
    }
    u.items = [...u.items, ...items];
    u.regs.push(...regs);
    this.recompute(u);
    u.hp += Math.max(0, this.maxHp(u) - before);
    for (const r of regs)
      if (r.te.trigger === 'onBattleStart') this.fireReg(u, r, { cause: 'item', depth: 1 });
  }

  /** Part of a debt comes due (spec 0173): counted when it was owed, so nothing lessens or keeps it now. */
  payDebt(u: Unit, amount: number): void {
    this.releasing = true;
    this.damage(null, u, amount, 'true', 'dot', MAX_DEPTH);
    this.releasing = false;
  }

  cast(u: Unit, echo: boolean): void {
    const t = this.tick;
    if (!echo) {
      this.setMana(u, 0);
      u.casts++;
    }
    u.busyUntil = t + this.sec(this.ctx.config.battle.castLockSec);
    const pc: ProcCtx = { cause: 'ability', depth: 0, castId: this.castSeq++ };
    // A mirror's copy (spec 0123): the last enemy skill, once, in place of its own.
    const ability = !echo && u.copied ? u.copied : u.ability;
    if (!echo) u.copied = null;
    if (this.swallowed(u)) {
      this.emit({ type: 'abilityCast', tick: t, uid: u.uid, ability: ability.id, targets: [], echo });
      this.reveal(u);
      return;
    }
    const first = ability.steps[0];
    const firstTargets = first ? this.select(u, first.target, pc, []) : [];
    this.emit({
      type: 'abilityCast',
      tick: t,
      uid: u.uid,
      ability: ability.id,
      targets: firstTargets.map((x) => x.uid),
      echo,
    });
    this.reveal(u);
    this.runSteps(u, ability.steps, pc, firstTargets);
    this.burstHexes();
    if (!echo) this.turnPage(u, firstTargets);
    this.hurryCannon(u);
    this.feedFromCast(u);
    if (!echo) this.noteCast(u, ability);
    this.teamCast(u);
    if (!echo) this.gods.onCast(u);
    if (!u.alive) return;
    this.fire(u, 'onCast', { cause: 'item', depth: 0 });
    if (!echo && u.alive && this.rng.chance(u.stats.doubleCastChance)) this.cast(u, true);
  }

  /** A skill was cast: the team hears it (spec 0112, Aftershock). */
  teamCast(u: Unit): void {
    // A plague that coughs (spec 0166): its bearer's own stacks pass on, and stay.
    for (const el of AILMENT_ELEMENTS) {
      const pile = u.piles[el];
      if (!u.alive || !pile?.coughs || pile.until <= this.tick) continue;
      const live = pile.stacks.filter((x) => !x.copied);
      if (live.length > 0) this.burstPile(u, el, live, pile.burst);
    }
    for (const a of this.alliesOf(u)) this.fire(a, 'onTeamCast', { cause: 'item', eventTarget: u, depth: 0 });
  }

  /** One step toward `goal` (within `reach` of it), or toward the nearest enemy in range. False if stuck. */
  moveToward(u: Unit, goal?: Unit, speedMult = 1, reach = 1): boolean {
    if (this.pieceMove(u, goal, speedMult, reach)) return true;
    let step = this.pathStep(u, goal, reach);
    if (!step) return false;
    const from = u.cell;
    // Up a ladder (spec 0104): one climber at a time, landing beside the top when it is taken.
    const climbing = this.isClimb(u, from, step);
    if (climbing) {
      if (this.ladderBusy(from.x)) return false;
      const land = this.landingFor(step);
      if (!land) return false;
      step = land;
    }
    this.grid.delete(cellKey(from));
    u.cell = step;
    this.grid.set(cellKey(step), u);
    // Walking turns the body along the way: facing follows the path at no extra cost.
    u.facing = facingTo(from, step);
    // Stepping into mud takes `mudMoveCost` times as long (spec 0036).
    const mud = this.terrainAt(step.x, step.y) === 'mud' ? this.ctx.config.terrain.mudMoveCost : 1;
    // Climbing onto a siege's wall walk (the enemy rows) takes `climbMoveCost` times as long (spec 0097).
    // An old replay's climb (spec 0097): any step up onto the wall walk is slower. A ladder climb (spec 0104).
    const oldClimb = !this.input.siege && this.input.siegeWave && from.y >= HALF && step.y < HALF;
    const climb = climbing || oldClimb ? this.ctx.config.places.siege.climbMoveCost : 1;
    const dur = Math.max(
      1,
      Math.round((this.tps * mud * climb) / Math.max(0.1, u.stats.moveSpeed * speedMult)),
    );
    u.busyUntil = this.tick + dur;
    if (climbing) this.onLadder.set(from.x, { uid: u.uid, until: this.tick + dur });
    this.emit({
      type: 'unitMoved',
      tick: this.tick,
      uid: u.uid,
      from,
      to: step,
      arriveTick: this.tick + dur,
    });
    this.updateCover(u);
    this.moved(u, this.tick + dur);
    this.entered(u, [step]);
    // Any move readies a capture (spec 0127); it only counts for a team with the chess rule.
    if (this.isMember(u)) u.capture = true;
    // Walked up beside an enemy that wasn't beside it before (spec 0053, Spear Wall).
    for (const o of this.units)
      if (o.alive && o.team !== u.team && cheb(o.cell, step) === 1 && cheb(o.cell, from) > 1 && u.alive)
        this.fire(o, 'onEnemyAdjacent', { cause: 'item', eventSource: u, eventTarget: u, depth: 0 });
    return true;
  }

  /** BFS over free cells to the nearest cell from which any enemy is in range; returns the first step. */
  pathStep(u: Unit, goal?: Unit, reach = 1): Cell | null {
    const enemies = goal ? [goal] : this.units.filter((o) => o.alive && o.team !== u.team);
    if (enemies.length === 0) return null;
    const range = goal ? reach : u.stats.range;
    const isGoal = (x: number, y: number): boolean =>
      enemies.some((e) => this.within({ x, y }, e.cell, range));
    // The siege wall (spec 0104): crossed only by a climb, which costs its climb time, more on a busy
    // ladder so waiters spread out; a climb may aim at a taken top while the wall walk has room.
    const siege = this.ctx.config.places.siege;
    const roomUp = this.wall && this.wallWalkHasRoom();
    // Cheapest path (spec 0036): a step costs 1, stepping into mud `mudMoveCost`; river and rock are
    // walls, and so is every unit in the way. Nobody walks at a slant (`WALK_STEPS`), so two units that touch at the
    // corners shut the way between them.
    const mud = this.terrain ? this.ctx.config.terrain.mudMoveCost : 1;
    const start = cellKey(u.cell);
    const dist = new Map<number, number>([[start, 0]]);
    const firstStep = new Map<number, number>();
    const buckets: number[][] = [];
    const expand = (k: number, d: number, fs: number | null): void => {
      const x = k % BOARD_W;
      const y = (k - x) / BOARD_W;
      for (const [dx, dy] of WALK_STEPS) {
        const nx = x + dx;
        const ny = y + dy;
        if (!inBounds(nx, ny)) continue;
        const nk = ny * BOARD_W + nx;
        const climb = this.wall && this.isClimb(u, { x, y }, { x: nx, y: ny });
        if (this.crossesWall({ x, y }, { x: nx, y: ny }) && !(climb && roomUp)) continue;
        if (
          ((this.grid.has(nk) || this.chasmCells.has(nk)) && !climb) ||
          !terrainStepOk(this.terrain, x, y, dx, dy)
        )
          continue;
        const nd =
          d +
          (climb
            ? siege.climbMoveCost + (this.ladderBusy(nx) ? siege.busyLadderCost : 0)
            : this.terrainAt(nx, ny) === 'mud'
              ? mud
              : 1);
        const cur = dist.get(nk);
        if (cur !== undefined && cur <= nd) continue;
        dist.set(nk, nd);
        firstStep.set(nk, fs ?? nk);
        (buckets[nd] ??= []).push(nk);
      }
    };
    expand(start, 0, null);
    for (let d = 1; d < buckets.length; d++) {
      const bucket = buckets[d];
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        const k = bucket[i] as number;
        if (dist.get(k) !== d) continue;
        const x = k % BOARD_W;
        const y = (k - x) / BOARD_W;
        const fs = firstStep.get(k) as number;
        if (isGoal(x, y)) return { x: fs % BOARD_W, y: (fs - (fs % BOARD_W)) / BOARD_W };
        expand(k, d, fs);
      }
    }
    return null;
  }

  // ---------- effects ----------

  runSteps(
    owner: Unit,
    steps: readonly EffectStep[],
    pc: ProcCtx,
    firstTargets?: Unit[],
    prevSeed: Unit[] = [],
  ): void {
    let prev: Unit[] = prevSeed;
    let prevDamage = 0;
    const kills = owner.kills;
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i] as EffectStep;
      if (step.needs?.previous !== undefined && prev.length < step.needs.previous) return;
      if (step.needs?.kill && owner.kills <= kills) return;
      if (step.ifSelfHas !== undefined && !carries(owner, step.ifSelfHas)) continue;
      const charging = owner.charge;
      this.stepKills = owner.kills - kills;
      const targets = i === 0 && firstTargets ? firstTargets : this.select(owner, step.target, pc, prev);
      this.prevKilled = prev.some((u) => !u.alive);
      this.prevCount = prev.length;
      let stepDamage = 0;
      const spc: ProcCtx = { ...pc, share: targets.length };
      const effects =
        step.pickOne &&
        step.effects.length > 1 &&
        targets.length > 0 &&
        !(step.allEvery && ++owner.picks % step.allEvery === 0)
          ? [step.effects[this.rng.int(0, step.effects.length - 1)] as Effect]
          : step.effects;
      // A push takes the farthest first, so a column moves together (spec 0112).
      const order =
        targets.length > 1 && effects.some((e) => e.type === 'knockback')
          ? [...targets].sort((a, b) => cheb(owner.cell, b.cell) - cheb(owner.cell, a.cell) || a.uid - b.uid)
          : targets;
      for (const target of order) {
        for (const e of effects) stepDamage += this.apply(owner, target, e, spc, prevDamage);
        if (pc.castId !== undefined && pc.cause === 'ability') this.hexOnCast(owner, target, pc.castId);
      }
      prev = targets;
      prevDamage = stepDamage;
      // A dash started a charge: the rest of the ability happens when the unit arrives.
      if (owner.charge && owner.charge !== charging) {
        owner.charge.steps = steps.slice(i + 1);
        return;
      }
    }
  }

  /** One tick of a charge. Returns true while the charge occupies the unit. */
  chargeStep(u: Unit, c: Charge): boolean {
    if (!c.target.alive || this.tick >= c.until) {
      u.charge = null;
      return false;
    }
    if (this.within(u.cell, c.target.cell, 1)) {
      u.charge = null;
      u.target = c.target;
      if (c.steps.length) this.runSteps(u, c.steps, c.pc, undefined, [c.target]);
      this.burstHexes();
      return true;
    }
    if (this.tick < u.rootUntil || u.stats.moveSpeed <= 0) return true;
    this.moveToward(u, c.target, this.ctx.config.battle.chargeSpeedMult);
    return true;
  }

  enemiesOf(u: Unit): Unit[] {
    return this.units.filter((o) => o.alive && o.team !== u.team);
  }

  alliesOf(u: Unit): Unit[] {
    return this.units.filter((o) => o.alive && o.team === u.team);
  }

  /** How many living enemies are attacking this unit: targeting it now, or with a blow in flight at it. */
  attackersOf(u: Unit): number {
    const ids = new Set(
      this.units.filter((o) => o.alive && o.team !== u.team && o.target === u).map((o) => o.uid),
    );
    for (const h of this.pending)
      if (h.target === u && h.attacker.alive && h.attacker.team !== u.team) ids.add(h.attacker.uid);
    return ids.size;
  }

  select(owner: Unit, sel: TargetSelector, pc: ProcCtx, prev: readonly Unit[]): Unit[] {
    const live = (u: Unit | null | undefined): Unit[] => (u && u.alive ? [u] : []);
    // A lifted unit (spec 0044) is out of every pick and every area.
    // A unit down as a bone pile (spec 0052) is out of its allies' reach and every single pick; enemy
    // areas still hit it (each one a blow on the pile).
    const pool = (team: 'enemies' | 'allies'): Unit[] =>
      (team === 'enemies' ? this.enemiesOf(owner) : this.alliesOf(owner)).filter(
        (u) => !this.lifted(u) && (team === 'enemies' || !this.down(u)),
      );
    // Picking one enemy out (lowest, random, farthest...) cannot find a stealthed one; areas still hit it.
    // ...nor one nearer than the owner's minimum range (spec 0045), unless that is all there is.
    const pick = (team: 'enemies' | 'allies'): Unit[] =>
      team === 'enemies'
        ? pool(team).filter((u) => !this.hiddenFrom(owner, u) && !this.down(u) && !this.tooClose(owner, u))
        : pool(team);
    switch (sel.kind) {
      case 'self':
        return live(owner);
      case 'currentTarget':
        return live(owner.target);
      case 'eventSource':
        return live(pc.eventSource);
      case 'eventTarget':
        return live(pc.eventTarget);
      case 'previous':
        return prev.filter((u) => u.alive);
      case 'lowest': {
        let cands = pick(sel.team);
        if (sel.team === 'allies' && sel.includeSelf === false) cands = cands.filter((u) => u !== owner);
        const maxD = sel.maxDistance;
        if (maxD !== undefined) cands = cands.filter((u) => cheb(owner.cell, u.cell) <= maxD);
        if (sel.hurtOnly) cands = cands.filter((u) => u.hp < this.maxHp(u));
        const key = (u: Unit): number => (sel.by === 'hp' ? u.hp : u.hp / this.maxHp(u));
        let best: Unit | null = null;
        for (const c of cands) if (!best || key(c) < key(best)) best = c;
        if (!best && sel.fallbackSelf) return live(owner);
        return best ? [best] : [];
      }
      case 'area': {
        const center =
          sel.center === 'self'
            ? owner
            : sel.center === 'currentTarget'
              ? owner.target
              : sel.center === 'densest'
                ? this.densest(owner)
                : sel.center === 'eventTarget'
                  ? (pc.eventTarget ?? null)
                  : sel.center === 'eventSource'
                    ? (pc.eventSource ?? null)
                    : (prev[0] ?? null);
        if (!center) return [];
        const dist = (u: Unit): number =>
          sel.shape === 'cross'
            ? Math.abs(center.cell.x - u.cell.x) + Math.abs(center.cell.y - u.cell.y)
            : cheb(center.cell, u.cell);
        const inArea = pool(sel.team).filter(
          (u) =>
            dist(u) <= sel.radius &&
            (sel.includeCenter !== false || u !== center) &&
            (!sel.summonsOnly || u.summoned) &&
            (!sel.ownSummons || u.maker === owner) &&
            (sel.others === undefined || (u !== pc.eventTarget && carries(u, sel.others))),
        );
        if (sel.max === undefined || inArea.length <= sel.max) return inArea;
        return inArea.sort((a, b) => dist(a) - dist(b) || a.uid - b.uid).slice(0, sel.max);
      }
      case 'row': {
        // The row of the most hurt unit in reach, up to `max` of the team in it, nearest to it first.
        const maxD = sel.maxDistance;
        const cands = pick(sel.team).filter((u) => maxD === undefined || cheb(owner.cell, u.cell) <= maxD);
        let worst: Unit | null = null;
        for (const c of cands) if (!worst || c.hp / this.maxHp(c) < worst.hp / this.maxHp(worst)) worst = c;
        if (!worst) return [];
        const row = worst.cell.y;
        const w = worst;
        return pool(sel.team)
          .filter((u) => u.cell.y === row)
          .sort((a, b) => Math.abs(a.cell.x - w.cell.x) - Math.abs(b.cell.x - w.cell.x) || a.uid - b.uid)
          .slice(0, sel.max);
      }
      case 'random': {
        const n = Math.round(atLevel(sel.count, owner.level));
        let cands = sel.excludeSelf ? pick(sel.team).filter((u) => u !== owner) : pick(sel.team);
        const maxD = sel.maxDistance;
        if (maxD !== undefined) cands = cands.filter((u) => this.within(owner.cell, u.cell, maxD));
        if (sel.reachable) cands = cands.filter((u) => this.canHit(owner, u));
        const out = this.rng.shuffle(cands).slice(0, n);
        // Fewer than asked: draw again from the same few (spec 0045, Scatter Shot).
        while (sel.fill && cands.length > 0 && out.length < n) out.push(this.rng.pick(cands));
        return out;
      }
      case 'line': {
        const through = owner.target;
        if (!through || through === owner) return [];
        if (sel.mainHit && pc.eventTarget !== through) return [];
        const keys = new Set(lineCells(owner.cell, through.cell).map(cellKey));
        const near = cheb(owner.cell, through.cell);
        const on = pool('enemies')
          .filter((u) => keys.has(cellKey(u.cell)))
          .filter((u) => {
            if (sel.beyond === undefined) return true;
            const d = cheb(owner.cell, u.cell);
            return d > near && d <= near + sel.beyond;
          })
          .sort((a, b) => cheb(owner.cell, a.cell) - cheb(owner.cell, b.cell) || a.uid - b.uid);
        return sel.first ? on.slice(0, 1) : on;
      }
      case 'nearest': {
        const cands = pick(sel.team).filter((u) => u !== owner);
        const ranged = cands.filter((u) => u.stats.range > 1);
        const best = this.nearestOf(owner, sel.ranged && ranged.length > 0 ? ranged : cands);
        return best ? [best] : [];
      }
      case 'mostStars': {
        let cands = sel.excludeSelf ? pick(sel.team).filter((u) => u !== owner) : pick(sel.team);
        if (sel.duellable) cands = cands.filter((u) => this.duellable(u));
        if (cands.length === 0) return [];
        const top = Math.max(...cands.map((u) => u.level));
        const tied = cands.filter((u) => u.level === top);
        return [tied.length === 1 ? (tied[0] as Unit) : this.rng.pick(tied)];
      }
      case 'mostHexed': {
        let best: Unit | null = null;
        let most = 0;
        for (const c of this.enemiesInReach(owner)) {
          const n = c.piles.hex?.stacks.length ?? 0;
          if (n > most || (n === most && n > 0 && best !== null && c.uid < best.uid)) {
            best = c;
            most = n;
          }
        }
        if (best) return [best];
        const cur = owner.target;
        return cur && cur.alive && cur.team !== owner.team ? [cur] : [];
      }
      case 'farthest': {
        let best: Unit | null = null;
        let bestD = -1;
        for (const c of pick(sel.team)) {
          if (c === owner) continue;
          const d = cheb(owner.cell, c.cell);
          if (d > bestD) {
            best = c;
            bestD = d;
          }
        }
        return best ? [best] : [];
      }
      case 'diagonals': {
        const c = owner.target?.alive ? owner.target.cell : null;
        if (!c) return [];
        return pick(sel.team).filter((o) => Math.abs(o.cell.x - c.x) === Math.abs(o.cell.y - c.y));
      }
      case 'rays': {
        const lines = [...ORTHOGONALS, ...(sel.all ? DIAGONALS : [])].map(([dx, dy]) => {
          const on: Unit[] = [];
          for (let i = 1; inBounds(owner.cell.x + dx * i, owner.cell.y + dy * i); i++) {
            const u = this.grid.get(cellKey({ x: owner.cell.x + dx * i, y: owner.cell.y + dy * i }));
            if (u && u.alive && u.team !== owner.team && !this.lifted(u)) on.push(u);
          }
          return on;
        });
        if (!sel.fullest) return lines.flat();
        const near = (l: readonly Unit[]): number => (l[0] ? cheb(owner.cell, l[0].cell) : Infinity);
        return lines.reduce((a, b) =>
          b.length > a.length || (b.length === a.length && near(b) < near(a)) ? b : a,
        );
      }
      case 'sleepers':
        return pick(sel.team).filter((u) => this.asleep(u));
      case 'mostAilment': {
        let best: Unit | null = null;
        let most = 0;
        for (const u of pick('enemies')) {
          const left = this.pileLeft(u, sel.element);
          if (left > most) {
            best = u;
            most = left;
          }
        }
        return live(best ?? owner.target ?? this.nearestEnemy(owner));
      }
      case 'strongest': {
        let best: Unit | null = null;
        for (const c of pick('enemies')) {
          // A healer's attacks heed no taunt.
          if (c.def.targeting === 'allies') continue;
          const more = best ? c.stats.attackDamage - best.stats.attackDamage : 1;
          if (more > 0 || (best && more === 0 && cheb(owner.cell, c.cell) < cheb(owner.cell, best.cell)))
            best = c;
        }
        return best ? [best] : [];
      }
      case 'mostMana': {
        let best: Unit | null = null;
        for (const c of pick(sel.team)) {
          if (c === owner || c.stats.maxMana <= 0 || this.isEgg(c)) continue;
          if (
            !best ||
            c.mana > best.mana ||
            (c.mana === best.mana && cheb(owner.cell, c.cell) < cheb(owner.cell, best.cell))
          )
            best = c;
        }
        return best ? [best] : [];
      }
      case 'egg': {
        const e = this.eggs[owner.team];
        const u = e ? (e.dragon ?? e.unit) : null;
        return u && u.alive ? [u] : [];
      }
      case 'all':
        return pool(sel.team).filter(
          (u) =>
            (sel.faction === undefined || u.def.faction === sel.faction) &&
            (sel.has === undefined || this.marked(u, sel.has)),
        );
      case 'around': {
        const centers = this.alliesOf(owner).filter((a) => a === owner || carries(a, sel.status));
        return pool(sel.team).filter((u) => centers.some((c) => cheb(c.cell, u.cell) <= sel.radius));
      }
      case 'strongestAwake':
        return (
          pick(sel.team)
            // A buff for the next attack is lost on an ally that never makes one (the King).
            .filter((u) => !this.asleep(u) && !(sel.team === 'allies' && u.def.passive?.piece?.noAttack))
            // An enemy boss last: this picks whom to put to sleep, and a boss is up again at once.
            .sort(
              (a, b) =>
                (sel.team === 'enemies' ? Number(this.unmoved(a)) - Number(this.unmoved(b)) : 0) ||
                b.stats.attackDamage - a.stats.attackDamage ||
                a.uid - b.uid,
            )
            .slice(0, 1)
        );
      case 'nearestTo': {
        const origin = sel.origin === 'eventTarget' ? pc.eventTarget : owner.target;
        if (!origin) return [];
        const n = Math.round(atLevel(sel.count, owner.level));
        const near = pick(sel.team)
          .filter((u) => u !== origin && !(sel.awake && this.asleep(u)))
          .sort((a, b) => cheb(origin.cell, a.cell) - cheb(origin.cell, b.cell) || a.uid - b.uid)
          .slice(0, n);
        return sel.withOrigin && origin.alive ? [origin, ...near] : near;
      }
    }
  }

  amount(owner: Unit, target: Unit, a: Amount, pc: ProcCtx, prevDamage: number): number {
    let v = a.flat !== undefined ? atLevel(a.flat, owner.level) : 0;
    if (a.pct) {
      const src =
        a.pct.of === 'selfAttackDamage'
          ? owner.stats.attackDamage
          : a.pct.of === 'selfMaxHp'
            ? this.maxHp(owner)
            : a.pct.of === 'selfMaxMana'
              ? owner.stats.maxMana
              : a.pct.of === 'targetMaxHp'
                ? this.maxHp(target)
                : a.pct.of === 'eventDamage'
                  ? (pc.eventDamage ?? 0)
                  : a.pct.of === 'absorbed'
                    ? owner.absorbed
                    : a.pct.of === 'stored'
                      ? owner.stored
                      : prevDamage;
      v += (atLevel(a.pct.value, owner.level) / 100) * src;
    }
    if (a.split && pc.share !== undefined && pc.share > 1) v /= pc.share;
    return v;
  }

  /** Returns damage dealt (for previousStepDamage). */
  apply(owner: Unit, target: Unit, e: Effect, pc: ProcCtx, prevDamage: number): number {
    const t = this.tick;
    // Untouchable (spec 0046): no control from enemies.
    if (owner.team !== target.team && this.untouchable(target) && CONTROL.has(e.type)) return 0;
    if ((e.type === 'stun' || e.type === 'root') && this.steady(target)) return 0;
    if (this.gods.on && this.gods.sendsBack(owner, target, e, pc.depth)) return 0;
    // Down as a bone pile (spec 0052): only blows reach it.
    if (this.down(target) && e.type !== 'damage') return 0;
    switch (e.type) {
      case 'damage': {
        if (!target.alive) return 0;
        // Hew (spec 0048): a chilled target takes the bonus, and a blow that lands breaks its ice.
        const iced = e.breakChill !== undefined && this.chilled(target);
        const low = e.lowHpBonusPct !== undefined && target.hp < this.maxHp(target) / 2;
        const raw =
          this.amount(owner, target, e.amount, pc, prevDamage) *
          (iced && e.breakChill ? 1 + atLevel(e.breakChill.bonusPct, owner.level) / 100 : 1) *
          (low && e.lowHpBonusPct !== undefined ? 1 + atLevel(e.lowHpBonusPct, owner.level) / 100 : 1) *
          (e.loneBonusPct !== undefined && this.alliesAround(target, target.team, target) === 0
            ? 1 + atLevel(e.loneBonusPct, owner.level) / 100
            : 1) *
          (e.vsHexedMult !== undefined && target.piles.hex ? atLevel(e.vsHexedMult, owner.level) : 1) *
          (e.perAdjacentAllyPct !== undefined
            ? 1 +
              (atLevel(e.perAdjacentAllyPct, owner.level) * this.alliesAround(owner, owner.team, owner)) / 100
            : 1) *
          (e.perPackmate ? this.packAround(target, owner) : 1);
        if (e.perPackmate && raw <= 0) return 0;
        const cause: DamageCause = pc.cause;
        const executes =
          e.executeBelowPct !== undefined &&
          target.hp < (this.maxHp(target) * atLevel(e.executeBelowPct, owner.level)) / 100 &&
          target.stats.hitsToBreak <= 0 &&
          !this.bossIds.has(target.def.id);
        // One sure blow, past shield and armor; a ward, a catch or a last stand still saves it.
        const sure = (target.hp + target.shields.reduce((n, s) => n + s.amount, 0)) * 2;
        const r = this.damage(
          owner,
          target,
          executes ? Math.max(raw, sure + target.stats.damageReductionFlat * 2) : raw,
          executes ? 'true' : e.damageType,
          cause,
          pc.depth,
        );
        if (iced && r.dealt > 0 && target.alive) this.breakChill(target);
        if (e.store) owner.stored += r.dealt;
        let on = 0;
        if (e.torch && ++owner.knives % e.torch.every === 0 && target.alive)
          this.apply(owner, target, e.torch.effect, pc, prevDamage);
        if (iced && e.breakChill?.jumps)
          on += this.hewOn(owner, target, e, e.breakChill.jumps, pc, prevDamage);
        if (e.ifKills && !target.alive && owner.alive)
          for (const o of this.enemiesOf(owner))
            if (!this.lifted(o) && cheb(o.cell, target.cell) <= e.ifKills.radius)
              for (const f of e.ifKills.effects) if (o.alive) this.apply(owner, o, f, pc, 0);
        if (e.again && !target.alive && owner.alive) {
          const { again: _, ...last } = e;
          const next = this.nearestFoe(owner, target.cell, () => true);
          if (next) on += this.apply(owner, next, last, pc, prevDamage);
        }
        if (pc.cause === 'ability' && r.dealt > 0 && owner.alive)
          this.fire(owner, 'onAbilityHit', {
            cause: 'item',
            eventTarget: target,
            eventDamage: r.dealt,
            depth: pc.depth + 1,
          });
        return r.dealt + on;
      }
      case 'heal':
        this.heal(
          owner,
          target,
          this.amount(owner, target, e.amount, pc, prevDamage) *
            (e.killMult !== undefined && this.prevKilled ? e.killMult : 1) *
            (e.perNearbyHex ? this.nearbyHex(owner) : 1),
        );
        return 0;
      case 'hot': {
        if (!target.alive) return 0;
        const until = t + this.sec(atLevel(e.durationSec, owner.level));
        const perPulse = this.amount(owner, target, e.hps, pc, prevDamage) * 0.5;
        const existing = target.dots.find((d) => d.id === e.id);
        if (existing) {
          existing.until = Math.max(existing.until, until);
          existing.perPulse = Math.max(existing.perPulse, perPulse);
        } else
          target.dots.push({
            id: e.id,
            source: owner,
            perPulse,
            until,
            nextPulse: t + this.sec(0.5),
          });
        this.emit({
          type: 'statusApplied',
          tick: t,
          uid: target.uid,
          status: e.id,
          untilTick: existing ? existing.until : until,
          source: owner.uid,
          healPerSec: (existing ? existing.perPulse : perPulse) * 2,
        });
        return 0;
      }
      case 'block': {
        const n = Math.round(atLevel(e.attacks, owner.level));
        if (!target.alive || n <= 0) return 0;
        target.blocks = e.refill ? Math.max(target.blocks, n) : target.blocks + n;
        this.emit({
          type: 'statusApplied',
          tick: t,
          uid: target.uid,
          status: 'block',
          untilTick: null,
          source: owner.uid,
        });
        return 0;
      }
      case 'shield': {
        if (!target.alive) return 0;
        const amt = Math.round(
          this.amount(owner, target, e.amount, pc, prevDamage) *
            Math.max(0, target.stats.healingTakenMult) *
            (e.perAdjacentAlly ? Math.max(1, this.alliesAround(target, target.team, target)) : 1) *
            (e.perPreviousTarget ? Math.max(1, this.prevCount) : 1),
        );
        if (amt <= 0) return 0;
        const until = e.durationSec !== undefined ? t + this.sec(atLevel(e.durationSec, owner.level)) : null;
        this.addShield(owner, target, amt, until, e.onBreak, e.whole);
        return 0;
      }
      case 'stun': {
        if (!target.alive) return 0;
        const until =
          t +
          this.controlTicks(
            target,
            this.sec(atLevel(e.durationSec, owner.level)) + (e.plusUnderground ? owner.undergroundTicks : 0),
          );
        if (until > target.stunUntil) {
          target.stunUntil = until;
          this.emit({
            type: 'statusApplied',
            tick: t,
            uid: target.uid,
            status: 'stun',
            untilTick: until,
            source: owner.uid,
          });
          if (target.team !== owner.team) this.clap(owner);
        }
        return 0;
      }
      case 'taunt': {
        if (!target.alive || this.unmoved(target)) return 0;
        const until = t + this.sec(atLevel(e.durationSec, owner.level));
        target.taunt = { by: owner, until };
        target.target = owner;
        // A taunt calls attention to the taunter: forest hides it no more (spec 0036).
        this.reveal(owner);
        this.emit({
          type: 'statusApplied',
          tick: t,
          uid: target.uid,
          status: 'taunt',
          untilTick: until,
          source: owner.uid,
        });
        return 0;
      }
      case 'buff':
        if (
          owner.def.passive?.stolenStrength &&
          target.team !== owner.team &&
          e.buff.stats?.pct?.attackDamage
        )
          this.stealStrength(owner, target, e.buff);
        else this.applyBuff(owner, target, e.buff);
        return 0;
      case 'ailment': {
        if (!target.alive) return 0;
        const fixed = this.ctx.config.ailments[e.element].dps;
        const dps = fixed ?? (e.dps ? this.amount(owner, target, e.dps, pc, prevDamage) : 0);
        const n = Math.max(1, Math.round(atLevel(e.stacks ?? 1, owner.level)));
        const adds = Array.from({ length: n }, () => ({ source: owner, perPulse: dps * 0.5 }));
        this.addStacks(target, e.element, adds, {
          spreads: e.spreads ?? false,
          burst: e.burst ?? 0,
          coughs: e.coughs ?? false,
          copied: false,
        });
        return 0;
      }
      case 'gainMana':
        this.gainMana(
          target,
          this.amount(owner, target, e.amount, pc, prevDamage) * (e.perKill ? this.stepKills : 1),
        );
        return 0;
      case 'later':
        if (owner.alive)
          this.laters.push({
            at: t + this.sec(atLevel(e.delaySec, owner.level)),
            owner,
            steps: e.steps,
            depth: pc.depth + 1,
          });
        return 0;
      case 'takePlace':
        if (pc.eventTarget) this.takePlace(owner, pc.eventTarget.cell);
        return 0;
      case 'spoils':
        if (pc.eventTarget && target.team === owner.team && target.stats.maxMana > 0) {
          this.gainMana(target, pc.eventTarget.mana);
          // Taken once, however many Consuls watch.
          pc.eventTarget.mana = 0;
        }
        return 0;
      case 'charm':
        this.charm(
          owner,
          target,
          atLevel(e.durationSec, owner.level),
          atLevel(e.killerSec ?? 0, owner.level),
        );
        return 0;
      case 'stealBuffs':
        this.stealBuffs(owner, target);
        return 0;
      case 'sandWall':
        this.raiseWall(owner, e, pc);
        return 0;
      case 'dash':
        this.dash(owner, target, pc);
        return 0;
      case 'winterPulse':
        if (owner.alive) this.winterPulse(owner, [e.chill, ...(e.also ?? [])], pc);
        return 0;
      case 'duel':
        this.startDuel(owner, target, atLevel(e.durationSec, owner.level));
        return 0;
      case 'leap':
        this.leap(owner, target);
        return 0;
      case 'swap':
        if (e.foe) this.swapFoe(owner, target);
        else this.swap(owner, target);
        return 0;
      case 'exchange':
        this.exchange(owner, target);
        return 0;
      case 'formUp':
        if (owner.alive) this.formUp(owner);
        return 0;
      case 'doomBrew':
        return this.doomBrew(owner, target, e, pc, prevDamage);
      case 'pounce': {
        let dealt = 0;
        for (const cat of this.units.filter((o) => o.alive && o.maker === owner && o.def.id === e.unit)) {
          if (!target.alive) break;
          this.leap(cat, target);
          cat.target = target;
          const { castId: _cast, ...catPc } = pc;
          for (const f of e.effects) dealt += this.apply(cat, target, f, catPc, 0);
        }
        return dealt;
      }
      case 'chainLeap':
        if (owner.alive)
          owner.leapChain = {
            left: Math.round(atLevel(e.count, owner.level)),
            nextAt: t + this.sec(e.everySec),
            every: this.sec(e.everySec),
            seen: new Set(owner.target ? [owner.target.uid] : []),
            steps: e.steps,
            depth: pc.depth,
          };
        return 0;
      case 'worsen':
        if (target.alive) this.worsenPile(owner, target, e.element, atLevel(e.perStack, owner.level) * 0.5);
        return 0;
      case 'passPile': {
        // A skill has no event: it spreads what its target carries.
        // Killed by it, the target has already spread it (its own death does that).
        const from = pc.eventTarget ?? (owner.target?.alive ? owner.target : null);
        const pile = from?.piles[e.element];
        if (pile && target.alive && target !== from) this.copyStacks(target, e.element, pile.stacks.slice());
        return 0;
      }
      case 'untouchable': {
        if (!target.alive) return 0;
        const until = t + this.sec(atLevel(e.durationSec, owner.level));
        target.untouchableUntil = Math.max(target.untouchableUntil, until);
        target.etherealUntil = Math.max(target.etherealUntil, until);
        for (const o of this.units) if (o.team !== target.team && o.target === target) o.target = null;
        this.emit({
          type: 'statusApplied',
          tick: t,
          uid: target.uid,
          status: 'ethereal',
          untilTick: until,
          source: owner.uid,
        });
        return 0;
      }
      case 'offering':
        if (owner.alive) this.offering(owner, e);
        return 0;
      case 'soulChain':
        this.chainSoul(owner, target, e);
        return 0;
      case 'extraAttack':
        if (target.alive && owner.alive && !owner.def.passive?.piece?.noAttack)
          this.pending.push({
            at: t + 1,
            attacker: owner,
            target,
            extra: true,
            heals: target.team === owner.team,
          });
        return 0;
      case 'revive':
        if (target.hp <= 0) target.hp = Math.max(1, Math.round((this.maxHp(target) * e.hpPct) / 100));
        return 0;
      case 'summon':
        this.build(owner, e, pc, e.round ? target : owner);
        return 0;
      case 'deathWard':
        if (!target.alive || target.ward) return 0;
        target.ward = true;
        this.emit({
          type: 'statusApplied',
          tick: t,
          uid: target.uid,
          status: 'ward',
          untilTick: null,
          source: owner.uid,
        });
        return 0;
      case 'dropTarget': {
        // Lets go of the caster's ally it was fighting, so it picks again (often the caster).
        const held = target.target;
        if (held && held !== owner && held.team === owner.team) target.target = null;
        return 0;
      }
      case 'stepBack': {
        const want = Math.round(atLevel(e.to, owner.level));
        if (owner.alive && target.alive && t >= owner.rootUntil)
          this.slide(owner, target, want - cheb(owner.cell, target.cell), false);
        return 0;
      }
      case 'reposition':
        if (owner.alive && target.alive && t >= owner.rootUntil) this.reposition(owner, target);
        return 0;
      case 'transform':
        this.turnWolf(target, pc.depth);
        return 0;
      case 'mirror':
        this.addMirrors(
          target,
          Math.round(atLevel(e.charges, owner.level)) - (e.refill ? target.mirror : 0),
          owner,
        );
        return 0;
      case 'mimic':
        this.mimic(owner, target, atLevel(e.durationSec, owner.level), e.steals);
        return 0;
      case 'recall':
        return this.recall(owner, e, pc);
      case 'scatter':
        return this.scatter(owner, e, pc);
      case 'bounce':
        return this.bounce(owner, e, pc);
      case 'twin':
        this.linkTwin(
          owner,
          target,
          atLevel(e.durationSec, owner.level),
          atLevel(e.pct, owner.level),
          e.mirrors ?? false,
        );
        return 0;
      case 'decoy':
        this.leaveDecoy(owner, atLevel(e.durationSec, owner.level), atLevel(e.hpPct, owner.level));
        return 0;
      case 'silence':
        this.silence(owner, target, atLevel(e.durationSec, owner.level), e.onFull);
        return 0;
      case 'swallow': {
        if (!target.alive) return 0;
        const until = t + this.sec(atLevel(e.durationSec, owner.level));
        target.swallow = { until, radius: e.radius, steps: e.steps };
        this.emit({
          type: 'statusApplied',
          tick: t,
          uid: target.uid,
          status: 'swallow',
          untilTick: until,
          source: owner.uid,
        });
        return 0;
      }
      case 'sleep':
        this.sleep(owner, target, atLevel(e.durationSec, owner.level), e.wakes, pc.depth);
        return 0;
      case 'refuge':
        this.hideInDream(owner, target);
        return 0;
      case 'rouse': {
        if (!target.alive) return 0;
        const left = (['sleep', 'stun', 'root'] as const).map((type) => ({
          type,
          ticks: { sleep: target.sleepUntil, stun: target.stunUntil, root: target.rootUntil }[type] - t,
        }));
        if (this.asleep(target)) this.wake(target, true);
        if (t < target.stunUntil) {
          target.stunUntil = t;
          this.emit({ type: 'statusEnded', tick: t, uid: target.uid, status: 'stun' });
        }
        if (t < target.rootUntil) {
          target.rootUntil = t;
          this.emit({ type: 'statusEnded', tick: t, uid: target.uid, status: 'root' });
          this.leaveTrap(target);
        }
        const near = { kind: 'nearestTo', origin: 'eventTarget', team: 'enemies', count: 1 } as const;
        const foe =
          e.passMinSec === undefined
            ? undefined
            : this.select(owner, near, { ...pc, eventTarget: target }, [])[0];
        for (const c of left)
          if (foe && c.ticks > 0 && e.passMinSec !== undefined)
            this.apply(
              owner,
              foe,
              { type: c.type, durationSec: Math.max(e.passMinSec, c.ticks / this.tps) },
              pc,
              0,
            );
        return 0;
      }
      case 'rewrite':
        this.rewrite(owner, target, atLevel(e.durationSec, owner.level));
        return 0;
      case 'feedEgg':
        this.feedEgg(owner.team, atLevel(e.amount, owner.level));
        return 0;
      case 'drainMana': {
        const took = this.isEgg(target) ? 0 : Math.min(target.mana, atLevel(e.amount, owner.level));
        if (took <= 0) return 0;
        this.setMana(target, target.mana - took);
        const egg = e.feed ? this.eggs[owner.team] : null;
        if (egg) this.feedEgg(owner.team, took);
        const kept = egg?.dragon ?? egg?.unit;
        if (e.shieldEach !== undefined && kept?.alive)
          this.apply(
            owner,
            kept,
            {
              type: 'shield',
              amount: { flat: took * atLevel(e.shieldEach, owner.level) },
              durationSec: e.shieldSec ?? 5,
            },
            pc,
            0,
          );
        if (e.burstEach !== undefined)
          for (const o of this.enemiesOf(owner))
            if (o !== target && o.alive && !this.lifted(o) && cheb(o.cell, target.cell) <= 1)
              this.apply(
                owner,
                o,
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: { flat: took * atLevel(e.burstEach, owner.level) },
                },
                pc,
                0,
              );
        const takers = this.alliesOf(owner).filter((a) => a.stats.maxMana > 0 && !this.isEgg(a));
        if (e.gives === 'faction') {
          const kin = takers.filter((a) => a.def.faction === owner.def.faction);
          for (const a of kin) this.gainMana(a, took / kin.length);
        } else if (e.gives === 'next') {
          const left = (a: Unit): number => a.stats.maxMana - a.mana;
          const next = takers
            .filter((a) => left(a) > 0)
            .sort((a, b) => left(a) - left(b) || a.uid - b.uid)[0];
          if (next) this.gainMana(next, took);
        }
        return 0;
      }
      case 'tradeHealth':
        this.tradeHealth(owner, target, atLevel(e.maxPct, owner.level));
        return 0;
      case 'passStolen': {
        const worm = pc.eventTarget;
        if (!worm || !target.alive || worm === target) return 0;
        const stolen = worm.statuses.filter((s) => s.stats !== undefined && s.source === worm.uid);
        if (stolen.length > 0) this.moveBuffs(worm, target, stolen);
        return 0;
      }
      case 'takeShield': {
        const amount = target.shields.reduce((n, s) => n + s.amount, 0);
        if (amount <= 0 || !owner.alive) return 0;
        target.shields = [];
        this.emit({ type: 'shield', tick: t, source: owner.uid, target: target.uid, amount: 0, total: 0 });
        this.addShield(owner, owner, amount, t + this.sec(atLevel(e.durationSec, owner.level)), undefined);
        return 0;
      }
      case 'writeBack':
        this.writeBack(owner, atLevel(e.hpPct, owner.level));
        return 0;
      case 'knockback': {
        const cells = Math.round(atLevel(e.cells, owner.level));
        const from = target.cell;
        // Away from where a blast fell; a skill without one drives them away from its target.
        const hub = e.outward ? (pc.blast ?? owner.target?.cell) : undefined;
        const middle = hub && cheb(hub, from) > 0 ? hub : owner.cell;
        if (e.domino) this.pushLine(owner, target, middle, cells);
        const pushed = this.slide(target, { cell: middle }, cells, true);
        if (e.slam && target.alive && cheb(from, target.cell) < cells) {
          // It stopped short: did it hit one of its own (spec 0112)?
          const x = target.cell.x + Math.sign(from.x - middle.x);
          const y = target.cell.y + Math.sign(from.y - middle.y);
          const into = inBounds(x, y) ? this.grid.get(cellKey({ x, y })) : undefined;
          if (into && into !== target && into.team !== owner.team)
            for (const v of [target, into])
              for (const f of e.slam) if (v.alive) this.apply(owner, v, f, pc, prevDamage);
        }
        if (!pushed && e.stunIfBlocked !== undefined && target.alive)
          this.apply(owner, target, { type: 'stun', durationSec: e.stunIfBlocked }, pc, prevDamage);
        return 0;
      }
      case 'rune':
        if (e.whereFell) {
          const cell = pc.eventTarget?.cell;
          if (owner.alive && cell && !this.runes.some((r) => cellKey(r.cell) === cellKey(cell)))
            this.placeRune(owner, { ...cell }, e, pc.depth);
        } else if (owner.alive) this.carveRunes(owner, target, e, pc);
        return 0;
      case 'cleanse':
        if (target.alive && this.clearPiles(target)) this.recompute(target);
        return 0;
      case 'hold':
        this.holdTime(owner, target, e);
        return 0;
      case 'restore': {
        const then = target.alive ? this.pastOf(target, e.sec) : undefined;
        if (then && then.hp > target.hp) this.heal(owner, target, then.hp - target.hp);
        return 0;
      }
      case 'shareBuff':
        for (const s of owner.statuses.slice())
          if (s.id === e.id && s.spec && target !== owner) this.applyBuff(owner, target, s.spec);
        return 0;
      case 'sweep':
        if (owner.alive) this.startSweep(owner, target, e, pc.depth);
        return 0;
      case 'endBuff': {
        const gone = target.statuses.filter((s) => s.id === e.id);
        for (const s of gone) this.removeStatus(target, s);
        if (gone.length > 0) this.recompute(target);
        return 0;
      }
      case 'rally':
        if (e.summonsOnly) {
          for (const a of this.alliesOf(owner)) {
            const d = cheb(a.cell, target.cell);
            if (a === owner || !a.summoned || d > e.radius || !this.canBeAttacked(a, target)) continue;
            // Already sent to this cast's other target: it stays with the nearer one.
            if (a.rallied?.at === t && a.rallied.to.alive && cheb(a.cell, a.rallied.to.cell) <= d) continue;
            a.target = target;
            a.rallied = { to: target, at: t, until: t + this.sec(RALLY_WALK_SEC) };
          }
          return 0;
        }
        for (const a of this.alliesOf(owner))
          if (
            a !== owner &&
            cheb(a.cell, owner.cell) <= e.radius &&
            this.canBeAttacked(a, target) &&
            this.canHit(a, target)
          )
            a.target = target;
        return 0;
      case 'mend':
        if (owner.alive) owner.downUsed = false;
        return 0;
      case 'volleyAlong':
        for (const s of this.units)
          if (
            s.alive &&
            (e.summons ? s.maker : s.riser) === owner &&
            s.target?.alive &&
            this.canHit(s, s.target)
          )
            this.pending.push({ at: t + 1, attacker: s, target: s.target, extra: true });
        return 0;
      case 'emptyStore':
        owner.stored = 0;
        return 0;
      case 'detonate':
        return this.detonate(owner, target, e, pc);
      case 'tie':
        this.tie(owner, target, e, pc.depth);
        return 0;
      case 'zone':
        this.openZone(
          owner,
          e.whereFell && pc.eventTarget ? pc.eventTarget.cell : target.cell,
          e,
          pc.depth,
          e.follows ? target : null,
        );
        return 0;
      case 'blaze':
        this.setAblaze(owner, target, e, pc.depth);
        return 0;
      case 'erupt':
        return this.erupt(owner, e, pc);
      case 'inheritMana':
        this.gainMana(target, ((pc.eventTarget?.mana ?? 0) * atLevel(e.pct, owner.level)) / 100);
        return 0;
      case 'chasm':
        this.openChasm(owner, e, pc);
        return 0;
      case 'strike':
        this.launch(
          owner,
          target,
          areaCells(target.cell, e.radius),
          t + this.sec(atLevel(e.delaySec, owner.level)),
          true,
          e.effects,
          pc.depth + 1,
          e.left,
        );
        return 0;
      case 'bomb':
        if (!target.alive) return 0;
        this.bombs.push({
          owner,
          on: target,
          at: t + this.sec(atLevel(e.delaySec, owner.level)),
          spec: e,
          depth: pc.depth + 1,
        });
        this.emit({
          type: 'statusApplied',
          tick: t,
          uid: target.uid,
          status: 'bomb',
          untilTick: t + this.sec(atLevel(e.delaySec, owner.level)),
          source: owner.uid,
        });
        return 0;
      case 'tunnel': {
        const mark = target.alive && !target.tunnel ? this.tunnelMark(target) : null;
        if (!mark) return 0;
        const stepTicks = Math.max(1, Math.round(this.tps / atLevel(e.cellsPerSec, owner.level)));
        target.tunnel = { steps: e.steps, since: t, stepTicks, nextStep: t, mark };
        target.target = null;
        target.liftedUntil = Infinity;
        target.untouchableUntil = Infinity;
        this.grid.delete(cellKey(target.cell));
        this.emit({
          type: 'statusApplied',
          tick: t,
          uid: target.uid,
          status: 'tunnel',
          untilTick: t + stepTicks * cheb(target.cell, mark.cell),
          source: owner.uid,
        });
        return 0;
      }
      case 'pull':
        if (e.over && this.haul(target, owner)) return 0;
        if (e.toTarget && (!owner.target || owner.target === target)) return 0;
        this.slide(
          target,
          e.toTarget && owner.target ? owner.target : owner,
          Math.round(atLevel(e.cells, owner.level)),
          true,
          true,
        );
        return 0;
      case 'hurl':
        this.hurl(owner, target, e, pc, prevDamage);
        return 0;
      case 'root':
      case 'stealth': {
        if (!target.alive) return 0;
        const ticks = this.sec(atLevel(e.durationSec, owner.level));
        const until = t + (e.type === 'root' ? this.controlTicks(target, ticks) : ticks);
        const slips = e.type === 'stealth' && t >= target.stealthUntil;
        if (e.type === 'root') {
          if (e.leaves) target.rootLeaves = { by: owner, spec: e.leaves, depth: pc.depth };
          if (until <= target.rootUntil) return 0;
          target.rootUntil = until;
        } else {
          if (until <= target.stealthUntil) return 0;
          target.stealthUntil = until;
          // Enemies lose sight of it at once.
          for (const o of this.units) if (o.team !== target.team && o.target === target) o.target = null;
        }
        this.emit({
          type: 'statusApplied',
          tick: t,
          uid: target.uid,
          status: e.type,
          untilTick: until,
          source: owner.uid,
        });
        if (slips) this.fire(target, 'onStealth', { cause: 'item', depth: pc.depth + 1 });
        return 0;
      }
    }
  }

  /**
   * Leap (spec 0044): `u` moves at once to the free cell next to `target` nearest to it (ties by board
   * order), facing it. Roots don't stop it; no free cell, no move.
   */
  /** He steps into the cell of a fallen ally (spec 0166); not while he can't move. */
  takePlace(u: Unit, to: Cell): void {
    if (!u.alive || this.lifted(u) || this.down(u) || u.stats.moveSpeed <= 0) return;
    if (this.tick < u.rootUntil || this.tick < u.stunUntil || this.asleep(u)) return;
    // A skeleton may have risen on it: then the free cell next to it, if that is closer than where he stands.
    const cell = this.grid.has(cellKey(to)) ? this.freeNear(to) : to;
    if (!cell || cheb(cell, to) >= cheb(u.cell, to)) return;
    if (this.blocked(cell.x, cell.y) || !this.sameSide(u.cell, cell.x, cell.y)) return;
    this.shove(u, { ...cell }, [{ ...cell }], false);
  }

  leap(u: Unit, target: Unit): void {
    if (!u.alive || !target.alive || target === u) return;
    let to: Cell | null = null;
    let bestD = Infinity;
    for (let y = target.cell.y - 1; y <= target.cell.y + 1; y++)
      for (let x = target.cell.x - 1; x <= target.cell.x + 1; x++) {
        if (!inBounds(x, y) || this.grid.has(y * BOARD_W + x) || this.blocked(x, y)) continue;
        // Nobody leaps a siege's wall.
        if (!this.sameSide(u.cell, x, y)) continue;
        const d = cheb({ x, y }, u.cell);
        if (d < bestD) {
          bestD = d;
          to = { x, y };
        }
      }
    if (!to) return;
    const from = u.cell;
    this.grid.delete(cellKey(from));
    u.cell = to;
    this.grid.set(cellKey(to), u);
    u.facing = facingTo(to, target.cell);
    this.emit({
      type: 'unitMoved',
      tick: this.tick,
      uid: u.uid,
      from,
      to,
      arriveTick: this.tick + this.sec(0.35),
      leap: true,
    });
    this.moved(u, this.tick + this.sec(0.35));
    u.busyUntil = Math.max(u.busyUntil, this.tick + this.sec(0.35));
    if (target.team !== u.team) u.target = target;
    this.updateCover(u);
  }

  /** Put a unit on a cell at once, as a short hop (spec 0116: a swap, forming up). */
  hop(u: Unit, to: Cell): void {
    const from = u.cell;
    if (this.grid.get(cellKey(from)) === u) this.grid.delete(cellKey(from));
    u.cell = to;
    this.grid.set(cellKey(to), u);
    this.emit({
      type: 'unitMoved',
      tick: this.tick,
      uid: u.uid,
      from,
      to,
      arriveTick: this.tick + this.sec(0.25),
      leap: true,
    });
    this.moved(u, this.tick + this.sec(0.25));
    this.updateCover(u);
  }

  /**
   * Hold the Line (spec 0116): owner and ally trade cells, rooted or stunned or not (like a leap). Never an
   * enemy, never a unit underground.
   */
  swap(owner: Unit, target: Unit): void {
    if (!owner.alive || !target.alive || target === owner || target.team !== owner.team) return;
    if (owner.tunnel || target.tunnel) return;
    const a = owner.cell;
    const b = target.cell;
    this.grid.delete(cellKey(a));
    this.grid.delete(cellKey(b));
    this.hop(owner, b);
    this.hop(target, a);
  }

  /**
   * Maul (spec 0121): the owner and an enemy trade cells at once. Bosses, statues, units underground and a
   * trade across a siege's wall never happen.
   */
  swapFoe(owner: Unit, target: Unit): void {
    if (!owner.alive || !target.alive || target.team === owner.team) return;
    if (owner.tunnel || target.tunnel) return;
    if (this.bossIds.has(target.def.id) || target.stats.hitsToBreak > 0) return;
    if (!this.sameSide(owner.cell, target.cell.x, target.cell.y)) return;
    const a = owner.cell;
    const b = target.cell;
    this.grid.delete(cellKey(a));
    this.grid.delete(cellKey(b));
    this.hop(owner, b);
    this.hop(target, a);
    owner.facing = facingTo(b, a);
  }

  /**
   * Change of Act (spec 0119): the enemy `target` trades cells with the owner's ally nearest any enemy
   * (never the owner), ties by unit id. Bosses, statues and units underground stay.
   */
  exchange(owner: Unit, target: Unit): void {
    if (!owner.alive || !target.alive || target.team === owner.team || target.tunnel) return;
    if (this.bossIds.has(target.def.id) || target.stats.hitsToBreak > 0) return;
    const foes = this.units.filter((o) => o.alive && o.team !== owner.team);
    const front = (u: Unit): number => Math.min(...foes.map((o) => cheb(o.cell, u.cell)));
    const ally = this.alliesOf(owner)
      .filter((u) => u !== owner && !u.tunnel && u.stats.hitsToBreak <= 0)
      .sort((a, b) => front(a) - front(b) || a.uid - b.uid)[0];
    if (!ally) return;
    const a = ally.cell;
    const b = target.cell;
    this.grid.delete(cellKey(a));
    this.grid.delete(cellKey(b));
    this.hop(ally, b);
    this.hop(target, a);
    // Both start the new act on a clean slate: whoever they fought is now across the board.
    ally.target = null;
    target.target = null;
  }

  /**
   * Applause (spec 0119): a performer of a team with the rule dodged, stunned an enemy or crit. Summons count
   * through their maker's faction. At the rule's `need` every living performer's mana fills.
   */
  clap(u: Unit): void {
    const rule = this.applauseRule[u.team];
    if (!rule) return;
    const faction = u.def.faction === rule.trait ? rule.trait : u.maker?.def.faction;
    if (faction !== rule.trait) return;
    const team = u.team;
    const n = this.applause[team] + 1;
    const performers = this.units.filter((o) => o.alive && o.team === team && o.def.faction === rule.trait);
    if (n < rule.need) {
      this.applause[team] = n;
      for (const p of performers)
        this.emit({
          type: 'statusApplied',
          tick: this.tick,
          uid: p.uid,
          status: 'applause',
          untilTick: null,
          source: u.uid,
          stacks: n,
          cap: rule.need,
        });
      return;
    }
    this.applause[team] = 0;
    for (const p of performers) {
      this.emit({ type: 'statusEnded', tick: this.tick, uid: p.uid, status: 'applause' });
      this.emit({
        type: 'statusApplied',
        tick: this.tick,
        uid: p.uid,
        status: 'encore',
        untilTick: this.tick + this.sec(1),
        source: u.uid,
      });
      if (p.stats.maxMana > 0) this.gainMana(p, p.stats.maxMana);
    }
  }

  /** Form Testudo (spec 0116): the owner's faction closes in around it, nearest first. */
  formUp(owner: Unit): void {
    const kin = this.alliesOf(owner)
      .filter((u) => u !== owner && u.alive && !u.tunnel && u.def.faction === owner.def.faction)
      .sort((a, b) => cheb(owner.cell, a.cell) - cheb(owner.cell, b.cell) || a.uid - b.uid);
    for (const u of kin) {
      const here = cheb(owner.cell, u.cell);
      if (here <= 1) continue;
      // The nearest ring around the owner with a free cell; in it, the cell nearest the unit, then by row and column.
      let to: Cell | null = null;
      for (let r = 1; r < here && !to; r++) {
        let bestD = Infinity;
        for (let y = owner.cell.y - r; y <= owner.cell.y + r; y++)
          for (let x = owner.cell.x - r; x <= owner.cell.x + r; x++) {
            if (Math.max(Math.abs(x - owner.cell.x), Math.abs(y - owner.cell.y)) !== r) continue;
            if (!inBounds(x, y) || this.grid.has(y * BOARD_W + x) || this.blocked(x, y)) continue;
            if (!this.sameSide(u.cell, x, y)) continue;
            const d = cheb({ x, y }, u.cell);
            if (d < bestD) {
              bestD = d;
              to = { x, y };
            }
          }
      }
      if (to) this.hop(u, to);
    }
  }

  /** The next leap of a chain (the Moonblade), when it is due. */
  nextLeap(u: Unit, c: LeapChain): void {
    // A stun ends it, but never a boss's skill (spec 0153).
    if (this.tick < u.stunUntil && !u.boss) u.leapChain = null;
    if (u.leapChain !== c || this.tick < c.nextAt) return;
    const next = this.nearestOf(
      u,
      this.enemiesOf(u).filter(
        (o) => !c.seen.has(o.uid) && this.canBeAttacked(u, o) && this.sameSide(u.cell, o.cell.x, o.cell.y),
      ),
    );
    c.left--;
    c.nextAt = this.tick + c.every;
    if (!next || c.left <= 0) u.leapChain = null;
    if (!next) return;
    c.seen.add(next.uid);
    this.leap(u, next);
    this.runSteps(u, c.steps, { cause: 'ability', eventTarget: next, depth: c.depth });
  }

  /** Place summons on the free cells nearest the owner (closest first, then reading order). */
  build(owner: Unit, e: Extract<Effect, { type: 'summon' }>, pc: ProcCtx, near: Unit = owner): void {
    if (e.fromFallenSec !== undefined) {
      const at = pc.eventTarget && owner.alive ? this.freeNear(pc.eventTarget.cell) : null;
      const mine = this.units.filter((o) => o.alive && o.maker === owner && o.def.id === e.unit);
      if (!at || (e.max !== undefined && mine.length >= atLevel(e.max, owner.level))) return;
      const s = this.makeUnit(owner.team, { def: e.unit, items: [], cell: at }, true);
      s.maker = owner;
      s.fadeAt = this.tick + this.sec(atLevel(e.fromFallenSec, owner.level));
      this.fire(s, 'onBattleStart', { cause: 'item', depth: 1 });
      return;
    }
    const delay = e.delaySec === undefined ? 0 : atLevel(e.delaySec, owner.level);
    if (delay > 0) {
      if (owner.alive) this.laterSummons.push({ at: this.tick + this.sec(delay), owner, e, pc });
      return;
    }
    let count = Math.round(atLevel(e.count, owner.level));
    if (e.max !== undefined) {
      const mine = this.units.filter((o) => o.alive && o.maker === owner && o.def.id === e.unit);
      const room = Math.round(atLevel(e.max, owner.level)) - mine.length;
      if (room <= 0) {
        for (const o of mine) for (const f of e.full ?? []) this.apply(owner, o, f, pc, 0);
        return;
      }
      count = Math.min(count, room);
    }
    this.summon(owner, e.unit, count, e.burst, pc, near.cell);
  }

  /** The one with the lowest share of its health left (ties: the first on the field), or null. */
  mostHurt(list: readonly Unit[]): Unit | null {
    let worst: Unit | null = null;
    for (const o of list) if (!worst || o.hp / this.maxHp(o) < worst.hp / this.maxHp(worst)) worst = o;
    return worst;
  }

  /** A minion bursts for good (spec 0133): damage from its raiser to every enemy within the radius. */
  burstMinion(owner: Unit, minion: Unit, burst: MinionBurst, depth: number): void {
    const cell = { ...minion.cell };
    this.emit({ type: 'boneBurst', tick: this.tick, uid: minion.uid, radius: burst.radius });
    this.killOff(minion);
    const flat = atLevel(burst.damage, owner.level);
    for (const o of this.units.slice())
      if (o.alive && o.team !== owner.team && !this.lifted(o) && cheb(o.cell, cell) <= burst.radius)
        this.apply(
          owner,
          o,
          { type: 'damage', damageType: 'physical', amount: { flat } },
          { cause: 'ability', depth },
          0,
        );
  }

  /** Used up for good: no catch, no ward, no bone pile. */
  killOff(u: Unit): void {
    u.ward = false;
    u.hp = 0;
    u.downUsed = true;
    u.caught = true;
    this.die(u, null);
  }

  summon(
    owner: Unit,
    unit: UnitId,
    count: number,
    burst?: MinionBurst,
    pc?: ProcCtx,
    near: Cell = owner.cell,
  ): void {
    if (!owner.alive) return;
    // A Gravedigger's Dig (spec 0050): his own minions, under his Grave Robber cap. At the cap his most hurt
    // one bursts to make room (spec 0133), never one this same Dig raised.
    const gr = owner.def.passive?.graveRobber;
    if (gr && gr.unit === unit) {
      const cap = Math.round(atLevel(gr.maxMinions, owner.level));
      const fresh = new Set<Unit>();
      for (let i = 0; i < count; i++) {
        const mine = this.units.filter((o) => o.alive && o.riser === owner);
        if (mine.length >= cap) {
          const old = this.mostHurt(mine.filter((o) => !fresh.has(o)));
          if (!burst || !old) return;
          this.burstMinion(owner, old, burst, pc?.depth ?? 0);
          if (old.alive || !owner.alive) return;
        }
        const s = this.raise(owner.team, unit, owner.cell, owner);
        if (!s) return;
        s.riser = owner;
        fresh.add(s);
      }
      return;
    }
    const free: Cell[] = [];
    for (let y = 0; y < BOARD_H; y++)
      for (let x = 0; x < BOARD_W; x++)
        if (!this.grid.has(y * BOARD_W + x) && !this.blocked(x, y) && this.sameSide(near, x, y))
          free.push({ x, y });
    free.sort((a, b) => cheb(near, a) - cheb(near, b));
    for (const cell of free.slice(0, count)) {
      const s = this.makeUnit(owner.team, { def: unit, items: [], cell }, true);
      s.maker = owner;
      this.fire(s, 'onBattleStart', { cause: 'item', depth: 1 });
      this.fire(owner, 'onSummoned', { cause: 'item', eventTarget: s, depth: 1 });
    }
  }

  /**
   * Moves `mover` up to `cells` cells straight away from `away` (toward it with `toward`, a pull),
   * through free cells. `forced`: a push (a quick shove) rather than the unit's own step, which goes straight
   * along the side it is farther off on (the other, when that is shut and it is as far off on both). Returns
   * whether it moved.
   */
  slide(mover: Unit, away: { readonly cell: Cell }, cells: number, forced: boolean, toward = false): boolean {
    const target = mover;
    if (!target.alive || cells <= 0 || target.stats.moveSpeed <= 0) return false;
    if (forced && this.unmoved(target)) return false;
    if (target.cell.x === away.cell.x && target.cell.y === away.cell.y) return false;
    const from = target.cell;
    let to = from;
    const path: Cell[] = [];
    const own = forced ? null : this.backOff(from, away.cell);
    for (let i = 0; i < cells; i++) {
      // A push keeps its line; a pull re-aims each cell and stops next to the puller.
      const origin = toward ? to : from;
      if (toward && cheb(to, away.cell) <= 1) break;
      const sign = toward ? -1 : 1;
      const dx = own ? own[0] : sign * Math.sign(origin.x - away.cell.x);
      const dy = own ? own[1] : sign * Math.sign(origin.y - away.cell.y);
      const x = to.x + dx;
      const y = to.y + dy;
      if (!inBounds(x, y) || this.grid.has(y * BOARD_W + x) || this.blocked(x, y)) break;
      // Nothing is pushed or pulled over the siege wall (spec 0104).
      if (this.crossesWall(to, { x, y })) break;
      to = { x, y };
      path.push(to);
    }
    if (to === from) return false;
    this.shove(target, to, path, forced);
    return true;
  }

  /** The way a unit at `from` walks to get away from `foe`: straight, the first one open. */
  backOff(from: Cell, foe: Cell): readonly [number, number] {
    const x = from.x - foe.x;
    const y = from.y - foe.y;
    const ways: (readonly [number, number])[] = [];
    if (Math.abs(y) >= Math.abs(x)) ways.push([0, Math.sign(y)]);
    if (Math.abs(x) >= Math.abs(y)) ways.push([Math.sign(x), 0]);
    const open = ways.find(([dx, dy]) => {
      const c = { x: from.x + dx, y: from.y + dy };
      return inBounds(c.x, c.y) && !this.grid.has(cellKey(c)) && !this.blocked(c.x, c.y);
    });
    return open ?? ways[0]!;
  }

  /** Kickback's line (spec 0166): the enemies right behind `u`, seen from `from`, are pushed first, the last one first. */
  pushLine(owner: Unit, u: Unit, from: Cell, cells: number): void {
    if (u.stats.moveSpeed <= 0) return;
    const dx = Math.sign(u.cell.x - from.x);
    const dy = Math.sign(u.cell.y - from.y);
    if (dx === 0 && dy === 0) return;
    const line: Unit[] = [];
    for (let x = u.cell.x + dx, y = u.cell.y + dy; inBounds(x, y); x += dx, y += dy) {
      const o = this.grid.get(cellKey({ x, y }));
      if (!o || !o.alive || o.team === owner.team || o.stats.moveSpeed <= 0) break;
      if (this.untouchable(o) || this.lifted(o) || this.down(o) || this.unmoved(o)) break;
      line.push(o);
    }
    for (const o of line.reverse())
      this.slide(o, { cell: { x: o.cell.x - dx, y: o.cell.y - dy } }, cells, true);
  }

  /**
   * Death Grip (spec 0135): `mover` lands on the free cell next to `by` that is nearest to it, whoever stands
   * between. False when it is held, already next to him, or no such cell is free; never over the siege wall.
   */
  haul(mover: Unit, by: Unit): boolean {
    if (!mover.alive || mover.stats.moveSpeed <= 0 || cheb(mover.cell, by.cell) <= 1) return false;
    if (this.unmoved(mover)) return false;
    let best: Cell | null = null;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const to = { x: by.cell.x + dx, y: by.cell.y + dy };
        if (!inBounds(to.x, to.y) || this.grid.has(cellKey(to)) || this.blocked(to.x, to.y)) continue;
        if (this.crossesWall(mover.cell, to)) continue;
        if (!best || cheb(to, mover.cell) < cheb(best, mover.cell)) best = to;
      }
    if (!best) return false;
    this.shove(mover, best, [best], true);
    return true;
  }

  /** Human Cannonball: `u` is thrown at the enemy farthest from the thrower, and both take the landing. */
  hurl(owner: Unit, u: Unit, e: Extract<Effect, { type: 'hurl' }>, pc: ProcCtx, prevDamage: number): void {
    if (!u.alive) return;
    let at: Unit | null = null;
    for (const o of this.enemiesOf(owner)) {
      if (o === u || !o.alive || this.lifted(o) || this.untouchable(o) || this.down(o)) continue;
      if (this.hiddenFrom(owner, o)) continue;
      if (!at || cheb(owner.cell, o.cell) > cheb(owner.cell, at.cell)) at = o;
    }
    if (!at || (cheb(u.cell, at.cell) > 1 && !this.haul(u, at))) {
      this.apply(owner, u, { type: 'stun', durationSec: e.stunIfHeld }, pc, prevDamage);
      return;
    }
    for (const v of [u, at]) for (const f of e.slam) if (v.alive) this.apply(owner, v, f, pc, prevDamage);
  }

  /** Put `target` on `to` at once, having entered the cells of `path` on the way. */
  shove(target: Unit, to: Cell, path: readonly Cell[], forced: boolean): void {
    const from = target.cell;
    this.grid.delete(cellKey(from));
    target.cell = to;
    this.grid.set(cellKey(to), target);
    const arrive = forced
      ? this.tick + 3
      : this.tick + Math.max(1, Math.round((this.tps * cheb(from, to)) / target.stats.moveSpeed));
    target.busyUntil = Math.max(target.busyUntil, arrive);
    this.emit({
      type: 'unitMoved',
      tick: this.tick,
      uid: target.uid,
      from,
      to,
      arriveTick: arrive,
      forced,
    });
    this.updateCover(target);
    this.moved(target, arrive);
    this.entered(target, path);
  }

  /**
   * Turn into the wolf form (spec 0120): once a fight, only a unit that has one. It heals, its wolf stats
   * join, its range becomes 1 (`recompute`), the view hears a `wolf` status and its `onTransform` fires.
   */
  turnWolf(u: Unit, depth: number): boolean {
    const w = u.def.passive?.wolf;
    if (!w || u.wolf || !u.alive || u.hp <= 0 || this.down(u)) return false;
    u.wolf = true;
    u.permMods.push(w.stats);
    // Its wolf's skill (spec 0121) from now on; the mana it has stays.
    const skill = w.ability ? this.ctx.content.db.abilities[w.ability] : undefined;
    if (skill) {
      u.ability = skill;
      u.abilityNeedsTarget = stepNeedsTarget(skill.steps[0]);
    }
    this.recompute(u);
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: u.uid,
      status: 'wolf',
      untilTick: null,
      source: u.uid,
    });
    const heal = atLevel(w.healPct, u.level);
    if (heal > 0) this.heal(u, u, (this.maxHp(u) * heal) / 100);
    // Its tricks on turning go first (a leap at its quarry), then a target out of a wolf's reach is let
    // go: it picks again on its next act.
    if (depth < MAX_DEPTH) this.fire(u, 'onTransform', { cause: 'item', depth: depth + 1 });
    if (u.target && !this.canHit(u, u.target)) u.target = null;
    return true;
  }

  /** Allies of the owner's faction (not the owner) on the cells around `target` (spec 0120, Pack Hunting). */
  packAround(target: Unit, owner: Unit): number {
    let n = 0;
    for (const o of this.units)
      if (
        o !== owner &&
        o.alive &&
        o.team === owner.team &&
        o.def.faction === owner.def.faction &&
        !o.tunnel &&
        cheb(o.cell, target.cell) === 1
      )
        n++;
    return n;
  }

  /**
   * Ride straight, up, down, left or right and through nobody, to a random free cell still in reach of `target`, at least 2 cells from it (spec 0114,
   * 2026-12-13), attacking on the way. Stays put when no such cell is free.
   */
  reposition(mover: Unit, target: Unit): boolean {
    if (mover.stats.moveSpeed <= 0) return false;
    const range = mover.stats.range;
    const near = Math.max(2, mover.stats.minRange);
    const from = mover.cell;
    const free: Cell[] = [];
    for (const [dx, dy] of WALK_STEPS)
      for (let c = { x: from.x + dx, y: from.y + dy }; ; c = { x: c.x + dx, y: c.y + dy }) {
        if (!inBounds(c.x, c.y) || this.grid.has(cellKey(c)) || this.blocked(c.x, c.y)) break;
        if (this.crossesWall(from, c)) break;
        if (cheb(c, target.cell) >= near && this.within(c, target.cell, range)) free.push(c);
      }
    if (free.length === 0) return false;
    const to = this.rng.pick(free);
    this.grid.delete(cellKey(from));
    mover.cell = to;
    this.grid.set(cellKey(to), mover);
    const arrive = this.tick + Math.max(1, Math.round((this.tps * cheb(from, to)) / mover.stats.moveSpeed));
    // He shoots from the saddle: the ride does not keep him busy, he faces his target and keeps
    // attacking (from the cell he rides to) while he travels.
    mover.facing = facingTo(to, target.cell);
    this.emit({
      type: 'unitMoved',
      tick: this.tick,
      uid: mover.uid,
      from,
      to,
      arriveTick: arrive,
      forced: false,
    });
    this.updateCover(mover);
    this.moved(mover, arrive);
    this.entered(mover, [to]);
    return true;
  }

  // ---------- runes (spec 0040) ----------

  /** Carve runes on the free cells nearest `near`, the side facing the owner first. */
  carveRunes(owner: Unit, near: Unit, e: RuneEffect, pc: ProcCtx): void {
    const count = Math.round(atLevel(e.count, owner.level));
    const taken = new Set(this.runes.map((r) => cellKey(r.cell)));
    const free: Cell[] = [];
    for (let y = 0; y < BOARD_H; y++)
      for (let x = 0; x < BOARD_W; x++) {
        const k = y * BOARD_W + x;
        if (!this.grid.has(k) && !this.blocked(x, y) && !taken.has(k)) free.push({ x, y });
      }
    free.sort((a, b) => cheb(near.cell, a) - cheb(near.cell, b) || cheb(owner.cell, a) - cheb(owner.cell, b));
    for (const cell of free.slice(0, count)) this.placeRune(owner, cell, e, pc.depth);
  }

  placeRune(owner: Unit, cell: Cell, spec: RuneEffect, depth: number): void {
    const until = this.tick + this.sec(atLevel(spec.durationSec, owner.level));
    const r: Rune = { id: this.nextRune++, owner, cell, until, spec, depth: depth + 1 };
    this.runes.push(r);
    this.emit({ type: 'runePlaced', tick: this.tick, id: r.id, owner: owner.uid, cell, untilTick: until });
  }

  /** A unit came onto these cells, in order: the first enemy rune among them goes off under it. */
  entered(u: Unit, cells: readonly Cell[]): void {
    for (const c of cells) {
      if (!u.alive) return;
      const r = this.runes.find((x) => x.cell.x === c.x && x.cell.y === c.y && x.owner.team !== u.team);
      if (!r) continue;
      this.endRune(r, 'stepped');
      const pc: ProcCtx = { cause: 'ability', eventTarget: u, depth: r.depth };
      for (const eff of r.spec.step) this.apply(r.owner, u, eff, pc, 0);
      this.runeMana(r);
      if (r.spec.chain) for (const o of this.runes.filter((x) => x.owner === r.owner)) this.burstRune(o);
    }
  }

  /** The rune bursts: every enemy of its carver on or next to it takes the burst. */
  burstRune(r: Rune): void {
    if (!this.runes.includes(r)) return;
    // A trap has nothing to burst (spec 0153): it fades.
    this.endRune(r, r.spec.burst.length > 0 ? 'burst' : 'faded');
    const pc: ProcCtx = { cause: 'ability', depth: r.depth };
    const hit = this.units.filter((o) => o.alive && o.team !== r.owner.team && cheb(o.cell, r.cell) <= 1);
    for (const o of hit) for (const eff of r.spec.burst) this.apply(r.owner, o, eff, pc, 0);
    this.runeMana(r);
  }

  /** The carver's mana for one of his runes going off. */
  runeMana(r: Rune): void {
    const m = r.spec.manaOnTrigger === undefined ? 0 : atLevel(r.spec.manaOnTrigger, r.owner.level);
    if (m > 0 && r.owner.alive) this.gainMana(r.owner, m);
  }

  endRune(r: Rune, how: 'stepped' | 'burst' | 'faded'): void {
    const i = this.runes.indexOf(r);
    if (i < 0) return;
    this.runes.splice(i, 1);
    this.emit({ type: 'runeEnded', tick: this.tick, id: r.id, cell: r.cell, how });
  }

  // ---------- sand walls (spec 0114) ----------

  raiseWall(owner: Unit, e: Extract<Effect, { type: 'sandWall' }>, pc: ProcCtx): void {
    if (!owner.alive) return;
    const row = owner.cell.y + (owner.team === 'player' ? -1 : 1);
    if (row < 0 || row >= BOARD_H) return;
    const half = Math.floor(e.width / 2);
    const x0 = e.width <= 0 ? 0 : Math.max(0, owner.cell.x - half);
    const x1 = e.width <= 0 ? BOARD_W - 1 : Math.min(BOARD_W - 1, owner.cell.x + half);
    // One wall per maker: a new one replaces the old.
    for (const w of this.walls.filter((x) => x.owner === owner)) this.dropWall(w);
    const w: SandWall = {
      id: this.nextChasm++,
      owner,
      row,
      x0,
      x1,
      until: this.tick + this.sec(atLevel(e.durationSec, owner.level)),
      onBlock: e.onBlock ?? [],
      onFall: e.onFall ?? [],
      depth: pc.depth + 1,
    };
    this.walls.push(w);
    const cells: Cell[] = [];
    for (let x = x0; x <= x1; x++) cells.push({ x, y: row });
    this.emit({ type: 'wallRaised', tick: this.tick, id: w.id, owner: owner.uid, cells, untilTick: w.until });
  }

  dropWall(w: SandWall): void {
    this.walls = this.walls.filter((x) => x !== w);
    this.emit({ type: 'wallFell', tick: this.tick, id: w.id });
    if (w.onFall.length === 0 || !w.owner.alive) return;
    const pc: ProcCtx = { cause: 'ability', depth: w.depth };
    for (const o of this.enemiesOf(w.owner)) {
      if (this.lifted(o) || this.untouchable(o)) continue;
      if (Math.abs(o.cell.y - w.row) > 1 || o.cell.x < w.x0 - 1 || o.cell.x > w.x1 + 1) continue;
      for (const e of w.onFall) if (o.alive) this.apply(w.owner, o, e, pc, 0);
    }
  }

  /** A ranged shot at `target` crosses one of its side's sand walls: the sand takes it (spec 0114). */
  wallStops(shooter: Unit, target: Unit): boolean {
    if (shooter.stats.range <= 1 || shooter.team === target.team) return false;
    const a = shooter.cell;
    const b = target.cell;
    for (const w of this.walls) {
      if (w.owner.team !== target.team) continue;
      if ((a.y - w.row) * (b.y - w.row) >= 0) continue;
      const x = Math.round(a.x + ((b.x - a.x) * (w.row - a.y)) / (b.y - a.y));
      if (x < w.x0 || x > w.x1) continue;
      this.emit({
        type: 'damage',
        tick: this.tick,
        source: shooter.uid,
        target: target.uid,
        amount: 0,
        absorbed: 0,
        blocked: true,
        damageType: shooter.def.attackDamageType ?? 'physical',
        cause: 'attack',
        hp: Math.max(0, target.hp),
      });
      const pc: ProcCtx = { cause: 'ability', depth: w.depth };
      for (const e of w.onBlock) if (shooter.alive) this.apply(w.owner, shooter, e, pc, 0);
      return true;
    }
    return false;
  }

  // ---------- chasms (spec 0112) ----------

  /** Split the enemy's half open along its fullest row (nearest the middle on a tie). */
  openChasm(owner: Unit, e: ChasmEffect, pc: ProcCtx): void {
    const top = owner.team === 'player' ? 0 : HALF;
    const foes = this.enemiesOf(owner).filter((o) => !this.lifted(o));
    const inHalf = foes.filter((o) => o.cell.y >= top && o.cell.y < top + HALF);
    // Nobody left back there: wherever they are.
    const near = inHalf.length > 0 ? inHalf : foes;
    const fullest = (axis: 'x' | 'y', mid: number): number | null => {
      let best: number | null = null;
      let bestN = 0;
      for (const at of new Set(near.map((o) => o.cell[axis]))) {
        const n = near.filter((o) => o.cell[axis] === at).length;
        const closer =
          best !== null &&
          (Math.abs(at - mid) < Math.abs(best - mid) ||
            (Math.abs(at - mid) === Math.abs(best - mid) && at < best));
        if (n > bestN || (n === bestN && closer)) {
          best = at;
          bestN = n;
        }
      }
      return best;
    };
    const row = fullest('y', HALF - 0.5);
    if (row === null) return;
    const cells: Cell[] = [];
    for (let x = 0; x < BOARD_W; x++) cells.push({ x, y: row });
    const col = e.cross ? fullest('x', (BOARD_W - 1) / 2) : null;
    if (col !== null) {
      const from = row < HALF ? 0 : HALF;
      for (let y = from; y < from + HALF; y++) if (y !== row) cells.push({ x: col, y });
    }
    const c: Chasm = {
      id: this.nextChasm++,
      owner,
      cells,
      until: this.tick + this.sec(atLevel(e.durationSec, owner.level)),
      spec: e,
      depth: pc.depth + 1,
    };
    this.chasms.push(c);
    this.coverChasms();
    this.emit({
      type: 'chasmOpened',
      tick: this.tick,
      id: c.id,
      owner: owner.uid,
      cells,
      untilTick: c.until,
    });
    this.chasmHits(c, e.effects, 0);
  }

  closeChasm(c: Chasm): void {
    this.chasms = this.chasms.filter((x) => x !== c);
    this.coverChasms();
    const close = c.spec.close ?? [];
    this.emit({
      type: 'chasmClosed',
      tick: this.tick,
      id: c.id,
      cells: c.cells,
      slam: close.length > 0,
    });
    this.chasmHits(c, close, 1);
  }

  /** `effects` on every enemy of the chasm's maker within `reach` cells of it. */
  chasmHits(c: Chasm, effects: readonly Effect[], reach: number): void {
    const hit = this.enemiesOf(c.owner).filter(
      (o) => !this.lifted(o) && c.cells.some((x) => cheb(x, o.cell) <= reach),
    );
    const pc: ProcCtx = { cause: 'ability', depth: c.depth };
    for (const o of hit) for (const e of effects) if (o.alive) this.apply(c.owner, o, e, pc, 0);
  }

  coverChasms(): void {
    this.chasmCells = new Set(this.chasms.flatMap((c) => c.cells.map(cellKey)));
  }

  applyBuff(owner: Unit, target: Unit, given: BuffSpec): void {
    if (!target.alive) return;
    let spec = given;
    if (spec.stacking === 'stack' && (spec.stacks ?? 1) > 1) {
      const { stacks, ...one } = spec;
      for (let i = 0; i < (stacks ?? 1); i++) this.applyBuff(owner, target, one);
      return;
    }
    if (owner.team !== target.team && this.bossIds.has(target.def.id)) spec = this.onBoss(spec, owner.level);
    const t = this.tick;
    const until =
      spec.durationSec !== undefined ? t + this.sec(atLevel(spec.durationSec, owner.level)) : null;
    const existing = target.statuses.find((s) => s.id === spec.id);
    if (existing && spec.stacking === 'ignore') return;
    // A capped stack (spec 0117): the team's tier sets the cap, else the grant's own. Past it nothing is
    // added; whoever lands the last stack, the `atCap` stats join once.
    const capRule =
      spec.stacking === 'stack' && spec.maxStacks !== undefined
        ? (this.stackRule[target.team].get(spec.id) ?? { maxStacks: spec.maxStacks, atCap: spec.atCap })
        : null;
    let full = false;
    if (capRule) {
      const have = target.statuses.filter(
        (s) => s.id === spec.id && (!spec.perCaster || s.source === owner.uid),
      ).length;
      if (have >= capRule.maxStacks) return;
      if (have + 1 === capRule.maxStacks && capRule.atCap) {
        target.statuses.push({
          id: `${spec.id}_full`,
          until,
          charges: null,
          stats: capRule.atCap,
          source: owner.uid,
          regs: [],
        });
        full = true;
      }
    }
    if (existing && spec.stacking === 'refresh') {
      existing.until = until;
      existing.charges = spec.charges ?? null;
      // A rule that belongs to its caster goes to the newest one; a mark keeps the rules it had (spec 0166).
      if (spec.healsCaster) existing.source = owner.uid;
      if (spec.shortSight || spec.passes) existing.spec = { ...existing.spec, ...spec };
      // The stronger of two (one line at two stars shares its buffs' ids).
      const stronger = strength(spec.stats) > strength(existing.stats);
      if (stronger) existing.stats = spec.stats;
      if (stronger || spec.shortSight || spec.passes) this.recompute(target);
    } else {
      const inst: StatusInst = {
        id: spec.id,
        until,
        charges: spec.charges ?? null,
        stats: spec.stats,
        source: owner.uid,
        regs: [],
        spec,
      };
      // Its numbers are its caster's: they would be read at the bearer's star otherwise.
      inst.regs = (spec.triggers ?? []).map((te) =>
        this.reg(atStar(te, owner.level), { kind: 'status', status: inst }),
      );
      target.statuses.push(inst);
      target.regs.push(...inst.regs);
      this.recompute(target);
    }
    // A capped stack (spec 0117) reports its count and cap, for the rage marks, and a flash when full.
    const stacks = capRule ? target.statuses.filter((s) => s.id === spec.id).length : undefined;
    this.emit({
      type: 'statusApplied',
      tick: t,
      uid: target.uid,
      status: spec.id,
      untilTick: until,
      source: owner.uid,
      ...(stacks !== undefined && capRule ? { stacks, cap: capRule.maxStacks } : {}),
      // A renewal keeps the stats of the copy already there.
      ...((existing && spec.stacking === 'refresh' ? existing.stats : spec.stats)
        ? { stats: (existing && spec.stacking === 'refresh' ? existing.stats : spec.stats) as StatMods }
        : {}),
      ...(spec.stacking === 'stack' ? { copy: true as const } : {}),
    });
    if (full)
      this.emit({
        type: 'statusApplied',
        tick: t,
        uid: target.uid,
        status: `${spec.id}_full`,
        untilTick: until,
        source: owner.uid,
        ...(capRule?.atCap ? { stats: capRule.atCap } : {}),
      });
  }

  /** Weakens `target` and gives `owner` the attack damage it lost (spec 0136, Stolen Strength). */
  stealStrength(owner: Unit, target: Unit, spec: BuffSpec): void {
    if (!target.alive) return;
    // Already weakened by this: lift it first, so a renewed theft takes the full amount again.
    const old = spec.stacking === 'refresh' ? target.statuses.find((s) => s.id === spec.id) : undefined;
    if (old) {
      this.removeStatus(target, old);
      this.recompute(target);
    }
    const before = target.stats.attackDamage;
    this.applyBuff(owner, target, spec);
    const taken = before - target.stats.attackDamage;
    if (taken <= 0) return;
    this.applyBuff(owner, owner, {
      id: 'stolen_strength',
      stacking: 'stack',
      stats: { flat: { attackDamage: this.flatFor(owner, 'attackDamage', taken) } },
    });
    const share = owner.def.passive?.strengthShare;
    if (share === undefined) return;
    const flat = (taken * atLevel(share, owner.level)) / 100;
    for (const a of this.alliesOf(owner))
      if (a.summoned && !this.isEgg(a))
        this.applyBuff(owner, a, {
          id: 'stolen_strength',
          stacking: 'stack',
          stats: { flat: { attackDamage: this.flatFor(a, 'attackDamage', flat) } },
        });
  }

  /**
   * The owner becomes a copy of `target` for `sec` seconds (spec 0123): a `mimic` status, sourced from the target
   * so the view can draw it, whose stats lift the owner's attack, speed and armor to the target's where higher.
   */
  mimic(owner: Unit, target: Unit, sec: number, steals = false): void {
    if (!owner.alive || !target.alive || owner === target) return;
    // Whoever he copied before gets back what he took.
    for (const u of this.units) {
      const lost = u.statuses.find((s) => s.id === 'copied_out' && s.source === owner.uid);
      if (!lost) continue;
      this.removeStatus(u, lost);
      this.recompute(u);
    }
    const old = owner.statuses.find((s) => s.id === 'mimic');
    if (old) {
      this.removeStatus(owner, old);
      this.recompute(owner);
    }
    const flat: Partial<Record<StatKey, number>> = {};
    const taken: Partial<Record<StatKey, number>> = {};
    for (const k of ['attackDamage', 'attackSpeed', 'armor', 'magicResist'] as const) {
      const gap = target.stats[k] - owner.stats[k];
      if (gap <= 0) continue;
      flat[k] = this.flatFor(owner, k, gap);
      taken[k] = this.flatFor(target, k, -gap);
    }
    this.applyBuff(target, owner, { id: 'mimic', durationSec: sec, stacking: 'refresh', stats: { flat } });
    if (!steals) return;
    this.applyBuff(owner, target, {
      id: 'copied_out',
      durationSec: sec,
      stacking: 'refresh',
      stats: { flat: taken },
    });
  }

  // ---------- the Mirror Order's glass (spec 0166) ----------

  /** A line of light or glass from one unit to another, for the view. */
  glint(from: Unit, to: Unit, sec: number): void {
    const untilTick = this.tick + this.sec(sec);
    this.emit({ type: 'beamsHeld', tick: this.tick, uid: from.uid, target: to.uid, untilTick, glass: true });
  }

  /** Take every stack of `id` that `owner` put on `u` off it; how many there were. */
  takeStacks(owner: Unit, u: Unit, id: StatusId): number {
    const mine = u.statuses.filter((s) => s.id === id && s.source === owner.uid);
    for (const s of mine) this.removeStatus(u, s);
    if (mine.length > 0 && u.alive) this.recompute(u);
    return mine.length;
  }

  recall(owner: Unit, e: Extract<Effect, { type: 'recall' }>, pc: ProcCtx): number {
    let dealt = 0;
    const hit = new Set<Unit>();
    const enemies = this.enemiesOf(owner).filter((u) => !this.lifted(u));
    const holders = enemies.map((u) => ({ u, n: this.takeStacks(owner, u, e.buff) })).filter((h) => h.n > 0);
    const held = new Set(holders.map((h) => h.u));
    for (const { u, n } of holders) {
      this.glint(u, owner, 0.3);
      const way = [u.cell, ...lineCells(owner.cell, u.cell)];
      const cut = enemies.filter((o) => !held.has(o) && !hit.has(o) && way.some((c) => cheb(c, o.cell) <= 1));
      for (let i = 0; i < n; i++)
        dealt += this.apply(owner, u, { type: 'damage', damageType: 'physical', amount: e.amount }, pc, 0);
      hit.add(u);
      for (const o of cut) {
        hit.add(o);
        dealt += this.apply(owner, o, { type: 'damage', damageType: 'physical', amount: e.cut }, pc, 0);
      }
    }
    if (e.mirrorAt !== undefined && hit.size >= e.mirrorAt) this.addMirrors(owner, 1, owner);
    return dealt;
  }

  scatter(owner: Unit, e: Extract<Effect, { type: 'scatter' }>, pc: ProcCtx): number {
    const dead = pc.eventTarget;
    if (!dead) return 0;
    const n = this.takeStacks(owner, dead, e.buff.id);
    const near = this.enemiesOf(owner)
      .filter((u) => u !== dead && !this.lifted(u) && cheb(dead.cell, u.cell) <= 2)
      .sort((a, b) => cheb(dead.cell, a.cell) - cheb(dead.cell, b.cell) || a.uid - b.uid);
    let dealt = 0;
    for (let i = 0; i < n && near.length > 0; i++) {
      const to = near[i % near.length]!;
      if (!to.alive) continue;
      this.applyBuff(owner, to, e.buff);
      dealt += this.apply(owner, to, { type: 'damage', damageType: 'physical', amount: e.amount }, pc, 0);
    }
    return dealt;
  }

  bounce(owner: Unit, e: Extract<Effect, { type: 'bounce' }>, pc: ProcCtx): number {
    const beams = new Map<Unit, number>();
    const main = [
      ...this.select(owner, { kind: 'currentTarget' }, pc, []),
      ...this.select(owner, { kind: 'line', team: 'enemies', beyond: e.beyond }, pc, []),
    ];
    for (const u of main) beams.set(u, 1);
    const holders = this.alliesOf(owner)
      .filter((a) => a !== owner && a.mirror > 0 && !this.lifted(a) && !this.down(a))
      .sort((a, b) => cheb(owner.cell, a.cell) - cheb(owner.cell, b.cell) || a.uid - b.uid);
    let dealt = 0;
    let from = owner;
    for (const a of e.all ? holders : holders.slice(0, 1)) {
      const to = this.nearestOf(
        a,
        this.enemiesOf(owner).filter((u) => !this.lifted(u) && !this.hidden(u)),
      );
      if (!to) break;
      this.glint(from, a, 0.35);
      this.glint(a, to, 0.35);
      from = a;
      beams.set(to, (beams.get(to) ?? 0) + 1);
      dealt += this.apply(owner, to, { type: 'damage', damageType: 'magic', amount: e.amount }, pc, 0);
    }
    if (e.twice)
      for (const [u, n] of beams)
        if (n >= 2) for (const f of e.twice) if (u.alive) this.apply(owner, u, f, pc, 0);
    return dealt;
  }

  untwin(u: Unit): void {
    u.twin = null;
    this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: 'twin_light' });
  }

  linkTwin(owner: Unit, target: Unit, sec: number, pct: number, mirrors: boolean): void {
    const others = this.alliesOf(owner).filter((a) => a !== target && !this.down(a) && !this.lifted(a));
    if (!target.alive || others.length === 0) return;
    const other = others[this.rng.int(0, others.length - 1)]!;
    const until = this.tick + this.sec(sec);
    for (const [a, b] of [
      [target, other],
      [other, target],
    ] as const) {
      // An older link of either lets its other end go.
      if (a.twin && a.twin.with !== b && a.twin.with.twin?.with === a) this.untwin(a.twin.with);
      a.twin = { with: b, until, pct, mirrors };
      this.emit({
        type: 'statusApplied',
        tick: this.tick,
        uid: a.uid,
        status: 'twin_light',
        untilTick: until,
        source: owner.uid,
      });
    }
    this.glint(target, other, 0.6);
  }

  /** It only stands there: it has the owner's look and part of its health, and no attack, skill or passive. */
  leaveDecoy(owner: Unit, sec: number, hpPct: number): void {
    if (!owner.alive) return;
    if (owner.decoy?.alive) this.die(owner.decoy, null);
    const cell = this.freeNear(owner.cell);
    if (!cell) return;
    const bonus = { pct: { maxHp: hpPct - 100, attackDamage: -100 }, flat: { moveSpeed: -100 } };
    const d = this.makeUnit(owner.team, { def: owner.def.id, items: [], cell, bonus }, true);
    d.maker = owner;
    d.regs = [];
    d.fadeAt = this.tick + this.sec(sec);
    d.idle = true;
    owner.decoy = d;
    for (const u of this.enemiesOf(owner))
      if (!this.lifted(u) && cheb(u.cell, d.cell) <= 1)
        this.apply(d, u, { type: 'taunt', durationSec: sec }, { cause: 'ability', depth: 1 }, 0);
  }

  /** The Shattered One: its nearest summon breaks and it stands there instead. False when it dies after all. */
  standIn(u: Unit, killer: Unit | null): boolean {
    const spec = u.def.passive?.standIn;
    if (!spec || u.standIns >= spec.times) return false;
    const s = this.nearestOf(
      u,
      this.units.filter((o) => o.alive && !o.dying && o.maker === u),
    );
    if (!s) return false;
    u.standIns += 1;
    u.hp = Math.max(1, Math.round((this.maxHp(u) * atLevel(spec.hpPct, u.level)) / 100));
    this.swap(u, s);
    this.emit({ type: 'unitRevived', tick: this.tick, uid: u.uid, hp: u.hp });
    this.die(s, killer);
    return true;
  }

  /** The target can't cast for `sec` seconds (spec 0124); a longer silence already on it stays. */
  silence(owner: Unit, target: Unit, sec: number, onFull?: readonly EffectStep[]): void {
    if (!target.alive || sec <= 0) return;
    if (onFull) target.choke = { by: owner, steps: onFull };
    const until = this.tick + this.controlTicks(target, this.sec(sec));
    if (until <= target.silenceUntil) return;
    target.silenceUntil = until;
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: target.uid,
      status: 'silence',
      untilTick: until,
      source: owner.uid,
    });
  }

  /**
   * Errata (spec 0124): the target's attack damage and armor trade values for `sec` seconds, as they stand now:
   * a `rewritten` status whose flat stats move each to the other's value. A fresh one replaces the old.
   */
  rewrite(owner: Unit, target: Unit, sec: number): void {
    if (!target.alive || sec <= 0) return;
    const old = target.statuses.find((s) => s.id === 'rewritten');
    if (old) {
      this.removeStatus(target, old);
      this.recompute(target);
    }
    const ad = target.stats.attackDamage;
    const armor = target.stats.armor;
    this.applyBuff(owner, target, {
      id: 'rewritten',
      durationSec: sec,
      stacking: 'refresh',
      stats: {
        flat: {
          attackDamage: this.flatFor(target, 'attackDamage', armor - ad),
          armor: this.flatFor(target, 'armor', ad - armor),
        },
      },
    });
  }

  /** The target fights for the owner's side for `sec` seconds, or until it dies when 0 (spec 0114). */
  charm(owner: Unit, target: Unit, sec: number, killerSec = 0): void {
    if (!target.alive || target.team === owner.team) return;
    if (this.bossIds.has(target.def.id) || target.stats.hitsToBreak > 0) return;
    const until = sec > 0 ? this.tick + this.sec(sec) : null;
    target.charm = {
      until,
      home: target.charm?.home ?? target.team,
      ...(killerSec > 0 ? { killer: { by: owner, sec: killerSec } } : {}),
    };
    this.passTeamOnce(target);
    target.team = owner.team;
    this.turned(target);
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: target.uid,
      status: 'charmed',
      untilTick: until,
      source: owner.uid,
    });
  }

  /** Never the last one that holds its side in the fight: turning it would end the battle there and then. */
  canPassWhisper(to: Unit): boolean {
    if (this.untouchable(to) || this.lifted(to) || this.down(to)) return false;
    return this.units.some(
      (o) => o !== to && o.alive && !o.dying && o.team === to.team && !o.summoned && !o.charm,
    );
  }

  /**
   * Soul Chains (spec 0137): the target joins the owner's chain. The first target of a new cast lets his
   * old chain go; a unit already on another Lich's chain changes to this one.
   */
  chainSoul(owner: Unit, target: Unit, e: Extract<Effect, { type: 'soulChain' }>, joins = false): void {
    if (!target.alive || target.team === owner.team) return;
    if (!joins && owner.chainedAt !== this.tick) {
      owner.chainedAt = this.tick;
      for (const u of this.units) if (u.soulChain?.by === owner) this.unchain(u);
    }
    const until = this.tick + this.sec(atLevel(e.durationSec, owner.level));
    target.soulChain = { by: owner, until, sharePct: atLevel(e.sharePct, owner.level), raises: e.raises };
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: target.uid,
      status: 'soul_chain',
      untilTick: until,
      source: owner.uid,
    });
  }

  unchain(u: Unit): void {
    u.soulChain = null;
    this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: 'soul_chain' });
  }

  /**
   * What a chained unit just lost, health and shield, hurts the others on its chain for their share: past
   * armor (it was already counted), as the Lich's damage, and never passed on again.
   */
  passChain(chain: NonNullable<Unit['soulChain']>, from: Unit, lost: number, depth: number): void {
    for (const u of this.units.filter((o) => o !== from && o.alive && o.soulChain?.by === chain.by))
      if (u.team !== chain.by.team)
        this.damage(chain.by, u, (lost * chain.sharePct) / 100, 'true', 'chained', depth + 1);
  }

  /** A taunt that ends before its time, and says so: the unit's list of effects would keep it otherwise. */
  dropTaunt(u: Unit): void {
    if (!u.taunt) return;
    u.taunt = null;
    this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: 'taunt' });
  }

  /** A unit changed sides: it drops its target and charge, and its new allies stop fighting it. */
  turned(u: Unit): void {
    // Twin Light (spec 0166) holds between two on one side.
    if (u.twin) {
      if (u.twin.with.twin?.with === u) this.untwin(u.twin.with);
      this.untwin(u);
    }
    u.target = null;
    u.charge = null;
    this.dropTaunt(u);
    for (const o of this.units) {
      if (o.target === u && o.team === u.team) o.target = null;
      if (o.taunt?.by === u && o.team === u.team) this.dropTaunt(o);
    }
  }

  /** The target's buffs (statuses its own side gave it) move to the owner, with the time they have left. */
  stealBuffs(owner: Unit, target: Unit): void {
    if (!target.alive || !owner.alive) return;
    const side = (u: Unit): Team => u.charm?.home ?? u.team;
    const theirs = side(target);
    const taken = target.statuses.filter((s) => {
      const src = this.units.find((x) => x.uid === s.source);
      return s.stats !== undefined && src !== undefined && side(src) === theirs;
    });
    if (taken.length === 0) return;
    this.moveBuffs(target, owner, taken);
    if (owner.maker?.alive)
      this.fire(owner.maker, 'onSummonStole', { cause: 'item', eventTarget: owner, depth: 1 });
  }

  /** `taken`, buffs on `target`, go to `owner` with the time they have left. */
  moveBuffs(target: Unit, owner: Unit, taken: readonly StatusInst[]): void {
    for (const s of taken) this.removeStatus(target, s);
    this.recompute(target);
    for (const s of taken) {
      const left = s.until === null ? undefined : Math.max(1, s.until - this.tick) / this.tps;
      this.applyBuff(owner, owner, {
        id: s.id,
        // Each stack is a buff of its own: taken one by one, or all but one would be lost.
        stacking: s.spec?.stacking === 'stack' ? 'stack' : 'refresh',
        ...(s.spec?.maxStacks !== undefined ? { maxStacks: s.spec.maxStacks } : {}),
        ...(s.stats ? { stats: s.stats } : {}),
        ...(left !== undefined ? { durationSec: left } : {}),
        ...(s.charges !== null ? { charges: s.charges } : {}),
        ...(s.regs.length ? { triggers: s.regs.map((r) => r.te) } : {}),
      });
    }
  }

  removeStatus(u: Unit, s: StatusInst): void {
    const i = u.statuses.indexOf(s);
    if (i < 0) return;
    u.statuses.splice(i, 1);
    u.regs = u.regs.filter((r) => !(r.origin.kind === 'status' && r.origin.status === s));
    this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: s.id });
  }

  dash(owner: Unit, target: Unit, pc: ProcCtx = { cause: 'ability', depth: 0 }): void {
    if (!target.alive || !owner.alive || owner.stats.moveSpeed <= 0) return;
    owner.target = target;
    if (this.within(owner.cell, target.cell, 1)) return;
    // A charge, not a teleport: sprint there along the board (see chargeStep).
    owner.charge = {
      target,
      until: this.tick + this.sec(this.ctx.config.battle.chargeMaxSec),
      steps: [],
      pc,
    };
  }

  // ---------- damage, healing, mana ----------

  damage(
    src: Unit | null,
    target: Unit,
    raw: number,
    type: DamageType,
    cause: DamageCause,
    depth: number,
  ): { dealt: number; dodged: boolean } {
    const t = this.tick;
    // Lifted after a catch (spec 0044) or in a last stand (spec 0046): nothing hurts it.
    if (this.untouchable(target)) return { dealt: 0, dodged: false };
    const cfg = this.ctx.config.battle;
    if (!target.alive || raw <= 0) return { dealt: 0, dodged: false };
    // The Dream (spec 0126): a Nightmare feeds on sleepers; a member's blow in the Dream leaves a wake stun.
    if (src && this.anySleep && this.asleep(target)) {
      const d = this.dream[src.team];
      const member = d !== null && src.def.faction === d.faction;
      const pct = (src.def.passive?.dreamer?.vsSleepersPct ?? 0) + (member ? d.vsSleepersPct : 0);
      if (pct > 0) raw *= 1 + pct / 100;
      const ws = d?.wakeStunSec ?? 0;
      if (ws > 0 && this.dreaming(src))
        target.wakeStun = Math.max(target.wakeStun, this.controlTicks(target, this.sec(ws)));
    }
    // Rain (spec 0095): wet strings and arrows, ranged attacks land softer.
    if (this.input.weather === 'rain' && cause === 'attack' && src && src.stats.range > 1)
      raw *= 1 - this.ctx.config.fightEvents.rain.rangedPct / 100;
    // Down as a bone pile (spec 0052): each enemy blow knocks one hit off it, nothing else touches it.
    if (this.down(target)) {
      // Overtime breaks it at once: a pile never outlasts the fight.
      if (cause === 'overtime' && src === null) target.downHits = 1;
      else if (!src || src.team === target.team || (cause !== 'attack' && cause !== 'ability'))
        return { dealt: 0, dodged: false };
      target.downHits -= 1;
      const chain = target.def.passive?.reassemble?.chain;
      if (chain && src) this.chainSoul(target, src, chain, true);
      this.emit({
        type: 'damage',
        tick: t,
        source: src ? src.uid : null,
        target: target.uid,
        amount: 0,
        absorbed: 0,
        damageType: type,
        cause,
        hp: 0,
      });
      if (target.downHits <= 0) {
        target.downUntil = -1;
        this.emit({ type: 'statusEnded', tick: t, uid: target.uid, status: 'down' });
        this.die(target, src);
      }
      return { dealt: 0, dodged: false };
    }
    // A mirror (spec 0123): the next enemy skill that would hurt it goes back at its caster instead.
    if (cause === 'ability' && src && src.team !== target.team && target.mirror > 0) {
      target.mirror -= 1;
      this.emit({
        type: 'damage',
        tick: t,
        source: src.uid,
        target: target.uid,
        amount: 0,
        absorbed: 0,
        blocked: true,
        damageType: type,
        cause,
        hp: Math.max(0, target.hp),
      });
      if (target.mirror > 0)
        this.emit({
          type: 'statusApplied',
          tick: t,
          uid: target.uid,
          status: 'mirror',
          untilTick: null,
          source: target.uid,
          stacks: target.mirror,
        });
      else this.emit({ type: 'statusEnded', tick: t, uid: target.uid, status: 'mirror' });
      if (depth < MAX_DEPTH && src.alive)
        this.damage(target, src, (raw * target.mirrorPct) / 100, type, 'reflect', depth + 1);
      this.fire(target, 'onReflect', { cause: 'item', eventSource: src, depth: depth + 1 });
      const giver = target.mirrorBy.pop();
      if (giver?.alive)
        this.fire(giver, 'onGiftReflect', {
          cause: 'item',
          eventTarget: target,
          eventSource: src,
          eventDamage: raw,
          depth: depth + 1,
        });
      return { dealt: 0, dodged: true };
    }
    // Forest cover against ranged attacks (spec 0036), within the usual dodge cap.
    const cover =
      cause === 'attack' &&
      src &&
      src.stats.range > 1 &&
      this.terrainAt(target.cell.x, target.cell.y) === 'forest'
        ? this.ctx.config.terrain.forestRangedDodge
        : 0;
    const dodgeBase =
      target.stats.dodgeChance +
      (target.stats.duelDodge > 0 && this.attackersOf(target) === 1 ? target.stats.duelDodge : 0);
    const dodge = cover > 0 ? Math.min(0.75, dodgeBase + cover) : dodgeBase;
    // Foreseen (spec 0125): a shot that lands where the target will be can't be dodged or blocked.
    const sure = cause === 'attack' && src?.def.passive?.sureShot === true;
    if (cause === 'attack' && src && !sure && dodge > 0 && this.rng.chance(dodge)) {
      this.emit({ type: 'dodge', tick: t, uid: target.uid, attacker: src.uid });
      this.clap(target);
      this.fire(target, 'onDodge', { cause: 'item', eventSource: src, depth: depth + 1 });
      return { dealt: 0, dodged: true };
    }
    if (target.stats.hitsToBreak > 0) {
      // A statue: each basic attack chips off 1/hitsToBreak of it, nothing else hurts it.
      if (cause !== 'attack') return { dealt: 0, dodged: false };
      raw = Math.ceil(this.maxHp(target) / target.stats.hitsToBreak);
    }

    // The first attacks from each enemy are blocked (Bhikkhu, Thera), some sent back (reflectBlocked).
    const firstBlocks = target.stats.blockFirstAttacks;
    if (
      cause === 'attack' &&
      src &&
      !sure &&
      firstBlocks > 0 &&
      (target.blockedBy.get(src.uid) ?? 0) < firstBlocks
    ) {
      target.blockedBy.set(src.uid, (target.blockedBy.get(src.uid) ?? 0) + 1);
      this.emit({
        type: 'damage',
        tick: t,
        source: src.uid,
        target: target.uid,
        amount: 0,
        absorbed: 0,
        blocked: true,
        damageType: type,
        cause,
        hp: Math.max(0, target.hp),
      });
      if (target.stats.reflectBlocked > 0 && depth < MAX_DEPTH && !this.fromAfar(src, target))
        this.damage(target, src, (raw * target.stats.reflectBlocked) / 100, type, 'reflect', depth + 1);
      return { dealt: 0, dodged: true };
    }

    if (cause === 'attack' && !sure && target.blocks > 0) {
      // Blocked outright: nothing reaches shield or health, and no on-hit effects follow.
      target.blocks--;
      this.emit({
        type: 'damage',
        tick: t,
        source: src ? src.uid : null,
        target: target.uid,
        amount: 0,
        absorbed: 0,
        blocked: true,
        damageType: type,
        cause,
        hp: Math.max(0, target.hp),
      });
      if (target.blocks === 0) this.emit({ type: 'statusEnded', tick: t, uid: target.uid, status: 'block' });
      if (src) this.fire(target, 'onBlock', { cause: 'item', eventSource: src, depth: depth + 1 });
      return { dealt: 0, dodged: true };
    }

    // Spec 0034: attacks and abilities land within damageSpread of their value and may crit. The
    // dice roll only after every block above, and draw nothing when turned off.
    let rolled = raw;
    let crit = false;
    if ((cause === 'attack' || cause === 'ability') && target.stats.hitsToBreak <= 0) {
      if (cfg.damageSpread > 0) rolled *= 1 + cfg.damageSpread * (2 * this.rng.next() - 1);
      if (src && src.stats.critChance > 0 && this.rng.chance(src.stats.critChance)) {
        rolled *= src.stats.critDamage;
        crit = true;
        if (src.team !== target.team) this.clap(src);
        if (src.def.passive?.critStripsShield && target.shields.length > 0) {
          target.shields = [];
          this.emit({ type: 'shield', tick: t, source: src.uid, target: target.uid, amount: 0, total: 0 });
        }
      }
    }
    // Shatter (spec 0048): attacks and abilities hit a chilled enemy harder.
    if (
      src &&
      src.stats.vsChilledPct !== 0 &&
      (cause === 'attack' || cause === 'ability') &&
      this.chilled(target)
    )
      rolled *= 1 + src.stats.vsChilledPct / 100;
    // Carrion Eye (spec 0115): attacks hit harder for each hex stack on the target.
    if (src && cause === 'attack' && src.stats.perHexStackPct !== 0 && target.piles.hex)
      rolled *= 1 + (src.stats.perHexStackPct * target.piles.hex.stacks.length) / 100;
    // Martyr's Oath (spec 0046): a Paladin beside it takes a share of an enemy's blow, before any armor.
    if (
      src &&
      src.team !== target.team &&
      (cause === 'attack' || cause === 'ability' || cause === 'dot') &&
      depth < MAX_DEPTH
    ) {
      const paladin = this.oathFor(target);
      const oath = paladin?.def.passive?.oath;
      if (paladin && oath) {
        const part = rolled * Math.min(1, Math.max(0, atLevel(oath.share, paladin.level)));
        if (part > 0) {
          rolled -= part;
          this.damage(src, paladin, part, type, 'shared', depth + 1);
          // What the paladin's side sent back may have reached the target first.
          if (!target.alive) return { dealt: 0, dodged: false };
        }
      }
    }
    let dmg = rolled;
    // Pack Hunt, Skirmisher (spec 0116, 0117): more on an enemy one of the attacker's allies already stands next to.
    if (
      src &&
      src.stats.vsEngagedPct > 0 &&
      (cause === 'attack' || cause === 'ability') &&
      this.alliesAround(target, src.team, src, true) > 0
    )
      dmg *= 1 + src.stats.vsEngagedPct / 100;
    const resist =
      type === 'physical'
        ? target.stats.armor * (1 - (src?.stats.armorPen ?? 0))
        : type === 'magic'
          ? target.stats.magicResist * (1 - (src?.stats.magicPen ?? 0))
          : 0;
    if (resist !== 0) dmg = (dmg * cfg.armorConstant) / (cfg.armorConstant + resist);
    // Shrugging off everyone but the foe it is fighting (Knight Brother).
    if (
      src &&
      target.target !== null &&
      src !== target.target &&
      (cause === 'attack' || cause === 'ability') &&
      target.stats.damageTakenFromOthers !== 1
    )
      dmg *= Math.max(0, target.stats.damageTakenFromOthers);
    // Old Bones (spec 0115): a hexed enemy's blows land softer on her, per stack it carries.
    if (src && src.team !== target.team && target.stats.hexGuardPct > 0 && src.piles.hex)
      dmg *= Math.max(0, 1 - (target.stats.hexGuardPct * src.piles.hex.stacks.length) / 100);
    if (
      cause !== 'dot' &&
      cause !== 'overtime' &&
      cause !== 'weather' &&
      cause !== 'battery' &&
      cause !== 'chained'
    )
      dmg -= target.stats.damageReductionFlat;
    // Held damage landing on the one who held it: all that follows was counted when the blow was kept.
    const landed = this.releasing && cause === 'dot';
    // A hex (spec 0115): every source hits harder, after armor, resists and flat reduction.
    if (target.stats.damageTakenMult !== 1 && !landed) dmg *= Math.max(0, target.stats.damageTakenMult);
    // Shield Wall (spec 0116): less for each living ally standing next to it at the moment of the hit.
    if (target.stats.wallPct > 0 && !landed) {
      const n = Math.min(
        Math.max(0, Math.round(target.stats.wallCap)),
        this.alliesAround(target, target.team, target),
      );
      dmg *= Math.max(0, 1 - (target.stats.wallPct * n) / 100);
    }
    dmg = Math.max(cause === 'attack' ? 1 : 0, Math.round(dmg));
    // Exactly hitsToBreak attacks break it, whatever its health.
    if (target.stats.hitsToBreak > 0) dmg = Math.ceil(this.maxHp(target) / target.stats.hitsToBreak);
    if (dmg <= 0) return { dealt: 0, dodged: false };

    // Held back (spec 0166, the Clock Knight): the blow waits, whole, and reaches neither shield nor health.
    const hold = this.holdOver(target);
    if (hold) {
      hold.amount += dmg;
      if (src) hold.dealers.add(src);
    }
    // Owed (spec 0173): the same, until Sable collects.
    const kept = hold !== null || (cause !== 'overtime' && !landed && this.gods.owes(target, dmg));
    let absorbed = kept ? dmg : 0;
    const broken: Shield[] = [];
    for (const s of target.shields) {
      if (absorbed >= dmg) break;
      const take = Math.min(s.amount, dmg - absorbed);
      s.amount -= take;
      absorbed += take;
      if (s.amount <= 0 && (s.onBreak || s.caster?.def.passive?.onShieldBreak)) broken.push(s);
    }
    target.shields = target.shields.filter((s) => s.amount > 0);
    let hpLoss = dmg - absorbed;
    // A boss holds at its next health mark (spec 0153): the rest of the blow is lost, and counts for nothing.
    const mark = this.holdsAt(target);
    if (mark > 0 && target.hp - hpLoss < mark) {
      hpLoss = Math.max(0, target.hp - mark);
      dmg = absorbed + hpLoss;
    }
    let saved = false;
    if (target.ward && hpLoss >= target.hp) {
      // Death ward (Jonin): this hit leaves it standing at 1.
      saved = true;
      target.ward = false;
      hpLoss = Math.max(0, target.hp - 1);
      this.emit({ type: 'statusEnded', tick: t, uid: target.uid, status: 'ward' });
    }
    // Last stand (spec 0046): once a fight, at its threshold or a lethal blow, untouchable for a moment.
    const stand = target.def.passive?.oath?.lastStand;
    if (stand && !target.lastStandUsed && target.hp - hpLoss <= stand.atPct * this.maxHp(target)) {
      target.lastStandUsed = true;
      hpLoss = Math.min(hpLoss, Math.max(0, target.hp - 1));
      const until = t + this.sec(atLevel(stand.durationSec, target.level));
      target.untouchableUntil = Math.max(target.untouchableUntil, until);
      target.standEndsAt = until;
      this.emit({
        type: 'statusApplied',
        tick: t,
        uid: target.uid,
        status: 'untouchable',
        untilTick: until,
        source: target.uid,
      });
    }
    // Caught (spec 0044): after the ward, a Valkyrie holds it at 1 health and lifts it out of reach.
    let caughtBy: Unit | null = null;
    if (hpLoss >= target.hp) {
      caughtBy = this.catcherFor(target);
      if (caughtBy) hpLoss = Math.max(0, target.hp - 1);
    }
    // The thread cut (spec 0173): after everything that keeps its own from dying, the blow goes to its dealer.
    const blow = hpLoss;
    const cut = hpLoss >= target.hp ? this.gods.cuts(target) : null;
    if (cut) {
      saved = true;
      hpLoss = 0;
      dmg = absorbed;
    }
    const hpBefore = target.hp;
    // Read now: the blow may kill it, which takes it off the chain (spec 0137).
    const chain = cause === 'chained' || cause === 'overtime' ? null : target.soulChain;
    target.hp -= hpLoss;
    if (target.boss) this.marksReached(target, target.boss);
    if (cause === 'shared')
      target.absorbed = Math.min(this.ctx.config.battle.oathAbsorbedCap, target.absorbed + hpLoss);
    if (!kept) target.dmgTaken += dmg;
    // Held damage was credited to whoever dealt it; letting go of it earns nobody more.
    if (src && !landed) src.dmgDealt += dmg;
    this.emit({
      type: 'damage',
      tick: t,
      source: src ? src.uid : null,
      target: target.uid,
      amount: hpLoss,
      absorbed,
      damageType: type,
      cause,
      hp: Math.max(0, target.hp),
      ...(crit ? { crit: true as const } : {}),
      ...(kept ? { held: 'kept' as const } : landed ? { held: 'landed' as const } : {}),
    });
    if (caughtBy) this.catchUnit(caughtBy, target);
    if (cut) this.gods.turned(target, src, blow, cut);
    // Drain (spec 0050): a basic attack heals its attacker, twice as much on a target under half health.
    if (src && cause === 'attack' && src.stats.lifeSteal > 0 && src.alive && hpLoss > 0) {
      const twice = hpBefore < this.maxHp(target) / 2 ? 2 : 1;
      this.heal(src, src, (hpLoss * src.stats.lifeSteal * twice) / 100);
    }

    if (cause !== 'overtime') {
      this.gainMana(
        target,
        ((kept ? 0 : dmg) / this.maxHp(target)) *
          cfg.manaPerFullHpTaken *
          target.stats.manaGainMult *
          target.stats.manaFromDamageMult,
      );
      if (depth < MAX_DEPTH) {
        const from = cause === 'attack' ? 'attack' : cause === 'ability' ? 'ability' : 'other';
        // A siege machine's blow from afar (spec 0045): nothing the victim sends back can reach it.
        this.fire(
          target,
          'onDamaged',
          {
            cause: 'item',
            eventSource: this.fromAfar(src, target) ? null : src,
            eventDamage: dmg,
            depth: depth + 1,
          },
          from,
        );
        // Every living ally hears it, summons included, even when the blow was fatal (Gokenin filters
        // on ranged allies itself).
        if (cause === 'attack' && src)
          for (const ally of this.alliesOf(target))
            if (ally !== target)
              this.fire(ally, 'onAllyAttacked', {
                cause: 'item',
                eventSource: src,
                eventTarget: target,
                eventDamage: dmg,
                depth: depth + 1,
              });
      }
    }

    // The Unsleeping (spec 0166): part of a blow on a sleeper waits for it to wake.
    const echo = src?.def.passive?.dreamer?.echoPct;
    if (src && echo && this.asleep(target))
      target.echoes.set(src, (target.echoes.get(src) ?? 0) + (dmg * echo) / 100);

    // A shield that bursts when it breaks (Marshal) does so now, around its caster; an Anvilguard's bursts
    // around whoever wore it (spec 0112).
    for (const s of broken) {
      if (!s.caster?.alive || depth >= MAX_DEPTH) continue;
      if (s.onBreak)
        this.runSteps(s.caster, s.onBreak, { cause: 'ability', eventSource: src, depth: depth + 1 });
      const burst = s.caster.def.passive?.onShieldBreak;
      if (burst) this.runSteps(s.caster, burst, { cause: 'trait', eventTarget: target, depth: depth + 1 });
    }

    if (target.hp > 0) {
      // The curse (spec 0120): under its mark, a Moonbound turns into its wolf form, once a fight.
      const w = target.def.passive?.wolf;
      if (w && !target.wolf && target.hp / this.maxHp(target) < w.atPct / 100 && depth < MAX_DEPTH)
        this.turnWolf(target, depth);
      for (const r of target.regs.slice()) {
        if (r.te.trigger !== 'onLowHealth' || r.fired) continue;
        if (target.hp / this.maxHp(target) < (r.te.hpThreshold ?? 0)) {
          r.fired = true;
          this.fireReg(target, r, { cause: this.causeOf(r), eventSource: src, depth: depth + 1 }, true);
        }
      }
    } else {
      this.die(target, src);
    }
    // Shatter (spec 0049): a chilled enemy left under the Fimbul King's threshold dies at once, unless this
    // very blow was stopped by a ward, a catch or a last stand.
    if (
      src &&
      target.alive &&
      target.hp > 0 &&
      !saved &&
      !this.untouchable(target) &&
      src.team !== target.team &&
      (cause === 'attack' || cause === 'ability' || cause === 'dot' || cause === 'shared') &&
      target.stats.hitsToBreak <= 0 &&
      !this.bossIds.has(target.def.id) &&
      this.chilled(target)
    ) {
      const king = this.units.find(
        (k) => k.alive && k.team === src.team && (k.def.passive?.shatterBelowPct ?? 0) > 0,
      );
      const pct = king?.def.passive?.shatterBelowPct ?? 0;
      if (king && target.hp / this.maxHp(target) < pct / 100) {
        this.emit({ type: 'shattered', tick: t, uid: target.uid, by: src.uid });
        this.die(target, src);
      }
    }
    // Thirteen (spec 0173): what one of Pip's leaves nearly dead dies.
    if (
      src &&
      this.gods.on &&
      target.alive &&
      target.hp > 0 &&
      !saved &&
      !this.untouchable(target) &&
      src.team !== target.team &&
      target.stats.hitsToBreak <= 0 &&
      !this.unmoved(target) &&
      target.hp / this.maxHp(target) < this.gods.executeBelow(src)
    )
      this.die(target, src);
    if (chain && !kept) this.passChain(chain, target, absorbed + Math.min(hpLoss, hpBefore), depth);
    return { dealt: dmg, dodged: false };
  }

  /**
   * Living units of `team` in the 8 cells around `u` (spec 0116), never `skip`; units underground or
   * untouchable don't stand in a line. `fightersOnly`: only units that attack (Pack Hunt, Skirmisher).
   */
  alliesAround(u: Unit, team: Team, skip: Unit, fightersOnly = false): number {
    let n = 0;
    for (let y = u.cell.y - 1; y <= u.cell.y + 1; y++)
      for (let x = u.cell.x - 1; x <= u.cell.x + 1; x++) {
        if ((x === u.cell.x && y === u.cell.y) || !inBounds(x, y)) continue;
        const o = this.grid.get(y * BOARD_W + x);
        if (!o || o === skip || o === u || !o.alive || o.team !== team || o.tunnel) continue;
        if (this.tick < o.untouchableUntil) continue;
        // Engaging an enemy takes a fighter: a standard or a totem holds nobody (spec 0116, 0117).
        if (fightersOnly && o.stats.attackDamage <= 0) continue;
        n++;
      }
    return n;
  }

  /**
   * Shield Wall pips (spec 0116): each unit with a wall reports how many neighbours it counts whenever
   * that changes, as a `wall` status whose stacks are the count (0 hides the pips).
   */
  reportWalls(): void {
    for (const u of this.units) {
      if (!u.alive || u.stats.wallPct <= 0 || u.stats.wallCap <= 0) continue;
      const n = Math.min(Math.round(u.stats.wallCap), this.alliesAround(u, u.team, u));
      if (n === u.wallShown) continue;
      u.wallShown = n;
      this.emit({
        type: 'statusApplied',
        tick: this.tick,
        uid: u.uid,
        status: 'wall',
        untilTick: null,
        source: u.uid,
        stacks: n,
        cap: Math.round(u.stats.wallCap),
      });
    }
  }

  die(u: Unit, killer: Unit | null): void {
    // A death effect can damage its own owner again (e.g. two erupting units side by side);
    // each death resolves once.
    if (u.dying || !u.alive) return;
    // Rewind (spec 0125): a Monk about to fall, and the whole order with him, goes back a few seconds instead.
    if (this.turnBack(u)) {
      this.emit({ type: 'unitRevived', tick: this.tick, uid: u.uid, hp: u.hp });
      return;
    }
    if (this.standIn(u, killer)) return;
    u.dying = true;
    u.hp = 0;
    this.fire(u, 'onDeath', { cause: 'item', eventSource: killer, depth: 0 });
    u.dying = false;
    if (u.hp > 0) {
      for (const d of u.dots) this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: d.id });
      u.dots = [];
      if (this.clearPiles(u)) this.recompute(u);
      this.emit({ type: 'unitRevived', tick: this.tick, uid: u.uid, hp: u.hp });
      return;
    }
    if (this.collapse(u)) return;
    u.alive = false;
    this.hasten();
    const chain = u.soulChain;
    u.soulChain = null;
    if (!u.tunnel) this.grid.delete(cellKey(u.cell));
    if (killer && killer.team !== u.team) killer.kills += 1;
    if (u.enteredAs && !this.bossIds.has(u.def.id)) this.firstFallen[u.charm?.home ?? u.team] ??= u;
    this.emit({ type: 'unitDied', tick: this.tick, uid: u.uid, killer: killer ? killer.uid : null });
    this.kingFell(u);
    this.passTeamOnce(u);
    this.gods.fell(u, killer);
    // Whispered Command (spec 0166): the whisper passes to whoever killed the charmed.
    const next = u.charm?.killer;
    if (next && killer?.alive && killer.team !== u.team && this.canPassWhisper(killer))
      this.charm(next.by, killer, next.sec);
    this.riseFrom(u);
    if (chain?.raises && chain.by.team !== u.team && !u.summoned && !this.bossIds.has(u.def.id))
      this.raise(chain.by.team, chain.raises, u.cell, u, chain.by);
    for (const r of this.runes.filter((x) => x.owner === u)) this.endRune(r, 'faded');
    for (const b of this.bombs.filter((x) => x.on === u)) this.burstBomb(b);
    for (const el of AILMENT_ELEMENTS) {
      const pile = u.piles[el];
      if (!pile) continue;
      const live = pile.stacks.filter((x) => !x.copied);
      if (live.length > 0 && pile.spreads) this.spreadPile(u, el, live);
      if (live.length > 0 && pile.burst > 0) this.burstPile(u, el, live, pile.burst);
    }
    this.passMarks(u);
    if (u.sleepWakes) this.sleepEnded(u);
    if (this.ties.length > 0) this.tiedDied(u);
    if (killer && killer.alive) this.fire(killer, 'onKill', { cause: 'item', eventTarget: u, depth: 1 });
    // A skeleton knows who raised it, not who made it.
    const caller = u.maker ?? u.riser;
    if (caller?.alive)
      this.fire(caller, 'onSummonDeath', { cause: 'item', eventTarget: u, eventSource: killer, depth: 1 });
    for (const o of this.enemiesOf(u))
      this.fire(o, 'onEnemyDeath', { cause: 'item', eventTarget: u, eventSource: killer, depth: 1 });
    // Wail (spec 0052): its living allies hear it.
    for (const a of this.alliesOf(u))
      if (a !== u)
        this.fire(a, 'onAllyDeath', { cause: 'item', eventTarget: u, eventSource: killer, depth: 1 });
    this.eject(u);
  }

  /** A mark that outlives its bearer moves to the nearest ally of the dead (spec 0166, the Lamp Thief). */
  passMarks(u: Unit): void {
    for (const s of u.statuses.slice()) {
      if (!s.spec?.passes) continue;
      const by = this.units.find((o) => o.uid === s.source);
      const next = this.nearestOf(
        u,
        this.units.filter((o) => o.alive && o !== u && o.team === u.team && !this.lifted(o)),
      );
      if (by && next) this.applyBuff(by, next, s.spec);
    }
  }

  /** The machine breaks and its pilot leaps out beside the wreck (spec 0112). */
  eject(u: Unit): void {
    const out = u.def.passive?.eject;
    const cell = out && this.freeNear(u.cell);
    if (!out || !cell) return;
    // A charm ends with the machine: its pilot is back on his own side.
    const pilot = this.makeUnit(u.charm?.home ?? u.team, { def: out.unit, items: [], cell }, u.summoned);
    this.takeOver(u, pilot);
    pilot.machine = u.def.id;
    pilot.readyAt = this.tick + this.sec(0.5);
    if (out.rebuild && !u.rebuiltOnce) pilot.rebuildAt = this.tick + this.sec(out.rebuild.sec);
    this.runSteps(pilot, out.steps ?? [], { cause: 'trait', depth: 1 });
  }

  /** The pilot climbs back into his machine (spec 0112): he leaves the field, it stands up in his place. */
  rebuild(u: Unit): void {
    const def = u.machine ? this.ctx.content.db.units[u.machine] : undefined;
    const spec = def?.passive?.eject?.rebuild;
    if (!def || !spec) return;
    u.alive = false;
    this.grid.delete(cellKey(u.cell));
    this.emit({ type: 'unitDied', tick: this.tick, uid: u.uid, killer: null, left: true });
    for (const b of this.bombs.filter((x) => x.on === u)) this.burstBomb(b);
    const cell = this.freeNear(u.cell) ?? u.cell;
    const m = this.makeUnit(
      u.charm?.home ?? u.team,
      { def: def.id, items: [], cell, hpPct: spec.hpPct },
      u.summoned,
    );
    this.takeOver(u, m);
    m.rebuiltOnce = true;
  }

  /** `to` stands in for `from` from here on: for the report's lineup slot, and whether it can rise. */
  takeOver(from: Unit, to: Unit): void {
    to.setup = from.setup;
    from.setup = undefined;
    to.risen = from.risen;
    to.facing = from.facing;
  }

  /** Down as a bone pile or phylactery (spec 0052). */
  down(u: Unit): boolean {
    return u.downUntil > this.tick;
  }

  /**
   * Reassemble (spec 0052): the first death of a unit with it each fight leaves it down instead, a pile
   * that `hits` blows break. True when it went down (the death is put off).
   */
  collapse(u: Unit): boolean {
    const re = u.def.passive?.reassemble;
    if (!re || u.downUsed) return false;
    const t = this.tick;
    u.downUsed = true;
    u.downUntil = t + this.sec(re.sec);
    u.downHits = Math.max(1, Math.round(atLevel(re.hits, u.level)));
    u.hp = 0;
    for (const d of u.dots) this.emit({ type: 'statusEnded', tick: t, uid: u.uid, status: d.id });
    u.dots = [];
    const slowed = this.clearPiles(u);
    u.shields = [];
    u.stunUntil = -1;
    u.rootUntil = -1;
    this.dropTaunt(u);
    u.charge = null;
    u.target = null;
    if (slowed) this.recompute(u);
    this.emit({
      type: 'collapsed',
      tick: t,
      uid: u.uid,
      untilTick: u.downUntil,
      hits: u.downHits,
      look: re.look,
    });
    // To its sleep this is a death: the sleep ends here, and whoever sent it there gets to answer.
    if (this.asleep(u)) {
      u.echoes.clear();
      this.wake(u, true);
    }
    return true;
  }

  /** A phylactery drinks the soul of whoever just died, on either side: it opens sooner. */
  hasten(): void {
    for (const o of this.units) {
      const sooner = o.def.passive?.reassemble?.soonerSec;
      if (sooner && o.alive && this.down(o))
        o.downUntil = Math.max(this.tick + 1, o.downUntil - this.sec(sooner));
    }
  }

  /** A bone pile that rots (spec 0166, the Ghast): once a second it sickens the enemies next to it. */
  rot(u: Unit): void {
    const rot = u.def.passive?.reassemble?.rot;
    if (!rot || (u.downUntil - this.tick) % this.sec(1) !== 0) return;
    for (const o of this.enemiesOf(u))
      if (!this.lifted(o) && cheb(o.cell, u.cell) <= 1)
        this.apply(u, o, rot, { cause: 'ability', depth: 1 }, 0);
  }

  /** Offered summons whose time has come stand up where they fell, each once (spec 0166). */
  raiseOffered(): void {
    if (this.returns.length === 0) return;
    const due = this.returns.filter((r) => r.at <= this.tick);
    this.returns = this.returns.filter((r) => r.at > this.tick);
    for (const { unit, cell } of due) {
      const s = this.raiseAt(unit.team, unit.def.id, cell, unit, 0);
      if (!s) continue;
      s.returned = true;
      s.maker = unit.maker;
      s.riser = unit.riser;
    }
  }

  /** Unbroken in time (spec 0052): it stands up at its share of health. */
  standUp(u: Unit): void {
    const re = u.def.passive?.reassemble;
    u.downUntil = -1;
    if (!u.alive || !re) return;
    u.hp = Math.max(1, Math.round((this.maxHp(u) * re.hpPct) / 100));
    u.readyAt = Math.max(u.readyAt, this.tick + 1);
    this.emit({ type: 'statusEnded', tick: this.tick, uid: u.uid, status: 'down' });
    this.emit({ type: 'unitRevived', tick: this.tick, uid: u.uid, hp: u.hp });
  }

  /** Corpse Burst (spec 0052): the dead bearer's allies around it catch its stacks, at a fresh timer. */
  burstPile(from: Unit, el: AilmentElement, stacks: readonly Stack[], radius: number): void {
    const near = this.alliesOf(from).filter(
      (a) =>
        a !== from &&
        cheb(a.cell, from.cell) <= radius &&
        !this.lifted(a) &&
        !this.untouchable(a) &&
        !this.down(a),
    );
    if (from.alive && near.length === 0) return;
    this.emit({ type: 'plagueBurst', tick: this.tick, uid: from.uid });
    for (const a of near) {
      // A turned bearer stands among its poisoner's own side: they catch nothing.
      const theirs = stacks.filter((s) => s.source.team !== a.team);
      if (theirs.length > 0) this.copyStacks(a, el, theirs);
    }
  }

  /** Copies of `stacks` onto `to`, each crediting its own applier; copies never spread or burst again. */
  copyStacks(to: Unit, el: AilmentElement, stacks: readonly Stack[]): void {
    this.addStacks(to, el, stacks, { spreads: false, burst: 0, copied: true });
  }

  /**
   * Offering (spec 0052): consume the team's weakest summon, else its weakest ally under the threshold,
   * never the Dragon Cult's egg or dragon, and shield the most hurt other ally with a share of the consumed unit's max health.
   */
  offering(owner: Unit, e: Extract<Effect, { type: 'offering' }>): void {
    // Never the Dragon Cult's egg or the dragon it hatched into: they are the whole of that bonus.
    const brood = this.eggs[owner.team];
    const allies = this.alliesOf(owner).filter(
      (a) => a !== owner && a !== brood?.unit && a !== brood?.dragon && !this.lifted(a) && !this.down(a),
    );
    const weakest = (list: Unit[]): Unit | null =>
      list.reduce<Unit | null>(
        (b, a) => (!b || a.hp < b.hp || (a.hp === b.hp && a.uid < b.uid) ? a : b),
        null,
      );
    const summons = allies.filter((a) => a.summoned);
    const victim =
      weakest(summons) ??
      weakest(
        allies.filter(
          (a) =>
            !this.bossIds.has(a.def.id) && !this.untouchable(a) && a.hp < (this.maxHp(a) * e.belowPct) / 100,
        ),
      );
    if (!victim) return;
    const worth = this.maxHp(victim);
    this.emit({
      type: 'statusApplied',
      tick: this.tick,
      uid: victim.uid,
      status: 'offered',
      untilTick: null,
      source: owner.uid,
    });
    // One that was only here for a few seconds (a glass double, a borrowed Ink Blot) stays gone.
    const again = e.risesSec !== undefined && victim.summoned && !victim.returned && victim.fadeAt < 0;
    if (again)
      this.returns.push({
        at: this.tick + this.sec(e.risesSec ?? 0),
        unit: victim,
        cell: { ...victim.cell },
      });
    if (e.burst && victim.summoned) this.burstMinion(owner, victim, e.burst, 1);
    else this.killOff(victim);
    const rest = this.alliesOf(owner).filter((a) => a !== victim && !this.lifted(a) && !this.down(a));
    if (e.healPct !== undefined) {
      const missing = (a: Unit): number => this.maxHp(a) - a.hp;
      let left = Math.round((worth * atLevel(e.healPct, owner.level)) / 100);
      for (const a of rest
        .filter((x) => x.alive && missing(x) > 0)
        .sort((x, y) => missing(y) - missing(x) || x.uid - y.uid)) {
        if (left <= 0) break;
        const share = Math.min(left, missing(a));
        this.heal(owner, a, share);
        left -= share;
      }
    }
    if (!e.shield) return;
    let to: Unit = owner;
    for (const a of rest)
      if (
        a.hp / this.maxHp(a) < to.hp / this.maxHp(to) ||
        (a.hp / this.maxHp(a) === to.hp / this.maxHp(to) && a.uid < to.uid)
      )
        to = a;
    this.apply(
      owner,
      to,
      {
        type: 'shield',
        amount: { flat: Math.round((worth * atLevel(e.shield.pct, owner.level)) / 100) },
        durationSec: e.shield.durationSec,
      },
      { cause: 'ability', depth: 1 },
      0,
    );
  }

  /**
   * The dead feed the Barrow Host (spec 0050): Unrest raises the team's first fallen, a Bone Archer's
   * marked victim rises on his side, and a Gravedigger near the death raises a minion.
   */
  riseFrom(u: Unit): void {
    // A broken machine leaves no corpse (spec 0112).
    if (u.summoned || u.risen || u.def.passive?.eject) return;
    const t = this.tick;
    // Unrest.
    const rule = this.rise[u.team];
    if (rule && this.risesLeft[u.team] > 0) {
      const def = u.stats.range > 1 ? rule.archer : rule.guard;
      const s = this.raise(u.team, def, u.cell, u);
      if (s) this.risesLeft[u.team] -= 1;
    }
    // Grave Mark: the archer whose mark it carried, while he lives.
    const mark = u.statuses.find((x) => x.id === 'grave_mark' && (x.until === null || x.until > t));
    const archer = mark ? this.units.find((o) => o.uid === mark.source) : undefined;
    const gm = archer?.def.passive?.graveMark;
    if (archer && gm && archer.alive && archer.team !== u.team && !this.bossIds.has(u.def.id)) {
      const cap = Math.round(atLevel(gm.maxRisen, archer.level));
      if (this.units.filter((o) => o.alive && o.riser === archer).length < cap) {
        const s = this.raise(archer.team, gm.unit, u.cell, u, archer);
        if (s) {
          s.riser = archer;
          if (gm.arrows)
            s.regs.push(
              this.reg(
                {
                  trigger: 'onAttackHit',
                  steps: [{ target: { kind: 'eventTarget' }, effects: [gm.arrows] }],
                },
                { kind: 'passive' },
              ),
            );
        }
      }
    }
    // Grave Robber: every Gravedigger near the death raises a minion beside it.
    for (const g of this.units.slice()) {
      const gr = g.def.passive?.graveRobber;
      if (!gr || !g.alive) continue;
      const mine = this.units.filter((o) => o.alive && o.riser === g);
      const near =
        cheb(g.cell, u.cell) <= gr.radius ||
        (gr.minionRadius !== undefined &&
          mine.some((o) => o !== u && cheb(o.cell, u.cell) <= gr.minionRadius!));
      if (!near || mine.length >= Math.round(atLevel(gr.maxMinions, g.level))) continue;
      const s = this.raise(g.team, gr.unit, u.cell, g);
      if (s) s.riser = g;
    }
  }

  /**
   * One skeleton for `team` on the free cell nearest `at` (ties by row, then column), with the team's
   * Unrest skeleton bonus; null on a full board. `from` names the dead (or the raiser) in the event; the
   * bonus goes by the stars of `by`: the dead unit's, or a marking archer's (spec 0132).
   */
  raise(team: Team, def: UnitId, at: Cell, from: Unit, by: Unit = from): Unit | null {
    return this.raiseAt(team, def, at, from, atLevel(this.rise[team]?.skeletonBonusPct ?? 0, by.level));
  }

  /** The free cell nearest `at` on its side of a siege wall (ties by row, then column). */
  freeNear(at: Cell): Cell | null {
    let best: Cell | null = null;
    let bestD = Infinity;
    for (let y = 0; y < BOARD_H; y++)
      for (let x = 0; x < BOARD_W; x++) {
        if (this.grid.has(y * BOARD_W + x) || this.blocked(x, y) || !this.sameSide(at, x, y)) continue;
        const d = cheb(at, { x, y });
        if (d < bestD) {
          best = { x, y };
          bestD = d;
        }
      }
    return best;
  }

  /** `raise` with an explicit health and attack damage change in %. */
  raiseAt(team: Team, def: UnitId, at: Cell, from: Unit, pct: number): Unit | null {
    const best = this.freeNear(at);
    if (!best) return null;
    const setup: BattleUnitSetup = {
      def,
      items: [],
      cell: best,
      ...(pct ? { bonus: { pct: { maxHp: pct, attackDamage: pct } } } : {}),
    };
    const s = this.makeUnit(team, setup, true);
    s.risen = true;
    this.emit({ type: 'risen', tick: this.tick, uid: s.uid, from: from.uid });
    this.fire(s, 'onBattleStart', { cause: 'item', depth: 1 });
    return s;
  }

  /** A team-wide trait trigger (teamOnce) outlives its host: it moves, timer and all, to the first living ally. */
  passTeamOnce(u: Unit): void {
    const once = u.regs.filter((r) => r.te.teamOnce);
    // It stays its own side's: never handed on by, or to, a unit that fights for the other.
    if (!once.length || u.charm) return;
    const heir = this.alliesOf(u)
      .filter((a) => a !== u && !a.charm)
      .sort((a, b) => a.uid - b.uid)[0];
    if (!heir) return;
    u.regs = u.regs.filter((r) => !r.te.teamOnce);
    heir.regs.push(...once);
  }

  /** A spreading pile leaves its fallen bearer for the bearer's nearest living ally, at a fresh timer. */
  spreadPile(from: Unit, el: AilmentElement, stacks: readonly Stack[]): void {
    const next = this.alliesOf(from).sort(
      (a, b) => cheb(from.cell, a.cell) - cheb(from.cell, b.cell) || a.uid - b.uid,
    )[0];
    if (next) this.copyStacks(next, el, stacks);
  }

  /** Fall without a killer and without death triggers: the battle is already decided. */
  shutDown(u: Unit): void {
    u.hp = 0;
    u.alive = false;
    if (!u.tunnel) this.grid.delete(cellKey(u.cell));
    this.emit({ type: 'unitDied', tick: this.tick, uid: u.uid, killer: null });
  }

  /** Hex stacks on the enemies within 1 cell of `u` (spec 0115, Fen Mother). */
  nearbyHex(u: Unit): number {
    let n = 0;
    for (const o of this.units)
      if (o.alive && o.team !== u.team && cheb(o.cell, u.cell) <= 1) n += o.piles.hex?.stacks.length ?? 0;
    return n;
  }

  /** Whether `u` can carry a hex now: standing, not untouchable, not a statue, not down or underground. */
  hexable(u: Unit): boolean {
    return u.alive && !this.untouchable(u) && u.stats.hitsToBreak <= 0 && !this.down(u) && u.tunnel === null;
  }

  /** A Coven cast reached `target` (spec 0115): the first time this cast reaches an enemy, it is hexed. */
  hexOnCast(owner: Unit, target: Unit, castId: number): void {
    const hex = this.hexRule[owner.team];
    if (!hex || owner.def.faction !== hex.trait || target.team === owner.team) return;
    const key = `${castId}:${target.uid}`;
    if (this.hexSeen.has(key)) return;
    this.hexSeen.add(key);
    this.addHex(owner, target, hex.rule.stacksPerCast, false);
  }

  /** Put `n` hex stacks on `target`; at the cap, with a burst rule on the hexer's team, queue a burst. */
  addHex(hexer: Unit, target: Unit, n: number, fromSpread: boolean): void {
    if (n <= 0 || !this.hexable(target)) return;
    const adds = Array.from({ length: n }, () => ({ source: hexer, perPulse: 0 }));
    this.addStacks(target, 'hex', adds, { spreads: false, burst: 0, copied: fromSpread });
    const pile = target.piles.hex;
    const burst = this.hexRule[hexer.team]?.rule.burst;
    if (!pile || !burst || pile.stacks.length < this.ctx.config.ailments.hex.cap) return;
    if (this.hexQueue.some((q) => q.target === target)) return;
    this.hexQueue.push({ target, hexer, fromSpread });
  }

  /** Burst every hex pile queued at its cap, then any its spreads cap in turn (spec 0115). */
  burstHexes(): void {
    while (this.hexQueue.length > 0) {
      const q = this.hexQueue.shift() as HexBurst;
      const rule = this.hexRule[q.hexer.team]?.rule;
      if (!rule?.burst || !q.target.alive || !q.target.piles.hex) continue;
      this.hexBurst(
        q.hexer,
        q.target,
        rule.burst.maxHpPct,
        rule.burst.bossMult,
        rule.spread && !q.fromSpread ? rule.spread : undefined,
      );
    }
  }

  /**
   * `target`'s hex bursts (spec 0115): its stacks clear first, so the burst never boosts itself, then it takes
   * `pct`% of its max health as magic damage (`bossMult` times that on a boss). With `spread`, the enemies
   * within its radius get the stacks; those never spread again.
   */
  hexBurst(
    hexer: Unit,
    target: Unit,
    pct: number,
    bossMult: number,
    spread: { readonly stacks: number; readonly radius: number } | undefined,
  ): void {
    if (!target.alive) return;
    if (target.piles.hex) {
      delete target.piles.hex;
      this.emit({ type: 'statusEnded', tick: this.tick, uid: target.uid, status: 'hex' });
      this.recompute(target);
    }
    const at = { ...target.cell };
    this.emit({ type: 'hexBurst', tick: this.tick, source: hexer.uid, target: target.uid });
    const boss = this.bossIds.has(target.def.id) ? bossMult : 1;
    this.damage(hexer, target, (this.maxHp(target) * pct * boss) / 100, 'magic', 'trait', 0);
    for (const u of this.units)
      if (u.alive && u.team === hexer.team)
        this.fire(u, 'onHexBurst', { cause: 'trait', eventSource: hexer, eventTarget: target, depth: 1 });
    if (!spread) return;
    const near = this.units
      .filter(
        (u) => u !== target && u.team !== hexer.team && cheb(u.cell, at) <= spread.radius && this.hexable(u),
      )
      .sort((a, b) => a.uid - b.uid);
    for (const u of near) this.addHex(hexer, u, spread.stacks, true);
  }

  /** Doom Brew (spec 0115): see the effect. Returns the damage `otherwise` dealt. */
  doomBrew(
    owner: Unit,
    target: Unit,
    e: Extract<Effect, { type: 'doomBrew' }>,
    pc: ProcCtx,
    prev: number,
  ): number {
    const hex = this.hexRule[owner.team];
    if (!hex || owner.def.faction !== hex.trait) {
      let dealt = 0;
      for (const f of e.otherwise) dealt += this.apply(owner, target, f, pc, prev);
      return dealt;
    }
    const burst =
      hex.rule.burst ??
      this.ctx.content.db.traits[hex.trait]?.thresholds.find((th) => th.hex?.burst)?.hex?.burst;
    if (!burst) return 0;
    const root = e.root === undefined ? 0 : atLevel(e.root, owner.level);
    const pct = (burst.maxHpPct * atLevel(e.burstPct ?? 100, owner.level)) / 100;
    const brewed = e.all
      ? this.units
          .filter((u) => u.alive && u.team !== owner.team && u.piles.hex)
          .sort((a, b) => a.uid - b.uid)
      : [target];
    for (const u of brewed) {
      const stacks = u.piles.hex?.stacks.length ?? 0;
      if (!u.alive || stacks <= 0) continue;
      const at = { ...u.cell };
      this.hexBurst(owner, u, pct, burst.bossMult, undefined);
      const near = this.units
        .filter((o) => o !== u && o.team !== owner.team && cheb(o.cell, at) <= e.radius && this.hexable(o))
        .sort((a, b) => a.uid - b.uid);
      for (const o of near) {
        this.addHex(owner, o, stacks, true);
        if (root > 0) this.apply(owner, o, { type: 'root', durationSec: root }, pc, 0);
      }
    }
    this.burstHexes();
    return 0;
  }

  /**
   * Shield `target` (spec 0134): on a unit that still has a shield the new one adds only a share of itself,
   * so many shielders on one team do not pile up. `whole` skips that.
   */
  addShield(
    src: Unit,
    target: Unit,
    raw: number,
    until: number | null,
    onBreak: Shield['onBreak'],
    whole = false,
  ): void {
    const held = target.shields.some((s) => s.amount > 0 && (s.until === null || this.tick < s.until));
    const amount =
      held && !whole ? Math.round(raw * this.ctx.config.battle.shieldOnShieldMult) : Math.round(raw);
    if (amount <= 0) return;
    target.shields.push({ amount, until, caster: src, onBreak });
    const total = target.shields.reduce((sum, s) => sum + s.amount, 0);
    this.emit({ type: 'shield', tick: this.tick, source: src.uid, target: target.uid, amount, total });
  }

  heal(src: Unit, target: Unit, raw: number, taken = false, shared = false): void {
    // Nor one at no health: a heal its killing blow set off would undo the blow.
    if (!target.alive || target.hp <= 0) return;
    // Twin Light (spec 0166): its twin is healed too.
    const twin = shared || taken ? null : target.twin;
    // One who is falling this moment gets nothing: a heal would stand him up again.
    if (twin && this.tick < twin.until && twin.with.alive && !twin.with.dying)
      this.heal(src, twin.with, (raw * twin.pct) / 100, false, true);
    // A curse (spec 0166, the Pale Cutthroat): the healing goes to whoever laid it, once at most.
    const curse = taken ? undefined : target.statuses.find((s) => s.spec?.healsCaster);
    const thief = curse && this.units.find((o) => o.uid === curse.source);
    if (thief?.alive && thief.team !== target.team) {
      this.heal(thief, thief, raw, true);
      return;
    }
    // A hex (spec 0115) cuts healing, and the Noon shield made from it.
    raw *= Math.max(0, target.stats.healingTakenMult);
    // Noon (spec 0114): what would heal past full health becomes a shield.
    const over = Math.round(raw) - (this.maxHp(target) - target.hp);
    const noon = src.def.passive?.overflowShieldSec;
    if (noon && over > 0) {
      this.addShield(src, target, over, this.tick + this.sec(noon), undefined);
    }
    const amount = Math.min(Math.round(raw), this.maxHp(target) - target.hp);
    if (amount <= 0) return;
    target.hp += amount;
    src.healing += amount;
    this.emit({ type: 'heal', tick: this.tick, source: src.uid, target: target.uid, amount, hp: target.hp });
  }

  gainMana(u: Unit, amount: number): void {
    if (!u.alive || amount <= 0 || u.stats.maxMana <= 0) return;
    // Only the Cult feeds the egg (spec 0122): blows and items don't.
    if (this.isEgg(u)) return;
    this.setMana(u, Math.min(u.stats.maxMana, u.mana + this.gods.mana(u, amount)));
  }

  setMana(u: Unit, mana: number): void {
    const before = Math.floor(u.mana);
    u.mana = mana;
    if (Math.floor(mana) !== before)
      this.emit({ type: 'mana', tick: this.tick, uid: u.uid, mana: Math.floor(mana) });
  }

  // ---------- triggers ----------

  causeOf(r: TriggerReg): ProcCause {
    return r.origin.kind === 'trait' || r.origin.kind === 'passive' ? 'trait' : 'item';
  }

  fire(u: Unit, trigger: Trigger, pc: ProcCtx, damageFrom?: 'attack' | 'ability' | 'other'): void {
    if (pc.depth > MAX_DEPTH) return;
    for (const r of u.regs.slice()) {
      if (r.te.trigger !== trigger) continue;
      if (trigger === 'onDamaged') {
        const want = r.te.damageFrom ?? 'any';
        if (want !== 'any' && want !== damageFrom) continue;
        if (r.te.fromMelee && !(pc.eventSource && pc.eventSource.stats.range <= 1)) continue;
        if (r.te.fromRanged && !(pc.eventSource && pc.eventSource.stats.range > 1)) continue;
      }
      if (trigger === 'onDodge' && r.te.fromMelee && !(pc.eventSource && pc.eventSource.stats.range <= 1))
        continue;
      if (trigger === 'onDodge' && r.te.fromRanged && !(pc.eventSource && pc.eventSource.stats.range > 1))
        continue;
      if (r.te.atFullRamp && u.stats.rampAttackSpeed * (u.streak - 1) < u.stats.rampCap) continue;
      if (trigger === 'onAllyAttacked') {
        if (r.te.fromMelee && !(pc.eventSource && pc.eventSource.stats.range <= 1)) continue;
        if (r.te.allyRanged && !(pc.eventTarget && pc.eventTarget.stats.range > 1)) continue;
        if (r.te.allyFaction !== undefined && pc.eventTarget?.def.faction !== r.te.allyFaction) continue;
        const hit = pc.eventTarget;
        const dragon = r.te.orDragon && !!hit && this.eggs[u.team]?.dragon === hit;
        const shooter =
          r.te.orShooter &&
          !!hit &&
          hit.stats.range > 1 &&
          !!pc.eventSource &&
          pc.eventSource.stats.range <= 1;
        if (r.te.allyEgg && !dragon && !shooter && !(hit && this.isEgg(hit))) continue;
      }
      if (trigger === 'onAllyDeath' && r.te.allyEgg && !(pc.eventTarget && this.isEgg(pc.eventTarget)))
        continue;
      if (
        r.te.minDistance !== undefined &&
        !(pc.eventTarget && cheb(u.cell, pc.eventTarget.cell) >= r.te.minDistance)
      )
        continue;
      if (r.te.ownBlows && pc.extra) continue;
      if (
        r.te.onMyTarget &&
        !(
          pc.eventSource !== u &&
          pc.eventTarget &&
          pc.eventTarget === u.target &&
          cheb(u.cell, pc.eventTarget.cell) <= u.stats.range
        )
      )
        continue;
      if (r.te.targetHas !== undefined) {
        const on = pc.eventTarget;
        if (!on || !this.marked(on, r.te.targetHas)) continue;
        const id = r.te.targetHas;
        if ((r.te.targetStacks ?? 0) > on.statuses.filter((s) => s.id === id).length) continue;
      }
      if (r.te.mineOnly && pc.eventSource !== u) continue;
      if (r.te.bySummon && pc.eventSource?.maker !== u) continue;
      if (r.te.within !== undefined && !(pc.eventTarget && cheb(u.cell, pc.eventTarget.cell) <= r.te.within))
        continue;
      this.fireReg(u, r, { ...pc, cause: this.causeOf(r) });
    }
  }

  fireReg(u: Unit, r: TriggerReg, pc: ProcCtx, skipOnceCheck = false): void {
    const te = r.te;
    if (te.oncePerBattle && r.fired && !skipOnceCheck) return;
    // Form and status gates (spec 0120): checked before anything counts.
    if (te.form !== undefined && (te.form === 'wolf') !== u.wolf) return;
    if (te.selfLacks !== undefined && carries(u, te.selfLacks)) return;
    if (te.selfHas !== undefined && !carries(u, te.selfHas)) return;
    if (te.cooldownSec !== undefined && this.tick < r.readyAt) return;
    // The other unit: the attacker for onAllyAttacked (the target is the ally hit), else the event target.
    const other =
      te.trigger === 'onAllyAttacked' ? (pc.eventSource ?? null) : (pc.eventTarget ?? pc.eventSource ?? null);
    if (te.perUnitLimit !== undefined && other && (r.seen.get(other.uid) ?? 0) >= te.perUnitLimit) return;
    if (te.sameTarget && (pc.eventTarget ?? null) !== r.lastTarget) {
      r.lastTarget = pc.eventTarget ?? null;
      r.count = 0;
    }
    r.count++;
    if (te.everyN && r.count % te.everyN !== (te.everyNAt ?? 0) % te.everyN) {
      // A buff that counts its hits (Flurry: 3 charges, a stun on the 3rd) spends a charge on every one.
      if (te.consumesCharge) this.spendCharge(u, r);
      return;
    }
    if (te.chance !== undefined && !this.rng.chance(te.chance)) return;
    r.fired = true;
    if (te.cooldownSec !== undefined) r.readyAt = this.tick + this.sec(te.cooldownSec);
    if (te.perUnitLimit !== undefined && other) r.seen.set(other.uid, (r.seen.get(other.uid) ?? 0) + 1);
    if (r.origin.kind === 'item')
      this.emit({ type: 'itemProc', tick: this.tick, uid: u.uid, item: r.origin.item });
    this.runSteps(u, te.steps, pc);
    if (te.consumesCharge) this.spendCharge(u, r);
  }

  /** Spend one charge of the buff a trigger belongs to; the buff ends at 0. */
  spendCharge(u: Unit, r: TriggerReg): void {
    if (r.origin.kind !== 'status') return;
    const s = r.origin.status;
    if (s.charges === null) return;
    s.charges--;
    if (s.charges <= 0) {
      this.removeStatus(u, s);
      this.recompute(u);
    }
  }
}

/** Run a whole battle. Pure: same input and content give the same result. */
export function simulate(input: BattleInput, ctx: GameCtx): BattleResult {
  return new Battle(input, input.trial === undefined ? ctx : atTrial(ctx, input.trial)).run();
}

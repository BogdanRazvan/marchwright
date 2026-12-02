/**
 * How an ability looks when cast: its *school* (colour and material: fire, frost, holy light...) and its
 * *delivery* (the shape of the effect: a missile, a pillar from the sky, a nova, spikes from the ground...).
 * Derived from the ability's own data (effects, targeting, damage-over-time element) and the caster's
 * faction, so a new ability gets a sensible look with no extra work; a few abilities override it.
 * Pure data, no Three.js, so it is unit-testable.
 */
import type { AbilityDef } from '../core/defs';

export type School =
  'arcane' | 'fire' | 'frost' | 'poison' | 'nature' | 'holy' | 'shadow' | 'blood' | 'tech' | 'wind' | 'earth';

export type Delivery =
  /** A projectile flies from caster to target. */
  | 'missile'
  /** An instant ray of light or energy. */
  | 'beam'
  /** Falling from the sky onto an area. */
  | 'meteor'
  /** A pillar of light strikes the target from above. */
  | 'smite'
  /** A burst outward from the caster. */
  | 'nova'
  /** Erupts from the ground under an area at the target. */
  | 'ground'
  /** The caster blinks to a target and strikes. */
  | 'dash'
  /** Several projectiles at random enemies. */
  | 'volley'
  /** A rapid series of cuts on one target. */
  | 'flurry'
  /** Spinning blades around the caster. */
  | 'spin'
  /** Shield up, foes drawn in. */
  | 'guard'
  /** A self empowerment. */
  | 'buff'
  /** Empowers every ally. */
  | 'rally'
  /** Builds or calls a new unit. */
  | 'summon'
  /** Vanishes in smoke or mist. */
  | 'veil'
  /** A curse mark lands on a far target, then the caster strikes it from the shadows. */
  | 'mark'
  /** A siege machine's own shot (spec 0045): its stone and the marks on the ground carry it. */
  | 'siege';

export interface SpellLook {
  readonly school: School;
  readonly delivery: Delivery;
  /** Bright centre colour and its outer glow. */
  readonly core: string;
  readonly glow: string;
  /** Area of the main damaging (or controlling) step, if any. */
  readonly area: { readonly center: 'self' | 'target'; readonly radius: number } | null;
  readonly stun: boolean;
  readonly root: boolean;
  readonly knockback: boolean;
  readonly shield: boolean;
  readonly taunt: boolean;
  readonly heal: boolean;
  readonly stealth: boolean;
  readonly dot: 'burn' | 'frost' | 'poison' | 'bleed' | null;
}

export const SCHOOL_COLORS: Readonly<Record<School, { readonly core: string; readonly glow: string }>> = {
  arcane: { core: '#e6dcff', glow: '#8f6bff' },
  fire: { core: '#fff0b0', glow: '#ff6a1f' },
  frost: { core: '#f2fbff', glow: '#5fc4ff' },
  poison: { core: '#eaffb8', glow: '#6fd23a' },
  nature: { core: '#f0ffd0', glow: '#4caf3c' },
  holy: { core: '#fffbe6', glow: '#ffc93c' },
  shadow: { core: '#f0d8ff', glow: '#8a3fd6' },
  blood: { core: '#ffd8d0', glow: '#d0302a' },
  tech: { core: '#e6fdff', glow: '#2fc8ff' },
  wind: { core: '#ffffff', glow: '#9fe8d8' },
  earth: { core: '#ffe8c8', glow: '#c08a4a' },
};

/** The school a faction's magic falls back to when an ability has no element of its own. */
const FACTION_SCHOOL: Readonly<Record<string, School>> = {
  templars: 'holy',
  mages: 'arcane',
  empire: 'shadow',
  northmen: 'frost',
  // The Barrow Host (spec 0050): the cold of the grave.
  barrow: 'shadow',
  robots: 'tech',
  rangers: 'nature',
};

const DOT_SCHOOL: Readonly<Record<string, School>> = {
  burn: 'fire',
  frost: 'frost',
  poison: 'poison',
  bleed: 'blood',
};

/** Where the data alone doesn't say enough (a wind arrow, a meteor storm, a lance of light...). */
const OVERRIDES: Readonly<Record<string, Partial<Pick<SpellLook, 'school' | 'delivery'>>>> = {
  gale_arrow: { school: 'wind' },
  // Eastern Dynasty (spec 0013): a shinobi vanishes, the monks' strikes shine, a samurai shoves.
  vanish: { delivery: 'veil' },
  flurry: { school: 'holy', delivery: 'flurry' },
  leaping_strike: { school: 'holy' },
  shove: { delivery: 'smite' },
  cinderfall: { school: 'fire', delivery: 'meteor' },
  arcane_storm: { delivery: 'meteor' },
  overcharge_beam: { delivery: 'beam' },
  piercing_bolt: { delivery: 'beam' },
  aimed_shot: { delivery: 'missile' },
  // Templars (spec 0004).
  arrow_rain: { school: 'wind', delivery: 'meteor' },
  cleaving_arc: { school: 'blood', delivery: 'spin' },
  bulwark: { delivery: 'guard' },
  knight_heavy_blow: { delivery: 'smite' },
  brother_heavy_blow: { school: 'earth', delivery: 'smite' },
  medicine: { school: 'nature' },
  benediction: { delivery: 'rally' },
  seismic_slam: { school: 'earth' },
  saw_spin: { school: 'tech', delivery: 'spin' },
  blade_dance: { school: 'shadow', delivery: 'spin' },
  shuriken_fan: { school: 'shadow' },
  death_mark: { delivery: 'mark' },
  // Templar siege line (spec 0045): a pinning bolt flashes along its line; the Great Stone's own stone
  // and ground marks are the show.
  pinning_bolt: { school: 'earth', delivery: 'beam' },
  scatter_shot: { school: 'earth' },
  great_stone: { school: 'earth', delivery: 'siege' },
  // Melee blows, not missiles (2026-12-02): the Wights' grave cold touch, the Raider's hew, the
  // Paladin's judgement from above.
  chill_touch: { school: 'frost', delivery: 'smite' },
  chill_touch_grave: { school: 'frost', delivery: 'smite' },
  chill_touch_lord: { school: 'frost', delivery: 'smite' },
  hew: { delivery: 'smite' },
  hew_reaver: { delivery: 'smite' },
  hew_frostbane: { delivery: 'smite' },
  judgement: { delivery: 'smite' },
  judgement_paladin: { delivery: 'smite' },
  judgement_champion: { delivery: 'smite' },
  mist_veil: { school: 'wind' },
  thorn_wall: { school: 'nature' },
  arcane_barrier: { school: 'arcane' },
};

export function spellLook(ability: AbilityDef | undefined, faction: string): SpellLook {
  let damage = false;
  let damageTrue = false;
  let dash = false;
  let summon = false;
  let extraAttacks = 0;
  let area: SpellLook['area'] = null;
  let allAllies = false;
  let random = false;
  const flags = {
    stun: false,
    root: false,
    knockback: false,
    shield: false,
    taunt: false,
    heal: false,
    stealth: false,
  };
  let dot: SpellLook['dot'] = null;

  for (const step of ability?.steps ?? []) {
    const t = step.target;
    const enemiesArea = t.kind === 'area' && t.team === 'enemies';
    for (const e of step.effects) {
      switch (e.type) {
        case 'damage':
          damage = true;
          if (e.damageType === 'true') damageTrue = true;
          break;
        case 'dot':
          if (e.id === 'burn' || e.id === 'frost' || e.id === 'poison' || e.id === 'bleed') dot ??= e.id;
          damage = true;
          break;
        case 'stun':
          flags.stun = true;
          break;
        case 'root':
          flags.root = true;
          break;
        case 'knockback':
        case 'pull':
          flags.knockback = true;
          break;
        case 'shield':
          flags.shield = true;
          break;
        case 'taunt':
          flags.taunt = true;
          break;
        case 'heal':
          flags.heal = true;
          break;
        case 'stealth':
          flags.stealth = true;
          break;
        case 'dash':
          dash = true;
          break;
        case 'summon':
          summon = true;
          break;
        case 'buff':
          if (t.kind === 'all') allAllies = true;
          break;
        case 'extraAttack':
          extraAttacks++;
          break;
        default:
          break;
      }
      // The area that matters is the one that hurts or holds enemies (not a taunt pulse).
      if (
        enemiesArea &&
        area === null &&
        (e.type === 'damage' || e.type === 'dot' || e.type === 'root' || e.type === 'stun')
      )
        area = { center: t.center === 'self' ? 'self' : 'target', radius: t.radius };
    }
    if (t.kind === 'random') random = true;
  }

  let school: School = (dot && DOT_SCHOOL[dot]) ?? FACTION_SCHOOL[faction] ?? 'arcane';
  // Untyped "true" damage from a faction without its own light reads as arcane force.
  if (!dot && damageTrue && !FACTION_SCHOOL[faction]) school = 'arcane';

  let delivery: Delivery;
  if (summon) delivery = 'summon';
  else if (dash) delivery = 'dash';
  else if (flags.stealth) delivery = 'veil';
  else if (allAllies) delivery = 'rally';
  else if (random && damage) delivery = 'volley';
  else if (extraAttacks > 0) delivery = 'flurry';
  else if (area)
    delivery = area.center === 'self' ? (flags.shield || flags.taunt ? 'guard' : 'nova') : 'ground';
  else if (flags.shield || flags.taunt) delivery = 'guard';
  else if (damage) delivery = 'missile';
  else delivery = 'buff';

  const o = (ability && OVERRIDES[ability.id]) ?? {};
  school = o.school ?? school;
  delivery = o.delivery ?? delivery;
  const c = SCHOOL_COLORS[school];
  return { school, delivery, core: c.core, glow: c.glow, area, dot, ...flags };
}

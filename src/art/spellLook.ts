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
  /** The ability's own colour (spec 0091): one accent per ability, not per faction. */
  readonly color: string;
  /** The real thing that flies or appears (spec 0091 H), or nothing. */
  readonly prop: Prop | null;
  /** The ink mark it writes on the board (spec 0091 D), or nothing. */
  readonly mark: InkMark | null;
}

/** A real object an ability throws or lays down: arrows, a chain and hook, a herb poultice, a talisman... */
export type Prop =
  | 'arrows'
  | 'quarrel'
  | 'harpoon'
  | 'hook'
  | 'axe'
  | 'flask'
  | 'herbs'
  | 'ofuda'
  | 'shuriken'
  | 'bone'
  | 'rune'
  | 'feather'
  | 'foxfire';

/**
 * A brush mark on the board, black ink with the ability's one accent colour: a rain of dashes, a red
 * seal stamp, a watercolour bloom, an ensō circle, a slash, a splash, frost, a rune, a crack, sound
 * waves, a straight line, a sun of rays.
 */
export type InkMark =
  | 'dashes'
  | 'hanko'
  | 'bloom'
  | 'enso'
  | 'slash'
  | 'splat'
  | 'frost'
  | 'rune'
  | 'crack'
  | 'wave'
  | 'line'
  | 'sun';

/** What makes an ability its own: its colour, its prop and its ink mark. */
export interface Sign {
  readonly color: string;
  readonly prop: Prop | null;
  readonly mark: InkMark | null;
}

/** The rune line's three abilities have different ids but one look. */
const RUNES: Sign = { color: '#2f6fb8', prop: 'rune', mark: 'rune' };

/**
 * Each ability family's sign (spec 0091). An id takes the entry of the longest key it starts with, so
 * `hurled_axes_storm` shares `hurled_axe`'s sign and a line's evolutions look alike.
 */
export const SIGNS: Readonly<Record<string, Sign>> = {
  // Templars.
  arrow_rain: { color: '#2f8a6e', prop: 'arrows', mark: 'dashes' },
  cinderfall: { color: '#e0561b', prop: null, mark: 'splat' },
  // The act bosses' skills (spec 0153).
  raise_the_fallen: { color: '#8a3a1a', prop: null, mark: 'hanko' },
  the_pyre: { color: '#e0561b', prop: null, mark: 'sun' },
  martyrs_flame: { color: '#d9741a', prop: null, mark: 'enso' },
  ashen_brand: { color: '#b03a10', prop: null, mark: 'rune' },
  the_duel: { color: '#8c1f2a', prop: null, mark: 'line' },
  iron_storm: { color: '#4a4a52', prop: null, mark: 'crack' },
  banner_guard: { color: '#a3322a', prop: null, mark: 'wave' },
  mirror_stance: { color: '#7d94a8', prop: null, mark: 'enso' },
  marching_winter: { color: '#8fc8e8', prop: null, mark: 'frost' },
  avalanche: { color: '#6fa8c8', prop: null, mark: 'crack' },
  rime_hide: { color: '#a8d4ea', prop: null, mark: 'frost' },
  hew_the_ice: { color: '#4f8fb8', prop: null, mark: 'slash' },
  grave_call: { color: '#5f7a4a', prop: null, mark: 'hanko' },
  kings_offering: { color: '#6a4a7a', prop: null, mark: 'sun' },
  rot_mist: { color: '#6f8a2a', prop: null, mark: 'splat' },
  dread_wail: { color: '#5a6a7a', prop: null, mark: 'wave' },
  blink_cut: { color: '#3f5f7a', prop: null, mark: 'slash' },
  smoke_step: { color: '#5a5a66', prop: null, mark: 'splat' },
  first_draw: { color: '#a3202a', prop: null, mark: 'line' },
  still_water: { color: '#3f8aa0', prop: null, mark: 'enso' },
  caltrops: { color: '#7a5a3a', prop: null, mark: 'dashes' },
  empress_chains: { color: '#7a6ab0', prop: null, mark: 'line' },
  bone_runes: { color: '#9a94c0', prop: null, mark: 'rune' },
  stolen_crown: { color: '#b8923a', prop: null, mark: 'hanko' },
  life_tithe: { color: '#a8506a', prop: null, mark: 'bloom' },
  unquiet_court: { color: '#7f8ab0', prop: null, mark: 'hanko' },
  grandmaster_judgement: { color: '#c8901a', prop: null, mark: 'sun' },
  grandmaster_bulwark: { color: '#8a7434', prop: null, mark: 'enso' },
  grandmaster_line: { color: '#a3542a', prop: null, mark: 'line' },
  censure: { color: '#5a4a8a', prop: null, mark: 'rune' },
  last_rites: { color: '#c8a83a', prop: null, mark: 'bloom' },
  red_war_cry: { color: '#c8281e', prop: null, mark: 'wave' },
  skullsplitter: { color: '#8a1a14', prop: null, mark: 'crack' },
  stampede: { color: '#8a5a2a', prop: null, mark: 'dashes' },
  red_meat_hook: { color: '#a3302a', prop: 'hook', mark: 'line' },
  blood_feast: { color: '#b01a1a', prop: null, mark: 'splat' },
  praetor_volley: { color: '#8a6a3a', prop: null, mark: 'dashes' },
  praetor_testudo: { color: '#7a2a30', prop: null, mark: 'enso' },
  decimate: { color: '#5a1218', prop: null, mark: 'slash' },
  praetor_bash: { color: '#4a4c54', prop: null, mark: 'crack' },
  order_to_strike: { color: '#b8862a', prop: null, mark: 'wave' },
  benediction: { color: '#d9a21a', prop: null, mark: 'bloom' },
  piercing_bolt: { color: '#4f6f96', prop: 'quarrel', mark: 'line' },
  cleaving_arc: { color: '#b0242a', prop: null, mark: 'slash' },
  steady_aim: { color: '#4d8a3a', prop: null, mark: 'enso' },
  knight_heavy_blow: { color: '#c98a1e', prop: null, mark: 'crack' },
  brother_heavy_blow: { color: '#8a6234', prop: null, mark: 'crack' },
  bulwark: { color: '#9a7b2c', prop: null, mark: 'enso' },
  medicine: { color: '#4fa83a', prop: 'herbs', mark: 'bloom' },
  holy_medicine: { color: '#d4a82a', prop: 'herbs', mark: 'bloom' },
  judgement: { color: '#e0a81a', prop: null, mark: 'sun' },
  pinning_bolt: { color: '#6a5136', prop: 'quarrel', mark: 'line' },
  scatter_shot: { color: '#7d6a52', prop: null, mark: 'dashes' },
  great_stone: { color: '#7d6a52', prop: null, mark: null },
  // Eastern Dynasty.
  vanish: { color: '#4a3a5e', prop: null, mark: null },
  shogun_sweep: { color: '#8c1f2a', prop: null, mark: 'enso' },
  // Act 3's boss (spec 0118).
  winter_cleave: { color: '#7fc4e8', prop: null, mark: 'frost' },
  shuriken: { color: '#5d6878', prop: 'shuriken', mark: null },
  call_the_genin: { color: '#4a3a5e', prop: null, mark: 'hanko' },
  flurry: { color: '#d8902a', prop: null, mark: 'slash' },
  leaping_strike: { color: '#c4621c', prop: null, mark: 'crack' },
  shove: { color: '#7a5a3a', prop: null, mark: 'wave' },
  yari_drive: { color: '#a3322a', prop: null, mark: 'line' },
  sweeping_yari: { color: '#a3322a', prop: null, mark: 'enso' },
  dao_blessing: { color: '#2f8f86', prop: null, mark: 'sun' },
  poison_cloud: { color: '#7a9a1e', prop: null, mark: 'splat' },
  curse_of_thorns: { color: '#55761e', prop: null, mark: 'crack' },
  fire_talisman: { color: '#d2402a', prop: 'ofuda', mark: 'splat' },
  fox_fire: { color: '#2fa8c8', prop: 'foxfire', mark: null },
  five_point_seal: { color: '#c8281e', prop: 'ofuda', mark: 'hanko' },
  tachiai: { color: '#b5652a', prop: null, mark: 'crack' },
  oshidashi: { color: '#b5652a', prop: null, mark: 'wave' },
  rope_of_heaven: { color: '#b8963a', prop: null, mark: 'enso' },
  // Northmen.
  hurled_axe: { color: '#3f86c0', prop: 'axe', mark: 'frost' },
  harpoon: { color: '#8a5a32', prop: 'harpoon', mark: null },
  rune_carver_runes: RUNES,
  runemaster_runes: RUNES,
  galdr_elder_runes: RUNES,
  shield_bash: { color: '#5c7290', prop: null, mark: 'enso' },
  winged_descent: { color: '#c9a640', prop: 'feather', mark: 'crack' },
  hew: { color: '#3d6f9a', prop: null, mark: 'slash' },
  blizzard: { color: '#4aa6dc', prop: null, mark: 'frost' },
  // Barrow Host.
  chill_touch: { color: '#5fb0cc', prop: null, mark: 'frost' },
  dig: { color: '#6b5236', prop: null, mark: 'crack' },
  volley_: { color: '#8f7f58', prop: 'bone', mark: 'dashes' },
  devour: { color: '#7a1f24', prop: null, mark: 'slash' },
  death_grip: { color: '#5a3f8c', prop: 'hook', mark: null },
  bone_ward: { color: '#8f7f58', prop: null, mark: 'enso' },
  soul_rend: { color: '#6a4a9a', prop: null, mark: 'wave' },
  plague_flask: { color: '#6f9a1e', prop: 'flask', mark: 'splat' },
  soul_chains: { color: '#4a3570', prop: null, mark: 'rune' },
  // Elves.
  grasping_roots: { color: '#5e4a36', prop: null, mark: 'crack' },
  whirling_blades: { color: '#6aa83a', prop: null, mark: 'enso' },
  loose_the_boars: { color: '#8a5a30', prop: 'arrows', mark: 'dashes' },
  loose_the_beasts: { color: '#8a5a30', prop: 'arrows', mark: 'dashes' },
  mercy_shot: { color: '#a8403a', prop: 'arrows', mark: 'line' },
  strangleroot: { color: '#3f7030', prop: null, mark: 'crack' },
  swift_volley: { color: '#6aa83a', prop: 'arrows', mark: 'line' },
  // The Sun Sultanate (spec 0114).
  dune_dash: { color: '#b08a4e', prop: null, mark: 'slash' },
  sand_volley: { color: '#d8a848', prop: 'arrows', mark: 'dashes' },
  sunflare: { color: '#f0a020', prop: null, mark: 'sun' },
  sand_wall: { color: '#c89a5c', prop: null, mark: 'wave' },
  bind_djinn: { color: '#2fb2b0', prop: null, mark: 'enso' },
  djinn_idle: { color: '#1a7a80', prop: null, mark: 'line' },
  command: { color: '#8a4ab0', prop: null, mark: 'wave' },
  // The Legion (spec 0116).
  testudo: { color: '#c9a24a', prop: null, mark: 'enso' },
  pilum_volley: { color: '#a8323a', prop: null, mark: 'line' },
  raise_standard: { color: '#f2c27a', prop: null, mark: 'bloom' },
  gladius_drill: { color: '#c9a24a', prop: null, mark: 'dashes' },
  hold_the_line: { color: '#a8323a', prop: null, mark: 'enso' },
  form_testudo: { color: '#c9a24a', prop: null, mark: 'wave' },
  legion_standard_idle: { color: '#a8323a', prop: null, mark: 'line' },
  aquila_standard_idle: { color: '#a8323a', prop: null, mark: 'line' },
  eagle_standard_idle: { color: '#a8323a', prop: null, mark: 'line' },
  // The Orc Warbands (spec 0117).
  cleaving_frenzy: { color: '#c8302a', prop: null, mark: 'slash' },
  jagged_spear: { color: '#8a2a1a', prop: null, mark: 'line' },
  run_them_down: { color: '#6e6656', prop: null, mark: 'dashes' },
  blood_totem: { color: '#c8302a', prop: null, mark: 'bloom' },
  bellow: { color: '#5a8a3a', prop: null, mark: 'wave' },
  horde_charge: { color: '#c8302a', prop: null, mark: 'splat' },
  blood_totem_idle: { color: '#8a2a1a', prop: null, mark: 'line' },
  skull_totem_idle: { color: '#8a2a1a', prop: null, mark: 'line' },
  // The Grand Carnival (spec 0119).
  knife_cascade: { color: '#d0345a', prop: null, mark: 'dashes' },
  human_cannonball: { color: '#b8283a', prop: null, mark: 'splat' },
  somersault: { color: '#e0508a', prop: null, mark: 'slash' },
  fire_breath: { color: '#e0561b', prop: null, mark: 'line' },
  whip_crack: { color: '#c8302a', prop: null, mark: 'slash' },
  change_of_act: { color: '#d0345a', prop: null, mark: 'enso' },
  circus_lion_claws: { color: '#d8a040', prop: null, mark: 'slash' },
  great_lion_claws: { color: '#c89030', prop: null, mark: 'slash' },
  circus_bear_claws: { color: '#6a4228', prop: null, mark: 'slash' },
  // The Moonbound (spec 0120).
  silver_arrow: { color: '#c6cad6', prop: null, mark: 'line' },
  hayfork: { color: '#b88448', prop: null, mark: 'dashes' },
  run_down: { color: '#b88448', prop: null, mark: 'slash' },
  moonlight: { color: '#d8e4ff', prop: null, mark: 'enso' },
  moon_slam: { color: '#7884a8', prop: null, mark: 'crack' },
  rend: { color: '#a8323a', prop: null, mark: 'slash' },
  // Their wolf skills (spec 0121).
  moonstalk: { color: '#8a94b0', prop: null, mark: 'slash' },
  gorge: { color: '#8a1e24', prop: null, mark: 'splat' },
  hamstring: { color: '#c08a40', prop: null, mark: 'slash' },
  blood_howl: { color: '#b02838', prop: null, mark: 'wave' },
  maul: { color: '#4a4e5e', prop: null, mark: 'crack' },
  alphas_roar: { color: '#d8a040', prop: null, mark: 'wave' },
  // The Dragon Cult (spec 0122).
  offering: { color: '#d2a43a', prop: null, mark: 'enso' },
  wyrmshield: { color: '#a8321f', prop: null, mark: 'enso' },
  dragons_breath: { color: '#e0561b', prop: null, mark: 'line' },
  dig_up: { color: '#8a5a30', prop: null, mark: 'crack' },
  tribute: { color: '#d2a43a', prop: null, mark: 'dashes' },
  sky_dive: { color: '#a8321f', prop: null, mark: 'splat' },
  flame_bite: { color: '#e0561b', prop: null, mark: 'slash' },
  drake_breath: { color: '#e0561b', prop: null, mark: 'line' },
  inferno: { color: '#c8302a', prop: null, mark: 'bloom' },
  dragon_egg_idle: { color: '#a8321f', prop: null, mark: 'line' },
  kobold_idle: { color: '#8a5a30', prop: null, mark: 'line' },
  // The Mirror Order (spec 0123).
  silver_ward: { color: '#a8c6dc', prop: null, mark: 'enso' },
  shatter: { color: '#cfe4f5', prop: null, mark: 'crack' },
  focus_beam: { color: '#f2d27a', prop: null, mark: 'line' },
  twin_light: { color: '#e8f2fa', prop: null, mark: 'bloom' },
  reflection: { color: '#6688a6', prop: null, mark: 'slash' },
  kaleidoscope: { color: '#9fb8d8', prop: null, mark: 'dashes' },
  shard_idle: { color: '#cfe4f5', prop: null, mark: 'line' },
  // The Living Library (spec 0124).
  word_of_power: { color: '#a02a24', prop: null, mark: 'hanko' },
  shush: { color: '#6a5a8a', prop: null, mark: 'wave' },
  errata: { color: '#2b2a3a', prop: null, mark: 'slash' },
  paper_worm: { color: '#eadcb4', prop: null, mark: 'dashes' },
  blot: { color: '#1e1c2a', prop: null, mark: 'splat' },
  the_end: { color: '#c9a04a', prop: null, mark: 'bloom' },
  worm_idle: { color: '#eadcb4', prop: null, mark: 'line' },
  // The Hourglass Monks (spec 0125).
  pendulum: { color: '#b49a52', prop: null, mark: 'wave' },
  foretold: { color: '#e6d29a', prop: null, mark: 'slash' },
  quicken: { color: '#d8c08a', prop: null, mark: 'bloom' },
  slow_time: { color: '#7a6630', prop: null, mark: 'dashes' },
  noon_ray: { color: '#ffd08a', prop: null, mark: 'sun' },
  yesterday: { color: '#cfe0e8', prop: null, mark: 'bloom' },
  yesterday_idle: { color: '#cfe0e8', prop: null, mark: 'line' },
  // The Bramble Pact (spec 0128).
  bramble_thorn_lash: { color: '#7f9a4e', prop: null, mark: 'slash' },
  bramble_barbed_shot: { color: '#9a7a3e', prop: null, mark: 'line' },
  bramble_briar_grasp: { color: '#4f6b3a', prop: null, mark: 'bloom' },
  bramble_rending_cut: { color: '#5c3a2a', prop: null, mark: 'slash' },
  bramble_thorn_storm: { color: '#8fae5a', prop: null, mark: 'splat' },
  bramble_crushing_vines: { color: '#3f5a33', prop: null, mark: 'wave' },
  // The Unlit (spec 0129).
  unlit_snuff: { color: '#3d4250', prop: null, mark: 'slash' },
  unlit_douse: { color: '#5a6480', prop: null, mark: 'dashes' },
  unlit_swallow_light: { color: '#666c7a', prop: null, mark: 'enso' },
  unlit_quiet_cut: { color: '#262a36', prop: null, mark: 'slash' },
  unlit_blackout: { color: '#1e212a', prop: null, mark: 'crack' },
  unlit_last_light: { color: '#cdbb88', prop: null, mark: 'wave' },
  // The Chess Court (spec 0127).
  pawn_thrust: { color: '#ece4d0', prop: null, mark: 'slash' },
  castling: { color: '#7b5432', prop: null, mark: 'wave' },
  fork: { color: '#26211c', prop: null, mark: 'slash' },
  diagonal: { color: '#f4ecd4', prop: null, mark: 'line' },
  royal_charge: { color: '#ece4d0', prop: null, mark: 'dashes' },
  royal_decree: { color: '#c9a24a', prop: null, mark: 'bloom' },
  // The Dreamwalkers (spec 0126).
  lull: { color: '#c07a9a', prop: null, mark: 'bloom' },
  rouse: { color: '#d9d6ee', prop: null, mark: 'wave' },
  night_ride: { color: '#3a2f63', prop: null, mark: 'slash' },
  count_sheep: { color: '#f0ece0', prop: null, mark: 'bloom' },
  sheep_idle: { color: '#f0ece0', prop: null, mark: 'line' },
  sand_cloud: { color: '#d9c89a', prop: null, mark: 'dashes' },
  night_watch: { color: '#8a7ad0', prop: null, mark: 'slash' },
  // The Coven (spec 0115).
  wither: { color: '#6a3aa0', prop: null, mark: 'bloom' },
  scatter_crows: { color: '#26103e', prop: null, mark: 'dashes' },
  mire: { color: '#4a5a30', prop: null, mark: 'splat' },
  black_cat: { color: '#b48ae6', prop: null, mark: 'slash' },
  doom_brew: { color: '#7aa048', prop: null, mark: 'bloom' },
  // Deepforge Dwarves.
  rivet: { color: '#c9853e', prop: null, mark: 'enso' },
  short_fuse: { color: '#e0561b', prop: null, mark: null },
  piston: { color: '#e0561b', prop: null, mark: 'splat' },
  clockwork: { color: '#c9853e', prop: null, mark: 'enso' },
  overload: { color: '#e0561b', prop: null, mark: null },
  split_the_earth: { color: '#8a5a30', prop: null, mark: 'crack' },
  both_barrels: { color: '#d07a24', prop: null, mark: 'splat' },
};

const SIGN_KEYS = Object.keys(SIGNS).sort((a, b) => b.length - a.length);

/** An ability id's sign, or null when it has none (passives and unknown ids). */
export function signOf(id: string | undefined): Sign | null {
  if (!id) return null;
  const key = SIGN_KEYS.find((k) => id.startsWith(k));
  return key ? (SIGNS[key] ?? null) : null;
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
  elves: 'nature',
  dwarves: 'fire',
  sultanate: 'earth',
  coven: 'shadow',
  legion: 'holy',
  orcs: 'blood',
  circus: 'arcane',
  moonbound: 'nature',
  cult: 'fire',
  mirror: 'arcane',
  library: 'arcane',
  hourglass: 'holy',
  dream: 'shadow',
  chess: 'holy',
  bramble: 'nature',
  unlit: 'shadow',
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
  swift_volley: { delivery: 'missile' },
  strangleroot: { school: 'nature', delivery: 'ground' },
  grasping_roots: { school: 'nature', delivery: 'nova' },
  swift_volley_galebow: { delivery: 'missile' },
  dune_dash: { school: 'earth', delivery: 'dash' },
  sand_volley: { school: 'earth', delivery: 'volley' },
  sunflare: { school: 'fire', delivery: 'beam' },
  sand_wall: { school: 'earth', delivery: 'ground' },
  bind_djinn: { school: 'arcane', delivery: 'nova' },
  command: { school: 'arcane', delivery: 'beam' },
  dune_dash_dune_stalker: { school: 'earth', delivery: 'dash' },
  dune_dash_sand_wraith: { school: 'earth', delivery: 'dash' },
  sand_volley_dune_rider: { school: 'earth', delivery: 'volley' },
  sand_volley_horse_lord: { school: 'earth', delivery: 'volley' },
  sunflare_solar_oracle: { school: 'fire', delivery: 'beam' },
  sunflare_high_priestess: { school: 'fire', delivery: 'beam' },
  sand_wall_dune_warden: { school: 'earth', delivery: 'ground' },
  sand_wall_sandstorm_lord: { school: 'earth', delivery: 'ground' },
  bind_djinn_lamp_keeper: { school: 'arcane', delivery: 'nova' },
  bind_djinn_master_of_djinn: { school: 'arcane', delivery: 'nova' },
  command_shadow_vizier: { school: 'arcane', delivery: 'beam' },
  command_vizier_of_night: { school: 'arcane', delivery: 'beam' },
  swift_volley_stormbow: { delivery: 'missile' },
  strangleroot_briar: { school: 'nature', delivery: 'ground' },
  strangleroot_king: { school: 'nature', delivery: 'ground' },
  grasping_roots_elder: { school: 'nature', delivery: 'nova' },
  grasping_roots_world: { school: 'nature', delivery: 'nova' },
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
  overload: { school: 'fire', delivery: 'siege' },
  overload_siege: { school: 'fire', delivery: 'siege' },
  overload_doom: { school: 'fire', delivery: 'siege' },
  rivet: { school: 'earth', delivery: 'guard' },
  rivet_forge: { school: 'earth', delivery: 'guard' },
  rivet_thane: { school: 'earth', delivery: 'guard' },
  short_fuse: { school: 'fire', delivery: 'smite' },
  short_fuse_blast: { school: 'fire', delivery: 'smite' },
  short_fuse_master: { school: 'fire', delivery: 'smite' },
  mist_veil: { school: 'wind' },
  thorn_wall: { school: 'nature' },
  arcane_barrier: { school: 'arcane' },
};

export function spellLook(ability: Pick<AbilityDef, 'id' | 'steps'> | undefined, faction: string): SpellLook {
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
        case 'ailment':
          // A hex has no damage over time of its own (spec 0115).
          if (e.element !== 'hex') dot ??= e.element === 'fire' ? 'burn' : e.element;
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
        (e.type === 'damage' || e.type === 'ailment' || e.type === 'root' || e.type === 'stun')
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
  // The ability's own colour leads (spec 0091); the school's is the fallback for abilities without a sign.
  const sign = signOf(ability?.id);
  const c = sign ? { core: lighten(sign.color, 0.55), glow: sign.color } : SCHOOL_COLORS[school];
  return {
    school,
    delivery,
    core: c.core,
    glow: c.glow,
    area,
    dot,
    ...flags,
    color: c.glow,
    prop: sign?.prop ?? null,
    mark: sign?.mark ?? null,
  };
}

/** A hex colour mixed toward white by `k` (pure, no Three.js). */
export function lighten(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (sh: number): string => {
    const v = (n >> sh) & 255;
    return Math.round(v + (255 - v) * k)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

import {
  describe as describeTemplate,
  type AttackShape,
  type BattleContext,
  type BattleStyle,
  type GameConfig,
  type SiegeStage,
  type SitesDef,
  type Toll,
  type TerrainKind,
  type StatKey,
  type StatMods,
  type Stats,
  type TraitDef,
  type TraitThreshold,
  type UnitDef,
} from '../core';

const LABELS: Record<StatKey, string> = {
  maxHp: 'Health',
  attackDamage: 'Attack damage',
  attackSpeed: 'Attack speed',
  range: 'Range',
  minRange: 'Minimum range',
  armor: 'Armor',
  magicResist: 'Magic resist',
  armorPen: 'Armor penetration',
  magicPen: 'Magic penetration',
  maxMana: 'Max mana',
  startingMana: 'Starting mana',
  moveSpeed: 'Move speed',
  turnSpeed: 'Turn speed',
  damageTakenFromOthers: 'Damage taken from others',
  healingTakenMult: 'Healing received',
  damageTakenMult: 'Damage taken',
  perHexStackPct: 'Attack damage per hex stack on the target',
  hexGuardPct: 'Less damage from a hexed enemy, per stack',
  wallPct: 'Less damage taken per ally next to it',
  wallCap: 'Most allies the shield wall counts',
  vsEngagedPct: 'Damage to an enemy already engaged by an ally',
  damageReductionFlat: 'Damage blocked per hit',
  dodgeChance: 'Dodge chance',
  doubleCastChance: 'Double cast chance',
  manaGainMult: 'Mana gain',
  manaFromDamageMult: 'Mana from damage taken',
  manaRegen: 'Mana per second',
  damagePerCell: 'Attack damage per cell of distance',
  rampAttackSpeed: 'Attack speed per attack on the same target',
  rampCap: 'Most attack speed from attacks in a row',
  duelDodge: 'Dodge chance against a single attacker',
  missChance: 'Chance its attacks miss',
  critChance: 'Critical hit chance',
  critDamage: 'Critical hit damage',
  blockFirstAttacks: 'Attacks blocked from each enemy',
  reflectBlocked: 'Blocked damage sent back',
  damageWhenHurt: 'Attack damage at low health',
  hitsToBreak: 'Attacks to break',
  reachBonus: 'Attack damage at reach',
  adjacentDamageBonus: 'Attack damage up close',
  vsChilledPct: 'Damage to chilled enemies',
  lifeSteal: 'Life steal',
  decayPct: 'Decay per second',
};

export const statLabel = (k: StatKey): string => LABELS[k];

/** A battle style's name on screen: what the unit does for the team. A label, not a trait. */
export const styleLabel: Record<BattleStyle, string> = {
  dps: 'Striker',
  tank: 'Guardian',
  support: 'Mender',
  disabler: 'Binder',
  summoner: 'Conjurer',
};

/** One line on each battle style, shown when you hover its tag. */
export const styleHint: Record<BattleStyle, string> = {
  dps: 'Deals the damage that wins fights.',
  tank: 'Soaks up hits and holds the front line.',
  support: 'Heals, shields or strengthens allies.',
  disabler: 'Stuns, roots, taunts or pushes enemies out of the fight.',
  summoner: 'Calls extra fighters onto the board.',
};

const r1 = (n: number): string => {
  const v = Math.round(n * 10) / 10;
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
};

/** "+12 Attack damage", "+12% Attack speed", "+20% Dodge chance" ... */
export function formatMods(mods: StatMods): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(mods.flat ?? {}) as [StatKey, number][]) {
    if (!v) continue;
    const sign = v > 0 ? '+' : '';
    if (
      k === 'dodgeChance' ||
      k === 'doubleCastChance' ||
      k === 'armorPen' ||
      k === 'magicPen' ||
      k === 'duelDodge' ||
      k === 'missChance' ||
      k === 'critChance' ||
      k === 'critDamage' ||
      k === 'healingTakenMult' ||
      k === 'damageTakenMult' ||
      k === 'damageTakenFromOthers'
    )
      out.push(`${sign}${r1(v * 100)}% ${LABELS[k]}`);
    else if (k === 'manaGainMult' || k === 'manaFromDamageMult')
      out.push(`${sign}${r1(v * 100)}% ${LABELS[k]}`);
    else if (
      k === 'damagePerCell' ||
      k === 'rampAttackSpeed' ||
      k === 'rampCap' ||
      k === 'reflectBlocked' ||
      k === 'damageWhenHurt' ||
      k === 'reachBonus' ||
      k === 'adjacentDamageBonus' ||
      k === 'vsChilledPct' ||
      k === 'lifeSteal' ||
      k === 'decayPct' ||
      k === 'hexGuardPct' ||
      k === 'wallPct' ||
      k === 'vsEngagedPct' ||
      k === 'perHexStackPct'
    )
      out.push(`${sign}${r1(v)}% ${LABELS[k]}`);
    // 0.15 attacks a second is not 0.2.
    else out.push(`${sign}${k === 'attackSpeed' ? Math.round(v * 100) / 100 : r1(v)} ${LABELS[k]}`);
  }
  for (const [k, v] of Object.entries(mods.pct ?? {}) as [StatKey, number][]) {
    if (!v) continue;
    out.push(`${v > 0 ? '+' : ''}${r1(v)}% ${LABELS[k]}`);
  }
  return out;
}

export interface StatLine {
  readonly label: string;
  readonly value: string;
}

/** A hit of `v` with the battle's damage range (spec 0034): "122-150", or just "136" without one. */
function hitRange(v: number, spread: number): string {
  if (spread <= 0) return r1(v);
  return `${Math.round(v * (1 - spread))}-${Math.round(v * (1 + spread))}`;
}

/**
 * Stat rows as the battle uses them: `tempo` is config.battle.attackTempo (fewer, heavier blows), `spread`
 * is config.battle.damageSpread (each hit lands within it either way). `noAttack` leaves out the attack's rows.
 */
export function statLines(s: Stats, tempo = 1, spread = 0, noAttack = false): StatLine[] {
  const lines = allStatLines(s, tempo, spread);
  return noAttack ? lines.filter((l) => !BLOW_STATS.has(l.label)) : lines;
}

/** Stats that only matter to basic attacks: left out for a unit that never makes one (the King, spec 0127). */
const BLOW_STATS: ReadonlySet<string> = new Set([
  'Attack',
  'Attack speed',
  'Range',
  'Minimum range',
  'Crit',
  'Armor pen',
  'Damage per cell',
  'Damage when hurt',
  'Attack speed ramp',
  'Damage at reach',
  'Damage up close',
  'Damage to engaged',
  'Damage per hex',
  'Damage to chilled',
  'Life steal',
]);

/** Whether a unit never makes a basic attack (the King, spec 0127). */
export const neverAttacks = (d: UnitDef): boolean => d.passive?.piece?.noAttack === true;

function allStatLines(s: Stats, tempo: number, spread: number): StatLine[] {
  return [
    { label: 'Health', value: String(Math.round(s.maxHp)) },
    { label: 'Attack', value: hitRange(s.attackDamage / tempo, spread) },
    { label: 'Attack speed', value: `${(s.attackSpeed * tempo).toFixed(2)}/s` },
    { label: 'Range', value: String(s.range) },
    ...(s.minRange ? [{ label: 'Minimum range', value: String(s.minRange) }] : []),
    { label: 'Armor', value: r1(s.armor) },
    ...(s.critChance ? [{ label: 'Crit', value: `${r1(s.critChance * 100)}% ×${r1(s.critDamage)}` }] : []),
    ...(s.magicResist ? [{ label: 'Magic resist', value: r1(s.magicResist) }] : []),
    ...(s.armorPen ? [{ label: 'Armor pen', value: `${r1(s.armorPen * 100)}%` }] : []),
    ...(s.magicPen ? [{ label: 'Magic pen', value: `${r1(s.magicPen * 100)}%` }] : []),
    ...(s.manaRegen ? [{ label: 'Mana regen', value: `${r1(s.manaRegen)}/s` }] : []),
    ...(s.damagePerCell ? [{ label: 'Damage per cell', value: `+${r1(s.damagePerCell)}%` }] : []),
    { label: 'Mana', value: `${r1(Math.min(s.startingMana, s.maxMana))}/${r1(s.maxMana)}` },
    ...(s.dodgeChance ? [{ label: 'Dodge', value: `${r1(s.dodgeChance * 100)}%` }] : []),
    ...(s.duelDodge ? [{ label: 'Dodge one on one', value: `+${r1(s.duelDodge * 100)}%` }] : []),
    ...(s.blockFirstAttacks ? [{ label: 'Blocks from each foe', value: r1(s.blockFirstAttacks) }] : []),
    ...(s.reflectBlocked ? [{ label: 'Sends back', value: `${r1(s.reflectBlocked)}%` }] : []),
    ...(s.damageWhenHurt ? [{ label: 'Damage when hurt', value: `up to +${r1(s.damageWhenHurt)}%` }] : []),
    ...(s.rampAttackSpeed
      ? [{ label: 'Attack speed ramp', value: `+${r1(s.rampAttackSpeed)}% to ${r1(s.rampCap)}%` }]
      : []),
    ...(s.reachBonus ? [{ label: 'Damage at reach', value: `+${r1(s.reachBonus)}%` }] : []),
    ...(s.adjacentDamageBonus ? [{ label: 'Damage up close', value: `+${r1(s.adjacentDamageBonus)}%` }] : []),
    ...(s.hexGuardPct ? [{ label: 'Guard per hex', value: `-${r1(s.hexGuardPct)}%` }] : []),
    ...(s.wallPct ? [{ label: 'Shield wall per ally', value: `-${r1(s.wallPct)}%` }] : []),
    ...(s.vsEngagedPct ? [{ label: 'Damage to engaged', value: `+${r1(s.vsEngagedPct)}%` }] : []),
    ...(s.perHexStackPct ? [{ label: 'Damage per hex', value: `+${r1(s.perHexStackPct)}%` }] : []),
    ...(s.vsChilledPct ? [{ label: 'Damage to chilled', value: `+${r1(s.vsChilledPct)}%` }] : []),
    ...(s.lifeSteal ? [{ label: 'Life steal', value: `${r1(s.lifeSteal)}%` }] : []),
    ...(s.decayPct ? [{ label: 'Decays', value: `${r1(s.decayPct)}%/s` }] : []),
    ...(s.hitsToBreak ? [{ label: 'Breaks after', value: `${r1(s.hitsToBreak)} attacks` }] : []),
    ...(s.damageReductionFlat ? [{ label: 'Blocks per hit', value: r1(s.damageReductionFlat) }] : []),
    ...(s.doubleCastChance ? [{ label: 'Double cast', value: `${r1(s.doubleCastChance * 100)}%` }] : []),
    ...(s.damageTakenFromOthers !== 1
      ? [{ label: 'Damage from others', value: `${r1(s.damageTakenFromOthers * 100)}%` }]
      : []),
    ...(s.healingTakenMult !== 1
      ? [{ label: 'Healing received', value: `${r1(Math.max(0, s.healingTakenMult) * 100)}%` }]
      : []),
    ...(s.damageTakenMult !== 1 ? [{ label: 'Damage taken', value: `${r1(s.damageTakenMult * 100)}%` }] : []),
    ...(s.manaGainMult !== 1 ? [{ label: 'Mana gain', value: `×${s.manaGainMult.toFixed(2)}` }] : []),
  ];
}

export const describeAbility = describeTemplate;

export const stars = (n: number): string => '★'.repeat(n);

/** The kinds of place in the legend's order (also the testing area's places tab, spec 0089). */
export const LEGEND_ORDER = [
  'battle',
  'elite',
  'inn',
  'smithy',
  'siege',
  'bounty',
  'encounter',
  'pit',
  'treasure',
  'hoard',
  'excursion',
  'detour',
  'event',
  'minigame',
  'prisoner',
  'quest',
  'rest',
  'boss',
];

export const nodeLabel: Record<string, string> = {
  battle: 'Battle',
  elite: 'Elite battle',
  pit: 'Fighting Pit',
  event: 'Event',
  rest: 'Rest site',
  treasure: 'Treasure',
  boss: 'Boss',
  inn: 'Inn',
  smithy: 'Smithy',
  quest: 'Quest',
  prisoner: 'Prisoner',
  encounter: 'Encounter',
  bounty: 'Bounty',
  siege: 'Siege',
  minigame: 'Game',
  hoard: 'Hoard',
  excursion: 'Excursion',
  detour: 'Detour',
};

/** What a fight a place started is called (spec 0059), or null for a fight the map names. */
export function placeFightLabel(context: BattleContext | undefined): string | null {
  switch (context) {
    case 'prisoner':
      return "The prisoner's guards";
    case 'encounter':
      return 'Band on the road';
    case 'eventFight':
      return 'Event fight';
    case 'duel':
    case 'eventDuel':
      return 'Duel';
    default:
      return null;
  }
}

/** The three fights of a siege (spec 0104): their names and one line each. */
export const SIEGE_FIGHTS: Record<SiegeStage, { readonly name: string; readonly line: string }> = {
  wall: {
    name: 'The wall',
    line: 'Climb the three ladders one at a time under the towers’ arrows. Your catapult covers you.',
  },
  courtyard: {
    name: 'The courtyard',
    line: 'Inside the walls they come from every side. Melee holds the ring, ranged stand in the middle.',
  },
  keep: {
    name: 'The keep',
    line: 'The lord of the castle and his guards. Melee in front, ranged behind.',
  },
};

/** `[3, 6, 9]` as "3, 6 or 9". */
export function listOr(xs: readonly (number | string)[]): string {
  if (xs.length <= 1) return xs.join('');
  return `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`;
}

/**
 * The scout's report on a kind of place (spec 0064): one or two lines in the scout's voice saying what
 * you do there and what it pays. Counts come from the config, never typed in.
 */
export function scoutLine(type: string, config: GameConfig): string {
  const prize = config.places.siege.prizeGold;
  const tier = config.places.siege.itemTier;
  const lines: Record<string, string> = {
    battle: 'Soldiers on the road. Beat them for their gold; recruits are for hire before the fight.',
    elite: `Veterans, well armed. A hard fight, rich spoils: gold and our pick of ${config.economy.eliteItemChoices} components. Recruits for hire before it.`,
    boss:
      config.run.loss.boss === 'endRun'
        ? 'Their warlord. Win and the act is ours; lose and the run ends here.'
        : 'Their warlord. Win and the act is ours; lose and it costs us health.',
    pit: `A fighting pit. Draft a side against the house and bet ${listOr(config.places.pit.bets)} gold on it, double or nothing, and the fight pays ${config.places.pit.purse.win} gold on a win, ${config.places.pit.purse.loss} on a loss; or wager on two teams of strangers, for ${config.places.minigame.wager.purse.win} gold on top of a won bet and ${config.places.minigame.wager.purse.loss} after a lost one.`,
    event: 'Something odd ahead. We’ll have a choice to make.',
    rest: 'Shelter. We can heal, or train the line.',
    treasure: `An unguarded chest: common, rare, unique or legendary, the better the rarer. We take one of its ${config.places.treasure.choices} items of that rarity, or its gold.`,
    inn: `An inn. Hot meals for ${config.places.inn.meal.price} gold, as many as we like; two hands for hire, a peddler, and room for one more on the field.`,
    smithy: `A smithy. Items for sale, and the smith will reforge ${config.places.smithy.reforges} of ours into others of their kind, or take a made one apart.`,
    quest: 'An errand for one of ours. They’ll meet us at the camp ahead, changed.',
    prisoner: 'A caged fighter. Open the cage and gain a new recruit.',
    encounter: 'A band on the road. Duel, bribe, fight, or win one of them over.',
    bounty: 'A contract on the elite in red rings. Beat it for gold and an item; miss it and we pay.',
    siege: `A castle to storm: up its wall, through its courtyard, into the keep. Take all three for ${prize} gold and a tier ${tier} item or a unit; lose one and we get nothing.`,
    minigame: 'A game of skill or nerve. It costs no blood.',
    hoard:
      'A guarded prize at the end of this detour, unknown until we reach it. Lose a fight on the way and it’s gone.',
    excursion: 'A dead end road to a place of its own. We go in, see what we can, and come back here.',
    detour: `A rough road off the lane, ${config.detours.roughHealth} health to walk. Nobody knows what waits at the end: luck or trouble. It costs no floor.`,
  };
  return lines[type] ?? '';
}

/** What a kind of place can give you, as short chips (spec 0064). */
export const placeGains: Record<string, readonly string[]> = {
  battle: ['Gold', 'Unit'],
  elite: ['Gold', 'Component', 'Unit'],
  boss: ['The act'],
  pit: ['Gold'],
  event: ['A choice'],
  rest: ['Heal or upgrade'],
  treasure: ['Item', 'Gold'],
  inn: ['Health', 'Units', 'Items', 'Board slot'],
  smithy: ['Items', 'Reforged items'],
  quest: ['Changed unit'],
  prisoner: ['Unit'],
  encounter: ['Unit or gold'],
  bounty: ['Gold', 'Item'],
  siege: ['Gold', 'Item or unit'],
  minigame: ['Prize'],
  hoard: ['Prize'],
  excursion: ['Extra places', 'Lord’s item'],
  detour: ['Maybe gold, an item or a unit'],
};

/** What a kind of place can cost you, as short chips (spec 0064); a kind with none costs nothing. */
export function placeRisks(type: string, config: GameConfig): readonly string[] {
  const risks: Record<string, readonly string[]> = {
    battle: ['Health'],
    elite: ['More health'],
    boss: [config.run.loss.boss === 'endRun' ? 'The run' : 'Health'],
    pit: ['Your bet'],
    event: ['Maybe health or gold'],
    inn: ['Gold'],
    smithy: ['Gold'],
    quest: ['A unit, for a while'],
    prisoner: ['Gold or a fight'],
    encounter: ['Maybe health'],
    bounty: ['Gold if you miss'],
    siege: ['Health'],
    hoard: ['A guarded path'],
    excursion: ['Health in its fights'],
    detour: ['The rough road', 'Maybe gold, health or an item'],
  };
  return risks[type] ?? [];
}

/** A hoard's prize line on the map card (spec 0107): hidden until you arrive, or lost after a defeat. */
export function prizeLabel(lost: boolean): string {
  return lost ? 'lost, a fight on this detour went wrong' : 'hidden until you get there';
}

/** "10 health": the price of a toll road (spec 0059). */
export function tollLabel(t: Toll): string {
  return `${t.amount} health`;
}

/** "=3" for exact thresholds, "3+" otherwise. */
export function thresholdLabel(th: TraitThreshold): string {
  return th.match === 'exactly' ? `=${th.count}` : `${th.count}+`;
}

/** Plain-words activation rule for a trait, e.g. "Exactly 3", "Even counts only", "4+ or 9+". */
export function activationRule(t: TraitDef): string {
  const ths = t.thresholds;
  const allExact = ths.every((th) => th.match === 'exactly');
  if (allExact && ths.length === 1) return `Exactly ${ths[0]?.count}`;
  if (allExact && ths.length > 1 && ths.every((th) => th.count % 2 === 0)) return 'Even counts only';
  return ths.map((th) => (th.match === 'exactly' ? `exactly ${th.count}` : `${th.count}+`)).join(', ');
}

/** What each kind of ground does (spec 0036), with its numbers from config. */
export function terrainInfo(
  t: GameConfig['terrain'],
): Record<Exclude<TerrainKind, 'open'>, { name: string; text: string }> {
  return {
    river: { name: 'River', text: 'Nobody can walk or stand in it. Arrows and spells fly over.' },
    bridge: { name: 'Bridge', text: 'The way across the river.' },
    rock: { name: 'Rock', text: 'Blocks walking and standing. Arrows and spells fly over.' },
    forest: {
      name: 'Forest',
      text: `Hides a unit until it attacks or casts; only an enemy right next to it can pick it as a target. ${r1(
        t.forestRangedDodge * 100,
      )}% dodge against ranged attacks.`,
    },
    mud: {
      name: 'Mud',
      text: `Stepping in takes ${r1(t.mudMoveCost)} times as long, and a unit standing in it attacks ${r1(
        t.mudAttackSpeed * 100,
      )}% slower.`,
    },
  };
}

/**
 * How its basic attack lands, for a unit with a shaped attack, a minimum range (spec 0045) or a damage
 * type other than physical (spec 0054), built from
 * its data (no typed numbers); null for an ordinary single hit.
 */
export function attackNote(
  shape: AttackShape | undefined,
  minRange: number,
  damageType: 'physical' | 'magic' | 'true' = 'physical',
): string | null {
  const parts: string[] = [];
  // Spec 0054: magic attacks meet magic resist, pure ones nothing at all.
  if (damageType === 'magic')
    parts.push('Attacks deal magic damage, reduced by magic resist instead of armor.');
  if (damageType === 'true') parts.push('Attacks deal pure damage: no armor or magic resist reduces it.');
  if (shape?.kind === 'line')
    parts.push("Each shot flies through every enemy in a line, on to the board's edge.");
  if (shape?.kind === 'splash') {
    const cells = shape.radius === 1 ? 'cell' : 'cells';
    parts.push(
      shape.delaySec !== undefined
        ? `Each shot falls on its target and every enemy within ${shape.radius} ${cells}, marked on the ground ${r1(shape.delaySec)}s before it lands.`
        : `Each shot hits its target and every enemy within ${shape.radius} ${cells}.`,
    );
    if (shape.edgePct !== undefined && shape.radius >= 2)
      parts.push(`Enemies at the edge, ${shape.radius} cells out, take ${shape.edgePct}% of it.`);
  }
  if (minRange > 1)
    parts.push(`It fires at an enemy closer than ${minRange} cells only when none is farther.`);
  return parts.length > 0 ? parts.join(' ') : null;
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];

/** The lord's prize line on a gate (spec 0071), its tier step from `lordTierBonus`. */
export function sitePrize(sites: SitesDef | undefined): string {
  if (!sites) return '';
  const n = sites.lordTierBonus;
  return sites.prizeText.replace('{tier}', WORDS[n] ?? String(n));
}

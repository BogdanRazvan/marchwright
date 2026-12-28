/**
 * What the unit panel says about each effect on a unit: its name, whether it helps or hurts, and what it does.
 * Numbers come from the fight and the config, never from here.
 */
import type { EffectOn, GameConfig, StatKey, StatMods, StatusId } from '../core';
import { formatMods } from './format';

interface EffectText {
  readonly name: string;
  readonly good: boolean;
  /** What it does beyond the stats it changes. */
  readonly does?: string;
}

/** Effects whose id says too little, or that do more than change stats. */
export const EFFECT_TEXT: Readonly<Record<StatusId, EffectText>> = {
  // Crowd control.
  stun: { name: 'Stunned', good: false, does: 'Cannot move, attack or cast.' },
  root: { name: 'Rooted', good: false, does: 'Cannot move. It can still attack what it reaches.' },
  silence: { name: 'Silenced', good: false, does: 'Cannot cast its skill.' },
  taunt: { name: 'Taunted', good: false, does: 'Must attack the one who taunted it.' },
  asleep: { name: 'Asleep', good: false, does: 'Cannot move, attack or cast until it wakes.' },
  charmed: { name: 'Turned', good: false, does: 'Fights for the other side.' },
  lifted: { name: 'Caught', good: true, does: 'Held up by an ally: nothing can hurt it, and it cannot act.' },
  down: { name: 'Fallen apart', good: false, does: 'Rises again unless enemies break it first.' },
  tied: { name: 'Tied', good: false, does: 'Bound to another unit by a briar: moving away hurts it.' },
  soul_chain: { name: 'Chained', good: false, does: 'Shares the damage taken by others on the same chain.' },
  duel: { name: 'Duel', good: true, does: 'Fights one enemy alone until the duel ends.' },
  bomb: { name: 'Bomb', good: false, does: 'Carries a bomb that explodes when the time is up.' },
  held_time: { name: 'Held time', good: false, does: 'Damage waits, then lands all at once at the end.' },
  hushed: { name: 'Hushed', good: false, does: 'Stands next to one of Hesh’s chosen: gains less mana.' },
  indebted: { name: 'In debt', good: true, does: 'Damage taken now is only owed, and comes due later.' },
  // Ailments: the panel adds what the stacks do.
  fire: { name: 'Burning', good: false },
  poison: { name: 'Poisoned', good: false },
  bleed: { name: 'Bleeding', good: false, does: 'Hurts more while it moves.' },
  frost: { name: 'Frost', good: false },
  hex: { name: 'Hexed', good: false },
  // Protection and tricks.
  stealth: { name: 'Hidden', good: true, does: 'Enemies cannot pick it as a target until it attacks.' },
  block: { name: 'Blocking', good: true, does: 'The next attack on it does nothing.' },
  mirror: { name: 'Mirror', good: true, does: 'Sends the next enemy skill back at its caster.' },
  ward: { name: 'Death ward', good: true, does: 'The next killing blow leaves it alive.' },
  untouchable: { name: 'Last stand', good: true, does: 'Nothing can hurt it.' },
  ethereal: { name: 'Untouchable', good: true, does: 'Enemies cannot hit it.' },
  tunnel: { name: 'Underground', good: true, does: 'Digs toward an enemy. Nothing can hurt it.' },
  swallow: { name: 'Open maw', good: true, does: 'Swallows the next skill an enemy casts near it.' },
  wide_awake: { name: 'Wide awake', good: true, does: 'Cannot be stunned, rooted or put to sleep.' },
  twin_light: { name: 'Twin light', good: true, does: 'Shares its healing with a linked ally.' },
  rewind: { name: 'Rewound', good: true, does: 'Went back to where and how it was a moment ago.' },
  wall: { name: 'Shield wall', good: true, does: 'Takes less damage for each ally next to it.' },
  remedy: { name: 'Remedy', good: true },
  last_rites: { name: 'Last rites', good: true },
  // Changed shape or standing.
  wolf: { name: 'Wolf form', good: true, does: 'Turned into a wolf: fights up close, with a new skill.' },
  promoted: { name: 'Promoted', good: true, does: 'Became a queen for the rest of the fight.' },
  dream: { name: 'In the Dream', good: true, does: 'Awake enemies cannot pick it while an enemy sleeps.' },
  checkmate: { name: 'Checkmate', good: false, does: 'Lost health and attack damage when its royal fell.' },
  mimic: { name: 'Copied strength', good: true, does: 'Wears the look and the strength of another unit.' },
  copied_out: { name: 'Copied', good: false, does: 'Lost strength to the one who copied it.' },
  rewritten: { name: 'Rewritten', good: false, does: 'Its attack damage and armor traded places.' },
  stolen_strength: { name: 'Stolen strength', good: true, does: 'Taken from an enemy.' },
  applause: { name: 'Applause', good: true, does: 'When it is full, the whole troupe fills its mana.' },
  encore: { name: 'Encore', good: true, does: 'The applause filled its mana.' },
  // Attacks that do more.
  steady_aim: { name: 'Steady aim', good: true, does: 'Its next attack deals extra damage.' },
  called: { name: 'Called to arms', good: true, does: 'Its next attack that hits deals much more damage.' },
  spellblade: { name: 'Spellblade', good: true, does: 'Its next attacks deal extra magic damage.' },
  flurry: { name: 'Flurry', good: true, does: 'Repeated attacks on one target stun it.' },
  searing_faith: { name: 'Searing faith', good: true, does: 'Its attacks burn.' },
  kindled: { name: 'Kindled', good: true, does: 'Its attacks burn.' },
  blood_feast: { name: 'Blood feast', good: true, does: 'Its attacks heal it.' },
  horde_charge: { name: 'Horde charge', good: true, does: 'Its next attack knocks the target back.' },
  alphas_roar: { name: "Alpha's roar", good: true, does: 'Its next attacks deal extra damage and heal it.' },
  order_to_strike: { name: 'Ordered to strike', good: true, does: 'Attacks once more at once.' },
  rime_hide: { name: 'Rime hide', good: true, does: 'Melee attackers get frost.' },
  bloodlust: { name: 'Rage', good: true },
  bloodlust_full: { name: 'Full rage', good: true },
  royal_fork: { name: 'Royal fork', good: true, does: 'Its next Fork also stuns.' },
  wide_thicket: {
    name: 'Wide thicket',
    good: true,
    does: 'Its thorns reach farther for the rest of the fight.',
  },
  champion: { name: 'Champion', good: true, does: 'Its royal just filled its mana.' },
  last_light: {
    name: 'Last light',
    good: true,
    does: 'Attacks on its protector also hurt enemies next to it.',
  },
  // Marks on an enemy.
  grave_mark: { name: 'Grave mark', good: false, does: 'If it dies, it rises for the other side.' },
  prey: { name: 'Prey', good: false, does: 'The Amberwood hunts it: their attacks hurt it more.' },
  gorged: { name: 'Bitten', good: false, does: 'If it dies now, the biter grows stronger.' },
  scorched: { name: 'Scorched', good: false, does: 'Its own healing over time has stopped.' },
  entangled: { name: 'Entangled', good: false, does: 'Attacks on it add more poison.' },
  lodged_shard: {
    name: 'Glass shards',
    good: false,
    does: 'They fly out when they are called back or it dies.',
  },
  dao_curse: { name: 'Cursed', good: false, does: 'When its attack misses, it cannot move for a moment.' },
  withered: { name: 'Withered', good: false, does: 'If it dies, this moves to its nearest ally.' },
  unlit_candle: { name: 'Candle', good: false, does: 'Hidden enemies can attack it and stay hidden.' },
  unlit_smoke: { name: 'Smoke', good: false },
  unlit_cut_off: { name: 'Cut off', good: false, does: 'Healing meant for it goes to the one who cut it.' },
};

/** Stats where less is better. */
const LESS_IS_BETTER = new Set<StatKey>([
  'damageTakenFromOthers',
  'damageTakenMult',
  'decayPct',
  'maxMana',
  'minRange',
  'missChance',
]);

/** Whether stat changes help more than they hurt. */
function helps(mods: StatMods | undefined): boolean {
  let score = 0;
  for (const part of [mods?.flat, mods?.pct])
    for (const [k, v] of Object.entries(part ?? {}) as [StatKey, number][])
      score += Math.sign(v) * (LESS_IS_BETTER.has(k) ? -1 : 1);
  return score >= 0;
}

/** "squire_ward" reads "Squire ward". */
const plainName = (id: string): string => (id.charAt(0).toUpperCase() + id.slice(1)).replace(/_/g, ' ');

export interface EffectView {
  readonly name: string;
  readonly good: boolean;
  /** What it does, one short piece each. Never empty. */
  readonly lines: readonly string[];
}

const AILMENTS = ['fire', 'frost', 'poison', 'bleed', 'hex'] as const;
const AILMENT_WORD = { fire: 'burn', frost: 'frost', poison: 'poison', bleed: 'bleed', hex: 'hex' } as const;

/** What an effect is called and does, in words a player who never saw its caster understands. `hexMult`: how strong
 * the other team's trait makes a hex (`perStackMult`). */
export function effectView(e: EffectOn, config: GameConfig, hexMult = 1): EffectView {
  const text = EFFECT_TEXT[e.id];
  const lines: string[] = [];
  const el = AILMENTS.find((a) => a === e.id);
  if (el) {
    const per = config.ailments[el].perStack;
    const k = el === 'hex' ? hexMult : 1;
    if (e.damagePerSec) lines.push(`${Math.round(e.damagePerSec)} ${AILMENT_WORD[el]}/s`);
    lines.push(
      ...formatMods({
        pct: { attackSpeed: per.attackSpeed * e.count, moveSpeed: per.moveSpeed * e.count },
        flat: {
          healingTakenMult: ((per.healingTakenPct ?? 0) * e.count * k) / 100,
          damageTakenMult: ((per.damageTakenPct ?? 0) * e.count * k) / 100,
        },
      }),
    );
  }
  if (e.healPerSec) lines.push(`Heals ${Math.round(e.healPerSec)} a second`);
  if (e.stats) lines.push(...formatMods(e.stats));
  if (text?.does) lines.push(text.does);
  if (lines.length === 0) lines.push('A mark: it changes nothing by itself.');
  const good = text?.good ?? helps(e.stats);
  return { name: text?.name ?? plainName(e.id), good, lines };
}

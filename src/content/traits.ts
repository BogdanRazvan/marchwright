import type { TraitDef, TraitThreshold } from '../core/defs';
import risenGuard from './characters/barrow/risen_guard';
import { gods } from './gods';
import type { Effect, TargetSelector, TriggeredEffect } from '../core/effects/types';
import type { StatMods } from '../core/stats';

/**
 * The traits (spec 0030): every unit counts toward its faction (templars, the Eastern Dynasty, the Northmen) and its
 * class (vanguard, blade, mystic, herald, marksman), and each counts distinct lines on the board (spec 0032). Most bonuses
 * go to the whole team (the Northmen, spec 0033, chill with every attack); a deep trait may give its own units more (`memberStats`, `memberTriggers`).
 * Power per slot is budgeted with `npm run factions` (see .agents/skills/faction-builder).
 */

const tier = (t: TraitThreshold): TraitThreshold => t;

/**
 * The Northmen's chill (spec 0033, 0055): each basic attack adds one frost stack; higher tiers only
 * raise each stack's damage.
 */
/** Northmen frost (spec 0138): damage a second by the attacker's stars, so it keeps up with health. */
const chill = (dps: readonly [number, number, number]): TriggeredEffect => ({
  trigger: 'onAttackHit',
  steps: [
    { target: { kind: 'eventTarget' }, effects: [{ type: 'ailment', element: 'frost', dps: { flat: dps } }] },
  ],
});
/**
 * Bloodlust (spec 0117): on every death, ally or enemy, each orc adds `stacks` rage stacks to itself, up
 * to `cap`; `atCap` stats join while it is full.
 */
export const RAGE = { attackDamage: 10, attackSpeed: 6 } as const;
/** One rage stack (spec 0117), capped at `cap`; units that grant rage use it too. */
export const rage = (cap: number, atCap?: StatMods, stacks = 1): Effect => ({
  type: 'buff',
  buff: {
    id: 'bloodlust',
    stats: { pct: { attackDamage: RAGE.attackDamage, attackSpeed: RAGE.attackSpeed } },
    stacking: 'stack' as const,
    ...(stacks > 1 ? { stacks } : {}),
    maxStacks: cap,
    ...(atCap ? { atCap } : {}),
  },
});
const bloodlust = (stacks: number, cap: number, atCap?: StatMods): TriggeredEffect[] =>
  (['onAllyDeath', 'onEnemyDeath'] as const).map((trigger) => ({
    trigger,
    steps: [{ target: { kind: 'self' as const }, effects: [rage(cap, atCap, stacks)] }],
  }));

const CHILL_TEXT =
  'Each basic attack adds [frost:{0.0.0.dps.flat.0} / {0.0.0.dps.flat.1} / {0.0.0.dps.flat.2} frost/s] for [time:{ailment.frost.durationSec}s] from a 1★ / 2★ / 3★ attacker. Up to {ailment.frost.cap} stacks, each slowing attacks {ailment.frost.perStack.attackSpeed}% and movement {ailment.frost.perStack.moveSpeed}%.';

/**
 * Moonrise (spec 0120): every `sec` seconds, once per team, every living Moonbound turns into its wolf form
 * (a wolf already stays one), heals `heal`% of its max HP and attacks `speed`% faster for a moment.
 */
const moonrise = (sec: number, heal: number, speed: number): TriggeredEffect => ({
  trigger: 'onInterval',
  intervalSec: sec,
  teamOnce: true,
  steps: [
    {
      target: { kind: 'all', team: 'allies', faction: 'moonbound' },
      effects: [
        { type: 'transform' },
        { type: 'heal', amount: { pct: { of: 'targetMaxHp', value: heal } } },
        {
          type: 'buff',
          buff: {
            id: 'moonrise',
            durationSec: 4,
            stats: { pct: { attackSpeed: speed } },
            stacking: 'refresh',
          },
        },
      ],
    },
  ],
});
const MOONRISE_TEXT =
  'Every [time:{0.intervalSec}s] the moon rises: every Moonbound still human turns into its wolf, and every Moonbound [heal:heals {0.0.1.amount.pct.value}% of its max HP] and attacks [buff:{0.0.2.buff.stats.pct.attackSpeed}% faster] for [time:{0.0.2.buff.durationSec}s].';

/**
 * The Bramble Pact (spec 0128): a member hit by a basic attack roots its attacker and leaves a bleed stack worth
 * `pct`% of the blow a second.
 */
const brambleThorns = (rootSec: number, pct: number): TriggeredEffect => ({
  trigger: 'onDamaged',
  damageFrom: 'attack',
  steps: [
    {
      target: { kind: 'eventSource' },
      effects: [
        { type: 'root', durationSec: rootSec },
        { type: 'ailment', element: 'bleed', dps: { pct: { of: 'eventDamage', value: pct } } },
      ],
    },
  ],
});
const BRAMBLE_TEXT =
  'An enemy whose basic attack hits a member is rooted for [time:{0.0.0.durationSec}s] and takes [bleed:{0.0.1.perSec}] (of the hit) for [time:{ailment.bleed.durationSec}s].';

/**
 * Call to arms (spec 0169): the called unit's next attack that hits deals `pct`% of its attack damage on top.
 * A dodged or missed attack keeps the call; a new call before it lands is not saved up.
 */
const CALL_PCT = 160;
const callToArms = (target: TargetSelector): TriggeredEffect => ({
  trigger: 'onCast',
  steps: [
    {
      target,
      effects: [
        {
          type: 'buff',
          buff: {
            id: 'called',
            charges: 1,
            stacking: 'refresh',
            triggers: [
              {
                trigger: 'onAttackHit',
                consumesCharge: true,
                steps: [
                  {
                    target: { kind: 'eventTarget' },
                    effects: [
                      {
                        type: 'damage',
                        damageType: 'physical',
                        amount: { pct: { of: 'selfAttackDamage', value: CALL_PCT } },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
});
const CALL_TEXT =
  'Call to arms: each time one of your units casts its skill, your unit with the most attack damage deals {0.0.0.buff.triggers.0.steps.0.effects.0} extra with its next attack that hits.';

/**
 * Barrow Host skeletons: extra health and attack damage by the stars of whoever raised them (spec 0132).
 * Their own stats are fixed, so without this they swamp a 1★ fight and fade in a 3★ one.
 */
const SKELETON_PCT = [60, 210, 530];
/** The guard and the archer crumble alike (`tests/barrow.test.ts`). */
const SKELETON_DECAY = `Skeletons lose [dmg:${risenGuard.abilities.passive?.stats?.flat?.decayPct}% of their max HP] every second.`;

export const traits: Record<string, TraitDef> = {
  templars: {
    id: 'templars',
    kind: 'faction',
    name: 'The Oathbound',
    blurb: 'Plate and faith: they hold the line while the crossbows punch through.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description:
          'All your units, not only Oathbound, gain [buff:+{stats.flat.armor} armor and +{stats.flat.magicResist} magic resist].',
        stats: { flat: { armor: 23, magicResist: 17 } },
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description:
          'All your units, not only Oathbound, gain [buff:+{stats.flat.armor} armor and +{stats.flat.magicResist} magic resist]. Oathbound units have {memberStats.pct.maxHp}% more health and {memberStats.pct.attackDamage}% more attack damage.',
        stats: { flat: { armor: 23, magicResist: 17 } },
        memberStats: { pct: { maxHp: 16, attackDamage: 10 } },
      }),
    ],
  },
  empire: {
    id: 'empire',
    kind: 'faction',
    name: 'Eastern Dynasty',
    blurb: 'Shinobi, monk and samurai: three disciplines, one empire.',
    thresholds: [
      tier({
        count: 3,
        match: 'exactly',
        appliesTo: 'allAllies',
        description:
          'Your units attack {stats.pct.attackSpeed}% faster. Eastern Dynasty units attack {memberStats.pct.attackSpeed}% faster still and dodge {memberStats.flat.dodgeChance%} of attacks.',
        stats: { pct: { attackSpeed: 10 } },
        memberStats: { pct: { attackSpeed: 20 }, flat: { dodgeChance: 0.1 } },
      }),
      // Two full triads: the pact holds again at exactly 6.
      tier({
        count: 6,
        match: 'exactly',
        appliesTo: 'allAllies',
        description:
          'Your units attack {stats.pct.attackSpeed}% faster. Eastern Dynasty units attack {memberStats.pct.attackSpeed}% faster still and dodge {memberStats.flat.dodgeChance%} of attacks.',
        stats: { pct: { attackSpeed: 10 } },
        memberStats: { pct: { attackSpeed: 23 }, flat: { dodgeChance: 0.1 } },
      }),
    ],
  },
  // The Barrow Host (spec 0050): deep, 3+ and 6+. The dead rise.
  barrow: {
    id: 'barrow',
    kind: 'faction',
    name: 'The Barrow Host',
    blurb: 'What falls in the barrow fields does not stay down.',
    thresholds: [
      tier({
        count: 3,
        appliesTo: 'allAllies',
        description: `Unrest: each fight, the first of your units to die rises as a skeleton: a guard if it was melee, an archer if it was ranged. Skeletons from a 1★ / 2★ / 3★ unit have +{rise.skeletonBonusPct.0}% / +{rise.skeletonBonusPct.1}% / +{rise.skeletonBonusPct.2}% health and attack damage. ${SKELETON_DECAY}`,
        rise: { count: 1, guard: 'risen_guard', archer: 'risen_archer', skeletonBonusPct: SKELETON_PCT },
      }),
      tier({
        count: 6,
        appliesTo: 'allAllies',
        description: `Unrest: each fight, the first {rise.count} of your units to die rise as skeletons. Skeletons from a 1★ / 2★ / 3★ unit have +{rise.skeletonBonusPct.0}% / +{rise.skeletonBonusPct.1}% / +{rise.skeletonBonusPct.2}% health and attack damage. ${SKELETON_DECAY}`,
        rise: { count: 4, guard: 'risen_guard', archer: 'risen_archer', skeletonBonusPct: SKELETON_PCT },
      }),
    ],
  },
  northmen: {
    id: 'northmen',
    kind: 'faction',
    name: 'The Frostborn',
    blurb: "The cold doesn't kill you. We do, while you're still shivering.",
    // Parity (spec 0033): only an even count of Northmen holds the warband together. The 4 and 6 tiers
    // can't be measured until the faction has 6 lines (`npm run factions`); they step up from the 2.
    thresholds: [
      tier({
        count: 2,
        match: 'exactly',
        appliesTo: 'allAllies',
        description: CHILL_TEXT,
        triggers: [chill([2, 5, 10])],
      }),
      tier({
        count: 4,
        match: 'exactly',
        appliesTo: 'allAllies',
        description: CHILL_TEXT,
        triggers: [chill([13, 29, 44])],
      }),
      tier({
        count: 6,
        match: 'exactly',
        appliesTo: 'allAllies',
        description: `${CHILL_TEXT} Frostborn have {memberStats.pct.attackDamage}% more attack damage.`,
        triggers: [chill([20, 44, 62])],
        memberStats: { pct: { attackDamage: 20 } },
      }),
    ],
  },
  // The Amberwood (`elves`) hunts as a pack: their attacks mark prey and the whole team brings it down.
  elves: {
    id: 'elves',
    kind: 'faction',
    name: 'The Amberwood',
    blurb: 'They choose one prey, and the whole pack brings it down.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description:
          'Amberwood attacks mark prey for [time:{memberTriggers.0.steps.0.effects.0.buff.durationSec}s]. Your attacks on prey deal {0.0.0} extra.',
        triggers: [
          {
            trigger: 'onAttackHit',
            targetHas: 'prey',
            steps: [
              {
                target: { kind: 'eventTarget' },
                effects: [
                  {
                    type: 'damage',
                    damageType: 'physical',
                    amount: { pct: { of: 'selfAttackDamage', value: 48 } },
                  },
                ],
              },
            ],
          },
        ],
        memberTriggers: [
          {
            trigger: 'onAttackHit',
            steps: [
              {
                target: { kind: 'eventTarget' },
                effects: [{ type: 'buff', buff: { id: 'prey', durationSec: 3, stacking: 'refresh' } }],
              },
            ],
          },
        ],
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description:
          'Amberwood attacks mark prey for [time:{memberTriggers.0.steps.0.effects.0.buff.durationSec}s]. Your attacks on prey deal {0.0.0} extra.',
        triggers: [
          {
            trigger: 'onAttackHit',
            targetHas: 'prey',
            steps: [
              {
                target: { kind: 'eventTarget' },
                effects: [
                  {
                    type: 'damage',
                    damageType: 'physical',
                    amount: { pct: { of: 'selfAttackDamage', value: 118 } },
                  },
                ],
              },
            ],
          },
        ],
        memberTriggers: [
          {
            trigger: 'onAttackHit',
            steps: [
              {
                target: { kind: 'eventTarget' },
                effects: [{ type: 'buff', buff: { id: 'prey', durationSec: 3, stacking: 'refresh' } }],
              },
            ],
          },
        ],
      }),
    ],
  },
  // The Deepforge Dwarves (spec 0112): they bring a cannon.
  dwarves: {
    id: 'dwarves',
    kind: 'faction',
    name: 'Deepforge Dwarves',
    blurb: 'They dig, they hammer and they brought a cannon.',
    thresholds: [
      tier({
        count: 3,
        appliesTo: 'members',
        description:
          'You get a cannon. Drag it anywhere on your half before the battle. It is as strong as your dwarf with the most stars.',
        cannon: { unit: 'dwarf_cannon', starPct: [0, 155, 460] },
      }),
      tier({
        count: 5,
        appliesTo: 'members',
        description:
          'You get a cannon to drag anywhere on your half; it is as strong as your dwarf with the most stars. Each skill a dwarf casts takes [time:{cannon.reloadSec}s] off its reload.',
        cannon: { unit: 'dwarf_cannon', reloadSec: 1.5, starPct: [0, 200, 560] },
      }),
    ],
  },
  // The Sun Sultanate (spec 0114): the desert fights for them.
  sultanate: {
    id: 'sultanate',
    kind: 'faction',
    name: 'Sun Sultanate',
    blurb: 'Out of the sun and the sand: you cannot hit what you cannot see.',
    thresholds: [
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description:
          'Every [time:{0.intervalSec}s] a sandstorm sweeps the enemy: for [time:{0.0.0.buff.durationSec}s], each one [stun:misses {0.0.0.buff.stats.flat.missChance%} of its attacks].',
        triggers: [
          {
            trigger: 'onInterval',
            intervalSec: 5,
            teamOnce: true,
            steps: [
              {
                target: { kind: 'all', team: 'enemies' },
                effects: [
                  {
                    type: 'buff',
                    buff: {
                      id: 'sandstorm',
                      durationSec: 4,
                      stats: { flat: { missChance: 0.64 } },
                      stacking: 'refresh',
                    },
                  },
                ],
              },
            ],
          },
        ],
      }),
    ],
  },
  // The Coven (spec 0115): witches whose spells hex. Only an odd count of witches holds the circle.
  coven: {
    id: 'coven',
    kind: 'faction',
    name: 'The Coven',
    blurb: 'Every spell leaves a curse, and every curse comes due.',
    thresholds: [
      tier({
        count: 1,
        appliesTo: 'members',
        description:
          'Each skill a witch casts puts [hex:{hex.stacksPerCast} hex] on every enemy it reaches: per stack the enemy heals {ailment.hex.perStack.healingTakenPct}% less and takes {ailment.hex.perStack.damageTakenPct}% more damage, up to {ailment.hex.cap} stacks for [time:{ailment.hex.durationSec}s]. With one or two witches the hex is {hex.perStackMult}× as strong.',
        hex: { stacksPerCast: 4, perStackMult: 1.8 },
      }),
      tier({
        count: 3,
        appliesTo: 'members',
        description:
          'Each skill a witch casts puts [hex:{hex.stacksPerCast} hex] on every enemy it reaches: per stack the enemy heals {ailment.hex.perStack.healingTakenPct}% less and takes {ailment.hex.perStack.damageTakenPct}% more damage, up to {ailment.hex.cap} stacks for [time:{ailment.hex.durationSec}s]. At {ailment.hex.cap} the hex bursts for [magic:{hex.burst.maxHpPct}% of its max HP] ({hex.burst.bossMult}× on a boss).',
        hex: { stacksPerCast: 2, burst: { maxHpPct: 24, bossMult: 0.5 } },
      }),
      tier({
        count: 5,
        appliesTo: 'members',
        description:
          'Each skill a witch casts puts [hex:{hex.stacksPerCast} hex] on every enemy it reaches: per stack the enemy heals {ailment.hex.perStack.healingTakenPct}% less and takes {ailment.hex.perStack.damageTakenPct}% more damage, up to {ailment.hex.cap} stacks for [time:{ailment.hex.durationSec}s]. At {ailment.hex.cap} the hex bursts for [magic:{hex.burst.maxHpPct}% of its max HP] ({hex.burst.bossMult}× on a boss) and puts {hex.spread.stacks} stacks on every enemy beside it.',
        hex: { stacksPerCast: 2, burst: { maxHpPct: 18, bossMult: 0.5 }, spread: { stacks: 3, radius: 1 } },
      }),
    ],
  },
  // The Legion (spec 0116): a cohort of exactly four, whose shields lock with whoever stands beside them.
  legion: {
    id: 'legion',
    kind: 'faction',
    name: 'The Legion',
    blurb: 'Shield to shield: the line holds as long as nobody stands alone.',
    thresholds: [
      tier({
        count: 4,
        match: 'exactly',
        appliesTo: 'allAllies',
        description:
          'Shield Wall: your units take {stats.flat.wallPct}% less damage for each ally next to them, up to {stats.flat.wallCap} allies. Legion units take {memberStats.flat.wallPct}% less again for each.',
        stats: { flat: { wallPct: 10, wallCap: 3 } },
        memberStats: { flat: { wallPct: 8 } },
      }),
    ],
  },
  // The Orc Warbands (spec 0117): every death on the field, friend or foe, feeds their rage.
  orcs: {
    id: 'orcs',
    kind: 'faction',
    name: 'Orc Warbands',
    blurb: 'Blood on the ground makes them stronger, whoever it came from.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'members',
        description:
          'Bloodlust: each time any unit dies, every orc gains {triggers.0.steps.0.effects.0.buff.stacks} [buff:rage] stacks: {triggers.0.steps.0.effects.0.buff.stats.pct.attackDamage}% attack damage and {triggers.0.steps.0.effects.0.buff.stats.pct.attackSpeed}% attack speed each, up to {triggers.0.steps.0.effects.0.buff.maxStacks} for the fight.',
        triggers: bloodlust(3, 10),
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description:
          'Bloodlust: each time any unit dies, every orc gains {triggers.0.steps.0.effects.0.buff.stacks} [buff:rage] stacks: {triggers.0.steps.0.effects.0.buff.stats.pct.attackDamage}% attack damage and {triggers.0.steps.0.effects.0.buff.stats.pct.attackSpeed}% attack speed each, up to {triggers.0.steps.0.effects.0.buff.maxStacks}. At full rage, an orc heals {triggers.0.steps.0.effects.0.buff.atCap.flat.lifeSteal}% of the damage its attacks deal.',
        triggers: bloodlust(2, 11, { flat: { lifeSteal: 12 } }),
      }),
    ],
  },
  // The Grand Carnival (spec 0119): every dodge, stun and crit fills the crowd's meter; a full one is an encore.
  circus: {
    id: 'circus',
    kind: 'faction',
    name: 'The Grand Carnival',
    blurb: 'Every trick wins the crowd, and the crowd calls them back for more.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'members',
        description:
          'Applause: each dodge, stun or critical hit by a performer fills the crowd by 1. At {applause.need} every performer gets an encore: a full mana bar. Performers have +{stats.flat.dodgeChance%} dodge chance and +{stats.flat.critChance%} crit chance.',
        applause: { need: 20 },
        stats: { flat: { dodgeChance: 0.23, critChance: 0.23 } },
      }),
      tier({
        count: 5,
        appliesTo: 'members',
        description:
          'Applause: each dodge, stun or critical hit by a performer fills the crowd by 1. At {applause.need} every performer gets an encore: a full mana bar. Performers have +{stats.flat.dodgeChance%} dodge chance and +{stats.flat.critChance%} crit chance.',
        applause: { need: 17 },
        stats: { flat: { dodgeChance: 0.23, critChance: 0.23 } },
      }),
    ],
  },
  // The Moonbound (spec 0120): every so often the moon rises and the whole pack turns.
  moonbound: {
    id: 'moonbound',
    kind: 'faction',
    name: 'The Moonbound',
    blurb: 'When the moon comes up, nobody stays human for long.',
    thresholds: [
      tier({
        count: 3,
        appliesTo: 'members',
        description: MOONRISE_TEXT,
        triggers: [moonrise(7, 19, 42)],
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description: MOONRISE_TEXT,
        triggers: [moonrise(7, 19, 45)],
      }),
    ],
  },
  // The Dragon Cult (spec 0122): feed the egg.
  cult: {
    id: 'cult',
    kind: 'faction',
    name: 'The Dragon Cult',
    blurb: 'Feed the egg. Everything else is just waiting.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'members',
        description:
          'A dragon egg stands in the middle of your back row. Each skill a cultist casts gives it {egg.feed} mana; when its mana is full, it hatches into a Dragon Whelp, as strong as your cultist with the most stars. After that, the mana goes to the dragon. If enemies break the egg first, it never hatches.',
        egg: { unit: 'dragon_egg', hatch: 'dragon_whelp', feed: 16, starPct: [0, 155, 360] },
      }),
      tier({
        count: 4,
        appliesTo: 'members',
        description:
          'A dragon egg stands in the middle of your back row. Each skill a cultist casts gives it {egg.feed} mana; when its mana is full, it hatches into a Drake, as strong as your cultist with the most stars. After that, the mana goes to the dragon. If enemies break the egg first, it never hatches.',
        egg: { unit: 'dragon_egg', hatch: 'drake', feed: 13, starPct: [0, 55, 185] },
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description:
          'A dragon egg stands in the middle of your back row. Each skill a cultist casts gives it {egg.feed} mana; when its mana is full, it hatches into a Great Dragon, as strong as your cultist with the most stars. After that, the mana goes to the dragon. If enemies break the egg first, it never hatches.',
        egg: { unit: 'dragon_egg', hatch: 'great_dragon', feed: 10, starPct: [0, 55, 185] },
      }),
    ],
  },
  // The Mirror Order (spec 0123): the first spell that hits each member comes back.
  mirror: {
    id: 'mirror',
    kind: 'faction',
    name: 'The Mirror Order',
    blurb: 'Whatever you cast at us, you cast at yourself.',
    thresholds: [
      tier({
        count: 3,
        appliesTo: 'members',
        description:
          'Each member starts the fight with {mirror.charges} mirrors: each sends the next enemy skill that hits it back at the caster, at {mirror.pct}% of its damage. Members have {memberStats.pct.maxHp}% more health and attack damage.',
        mirror: { charges: 4, pct: 115 },
        memberStats: { pct: { maxHp: 13, attackDamage: 13 } },
      }),
      tier({
        count: 5,
        appliesTo: 'members',
        description:
          'Each member starts the fight with {mirror.charges} mirrors that send enemy skills back at {mirror.pct}% of their damage. Members have {memberStats.pct.maxHp}% more health and attack damage. Each member also copies the last skill an enemy cast and uses it as its next cast.',
        mirror: { charges: 4, pct: 115, copy: true },
        memberStats: { pct: { maxHp: 14, attackDamage: 14 } },
      }),
    ],
  },
  // The Living Library (spec 0124): every spell is written down somewhere, and they have the book.
  library: {
    id: 'library',
    kind: 'faction',
    name: 'The Living Library',
    blurb: 'Every spell is written down somewhere. They have the book.',
    thresholds: [
      tier({
        count: 3,
        appliesTo: 'members',
        description:
          'When a member’s skill lands on an enemy, it copies that enemy’s skill as a page: the next member to cast casts the page too, at {ink.pagePct}% strength. Members have {memberStats.pct.maxHp}% more health and attack damage.',
        ink: { pages: true, pagePct: 60 },
        memberStats: { pct: { maxHp: 8, attackDamage: 8 } },
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description:
          'Members copy enemy skills as pages, which the next member casts at {ink.pagePct}% strength. Members have {memberStats.pct.maxHp}% more health and attack damage.',
        ink: { pages: true, pagePct: 80 },
        memberStats: { pct: { maxHp: 8, attackDamage: 8 } },
      }),
    ],
  },
  // The Hourglass Monks (spec 0125): you killed them three seconds ago. Try again.
  hourglass: {
    id: 'hourglass',
    kind: 'faction',
    name: 'The Hourglass Monks',
    blurb: 'You killed them three seconds ago. Try again.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'members',
        description:
          'Once a fight, when a member would die, every member goes back [time:{rewind.sec}s]: to where it stood, with the mana and the health it had then.',
        rewind: { sec: 3 },
      }),
      tier({
        count: 4,
        appliesTo: 'members',
        description:
          'Once a fight, when a member would die, every member goes back [time:{rewind.sec}s]: to where it stood, with the mana and the health it had then. Members have {memberStats.pct.maxHp}% more health and attack damage.',
        rewind: { sec: 4 },
        memberStats: { pct: { maxHp: 2, attackDamage: 2 } },
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description:
          'Once a fight, when a member would die, every member goes back [time:{rewind.sec}s], and every enemy loses the mana it gained since. Members have {memberStats.pct.maxHp}% more health and attack damage.',
        rewind: { sec: 8, enemyMana: true },
        memberStats: { pct: { maxHp: 5, attackDamage: 5 } },
      }),
    ],
  },
  // The Chess Court (spec 0127): the board was theirs before it was a battlefield.
  chess: {
    id: 'chess',
    kind: 'faction',
    name: 'The Chess Court',
    blurb: 'The board was theirs before it was a battlefield.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'members',
        description:
          'Members move as their pieces: a knight leaps in an L, bishops, rooks and queens slide any distance in the time of one step. Their first hit, the first after each move and every third hit capture: {chess.capturePct}% more damage.',
        chess: { capturePct: 163 },
      }),
      tier({
        count: 4,
        appliesTo: 'members',
        description:
          'Members move as their pieces. Their first hit, the first after each move and every third hit capture: {chess.capturePct}% more damage, and a stun for [time:{chess.checkStunSec}s].',
        chess: { capturePct: 168, checkStunSec: 0.35 },
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description:
          'Members move as their pieces; a capture deals {chess.capturePct}% more and stuns for [time:{chess.checkStunSec}s]. Members have {chess.royalPct}% more health and attack damage until their last king falls.',
        chess: { capturePct: 168, checkStunSec: 0.35, royalPct: 3 },
        memberStats: { pct: { maxHp: 3, attackDamage: 3 } },
      }),
    ],
  },
  // The Dreamwalkers (spec 0126): half the battle happens where you cannot see it.
  dream: {
    id: 'dream',
    kind: 'faction',
    name: 'The Dreamwalkers',
    blurb: 'Half the battle happens where you cannot see it.',
    thresholds: [
      tier({
        count: 3,
        appliesTo: 'members',
        description:
          'The enemy with the most attack damage starts asleep for [time:{dream.openSleepSec}s]. While an enemy sleeps, members are in the Dream: no waking enemy can pick them, they only pick sleepers, and deal {dream.vsSleepersPct}% more to them.',
        dream: { openSleepSec: 3.5, openCount: 1, vsSleepersPct: 46 },
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description:
          'The {dream.openCount} enemies with the most attack damage start asleep for [time:{dream.openSleepSec}s]. In the Dream members deal {dream.vsSleepersPct}% more to sleepers, and a sleeper they hit wakes stunned for [time:{dream.wakeStunSec}s].',
        dream: { openSleepSec: 3.5, openCount: 2, wakeStunSec: 0.25, vsSleepersPct: 46 },
      }),
    ],
  },
  // The Bramble Pact (spec 0128): cut us and the cuts stay.
  bramble: {
    id: 'bramble',
    kind: 'faction',
    name: 'The Bramble Pact',
    blurb: 'Cut us and the cuts stay.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'members',
        description: BRAMBLE_TEXT,
        triggers: [brambleThorns(1.4, 15)],
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description: BRAMBLE_TEXT,
        triggers: [brambleThorns(1.5, 16)],
      }),
    ],
  },
  // The Unlit (spec 0129): every so often the lamps go out, and the ones hidden strike hardest.
  unlit: {
    id: 'unlit',
    kind: 'faction',
    name: 'The Unlit',
    blurb: 'You cannot hit what the lamp never finds.',
    thresholds: [
      tier({
        count: 3,
        match: 'exactly',
        appliesTo: 'members',
        description:
          'Every [time:{0.intervalSec}s] all members slip out of sight for [time:{0.0.0.durationSec}s]. An attack made from stealth deals {veil.strikePct}% more damage.',
        triggers: [
          {
            trigger: 'onInterval',
            intervalSec: 2.5,
            teamOnce: true,
            steps: [
              {
                target: { kind: 'all', team: 'allies', faction: 'unlit' },
                effects: [{ type: 'stealth', durationSec: 2.5 }],
              },
            ],
          },
        ],
        veil: { strikePct: 75 },
      }),
    ],
  },
  vanguard: {
    id: 'vanguard',
    kind: 'class',
    name: 'Vanguard',
    blurb: 'The front line: they take the first blows so the rest can work.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description: 'When combat begins, your units gain a shield of {0.0.0}.',
        triggers: [
          {
            trigger: 'onBattleStart',
            oncePerBattle: true,
            steps: [
              {
                target: { kind: 'self' },
                effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 16 } } }],
              },
            ],
          },
        ],
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description:
          'When combat begins, your units gain a shield of {0.0.0}; Vanguards gain {memberTriggers.0.steps.0.effects.0} more.',
        triggers: [
          {
            trigger: 'onBattleStart',
            oncePerBattle: true,
            steps: [
              {
                target: { kind: 'self' },
                effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 18 } } }],
              },
            ],
          },
        ],
        memberTriggers: [
          {
            trigger: 'onBattleStart',
            oncePerBattle: true,
            steps: [
              {
                target: { kind: 'self' },
                effects: [{ type: 'shield', whole: true, amount: { pct: { of: 'selfMaxHp', value: 18 } } }],
              },
            ],
          },
        ],
      }),
    ],
  },
  blade: {
    id: 'blade',
    kind: 'class',
    name: 'Blade',
    blurb: 'Steel up close: quick hands that strike twice before the foe recovers.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description: 'Your units have a {0.chance%} chance to strike again with each attack.',
        triggers: [
          {
            trigger: 'onAttack',
            chance: 0.25,
            steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'extraAttack' }] }],
          },
        ],
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description:
          'Your units have a {0.chance%} chance to strike again with each attack; Blades roll a second {memberTriggers.0.chance%} chance.',
        triggers: [
          {
            trigger: 'onAttack',
            chance: 0.3,
            steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'extraAttack' }] }],
          },
        ],
        memberTriggers: [
          {
            trigger: 'onAttack',
            chance: 0.45,
            steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'extraAttack' }] }],
          },
        ],
      }),
    ],
  },
  mystic: {
    id: 'mystic',
    kind: 'class',
    name: 'Mystic',
    blurb: 'Talismans, prayers and the Way: spells that turn a fight.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description: 'Your units have a {stats.flat.doubleCastChance%} chance to cast their skill twice.',
        stats: { flat: { doubleCastChance: 0.5 } },
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description:
          'Your units have a {stats.flat.doubleCastChance%} chance to cast their skill twice; Mystics {memberStats.flat.doubleCastChance%} more, and start with {memberStats.flat.startingMana} more mana.',
        stats: { flat: { doubleCastChance: 0.62 } },
        memberStats: { flat: { doubleCastChance: 0.2, startingMana: 13 } },
      }),
    ],
  },
  // Herald (spec 0169): the support casters, split off from Mystic. Casts turn into one big hit; nothing heals.
  herald: {
    id: 'herald',
    kind: 'class',
    name: 'Herald',
    blurb: 'Horns and standards: every spell cast is a signal to strike.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description: CALL_TEXT,
        triggers: [callToArms({ kind: 'strongestAwake', team: 'allies' })],
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description: `${CALL_TEXT} A Herald’s cast also calls every ally within {memberTriggers.0.steps.0.target.radius} cells.`,
        triggers: [callToArms({ kind: 'strongestAwake', team: 'allies' })],
        memberTriggers: [callToArms({ kind: 'area', center: 'self', radius: 2, team: 'allies' })],
      }),
    ],
  },
  marksman: {
    id: 'marksman',
    kind: 'class',
    name: 'Marksman',
    blurb: 'Bows and bolts: the farther the target, the harder it lands.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description:
          'Your units deal {stats.flat.damagePerCell}% more attack damage per cell to their target.',
        stats: { flat: { damagePerCell: 9 } },
      }),
      // Volley (2026-12-13): four Marksmen and one tank lost most fights, every arrow into armor.
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description:
          'Your units deal {stats.flat.damagePerCell}% more attack damage per cell to their target. Volley: Marksmen attack {memberStats.pct.attackSpeed}% faster.',
        stats: { flat: { damagePerCell: 11 } },
        memberStats: { pct: { attackSpeed: 22 } },
      }),
    ],
  },
  // Spec 0173.
  ...gods,
};

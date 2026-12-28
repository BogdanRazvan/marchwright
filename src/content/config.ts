import type { GameConfig } from '../core/config/types';
import { achievements } from './achievements';
import { trials } from './trials';
import { warlords } from './warlords';
import { minigameConfig } from './minigames';

/** Every tunable number that isn't owned by a content entry. */
export const config: GameConfig = {
  trials,
  warlords,
  achievements,
  battle: {
    ticksPerSecond: 20,
    overtimeStartSec: 30,
    overtimeDamageBase: 40,
    overtimeDamageGrowth: 1.3,
    hardCapSec: 120,
    // Spec 0153: act bosses.
    bossDebuffMult: 0.1,
    bossPhasesPct: [66, 33],
    bossFirstUseSec: 3,
    rangeModsAffectMelee: false,
    armorConstant: 100,
    manaPerAttack: 10,
    attackTempo: 0.72,
    shieldOnShieldMult: 0.5,
    meleeWindupSec: 0.35,
    rangedWindupSec: 0.3,
    projectileSecPerCell: 0.07,
    attackRecoverSec: 0.2,
    chargeSpeedMult: 2.2,
    chargeMaxSec: 3,
    castLockSec: 0.4,
    manaPerFullHpTaken: 70,
    oathAbsorbedCap: 4000,
    // Spec 0034: hits land within 10% either way, and crit 5% of the time for 1.5x.
    damageSpread: 0.1,
    defaultStats: {
      // Each character file states its own (degrees per second); 480 turns 180° in 0.375s.
      turnSpeed: 480,
      // Spec 0045: the closest a unit can reach; 0 for everyone but the siege machines.
      minRange: 0,
      damageTakenFromOthers: 1,
      healingTakenMult: 1,
      damageTakenMult: 1,
      perHexStackPct: 0,
      hexGuardPct: 0,
      wallPct: 0,
      wallCap: 0,
      vsEngagedPct: 0,
      startingMana: 0,
      moveSpeed: 1.6,
      damageReductionFlat: 0,
      dodgeChance: 0,
      doubleCastChance: 0,
      manaGainMult: 1,
      manaFromDamageMult: 1,
      magicResist: 0,
      armorPen: 0,
      magicPen: 0,
      manaRegen: 0,
      damagePerCell: 0,
      rampAttackSpeed: 0,
      rampCap: 0,
      duelDodge: 0,
      blockFirstAttacks: 0,
      reflectBlocked: 0,
      damageWhenHurt: 0,
      hitsToBreak: 0,
      reachBonus: 0,
      vsChilledPct: 0,
      lifeSteal: 0,
      decayPct: 0,
      adjacentDamageBonus: 0,
      missChance: 0,
      critChance: 0.05,
      critDamage: 1.5,
    },
  },
  // Stacking ailments (spec 0055). Each stack deals its applier's damage per second.
  ailments: {
    fire: { cap: 5, durationSec: 3, damageType: 'magic', perStack: { attackSpeed: 0, moveSpeed: 0 } },
    frost: {
      cap: 6,
      durationSec: 3,
      damageType: 'magic',
      perStack: { attackSpeed: -5, moveSpeed: -8 },
      chilledAt: 3,
    },
    // Fixed damage (2026-12-28): every stack deals the same, whoever added it.
    poison: {
      cap: 20,
      durationSec: 4,
      dps: 25,
      damageType: 'magic',
      perStack: { attackSpeed: -1, moveSpeed: -3 },
    },
    bleed: {
      cap: 5,
      durationSec: 4,
      damageType: 'physical',
      perStack: { attackSpeed: 0, moveSpeed: 0 },
      movingMult: 2,
    },
    // The Coven's hex (spec 0115): no damage of its own; each stack cuts healing and raises damage taken.
    // 12s, not 5 (spec 0115 assumed 5): a caster's skill comes about every 10s, so a lone witch's hex
    // would fall off before her next cast.
    hex: {
      cap: 6,
      durationSec: 12,
      damageType: 'magic',
      perStack: { attackSpeed: 0, moveSpeed: 0, healingTakenPct: -8, damageTakenPct: 4 },
    },
  },
  terrain: {
    // 0 for now (your call, 2026-12-01): the layouts stay in content, but no map uses them yet.
    chance: 0,
    minFreePerHalf: 16,
    mudMoveCost: 3,
    mudAttackSpeed: 0.15,
    forestRangedDodge: 0.1,
  },
  detours: {
    perAct: [2, 3],
    roughHealth: 6,
    botMinHealth: 60,
  },
  // Spec 0173: two gods a run, each marking 3★ units for gold.
  gods: {
    perRun: 2,
    stars: 3,
    fromAct: 2,
    returnChance: 0.35,
    prices: [15, 25, 35],
    dice: [
      { id: 'full_cup', name: 'Full Cup', text: 'Starts with full mana.', fullMana: true },
      {
        id: 'thick_hide',
        name: 'Thick Hide',
        text: 'Starts with a [shield:shield of {shieldPct}% of its max health].',
        shieldPct: 35,
      },
      {
        id: 'slippery',
        name: 'Slippery',
        text: 'Gains {stats.flat.dodgeChance%} dodge chance.',
        stats: { flat: { dodgeChance: 0.3 } },
      },
      {
        id: 'quick_hands',
        name: 'Quick Hands',
        text: 'Attacks {stats.pct.attackSpeed}% faster.',
        stats: { pct: { attackSpeed: 40 } },
      },
      {
        id: 'bad_news',
        name: 'Bad News',
        text: 'The enemy nearest to it starts [stun:stunned] for [time:{stunSec}s].',
        stunSec: 3,
      },
      {
        id: 'thirteen',
        name: 'Thirteen',
        text: 'Enemies it leaves under {executePct}% health die. Act bosses don’t.',
        executePct: 13,
      },
    ],
  },
  fightEvents: {
    fromFloor: 2,
    chance: 0.22,
    travelerFee: 1,
    travelerBounty: 3,
    storm: { everySec: 5, hitPct: 12 },
    wind: { movePct: 40 },
    rain: { rangedPct: 30 },
  },
  daily: { score: { floor: 10, battle: 5, victory: 200, health: 2 } },
  run: {
    health: 100,
    startingHealth: 100,
    enemyPct: { all: 0, elite: 0, boss: 0 },
    warlordOffers: 3,
    boardSlots: 0,
    unitPct: 0,
    healOnWin: 0,
    interest: { per: 5, max: 0 },
    startingItemTier: 0,
    // Board-wide buffs last this many fights, then wear off (spec 0108, 2026-12-09: permanent was too strong).
    blessingFights: 5,
    // A loss costs the floor base plus perStar for each enemy star still standing (spec 0059 step 1).
    // The base rises from 3 to 10 over the 15 floors of an act. Tuned with `npm run sim` (2026-12-04):
    // the spec's 2 to 8 and 2 per star won 40.8%, up from 29.8% on 3 lives; this wins about the same.
    loss: {
      floorBase: [3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 10],
      actAdd: 2,
      perStar: 3,
      // 2026-12-13: one lost fight cost up to 78 (an elite with its whole line standing); capped, and the
      // elite multiplier down from 1.5, so no single loss decides the run. Enemy budgets rose 10% to hold
      // the win rate.
      cap: 25,
      eliteMult: 1.3,
      goldOnLoss: false,
      boss: 'endRun',
    },
    // No starting picks: the first units are recruited with this (4 gold plus three free picks before). Tuned with `npm run sim`.
    startingGold: 10,
    offerSize: 3,
    teamSize: { start: 3, everyFloors: 3, max: 7 },
    // Gold price of each extra board slot, in order. Two can be bought here; each inn sells one more (spec 0099).
    extraSlotPrices: [6, 10],
    benchSize: 8,
    itemSlots: 3,
    // Spec 0032: each run plays 5 factions (4 while 5 or fewer are unlocked), 22 lines in all, so copies
    // turn up often enough to merge. Enemies keep their act pools. 2026-12-28: 22 lines, was 20, as finished
    // lines leave the offers.
    pool: { counts: { 5: [9, 7, 4, 2], 4: [6, 5, 3, 2] }, fiveFrom: 6, tries: 50 },
  },
  units: {
    mergeCount: 3,
    firstMergeCount: 3,
    maxStars: 4,
    rarities: ['Common', 'Rare', 'Unique', 'Legendary'],
    // Units cost their cost in gold (spec 0037).
    goldPerCost: 1,
    sellRefund: 1,
  },
  economy: {
    battleGold: 4,
    eliteGold: 8,
    eliteItemTier: 1,
    // Spec 0161: more ways to get items.
    eliteItemChoices: 3,
    trophy: { stars: 3, tier: 2, perAct: 2 },
    // 2026-12-24, the user's ask: more items in a run. Every second won battle leaves a common item.
    battleItemEvery: 2,
    battleItemTier: 1,
    // Spec 0153: by act. The last act's boss wins the run instead.
    // 2026-12-26: act 1 pays 35, was 15, when its floors got harder.
    bossGold: [35, 20, 0],
    bossItemTier: [3, 4, 0],
    // Offer weights by rarity [common, rare, unique, legendary] by floor (index 0 = floor 1). The
    // run opens on common and rare only; higher rarities grow likelier as the act goes on. Legendary
    // (the Dao Initiate, spec 0028) is a rare late find: 1% from floor 8, 3% by act 2.
    // 15 floors per act (spec 0059): one row per run floor (45).
    rarityOdds: [
      [88, 12, 0, 0],
      [86, 14, 0, 0],
      [84, 16, 0, 0],
      [77, 23, 0, 0],
      [72, 27, 1, 0],
      [62, 34, 4, 0],
      [58, 36, 6, 0],
      [51, 39, 9, 1],
      [47, 41, 11, 1],
      [40, 43, 16, 1],
      [37, 44, 18, 1],
      [30, 45, 23, 2],
      [26, 45, 27, 2],
      [20, 45, 33, 2],
      [18, 45, 35, 2],
      [17, 45, 36, 2],
      [16, 45, 37, 2],
      [16, 45, 37, 2],
      [15, 45, 38, 2],
      [15, 45, 38, 2],
      [13, 45, 39, 3],
      [13, 45, 39, 3],
      [11, 45, 41, 3],
      [11, 45, 41, 3],
      [10, 45, 42, 3],
      [10, 45, 42, 3],
      [9, 45, 43, 3],
      [9, 45, 43, 3],
      [8, 45, 44, 3],
      [8, 45, 44, 3],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
      [5, 45, 46, 4],
    ],
    recruit: {
      // Extra gold on a win (spec 0037): +2, +3 from floor 15 (every 14 on 15 floor acts, spec 0059). Tuned with `npm run sim` to hold the win rate.
      winGold: { base: 2, everyFloors: 14, max: 3 },
      eliteBonus: 1,
      lossGold: 2,
      // Spec 0098: a second loss in a row (and every one after) pays this much more.
      lossStreakGold: 1,
      offerSize: 5,
      rerollCost: 1,
    },
  },
  rest: { heal: 20, boardBoostPct: { maxHp: 8, attackDamage: 8 } },
  // Places (spec 0059). Step 3: quests, prisoners and encounters.
  places: {
    quest: { offers: 2 },
    // 2026-12-13: paying gold scored below the other choices on most cards (−2.5% win rate pooled); ransoms down a third.
    prisoner: { ransom: [4, 6, 10, 14], guardMult: 1.1, passNeed: 2 },
    encounter: {
      // Paying a band off costs 0.6 of a battle's pay (2026-12-09): less than a win, since it only buys safety.
      // 2026-12-13: 0.6 cost 4.9% of win rate against fighting or leaving; 0.4 of a battle's pay.
      bribeMult: 0.4,
      duelGold: 8,
      duelSizes: [2, 3],
      // 2026-12-13: 1.5 made fighting the band +7.7% win rate over the other roads; 1.2 brings it near even.
      fightMult: 1.2,
      joinNeed: 2,
      woundHpPct: -30,
      woundFloors: 3,
    },
    // Spec 0099: the inn. Tuned with `npm run sim`.
    inn: {
      meal: { heal: 10, price: 3 },
      units: 2,
      components: 2,
      componentPrice: 5,
      items: 1,
      itemPrice: 12,
      // 2026-12-28: 7 was bought by every run (+10 points of runs won), 11 felt too dear to the user (+4).
      slotPrice: 9,
    },
    // Spec 0172: one of your items, for one of these, a tier higher.
    smithy: { choices: 3 },
    // Spec 0106: the chest's rarity (common, rare, unique, legendary), then 3 items of it or its gold pile.
    treasure: { rarityWeights: [55, 30, 12, 3], gold: [5, 10, 18, 30], choices: 3 },
    bounty: { gold: 15, itemTier: 2, forfeit: 8 },
    // Spec 0104: the wall, the courtyard and the keep. Tuned with `npm run sim`.
    // 2026-12-13: cut after the act retune left the courtyard at 64% (target about 80%).
    siege: {
      fightBudget: [0.85, 0.9, 1.0],
      // 2026-12-13: the user lost every floor 9 to 11 courtyard; the first half of act 1 gets a smaller one.
      earlyCourtyard: { untilFloor: 11, budget: 0.7 },
      prizeGold: 30,
      itemTier: 3,
      climbMoveCost: 2,
      ladders: [1, 4, 6],
      busyLadderCost: 4,
      tower: { unit: 'foot_archer', damagePct: 150 },
      catapult: { unit: 'trebuchet', damagePct: 60 },
      lordBonusPct: 70,
    },
    // Spec 0105: the Fighting Pit. The opponent is tuned with `npm run pit`.
    pit: {
      fighters: [6, 8, 10, 12, 14, 16],
      items: [2, 4, 6, 8],
      bets: [3, 6, 9],
      payMult: 2,
      // 2026-12-13: the pit paid only the bet back, about 0 gold a visit, and cost 3.6% of win rate.
      purse: { win: 6, loss: 3 },
      stars: [
        { from: 1, stars: 1 },
        { from: 10, stars: 2 },
      ],
      // Common + rare, rare + unique, unique + legendary: one rolled per visit, weighted by act floor.
      rarityPairs: [
        [1, 2],
        [2, 3],
        [3, 4],
      ],
      pairWeights: [
        { from: 1, weights: [6, 3, 1] },
        { from: 6, weights: [3, 4, 3] },
        { from: 11, weights: [2, 4, 4] },
      ],
      itemTier: [
        { from: 1, tier: 1 },
        { from: 8, tier: 2 },
      ],
      ai: { first: { counterWeight: 0, noise: 0 }, second: { counterWeight: 0, noise: 0 } },
    },
    // Spec 0060: the prize at the end of a risky branch; gold grows with the act floor.
    // Spec 0107: smaller gold, a rare unit, the prize hidden until you arrive, lost with any fight on the way.
    hoard: {
      gold: 8,
      goldPerFloor: 1,
      itemTier: 2,
      itemChoices: 3,
      unitRarity: 2,
      prizeWeights: { gold: 4, item: 3, unit: 2 },
    },
    minigame: minigameConfig,
  },
};

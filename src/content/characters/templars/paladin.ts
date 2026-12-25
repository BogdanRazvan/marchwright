import { defineCharacter } from '../define';

/** The Templar paladin line (spec 0046): a paladin in bright plate, a white cape, a circlet, sword and badge shield. */
export default defineCharacter({
  id: 'paladin',
  name: 'Paladin',
  faction: 'templars',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: true,
  looks: {
    // Bright plate, a white cape and a silver circlet over short dark hair.
    body: 'Knight',
    props: ['1H_Sword', 'Badge_Shield', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_A',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: null,
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#f0e6c8',
    height: 1.05,
    projectile: null,
    feel: { weight: 1.1, impact: '#fff2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2, torso: 1.25, arms: 1.05, bulk: 1.1, hips: 1, hunch: 0 },
      parts: { torso: 'Knight', legs: 'Knight' },
      head: {
        shape: 'square',
        skin: '#e2bc98',
        nose: 'long',
        brow: 0.45,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#4a3626',
        beard: 'stubble',
        headwear: 'circlet',
        headwearColor: '#c8ccd2',
      },
      garb: [
        { piece: 'tabard', color: '#ece6d6' },
        { piece: 'pauldrons', color: '#c8ccd2' },
        { piece: 'belt', color: '#5a3e26' },
      ],
    },
  },
  stats: {
    maxHp: 2740, // health
    armor: 80, // reduces physical damage (basic attacks, bleed)
    magicResist: 45, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 177, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'judgement_paladin',
      name: 'Judgement',
      description:
        'Hits his target for [magic:{0.0.amount.flat}] plus [magic:{0.0.amount.pct.value}% of the damage] he took for allies, and heals the most hurt ally for [heal:{1.0.amount.pct.value}%] of what he dealt.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: { flat: 350, pct: { of: 'absorbed', value: 75 } },
            },
          ],
        },
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', includeSelf: false, hurtOnly: true },
          effects: [{ type: 'heal', amount: { pct: { of: 'previousStepDamage', value: 35 } } }],
        },
      ],
    },
    passive: {
      id: 'martyrs_oath',
      name: "Martyr's Oath",
      role: 'Takes part of every blow aimed at the allies beside him.',
      description:
        'Takes [shield:{oath.share%} of damage] to non-summoned allies next to him. Once a fight, at {oath.lastStand.atPct%} health, becomes [shield:untouchable for {oath.lastStand.durationSec}s], then [heal:heals them {oath.lastStand.healShare%}] of what he took.',
      oath: { share: 0.3, radius: 1, lastStand: { atPct: 0.3, durationSec: 2, healShare: 0.4 } },
    },
  },
  upgrade: ['holy_champion'],
  stars: 2,
  rarity: 'legendary',
});

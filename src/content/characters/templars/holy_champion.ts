import { defineCharacter } from '../define';

/** The Templar paladin line (spec 0046): the Holy Champion, gilded plate, a golden crown, a full white beard, cape and badge shield. */
export default defineCharacter({
  id: 'holy_champion',
  name: 'Holy Champion',
  faction: 'templars',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 20,
  unlocked: true,
  looks: {
    // Gilded plate, a golden crown and a full white beard: the order's champion.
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
    gild: true,
    color: '#f0e6c8',
    height: 1.1,
    projectile: null,
    feel: { weight: 1.2, impact: '#fff2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.05, torso: 1.3, arms: 1.1, bulk: 1.2, hips: 1, hunch: 0 },
      parts: { torso: 'Knight', legs: 'Knight' },
      head: {
        shape: 'broad',
        skin: '#d8b090',
        nose: 'broad',
        brow: 0.6,
        jaw: 'heavy',
        eyes: 'glow',
        hair: 'long',
        hairColor: '#e8e4dc',
        beard: 'full',
        headwear: 'crown',
        headwearColor: '#d9a845',
      },
      garb: [
        { piece: 'tabard', color: '#ece6d6' },
        { piece: 'spikedPauldrons', color: '#d9a845' },
        { piece: 'gorget', color: '#d9a845' },
      ],
    },
  },
  stats: {
    maxHp: 6150, // health
    armor: 110, // reduces physical damage (basic attacks, bleed)
    magicResist: 65, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 290, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'judgement_champion',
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
              amount: { flat: 550, pct: { of: 'absorbed', value: 75 } },
            },
          ],
        },
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', includeSelf: false, hurtOnly: true },
          effects: [{ type: 'heal', amount: { pct: { of: 'previousStepDamage', value: 30 } } }],
        },
      ],
    },
    passive: {
      id: 'martyrs_oath',
      name: "Martyr's Oath",
      role: 'Takes part of every blow aimed at the allies beside him.',
      description:
        'Takes [shield:{oath.share%} of damage] to non-summoned allies next to him. Once, at {oath.lastStand.atPct%} health: [shield:untouchable {oath.lastStand.durationSec}s], [heal:heals them {oath.lastStand.healShare%}] of it and Judgement hits all around him.',
      oath: { share: 0.4, radius: 1, lastStand: { atPct: 0.3, durationSec: 2, healShare: 0.45 } },
      triggers: [
        {
          trigger: 'onStandEnd',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
              effects: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: { flat: 550, pct: { of: 'absorbed', value: 75 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** Templar lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});

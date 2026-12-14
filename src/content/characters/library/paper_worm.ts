import { defineCharacter } from '../define';

/** A Bookworm's worm (spec 0124): a curl of paper that eats enemy buffs. */
export default defineCharacter({
  id: 'paper_worm',
  name: 'Paper Worm',
  faction: 'library',
  styles: ['dps'],
  pool: 'summon',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: [],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Cheer',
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
    hue: 221,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 0.6,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 1.4,
        torso: 1.04,
        arms: 0.85,
        bulk: 0.95,
        hips: 0.9,
        hunch: 0.4,
      },
      head: {
        shape: 'dome',
        skin: '#eadcb4',
        nose: 'none',
        brow: 0,
        jaw: 'none',
        eyes: 'dots',
        hair: 'bald',
      },
      garb: [
        {
          piece: 'scarf',
          color: '#a02a24',
        },
      ],
    },
  },
  stats: {
    maxHp: 380,
    armor: 14,
    magicResist: 14,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 30,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 0,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'worm_idle',
      name: 'Paper Worm',
      headline: 'Eats buffs',
      description: 'Casts nothing.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'gainMana',
              amount: {
                flat: 0,
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'eats_words',
      name: 'Eats Words',
      role: 'Paper eats paper.',
      headline: 'Steals buffs',
      description: 'Each hit eats the buffs on its target: they move to the worm.',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'stealBuffs',
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});

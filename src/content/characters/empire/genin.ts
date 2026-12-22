import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'genin',
  name: 'Genin',
  faction: 'empire',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Sword'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: '1H_Melee_Attack_Slice_Diagonal',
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
    hue: 232,
    accentHue: null,
    tone: 0.45,
    gild: false,
    color: '#c0392b',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 0.8,
      impact: '#ff8a8a',
      debris: 'shadow',
    },
    figure: {
      build: { head: 0.46, legs: 2.3, torso: 1.3, arms: 1.1, bulk: 0.8, hips: 0.8, hunch: 0.2 },
      head: {
        shape: 'long',
        skin: '#b48c64',
        eyes: 'slits',
        mask: 'cloth',
        maskColor: '#1e2236',
        headwear: 'hood',
        headwearColor: '#1e2236',
      },
      garb: [
        { piece: 'scarf', color: '#3a1414' },
        { piece: 'bracers', color: '#2a2a2e' },
      ],
    },
  },
  stats: {
    maxHp: 694, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 71, // per basic attack
    attackSpeed: 0.85, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'vanish',
      name: 'Vanish',
      description:
        'Turns [buff:invisible for up to {0.0}s], dashes to the nearest ranged enemy and attacks it. Hitting an enemy ends the invisibility.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'stealth',
              durationSec: 2,
            },
          ],
        },
        {
          target: {
            kind: 'nearest',
            team: 'enemies',
            ranged: true,
          },
          effects: [
            {
              type: 'dash',
            },
          ],
        },
        {
          target: {
            kind: 'previous',
          },
          effects: [
            {
              type: 'extraAttack',
            },
          ],
        },
      ],
    },
    passive: {
      id: 'first_strike',
      name: 'First Strike',
      role: 'Opens every duel with a heavy blow.',
      description: 'His first hit on each enemy deals an extra [dmg:{0.0.0}].',
      triggers: [
        {
          trigger: 'onAttackHit',
          perUnitLimit: 1,
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 80,
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['chunin'],
  stars: 1,
  rarity: 'common',
});

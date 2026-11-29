import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'mage_frostweaver',
  name: 'Frostweaver',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Wand', 'Spellbook_open'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: 244,
    accentHue: 332,
    tone: 0.82,
    gild: false,
    color: '#8a5cc4',
    height: 1.04,
    projectile: 'orb',
    feel: {
      weight: 0.8,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.52, legs: 2, torso: 1.2, arms: 1, bulk: 0.85, hips: 0.85, hunch: 0.05 },
      parts: { arms: 'Rogue' },
      head: {
        shape: 'round',
        skin: '#a9bccb',
        nose: 'small',
        brow: 0.4,
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#e0e8f0',
      },
      garb: [
        { piece: 'skirt', color: '#2a3a4a' },
        { piece: 'scarf', color: '#9ab0c8' },
      ],
    },
  },
  stats: {
    maxHp: 549, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 39, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'frost_nova',
      name: 'Frost Nova',
      description:
        'Freezes its target and adjacent enemies for {0.0} damage, then {0.1} per second while frost slows them.',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                flat: [150, 255, 473, 878],
                ap: true,
              },
            },
            {
              type: 'dot',
              id: 'frost',
              dps: {
                flat: [20, 34, 63, 117],
                ap: true,
              },
              durationSec: 3,
              damageType: 'magic',
              stats: {
                pct: {
                  attackSpeed: -30,
                  moveSpeed: -55,
                },
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['adept_frostweaver', 'warded_frostweaver'],
  stars: 1,
  rarity: 'rare',
});

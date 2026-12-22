import { defineCharacter } from '../define';

/** What the egg hatches into at the Cult's first tier (spec 0122). */
export default defineCharacter({
  id: 'dragon_whelp',
  name: 'Dragon Whelp',
  faction: 'cult',
  styles: ['dps'],
  pool: 'summon',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Barbarian',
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
    hue: 8,
    accentHue: null,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 0.9,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#ff8040',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.68,
        legs: 1.35,
        torso: 1.1,
        arms: 0.9,
        bulk: 1.0,
        hips: 1.0,
        hunch: 0.45,
      },
      head: {
        shape: 'long',
        skin: '#c8402a',
        nose: 'snout',
        brow: 0.6,
        jaw: 'pointed',
        eyes: 'slits',
        eyeColor: '#ffd040',
        headwear: 'horns',
        headwearColor: '#e6dcc4',
      },
      garb: [
        {
          piece: 'collar',
          color: '#d2a43a',
        },
      ],
    },
  },
  stats: {
    maxHp: 520,
    armor: 24,
    magicResist: 24,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 40,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'flame_bite',
      name: 'Flame Bite',
      description:
        'Bites its target for [magic:{0.0}] and [burn:{0.1.stacks} burns], each {0.1} a second for [time:{0.1.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 200,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 25,
                },
              },
              stacks: 2,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'newborn',
      name: 'Newborn',
      role: 'Hatched to fight.',
      description:
        'Fights for its side but cannot keep it in the battle: once only summons are left, that side has lost.',
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});

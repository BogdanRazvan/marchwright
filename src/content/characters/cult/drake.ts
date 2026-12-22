import { defineCharacter } from '../define';

/** What the egg hatches into at the Cult's second tier (spec 0122). */
export default defineCharacter({
  id: 'drake',
  name: 'Drake',
  faction: 'cult',
  styles: ['dps'],
  pool: 'summon',
  cost: 4,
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
    hue: 6,
    accentHue: null,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 1.25,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#ff8040',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.66,
        legs: 1.5,
        torso: 1.3,
        arms: 1.1,
        bulk: 1.25,
        hips: 1.2,
        hunch: 0.45,
      },
      head: {
        shape: 'long',
        skin: '#a8321f',
        nose: 'snout',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#ffd040',
        ears: 'pointed',
        headwear: 'horns',
        headwearColor: '#e6dcc4',
      },
      garb: [
        {
          piece: 'collar',
          color: '#d2a43a',
        },
        {
          piece: 'spikedPauldrons',
          color: '#4a4542',
        },
      ],
    },
  },
  stats: {
    maxHp: 1250,
    armor: 32,
    magicResist: 32,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 72,
    attackSpeed: 0.75,
    range: 2,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'drake_breath',
      name: 'Fire Breath',
      description:
        'Breathes fire on its target and any enemy up to {1.target.beyond} cells behind it for [magic:{0.0}] and [burn:{0.1.stacks} burns], each {0.1} a second for [time:{0.1.durationSec}s].',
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
                  value: 180,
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
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 3,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 180,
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
      id: 'newborn_drake',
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

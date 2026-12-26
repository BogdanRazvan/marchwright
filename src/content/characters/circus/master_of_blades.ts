import { defineCharacter } from '../define';

/** The top of the Juggler line (spec 0119): three bounces, and a stray knife every third throw. */
export default defineCharacter({
  id: 'master_of_blades',
  name: 'Master of Blades',
  faction: 'circus',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife', 'Knife_Offhand', 'Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: '1H_Ranged_Shoot',
      attack3: 'Spellcast_Shoot',
      cast: 'Throw',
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
    hue: 345,
    accentHue: 40,
    tone: 0.7,
    gild: true,
    color: '#d0345a',
    height: 1.0,
    projectile: 'shuriken',
    feel: {
      weight: 0.75,
      impact: '#ffd27a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 2.0,
        torso: 1.2,
        arms: 1.3,
        bulk: 0.95,
        hips: 0.85,
        hunch: 0.0,
      },
      head: {
        shape: 'gaunt',
        skin: '#d8a47a',
        nose: 'hook',
        eyes: 'slits',
        hair: 'topknot',
        hairColor: '#0e0a08',
        beard: 'goatee',
        headwear: 'circlet',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'bandolier',
          color: '#e0b050',
        },
        {
          piece: 'shoulderCape',
          color: '#d0345a',
        },
        {
          piece: 'bracers',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 2650,
    armor: 28,
    magicResist: 22,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 225,
    attackSpeed: 0.85,
    range: 3,
    maxMana: 70,
    startingMana: 0,
    critChance: 0.25,
  },
  abilities: {
    cast: {
      id: 'knife_cascade_master_of_blades',
      name: 'Knife Cascade',
      description:
        'Throws a knife for [dmg:{0.0}] that bounces to {1.target.count} enemies for [dmg:{1.0.amount.pct.value}%]. A knife that kills bounces once more. Every {0.0.torch.every}rd burns: [burn:{0.0.torch.effect.perSec}] for [time:{0.0.torch.effect.durationSec}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 150 } },
              damageType: 'physical',
              torch: {
                every: 3,
                effect: {
                  type: 'ailment',
                  element: 'fire',
                  dps: { pct: { of: 'selfAttackDamage', value: 10 } },
                },
              },
              again: true,
            },
          ],
        },
        {
          target: { kind: 'nearestTo', origin: 'currentTarget', team: 'enemies', count: 3 },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 100 } },
              damageType: 'physical',
              torch: {
                every: 3,
                effect: {
                  type: 'ailment',
                  element: 'fire',
                  dps: { pct: { of: 'selfAttackDamage', value: 10 } },
                },
              },
              again: true,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'stray_knife',
      name: 'Stray Knife',
      role: 'A knife for the back row now and then.',
      description:
        'Every {0.everyN}rd attack, he also throws a knife at a random enemy for [dmg:{0.0.0}]. A kill bounces once. Every {0.0.0.torch.every}rd knife burns: [burn:{0.0.0.torch.effect.perSec}] for [time:{0.0.0.torch.effect.durationSec}s].',
      triggers: [
        {
          trigger: 'onAttack',
          everyN: 3,
          steps: [
            {
              target: { kind: 'random', team: 'enemies', count: 1 },
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 90 } },
                  damageType: 'physical',
                  torch: {
                    every: 3,
                    effect: {
                      type: 'ailment',
                      element: 'fire',
                      dps: { pct: { of: 'selfAttackDamage', value: 10 } },
                    },
                  },
                  again: true,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});

import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'samanera_monk',
  name: 'Samanera Monk',
  faction: 'empire',
  class: 'vanguard',
  styles: ['tank', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['2H_Staff'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 30,
    accentHue: null,
    tone: 1.15,
    gild: false,
    color: '#c0392b',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 0.9,
      impact: '#ffb347',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.55, legs: 1.9, torso: 1.15, arms: 1, bulk: 0.95, hips: 1, hunch: 0 },
      head: {
        shape: 'gaunt',
        skin: '#cfa98a',
        nose: 'long',
        brow: 0.6,
        eyes: 'dots',
        ears: 'big',
        hair: 'shaved',
        hairColor: '#2a2018',
      },
      garb: [
        { piece: 'robe', color: '#b5651d' },
        { piece: 'beads', color: '#4a2c1a' },
        { piece: 'sash', color: '#8a3a10' },
      ],
    },
  },
  stats: {
    maxHp: 720, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 55, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'flurry',
      name: 'Flurry',
      description:
        'Next {0.0.buff.charges} attacks [buff:+{0.0.buff.stats.pct.attackSpeed}% faster]; all on one enemy: [stun:stun {0.0.buff.triggers.0.steps.0.effects.0}s].',
      headline: 'Fast burst, then stun',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'flurry',
                charges: 3,
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: 100,
                  },
                },
                triggers: [
                  {
                    trigger: 'onAttackHit',
                    everyN: 3,
                    sameTarget: true,
                    consumesCharge: true,
                    steps: [
                      {
                        target: {
                          kind: 'eventTarget',
                        },
                        effects: [
                          {
                            type: 'stun',
                            durationSec: 1.5,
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
    },
    passive: {
      id: 'still_mind',
      name: 'Still Mind',
      role: 'Hard to land a blow on one on one.',
      description:
        '[shield:Dodges {stats.flat.dodgeChance%}] of attacks; [shield:+{stats.flat.duelDodge%}] while only one enemy attacks him.',
      headline: 'Dodges attacks',
      stats: {
        flat: {
          dodgeChance: 0.1,
          duelDodge: 0.15,
        },
      },
    },
  },
  upgrade: ['bhikkhu_monk'],
  stars: 1,
  rarity: 'rare',
});

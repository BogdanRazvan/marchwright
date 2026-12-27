import { defineCharacter } from '../define';
import { moonstalk } from '../../wolfSkills';

/** The Cursed Hunter evolved (spec 0120): his arrow goes deeper, his pounce stuns. */
export default defineCharacter({
  id: 'silverbolt',
  name: 'Silverbolt',
  faction: 'moonbound',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow', 'Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    hue: 222,
    accentHue: 225,
    tone: 0.75,
    gild: false,
    color: '#5c6e9a',
    height: 1.0,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#e8eef8',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 2.0,
        torso: 1.2,
        arms: 1.15,
        bulk: 0.95,
        hips: 0.9,
        hunch: 0.15,
      },
      head: {
        shape: 'long',
        skin: '#d8b08a',
        nose: 'hook',
        brow: 0.8,
        eyes: 'slits',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#5a4a3a',
        beard: 'stubble',
        scar: true,
      },
      garb: [
        {
          piece: 'mantle',
          color: '#4a5476',
        },
        {
          piece: 'belt',
          color: '#7a4e30',
        },
        {
          piece: 'bracers',
          color: '#c6cad6',
        },
      ],
    },
  },
  stats: {
    maxHp: 1469,
    armor: 22,
    magicResist: 16,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 122,
    attackSpeed: 0.82,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'silver_arrow_silverbolt',
      name: 'Silver Arrow',
      description:
        'Shoots and silvers his target and any enemy up to {0.target.beyond} cells behind it for [dmg:{0.0}]. Silvered enemies take {0.1.buff.stats.pct.damageTakenMult}% more damage for [time:{0.1.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 2,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 150,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'silvered',
                durationSec: 4,
                stacking: 'refresh',
                stats: {
                  pct: {
                    damageTakenMult: 15,
                  },
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 150,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'silvered',
                durationSec: 4,
                stacking: 'refresh',
                stats: {
                  pct: {
                    damageTakenMult: 15,
                  },
                },
              },
            },
          ],
        },
      ],
    },
    wolf: moonstalk,
    passive: {
      id: 'last_quarry',
      name: 'Last Quarry',
      role: 'Shoots silver, then hunts down his mark.',
      description:
        'Under {wolf.atPct}% HP he turns wolf, [heal:heals {wolf.healPct}%], attacks [buff:{wolf.stats.pct.attackSpeed}% faster] and leaps at his target for [dmg:{0.0.1}]. It and enemies by it are silvered for [time:{0.1.0.buff.durationSec}s].',
      wolf: {
        atPct: 50,
        healPct: 15,
        stats: {
          pct: {
            attackSpeed: 30,
            moveSpeed: 25,
          },
        },
      },
      triggers: [
        {
          trigger: 'onTransform',
          steps: [
            {
              target: {
                kind: 'currentTarget',
              },
              effects: [
                {
                  type: 'leap',
                },
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 200,
                    },
                  },
                },
              ],
            },
            {
              target: {
                kind: 'area',
                center: 'currentTarget',
                radius: 1,
                team: 'enemies',
                includeCenter: true,
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'silvered',
                    durationSec: 4,
                    stacking: 'refresh',
                    stats: { pct: { damageTakenMult: 15 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['moonhunter'],
  stars: 2,
  rarity: 'common',
});

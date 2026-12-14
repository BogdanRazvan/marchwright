import { defineCharacter } from '../define';
import { maul } from '../../wolfSkills';

/** The Moonbound's unique tank (spec 0120): wounds close on him as you watch. */
export default defineCharacter({
  id: 'hulking_brute',
  name: 'Hulking Brute',
  faction: 'moonbound',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 3,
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
    hue: 215,
    accentHue: 225,
    tone: 0.75,
    gild: false,
    color: '#5c6e9a',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#c8c0b4',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 1.6,
        torso: 1.5,
        arms: 1.3,
        bulk: 1.4,
        hips: 1.25,
        hunch: 0.3,
      },
      head: {
        shape: 'broad',
        skin: '#c8a07a',
        nose: 'broad',
        brow: 1.0,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'shaved',
        hairColor: '#28221e',
        beard: 'stubble',
      },
      garb: [
        {
          piece: 'loincloth',
          color: '#4a5476',
        },
        {
          piece: 'chains',
          color: '#6c7684',
        },
      ],
    },
  },
  stats: {
    maxHp: 1080,
    armor: 42,
    magicResist: 20,
    moveSpeed: 1.5,
    turnSpeed: 336,
    attackDamage: 64,
    attackSpeed: 0.6,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'moon_slam',
      name: 'Moon Slam',
      headline: 'Clears the ground',
      description:
        'Slams the ground: every enemy next to him takes [dmg:{0.0}] and is knocked back {0.1} cell.',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 130,
                },
              },
            },
            {
              type: 'knockback',
              cells: 1,
            },
          ],
        },
      ],
    },
    wolf: maul,
    passive: {
      id: 'unnatural_vigor',
      name: 'Unnatural Vigor',
      role: 'Shrugs off blows, not spells.',
      headline: 'Heals every second',
      description:
        'Heals [heal:{0.0.0}] a second, but not for [time:{1.0.0.buff.durationSec}s] after a skill hurts him. Under {wolf.atPct}% he turns wolf, [heal:heals {wolf.healPct}%], hits {wolf.stats.pct.attackDamage}% harder, {wolf.stats.pct.attackSpeed}% faster.',
      wolf: {
        atPct: 50,
        healPct: 15,
        stats: {
          pct: {
            attackDamage: 20,
            attackSpeed: 20,
          },
        },
      },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 1,
          selfLacks: 'scorched',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 1.5,
                    },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onDamaged',
          damageFrom: 'ability',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'scorched',
                    durationSec: 3,
                    stacking: 'refresh',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['ironhide'],
  stars: 1,
  rarity: 'unique',
});

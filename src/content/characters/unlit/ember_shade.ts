import { defineCharacter } from '../define';

/** Ember Shade, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'ember_shade',
  name: 'Ember Shade',
  faction: 'unlit',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Sword', 'Rogue_Cape'],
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
    hue: 210,
    accentHue: 45,
    tone: 0.6,
    gild: true,
    color: '#3d4250',
    height: 0.95,
    projectile: null,
    feel: {
      weight: 0.85,
      impact: '#9aa0ad',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.57,
        legs: 1.92,
        torso: 1.12,
        arms: 1.07,
        bulk: 1.01,
        hips: 1.03,
        hunch: 0.12,
      },
      head: {
        shape: 'long',
        skin: '#f0d6c4',
        nose: 'hook',
        brow: 0.45,
        jaw: 'strong',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'short',
        hairColor: '#3a2a20',
        mask: 'grille',
        headwear: 'laurel',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#555a68',
        },
        {
          piece: 'bracers',
          color: '#b8a678',
        },
        {
          piece: 'skirt',
          color: '#555a68',
        },
      ],
    },
  },
  stats: {
    maxHp: 3280,
    armor: 46,
    magicResist: 35,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 271,
    attackSpeed: 0.94,
    range: 1,
    maxMana: 70,
    startingMana: 23,
  },
  abilities: {
    cast: {
      id: 'unlit_snuff_3',
      name: 'Snuff',
      description:
        "Cuts her target for [dmg:{0.0}], then slips into stealth for [time:{1.0.durationSec}s] or until she attacks: enemies can't target her.",
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 170 } },
              damageType: 'physical',
            },
          ],
        },
        { target: { kind: 'self' }, effects: [{ type: 'stealth', durationSec: 1.2 }] },
      ],
    },
    passive: {
      id: 'smoke_walk',
      name: 'Smoke Walk',
      role: 'She walks out of the smoke beside the weakest.',
      description:
        'Dodges [shield:{stats.flat.dodgeChance%}] of basic attacks, hiding [time:{0.0.0.durationSec}s] after each. Hiding makes foes next to her [weak:miss {1.0.0.buff.stats.flat.missChance%}] for [time:{1.0.0.buff.durationSec}s]; she leaps to the weakest, at most every [time:{2.cooldownSec}s].',
      stats: { flat: { dodgeChance: 0.11 } },
      triggers: [
        {
          trigger: 'onDodge',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'stealth', durationSec: 0.8 }] }],
        },
        {
          trigger: 'onStealth',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'unlit_smoke',
                    durationSec: 2,
                    stacking: 'refresh',
                    stats: { flat: { missChance: 0.25 } },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onStealth',
          cooldownSec: 2,
          steps: [{ target: { kind: 'lowest', team: 'enemies', by: 'hp' }, effects: [{ type: 'leap' }] }],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});

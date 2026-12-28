import { defineCharacter } from '../define';

/** The Kaleidoscope Child evolved (spec 0123): more shards at once. */
export default defineCharacter({
  id: 'kaleidoscope',
  name: 'Kaleidoscope',
  faction: 'mirror',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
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
    hue: 282,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#7fa3bd',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#e0c8ff',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 1.6,
        torso: 1.04,
        arms: 0.9,
        bulk: 0.78,
        hips: 0.86,
        hunch: 0.03,
      },
      head: {
        shape: 'dome',
        skin: '#e8e0f0',
        nose: 'none',
        brow: 0.2,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#e0c8ff',
        hair: 'mane',
        hairColor: '#c8b8e8',
        headwear: 'halo',
        headwearColor: '#cfe4f5',
      },
      garb: [
        {
          piece: 'robe',
          color: '#b8a8e0',
        },
        {
          piece: 'scarf',
          color: '#cfe4f5',
        },
        {
          piece: 'collar',
          color: '#e8eef2',
        },
      ],
    },
  },
  stats: {
    maxHp: 2180,
    armor: 30,
    magicResist: 40,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 127,
    attackSpeed: 0.78,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'kaleidoscope_kaleidoscope',
      name: 'Kaleidoscope',
      description:
        'Splits off {0.0.count} glass shards to fight (max {0.0.max} summons at once). At the max, each gets [buff:{0.0.full.0.charges} mirror] instead, which sends back the next skill to hurt it.',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            { type: 'summon', unit: 'glass_shard', count: 2, max: 4, full: [{ type: 'mirror', charges: 1 }] },
          ],
        },
      ],
    },
    passive: {
      id: 'prism_heart',
      name: 'Prism Heart',
      role: 'Never alone in the glass.',
      description:
        'Starts with {0.0.0.count} shards. When one breaks, he gets [buff:{1.0.0.charges} mirror], and enemies next to it take [bleed:{1.1.0.perSec}] (of attack damage) for [time:{1.1.0.durationSec}s].',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'summon', unit: 'glass_shard', count: 2, max: 2 }],
            },
          ],
        },
        {
          trigger: 'onSummonDeath',
          steps: [
            { target: { kind: 'self' }, effects: [{ type: 'mirror', charges: 1 }] },
            {
              target: { kind: 'area', center: 'eventTarget', radius: 1, team: 'enemies' },
              effects: [
                { type: 'ailment', element: 'bleed', dps: { pct: { of: 'selfAttackDamage', value: 20 } } },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['the_shattered_one'],
  stars: 2,
  rarity: 'legendary',
});

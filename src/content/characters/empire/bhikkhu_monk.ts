import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'bhikkhu_monk',
  name: 'Bhikkhu Monk',
  faction: 'empire',
  class: 'vanguard',
  styles: ['tank', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife', 'Knife_Offhand', 'Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Dualwield_Melee_Attack_Slice',
      attack2: 'Dualwield_Melee_Attack_Stab',
      attack3: '1H_Melee_Attack_Slice_Diagonal',
      cast: 'Dualwield_Melee_Attack_Chop',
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
    hue: 356,
    accentHue: null,
    tone: 1.0,
    gild: false,
    color: '#c0392b',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ffb347',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.52, legs: 1.9, torso: 1.2, arms: 1.1, bulk: 1.1, hips: 1, hunch: 0.05 },
      parts: { arms: 'Barbarian' },
      head: {
        shape: 'round',
        skin: '#a87a52',
        nose: 'broad',
        brow: 0.7,
        jaw: 'strong',
        eyes: 'slits',
        ears: 'big',
        hair: 'bald',
        scar: true,
      },
      garb: [
        { piece: 'skirt', color: '#b5651d' },
        { piece: 'beads', color: '#2a1a10' },
        { piece: 'bracers', color: '#5a3a1a' },
        { piece: 'sash', color: '#9a4a14' },
      ],
    },
  },
  stats: {
    maxHp: 1550, // health
    armor: 55, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 95, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'leaping_strike',
      name: 'Leaping Strike',
      description:
        'Leaps to the most hurt enemy within {0.target.maxDistance}: [dmg:{1.0} damage], [stun:stun {1.1}s].',
      headline: 'Leap and stun',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'enemies',
            by: 'hpPct',
            maxDistance: 4,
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
              type: 'damage',
              damageType: 'physical',
              amount: {
                flat: 220,
                ap: true,
              },
            },
            {
              type: 'stun',
              durationSec: 1.5,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'iron_palms',
      name: 'Iron Palms',
      role: 'Turns aside the opening blows.',
      description: 'Blocks the [shield:first {stats.flat.blockFirstAttacks} attacks] from each enemy.',
      headline: 'Blocks first attacks',
      stats: {
        flat: {
          blockFirstAttacks: 2,
        },
      },
    },
  },
  upgrade: ['thera_monk'],
  stars: 2,
  rarity: 'rare',
});

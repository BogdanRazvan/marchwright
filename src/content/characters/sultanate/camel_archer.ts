import { defineCharacter } from '../define';

/** The Sultanate's horse archer, on a camel (spec 0114): shoots, then rides to a new spot in range. */
export default defineCharacter({
  id: 'camel_archer',
  name: 'Camel Archer',
  faction: 'sultanate',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // A sand turban, a turquoise sash, a short bow, on a camel.
    body: 'Rogue',
    props: ['Bow'],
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
    hue: 40,
    accentHue: 178,
    tone: 0.7,
    gild: false,
    color: '#c89a5c',
    height: 1.0,
    projectile: 'bolt',
    feel: { weight: 0.7, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 2.0, torso: 1.2, arms: 1.15, bulk: 0.95, hips: 0.9, hunch: 0.05 },
      head: {
        shape: 'long',
        skin: '#b07c52',
        nose: 'long',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#28221e',
        beard: 'full',
        headwear: 'turban',
        headwearColor: '#e0bd7a',
      },
      garb: [
        { piece: 'sash', color: '#2fb2b0' },
        { piece: 'quiver', color: '#74582e' },
        { piece: 'bracers', color: '#5e4422' },
      ],
    },
  },
  stats: {
    maxHp: 650, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2.0, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 62, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sand_volley',
      name: 'Sand Volley',
      description:
        '{0.target.count} arrows at enemies in reach: [dmg:{0.0}] each, and they [stun:miss {0.1.buff.stats.flat.missChance%} more] for [time:{0.1.buff.durationSec}s].',
      headline: 'Blinding arrows',
      steps: [
        {
          target: { kind: 'random', team: 'enemies', count: 3, reachable: true },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 100 } },
            },
            {
              type: 'buff',
              buff: {
                id: 'blinded',
                durationSec: 3,
                stats: { flat: { missChance: 0.3 } },
                stacking: 'refresh',
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'hit_and_run',
      name: 'Hit and Run',
      role: 'Shoots, then rides somewhere new, never where the enemy runs to.',
      description:
        'Every {0.everyN}rd hit he rides to a random spot still in range of his target, shooting as he goes.',
      headline: 'Keeps his distance',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'reposition' }] }],
        },
      ],
    },
  },
  upgrade: ['dune_rider'],
  stars: 1,
  rarity: 'common',
});

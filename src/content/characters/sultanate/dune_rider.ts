import { defineCharacter } from '../define';

/** The Camel Archer's second star (spec 0114): each fall back looses a free shot. */
export default defineCharacter({
  id: 'dune_rider',
  name: 'Dune Rider',
  faction: 'sultanate',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // A turquoise turban, a sand cape, a longer bow.
    body: 'Rogue',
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
    hue: 42,
    accentHue: 176,
    tone: 0.7,
    gild: false,
    color: '#c89a5c',
    height: 1.0,
    projectile: 'bolt',
    feel: { weight: 0.7, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 2.05, torso: 1.22, arms: 1.18, bulk: 0.98, hips: 0.9, hunch: 0.05 },
      head: {
        shape: 'long',
        skin: '#b07c52',
        nose: 'long',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#28221e',
        beard: 'forked',
        headwear: 'turban',
        headwearColor: '#2fb2b0',
      },
      garb: [
        { piece: 'sash', color: '#e0bd7a' },
        { piece: 'quiver', color: '#74582e' },
        { piece: 'bracers', color: '#e0b050' },
      ],
    },
  },
  stats: {
    maxHp: 1260, // health
    armor: 22, // reduces physical damage (basic attacks, bleed)
    magicResist: 16, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2.0, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 110, // per basic attack
    attackSpeed: 0.82, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sand_volley_dune_rider',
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
              amount: { pct: { of: 'selfAttackDamage', value: 105 } },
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
      role: 'Shoots and falls back, never where the enemy runs to.',
      description:
        'Every {0.everyN}rd hit he rides back until {0.0.0} cells from his target, and [dmg:looses a free shot] as he goes.',
      headline: 'Shoot and fall back',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'stepBack', to: 4 }, { type: 'extraAttack' }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['horse_lord'],
  stars: 2,
  rarity: 'common',
});

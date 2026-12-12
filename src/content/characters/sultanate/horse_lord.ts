import { defineCharacter } from '../define';

/** The Camel Archer's third star (spec 0114): his volley blinds a whole knot of enemies. */
export default defineCharacter({
  id: 'horse_lord',
  name: 'Horse Lord',
  faction: 'sultanate',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // A gold turban with a plume, a turquoise cape, a great gilded bow.
    body: 'Rogue',
    props: ['Longbow', 'Rogue_Cape'],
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
    hue: 44,
    accentHue: 174,
    tone: 0.7,
    gild: true,
    color: '#c89a5c',
    height: 1.0,
    projectile: 'bolt',
    feel: { weight: 0.7, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 2.1, torso: 1.25, arms: 1.2, bulk: 1.02, hips: 0.92, hunch: 0.04 },
      head: {
        shape: 'long',
        skin: '#b07c52',
        nose: 'long',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#28221e',
        beard: 'long',
        headwear: 'turban',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'sash', color: '#2fb2b0' },
        { piece: 'quiver', color: '#74582e' },
        { piece: 'bracers', color: '#e0b050' },
        { piece: 'mantle', color: '#2fb2b0' },
      ],
    },
  },
  stats: {
    maxHp: 2760, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 22, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2.0, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 234, // per basic attack
    attackSpeed: 0.85, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sand_volley_horse_lord',
      name: 'Sand Volley',
      description:
        'Blinding arrows at the target and every enemy beside it: [dmg:{0.0}] each, and they [stun:miss {0.1.buff.stats.flat.missChance%} more] for [time:{0.1.buff.durationSec}s].',
      headline: 'Blinding arrows',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies', includeCenter: true },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 110 } },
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});

import { defineCharacter } from '../define';

/** Eastern Dynasty, the Dao line (spec 0028): a young Dao spell caster with a staff. */
export default defineCharacter({
  id: 'dao_initiate',
  name: 'Dao Initiate',
  faction: 'empire',
  class: 'mystic',
  styles: ['support', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: '2H_Melee_Attack_Stab',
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
    hue: 150,
    accentHue: null,
    tone: 0.9,
    gild: false,
    color: '#c0392b',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.8, impact: '#9ae6b4', debris: 'holy' },
    figure: {
      build: { head: 0.56, legs: 1.85, torso: 1.1, arms: 0.95, bulk: 0.85, hips: 0.95, hunch: 0 },
      head: {
        shape: 'round',
        skin: '#e0b48c',
        nose: 'small',
        brow: 0.3,
        eyes: 'dots',
        hair: 'bun',
        hairColor: '#1a1410',
      },
      garb: [
        { piece: 'robe', color: '#3a8a68' },
        { piece: 'sash', color: '#1e3e32' },
      ],
    },
  },
  stats: {
    maxHp: 1000, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 70, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'dao_blessing',
      name: 'Blessing of the Way',
      description:
        "Slows his target's attacks by {0.0.buff.stats.pct.attackSpeed}% for {0.0}s, and blesses the ally with the most stars: {1.0.buff.stats.pct.attackDamage}% more attack damage and {1.0.buff.stats.flat.abilityPower} ability power for {1.0}s.",
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'dao_slow',
                durationSec: 4,
                stacking: 'refresh',
                stats: { pct: { attackSpeed: -35 } },
              },
            },
          ],
        },
        {
          target: { kind: 'mostStars', team: 'allies', excludeSelf: true },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'dao_blessing',
                durationSec: 5,
                stacking: 'refresh',
                stats: { pct: { attackDamage: 30 }, flat: { abilityPower: 30 } },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'stilling_word',
      name: 'Stilling Word',
      role: 'Freezes the most dangerous foe as the fight opens.',
      description:
        'At the start of battle, stuns the enemy with the most stars (a random one if several tie) for {0.0.0}s.',
      triggers: [
        {
          trigger: 'onBattleStart',
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'mostStars', team: 'enemies' },
              effects: [{ type: 'stun', durationSec: 2.5 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['daoist'],
  stars: 1,
  rarity: 'legendary',
});

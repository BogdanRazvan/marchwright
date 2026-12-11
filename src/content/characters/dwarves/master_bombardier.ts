import { defineCharacter } from '../define';

/** A one eyed dwarf with a cannon in his arms (spec 0112) */
export default defineCharacter({
  id: 'master_bombardier',
  name: 'Master Bombardier',
  faction: 'dwarves',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['2H_Crossbow'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Ranged_Shoot',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Ranged_Shooting',
      cast: '2H_Ranged_Shooting',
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
    hue: 8,
    accentHue: null,
    tone: 0.8,
    gild: false,
    color: '#d0703a',
    height: 0.84,
    projectile: 'ball',
    feel: { weight: 1.6, impact: '#ffb060', debris: 'ember' },
    figure: {
      build: { head: 0.58, legs: 1.3, torso: 1.1, arms: 1.05, bulk: 1.2, hips: 1.2, hunch: 0.05 },
      head: {
        shape: 'square',
        skin: '#dcaa78',
        nose: 'broad',
        brow: 0.6,
        eyes: 'patch',
        hair: 'wild',
        hairColor: '#8a5e3c',
        beard: 'forked',
      },
      garb: [
        { piece: 'bandolier', color: '#8e2420' },
        { piece: 'bracers', color: '#c9853e' },
      ],
    },
  },
  stats: {
    maxHp: 820, // health
    armor: 16, // reduces physical damage (basic attacks, bleed)
    magicResist: 14, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.4, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 120, // per basic attack
    attackSpeed: 0.5, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 75, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'overload',
      name: 'Overload',
      description:
        'A huge shot at the biggest crowd: [dmg:{0.0.effects.0}] in a 3×3, and everyone hit is thrown {0.0.effects.1} cells outward.',
      headline: 'Scatters a crowd',
      steps: [
        {
          target: { kind: 'area', center: 'densest', radius: 0, team: 'enemies' },
          effects: [
            {
              type: 'strike',
              radius: 1,
              delaySec: 1,
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 230 } },
                },
                { type: 'knockback', cells: 2, outward: true },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'big_bertha',
      name: 'Big Bertha',
      role: "Fires along with the dwarves' cannon.",
      description:
        'When your dwarf cannon fires, he fires too: [dmg:{0.0.0.effects.0}] to everyone in a 3×3. With no cannon, every [time:{1.intervalSec}s].',
      headline: 'Fires with the cannon',
      triggers: [
        {
          trigger: 'onCannonFire',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'strike',
                  radius: 1,
                  delaySec: 1,
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'physical',
                      amount: { pct: { of: 'selfAttackDamage', value: 75 } },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          trigger: 'onInterval',
          intervalSec: 6,
          withoutCannon: true,
          steps: [
            {
              target: { kind: 'random', team: 'enemies', count: 1 },
              effects: [
                {
                  type: 'strike',
                  radius: 1,
                  delaySec: 1,
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'physical',
                      amount: { pct: { of: 'selfAttackDamage', value: 75 } },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['siegewright'],

  stars: 1,
  rarity: 'legendary',
});

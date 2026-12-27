import { defineCharacter } from '../define';

/** Master Bombardier at two stars: a captain hat, and throws that stun (spec 0112) */
export default defineCharacter({
  id: 'siegewright',
  name: 'Siegewright',
  faction: 'dwarves',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['2H_Crossbow', 'Rogue_Cape'],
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
    height: 0.88,
    projectile: 'ball',
    feel: { weight: 1.6, impact: '#ffb060', debris: 'ember' },
    figure: {
      build: { head: 0.58, legs: 1.3, torso: 1.1, arms: 1.05, bulk: 1.25, hips: 1.2, hunch: 0.05 },
      head: {
        shape: 'square',
        skin: '#dcaa78',
        nose: 'broad',
        brow: 0.6,
        eyes: 'patch',
        hair: 'long',
        hairColor: '#8a5e3c',
        beard: 'full',
        headwear: 'pointed',
        headwearColor: '#8e2420',
      },
      garb: [
        { piece: 'bandolier', color: '#4a2e1e' },
        { piece: 'shoulderCape', color: '#8e2420' },
      ],
    },
  },
  stats: {
    maxHp: 1980, // health
    armor: 22, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.4, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 298, // per basic attack
    attackSpeed: 0.52, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 75, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'overload_siege',
      name: 'Overload',
      description:
        'Shells the biggest crowd: after [time:{0.0.delaySec}s], a 3×3 takes [dmg:{0.0.effects.0}] and flies {0.0.effects.1} cells out. {1.0} duds stay: [dmg:{1.0.step.0.amount.pct.value}%] to who steps on one, or by it after [time:{1.0.durationSec}s].',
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
                  amount: { pct: { of: 'selfAttackDamage', value: 240 } },
                },
                { type: 'knockback', cells: 2, outward: true },
              ],
            },
          ],
        },
        {
          target: { kind: 'area', center: 'densest', radius: 0, team: 'enemies' },
          effects: [
            {
              type: 'rune',
              count: 2,
              durationSec: 4,
              step: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 90 } },
                },
              ],
              burst: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 90 } },
                },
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
        'When your cannon fires, he shells its target too: [dmg:{0.0.0.effects.0}] to enemies in a 3×3. With no cannon, he shells a random enemy every [time:{1.intervalSec}s].',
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
                      amount: { pct: { of: 'selfAttackDamage', value: 80 } },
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
                      amount: { pct: { of: 'selfAttackDamage', value: 80 } },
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
  upgrade: ['doomcannon'],

  stars: 2,
  rarity: 'legendary',
});

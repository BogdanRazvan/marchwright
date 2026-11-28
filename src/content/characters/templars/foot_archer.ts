import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'foot_archer',
  name: 'Foot Archer',
  faction: 'templars',
  role: 'marksman',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // Leather armor and a short bow.
    body: 'Rogue',
    props: ['Bow'],
    // The one-handed ranged clips hold the bow upright in front; the unarmed idle lets it hang.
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
    hue: null,
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#d8c98f',
    height: 1,
    projectile: 'bolt',
    feel: { weight: 0.8, impact: '#ffe08a', debris: 'holy' },
  },
  stats: {
    maxHp: 500, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 56, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'steady_aim',
      name: 'Steady Aim',
      description: 'His next attack deals {0.0.buff.triggers.0.steps.0.effects.0} extra damage.',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'steady_aim',
                charges: 1,
                stacking: 'refresh',
                triggers: [
                  {
                    trigger: 'onAttackHit',
                    consumesCharge: true,
                    steps: [
                      {
                        target: { kind: 'eventTarget' },
                        effects: [
                          {
                            type: 'damage',
                            damageType: 'physical',
                            amount: { pct: { of: 'selfAttackDamage', value: 150 }, ap: true },
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'stand_off',
      name: 'Stand Off',
      role: "Keeps blades at arm's length.",
      description:
        'The first time a melee attacker hurts him, it is stunned for 0.4s and pushed back 1 cell.',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          fromMelee: true,
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'eventSource' },
              effects: [
                { type: 'stun', durationSec: 0.4 },
                { type: 'knockback', cells: 1 },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['longbowmen'],
  stars: 1,
  rarity: 'common',
});

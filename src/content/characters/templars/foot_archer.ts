import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'foot_archer',
  name: 'Foot Archer',
  faction: 'templars',
  class: 'marksman',
  styles: ['dps'],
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
    figure: {
      build: { head: 0.52, legs: 2, torso: 1.15, arms: 1.1, bulk: 0.88, hips: 0.85, hunch: 0 },
      parts: { legs: 'Knight' },
      head: {
        shape: 'long',
        skin: '#a87a52',
        nose: 'long',
        brow: 0.4,
        eyes: 'dots',
        hair: 'long',
        hairColor: '#3a2a1a',
        beard: 'mustache',
        headwear: 'widebrim',
        headwearColor: '#3a3024',
      },
      garb: [
        { piece: 'quiver', color: '#4a3020' },
        { piece: 'bracers', color: '#4a3a2a' },
      ],
    },
  },
  stats: {
    maxHp: 540, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 60, // per basic attack
    attackSpeed: 0.78, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'steady_aim',
      name: 'Steady Aim',
      description: 'Next attack: [dmg:+{0.0.buff.triggers.0.steps.0.effects.0} damage].',
      headline: 'Aimed shot',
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
        'First melee attacker to hurt him: [stun:stun {0.0.0}s], pushed back as far as it goes, [frost:{0.0.2.stats.pct.moveSpeed}% move speed] for [time:{0.0.2.durationSec}s].',
      headline: 'Repels melee attackers',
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
                // As far as it will go: the board is 8 cells deep (your call, 2026-12-02).
                { type: 'knockback', cells: 8 },
                // Hobbled: half speed for a while, so it takes long to walk back.
                {
                  type: 'dot',
                  id: 'hobbled',
                  dps: { flat: 0 },
                  durationSec: 2,
                  damageType: 'physical',
                  stats: { pct: { moveSpeed: -50 } },
                },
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

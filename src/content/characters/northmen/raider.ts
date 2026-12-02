import { defineCharacter } from '../define';
import { ELEMENTS } from '../../elements';

/** The Northmen raider line (spec 0048): a young raider with a hand axe and a round shield, a wolf pelt. */
export default defineCharacter({
  id: 'raider',
  name: 'Raider',
  faction: 'northmen',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // A hand axe, a painted round shield, a grey wolf pelt.
    body: 'Barbarian',
    props: ['1H_Axe', 'Barbarian_Round_Shield'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Diagonal',
      attack3: '1H_Melee_Attack_Slice_Horizontal',
      cast: '2H_Melee_Attack_Chop',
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
    hue: 210,
    accentHue: 195,
    tone: 0.6,
    gild: false,
    color: '#9fb8c8',
    height: 1.0,
    projectile: null,
    feel: { weight: 1.0, impact: '#cfeaff', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 1.9, torso: 1.2, arms: 1.1, bulk: 0.95, hips: 1, hunch: 0.05 },
      head: {
        shape: 'long',
        skin: '#e8c4a4',
        nose: 'long',
        brow: 0.5,
        jaw: 'pointed',
        eyes: 'dots',
        hair: 'topknot',
        hairColor: '#c8a060',
        beard: 'stubble',
      },
      garb: [
        { piece: 'mantle', color: '#7a7a78' },
        { piece: 'belt', color: '#4a3a2a' },
      ],
    },
  },
  stats: {
    maxHp: 640, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 8, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 55, // per basic attack
    attackSpeed: 0.9, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'hew',
      name: 'Hew',
      description:
        'A heavy blow on his target: {0.0} damage. On a chilled enemy it breaks the ice: {0.0.breakChill.bonusPct}% more, and its chill ends.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { flat: 90, ap: true },
              breakChill: { bonusPct: 100 },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'shatter',
      name: 'Shatter',
      role: 'Breaks frozen foes: hits chilled enemies much harder.',
      description:
        'His attacks and abilities deal {stats.flat.vsChilledPct}% more to chilled enemies. Every {0.everyN}th hit on the same enemy chills it for {0.0.0.durationSec}s (slower attacks and movement).',
      stats: { flat: { vsChilledPct: 40 } },
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 4,
          sameTarget: true,
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'dot',
                  id: 'chill',
                  dps: { flat: 0 },
                  durationSec: 2,
                  damageType: 'magic',
                  stats: ELEMENTS.frost.slow,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['reaver'],
  stars: 1,
  rarity: 'common',
});

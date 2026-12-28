import { defineCharacter } from '../define';

/** Eastern Dynasty, the sumo line (spec 0031): a heavy young wrestler in a dark mawashi. */
export default defineCharacter({
  id: 'rikishi',
  name: 'Rikishi',
  faction: 'empire',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: [],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Block_Attack',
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
    hue: 230,
    accentHue: null,
    tone: 0.5,
    gild: false,
    color: '#c0392b',
    height: 1.0,
    projectile: null,
    feel: { weight: 1.3, impact: '#e8d2a8', debris: 'nature' },
    figure: {
      build: { head: 0.55, legs: 1.6, torso: 1.1, arms: 1.15, bulk: 1.4, hips: 1.35, hunch: 0.1 },
      head: {
        shape: 'round',
        skin: '#e0b48c',
        nose: 'broad',
        brow: 0.4,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'topknot',
        hairColor: '#14100c',
      },
      garb: [
        { piece: 'belt', color: '#2a2a3a' },
        { piece: 'loincloth', color: '#2a2a3a' },
      ],
    },
  },
  stats: {
    maxHp: 952, // health
    armor: 40, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 60, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'tachiai',
      name: 'Tachiai',
      description:
        'Charges his target for [dmg:{1.0} damage] and grips it for [time:{1.1}s]: it [stun:cannot move and must attack him].',
      steps: [
        { target: { kind: 'currentTarget' }, effects: [{ type: 'dash' }] },
        {
          target: { kind: 'previous' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 140 } },
            { type: 'root', durationSec: 2.5 },
            { type: 'taunt', durationSec: 2.5 },
          ],
        },
      ],
    },
    passive: {
      id: 'tsuppari',
      name: 'Tsuppari',
      role: 'Shoves back the fighters who close in.',
      description:
        'When a melee enemy hits him, he has a {0.chance%} chance to push it back {0.0.0} cell. This happens at most once every [time:{0.cooldownSec}s].',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          fromMelee: true,
          chance: 0.25,
          cooldownSec: 2,
          steps: [{ target: { kind: 'eventSource' }, effects: [{ type: 'knockback', cells: 1 }] }],
        },
      ],
    },
  },
  upgrade: ['sekiwake'],
  stars: 1,
  rarity: 'rare',
});

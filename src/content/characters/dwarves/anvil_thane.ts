import { defineCharacter } from '../define';

/** Anvilguard at three stars: Rivet shields everyone beside him (spec 0112) */
export default defineCharacter({
  id: 'anvil_thane',
  name: 'Anvil Thane',
  faction: 'dwarves',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Axe', 'Barbarian_Round_Shield', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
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
    hue: 40,
    accentHue: null,
    tone: 1,
    gild: true,
    color: '#c9853e',
    height: 0.92,
    projectile: null,
    feel: { weight: 1.7, impact: '#ffcf8a', debris: 'holy' },
    figure: {
      build: { head: 0.58, legs: 1.4, torso: 1.2, arms: 1.05, bulk: 1.45, hips: 1.4, hunch: 0 },
      head: {
        shape: 'square',
        skin: '#b98a6a',
        nose: 'broad',
        brow: 1,
        jaw: 'heavy',
        hair: 'long',
        hairColor: '#c8c0b4',
        beard: 'long',
        headwear: 'horns',
        headwearColor: '#c9853e',
      },
      garb: [
        { piece: 'apron', color: '#c9853e' },
        { piece: 'spikedPauldrons', color: '#8a5324' },
        { piece: 'rivets', color: '#f2c98a' },
      ],
    },
  },
  stats: {
    maxHp: 2490, // health
    armor: 74, // reduces physical damage (basic attacks, bleed)
    magicResist: 38, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 151, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'rivet_thane',
      name: 'Great Rivet',
      description:
        'Hammers a [shield:{0.0} shield] onto himself and every ally next to him for [time:{0.0.durationSec}s].',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'allies' },
          effects: [{ type: 'shield', amount: { flat: 450 }, durationSec: 6 }],
        },
      ],
    },
    passive: {
      id: 'shrapnel',
      name: 'Shrapnel',
      role: 'His shields bite back when they break.',
      description:
        'When damage breaks a shield he made, it bursts for [dmg:{onShieldBreak.0.effects.0} damage] and [bleed:{onShieldBreak.0.effects.1.perSec}] for [time:{onShieldBreak.0.effects.1.durationSec}s] to enemies next to the unit that wore it.',
      onShieldBreak: [
        {
          target: { kind: 'area', center: 'eventTarget', radius: 1, team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 240 } },
            { type: 'ailment', element: 'bleed', dps: { flat: 12 }, stacks: 2 },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'common',
  lineEnds: true,
});

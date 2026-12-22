import { defineCharacter } from '../define';

/** Anvilguard at two stars: each Rivet also shields himself (spec 0112) */
export default defineCharacter({
  id: 'forgewarden',
  name: 'Forgewarden',
  faction: 'dwarves',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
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
    hue: 34,
    accentHue: null,
    tone: 0.85,
    gild: false,
    color: '#c9853e',
    height: 0.86,
    projectile: null,
    feel: { weight: 1.5, impact: '#ffcf8a', debris: 'holy' },
    figure: {
      build: { head: 0.58, legs: 1.35, torso: 1.1, arms: 1, bulk: 1.4, hips: 1.35, hunch: 0 },
      head: {
        shape: 'square',
        skin: '#c98e68',
        nose: 'broad',
        brow: 0.8,
        hair: 'short',
        hairColor: '#b85a28',
        beard: 'braided',
        headwear: 'skullcap',
        headwearColor: '#c9853e',
      },
      garb: [
        { piece: 'apron', color: '#5a5650' },
        { piece: 'pauldrons', color: '#8d887c' },
      ],
    },
  },
  stats: {
    maxHp: 1277, // health
    armor: 60, // reduces physical damage (basic attacks, bleed)
    magicResist: 28, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 70, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'rivet_forge',
      name: 'Double Rivet',
      description:
        'Hammers a [shield:{0.0} shield] for [time:{0.0.durationSec}s] onto the most hurt ally beside him and a [shield:{1.0} shield] onto himself.',
      headline: 'Shields two',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'allies',
            by: 'hpPct',
            maxDistance: 1,
            includeSelf: false,
            hurtOnly: true,
          },
          effects: [{ type: 'shield', amount: { flat: 290 }, durationSec: 6 }],
        },
        { target: { kind: 'self' }, effects: [{ type: 'shield', amount: { flat: 230 }, durationSec: 6 }] },
      ],
    },
    passive: {
      id: 'shrapnel',
      name: 'Shrapnel',
      role: 'His shields bite back when they break.',
      description:
        'When a shield he made breaks, it bursts: [dmg:{onShieldBreak.0.effects.0} damage] to enemies around the unit that wore it.',
      headline: 'Shields burst when broken',
      onShieldBreak: [
        {
          target: { kind: 'area', center: 'eventTarget', radius: 1, team: 'enemies' },
          effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 130 } }],
        },
      ],
    },
  },
  upgrade: ['anvil_thane'],
  stars: 2,
  rarity: 'common',
});

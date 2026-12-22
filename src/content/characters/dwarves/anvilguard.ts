import { defineCharacter } from '../define';

/** A huge beard, a leather apron and a tower shield with an anvil on it (spec 0112) */
export default defineCharacter({
  id: 'anvilguard',
  name: 'Anvilguard',
  faction: 'dwarves',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Axe', 'Barbarian_Round_Shield'],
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
    hue: 28,
    accentHue: null,
    tone: 0.7,
    gild: false,
    color: '#c9853e',
    height: 0.82,
    projectile: null,
    feel: { weight: 1.4, impact: '#ffcf8a', debris: 'holy' },
    figure: {
      build: { head: 0.6, legs: 1.3, torso: 1.05, arms: 0.95, bulk: 1.35, hips: 1.3, hunch: 0 },
      head: {
        shape: 'broad',
        skin: '#cf9a78',
        nose: 'broad',
        brow: 0.6,
        hair: 'bald',
        hairColor: '#6a4a2a',
        beard: 'full',
      },
      garb: [
        { piece: 'apron', color: '#6a4a30' },
        { piece: 'belt', color: '#4a3020' },
      ],
    },
  },
  stats: {
    maxHp: 720, // health
    armor: 36, // reduces physical damage (basic attacks, bleed)
    magicResist: 16, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 41, // per basic attack
    attackSpeed: 0.58, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'rivet',
      name: 'Rivet',
      description:
        'Hammers a [shield:{0.0} shield] for [time:{0.0.durationSec}s] onto the most hurt ally beside him, or himself.',
      headline: 'Shields a neighbour',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'allies',
            by: 'hpPct',
            maxDistance: 1,
            includeSelf: false,
            hurtOnly: true,
            fallbackSelf: true,
          },
          effects: [{ type: 'shield', amount: { flat: 125 }, durationSec: 6 }],
        },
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
          effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 70 } }],
        },
      ],
    },
  },
  upgrade: ['forgewarden'],
  stars: 1,
  rarity: 'common',
});

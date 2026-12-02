import { defineCharacter } from '../define';

/** The Northmen valkyrie line (spec 0044): a young shieldmaiden with a spear, a round shield and a fur collar. */
export default defineCharacter({
  id: 'shieldmaiden',
  name: 'Shieldmaiden',
  faction: 'northmen',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // Spear and round shield, a fur collar over mail.
    body: 'Barbarian',
    props: ['Spear', 'Barbarian_Round_Shield'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Stab',
      attack2: '1H_Melee_Attack_Chop',
      attack3: '1H_Melee_Attack_Slice_Horizontal',
      cast: 'Block',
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
    color: '#d8e4ee',
    height: 1.0,
    projectile: null,
    feel: { weight: 0.9, impact: '#e8f4ff', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 1.95, torso: 1.15, arms: 1.0, bulk: 0.9, hips: 1.0, hunch: 0 },
      head: {
        shape: 'round',
        skin: '#f0cfb2',
        nose: 'small',
        brow: 0.2,
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#d8b26a',
        headwear: 'feather',
        headwearColor: '#9aa4ae',
      },
      garb: [
        { piece: 'mantle', color: '#7a5a3a' },
        { piece: 'belt', color: '#3a2a1e' },
      ],
    },
  },
  stats: {
    maxHp: 1000, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 50, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'shield_bash',
      name: 'Shield Bash',
      description:
        'Adjacent enemies [stun:taunted {0.0}s]; [shield:shield {1.0}] for [time:{1.0.durationSec}s].',
      headline: 'Taunt and shield',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [{ type: 'taunt', durationSec: 2 }],
        },
        {
          target: { kind: 'self' },
          effects: [{ type: 'shield', amount: { flat: 350, ap: true }, durationSec: 4 }],
        },
      ],
    },
    passive: {
      id: 'chooser_of_the_slain',
      name: 'Chooser of the Slain',
      role: 'Catches the fallen and sets them down beside her.',
      description:
        'The first {catches} ally to die is [heal:caught at 1 health], lifted away, then set down beside her.',
      headline: 'Saves the fallen',
      catches: 1,
    },
  },
  upgrade: ['valkyrie'],
  stars: 1,
  rarity: 'legendary',
});

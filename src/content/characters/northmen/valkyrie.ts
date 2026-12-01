import { defineCharacter } from '../define';

/** The Northmen valkyrie line (spec 0044): a valkyrie, white wings folded at her back, a winged helm. */
export default defineCharacter({
  id: 'valkyrie',
  name: 'Valkyrie',
  faction: 'northmen',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: true,
  looks: {
    // White wings, a winged helm, spear and round shield.
    body: 'Barbarian',
    props: ['Spear', 'Barbarian_Round_Shield', 'Barbarian_Cape'],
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
    height: 1.04,
    projectile: null,
    feel: { weight: 1.05, impact: '#e8f4ff', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.05, torso: 1.2, arms: 1.05, bulk: 0.95, hips: 1.0, hunch: 0 },
      head: {
        shape: 'long',
        skin: '#ecc8aa',
        nose: 'small',
        brow: 0.35,
        jaw: 'pointed',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#c89a52',
        headwear: 'feather',
        headwearColor: '#e8eef2',
      },
      garb: [
        { piece: 'pauldrons', color: '#5a6068' },
        { piece: 'mantle', color: '#e8eef2' },
        { piece: 'belt', color: '#3a2a1e' },
      ],
    },
  },
  stats: {
    maxHp: 3600, // health
    armor: 70, // reduces physical damage (basic attacks, bleed)
    magicResist: 50, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 160, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'winged_descent',
      name: 'Winged Descent',
      description:
        'She leaps beside the ally with the lowest health share and shields it for {0.1} ({0.1.durationSec}s); the enemies next to it are stunned for {1.0}s. With no ally hurt, the shield is hers.',
      steps: [
        {
          // The ally in most danger; nobody hurt: herself (no leap, the shield is hers).
          target: {
            kind: 'lowest',
            team: 'allies',
            by: 'hpPct',
            includeSelf: false,
            hurtOnly: true,
            fallbackSelf: true,
          },
          effects: [{ type: 'leap' }, { type: 'shield', amount: { flat: 600, ap: true }, durationSec: 4 }],
        },
        {
          target: { kind: 'area', center: 'previous', radius: 1, team: 'enemies' },
          effects: [{ type: 'stun', durationSec: 1 }],
        },
      ],
    },
    passive: {
      id: 'chooser_of_the_slain',
      name: 'Chooser of the Slain',
      role: 'Catches the fallen and sets them down beside her.',
      description:
        'The first {catches} allies that would die this fight are caught at 1 health instead, lifted out of reach for a moment and set down beside her.',
      catches: 2,
    },
  },
  upgrade: ['brynhild'],
  stars: 2,
  rarity: 'legendary',
});

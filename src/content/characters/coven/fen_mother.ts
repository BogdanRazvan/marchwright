import { defineCharacter } from '../define';

/** The Bog Crone at 3 stars (spec 0115): every third blow she takes, the curses around her feed her. */
export default defineCharacter({
  id: 'fen_mother',
  name: 'Fen Mother',
  faction: 'coven',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: false,
  looks: {
    // The fen's mother: a crown of horns, a cloak of reeds and bones, a club like a tree root.
    body: 'Barbarian',
    props: ['1H_Axe', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Spellcast_Raise',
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
    hue: 95,
    accentHue: 275,
    tone: 0.5,
    gild: true,
    color: '#6a7a40',
    height: 0.95,
    projectile: null,
    feel: { weight: 1.0, impact: '#a8c080', debris: 'nature' },
    figure: {
      build: { head: 0.65, legs: 1.4, torso: 1.35, arms: 1.3, bulk: 1.4, hips: 1.35, hunch: 0.42 },
      head: {
        shape: 'skull',
        skin: '#cfc2a0',
        nose: 'none',
        eyes: 'hollow',
        hair: 'long',
        hairColor: '#2c361e',
        headwear: 'horns',
        headwearColor: '#9a8c6c',
      },
      garb: [
        { piece: 'robe', color: '#26103e' },
        { piece: 'spikedPauldrons', color: '#cfc2a0' },
        { piece: 'beads', color: '#f0e6cc' },
        { piece: 'loincloth', color: '#4a5a30' },
      ],
    },
  },
  stats: {
    maxHp: 4200, // health
    armor: 74, // reduces physical damage (basic attacks, bleed)
    magicResist: 44, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 220, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 25, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'mire_fen_mother',
      name: 'Mire',
      description:
        'Drags enemies within {0.target.radius} cells in beside her, then roots every enemy next to her in the bog for [time:{1.0}s].',
      headline: 'The bog holds them',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
          effects: [{ type: 'pull', cells: 1 }],
        },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [{ type: 'root', durationSec: 1.5 }],
        },
      ],
    },
    passive: {
      id: 'old_bones',
      name: 'Old Bones',
      role: 'Holds the front; the more an attacker is cursed, the softer its blows. Curses around her keep her standing.',
      description:
        'Hexed enemies deal her [shield:{stats.flat.hexGuardPct}% less] per [hex:hex stack]. Once in {0.everyN} blows she takes, she [heal:heals {0.0.0}] per [hex:hex stack] on enemies beside her.',
      headline: 'Curses blunt the blow',
      stats: { flat: { hexGuardPct: 5 } },
      triggers: [
        {
          trigger: 'onDamaged',
          everyN: 3,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 1 } }, perNearbyHex: true },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'rare',
  lineEnds: true,
});

import { defineCharacter } from '../define';

/** The Bog Crone at 2 stars (spec 0115): the mire first drags nearby enemies in beside her. */
export default defineCharacter({
  id: 'mire_hag',
  name: 'Mire Hag',
  faction: 'coven',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: false,
  looks: {
    // A wider hag hung with bones, reeds in her hair, a heavier club.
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
    gild: false,
    color: '#6a7a40',
    height: 0.95,
    projectile: null,
    feel: { weight: 1.0, impact: '#a8c080', debris: 'nature' },
    figure: {
      build: { head: 0.62, legs: 1.45, torso: 1.3, arms: 1.25, bulk: 1.3, hips: 1.3, hunch: 0.4 },
      head: {
        shape: 'broad',
        skin: '#98a080',
        nose: 'hook',
        jaw: 'heavy',
        eyes: 'glow',
        hair: 'mane',
        hairColor: '#2c361e',
        mask: 'bone',
        maskColor: '#cfc2a0',
        headwear: 'cowl',
        headwearColor: '#44206e',
      },
      garb: [
        { piece: 'robe', color: '#2c361e' },
        { piece: 'chains', color: '#cfc2a0' },
        { piece: 'mantle', color: '#6a3aa0' },
        { piece: 'apron', color: '#4a5a30' },
      ],
    },
  },
  stats: {
    maxHp: 2400, // health
    armor: 56, // reduces physical damage (basic attacks, bleed)
    magicResist: 34, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 128, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'mire_mire_hag',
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
      role: 'Holds the front; the more an attacker is cursed, the softer its blows.',
      description:
        'A hexed enemy deals her [shield:{stats.flat.hexGuardPct}% less] damage for each [hex:hex stack] it carries.',
      headline: 'Curses blunt the blow',
      stats: { flat: { hexGuardPct: 5 } },
    },
  },
  upgrade: ['fen_mother'],
  stars: 2,
  rarity: 'rare',
});

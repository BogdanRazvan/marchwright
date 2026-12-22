import { defineCharacter } from '../define';

/** The Coven's front line (spec 0115): she roots everyone around her in the mire, and hexed blows land soft on her. */
export default defineCharacter({
  id: 'bog_crone',
  name: 'Bog Crone',
  faction: 'coven',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    // A stooped bog crone: a mossy violet shawl, bone charms, a gnarled club.
    body: 'Barbarian',
    props: ['1H_Axe'],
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
      build: { head: 0.6, legs: 1.5, torso: 1.25, arms: 1.2, bulk: 1.2, hips: 1.25, hunch: 0.35 },
      head: {
        shape: 'broad',
        skin: '#a8b090',
        nose: 'broad',
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'wild',
        hairColor: '#4a5a30',
        headwear: 'hood',
        headwearColor: '#44206e',
      },
      garb: [
        { piece: 'robe', color: '#4a5a30' },
        { piece: 'mantle', color: '#6a3aa0' },
        { piece: 'beads', color: '#cfc2a0' },
      ],
    },
  },
  stats: {
    maxHp: 738, // health
    armor: 38, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 41, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'mire',
      name: 'Mire',
      description: 'Roots every enemy next to her in the bog for [time:{0.0}s].',
      headline: 'The bog holds them',
      steps: [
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
  upgrade: ['mire_hag'],
  stars: 1,
  rarity: 'rare',
});

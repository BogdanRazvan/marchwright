import { defineCharacter } from '../define';

/** The Crow Witch at 2 stars (spec 0115): four crows, and a crow pecks a hexed enemy harder. */
export default defineCharacter({
  id: 'rook_witch',
  name: 'Rook Witch',
  faction: 'coven',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // A rook feather cloak over her shoulders, a beaked mask.
    body: 'Rogue_Hooded',
    props: ['Knife', 'Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: 'Spellcast_Shoot',
      attack3: 'Spellcast_Raise',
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
    hue: 270,
    accentHue: 40,
    tone: 0.55,
    gild: false,
    color: '#6a3aa0',
    height: 1.0,
    projectile: 'bolt',
    feel: { weight: 0.55, impact: '#c8a4ee', debris: 'shadow' },
    figure: {
      build: { head: 0.5, legs: 2.15, torso: 1.1, arms: 1.05, bulk: 0.84, hips: 0.9, hunch: 0.05 },
      head: {
        shape: 'long',
        skin: '#dcaa78',
        nose: 'hook',
        eyes: 'slits',
        hair: 'mane',
        hairColor: '#28221e',
        mask: 'beak',
        maskColor: '#1e2032',
        headwear: 'feather',
        headwearColor: '#1e2032',
      },
      garb: [
        { piece: 'robe', color: '#44206e' },
        { piece: 'mantle', color: '#1e2032' },
        { piece: 'bandolier', color: '#cfc2a0' },
      ],
    },
  },
  stats: {
    maxHp: 1090, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 24, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.9, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 72, // per basic attack
    attackSpeed: 0.82, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'scatter_crows_rook_witch',
      name: 'Scatter Crows',
      description:
        'Sends crows at the {0.target.max} nearest enemies, dealing [magic:{0.0}] to each. An enemy that is already hexed takes [magic:{0.0.vsHexedMult} times as much].',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 12, team: 'enemies', max: 4 },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: { pct: { of: 'selfAttackDamage', value: 100 } },
              vsHexedMult: 2,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'carrion_eye',
      name: 'Carrion Eye',
      role: 'A marksman whose darts grow deadlier on the cursed.',
      description:
        'Her basic attacks deal [dmg:{stats.flat.perHexStackPct}% more damage] for each [hex:hex stack] on the target.',
      stats: { flat: { perHexStackPct: 4 } },
    },
  },
  upgrade: ['raven_mother'],
  stars: 2,
  rarity: 'common',
});

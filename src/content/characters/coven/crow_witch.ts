import { defineCharacter } from '../define';

/** The Coven's marksman (spec 0115): crows peck the nearest enemies, and her darts bite deeper on the hexed. */
export default defineCharacter({
  id: 'crow_witch',
  name: 'Crow Witch',
  faction: 'coven',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // A hooded crow witch: black feathers on a violet hood, a pouch of bone darts.
    body: 'Rogue_Hooded',
    props: ['Knife'],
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
      build: { head: 0.5, legs: 2.1, torso: 1.05, arms: 1.0, bulk: 0.8, hips: 0.9, hunch: 0 },
      head: {
        shape: 'round',
        skin: '#f0d0b0',
        nose: 'long',
        eyes: 'slits',
        hair: 'braid',
        hairColor: '#28221e',
        mask: 'beak',
        maskColor: '#3e3a38',
        headwear: 'hood',
        headwearColor: '#44206e',
      },
      garb: [
        { piece: 'robe', color: '#6a3aa0' },
        { piece: 'bandolier', color: '#cfc2a0' },
        { piece: 'satchel', color: '#5e3e26' },
      ],
    },
  },
  stats: {
    maxHp: 406, // health
    armor: 12, // reduces physical damage (basic attacks, bleed)
    magicResist: 16, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.9, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 30, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'scatter_crows',
      name: 'Scatter Crows',
      description: 'Crows peck the {0.target.max} nearest enemies: [magic:{0.0}] each.',
      headline: 'A murder of crows',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 12, team: 'enemies', max: 3 },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: { pct: { of: 'selfAttackDamage', value: 100 } },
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
        'Her attacks deal [dmg:{stats.flat.perHexStackPct}% more] for each [hex:hex stack] on the target.',
      headline: 'Eyes on the cursed',
      stats: { flat: { perHexStackPct: 4 } },
    },
  },
  upgrade: ['rook_witch'],
  stars: 1,
  rarity: 'common',
});

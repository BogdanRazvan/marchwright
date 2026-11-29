import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ranger_hawkeye',
  name: 'Hawkeye',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Crossbow', 'Badge_Shield'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: '2H_Ranged_Shoot',
      cast: '1H_Ranged_Shooting',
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
    hue: 148,
    accentHue: 173,
    tone: 0.82,
    gild: false,
    color: '#4f8a3c',
    height: 1.08,
    projectile: 'bolt',
    feel: {
      weight: 0.8,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.48, legs: 2.2, torso: 1.25, arms: 1.15, bulk: 0.85, hips: 0.8, hunch: 0.05 },
      parts: { legs: 'Rogue' },
      head: {
        shape: 'gaunt',
        skin: '#cfa98a',
        nose: 'hook',
        brow: 0.7,
        eyes: 'patch',
        hair: 'short',
        hairColor: '#3a2a1a',
        headwear: 'feather',
        headwearColor: '#4a3624',
      },
      garb: [
        { piece: 'quiver', color: '#5a4028' },
        { piece: 'bracers', color: '#4a3624' },
      ],
    },
  },
  stats: {
    maxHp: 636, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 80, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'gale_arrow',
      name: 'Gale Arrow',
      description: 'Shoots its target for {0.0} damage and blows it back {0.1} cells.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                flat: [300, 510, 945, 1755],
                ap: true,
              },
            },
            {
              type: 'knockback',
              cells: 2,
            },
          ],
        },
      ],
    },
  },
  upgrade: ['keen_hawkeye', 'thornbound_hawkeye'],
  stars: 1,
  rarity: 'unique',
});

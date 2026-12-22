import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'jonin',
  name: 'Jonin',
  faction: 'empire',
  class: 'blade',
  styles: ['summoner', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Sword', 'Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: '1H_Ranged_Shoot',
      attack3: '1H_Ranged_Shooting',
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
    hue: 232,
    accentHue: 28,
    tone: 0.55,
    gild: true,
    color: '#c0392b',
    height: 1.08,
    projectile: 'shuriken',
    feel: {
      weight: 0.85,
      impact: '#ff8a8a',
      debris: 'shadow',
    },
    figure: {
      build: { head: 0.45, legs: 2.25, torso: 1.3, arms: 1.2, bulk: 0.95, hips: 0.85, hunch: 0.2 },
      parts: { torso: 'Rogue', arms: 'Knight' },
      head: {
        shape: 'gaunt',
        skin: '#a87a52',
        nose: 'long',
        brow: 0.8,
        eyes: 'slits',
        hair: 'long',
        hairColor: '#0e0c0a',
        scar: true,
        mask: 'oni',
        maskColor: '#5a1010',
        headwear: 'hood',
        headwearColor: '#161414',
      },
      garb: [
        { piece: 'scarf', color: '#2a0a0a' },
        { piece: 'chains', color: '#3a3a3e' },
        { piece: 'shoulderCape', color: '#161414' },
      ],
    },
  },
  stats: {
    maxHp: 2520, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 150, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 100, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'call_the_genin',
      name: 'Call the Genin',
      maxCasts: 2,
      description:
        'Summons {0.0} Genin nearby to fight for him. He can do this up to {maxCasts} times a fight.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'jonin_genin',
              count: 2,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'shadow_ward',
      name: 'Shadow Ward',
      role: 'Keeps two allies alive past a killing blow.',
      description:
        'When combat begins, [shield:wards] {0.0.target.count} random allies. The first hit that would kill a warded ally leaves it at 1 health instead.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: {
                kind: 'random',
                team: 'allies',
                count: 2,
                excludeSelf: true,
              },
              effects: [
                {
                  type: 'deathWard',
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** Eastern Dynasty lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});

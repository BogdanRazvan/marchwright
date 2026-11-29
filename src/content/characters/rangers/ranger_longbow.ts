import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ranger_longbow',
  name: 'Longbowman',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Crossbow', 'Round_Shield'],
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
    hue: 74,
    accentHue: 141,
    tone: 0.82,
    gild: false,
    color: '#4f8a3c',
    height: 1.04,
    projectile: 'bolt',
    feel: {
      weight: 0.9,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.5, legs: 2, torso: 1.25, arms: 1.2, bulk: 1.15, hips: 1.05, hunch: 0 },
      parts: { torso: 'Barbarian' },
      head: {
        shape: 'broad',
        skin: '#c48a6c',
        nose: 'broad',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#7a4a1a',
        beard: 'full',
      },
      garb: [
        { piece: 'quiver', color: '#4a3624' },
        { piece: 'belt', color: '#5a4028' },
      ],
    },
  },
  stats: {
    maxHp: 525, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 66, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'aimed_shot',
      name: 'Aimed Shot',
      description: 'Takes aim at the farthest enemy and shoots it for {0.0} damage.',
      steps: [
        {
          target: {
            kind: 'farthest',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                flat: [280, 476, 882, 1638],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['keen_longbowman', 'thornbound_longbowman'],
  stars: 1,
  rarity: 'rare',
});

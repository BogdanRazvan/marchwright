import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a bone bishop with an open book of rites. */
export default defineCharacter({
  id: 'bone_bishop',
  name: 'Bone Bishop',
  faction: 'barrow',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Skeleton_Mage',
    props: ['Tome', 'Skeleton_Mage_Hat', 'Shroud_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Spellcast_Long',
      cast: 'Spellcast_Summon',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_C_Skeletons',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 95,
    accentHue: 40,
    tone: 0.58,
    gild: false,
    color: '#bcc8a4',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#d8e2c4',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.9,
        torso: 1.15,
        arms: 1.0,
        bulk: 0.9,
        hips: 1.0,
        hunch: 0.2,
      },
      head: 'own',
      garb: [
        {
          piece: 'robe',
          color: '#3e3a2e',
        },
        {
          piece: 'beads',
          color: '#d8d0bc',
        },
        {
          piece: 'collar',
          color: '#6c6048',
        },
      ],
    },
  },
  stats: {
    maxHp: 2490, // health
    armor: 16, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 175, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 75, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'bone_ward_bone_bishop',
      name: 'Bone Ward',
      headline: 'Shield nearby allies',
      description:
        '[shield:{0.0} shield] on him and allies within {0.target.radius} cell for [time:{0.0.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'allies',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                flat: 300,
              },
              durationSec: 4,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'offering',
      name: 'Offering',
      role: 'Gives the weak to the grave so the strong may stand.',
      headline: 'Sacrifice for shields',
      description:
        "Every {triggers.0.intervalSec}s he consumes your weakest summon (or an ally under {0.0.0.belowPct}%): the most hurt other ally gets [shield:a shield of {0.0.0.shieldPct}% of that unit's health].",
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 5,
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'offering',
                  belowPct: 25,
                  shieldPct: 40,
                  durationSec: 4,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['charnel_pontiff'],
  stars: 2,
  rarity: 'rare',
});

import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a death knight with a great axe, the risen gathered round him. */
export default defineCharacter({
  id: 'death_knight',
  name: 'Death Knight',
  faction: 'barrow',
  class: 'vanguard',
  styles: ['tank', 'summoner'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['Greataxe', 'Skeleton_Warrior_Helmet', 'Skeleton_Warrior_Cloak'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 110,
    accentHue: 280,
    tone: 0.42,
    gild: false,
    color: '#a4b294',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#d8e2c4',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 2.0,
        torso: 1.4,
        arms: 1.2,
        bulk: 1.2,
        hips: 1.05,
        hunch: 0.1,
      },
      head: 'own',
      garb: [
        {
          piece: 'tabard',
          color: '#22281e',
        },
        {
          piece: 'spikedPauldrons',
          color: '#3e3e3c',
        },
        {
          piece: 'gorget',
          color: '#5a5a56',
        },
      ],
    },
  },
  stats: {
    maxHp: 2350, // health
    armor: 60, // reduces physical damage (basic attacks, bleed)
    magicResist: 28, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 130, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'death_grip_death_knight',
      name: 'Death Grip',
      headline: 'Drag the back line',
      description: 'Drags the farthest enemy to him: [dmg:{0.1} damage], [stun:stunned {0.2}s].',
      steps: [
        {
          target: {
            kind: 'farthest',
            team: 'enemies',
          },
          effects: [
            {
              type: 'pull',
              cells: 8,
            },
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                flat: 120,
                ap: true,
              },
            },
            {
              type: 'stun',
              durationSec: 1,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'unholy_aura',
      name: 'Unholy Aura',
      role: 'A banner for the risen: the dead fight harder around him.',
      headline: 'Empowers nearby summons',
      description:
        'Your summons within {triggers.0.steps.0.target.radius} cells: [buff:+{0.0.0.buff.stats.pct.attackSpeed}% attack speed] and no decay.',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 0.5,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 2,
                team: 'allies',
                summonsOnly: true,
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'unholy_aura',
                    durationSec: 0.6,
                    stacking: 'refresh',
                    stats: {
                      pct: {
                        attackSpeed: 30,
                        decayPct: -100,
                      },
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['dread_knight'],
  stars: 2,
  rarity: 'rare',
});

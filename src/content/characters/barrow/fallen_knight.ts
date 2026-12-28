import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a fallen knight in black iron, still swinging his greatsword. */
export default defineCharacter({
  id: 'fallen_knight',
  name: 'Fallen Knight',
  faction: 'barrow',
  class: 'vanguard',
  styles: ['tank', 'summoner'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['Greatsword', 'Skeleton_Warrior_Helmet'],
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
    tone: 0.45,
    gild: false,
    color: '#9aa88a',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#d8e2c4',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 1.95,
        torso: 1.3,
        arms: 1.15,
        bulk: 1.1,
        hips: 1.0,
        hunch: 0.15,
      },
      head: 'own',
      garb: [
        {
          piece: 'tabard',
          color: '#2a2e26',
        },
        {
          piece: 'pauldrons',
          color: '#4a4a48',
        },
      ],
    },
  },
  stats: {
    maxHp: 949, // health
    armor: 40, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 61, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'death_grip',
      name: 'Death Grip',
      description:
        'Drags the farthest enemy to him, past anyone in the way. It takes [dmg:{0.1} damage] and is [stun:stunned for {0.2}s].',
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
              over: true,
            },
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                flat: 60,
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
      description:
        "Your summons within {0.0.target.radius} cells of him attack [buff:{0.0.0.buff.stats.pct.attackSpeed}% faster], and skeletons don't decay (lose health over time).",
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
                        attackSpeed: 20,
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
  upgrade: ['death_knight'],
  stars: 1,
  rarity: 'rare',
});

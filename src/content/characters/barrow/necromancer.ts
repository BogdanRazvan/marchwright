import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a necromancer with a skull staff, reading the names of the dead. */
export default defineCharacter({
  id: 'necromancer',
  name: 'Necromancer',
  faction: 'barrow',
  class: 'mystic',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Mage',
    props: ['Staff', 'Tome', 'Skeleton_Mage_Hat'],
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
    hue: 270,
    accentHue: 130,
    tone: 0.5,
    gild: false,
    color: '#b8b0d0',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#d8e2c4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.62,
        legs: 1.9,
        torso: 1.15,
        arms: 1.05,
        bulk: 0.88,
        hips: 0.9,
        hunch: 0.2,
      },
      head: 'own',
      garb: [
        {
          piece: 'robe',
          color: '#3a2e4a',
        },
        {
          piece: 'tome',
          color: '#5a4a6a',
        },
      ],
    },
  },
  stats: {
    maxHp: 850, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 28, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 62, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'raise_champion',
      name: 'Raise Champion',
      description:
        'Deals [magic:{0.0} magic damage]. The strongest fallen friend or foe rises as his one champion at [buff:{1.0} strength]. A stronger living champion [heal:heals fully] instead.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                flat: 100,
              },
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'raiseChampion',
              statPct: 45,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'phylactery',
      name: 'Phylactery',
      role: 'Kill him and his soul waits in the jar.',
      description:
        'The first time he dies each fight, he becomes a phylactery. He [heal:returns with {reassemble.hpPct}% health] after [time:{reassemble.sec}s], unless enemies hit it {reassemble.hits} times first.',
      reassemble: {
        hits: 4,
        sec: 6,
        hpPct: 50,
        look: 'phylactery',
      },
    },
  },
  upgrade: ['lich'],
  stars: 1,
  rarity: 'legendary',
});

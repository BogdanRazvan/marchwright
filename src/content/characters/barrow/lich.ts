import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a lich with a skull staff. */
export default defineCharacter({
  id: 'lich',
  name: 'Lich',
  faction: 'barrow',
  class: 'mystic',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Skeleton_Mage',
    props: ['Staff', 'Skeleton_Mage_Hat', 'Shroud_Cape'],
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
    tone: 0.48,
    gild: false,
    color: '#c0b8dc',
    height: 1.08,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#d8e2c4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 2.0,
        torso: 1.2,
        arms: 1.1,
        bulk: 0.92,
        hips: 0.95,
        hunch: 0.1,
      },
      head: 'own',
      garb: [
        {
          piece: 'robe',
          color: '#2e2440',
        },
        {
          piece: 'lantern',
          color: '#7cf0a8',
        },
        {
          piece: 'collar',
          color: '#5a4a6a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2400, // health
    armor: 22, // reduces physical damage (basic attacks, bleed)
    magicResist: 38, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 150, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'raise_champion_lich',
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
                flat: 200,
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
              statPct: 70,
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
        hits: 5,
        sec: 6,
        hpPct: 50,
        look: 'phylactery',
      },
    },
  },
  upgrade: ['archlich'],
  stars: 2,
  rarity: 'legendary',
});

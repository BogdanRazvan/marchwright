import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): the archlich, crowned in gold, master of every grave. */
export default defineCharacter({
  id: 'archlich',
  name: 'Archlich',
  faction: 'barrow',
  class: 'mystic',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Skeleton_Mage',
    props: ['Staff', 'Tome', 'Skeleton_Mage_Hat', 'Shroud_Cape'],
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
    tone: 0.46,
    gild: true,
    color: '#ccc4e8',
    height: 1.15,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#d8e2c4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 2.15,
        torso: 1.25,
        arms: 1.15,
        bulk: 0.95,
        hips: 1.0,
        hunch: 0.05,
      },
      head: 'own',
      garb: [
        {
          piece: 'robe',
          color: '#241c36',
        },
        {
          piece: 'lantern',
          color: '#8cffb8',
        },
        {
          piece: 'collar',
          color: '#8a7a50',
        },
        {
          piece: 'chains',
          color: '#6a5a80',
        },
      ],
    },
  },
  stats: {
    maxHp: 5360, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 48, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 335, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 75, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'soul_chains_archlich',
      name: 'Soul Chains',
      description:
        'Chains the {0.target.max} nearest enemies for [time:{0.1}s]: [magic:{0.0} magic damage] each, and [dmg:{0.1.sharePct}% of what one loses] hits the others. One that dies chained rises as your minion.',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 8, team: 'enemies', max: 3 },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { flat: 420 } },
            { type: 'soulChain', durationSec: 5, sharePct: 50, raises: 'risen_minion' },
          ],
        },
      ],
    },
    passive: {
      id: 'phylactery',
      name: 'Phylactery',
      role: 'The dead wake him.',
      description:
        'Once a fight, he becomes a phylactery: [heal:back with {reassemble.hpPct}% health] in [time:{reassemble.sec}s], [time:{reassemble.soonerSec}s] sooner per death, unless hit {reassemble.hits} times. Whoever hits it is chained.',
      reassemble: {
        hits: 6,
        sec: 8,
        hpPct: 50,
        look: 'phylactery',
        soonerSec: 2,
        chain: { type: 'soulChain', durationSec: 5, sharePct: 50, raises: 'risen_minion' },
      },
    },
  },
  upgrade: [],
  /** Barrow Host lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});

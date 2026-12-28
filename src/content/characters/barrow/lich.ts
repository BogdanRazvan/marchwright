import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a lich with a skull staff. */
export default defineCharacter({
  id: 'lich',
  name: 'Lich',
  faction: 'barrow',
  class: 'mystic',
  styles: ['dps', 'disabler'],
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
    maxHp: 2430, // health
    armor: 22, // reduces physical damage (basic attacks, bleed)
    magicResist: 38, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 160, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 75, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'soul_chains_lich',
      name: 'Soul Chains',
      description:
        'Chains the {0.target.max} nearest enemies for [time:{0.1}s]: [magic:{0.0} magic damage] each, and [dmg:{0.1.sharePct}% of what one loses] hits the others. One that dies chained rises as your minion.',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 8, team: 'enemies', max: 3 },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { flat: 165 } },
            { type: 'soulChain', durationSec: 5, sharePct: 42, raises: 'risen_minion' },
          ],
        },
      ],
    },
    passive: {
      id: 'phylactery',
      name: 'Phylactery',
      role: 'The dead wake him.',
      description:
        'Once a fight, he becomes a phylactery. He [heal:returns with {reassemble.hpPct}% health] in [time:{reassemble.sec}s], [time:{reassemble.soonerSec}s] sooner for each unit that dies, unless enemies hit it {reassemble.hits} times.',
      reassemble: { hits: 5, sec: 8, hpPct: 50, look: 'phylactery', soonerSec: 2 },
    },
  },
  upgrade: ['archlich'],
  stars: 2,
  rarity: 'legendary',
});

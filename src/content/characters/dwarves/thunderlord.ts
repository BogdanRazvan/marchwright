import { defineCharacter } from '../define';

/** Thunderer at three stars: the blast sets them alight (spec 0112) */
export default defineCharacter({
  id: 'thunderlord',
  name: 'Thunderlord',
  faction: 'dwarves',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Crossbow', 'Rogue_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Ranged_Shoot',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Ranged_Shooting',
      cast: '2H_Ranged_Shooting',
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
    hue: 40,
    accentHue: null,
    tone: 1,
    gild: true,
    color: '#c9853e',
    height: 0.9,
    projectile: 'ball',
    feel: { weight: 1.6, impact: '#ffb060', debris: 'holy' },
    figure: {
      build: { head: 0.56, legs: 1.4, torso: 1.2, arms: 1.05, bulk: 1.35, hips: 1.25, hunch: 0 },
      head: {
        shape: 'square',
        skin: '#a8785a',
        nose: 'broad',
        brow: 1,
        hair: 'long',
        hairColor: '#f4f0e8',
        beard: 'forked',
        headwear: 'crest',
        headwearColor: '#c9853e',
      },
      garb: [
        { piece: 'bandolier', color: '#c9853e' },
        { piece: 'spikedPauldrons', color: '#8a5324' },
        { piece: 'shoulderCape', color: '#5a3826' },
      ],
    },
  },
  stats: {
    maxHp: 2836, // health
    armor: 32, // reduces physical damage (basic attacks, bleed)
    magicResist: 18, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 342, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'both_barrels_thunder',
      name: 'Dragon Barrels',
      description:
        'Blasts his target and enemies next to it for [dmg:{0.0}] and [burn:{0.2.perSec}] for [time:{0.2.durationSec}s]. Pushes them back {0.1} cell; any that cannot move are [stun:stunned {0.1.stunIfBlocked}s].',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 130 } },
            },
            { type: 'knockback', cells: 1, stunIfBlocked: 1 },
            { type: 'ailment', element: 'fire', dps: { flat: 30 }, stacks: 2 },
          ],
        },
      ],
    },
    passive: {
      id: 'kickback',
      name: 'Kickback',
      role: 'Shoves back whatever comes close.',
      description:
        'Every {0.everyN}rd shot that hits pushes the target back {0.0.0} cell, along with every enemy lined up behind it.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            { target: { kind: 'eventTarget' }, effects: [{ type: 'knockback', cells: 1, domino: true }] },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'common',
  lineEnds: true,
});

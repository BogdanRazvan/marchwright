import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'daimyo',
  name: 'Daimyo',
  faction: 'empire',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Spear', 'Knight_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Stab',
      attack2: '2H_Melee_Attack_Chop',
      attack3: '1H_Melee_Attack_Chop',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 356,
    accentHue: 45,
    tone: 1.0,
    gild: true,
    color: '#c0392b',
    height: 1.15,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#ffd27a',
      debris: 'ember',
    },
    figure: {
      build: { head: 0.47, legs: 2.05, torso: 1.3, arms: 1.1, bulk: 1.25, hips: 1.15, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Knight', legs: 'Knight' },
      head: {
        shape: 'long',
        skin: '#b48c64',
        nose: 'long',
        brow: 0.7,
        jaw: 'strong',
        eyes: 'slits',
        beard: 'forked',
        hairColor: '#1a1410',
        mask: 'menpo',
        maskColor: '#6a1a16',
        headwear: 'kabuto',
        headwearColor: '#161414',
      },
      garb: [
        { piece: 'banner', color: '#c9a24a' },
        { piece: 'spikedPauldrons', color: '#6a1a16' },
        { piece: 'tassets', color: '#161414' },
        { piece: 'mantle', color: '#3a1010' },
      ],
    },
  },
  stats: {
    maxHp: 3400, // health
    armor: 70, // reduces physical damage (basic attacks, bleed)
    magicResist: 40, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 190, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 2, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sweeping_yari',
      name: 'Sweeping Yari',
      description:
        'Every enemy within {0.target.radius} cells: [dmg:{0.0} damage], [dmg:bleed {0.1} per cell] for [time:{0.1.durationSec}s], hurled back {0.2} cell.',
      headline: 'Spinning sweep',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 420, ap: true } },
            {
              type: 'dot',
              id: 'bleed',
              dps: { flat: 70 },
              durationSec: 5,
              damageType: 'physical',
              onMove: true,
            },
            { type: 'knockback', cells: 1 },
          ],
        },
      ],
    },
    passive: {
      id: 'piercing_yari',
      name: 'Piercing Yari',
      role: 'Each thrust runs through to the foe behind.',
      description:
        'At 2 cells [dmg:+{stats.flat.reachBonus}% damage]. Hits [dmg:bleed {0.0.0}/cell] [time:{0.0.0.durationSec}s] and run through to the foe behind: [dmg:{0.1.0}], same bleed.',
      headline: 'Thrusts pierce and bleed',
      stats: { flat: { reachBonus: 80 } },
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'dot',
                  id: 'bleed',
                  dps: { flat: 40 },
                  durationSec: 4,
                  damageType: 'physical',
                  onMove: true,
                },
              ],
            },
            {
              target: { kind: 'line', team: 'enemies', beyond: 1, first: true },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 80 } },
                },
                {
                  type: 'dot',
                  id: 'bleed',
                  dps: { flat: 40 },
                  durationSec: 4,
                  damageType: 'physical',
                  onMove: true,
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
  rarity: 'rare',
});

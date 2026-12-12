import { defineCharacter } from '../define';

/** Swiftbow at three stars: at full speed her shots split between three enemies. */
export default defineCharacter({
  id: 'stormbow',
  name: 'Stormbow',
  faction: 'elves',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // A gold crown over long pale hair, a leaf green cape and a great gold bow.
    body: 'Rogue',
    props: ['Bow', 'Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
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
    hue: 100,
    accentHue: 85,
    tone: 1.1,
    gild: true,
    color: '#8fcf6a',
    height: 1.08,
    projectile: 'bolt',
    feel: { weight: 0.6, impact: '#d8f5b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.3, torso: 1.2, arms: 1.2, bulk: 0.9, hips: 0.85, hunch: 0 },
      head: {
        shape: 'long',
        skin: '#f0d2b4',
        nose: 'small',
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        ears: 'pointed',
        hair: 'long',
        hairColor: '#f4dc98',
        headwear: 'crown',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'shoulderCape', color: '#3a7038' },
        { piece: 'bracers', color: '#e0b050' },
        { piece: 'pauldrons', color: '#e0b050' },
      ],
    },
  },
  stats: {
    maxHp: 1920, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 18, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.9, // cells per second
    turnSpeed: 720, // degrees per second (fast)
    attackDamage: 125, // per basic attack: small bites
    attackSpeed: 2, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 140, // casts its ability when mana is full: about 7 seconds at this speed
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'swift_volley_stormbow',
      name: 'Four on the String',
      description:
        'Four extra arrows at once, each a [dmg:basic attack]. They fly on and hit the enemy behind too.',
      headline: 'Arrows fly through',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'extraAttack' },
            { type: 'extraAttack' },
            { type: 'extraAttack' },
            { type: 'extraAttack' },
          ],
        },
        {
          target: { kind: 'line', team: 'enemies', first: true, beyond: 8 },
          effects: [
            { type: 'extraAttack' },
            { type: 'extraAttack' },
            { type: 'extraAttack' },
            { type: 'extraAttack' },
          ],
        },
      ],
    },
    passive: {
      id: 'splitting_storm',
      name: 'Splitting Storm',
      role: 'At full speed, every third shot splits.',
      description:
        'Attacks in a row on one enemy: [buff:+{stats.flat.rampAttackSpeed}% attack speed], up to [buff:{stats.flat.rampCap}%]. At full speed, every {0.everyN}rd hit also strikes {0.0.target.count} nearby enemies: [dmg:{0.0.0}].',
      headline: 'Shots that split',
      stats: { flat: { rampAttackSpeed: 5, rampCap: 35 } },
      triggers: [
        {
          trigger: 'onAttackHit',
          atFullRamp: true,
          everyN: 3,
          steps: [
            {
              target: { kind: 'nearestTo', origin: 'eventTarget', team: 'enemies', count: 2 },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 100 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});

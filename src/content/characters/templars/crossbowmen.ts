import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'crossbowmen',
  name: 'Crossbowmen',
  faction: 'templars',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // Heavy armor and a crossbow.
    body: 'Knight',
    props: ['2H_Crossbow', 'Knight_Cape'],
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
    hue: null,
    accentHue: null,
    tone: 1,
    gild: true,
    color: '#d8c98f',
    height: 1.12,
    projectile: 'quarrel',
    feel: { weight: 0.9, impact: '#ffe08a', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2, torso: 1.2, arms: 1.05, bulk: 1.05, hips: 0.95, hunch: 0 },
      parts: { torso: 'Knight', legs: 'Rogue' },
      head: {
        shape: 'square',
        skin: '#b48c64',
        nose: 'hook',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'slits',
        beard: 'goatee',
        hairColor: '#1a1410',
        headwear: 'kabuto',
        headwearColor: '#7a7e84',
      },
      garb: [
        { piece: 'gorget', color: '#7a7e84' },
        { piece: 'bandolier', color: '#3a2618' },
        { piece: 'tabard', color: '#7a1a16' },
      ],
    },
  },
  stats: {
    maxHp: 2190, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 8, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 300, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
    armorPen: 0.4, // ignores 40% of the target's armor
  },
  abilities: {
    cast: {
      id: 'piercing_bolt',
      name: 'Piercing Bolt',
      description:
        'Shoots his target for [dmg:{0.0} damage], ignoring armor, and pushes it back {0.1} cell. If there is no room behind it, it is [stun:stunned for {0.1.stunIfBlocked}s] instead.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'true', amount: { flat: 520 } },
            { type: 'knockback', cells: 1, stunIfBlocked: 1 },
          ],
        },
      ],
    },
    passive: {
      id: 'armor_piercer',
      name: 'Armor Piercer',
      role: 'Punches through plate.',
      description: "His attacks ignore [dmg:40% of the target's armor].",
    },
  },
  upgrade: [],
  /** The templar lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});

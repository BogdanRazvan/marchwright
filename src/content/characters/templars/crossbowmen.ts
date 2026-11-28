import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'crossbowmen',
  name: 'Crossbowmen',
  faction: 'templars',
  role: 'marksman',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // Heavy armor and a crossbow.
    body: 'Knight',
    props: ['2H_Crossbow', 'Knight_Helmet', 'Knight_Cape'],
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
    projectile: 'bolt',
    feel: { weight: 0.9, impact: '#ffe08a', debris: 'holy' },
  },
  stats: {
    maxHp: 1500, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 8, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 230, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
    armorPen: 0.4, // ignores 40% of the target's armor
  },
  abilities: {
    cast: {
      id: 'piercing_bolt',
      name: 'Piercing Bolt',
      description:
        "A bolt that ignores armor for {0.0} damage and pushes its target back 1 cell, or stuns it for 1s if it can't be pushed.",
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'true', amount: { flat: 520, ap: true } },
            { type: 'knockback', cells: 1, stunIfBlocked: 1 },
          ],
        },
      ],
    },
    passive: {
      id: 'armor_piercer',
      name: 'Armor Piercer',
      role: 'Punches through plate.',
      description: "His attacks ignore 40% of the target's armor.",
    },
  },
  upgrade: [],
  /** The templar lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});

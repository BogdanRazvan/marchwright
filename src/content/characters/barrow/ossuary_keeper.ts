import { defineCharacter } from '../define';

/** The Barrow Host (spec 0050): the Ossuary Keeper, gilded bones, a cloak of shrouds, keeper of every grave. */
export default defineCharacter({
  id: 'ossuary_keeper',
  name: 'Ossuary Keeper',
  faction: 'barrow',
  class: 'herald',
  styles: ['summoner', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['Shovel', 'Skeleton_Minion_Cloak'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: '1H_Melee_Attack_Stab',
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
    hue: 95,
    accentHue: 140,
    tone: 0.6,
    gild: true,
    color: '#b8c8a0',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.9, impact: '#d8e2c4', debris: 'holy' },
    figure: {
      build: { head: 0.56, legs: 1.85, torso: 1.15, arms: 1.1, bulk: 0.95, hips: 1, hunch: 0.25 },
      head: 'own',
      garb: [
        { piece: 'robe', color: '#2e2a22' },
        { piece: 'mantle', color: '#d8d0bc' },
        { piece: 'chains', color: '#9aa98a' },
      ],
    },
  },
  stats: {
    maxHp: 2760, // health
    armor: 22, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 176, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 65, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'dig_keeper',
      name: 'Dig',
      description:
        'Digs up {0.0.count} skeleton minions nearby. For each over his limit of {0.0.max}, his most hurt old one bursts to make room: [dmg:{0.0.burst.damage} damage] to enemies next to it.',
      // The cap is Grave Robber's; `max` repeats it so the text can name it.
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            { type: 'summon', unit: 'risen_minion', count: 2, max: 4, burst: { damage: 120, radius: 1 } },
          ],
        },
      ],
    },
    passive: {
      id: 'grave_robber',
      name: 'Grave Robber',
      role: 'Every death near him is another body for the Host.',
      description:
        'Units (not summoned) that die within {graveRobber.radius} cells or by his skeletons rise as his, {graveRobber.maxMinions} at most. A dead one [shield:blocks the next attack] on the most hurt ally.',
      graveRobber: { unit: 'risen_minion', radius: 2, maxMinions: 4, minionRadius: 1 },
      triggers: [
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: { kind: 'lowest', team: 'allies', by: 'hpPct', includeSelf: true },
              effects: [{ type: 'block', attacks: 1 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** Barrow Host lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});

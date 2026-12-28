import { defineCharacter } from '../define';

/** The Barrow Host (spec 0050): a bone collector in a hooded grave cloak, bones strung at his belt. */
export default defineCharacter({
  id: 'bone_collector',
  name: 'Bone Collector',
  faction: 'barrow',
  class: 'herald',
  styles: ['summoner', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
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
    gild: false,
    color: '#a8b890',
    height: 0.95,
    projectile: 'orb',
    feel: { weight: 0.9, impact: '#d8e2c4', debris: 'holy' },
    figure: {
      build: { head: 0.58, legs: 1.8, torso: 1.1, arms: 1.05, bulk: 0.9, hips: 1, hunch: 0.3 },
      head: 'own',
      garb: [
        { piece: 'robe', color: '#3e3a2e' },
        { piece: 'beads', color: '#d8d0bc' },
        { piece: 'satchel', color: '#3a3428' },
      ],
    },
  },
  stats: {
    maxHp: 1420, // health
    armor: 16, // reduces physical damage (basic attacks, bleed)
    magicResist: 22, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 95, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'dig_collector',
      name: 'Dig',
      description:
        'Digs up a skeleton minion to fight for him (max {0.0.max} summons at once). At the max, the most hurt old one bursts: [dmg:{0.0.burst.damage} damage] to enemies next to it.',
      // The cap is Grave Robber's; `max` repeats it so the text can name it.
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            { type: 'summon', unit: 'risen_minion', count: 1, max: 2, burst: { damage: 90, radius: 1 } },
          ],
        },
      ],
    },
    passive: {
      id: 'grave_robber',
      name: 'Grave Robber',
      role: 'Every death near him is another body for the Host.',
      description:
        'Units (not summoned) that die within {graveRobber.radius} cells rise as his skeletons (max {graveRobber.maxMinions} summons at once). A dead one [shield:blocks the next attack] on the most hurt ally.',
      graveRobber: { unit: 'risen_minion', radius: 2, maxMinions: 2 },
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
  upgrade: ['ossuary_keeper'],
  stars: 2,
  rarity: 'common',
});

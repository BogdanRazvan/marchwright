import { defineCharacter, hiddenSkills } from '../define';
import { hit } from '../../elements';

/** An act 2 boss (spec 0153): a lich queen who ties your team's fate together. */
export default defineCharacter({
  id: 'pale_empress',
  name: 'The Pale Empress',
  faction: 'barrow',
  styles: ['disabler', 'support'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 60,
  unlocked: true,
  looks: {
    body: 'Skeleton_Mage',
    props: ['Staff', 'Shroud_Cape'],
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
    hue: 200,
    accentHue: 280,
    tone: 0.95,
    gild: true,
    color: '#d4dcec',
    height: 1.85,
    projectile: 'orb',
    feel: { weight: 1.6, impact: '#dfe8ff', debris: 'arcane' },
    figure: {
      build: { head: 0.48, legs: 2.3, torso: 1.3, arms: 1.25, bulk: 0.85, hips: 0.95, hunch: 0 },
      head: {
        shape: 'skull',
        skin: '#e6e4dc',
        eyes: 'glow',
        eyeColor: '#9ec8ff',
        hair: 'long',
        hairColor: '#f0eee8',
        mask: 'veil',
        maskColor: '#cfd6e6',
        headwear: 'crown',
        headwearColor: '#d8dce8',
      },
      garb: [
        { piece: 'robe', color: '#d4d2cc' },
        { piece: 'collar', color: '#8a94b0' },
        { piece: 'beads', color: '#5a4a7a' },
      ],
    },
  },
  stats: {
    maxHp: 11600, // health
    armor: 58, // reduces physical damage (basic attacks, bleed)
    magicResist: 50, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 240, // degrees per second
    attackDamage: 195, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // its skills run on timers
    startingMana: 0,
  },
  abilities: { cast: hiddenSkills('pale_empress') },
  bossSkills: [
    {
      id: 'empress_chains',
      name: 'Soul Chains',
      description:
        'Chains {0.target.count} random enemies together for [time:{0.0}s]. When one is hurt, the others take [dmg:{0.0.sharePct}% of that damage].',
      everySec: 8,
      steps: [
        {
          target: { kind: 'random', team: 'enemies', count: 3 },
          effects: [{ type: 'soulChain', durationSec: 4, sharePct: 30 }],
        },
      ],
    },
    {
      id: 'bone_runes',
      name: 'Bone Runes',
      description:
        'Carves {0.0} runes by her target. Stepping on one deals [magic:{0.0.step.0} magic damage]. After [time:{0.0.durationSec}s], they explode and deal [magic:{0.0.burst.0} magic damage] on and next to them.',
      everySec: 6,
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'rune', count: 3, durationSec: 3, step: [hit('magic', 380)], burst: [hit('magic', 380)] },
          ],
        },
      ],
    },
    {
      id: 'stolen_crown',
      name: 'Stolen Crown',
      description:
        'Takes every [buff:buff] from the enemy with the most stars and [stun:stuns it for {0.1}s].',
      everySec: 8,
      steps: [
        {
          target: { kind: 'mostStars', team: 'enemies' },
          effects: [{ type: 'stealBuffs' }, { type: 'stun', durationSec: 1 }],
        },
      ],
    },
    {
      id: 'life_tithe',
      name: 'Life Tithe',
      description:
        'Deals [magic:{0.0} magic damage] to {0.target.count} random enemies and heals her for [heal:{1.0.amount.pct.value}% of her max health].',
      everySec: 6,
      steps: [
        { target: { kind: 'random', team: 'enemies', count: 2 }, effects: [hit('magic', 350)] },
        {
          target: { kind: 'self' },
          effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 4 } } }],
        },
      ],
    },
    {
      id: 'unquiet_court',
      name: 'Unquiet Court',
      description:
        'Raises {0.0} Risen Guard and {0.1} Risen Archer beside her, at most {0.0.max} of each standing.',
      everySec: 9,
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            { type: 'summon', unit: 'risen_guard', count: 1, max: 2 },
            { type: 'summon', unit: 'risen_archer', count: 1, max: 2 },
          ],
        },
      ],
    },
  ],
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});

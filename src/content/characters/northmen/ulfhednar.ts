import { defineCharacter } from '../define';
import { frost } from '../../elements';

/** Northmen (spec 0038): the top of the berserker line. */
export default defineCharacter({
  id: 'ulfhednar',
  name: 'Ulfhednar',
  faction: 'northmen',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // A horned iron cap, long dark hair, a leather jerkin under a black wolf pelt, a bandolier of throwing axes and a greataxe.
    body: 'Barbarian',
    props: ['2H_Axe', 'Barbarian_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: 'Throw',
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
    hue: 12,
    accentHue: 205,
    tone: 0.7,
    gild: true,
    color: '#c0503a',
    height: 1.2,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#ffb4a0',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.52, legs: 2.1, torso: 1.5, arms: 1.3, bulk: 1.25, hips: 1.05, hunch: 0.15 },
      head: {
        shape: 'broad',
        skin: '#d4a888',
        nose: 'long',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#9ad8ff',
        hair: 'long',
        hairColor: '#443a32',
        beard: 'forked',
        scar: true,
        headwear: 'horns',
        headwearColor: '#d8d0bc',
      },
      garb: [
        { piece: 'mantle', color: '#3c3a38' },
        { piece: 'bandolier', color: '#4a3424' },
        { piece: 'chains', color: '#8a8680' },
        { piece: 'bracers', color: '#3a2a1e' },
      ],
    },
  },
  stats: {
    maxHp: 2150, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 12, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.8, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 150, // per basic attack
    attackSpeed: 1.05, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 75, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'hurled_axes_storm',
      name: 'Hurled Axe',
      description:
        'Hurls three axes, at the farthest enemy, the nearest ranged enemy and a random enemy: {0.0} damage each, chilled for {0.1.durationSec}s ({0.1} frost damage a second, slowed).',
      steps: [
        {
          target: { kind: 'farthest', team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 320, ap: true } },
            frost(60, 3),
          ],
        },
        {
          target: { kind: 'nearest', team: 'enemies', ranged: true },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 320, ap: true } },
            frost(60, 3),
          ],
        },
        {
          target: { kind: 'random', team: 'enemies', count: 1 },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 320, ap: true } },
            frost(60, 3),
          ],
        },
      ],
    },
    passive: {
      id: 'blood_rage_wolf',
      name: 'Blood Rage',
      role: 'Trades his guard for speed when wounded.',
      description:
        'His attacks deal up to {stats.flat.damageWhenHurt}% more as he loses health. The first time he drops below {0.hpThreshold%} health he flies into a blood rage: {0.0.0.buff.stats.pct.attackSpeed}% faster attacks, but his armor and magic resist change by {0.0.0.buff.stats.pct.armor}% for the rest of the battle.',
      stats: { flat: { damageWhenHurt: 90 } },
      triggers: [
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.5,
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'blood_rage',
                    stats: { pct: { attackSpeed: 50, armor: -50, magicResist: -50 } },
                    stacking: 'ignore',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** The berserker line stops at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});

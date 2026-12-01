import { defineCharacter } from '../define';
import { frost } from '../../elements';

/** Northmen (spec 0038): the Bearsark evolved. */
export default defineCharacter({
  id: 'berserker',
  name: 'Berserker',
  faction: 'northmen',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // War paint, a mohawk, a grey wolf pelt, a bandolier of throwing axes and two hand axes.
    body: 'Barbarian',
    props: ['1H_Axe', '1H_Axe_Offhand', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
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
    tone: 0.6,
    gild: false,
    color: '#c0503a',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#ffb4a0',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.5, legs: 2.0, torso: 1.4, arms: 1.25, bulk: 1.15, hips: 1.0, hunch: 0.2 },
      head: {
        shape: 'gaunt',
        skin: '#dcb090',
        nose: 'hook',
        brow: 0.85,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'mohawk',
        hairColor: '#9a3a1e',
        beard: 'braided',
        scar: true,
      },
      garb: [
        { piece: 'mantle', color: '#8a8478' },
        { piece: 'bandolier', color: '#4a3424' },
        { piece: 'bracers', color: '#4a3a2a' },
        { piece: 'belt', color: '#3a2a1e' },
      ],
    },
  },
  stats: {
    maxHp: 1150, // health
    armor: 12, // reduces physical damage (basic attacks, bleed)
    magicResist: 8, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.8, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 92, // per basic attack
    attackSpeed: 1.05, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 75, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'hurled_axes',
      name: 'Hurled Axe',
      description:
        'Hurls two axes, one at the farthest enemy and one at the nearest ranged enemy: {0.0} damage each, chilled for {0.1.durationSec}s ({0.1} frost damage a second, slowed).',
      steps: [
        {
          target: { kind: 'farthest', team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 130, ap: true } },
            frost(35, 3),
          ],
        },
        {
          target: { kind: 'nearest', team: 'enemies', ranged: true },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 130, ap: true } },
            frost(35, 3),
          ],
        },
      ],
    },
    passive: {
      id: 'blood_rage',
      name: 'Blood Rage',
      role: 'Trades his guard for speed when wounded.',
      description:
        'His attacks deal up to {stats.flat.damageWhenHurt}% more as he loses health. The first time he drops below {0.hpThreshold%} health he flies into a blood rage: {0.0.0.buff.stats.pct.attackSpeed}% faster attacks, but his armor and magic resist change by {0.0.0.buff.stats.pct.armor}% for the rest of the battle.',
      stats: { flat: { damageWhenHurt: 75 } },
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
                    stats: { pct: { attackSpeed: 40, armor: -50, magicResist: -50 } },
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
  upgrade: ['ulfhednar'],
  stars: 2,
  rarity: 'common',
});

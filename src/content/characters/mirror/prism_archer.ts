import { defineCharacter } from '../define';

/** The top of the Shard Thrower line (spec 0123): light breaks into colours where her arrows land. */
export default defineCharacter({
  id: 'prism_archer',
  name: 'Prism Archer',
  faction: 'mirror',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow', 'Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    hue: 192,
    accentHue: 40,
    tone: 0.72,
    gild: true,
    color: '#7fa3bd',
    height: 1.0,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#cfe4f5',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 2.05,
        torso: 1.08,
        arms: 1.02,
        bulk: 0.86,
        hips: 0.88,
        hunch: 0.16,
      },
      head: {
        shape: 'gaunt',
        skin: '#dcbc9c',
        nose: 'small',
        brow: 0.7,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#e0c8ff',
        hair: 'long',
        hairColor: '#e8eef2',
        headwear: 'circlet',
        headwearColor: '#cfe4f5',
      },
      garb: [
        {
          piece: 'quiver',
          color: '#cfe4f5',
        },
        {
          piece: 'bracers',
          color: '#a8b4bc',
        },
        {
          piece: 'scarf',
          color: '#e0c8ff',
        },
        {
          piece: 'shoulderCape',
          color: '#7fa3bd',
        },
      ],
    },
  },
  stats: {
    maxHp: 3186,
    armor: 28,
    magicResist: 24,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 265,
    attackSpeed: 0.85,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'shatter_prism_archer',
      name: 'Shatter',
      description:
        'Pulls back all his shards: [dmg:{0.0}] per shard stuck in an enemy, [dmg:{0.0.cut.pct.value}%] once to others by their path. If he hits {0.0.mirrorAt} or more, he gets [buff:a mirror].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'recall',
              buff: 'lodged_shard',
              amount: { pct: { of: 'selfAttackDamage', value: 55 } },
              cut: { pct: { of: 'selfAttackDamage', value: 80 } },
              mirrorAt: 3,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'splinters',
      name: 'Splinters',
      role: 'Every shot leaves glass behind.',
      description:
        'Each hit lodges a glass shard in the target, up to {0.0.0.buff.maxStacks}. When an enemy with shards dies, they fly into enemies near it: [dmg:{1.0.0}] each.',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'buff',
                  buff: { id: 'lodged_shard', stacking: 'stack', perCaster: true, maxStacks: 6 },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onEnemyDeath',
          targetHas: 'lodged_shard',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'scatter',
                  buff: { id: 'lodged_shard', stacking: 'stack', perCaster: true, maxStacks: 6 },
                  amount: { pct: { of: 'selfAttackDamage', value: 30 } },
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

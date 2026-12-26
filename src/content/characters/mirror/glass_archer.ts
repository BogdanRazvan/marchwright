import { defineCharacter } from '../define';

/** The Shard Thrower evolved (spec 0123): bigger bursts. */
export default defineCharacter({
  id: 'glass_archer',
  name: 'Glass Archer',
  faction: 'mirror',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 4,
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
    hue: 194,
    accentHue: 40,
    tone: 0.72,
    gild: false,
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
        head: 0.54,
        legs: 2.0,
        torso: 1.05,
        arms: 1.0,
        bulk: 0.85,
        hips: 0.86,
        hunch: 0.14,
      },
      head: {
        shape: 'gaunt',
        skin: '#e8c8a8',
        nose: 'long',
        brow: 0.6,
        jaw: 'pointed',
        eyes: 'lens',
        eyeColor: '#cfe4f5',
        hair: 'braid',
        hairColor: '#c8c0b0',
        headwear: 'hood',
        headwearColor: '#7fa3bd',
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
          color: '#cfe4f5',
        },
      ],
    },
  },
  stats: {
    maxHp: 1546,
    armor: 20,
    magicResist: 18,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 141,
    attackSpeed: 0.82,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'shatter_glass_archer',
      name: 'Shatter',
      description:
        "Pulls back all his shards. An enemy takes [dmg:{0.0}] per shard stuck in it; others next to the shards' path take [dmg:{0.0.cut.pct.value}%] once.",
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'recall',
              buff: 'lodged_shard',
              amount: { pct: { of: 'selfAttackDamage', value: 58 } },
              cut: { pct: { of: 'selfAttackDamage', value: 75 } },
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
                  amount: { pct: { of: 'selfAttackDamage', value: 28 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['prism_archer'],
  stars: 2,
  rarity: 'common',
});

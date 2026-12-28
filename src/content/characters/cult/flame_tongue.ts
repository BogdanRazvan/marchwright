import { defineCharacter } from '../define';

/** The Ember Monk evolved (spec 0122): his fire reaches further. */
export default defineCharacter({
  id: 'flame_tongue',
  name: 'Flame Tongue',
  faction: 'cult',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Cheer',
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
    hue: 20,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#ff8040',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 2.05,
        torso: 1.2,
        arms: 1.2,
        bulk: 0.95,
        hips: 0.86,
        hunch: 0.08,
      },
      head: {
        shape: 'long',
        skin: '#d8a47a',
        nose: 'long',
        brow: 0.7,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#ff8040',
        hair: 'topknot',
        hairColor: '#1e1a18',
        beard: 'mustache',
      },
      garb: [
        {
          piece: 'sash',
          color: '#a8321f',
        },
        {
          piece: 'bracers',
          color: '#4a4542',
        },
        {
          piece: 'beads',
          color: '#d2a43a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2190,
    armor: 28,
    magicResist: 22,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 160,
    attackSpeed: 0.92,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'dragons_breath_flame_tongue',
      name: "Dragon's Breath",
      description:
        'Fire on his target and {1.target.beyond} cells behind it: [magic:{0.0}]. The ground burns for [time:{0.1}s] and spreads toward enemies: [burn:{0.1.zone.effects.0.perSec}] for [time:{0.1.zone.effects.0.durationSec}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 120 } }, damageType: 'magic' },
            {
              type: 'blaze',
              beyond: 3,
              zone: {
                type: 'zone',
                radius: 0,
                pulses: 4,
                everySec: 1,
                effects: [
                  {
                    type: 'ailment',
                    element: 'fire',
                    dps: { pct: { of: 'selfAttackDamage', value: 14 } },
                    stacks: 1,
                  },
                  { type: 'feedEgg', amount: 1 },
                ],
                spreads: true,
              },
            },
          ],
        },
        {
          target: { kind: 'line', team: 'enemies', beyond: 3 },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 120 } }, damageType: 'magic' },
          ],
        },
      ],
    },
    passive: {
      id: 'kindled',
      name: 'Kindled',
      role: 'Burns hotter once the dragon is out.',
      description:
        'Attacks [buff:{stats.pct.attackSpeed}% faster]. Enemies his ground burns feed the egg or dragon. At the hatch, [buff:{0.0.0.buff.stats.pct.attackSpeed}% more] and his hits add [burn:{0.0.0.buff.triggers.0.steps.0.effects.0.perSec}] for [time:{0.0.0.buff.triggers.0.steps.0.effects.0.durationSec}s] (of attack damage).',
      stats: { pct: { attackSpeed: 12 } },
      triggers: [
        {
          trigger: 'onEggHatch',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'kindled',
                    stacking: 'ignore',
                    stats: { pct: { attackSpeed: 25 } },
                    triggers: [
                      {
                        trigger: 'onAttackHit',
                        steps: [
                          {
                            target: { kind: 'eventTarget' },
                            effects: [
                              {
                                type: 'ailment',
                                element: 'fire',
                                dps: { pct: { of: 'selfAttackDamage', value: 15 } },
                                stacks: 1,
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['dragon_breath'],
  stars: 2,
  rarity: 'rare',
});

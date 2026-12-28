import { defineCharacter } from '../define';

/** The top of the Ember Monk line (spec 0122): a breath that crosses the field. */
export default defineCharacter({
  id: 'dragon_breath',
  name: 'Dragon Breath',
  faction: 'cult',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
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
    hue: 22,
    accentHue: 40,
    tone: 0.72,
    gild: true,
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
        head: 0.51,
        legs: 2.1,
        torso: 1.25,
        arms: 1.25,
        bulk: 1.0,
        hips: 0.88,
        hunch: 0.1,
      },
      head: {
        shape: 'gaunt',
        skin: '#c8946a',
        nose: 'long',
        brow: 0.9,
        jaw: 'strong',
        eyes: 'glow',
        eyeColor: '#ffd040',
        hair: 'mohawk',
        hairColor: '#c8302a',
        beard: 'forked',
        mask: 'menpo',
        maskColor: '#a8321f',
      },
      garb: [
        {
          piece: 'sash',
          color: '#a8321f',
        },
        {
          piece: 'bracers',
          color: '#d2a43a',
        },
        {
          piece: 'beads',
          color: '#d2a43a',
        },
        {
          piece: 'scarf',
          color: '#4a4542',
        },
      ],
    },
  },
  stats: {
    maxHp: 5180,
    armor: 38,
    magicResist: 30,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 363,
    attackSpeed: 0.95,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'dragons_breath_dragon_breath',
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
              beyond: 4,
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
          target: { kind: 'line', team: 'enemies', beyond: 4 },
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
        'Attacks [buff:{stats.pct.attackSpeed}% faster]. His burning ground feeds the egg or dragon and erupts at the hatch for [magic:{0.0.1.effects.0}]; then [buff:{0.0.0.buff.stats.pct.attackSpeed}% more] and [burn:{0.0.0.buff.triggers.0.steps.0.effects.0.perSec}] for [time:{0.0.0.buff.triggers.0.steps.0.effects.0.durationSec}s].',
      stats: { pct: { attackSpeed: 15 } },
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
                    stats: { pct: { attackSpeed: 35 } },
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
                {
                  type: 'erupt',
                  effects: [
                    {
                      type: 'damage',
                      amount: { pct: { of: 'selfAttackDamage', value: 150 } },
                      damageType: 'magic',
                    },
                  ],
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
  rarity: 'rare',
});

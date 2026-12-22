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
    maxHp: 4900,
    armor: 38,
    magicResist: 30,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 345,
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
        'Breathes fire on his target and any enemy up to {1.target.beyond} cells behind it for [magic:{0.0}] and [burn:{0.1.stacks} burns], each {0.1} a second for [time:{0.1.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 160,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 20,
                },
              },
              stacks: 2,
            },
          ],
        },
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 4,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 160,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 20,
                },
              },
              stacks: 2,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'kindled',
      name: 'Kindled',
      role: 'Burns hotter once the dragon is out.',
      description:
        'When the egg hatches, he attacks [buff:{0.0.0.buff.stats.pct.attackSpeed}% faster] for the rest of the fight and each hit adds a [burn:burn] of {0.0.0.buff.triggers.0.steps.0.effects.0} a second for [time:{0.0.0.buff.triggers.0.steps.0.effects.0.durationSec}s].',
      triggers: [
        {
          trigger: 'onEggHatch',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'kindled',
                    stacking: 'ignore',
                    stats: {
                      pct: {
                        attackSpeed: 40,
                      },
                    },
                    triggers: [
                      {
                        trigger: 'onAttackHit',
                        steps: [
                          {
                            target: {
                              kind: 'eventTarget',
                            },
                            effects: [
                              {
                                type: 'ailment',
                                element: 'fire',
                                dps: {
                                  pct: {
                                    of: 'selfAttackDamage',
                                    value: 15,
                                  },
                                },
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});

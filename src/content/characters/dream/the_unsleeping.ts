import { defineCharacter } from '../define';

/** The Insomniac at 3 stars (spec 0126): sleep has forgotten his name. */
export default defineCharacter({
  id: 'the_unsleeping',
  name: 'The Unsleeping',
  faction: 'dream',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 20,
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
    hue: 240,
    accentHue: 350,
    tone: 0.78,
    gild: true,
    color: '#7a6cb0',
    height: 1.06,
    projectile: 'bolt',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.92,
        torso: 1.08,
        arms: 1,
        bulk: 0.86,
        hips: 0.98,
        hunch: 0.05,
      },
      head: {
        shape: 'long',
        skin: '#e0c8b8',
        nose: 'long',
        brow: 0.7,
        jaw: 'strong',
        eyes: 'glow',
        hair: 'long',
        hairColor: '#d9d6ee',
        beard: 'goatee',
        headwear: 'circlet',
        headwearColor: '#f0d68a',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#3a2f63',
        },
        {
          piece: 'collar',
          color: '#c07a9a',
        },
        {
          piece: 'lantern',
          color: '#f0d68a',
        },
        {
          piece: 'bracers',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 7048,
    armor: 38,
    magicResist: 46,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 383,
    attackSpeed: 0.88,
    range: 4,
    maxMana: 80,
    startingMana: 40,
  },
  abilities: {
    cast: {
      id: 'night_watch_the_unsleeping',
      name: 'Night Watch',
      description:
        'Shoots his target for [dmg:{0.0}], then every sleeping enemy (his target too, if asleep) for [dmg:{1.0}].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 350 } },
              damageType: 'physical',
            },
          ],
        },
        {
          target: { kind: 'sleepers', team: 'enemies' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 235 } },
              damageType: 'physical',
            },
          ],
        },
      ],
    },
    passive: {
      id: 'unsleeping',
      name: 'Unsleeping',
      role: 'His eyes never close.',
      description:
        'Never sleeps. Deals {dreamer.vsSleepersPct}% more to sleepers, and {dreamer.echoPct}% of that hit again when they wake. His attacks on them also hit {0.0.target.beyond} cells behind: [dmg:{0.0.0}].',
      dreamer: { seesBoth: true, wakeful: true, vsSleepersPct: 25, echoPct: 25 },
      triggers: [
        {
          trigger: 'onAttackHit',
          targetHas: 'asleep',
          steps: [
            {
              target: { kind: 'line', team: 'enemies', beyond: 2 },
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 60 } },
                  damageType: 'physical',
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
  rarity: 'legendary',
});

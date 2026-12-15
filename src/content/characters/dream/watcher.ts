import { defineCharacter } from '../define';

/** The Insomniac at 2 stars (spec 0126): the watcher on the wall between the worlds. */
export default defineCharacter({
  id: 'watcher',
  name: 'Watcher',
  faction: 'dream',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 8,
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
    accentHue: 340,
    tone: 0.72,
    gild: false,
    color: '#7a6cb0',
    height: 1.02,
    projectile: 'bolt',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.88,
        torso: 1.06,
        arms: 0.98,
        bulk: 0.84,
        hips: 0.98,
        hunch: 0.1,
      },
      head: {
        shape: 'gaunt',
        skin: '#e0c8b8',
        nose: 'long',
        brow: 0.7,
        jaw: 'strong',
        eyes: 'lens',
        hair: 'short',
        hairColor: '#4a3a5a',
        beard: 'goatee',
        headwear: 'cowl',
        headwearColor: '#3a2f63',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#3a2f63',
        },
        {
          piece: 'bracers',
          color: '#c07a9a',
        },
        {
          piece: 'lantern',
          color: '#f0d68a',
        },
        {
          piece: 'belt',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 3200,
    armor: 28,
    magicResist: 38,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 210,
    attackSpeed: 0.88,
    range: 4,
    maxMana: 80,
    startingMana: 35,
  },
  abilities: {
    cast: {
      id: 'night_watch_watcher',
      name: 'Night Watch',
      headline: 'Shoots every sleeper',
      description: 'He shoots his target for [dmg:{0.0}], then every sleeping enemy for [dmg:{1.0}].',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 290,
                },
              },
              damageType: 'physical',
            },
          ],
        },
        {
          target: {
            kind: 'sleepers',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 200,
                },
              },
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
      headline: 'Sees both worlds',
      description:
        'He never sleeps or steps into the Dream, and deals {dreamer.vsSleepersPct}% more to sleepers.',
      dreamer: {
        seesBoth: true,
        wakeful: true,
        vsSleepersPct: 25,
      },
    },
  },
  upgrade: ['the_unsleeping'],
  stars: 2,
  rarity: 'legendary',
});

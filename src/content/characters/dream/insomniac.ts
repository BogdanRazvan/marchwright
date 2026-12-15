import { defineCharacter } from '../define';

/** The Dreamwalkers' legendary marksman (spec 0126): he has not slept in a hundred nights, and sees into both worlds. */
export default defineCharacter({
  id: 'insomniac',
  name: 'Insomniac',
  faction: 'dream',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow'],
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
    accentHue: 330,
    tone: 0.66,
    gild: false,
    color: '#7a6cb0',
    height: 1,
    projectile: 'bolt',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.57,
        legs: 1.84,
        torso: 1.04,
        arms: 0.96,
        bulk: 0.8,
        hips: 0.96,
        hunch: 0.15,
      },
      head: {
        shape: 'gaunt',
        skin: '#e0c8b8',
        nose: 'long',
        brow: 0.6,
        jaw: 'none',
        eyes: 'lens',
        hair: 'wild',
        hairColor: '#4a3a5a',
        beard: 'stubble',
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
      ],
    },
  },
  stats: {
    maxHp: 1100,
    armor: 18,
    magicResist: 28,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 84,
    attackSpeed: 0.88,
    range: 4,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'night_watch',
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
                  value: 240,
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
                  value: 160,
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
  upgrade: ['watcher'],
  stars: 1,
  rarity: 'legendary',
});

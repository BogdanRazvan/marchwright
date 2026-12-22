import { defineCharacter } from '../define';

/** Pale Stalker, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'pale_stalker',
  name: 'Pale Stalker',
  faction: 'unlit',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Knife', 'Knife_Offhand', 'Rogue_Cape'],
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
    hue: 230,
    accentHue: 30,
    tone: 0.56,
    gild: false,
    color: '#555a68',
    height: 1,
    projectile: null,
    feel: {
      weight: 0.9,
      impact: '#c8ccd4',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.97,
        torso: 1.13,
        arms: 1.04,
        bulk: 1.04,
        hips: 1,
        hunch: 0.09,
      },
      head: {
        shape: 'square',
        skin: '#d8b49a',
        nose: 'hook',
        brow: 0.65,
        jaw: 'pointed',
        eyes: 'glow',
        ears: 'none',
        hair: 'mane',
        hairColor: '#5a4632',
        beard: 'stubble',
        mask: 'iron',
        headwear: 'hood',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3d4250',
        },
        {
          piece: 'sash',
          color: '#b8a678',
        },
        {
          piece: 'beads',
          color: '#b8a678',
        },
      ],
    },
  },
  stats: {
    maxHp: 1900,
    armor: 34,
    magicResist: 28,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 160,
    attackSpeed: 0.92,
    range: 1,
    maxMana: 70,
    startingMana: 19,
  },
  abilities: {
    cast: {
      id: 'unlit_quiet_cut_2',
      name: 'Quiet Cut',
      headline: 'Finishes the weakest foe',
      description:
        'She slips her blade into the weakest enemy for [dmg:{0.0}], and [dmg:+{0.0.lowHpBonusPct}%] against a wounded one.',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'enemies',
            by: 'hp',
          },
          effects: [
            {
              type: 'damage',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 255,
                },
              },
              damageType: 'physical',
              lowHpBonusPct: 35,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'throat_finder',
      name: 'Throat Finder',
      role: 'She always finds the gap.',
      headline: 'Finds the gap',
      description: 'She finds the gap: [dmg:Crits {stats.flat.critChance%} of the time].',
      stats: {
        flat: {
          critChance: 0.16,
        },
      },
    },
  },
  upgrade: ['pallid_executioner'],
  stars: 2,
  rarity: 'rare',
});

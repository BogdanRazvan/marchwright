import { defineCharacter } from '../define';

/** Pale Cutthroat, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'pale_cutthroat',
  name: 'Pale Cutthroat',
  faction: 'unlit',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Knife', 'Knife_Offhand'],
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
    hue: 245,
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
        head: 0.53,
        legs: 1.9,
        torso: 1.08,
        arms: 1.01,
        bulk: 1.01,
        hips: 0.97,
        hunch: 0.06,
      },
      head: {
        shape: 'broad',
        skin: '#f0d6c4',
        nose: 'long',
        brow: 0.2,
        jaw: 'pointed',
        eyes: 'patch',
        ears: 'none',
        hair: 'braid',
        hairColor: '#6a5a44',
        mask: 'veil',
        headwear: 'widebrim',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'apron',
          color: '#3a3d48',
        },
        {
          piece: 'satchel',
          color: '#cdbb88',
        },
      ],
    },
  },
  stats: {
    maxHp: 820,
    armor: 24,
    magicResist: 20,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 70,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 70,
    startingMana: 15,
  },
  abilities: {
    cast: {
      id: 'unlit_quiet_cut',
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
                  value: 192,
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
          critChance: 0.12,
        },
      },
    },
  },
  upgrade: ['pale_stalker'],
  stars: 1,
  rarity: 'rare',
});

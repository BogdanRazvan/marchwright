/**
 * Item art (spec 0101): each item is a hand-drawn motif, rendered in layers (thick ink outline, base
 * colours, a shade and a sheen gradient, glowing rune lines, an ink edge, glints) inside a bevelled
 * bronze relic frame whose backdrop shows the tier. `itemArtSvg` returns a self-contained SVG (its own
 * <style> and <defs>), so it works as an <img>. `npm run item-art` writes src/assets/items/<id>.svg.
 *
 * Motif parts are classes: a = main colour, b = second colour, m = metal, g = glass, k = dark wood,
 * y = lightning yellow, hs = heart red, o = a detail line (drawn only on the edge pass), nl = no outline,
 * rn = a glowing rune line, cr = a crack line, vn = a vine line.
 */

interface Look {
  /** Main and second colour, and an optional metal colour (defaults to steel). */
  readonly a: string;
  readonly b: string;
  readonly m?: string;
  /** The drawing in a 64 × 64 box. */
  readonly motif: string;
  /** Glints: x, y, scale. */
  readonly stars?: readonly (readonly [number, number, number])[];
}

const GOLD = '#d8b45a';

export const ITEM_LOOKS: Readonly<Record<string, Look>> = {
  // ---------------------------------------------------------------- components (tier 1)
  whetstone: {
    a: '#8f8a7d',
    b: '#c9c1ad',
    motif:
      '<g transform="rotate(-32 32 32)"><rect class="m" x="8" y="23" width="48" height="18" rx="7"/><path class="o" d="M16 29h22M20 35h26"/></g><path class="g" d="M46 10l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>',
  },
  iron_plate: {
    a: '#7c8794',
    b: '#aab4bf',
    motif:
      '<path class="m" d="M14 14Q32 6 50 14L47 38Q42 52 32 57Q22 52 17 38Z"/><path class="o" d="M32 10V55M19 24Q32 31 45 24"/><circle class="b" cx="22" cy="18" r="2.2"/><circle class="b" cx="42" cy="18" r="2.2"/>',
  },
  heartstone: {
    a: '#c0392b',
    b: '#f08a7a',
    motif:
      '<path class="a" d="M32 55L11 31Q6 18 18 14Q27 12 32 21Q37 12 46 14Q58 18 53 31Z"/><path class="o" d="M32 21L26 30L32 55M32 21L38 30L32 55M12 29H52"/><path class="b nl" d="M18 19Q21 16 25 18L21 25Z"/>',
    stars: [[20, 20, 1]],
  },
  quickfeather: {
    a: '#5aa58a',
    b: '#bfe6d3',
    motif:
      '<path class="a" d="M48 8Q22 14 14 50Q42 46 48 8Z"/><path class="b nl" d="M48 8Q34 22 24 44Q40 40 48 8Z"/><path class="o" d="M50 6L12 58M40 20l-10-1M36 27l-11 0M31 35l-10 1"/>',
  },
  focus_shard: {
    a: '#7d5bc4',
    b: '#c9b6f2',
    motif:
      '<path class="a" d="M32 5L45 25L37 58H27L19 25Z"/><path class="b nl" d="M32 5L45 25L32 30Z"/><path class="o" d="M19 25L32 30L45 25M32 30V58"/>',
    stars: [[28, 14, 1]],
  },
  mana_vial: {
    a: '#2f68a8',
    b: '#8dbbe8',
    motif:
      '<rect class="m" x="26" y="6" width="12" height="7" rx="2"/><path class="g" d="M27 13h10v10Q47 28 46 42Q45 56 32 56Q19 56 18 42Q17 28 27 23Z"/><path class="a" d="M19 39Q26 35 32 38Q39 41 45 37Q46 54 32 54Q18 54 19 39Z"/><circle class="g nl" cx="27" cy="46" r="2"/>',
    stars: [[25, 30, 0.8]],
  },

  // ---------------------------------------------------------------- combined (tier 2)
  giantslayer: {
    a: '#8a2a1e',
    b: GOLD,
    motif:
      '<g transform="rotate(-38 32 32)"><path class="m" d="M28 1H36L37.5 38L32 44L26.5 38Z"/><path class="o" d="M32 5V38"/><path class="b" d="M14 38Q32 44 50 38L48 45Q32 50 16 45Z"/><rect class="a" x="29" y="46" width="6" height="11" rx="1.5"/><path class="o" d="M29 49.5h6M29 53h6"/><circle class="b" cx="32" cy="59.5" r="3.6"/></g>',
    stars: [[44, 10, 0.9]],
  },
  spellblade: {
    a: '#7d5bc4',
    b: '#c9b6f2',
    motif:
      '<g transform="rotate(38 32 32)"><path class="m" d="M29 1H35L36 38L32 43L28 38Z"/><path class="rn" d="M32 6V35"/><path class="k" d="M15 39Q32 45 49 39L47 45Q32 50 17 45Z"/><path class="a" d="M32 36L37 42.5L32 49L27 42.5Z"/><path class="b nl" d="M32 36L37 42.5L32 42.5Z"/><rect class="k" x="29.5" y="48" width="5" height="9" rx="1"/><circle class="a" cx="32" cy="59.5" r="3"/></g>',
    stars: [[38, 22, 0.8]],
  },
  battle_hymn: {
    a: '#2f68a8',
    b: '#e8d9b0',
    m: GOLD,
    motif:
      '<path class="b" d="M6 56Q10 38 30 28L42 12Q54 12 58 24L50 34Q30 36 12 60Z"/><path class="m" d="M24 32L30 40L26 42L20 35Z"/><path class="m" d="M36 22L44 30L40 33L32 26Z"/><path class="a" d="M42 12Q54 12 58 24Q52 22 48 18Q44 16 42 12Z"/><path class="m" d="M4 54L10 62L13 59L8 52Z"/><path class="o" d="M58 8q6 6 4 14M52 3q10 8 9 22"/>',
    stars: [[48, 16, 0.8]],
  },
  bulwark_plate: {
    a: '#5d6670',
    b: GOLD,
    motif:
      '<path class="m" d="M4 16Q10 8 20 12L22 22L10 30Z"/><path class="m" d="M60 16Q54 8 44 12L42 22L54 30Z"/><path class="m" d="M16 10Q24 15 32 13Q40 15 48 10L52 24Q49 32 49 42Q47 55 32 59Q17 55 15 42Q15 32 12 24Z"/><path class="a" d="M28 14H36V58Q32 59.5 28 58Z"/><path class="o" d="M17 27Q32 35 47 27M17 42Q32 49 47 42"/><circle class="b" cx="21" cy="20" r="2"/><circle class="b" cx="43" cy="20" r="2"/><circle class="b" cx="32" cy="36" r="2.6"/>',
  },
  guardians_oath: {
    a: GOLD,
    b: '#3d6fb0',
    motif:
      '<path class="m" d="M10 7H54V30Q54 50 32 60Q10 50 10 30Z"/><path class="b" d="M15 12H49V30Q49 46 32 55Q15 46 15 30Z"/><path class="rn" d="M32 16V21M21 18l2.5 4M43 18l-2.5 4"/><path class="hs" d="M32 46L21 34Q18 27 24 25.5Q29.5 24.5 32 29.5Q34.5 24.5 40 25.5Q46 27 43 34Z"/>',
    stars: [[22, 14, 0.8]],
  },
  riposte_buckler: {
    a: '#5aa58a',
    b: '#aab4bf',
    motif:
      '<path class="m" d="M8 58L56 6L59 9L11 61Z"/><circle class="m" cx="34" cy="32" r="19"/><circle class="b" cx="34" cy="32" r="13.5"/><path class="o" d="M34 19V45M21 32H47"/><circle class="m" cx="34" cy="32" r="5"/><path class="a" d="M6 48Q4 60 16 60Q10 56 12 50Z"/><rect class="k" x="6" y="52" width="7" height="4" rx="1.5" transform="rotate(-47 9.5 54)"/>',
    stars: [[28, 22, 0.8]],
  },
  wardens_sigil: {
    a: '#2f68a8',
    b: '#4a5560',
    motif:
      '<path class="m" d="M32 3L55 14V40Q55 52 32 61Q9 52 9 40V14Z"/><path class="b" d="M32 9L49 18V39Q49 48 32 55Q15 48 15 39V18Z"/><path class="rn" d="M19 32Q32 19 45 32Q32 45 19 32Z"/><circle class="a" cx="32" cy="32" r="5"/><circle class="g nl" cx="30" cy="30" r="1.6"/>',
    stars: [[24, 16, 0.8]],
  },
  lifebloom_staff: {
    a: '#e06a8a',
    b: '#6fae5a',
    motif:
      '<path class="k" d="M12 62L37 22L40.5 24L15.5 63.5Z"/><path class="b" d="M27 42Q15 40 15 30Q25 31 29 38Z"/><path class="b" d="M22 50Q30 54 36 48Q29 45 24 47Z"/><path class="a" d="M42 3Q49 10 42 16Q35 10 42 3ZM55 16Q48 23 42 16Q48 9 55 16ZM42 29Q35 22 42 16Q49 22 42 29ZM29 16Q36 9 42 16Q36 23 29 16Z"/><circle class="g" cx="42" cy="16" r="4.5"/>',
    stars: [[46, 10, 0.8]],
  },
  bloodfang: {
    a: '#a3262a',
    b: '#d9c9a8',
    motif:
      '<path class="m" d="M44 5Q60 26 38 43L32 37Q46 24 44 5Z"/><path class="o" d="M45 11Q52 25 38 37"/><rect class="b" x="18" y="35" width="22" height="6" rx="2" transform="rotate(45 29 38)"/><path class="k" d="M27 42L17 52L21 56L31 46Z"/><path class="a" d="M14 62L8 55Q6 50 10 49Q13 49 14 52Q15 49 18 50Q21 52 19 56Z"/><path class="a nl" d="M41 30q2.4 4.6 0 6.4q-2.4-1.8 0-6.4z"/>',
    stars: [[46, 12, 0.8]],
  },
  thorn_gauntlet: {
    a: '#6f7f5a',
    b: '#a6b77f',
    motif:
      '<path class="m" d="M16 34Q14 20 26 20H44Q52 20 52 28V40Q52 52 40 52H28L24 60H14L18 46Z"/><path class="o" d="M30 20V33M38 20V33M46 22V33M20 38H50"/><path class="b" d="M26 20L29 7L32 20ZM35 20L39 6L41 20ZM46 22L58 15L52 28ZM16 31L5 27L16 40Z"/><path class="a nl" d="M44 44q4-2 6 1q-4 2-6-1z"/>',
  },
  twinstrike: {
    a: '#5aa58a',
    b: '#8f6a3a',
    motif:
      '<path class="m" d="M12 50Q26 26 50 9L53 12Q33 34 16 54Z"/><path class="m" d="M52 50Q38 26 14 9L11 12Q31 34 48 54Z"/><rect class="b" x="9" y="47" width="13" height="4.5" rx="1.5" transform="rotate(45 15.5 49)"/><rect class="b" x="42" y="47" width="13" height="4.5" rx="1.5" transform="rotate(-45 48.5 49)"/><path class="a" d="M32 34Q22 26 25 14Q33 23 32 34Z"/>',
  },
  runed_aegis: {
    a: '#8a63d6',
    b: '#5d6670',
    motif:
      '<circle class="b" cx="32" cy="32" r="26"/><circle class="m" cx="32" cy="32" r="19"/><path class="rn" d="M32 19V45M24 25L32 33L40 25M26 41H38"/><circle class="m" cx="32" cy="8" r="2"/><circle class="m" cx="32" cy="56" r="2"/><circle class="m" cx="8" cy="32" r="2"/><circle class="m" cx="56" cy="32" r="2"/>',
    stars: [[22, 16, 0.9]],
  },
  titan_heart: {
    a: '#b8322a',
    b: '#e8c46a',
    motif:
      '<path class="a" d="M32 57L9 31Q4 16 18 12Q27 10 32 20Q37 10 46 12Q60 16 55 31Z"/><path class="b" d="M7 25Q32 33 57 25L56 31Q32 39 8 31Z"/><path class="b" d="M29 14h6v41l-3 3-3-3z"/><circle class="m" cx="32" cy="28" r="3.4"/>',
    stars: [[19, 18, 1]],
  },
  second_wind: {
    a: '#c0392b',
    b: '#d8efe4',
    motif:
      '<path class="b" d="M26 30Q12 14 3 21Q10 25 8 30Q14 30 14 36Q20 34 24 38Z"/><path class="b" d="M38 30Q52 14 61 21Q54 25 56 30Q50 30 50 36Q44 34 40 38Z"/><path class="a" d="M32 52L19 37Q16 27 23 25Q29 24 32 30Q35 24 41 25Q48 27 45 37Z"/><path class="o" d="M10 24Q16 26 18 32M54 24Q48 26 46 32"/>',
  },
  phoenix_feather: {
    a: '#e0572a',
    b: '#f7c948',
    motif:
      '<path class="a" d="M51 4Q15 14 11 58Q47 48 51 4Z"/><path class="b nl" d="M51 4Q31 22 20 50Q44 40 51 4Z"/><path class="o" d="M53 2L9 62"/><path class="b" d="M14 44Q3 39 5 28Q10 37 16 36ZM21 29Q12 21 16 10Q19 21 25 23ZM35 15Q29 7 34 1Q36 9 40 11Z"/><circle class="m" cx="15" cy="56" r="3"/>',
    stars: [[40, 14, 1]],
  },
  stormfeather: {
    a: '#4d6bb0',
    b: '#bfe6d3',
    motif:
      '<path class="b" d="M60 16Q42 20 36 50Q56 46 60 16Z"/><path class="o" d="M61 14L34 56"/><path class="a" d="M44 4Q18 10 10 46Q38 42 44 4Z"/><path class="b nl" d="M44 4Q30 18 20 40Q36 36 44 4Z"/><path class="o" d="M46 2L8 54"/><path class="y" d="M34 30L25 43H31L22 60L40 39H33L39 30Z"/>',
    stars: [[30, 16, 0.8]],
  },
  echo_charm: {
    a: '#7d5bc4',
    b: '#2b2240',
    m: GOLD,
    motif:
      '<path class="o" d="M18 2Q32 16 46 2"/><circle class="m" cx="32" cy="13" r="3.4"/><circle class="m" cx="32" cy="38" r="21"/><circle class="b" cx="32" cy="38" r="16"/><path class="rn" d="M21 38a11 11 0 0 1 22 0M19 44a13 13 0 0 0 26 0"/><path class="a" d="M32 28L39 38L32 48L25 38Z"/><path class="g nl" d="M32 28L39 38L32 38Z"/>',
    stars: [[26, 30, 0.8]],
  },
  hasty_chalice: {
    a: '#2f68a8',
    b: '#d8efe4',
    m: GOLD,
    motif:
      '<path class="b" d="M16 18Q4 10 1 21Q7 21 9 27Q13 23 17 26Z"/><path class="b" d="M48 18Q60 10 63 21Q57 21 55 27Q51 23 47 26Z"/><path class="m" d="M15 8H49Q49 32 32 37Q15 32 15 8Z"/><rect class="m" x="29" y="36" width="6" height="12"/><path class="m" d="M19 59Q32 46 45 59Z"/><path class="a" d="M17 11Q32 16 47 11V17Q32 23 17 17Z"/><circle class="a" cx="32" cy="27" r="3"/>',
    stars: [[22, 14, 0.9]],
  },
  archmages_orb: {
    a: '#6a45b8',
    b: '#c9b6f2',
    m: GOLD,
    motif:
      '<path class="k" d="M18 56Q32 48 46 56L43 62H21Z"/><path class="m" d="M14 40L22 54L28 49ZM50 40L42 54L36 49Z"/><circle class="a" cx="32" cy="28" r="20"/><path class="rn" d="M21 31Q24 15 38 19Q47 23 41 32Q35 39 28 32"/><circle class="g nl" cx="24" cy="19" r="3.4"/>',
    stars: [[42, 14, 0.9]],
  },
  frost_sigil: {
    a: '#2f7fb4',
    b: '#d6eef8',
    motif:
      '<path class="b" d="M32 4L56 18V46L32 60L8 46V18Z"/><path class="rn" d="M32 13V51M16 22.5L48 41.5M48 22.5L16 41.5M27 16l5 5 5-5M27 48l5-5 5 5"/>',
    stars: [[22, 14, 0.9]],
  },
  wellspring: {
    a: '#2f68a8',
    b: '#d8c48a',
    m: '#d8c48a',
    motif:
      '<path class="m" d="M13 13H51Q51 34 32 38Q13 34 13 13Z"/><rect class="m" x="29" y="38" width="6" height="10"/><path class="m" d="M19 56Q32 46 45 56Z"/><path class="a" d="M15 15Q23 11 32 15Q41 19 49 15V20Q32 26 15 20Z"/><path class="a" d="M48 18Q57 25 54 38Q52 31 47 28Z"/><circle class="g nl" cx="22" cy="17" r="1.6"/>',
  },

  // ---------------------------------------------------------------- tier 3 and 4 (spec 0102)
  stormcaller_pike: {
    a: '#e0b72a',
    b: '#4d6bb0',
    motif:
      '<path class="k" d="M12 60L42 17L45.5 19.5L15.5 62Z"/><path class="m" d="M42 17L57 3L52 23Z"/><path class="b" d="M40 21Q28 18 24 28Q32 24 38 27Z"/><path class="a" d="M33 22L23 36H29L19 52L37 32H30L39 22Z"/>',
    stars: [[52, 8, 0.9]],
  },
  briar_bastion: {
    a: '#4f7a3a',
    b: '#c8b98e',
    motif:
      '<path class="m" d="M13 7H51V35Q51 52 32 60Q13 52 13 35Z"/><path class="b" d="M18 12H46V35Q46 48 32 55Q18 48 18 35Z"/><path class="vn" d="M21 52Q31 40 23 30Q17 20 30 13M43 50Q33 38 41 28Q47 18 35 12"/><path class="a" d="M23 34l-6-2 3 6zM41 25l6-2-3 6zM27 18l-2-6 5 3zM38 44l5 3-6 1z"/><path class="hs" d="M32 41L26 35Q24 31 28 30Q31 30 32 33Q33 30 36 30Q40 31 38 35Z"/>',
  },
  rimelight_lantern: {
    a: '#5fb3dc',
    b: '#2f6a9a',
    motif:
      '<path class="o" d="M25 8Q32 -1 39 8"/><path class="m" d="M23 7H41L44 13H20Z"/><rect class="g" x="18" y="13" width="28" height="36" rx="4"/><path class="a" d="M32 18L40 31L35 44H29L24 31Z"/><path class="b nl" d="M32 18L40 31L32 33Z"/><path class="m" d="M18 46H46V51H18Z"/><path class="m" d="M20 51H44L40 58H24Z"/><path class="o" d="M18 22H46"/>',
    stars: [[30, 22, 0.9]],
  },
  ember_heart: {
    a: '#b8322a',
    b: '#f2a13a',
    motif:
      '<path class="b" d="M32 3Q43 13 37 22Q41 18 43 24Q37 31 32 27Q22 29 24 18Q28 20 28 16Q26 9 32 3Z"/><path class="a" d="M32 59L10 36Q5 22 17 19Q26 17 32 26Q38 17 47 19Q59 22 54 36Z"/><path class="cr" d="M19 28L25 34L21 41M45 28L38 36L42 43M32 31V50"/>',
    stars: [[19, 26, 1]],
  },
  sanguine_scythe: {
    a: '#9e1f2a',
    b: '#cfd3d6',
    motif:
      '<path class="k" d="M14 61L39 8L42.5 9.6L17.5 62.6Z"/><path class="m" d="M39 8Q60 9 61 34Q53 18 37 15Z"/><path class="a" d="M40 9Q57 11 60 30Q53 17 39 14Z"/><circle class="b" cx="30" cy="28" r="3.2"/><path class="a nl" d="M58 38q2.4 4.6 0 6.4q-2.4-1.8 0-6.4z"/><path class="g" d="M24 40Q16 36 15 28Q22 32 25 37Z"/>',
  },
  phoenix_plume: {
    a: '#e0572a',
    b: '#f7c948',
    motif:
      '<path class="a" d="M51 4Q15 14 11 58Q47 48 51 4Z"/><path class="b nl" d="M51 4Q31 22 20 50Q44 40 51 4Z"/><path class="o" d="M53 2L9 62"/><path class="b" d="M14 44Q3 39 5 28Q10 37 16 36ZM21 29Q12 21 16 10Q19 21 25 23ZM35 15Q29 7 34 1Q36 9 40 11Z"/><circle class="m" cx="15" cy="56" r="3"/>',
    stars: [[40, 14, 1]],
  },
  tempest_crown: {
    a: '#e0b72a',
    b: '#7cc6ea',
    m: '#d9b24a',
    motif:
      '<path class="m" d="M8 46L10 17L22 31L32 9L42 31L54 17L56 46Z"/><rect class="m" x="7" y="45" width="50" height="9" rx="2"/><path class="a" d="M34 15L27 29H32L28 41L39 25H34L37 15Z"/><circle class="b" cx="20" cy="49.5" r="3"/><circle class="b" cx="44" cy="49.5" r="3"/><circle class="g" cx="32" cy="49.5" r="3"/><circle class="b" cx="10" cy="16" r="3"/><circle class="b" cx="54" cy="16" r="3"/>',
    stars: [
      [24, 20, 0.9],
      [44, 46, 0.7],
    ],
  },
  worldroot_aegis: {
    a: '#4f8a3a',
    b: '#8a6a44',
    motif:
      '<path class="m" d="M11 7H53V34Q53 52 32 61Q11 52 11 34Z"/><path class="b" d="M16 12H48V34Q48 48 32 56Q16 48 16 34Z"/><path class="a" d="M32 17Q20 15 20 25Q13 29 21 34Q23 40 32 36Q41 40 43 34Q51 29 44 25Q44 15 32 17Z"/><path class="k" d="M30 34h4v10h-4z"/><path class="o" d="M32 44Q26 48 22 53M32 44Q38 48 42 53M32 44V55"/>',
    stars: [[24, 14, 0.8]],
  },
  // Boss relics (spec 0153).
  cinder_standard: {
    a: '#b03a10',
    b: '#4a3a34',
    motif:
      '<path class="m" d="M13 3h5v58h-5z"/><circle class="m" cx="15.5" cy="5" r="4"/><path class="b" d="M18 9H58L50 24L58 41H18Z"/><path class="a" d="M35 12Q46 22 42 30Q41 38 33 38Q25 37 25 29Q26 24 30 22Q31 27 34 26Q36 20 35 12Z"/><path class="y nl" d="M34 26Q39 31 36 35Q32 37 30 33Q30 30 34 26Z"/><path class="o" d="M52 45L48 50M44 46L41 54M34 45L36 52"/>',
    stars: [[52, 14, 0.8]],
  },
  gravebinders_ring: {
    a: '#7f9a6a',
    b: '#e8e2cf',
    motif:
      '<circle class="m" cx="32" cy="41" r="20"/><circle class="b" cx="32" cy="41" r="12"/><path class="b" d="M20 14Q20 3 32 3Q44 3 44 14Q44 20 40 22V27H24V22Q20 20 20 14Z"/><circle class="a" cx="27" cy="14" r="3.4"/><circle class="a" cx="37" cy="14" r="3.4"/><path class="o" d="M29 22v5M32 22v5M35 22v5"/><path class="rn" d="M17 48l4 3M43 51l4-3"/>',
    stars: [[49, 30, 0.8]],
  },
  masterless_edge: {
    a: '#8c1f2a',
    b: '#dfe6ea',
    motif:
      '<path class="b" d="M58 4Q50 26 24 46L18 40Q42 24 58 4Z"/><path class="m" d="M14 36L28 50L24 54L10 40Z"/><path class="a" d="M17 46L6 57L9 60L20 49Z"/><path class="o" d="M13 50l4 4M9 54l4 4"/><path class="a" d="M20 52Q34 52 38 61Q28 59 20 52Z"/>',
    stars: [[46, 15, 1]],
  },
  duelists_cord: {
    a: '#a3322a',
    b: '#e8c46a',
    motif:
      '<path class="a" d="M4 20Q18 12 30 26L38 34Q48 44 60 38V47Q46 52 34 40L25 31Q16 22 4 29Z"/><path class="a" d="M4 46Q18 52 30 38L38 30Q48 20 60 26V17Q46 12 34 24L25 33Q16 42 4 37Z"/><circle class="b" cx="32" cy="32" r="8"/><path class="b" d="M26 43L22 60H30L32 46ZM38 43L42 60H34L32 46Z"/>',
    stars: [[33, 30, 0.8]],
  },
  empresss_locket: {
    a: '#7d5bc4',
    b: '#cfe0d2',
    motif:
      '<path class="o" d="M10 3Q14 20 32 22Q50 20 54 3"/><circle class="m" cx="32" cy="23" r="4"/><path class="m" d="M32 26Q52 28 50 44Q46 58 32 62Q18 58 14 44Q12 28 32 26Z"/><path class="b" d="M32 32Q45 33 44 44Q41 53 32 56Q23 53 20 44Q19 33 32 32Z"/><path class="a" d="M32 36L38 44L32 52L26 44Z"/>',
    stars: [[24, 36, 0.8]],
  },
  broken_oath: {
    a: '#f0e6cc',
    b: '#b3262d',
    motif:
      '<path class="a" d="M10 6H34L28 20L35 32L26 44L31 58H10Z"/><path class="a" d="M39 8H55V60H36L31 46L40 33L33 21Z"/><path class="o" d="M15 15H25M15 23H24M15 31H27M44 17H50M43 25H50M45 33H50"/><circle class="b" cx="44" cy="48" r="7"/><path class="g nl" d="M43 43h2.4v4h4v2.4h-4v4H43v-4h-4V47h4z"/>',
  },
};

/** The tier's backdrop: light centre, mid, deep edge, and the inner ring colour. */
const TIER = [
  { rc: '#9c9282', mid: '#6d665a', deep: '#2b2620' },
  { rc: '#5f9fd0', mid: '#3f7fb5', deep: '#10243a' },
  { rc: '#c58be0', mid: '#8d55b0', deep: '#241031' },
  { rc: '#e3a33b', mid: '#d08a24', deep: '#3d2306' },
] as const;

const STYLE = `
path,rect,circle,ellipse{stroke-linejoin:round;stroke-linecap:round}
.cast{fill:rgba(0,0,0,.4)}
.p-out *{fill:#160f08;stroke:#160f08;stroke-width:4.6}
.p-out .nl,.p-out .o{display:none}
.p-out .rn,.p-out .cr,.p-out .vn{fill:none;stroke-width:7}
.p-base *{stroke:none}
.p-base .a{fill:var(--a)}.p-base .b{fill:var(--b)}.p-base .m{fill:var(--m)}.p-base .g{fill:#e6f4f6}
.p-base .k{fill:#5a3a20}.p-base .hs{fill:#c0392b}.p-base .y{fill:#f5c518}
.p-base .o{display:none}
.p-base .rn{fill:none;stroke:var(--a);stroke-width:3.6}
.p-base .cr{fill:none;stroke:var(--b);stroke-width:2.6}
.p-base .vn{fill:none;stroke:var(--a);stroke-width:3.2}
.p-shade *,.p-sheen *{stroke:none}
.p-shade *{fill:url(#shade)}
.p-sheen *{fill:url(#sheen)}
.p-shade .o,.p-shade .rn,.p-shade .cr,.p-shade .vn,.p-sheen .o,.p-sheen .rn,.p-sheen .cr,.p-sheen .vn,.p-sheen .nl{display:none}
.p-glow *{display:none}
.p-glow .rn,.p-glow .cr{display:inline;fill:none;stroke:#fff;stroke-width:1.2;stroke-opacity:.75}
.p-edge *{fill:none;stroke:rgba(22,15,8,.55);stroke-width:1}
.p-edge .o{stroke:rgba(22,15,8,.8);stroke-width:1.5}
.p-edge .nl,.p-edge .rn,.p-edge .cr,.p-edge .vn{display:none}
.star{fill:#fffaf0}
`
  .replace(/\n/g, '')
  .trim();

const glint = (x: number, y: number, s: number): string =>
  `<path class="star" d="M${x} ${y - 4 * s}L${x + s} ${y - s}L${x + 4 * s} ${y}L${x + s} ${y + s}L${x} ${y + 4 * s}L${x - s} ${y + s}L${x - 4 * s} ${y}L${x - s} ${y - s}Z"/>`;

/** Has a hand-drawn look. */
export const hasItemArt = (id: string): boolean => id in ITEM_LOOKS;

/** The framed item as a 96 × 96 SVG, or null for an item with no drawing yet. */
export function itemArtSvg(id: string, tier: number): string | null {
  const look = ITEM_LOOKS[id];
  if (!look) return null;
  const t = TIER[Math.min(Math.max(tier, 1), TIER.length) - 1] ?? TIER[0];
  const m = look.m ?? '#c3bcae';
  const M = look.motif;
  const layers = ['p-out', 'p-base', 'p-shade', 'p-sheen', 'p-glow', 'p-edge']
    .map((c) => `<g class="${c}">${M}</g>`)
    .join('');
  const stars = (look.stars ?? []).map(([x, y, s]) => glint(x, y, s)).join('');
  // A legendary backdrop gets faint rays.
  const rays =
    tier >= 4
      ? `<g opacity=".16" fill="#ffecaa">${Array.from({ length: 12 }, (_, i) => `<path d="M48 44L${48 + 60 * Math.cos((i * Math.PI) / 6)} ${44 + 60 * Math.sin((i * Math.PI) / 6)}L${48 + 60 * Math.cos((i * Math.PI) / 6 + 0.2)} ${44 + 60 * Math.sin((i * Math.PI) / 6 + 0.2)}Z"/>`).join('')}</g>`
      : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">` +
    `<defs>` +
    `<linearGradient id="bronze" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#f0d79a"/><stop offset=".45" stop-color="#a8741c"/><stop offset="1" stop-color="#5a3a10"/></linearGradient>` +
    `<radialGradient id="back" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="${t.rc}"/><stop offset=".38" stop-color="${t.mid}"/><stop offset="1" stop-color="${t.deep}"/></radialGradient>` +
    `<linearGradient id="pit" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>` +
    `<linearGradient id="sheen" x1="0" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".22" stop-color="#fff" stop-opacity=".22"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="shade" x1=".15" y1="0" x2=".85" y2="1"><stop offset=".42" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>` +
    `<clipPath id="well"><rect x="6" y="6" width="84" height="84" rx="12"/></clipPath>` +
    `</defs><style>${STYLE}</style>` +
    // The relic frame: a bronze bevel, the tier's backdrop, its ring, and a shadowed floor.
    `<rect x="1" y="1" width="94" height="94" rx="16" fill="url(#bronze)"/>` +
    `<rect x="1.5" y="1.5" width="93" height="93" rx="15.5" fill="none" stroke="#3d2a0c" stroke-width="1"/>` +
    `<rect x="6" y="6" width="84" height="84" rx="12" fill="url(#back)"/>` +
    `<g clip-path="url(#well)">${rays}<rect x="6" y="6" width="84" height="84" fill="url(#pit)"/></g>` +
    `<rect x="7" y="7" width="82" height="82" rx="11" fill="none" stroke="${t.rc}" stroke-width="2"/>` +
    `<rect x="8.5" y="8.5" width="79" height="79" rx="10" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="1"/>` +
    `<svg x="12" y="10" width="72" height="72" viewBox="-2 -2 68 68" overflow="visible" style="--a:${look.a};--b:${look.b};--m:${m}">` +
    `<ellipse class="cast" cx="32" cy="61" rx="20" ry="3.4"/>${layers}${stars}</svg>` +
    `</svg>`
  );
}

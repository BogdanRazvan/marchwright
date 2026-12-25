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
  // Spec 0161: the Hawk Lens and Ward Charm families, and what they build into.
  hawk_lens: {
    a: '#c98a2a',
    b: '#9fd0e6',
    m: GOLD,
    motif:
      '<circle class="m" cx="30" cy="26" r="20"/><circle class="b" cx="30" cy="26" r="14.5"/><path class="k" d="M42 38L58 54L53 59L37 43Z"/><path class="a" d="M30 17Q39 19 40 26Q39 33 30 35Q21 33 20 26Q21 19 30 17Z"/><circle class="k nl" cx="30" cy="26" r="4.5"/><path class="g nl" d="M22 20l5-4-2 6z"/>',
    stars: [[36, 16, 0.8]],
  },
  ward_charm: {
    a: '#3f8f86',
    b: '#e4efe6',
    m: GOLD,
    motif:
      '<path class="o" d="M20 4Q32 14 44 4"/><circle class="m" cx="32" cy="13" r="4.5"/><path class="m" d="M32 17L51 34L32 59L13 34Z"/><path class="a" d="M32 23L45 35L32 52L19 35Z"/><path class="b nl" d="M32 23L45 35H32Z"/><path class="rn" d="M32 29V45M26 36H38"/>',
    stars: [[24, 30, 0.8]],
  },
  headsmans_axe: {
    a: '#8a2a1e',
    b: '#c9c1ad',
    motif:
      '<path class="k" d="M15 61L42 6L46.500 8L19.500 63Z"/><path class="m" d="M36 12Q56 4 60 24Q61 38 50 44Q48 32 29 30Z"/><path class="a" d="M52 12Q60 18 58 30Q56 38 50 43Q50 30 44 24Q50 20 52 12Z"/><path class="o" d="M37 15Q48 13 53 22M33 27Q44 29 48 36"/><rect class="b" x="28" y="26" width="9" height="6" rx="2" transform="rotate(-64 32 29)"/>',
    stars: [[47, 14, 0.9]],
  },
  sentinels_visor: {
    a: '#5d6670',
    b: '#8a2a1e',
    motif:
      '<path class="b" d="M30 12Q34 -2 52 4Q44 8 44 18Z"/><path class="m" d="M12 34Q12 10 32 10Q52 10 52 34L48 54L32 61L16 54Z"/><path class="a" d="M14 28H50L48 37L32 40L16 37Z"/><path class="o" d="M32 40V58M20 45v6M25 47v6M39 47v6M44 45v6"/><path class="rn" d="M20 32H28M36 32H44"/>',
    stars: [[23, 18, 0.8]],
  },
  hunters_trophy: {
    a: '#b08d5a',
    b: '#6b4a2a',
    motif:
      '<path class="b" d="M32 22L50 30V46Q46 58 32 61Q18 58 14 46V30Z"/><path class="a" d="M26 26Q12 24 9 6Q15 12 18 13Q17 7 20 3Q21 14 30 20ZM38 26Q52 24 55 6Q49 12 46 13Q47 7 44 3Q43 14 34 20Z"/><path class="g" d="M25 28Q32 23 39 28L37 42L32 52L27 42Z"/><circle class="k nl" cx="28.500" cy="34" r="2.200"/><circle class="k nl" cx="35.500" cy="34" r="2.200"/><path class="o" d="M32 40V47"/>',
  },
  falcon_anklet: {
    a: '#5aa58a',
    b: '#e8d9b0',
    m: GOLD,
    motif:
      '<path class="m" d="M12 38Q12 26 32 26Q52 26 52 38V46Q52 58 32 58Q12 58 12 46Z"/><path class="k" d="M19 37Q19 32 32 32Q45 32 45 37Q45 42 32 42Q19 42 19 37Z"/><path class="b" d="M46 30Q60 26 62 8Q52 10 49 16Q50 8 44 4Q38 14 38 28Z"/><path class="a" d="M46 28Q56 22 60 11Q50 16 44 26Z"/><circle class="a" cx="24" cy="50" r="3"/><circle class="a" cx="38" cy="50" r="3"/>',
    stars: [[18, 34, 0.7]],
  },
  seers_prism: {
    a: '#7d5bc4',
    b: '#f2d58a',
    motif:
      '<path class="a" d="M32 6L56 50H8Z"/><path class="b nl" d="M32 6L56 50L32 40Z"/><path class="o" d="M32 6V40L8 50M32 40L56 50"/><path class="g" d="M20 40Q32 28 44 40Q32 50 20 40Z"/><circle class="k nl" cx="32" cy="40" r="4"/><path class="y nl" d="M57 22l5-2-3 5zM5 22l-3-2 5-1z"/><path class="o" d="M12 57H52"/>',
    stars: [[28, 20, 1]],
  },
  venom_vial: {
    a: '#5f8f2f',
    b: '#c7e07a',
    motif:
      '<rect class="k" x="26" y="3" width="12" height="8" rx="2"/><path class="g" d="M27 11h10v9L50 46Q52 59 38 59H26Q12 59 14 46L27 20Z"/><path class="a" d="M20 36Q28 32 34 37Q40 40 45 37L49 47Q50 57 38 57H26Q14 57 16 46Z"/><circle class="b nl" cx="26" cy="46" r="3"/><circle class="b nl" cx="36" cy="51" r="2"/><circle class="b nl" cx="38" cy="43" r="1.600"/><path class="m" d="M44 22Q54 16 58 24Q60 32 53 34Q56 28 52 26Q48 25 46 28Z"/>',
    stars: [[24, 28, 0.7]],
  },
  eagle_eye: {
    a: '#c98a2a',
    b: '#2b2240',
    m: GOLD,
    motif:
      '<path class="m" d="M2 32Q16 10 32 10Q48 10 62 32Q48 54 32 54Q16 54 2 32Z"/><path class="g" d="M8 32Q20 16 32 16Q44 16 56 32Q44 48 32 48Q20 48 8 32Z"/><circle class="a" cx="32" cy="32" r="13"/><circle class="b" cx="32" cy="32" r="6"/><path class="o" d="M32 19v6M32 39v6M19 32h6M39 32h6"/><path class="g nl" d="M35 26l4-2-2 5z"/>',
    stars: [[38, 24, 0.8]],
  },
  spellbreaker: {
    a: '#3f8f86',
    b: '#2b2240',
    motif:
      '<g transform="rotate(30 32 32)"><path class="k" d="M29 28H35V61H29Z"/><path class="m" d="M14 8H50L54 20L50 32H14L10 20Z"/><path class="a" d="M22 12H42V28H22Z"/><path class="cr" d="M32 9L28 17L35 21L30 31"/><circle class="b" cx="15.500" cy="20" r="2"/><circle class="b" cx="48.500" cy="20" r="2"/><path class="o" d="M29 40h6M29 46h6M29 52h6"/></g>',
    stars: [[20, 14, 0.9]],
  },
  mirror_buckler: {
    a: '#5d6670',
    b: '#bfe2ee',
    m: GOLD,
    motif:
      '<circle class="m" cx="32" cy="32" r="27"/><circle class="b" cx="32" cy="32" r="19"/><path class="g nl" d="M20 26L36 15L42 18L19 34ZM24 42L46 27L46 33L30 46Z"/><path class="a" d="M32 3L36 11H28ZM32 61L28 53H36ZM3 32L11 28V36ZM61 32L53 36V28Z"/><path class="o" d="M32 13a19 19 0 0 1 19 19"/>',
    stars: [[41, 22, 1]],
  },
  mistveil_locket: {
    a: '#9fb4c4',
    b: '#c0392b',
    motif:
      '<path class="o" d="M14 3Q18 16 32 17Q46 16 50 3"/><path class="m" d="M32 18Q50 20 50 38Q48 55 32 61Q16 55 14 38Q14 20 32 18Z"/><path class="g" d="M32 24Q44 26 44 38Q42 50 32 55Q22 50 20 38Q20 26 32 24Z"/><path class="b" d="M32 49L24 40Q22 34 27 33Q31 33 32 37Q33 33 37 33Q42 34 40 40Z"/><path class="a" d="M4 48Q12 40 20 46Q28 52 36 47Q46 42 60 50Q48 50 42 55Q32 60 22 54Q12 50 4 48Z"/>',
    stars: [[26, 28, 0.8]],
  },
  dusk_cloak: {
    a: '#3d3560',
    b: '#e8a45a',
    motif:
      '<path class="a" d="M32 5Q46 7 48 22L58 58Q50 54 44 60Q38 55 32 61Q26 55 20 60Q14 54 6 58L16 22Q18 7 32 5Z"/><path class="k" d="M32 12Q41 14 41 25Q38 34 32 36Q26 34 23 25Q23 14 32 12Z"/><circle class="b" cx="32" cy="38" r="4"/><path class="o" d="M28 42L22 57M36 42L42 57M32 43V58"/><path class="b nl" d="M50 12a6 6 0 1 0 6 8a5 5 0 0 1-6-8z"/>',
    stars: [[14, 14, 0.7]],
  },
  stillwater_bell: {
    a: '#3f8f86',
    b: '#d8efe4',
    m: GOLD,
    motif:
      '<circle class="m" cx="32" cy="7" r="5"/><path class="m" d="M32 11Q46 13 47 30Q48 42 55 48H9Q16 42 17 30Q18 13 32 11Z"/><path class="a" d="M17 32H47L49 39H15Z"/><circle class="b" cx="32" cy="53" r="5.500"/><path class="o" d="M4 56Q10 52 16 56M48 56Q54 52 60 56"/><path class="rn" d="M23 25Q32 19 41 25"/>',
    stars: [[25, 20, 0.9]],
  },
  pilgrims_censer: {
    a: '#2f68a8',
    b: '#cfd9e4',
    m: GOLD,
    motif:
      '<path class="o" d="M32 2L18 26M32 2L46 26M32 2V18"/><path class="m" d="M20 26Q22 17 32 16Q42 17 44 26Z"/><path class="m" d="M14 28H50Q50 48 36 51V55H42V60H22V55H28V51Q14 48 14 28Z"/><path class="a" d="M20 34h6v7h-6zM29 34h6v9h-6zM38 34h6v7h-6z"/><path class="b" d="M52 24Q46 16 54 11Q50 5 57 1Q55 7 60 11Q54 16 58 24Z"/>',
    stars: [[24, 22, 0.7]],
  },
  moonstone_mantle: {
    a: '#dfe6f2',
    b: '#3f5f8f',
    motif:
      '<path class="b" d="M10 20Q20 8 32 14Q44 8 54 20L60 56Q46 60 40 52Q32 62 24 52Q18 60 4 56Z"/><path class="m" d="M10 20Q20 8 32 14Q44 8 54 20Q44 28 32 26Q20 28 10 20Z"/><circle class="a" cx="32" cy="24" r="8"/><circle class="g nl" cx="29" cy="21" r="2.400"/><path class="o" d="M18 28L13 54M46 28L51 54M32 34V56"/>',
    stars: [[38, 16, 0.8]],
  },
  witchfinders_seal: {
    a: '#a3262a',
    b: '#e8d9b0',
    m: GOLD,
    motif:
      '<path class="b" d="M18 34L10 62L20 56L27 62L32 42ZM46 34L54 62L44 56L37 62L32 42Z"/><path class="a" d="M32 2L38 8L47 7L49 15L57 20L53 28L56 37L47 40L43 48L34 45L25 49L20 41L11 39L13 30L7 23L14 17L15 8L24 9Z"/><circle class="m" cx="32" cy="26" r="13"/><path class="rn" d="M23 26Q32 17 41 26Q32 35 23 26Z"/><circle class="k nl" cx="32" cy="26" r="3"/>',
    stars: [[24, 16, 0.7]],
  },
  piercing_lance: {
    a: '#8a2a1e',
    b: '#e8c46a',
    motif:
      '<path class="k" d="M4 58L34 26L38 30L8 62Z"/><path class="m" d="M30 22L60 4L42 34Z"/><path class="o" d="M34 28L56 8"/><path class="b" d="M24 26L38 40L33 45L19 31Z"/><path class="a" d="M22 36Q8 34 4 22Q16 24 20 30ZM28 42Q30 56 42 60Q40 48 34 44Z"/>',
    stars: [[52, 10, 1]],
  },
  reapers_cowl: {
    a: '#2f2a38',
    b: '#e8e2cf',
    motif:
      '<path class="a" d="M32 3Q54 8 54 34L60 60Q46 56 32 61Q18 56 4 60L10 34Q10 8 32 3Z"/><path class="k" d="M32 13Q45 17 45 33Q42 48 32 51Q22 48 19 33Q19 17 32 13Z"/><path class="b" d="M32 20Q42 21 42 31Q42 36 38 38V44H26V38Q22 36 22 31Q22 21 32 20Z"/><circle class="k nl" cx="27.500" cy="31" r="3"/><circle class="k nl" cx="36.500" cy="31" r="3"/><path class="o" d="M30 40v4M34 40v4"/><path class="rn" d="M14 50Q32 57 50 50"/>',
    stars: [[20, 14, 0.7]],
  },
  sun_mirror: {
    a: '#e8a23a',
    b: '#d8eef4',
    m: GOLD,
    motif:
      '<path class="a" d="M32 0L36 9L44 3L45 13L55 11L51 20L61 22L53 28H11L3 22L13 20L9 11L19 13L20 3L28 9Z"/><circle class="m" cx="32" cy="27" r="19"/><circle class="b" cx="32" cy="27" r="13.500"/><path class="g nl" d="M23 25L34 16L38 18L23 31Z"/><path class="m" d="M29 45H35V56L39 61H25L29 56Z"/><circle class="a" cx="32" cy="50" r="2.600"/>',
    stars: [[39, 22, 1]],
  },
  war_drum: {
    a: '#a3322a',
    b: '#e8d9b0',
    m: GOLD,
    motif:
      '<path class="a" d="M8 24V46Q12 58 32 58Q52 58 56 46V24Z"/><ellipse class="b" cx="32" cy="24" rx="24" ry="9"/><path class="o" d="M9 30L18 52L26 34L32 57L38 34L46 52L55 30"/><path class="k" d="M10 4L34 20L31 24L7 8ZM54 4L30 20L33 24L57 8Z"/><circle class="m" cx="10" cy="7" r="5"/><circle class="m" cx="54" cy="7" r="5"/>',
  },
  gravecallers_horn: {
    a: '#d9c9a8',
    b: '#7f9a6a',
    motif:
      '<path class="a" d="M5 15Q14 8 22 14Q24 34 44 34Q54 32 58 22L62 27Q60 50 38 54Q8 54 5 15Z"/><path class="m" d="M4 13Q13 6 23 13L22 20Q14 15 5 21Z"/><path class="m" d="M21 40L30 33L35 37L28 48Z"/><path class="rn" d="M40 44Q50 42 54 34"/><path class="b" d="M8 7Q3 2 9 -1Q9 3 13 5ZM16 5Q15 -1 21 -1Q19 3 21 7Z"/><path class="o" d="M10 28Q14 40 24 46"/>',
    stars: [[36, 42, 0.7]],
  },
  plague_censer: {
    a: '#6f8f2f',
    b: '#3c4a2a',
    motif:
      '<path class="o" d="M32 2L16 24M32 2L48 24"/><path class="m" d="M16 26Q18 14 32 14Q46 14 48 26Z"/><path class="b" d="M10 28H54Q54 50 38 54V60H26V54Q10 50 10 28Z"/><circle class="a" cx="24" cy="38" r="5"/><circle class="a" cx="40" cy="38" r="5"/><path class="a" d="M29 47L32 41L35 47Z"/><path class="a" d="M6 22Q0 14 7 10Q4 4 11 1Q9 8 14 12Q8 16 12 22ZM54 20Q50 14 56 9Q53 4 59 1Q59 7 62 11Q57 15 60 21Z"/>',
    stars: [[26, 20, 0.7]],
  },
  earthshaker_maul: {
    a: '#8a6a44',
    b: '#5d6670',
    motif:
      '<g transform="rotate(-20 32 28)"><path class="k" d="M29 24H35V58H29Z"/><path class="m" d="M8 6H56V28H8Z"/><path class="b" d="M4 9H14V25H4ZM50 9H60V25H50Z"/><path class="rn" d="M24 12V22M32 10V24M40 12V22"/></g><path class="a" d="M2 62L12 52L20 58L28 50L36 58L46 51L62 62Z"/><path class="o" d="M20 58L17 62M36 58L39 62"/>',
    stars: [[20, 10, 0.8]],
  },
  comet_orb: {
    a: '#6a45b8',
    b: '#f2a13a',
    m: GOLD,
    motif:
      '<path class="b" d="M62 2Q44 8 36 20L46 30Q56 20 62 2Z"/><path class="y" d="M56 8Q44 14 38 24L43 28Q52 20 56 8Z"/><circle class="a" cx="26" cy="38" r="20"/><path class="rn" d="M14 40Q18 28 28 30Q38 34 32 43Q26 49 20 43"/><circle class="g nl" cx="19" cy="29" r="3.200"/><path class="b" d="M8 10l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>',
    stars: [[50, 46, 0.9]],
  },
  shepherds_crook: {
    a: '#6fae5a',
    b: '#f0b8c8',
    motif:
      '<path class="k" d="M27 62V22Q27 4 42 4Q56 5 55 18Q53 28 44 26L45 20Q49 21 49 16Q48 10 42 10Q33 11 33 23V62Z"/><path class="a" d="M27 44Q14 44 12 32Q24 32 28 40ZM33 52Q45 53 49 42Q37 41 33 48Z"/><path class="b" d="M21 18Q25 12 29 17Q35 16 33 22Q36 28 30 28Q26 33 22 28Q16 27 19 23Q15 18 21 18Z"/><circle class="y" cx="26" cy="23" r="3"/>',
    stars: [[46, 12, 0.7]],
  },
  duskfang: {
    a: '#3d3560',
    b: '#e8a45a',
    motif:
      '<g transform="rotate(40 32 32)"><path class="m" d="M32 0Q40 18 37 40H27Q24 18 32 0Z"/><path class="a" d="M32 0Q40 18 37 40H32Z"/><path class="rn" d="M31 12V34"/><path class="b" d="M16 38Q32 46 48 38L46 45Q32 51 18 45Z"/><rect class="k" x="29" y="47" width="6" height="11" rx="1"/><circle class="b" cx="32" cy="60" r="3.400"/></g><path class="b nl" d="M14 8a8 8 0 1 0 9 11a7 7 0 0 1-9-11z"/>',
    stars: [[44, 16, 0.8]],
  },
  kingsfall: {
    a: '#8a1d1d',
    b: '#e8c46a',
    motif:
      '<path class="k" d="M29 20H35V62H29Z"/><path class="m" d="M29 8Q14 2 5 16Q4 32 14 40Q18 28 29 28ZM35 8Q50 2 59 16Q60 32 50 40Q46 28 35 28Z"/><path class="a" d="M9 15Q5 27 13 36Q14 26 20 24Q12 22 9 15ZM55 15Q59 27 51 36Q50 26 44 24Q52 22 55 15Z"/><path class="b" d="M22 22L20 7L27 13L32 3L37 13L44 7L42 22Z"/><circle class="a" cx="32" cy="16" r="3"/><path class="o" d="M29 44h6M29 50h6M29 56h6"/>',
    stars: [
      [12, 12, 0.9],
      [52, 12, 0.9],
    ],
  },
  eclipse_mirror: {
    a: '#1d1830',
    b: '#f2c14a',
    m: GOLD,
    motif:
      '<path class="b" d="M32 -1L37 8L47 4L48 14L59 14L55 24L63 31L55 38L59 48L48 48L47 58L37 54L32 63L27 54L17 58L16 48L5 48L9 38L1 31L9 24L5 14L16 14L17 4L27 8Z"/><circle class="m" cx="32" cy="31" r="21"/><circle class="a" cx="32" cy="31" r="16"/><path class="g nl" d="M32 15a16 16 0 0 1 0 32a20 20 0 0 0 0-32z"/><path class="rn" d="M21 24Q18 31 21 38"/>',
    stars: [[40, 22, 1.1]],
  },
  hydra_fang: {
    a: '#4f7a3a',
    b: '#d9e0a0',
    motif:
      '<path class="a" d="M26 62Q30 46 14 38Q2 32 6 18Q10 8 20 12L27 20L18 22Q14 26 20 30Q32 36 34 46Q38 36 32 24Q26 10 36 3Q46 0 50 9L49 18L41 14Q38 18 42 26Q46 36 43 44Q50 40 50 32L46 28L56 24Q64 30 60 40Q54 50 44 54Q40 58 40 62Z"/><path class="g" d="M23 20L27 20L24 27ZM45 17L49 18L46 25ZM47 28L53 26L50 34Z"/><circle class="y" cx="15" cy="17" r="2.200"/><circle class="y" cx="42" cy="8" r="2.200"/><circle class="y" cx="57" cy="30" r="2"/><path class="b nl" d="M29 60Q35 52 37 60Z"/>',
    stars: [[12, 46, 0.8]],
  },
  skyfall_sceptre: {
    a: '#6a45b8',
    b: '#f2a13a',
    m: GOLD,
    motif:
      '<path class="k" d="M10 61L34 26L38 29L14 63.500Z"/><path class="m" d="M28 30Q24 16 34 8Q36 18 42 22Q52 20 58 28Q48 36 36 34Z"/><circle class="a" cx="41" cy="18" r="10"/><path class="rn" d="M35 19Q38 12 44 15Q48 20 42 23"/><path class="b" d="M4 6L16 14L12 20ZM12 30L22 34L19 40ZM62 40L52 46L56 52Z"/><path class="y nl" d="M12 12L18 16L15 20ZM18 32L24 36L20 39Z"/>',
    stars: [
      [46, 12, 0.9],
      [8, 46, 0.8],
    ],
  },
  first_kings_banner: {
    a: '#a3262a',
    b: '#e8c46a',
    m: GOLD,
    motif:
      '<path class="k" d="M29 4H35V63H29Z"/><path class="m" d="M8 9H56V14H8Z"/><path class="a" d="M10 14H54V50L43 44L32 53L21 44L10 50Z"/><path class="b" d="M20 36L18 22L26 28L32 19L38 28L46 22L44 36Z"/><path class="b" d="M20 38H44V41H20Z"/><circle class="b" cx="32" cy="4" r="4"/><path class="o" d="M14 16V46M50 16V46"/>',
    stars: [
      [16, 20, 0.8],
      [48, 20, 0.8],
    ],
  },
  everbloom: {
    a: '#e06a8a',
    b: '#5f9a4a',
    motif:
      '<path class="b" d="M29 38H35V62H29Z"/><path class="b" d="M29 56Q12 58 8 44Q24 42 30 52ZM35 56Q52 58 56 44Q40 42 34 52Z"/><path class="a" d="M32 2Q42 9 36 20Q48 12 54 20Q54 30 41 29Q52 36 44 43Q34 44 32 33Q30 44 20 43Q12 36 23 29Q10 30 10 20Q16 12 28 20Q22 9 32 2Z"/><circle class="y" cx="32" cy="25" r="6"/><circle class="g nl" cx="30" cy="23" r="2"/>',
    stars: [
      [42, 12, 0.9],
      [18, 24, 0.8],
    ],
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

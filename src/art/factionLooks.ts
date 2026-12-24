/**
 * Each faction's visual signature (spec 0035): what its people wear and carry, so a unit reads as its
 * faction at a glance and never as another's. `tests/factionLooks.test.ts` checks every kit sprite:
 *
 *   marks    pieces only this faction uses; every unit shows at least one (summons and `pending` aside)
 *   never    pieces this faction never wears
 *
 * A mark belongs to one faction: if another faction's unit shows it, the test fails. A new faction
 * adds its entry here; a new character shows one of its faction's marks.
 */
import type { SpriteKitLook } from './sprites/types';

export interface LookRule {
  readonly label: string;
  readonly test: (k: SpriteKitLook) => boolean;
}

export interface FactionLook {
  /** The look in a few words. */
  readonly signature: string;
  /** What they wear and carry, and the colours. */
  readonly wears: string;
  readonly marks: readonly LookRule[];
  readonly never: readonly LookRule[];
  /** Units that show no mark yet, to redraw. */
  readonly pending: readonly string[];
}

/** The armour, garb, trim and headwear ramps of a unit: its clothes, not its skin or hair. */
const cloth = (k: SpriteKitLook): readonly string[] =>
  [k.ramps.armour, k.ramps.garb, k.ramps.trim, k.ramps.headwear].filter((r): r is string => r !== null);
const wears =
  (...ramps: string[]) =>
  (k: SpriteKitLook) =>
    cloth(k).some((r) => ramps.includes(r));

export const FACTION_LOOKS: Readonly<Record<string, FactionLook>> = {
  templars: {
    signature: 'Plate and faith',
    wears:
      'Bright steel plate under surcoats and capes in the side’s colour, white linen and crimson, gold trim. Shields (kite, badge, round), a pavise, crossbows, longbows with quivers, lances, and horses in saddle cloth, caparison or gilded plate. Siege engines of oak and iron hung with the side’s cloth and the badge. The clergy wear linen, crimson and brown robes, a book or a cross in hand. With each star the holy light grows: gilding, then a halo, a sunburst, wings.',
    marks: [
      { label: 'bright steel plate', test: (k) => k.ramps.armour === 'steel' },
      {
        label: 'a kite or badge shield',
        test: (k) => k.offhand === 'shield_kite' || k.offhand === 'shield_badge',
      },
      { label: 'a crossbow or a lance', test: (k) => k.weapon === 'xbow' || k.weapon === 'lance' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
      { label: 'on horseback', test: (k) => k.mounted && !k.camel && !k.wolf },
      { label: 'templar gold trim', test: wears('trimTemplars') },
      {
        label: 'a prayer book in the bare hand',
        test: (k) => k.offhand === 'book' && (k.weapon === 'hand' || k.weapon === 'none'),
      },
    ],
    never: [{ label: 'a fur pelt', test: (k) => k.back === 'pelt' }],
    pending: [],
  },
  empire: {
    signature: 'Lacquer, silk and the Way',
    wears:
      'Dark lacquered plate with crimson cords, red lacquer on the foot soldiers, shinobi in night black, monks in saffron and rust, daoists in jade, onmyoji in indigo, sumo wrestlers in a mawashi. Laced shoulder guards, crested helms, banners, scarf tails. The yari and naginata, paired knives, throwing stars, the bo, a moon spade, a war fan and a brush as tall as its writer. With each star the spirit grows: cords and gilding, then a spirit behind the fighter.',
    marks: [
      { label: 'dark lacquered plate', test: (k) => k.build === 'samurai' && k.ramps.armour === 'darkSteel' },
      { label: 'red lacquer armour', test: (k) => k.ramps.armour === 'crimson' && k.build !== 'robe' },
      { label: 'shinobi black', test: wears('night') },
      { label: 'monk saffron or rust', test: wears('saffron', 'rust') },
      { label: 'daoist jade or onmyoji indigo', test: wears('jade', 'jadeDeep', 'indigo') },
      { label: 'dynasty red trim', test: wears('trimEmpire') },
      { label: 'a sumo build', test: (k) => k.build === 'wrestler' },
      {
        label: 'throwing star, bo, war fan, whisk or great brush',
        test: (k) => ['star', 'bo', 'fan', 'whisk', 'brush'].includes(k.weapon),
      },
      { label: 'a second knife', test: (k) => k.offhand === 'kunai' || k.offhand === 'knife' },
    ],
    never: [{ label: 'a fur pelt', test: (k) => k.back === 'pelt' }],
    pending: [],
  },
  northmen: {
    signature: 'Fur, iron and frost',
    wears:
      'Shaggy fur mantles over bare chests, leather and dark mail, braids and beards, beast heads and horned helms, axes, harpoons and round shields (spec 0139). The frost takes more of them with each star: rime, then blue skin and ice growing from the shoulders.',
    marks: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'a hand axe', test: (k) => k.weapon === 'axe' || k.offhand === 'axe' },
      // The valkyrie line (spec 0044): no other faction wears wings.
      { label: "a valkyrie's wings", test: (k) => k.back === 'wings' },
    ],
    never: [
      { label: 'plate armour', test: (k) => k.build === 'plate' },
      { label: 'a cloth cape', test: (k) => k.back === 'cape' },
      { label: 'bright steel plate', test: (k) => k.ramps.armour === 'steel' },
    ],
    pending: [],
  },
  barrow: {
    signature: 'Bones and grave green',
    wears:
      'Bare skeletons, floating ghosts and hunched corpses (spec 0131) under rotting grave green shrouds and rusted iron, light in the sockets of the skulls. Scythes, sickles, bone bows, skull staves, claws and censers.',
    marks: [
      { label: 'a grave green shroud', test: wears('grave') },
      { label: 'a dead body', test: (k) => ['skeleton', 'ghost', 'rot'].includes(k.build) },
      {
        label: 'a scythe, a sickle, a bone bow, a skull staff, claws or a censer',
        test: (k) =>
          ['scythe', 'greatscythe', 'sickle', 'sickles', 'bonebow', 'skullstaff', 'claws', 'censer'].includes(
            k.weapon,
          ),
      },
    ],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'bright steel plate', test: (k) => k.ramps.armour === 'steel' },
    ],
    pending: [],
  },
  elves: {
    signature: 'Leaf and bow',
    wears:
      'Autumn leaf, amber to russet, over birch pale leathers and a slight build, long hair in the wind, pointed ears and a mantle of pointed leaves, one large cloth in the side’s colour. Bows that curl at their tips, willow leaf swords, crescent blades, staffs that are living plants. With each star the wild answers: an elf alone, then the wild’s marks (feathers, pitcher plants, a boar’s skull), then its spirit behind them (storm arrows, a ghost wolf, the full moon, old roots with jaws). Their walking oaks wear autumn crowns and wish ribbons. No green, which is the Bramble Pact’s, no brown leather, no heavy plate and no furs.',
    marks: [{ label: 'elven autumn leaf', test: wears('sylvan') }],
    never: [
      { label: 'plate armour', test: (k) => k.build === 'plate' },
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'bright steel plate', test: (k) => k.ramps.armour === 'steel' },
    ],
    pending: [],
  },
  dwarves: {
    signature: 'Brass and beards',
    wears:
      'As wide as they are tall: great boots, a big nose, a beard that is never the same twice, brass on leather and iron. An apron, long coat, robe or cape in the side’s colour. Tower shields with an anvil on them, hammers, picks, a steam drill, blunderbusses, cannons held in the arms, cogs and wrenches, and a trade carried on the back. They build walking boilers with a face, one-eyed turrets and a roaring cannon. With each star the forge burns hotter: tools, then brass and stove pipes, then open fire.',
    marks: [
      { label: 'dwarven brass', test: wears('brass') },
      { label: 'an anvil tower shield', test: (k) => k.offhand === 'shield_anvil' },
      {
        label: 'a dwarven body or machine',
        test: (k) =>
          [
            'smith',
            'miner',
            'gunner',
            'tinker',
            'king',
            'bombardier',
            'pilot',
            'walker',
            'turret',
            'cannon',
          ].includes(k.build),
      },
    ],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'bright steel plate', test: (k) => k.ramps.armour === 'steel' },
    ],
    pending: [],
  },
  sultanate: {
    signature: 'Sand, sun and turquoise',
    wears:
      'Sand coloured robes and wraps, turquoise trim and a turquoise sash from shoulder to hip, gold that grows with rank, turbans, cowls and veils. Curved blades, bows from camelback, sun staves, oil lamps.',
    marks: [
      { label: 'desert sand robes', test: wears('sand') },
      { label: 'sultanate turquoise', test: wears('turquoise') },
      { label: 'on a camel', test: (k) => k.camel },
    ],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'plate armour', test: (k) => k.build === 'plate' },
      { label: 'bright steel plate', test: (k) => k.ramps.armour === 'steel' },
    ],
    pending: [],
  },
  coven: {
    signature: 'Violet shawls and bone charms',
    wears:
      'A ragged violet shawl hung with bones, over gowns, feathers or swamp. Brooms, crows, cats and walking cauldrons keep them company. No plate, no steel, no furs.',
    marks: [{ label: 'coven violet', test: wears('coven') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'plate armour', test: (k) => k.build === 'plate' },
      { label: 'bright steel plate', test: (k) => k.ramps.armour === 'steel' },
    ],
    pending: [],
  },
  legion: {
    signature: 'Oxblood belt strips and crested helms',
    wears:
      'Red belt strips over a short tunic, bare arms and legs, crested helms, tower shields, short swords and pila, banded iron that turns to gold, a standard for the bearers. No fur, no kite or badge shield, no quiver.',
    marks: [{ label: 'legion oxblood', test: wears('legion') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
    ],
    pending: [],
  },
  orcs: {
    signature: 'Green hide and dried blood',
    wears:
      'Green skin under dried-blood hide and leather, skulls and teeth for trophies, a horned skull on the shoulder, crude cleavers, great axes and spears, great war wolves. With each star more trophies, then burning blood. No bright steel plate, no hand axe, no fur pelt.',
    marks: [{ label: 'orc blood hide', test: wears('orcHide') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'bright steel plate', test: (k) => k.ramps.armour === 'steel' },
      { label: 'a hand axe', test: (k) => k.weapon === 'axe' || k.offhand === 'axe' },
    ],
    pending: [],
  },
  circus: {
    signature: 'Harlequin rose and gold braid',
    wears:
      "Rose red against the side's colour in diamonds and stripes, a white ruff edged in rose, painted faces, jester caps and top hats, gold braid, knives, whips and torches. With each star more of the show: a unicycle, a trapeze on balloons, a hoop of fire, a whole stage. No plate, no fur, no quiver.",
    marks: [{ label: 'carnival rose', test: wears('circus') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'plate armour', test: (k) => k.build === 'plate' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
    ],
    pending: [],
  },
  moonbound: {
    signature: 'Moonlit slate homespun',
    wears:
      'Rough homespun and patched cloaks in moonlit slate, leather, silver charms; hunting bows without a quiver, hayforks, knives, moon staffs, broken chains, a greatsword and a great axe, and the moon behind them. No plate, no fur pelt (the fur is their own), no quiver.',
    marks: [{ label: 'moonlit slate', test: wears('moonbound') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'plate armour', test: (k) => k.build === 'plate' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
    ],
    pending: [],
  },
  cult: {
    signature: 'Ember robes and hoard gold',
    wears:
      'Ember red robes and tabards over ash grey, hoard gold beads, horns, scales and skin wings; fire on staffs, shields with a face, wyverns, bare fists alight. No fur pelt, no quiver, no bow.',
    marks: [{ label: 'cult ember', test: wears('cult') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
      { label: 'a bow', test: (k) => k.weapon === 'bow' || k.weapon === 'xbow' },
    ],
    pending: [],
  },
  mirror: {
    signature: 'Silvered glass habits',
    wears:
      'Silver glass blue habits, a round looking glass behind the head; standing mirrors for shields, bows of glass, lenses on staffs, twin blades. The glass gets in with each star: a mirror carried, a part of him silvered, then glass skin and gold. The Kaleidoscope line is glass from the start and ends in pieces. No fur pelt, no quiver.',
    marks: [{ label: 'mirror silver', test: wears('mirror') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'plate armour', test: (k) => k.build === 'plate' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
    ],
    pending: [],
  },
  library: {
    signature: 'Vellum robes and books',
    wears:
      'Pale vellum and printed paper, rubric red trim, gold at the top; giant quills, nibs and books, a strapped stack of books on the back. The Ink Blot line is living ink, the Bookworm line turns into folded paper. No fur pelt, no quiver, no bow.',
    marks: [{ label: 'library vellum', test: wears('vellum') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
      { label: 'a bow', test: (k) => k.weapon === 'bow' || k.weapon === 'xbow' },
    ],
    pending: [],
  },
  hourglass: {
    signature: 'Dusk ochre robes and the hours',
    wears:
      'Dusk ochre robes over umber, gold and white at the top; clock faces, pendulums, hourglasses and sundials worn or carried, blades shaped like clock hands, bows without a quiver. The Moth line has moth wings and feelers. No fur pelt, no quiver, no hand axe.',
    marks: [{ label: 'hourglass ochre', test: wears('hourglass') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
      { label: 'a hand axe', test: (k) => k.weapon === 'axe' || k.offhand === 'axe' },
    ],
    pending: [],
  },
  chess: {
    signature: 'Carved ivory and ebony',
    wears:
      'Ivory or ebony, on the turned foot of a chess piece, with chequers and gold: pawns behind a chessboard shield, rooks who turn into a tower and a castle, knights on a carved horse, bishops in a slit mitre with a crook, queens in a chequered gown with swords, a prince, a regent and a king on his throne. No fur pelt, no quiver, no bow, no hand axe.',
    marks: [{ label: 'chess ivory or ebony', test: wears('chessIvory', 'chessEbony') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
      { label: 'a bow', test: (k) => k.weapon === 'bow' || k.weapon === 'xbow' },
      { label: 'a hand axe', test: (k) => k.weapon === 'axe' || k.offhand === 'axe' },
    ],
    pending: [],
  },
  dream: {
    signature: 'Dusk mauve robes and moon-pale trim',
    wears:
      'Dusk mauve and moon-pale lilac over nightclothes, and a nightcap with a gold moon on it: sleepers with a moon on a staff, the last in a walking bed, knights in armour over pyjamas, grey Nightmares with shadow for legs, the last half mare, shepherds in wool, sandmen with a sack, a dustbin or made of sand, archers with too many eyes. No fur pelt, no quiver, no hand axe.',
    marks: [{ label: 'dream mauve', test: wears('dream') }],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
      { label: 'a hand axe', test: (k) => k.weapon === 'axe' || k.offhand === 'axe' },
    ],
    pending: [],
  },
  bramble: {
    signature: 'Living briar: bark, thorns and roses',
    wears:
      'Hedge green leaves, bark, pale thorns and a garland of briar roses, one large cloth in the side’s colour. Imps with thorned backs and bark shields; dryads in petals with living bows; crones under thickets and rose gowns; stalkers in bark masks with blades of thorn; antlered fey lords; walking hedges with a rose for a heart. With each star the briar grows: in bud, all thorns, in full bloom. Never a fur pelt, a quiver or a hand axe.',
    marks: [
      {
        label: 'a bramble ramp',
        test: wears('bramble', 'brambleThorn', 'brambleBlue', 'brambleTeal', 'brambleViolet', 'brambleOchre'),
      },
      {
        label: 'a bramble body',
        test: (k) => ['imp', 'dryad', 'crone', 'stalker', 'hedge'].includes(k.build),
      },
    ],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
      { label: 'a hand axe', test: (k) => k.weapon === 'axe' || k.offhand === 'axe' },
    ],
    pending: [],
  },
  unlit: {
    signature: 'Soot blue and candle gold',
    wears:
      'Soot, ash grey, indigo dusk, violet and dim ember under sweeps’ caps, top hats, pot lids, veils and burnt crowns, with stolen candles and lanterns; brushes, bows, ladles, razors and candle snuffers. Never a fur pelt, a quiver or a hand axe.',
    marks: [
      {
        label: 'an unlit ramp',
        test: wears('unlit', 'unlitGlow', 'unlitAsh', 'unlitIndigo', 'unlitEmber', 'unlitViolet'),
      },
    ],
    never: [
      { label: 'a fur pelt', test: (k) => k.back === 'pelt' },
      { label: 'a quiver of arrows', test: (k) => k.back === 'quiver' },
      { label: 'a hand axe', test: (k) => k.weapon === 'axe' || k.offhand === 'axe' },
    ],
    pending: [],
  },
};

/** Hand made sprites (the spec 0026 pilots, the four legged boar): no kit look to check. */
export const HAND_DRAWN: ReadonlySet<string> = new Set([
  'genin',
  'marshal',
  'wild_boar',
  'black_cat',
  'tusked_boar',
  'dire_boar',
  'circus_lion',
  'great_lion',
  'circus_bear',
  'great_stag',
  'blood_totem',
  'skull_totem',
  'legion_standard',
  'aquila_standard',
  'eagle_standard',
  'dragon_egg',
  'dragon_whelp',
  'drake',
  'great_dragon',
]);

/**
 * The faction mark machines carry (spec 0047): they wear no kit, so their banner is their sign. The
 * machine builders paint it; `tests/factionLooks.test.ts` checks the banners against it.
 */
export const MACHINE_MARK = {
  templars: { cloth: '#f2ede0', cross: '#b3262d' },
} as const;

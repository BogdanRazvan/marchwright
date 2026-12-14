/**
 * Pixel sprite characters (spec 0026). `SPRITE_PILOT` lists the units that show their sprite in
 * the battle and on the board (their hidden 3D model drives the animation). Preview sheets: `npm run sprites`.
 * Pilots approved 2026-11-30; templars and the Eastern Dynasty switched on 2026-11-30 (spec 0027);
 * the Northmen drawn from the start (spec 0033).
 */
import { genin } from './genin';
import { marshal } from './marshal';
import type { SpriteDef } from './types';
import { knight } from './units/knight';
import { scout } from './units/scout';
import { knightBrother } from './units/knight_brother';
import { ashenMarshal } from './units/ashen_marshal';
import { ashigaru } from './units/ashigaru';
import { bhikkhuMonk } from './units/bhikkhu_monk';
import { chunin } from './units/chunin';
import { daimyo } from './units/daimyo';
import { gokenin } from './units/gokenin';
import { jonin } from './units/jonin';
import { joninGenin } from './units/jonin_genin';
import { samaneraMonk } from './units/samanera_monk';
import { theraMonk } from './units/thera_monk';
import { theraStatue } from './units/thera_statue';
import { ironShogun } from './units/iron_shogun';
import { frostJarl } from './units/frost_jarl';
import { squire } from './units/squire';
import { crusader } from './units/crusader';
import { stalker } from './units/stalker';
import { boarcaller } from './units/boarcaller';
import { bladedancer } from './units/bladedancer';
import { oakheart } from './units/oakheart';
import { wildBoar } from './units/wild_boar';
import { blackCat } from './units/black_cat';
import { direBoar, elderOak, greatStag, oakSapling, tuskedBoar, worldTree } from './units/elf_beasts';
import {
  beastcaller,
  briarmage,
  galebow,
  lordOfTheHunt,
  manhunter,
  moonblade,
  paleHunter,
  stormbow,
  swordsinger,
  thornking,
} from './units/elf_evolutions';
import { thornweaver } from './units/thornweaver';
import {
  anvilguard,
  anvilThane,
  blastminer,
  boomgunner,
  forgewarden,
  masterOfMines,
  grandArtificer,
  machinist,
  sapper,
  thunderer,
  thunderlord,
  steamPilot,
  steamPilotIron,
  steamPilotLord,
  tinkerer,
  mountainKing,
  highKing,
  worldbreaker,
  masterBombardier,
  siegewright,
  doomcannon,
} from './units/dwarves';
import { clockworkTurret, grandTurret, repeaterTurret } from './units/turrets';
import { ironJuggernaut, steamKnight, steamLord } from './units/steam_knights';
import { dwarfCannon } from './units/dwarf_cannon';
import { swiftbow } from './units/swiftbow';
import { footArcher } from './units/foot_archer';
import { longbowmen } from './units/longbowmen';
import { crossbowmen } from './units/crossbowmen';
import { monk } from './units/monk';
import { priest } from './units/priest';
import { cardinal } from './units/cardinal';
import { daoInitiate } from './units/dao_initiate';
import { daoist } from './units/daoist';
import { daoMaster } from './units/dao_master';
import { ofudaScribe } from './units/ofuda_scribe';
import { onmyoji } from './units/onmyoji';
import { grandOnmyoji } from './units/grand_onmyoji';
import { shikigamiFox } from './units/shikigami_fox';
import { rikishi } from './units/rikishi';
import { sekiwake } from './units/sekiwake';
import { yokozuna } from './units/yokozuna';
import { bearsark } from './units/bearsark';
import { berserker } from './units/berserker';
import { ulfhednar } from './units/ulfhednar';
import { harpooner } from './units/harpooner';
import { whaler } from './units/whaler';
import { seaWolfJarl } from './units/sea_wolf_jarl';
import { shieldmaiden } from './units/shieldmaiden';
import { valkyrie } from './units/valkyrie';
import { brynhild } from './units/brynhild';
import { oathsworn } from './units/oathsworn';
import { paladin } from './units/paladin';
import { holyChampion } from './units/holy_champion';
import { raider } from './units/raider';
import { reaver } from './units/reaver';
import { frostbane } from './units/frostbane';
import { icePriest } from './units/ice_priest';
import { winterLord } from './units/winter_lord';
import { fimbulKing } from './units/fimbul_king';
import { risenGuard } from './units/risen_guard';
import { risenArcher } from './units/risen_archer';
import { risenMinion } from './units/risen_minion';
import { barrowWight } from './units/barrow_wight';
import { graveWight } from './units/grave_wight';
import { wightLord } from './units/wight_lord';
import { gravedigger } from './units/gravedigger';
import { boneCollector } from './units/bone_collector';
import { ossuaryKeeper } from './units/ossuary_keeper';
import { boneArcher } from './units/bone_archer';
import { deadeye } from './units/deadeye';
import { wraithArcher } from './units/wraith_archer';
import { shambler } from './units/shambler';
import { ghoul } from './units/ghoul';
import { ghast } from './units/ghast';
import { fallenKnight } from './units/fallen_knight';
import { deathKnight } from './units/death_knight';
import { dreadKnight } from './units/dread_knight';
import { bonePriest } from './units/bone_priest';
import { boneBishop } from './units/bone_bishop';
import { charnelPontiff } from './units/charnel_pontiff';
import { shade } from './units/shade';
import { banshee } from './units/banshee';
import { keeningQueen } from './units/keening_queen';
import { plagueBearer } from './units/plague_bearer';
import { pestilent } from './units/pestilent';
import { plagueLord } from './units/plague_lord';
import { necromancer } from './units/necromancer';
import { lich } from './units/lich';
import { archlich } from './units/archlich';
import { runeCarver } from './units/rune_carver';
import { runemaster } from './units/runemaster';
import { galdrElder } from './units/galdr_elder';
import {
  camelArcher,
  djinnBinder,
  duneRider,
  duneRunner,
  duneStalker,
  duneWarden,
  grandVizier,
  highPriestess,
  horseLord,
  lampKeeper,
  masterOfDjinn,
  sandstormLord,
  sandWarden,
  sandWraith,
  shadowVizier,
  solarOracle,
  sunPriestess,
  vizierOfNight,
} from './units/sultanate';
import { djinn, grandDjinn, lampDjinn } from './units/sultanate_djinn';
import {
  bogCrone,
  crowWitch,
  cunningWoman,
  fenMother,
  hearthWitch,
  hollowWitch,
  motherOfCats,
  cauldronCrone,
  witchQueen,
  queenOfHollows,
  hedgeWitch,
  mireHag,
  ravenMother,
  rookWitch,
  wiseWoman,
} from './units/coven';
import {
  bloodShaman,
  bloodTotem,
  bloodaxe,
  bloodking,
  bonebreaker,
  chieftain,
  gorebelly,
  grunt,
  mountainhide,
  packRider,
  pitBrute,
  ravager,
  skullHurler,
  skullSeer,
  skullTotem,
  spearChucker,
  spiritCaller,
  warlord,
  wolfLord,
  wolfRider,
} from './units/orcs';
import {
  aquilaStandard,
  aquilifer,
  centurion,
  consul,
  eagleBearer,
  eagleStandard,
  evocatus,
  firstSpear,
  hastatus,
  imperator,
  lancerPrimus,
  legate,
  legionStandard,
  optio,
  pilumHurler,
  princeps,
  signifer,
  tesserarius,
  triarius,
  tribune,
  velite,
} from './units/legion';
import {
  acrobat,
  beastTamer,
  circusBear,
  circusLion,
  fireEater,
  flamebreather,
  flyingStar,
  grandRingmaster,
  greatLion,
  infernoShowman,
  ironStrongman,
  juggler,
  knifeJuggler,
  lionTamer,
  masterOfBeasts,
  masterOfBlades,
  masterOfCeremonies,
  ringmaster,
  strongman,
  titanOfTheRing,
  trapezeArtist,
} from './units/circus';
import {
  alpha,
  bloodmoonBeast,
  cursedHunter,
  elderAlpha,
  farmhand,
  howlingSeer,
  hulkingBrute,
  ironhide,
  moonColossus,
  moonPriestess,
  moonhunter,
  packRunner,
  packStalker,
  packlord,
  ripper,
  silverbolt,
  voiceOfTheMoon,
  wolfKing,
} from './units/moonbound';
import {
  acolyte,
  dragonBreath,
  dragonEgg,
  dragonKnight,
  dragonPriest,
  dragonWhelp,
  drake,
  emberMonk,
  flameTongue,
  goldWarden,
  greatDragon,
  hoardKeeper,
  kobold,
  koboldChief,
  koboldDigger,
  koboldKing,
  scaleGuard,
  skyLancer,
  treasurer,
  wyrmGuard,
  wyrmLord,
  wyvernRider,
  zealot,
} from './units/cult';
import {
  doppel,
  echo,
  glassArcher,
  glassNovice,
  glassShard,
  kaleidoscope,
  kaleidoscopeChild,
  lanternLens,
  lensGrinder,
  lookingGlassAbbess,
  mirrorMonk,
  mirrorSaint,
  perfectCopy,
  prismArcher,
  shardThrower,
  silveredSister,
  speculum,
  sunLens,
  theShatteredOne,
} from './units/mirror';
import {
  archivist,
  bookworm,
  bookwyrm,
  copyist,
  errata,
  footnote,
  illuminator,
  indexDragon,
  inkBlot,
  inkColossus,
  inkGolem,
  keeperOfTheClosedStacks,
  librarian,
  marginalia,
  paperWorm,
  reader,
  scribe,
  storyteller,
  theLastChapter,
} from './units/library';
import {
  abbotOfHours,
  childOfYesterday,
  chronicler,
  clockKnight,
  duskMoth,
  highNoon,
  lastMoment,
  mothOfHours,
  noonPriest,
  oldManOfTomorrow,
  pendulumKnight,
  prophet,
  sandNovice,
  secondHand,
  sundialKeeper,
  theEternal,
  theForeseer,
  timeMonk,
  yesterdaysSelf,
} from './units/hourglass';

export const SPRITE_DEFS: Readonly<Record<string, SpriteDef>> = {
  marshal,
  genin,
  squire,
  iron_shogun: ironShogun,
  frost_jarl: frostJarl,
  thera_statue: theraStatue,
  thera_monk: theraMonk,
  samanera_monk: samaneraMonk,
  jonin_genin: joninGenin,
  jonin: jonin,
  gokenin: gokenin,
  daimyo: daimyo,
  chunin: chunin,
  bhikkhu_monk: bhikkhuMonk,
  ashigaru: ashigaru,
  ashen_marshal: ashenMarshal,
  knight_brother: knightBrother,
  scout: scout,
  knight: knight,
  crusader: crusader,
  foot_archer: footArcher,
  swiftbow,
  thornweaver,
  stalker,
  boarcaller,
  bladedancer,
  oakheart,
  wild_boar: wildBoar,
  galebow,
  stormbow,
  manhunter,
  pale_hunter: paleHunter,
  briarmage,
  thornking,
  swordsinger,
  moonblade,
  beastcaller,
  lord_of_the_hunt: lordOfTheHunt,
  elder_oak: elderOak,
  world_tree: worldTree,
  oak_sapling: oakSapling,
  tusked_boar: tuskedBoar,
  dire_boar: direBoar,
  great_stag: greatStag,
  anvilguard,
  forgewarden,
  anvil_thane: anvilThane,
  sapper,
  blastminer,
  master_of_mines: masterOfMines,
  thunderer,
  boomgunner,
  thunderlord,
  tinkerer,
  machinist,
  grand_artificer: grandArtificer,
  clockwork_turret: clockworkTurret,
  repeater_turret: repeaterTurret,
  grand_turret: grandTurret,
  steam_knight: steamKnight,
  steam_lord: steamLord,
  iron_juggernaut: ironJuggernaut,
  steam_pilot: steamPilot,
  steam_pilot_lord: steamPilotLord,
  steam_pilot_iron: steamPilotIron,
  mountain_king: mountainKing,
  high_king: highKing,
  worldbreaker,
  master_bombardier: masterBombardier,
  siegewright,
  doomcannon,
  dwarf_cannon: dwarfCannon,
  longbowmen: longbowmen,
  crossbowmen: crossbowmen,
  monk: monk,
  priest: priest,
  cardinal: cardinal,
  dao_initiate: daoInitiate,
  daoist: daoist,
  dao_master: daoMaster,
  ofuda_scribe: ofudaScribe,
  onmyoji: onmyoji,
  grand_onmyoji: grandOnmyoji,
  shikigami_fox: shikigamiFox,
  rikishi,
  sekiwake,
  yokozuna,
  bearsark,
  berserker,
  ulfhednar,
  harpooner,
  whaler,
  sea_wolf_jarl: seaWolfJarl,
  rune_carver: runeCarver,
  runemaster,
  galdr_elder: galdrElder,
  shieldmaiden,
  valkyrie,
  brynhild,
  oathsworn,
  paladin,
  holy_champion: holyChampion,
  raider,
  reaver,
  frostbane,
  ice_priest: icePriest,
  winter_lord: winterLord,
  fimbul_king: fimbulKing,
  risen_guard: risenGuard,
  risen_archer: risenArcher,
  risen_minion: risenMinion,
  barrow_wight: barrowWight,
  grave_wight: graveWight,
  wight_lord: wightLord,
  gravedigger,
  bone_collector: boneCollector,
  ossuary_keeper: ossuaryKeeper,
  bone_archer: boneArcher,
  deadeye,
  wraith_archer: wraithArcher,
  shambler: shambler,
  ghoul: ghoul,
  ghast: ghast,
  fallen_knight: fallenKnight,
  death_knight: deathKnight,
  dread_knight: dreadKnight,
  bone_priest: bonePriest,
  bone_bishop: boneBishop,
  charnel_pontiff: charnelPontiff,
  shade: shade,
  banshee: banshee,
  keening_queen: keeningQueen,
  plague_bearer: plagueBearer,
  pestilent: pestilent,
  plague_lord: plagueLord,
  necromancer: necromancer,
  lich: lich,
  archlich: archlich,
  dune_runner: duneRunner,
  dune_stalker: duneStalker,
  sand_wraith: sandWraith,
  camel_archer: camelArcher,
  dune_rider: duneRider,
  horse_lord: horseLord,
  sun_priestess: sunPriestess,
  solar_oracle: solarOracle,
  high_priestess: highPriestess,
  sand_warden: sandWarden,
  dune_warden: duneWarden,
  sandstorm_lord: sandstormLord,
  djinn_binder: djinnBinder,
  lamp_keeper: lampKeeper,
  master_of_djinn: masterOfDjinn,
  djinn,
  lamp_djinn: lampDjinn,
  grand_djinn: grandDjinn,
  grand_vizier: grandVizier,
  hedge_witch: hedgeWitch,
  cunning_woman: cunningWoman,
  wise_woman: wiseWoman,
  crow_witch: crowWitch,
  rook_witch: rookWitch,
  raven_mother: ravenMother,
  bog_crone: bogCrone,
  mire_hag: mireHag,
  fen_mother: fenMother,
  hearth_witch: hearthWitch,
  hollow_witch: hollowWitch,
  mother_of_cats: motherOfCats,
  black_cat: blackCat,
  cauldron_crone: cauldronCrone,
  witch_queen: witchQueen,
  queen_of_hollows: queenOfHollows,
  shadow_vizier: shadowVizier,
  vizier_of_night: vizierOfNight,
  grunt,
  ravager,
  bloodaxe,
  spear_chucker: spearChucker,
  skull_hurler: skullHurler,
  bonebreaker,
  wolf_rider: wolfRider,
  pack_rider: packRider,
  wolf_lord: wolfLord,
  blood_shaman: bloodShaman,
  skull_seer: skullSeer,
  spirit_caller: spiritCaller,
  pit_brute: pitBrute,
  gorebelly,
  mountainhide,
  chieftain,
  warlord,
  bloodking,
  blood_totem: bloodTotem,
  skull_totem: skullTotem,
  hastatus,
  princeps,
  triarius,
  velite,
  pilum_hurler: pilumHurler,
  lancer_primus: lancerPrimus,
  signifer,
  aquilifer,
  eagle_bearer: eagleBearer,
  optio,
  tesserarius,
  evocatus,
  centurion,
  first_spear: firstSpear,
  tribune,
  legate,
  consul,
  imperator,
  legion_standard: legionStandard,
  aquila_standard: aquilaStandard,
  eagle_standard: eagleStandard,
  juggler,
  knife_juggler: knifeJuggler,
  master_of_blades: masterOfBlades,
  strongman,
  iron_strongman: ironStrongman,
  titan_of_the_ring: titanOfTheRing,
  acrobat,
  trapeze_artist: trapezeArtist,
  flying_star: flyingStar,
  fire_eater: fireEater,
  flamebreather,
  inferno_showman: infernoShowman,
  lion_tamer: lionTamer,
  beast_tamer: beastTamer,
  master_of_beasts: masterOfBeasts,
  ringmaster,
  grand_ringmaster: grandRingmaster,
  master_of_ceremonies: masterOfCeremonies,
  circus_lion: circusLion,
  great_lion: greatLion,
  circus_bear: circusBear,
  cursed_hunter: cursedHunter,
  silverbolt,
  moonhunter,
  farmhand,
  ripper,
  bloodmoon_beast: bloodmoonBeast,
  pack_runner: packRunner,
  pack_stalker: packStalker,
  packlord,
  moon_priestess: moonPriestess,
  howling_seer: howlingSeer,
  voice_of_the_moon: voiceOfTheMoon,
  hulking_brute: hulkingBrute,
  ironhide,
  moon_colossus: moonColossus,
  alpha,
  elder_alpha: elderAlpha,
  wolf_king: wolfKing,
  acolyte,
  zealot,
  dragon_priest: dragonPriest,
  scale_guard: scaleGuard,
  wyrm_guard: wyrmGuard,
  dragon_knight: dragonKnight,
  ember_monk: emberMonk,
  flame_tongue: flameTongue,
  dragon_breath: dragonBreath,
  kobold_digger: koboldDigger,
  kobold_chief: koboldChief,
  kobold_king: koboldKing,
  hoard_keeper: hoardKeeper,
  gold_warden: goldWarden,
  treasurer,
  wyvern_rider: wyvernRider,
  sky_lancer: skyLancer,
  wyrm_lord: wyrmLord,
  dragon_egg: dragonEgg,
  dragon_whelp: dragonWhelp,
  drake,
  great_dragon: greatDragon,
  kobold,
  glass_novice: glassNovice,
  mirror_monk: mirrorMonk,
  speculum,
  shard_thrower: shardThrower,
  glass_archer: glassArcher,
  prism_archer: prismArcher,
  lens_grinder: lensGrinder,
  lantern_lens: lanternLens,
  sun_lens: sunLens,
  silvered_sister: silveredSister,
  mirror_saint: mirrorSaint,
  looking_glass_abbess: lookingGlassAbbess,
  echo,
  doppel,
  perfect_copy: perfectCopy,
  kaleidoscope_child: kaleidoscopeChild,
  kaleidoscope,
  the_shattered_one: theShatteredOne,
  glass_shard: glassShard,
  scribe,
  copyist,
  illuminator,
  librarian,
  archivist,
  keeper_of_the_closed_stacks: keeperOfTheClosedStacks,
  footnote,
  marginalia,
  errata,
  bookworm,
  bookwyrm,
  index_dragon: indexDragon,
  paper_worm: paperWorm,
  ink_blot: inkBlot,
  ink_golem: inkGolem,
  ink_colossus: inkColossus,
  reader,
  storyteller,
  the_last_chapter: theLastChapter,
  clock_knight: clockKnight,
  pendulum_knight: pendulumKnight,
  second_hand: secondHand,
  chronicler,
  prophet,
  the_foreseer: theForeseer,
  sand_novice: sandNovice,
  time_monk: timeMonk,
  abbot_of_hours: abbotOfHours,
  moth_of_hours: mothOfHours,
  dusk_moth: duskMoth,
  last_moment: lastMoment,
  sundial_keeper: sundialKeeper,
  noon_priest: noonPriest,
  high_noon: highNoon,
  child_of_yesterday: childOfYesterday,
  old_man_of_tomorrow: oldManOfTomorrow,
  the_eternal: theEternal,
  yesterdays_self: yesterdaysSelf,
};

/**
 * Units shown as sprites in the battle and on the board: every unit with a drawn sprite (the pilots,
 * then each approved faction of spec 0027). The rest still show their pixelated 3D model.
 */
export const SPRITE_PILOT: ReadonlySet<string> = new Set<string>(Object.keys(SPRITE_DEFS));

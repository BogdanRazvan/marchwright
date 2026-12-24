/**
 * Every character, one file each (see define.ts for what a file holds). Add a new character's file
 * here too; a test checks that every file under this folder is listed.
 */
import type { CharacterDef } from './define';
import genin from './empire/genin';
import ironShogun from './empire/iron_shogun';
import chunin from './empire/chunin';
import jonin from './empire/jonin';
import samaneraMonk from './empire/samanera_monk';
import bhikkhuMonk from './empire/bhikkhu_monk';
import theraMonk from './empire/thera_monk';
import ashigaru from './empire/ashigaru';
import gokenin from './empire/gokenin';
import daimyo from './empire/daimyo';
import joninGenin from './empire/jonin_genin';
import theraStatue from './empire/thera_statue';
import daoInitiate from './empire/dao_initiate';
import daoist from './empire/daoist';
import daoMaster from './empire/dao_master';
import ofudaScribe from './empire/ofuda_scribe';
import onmyoji from './empire/onmyoji';
import grandOnmyoji from './empire/grand_onmyoji';
import shikigamiFox from './empire/shikigami_fox';
import rikishi from './empire/rikishi';
import sekiwake from './empire/sekiwake';
import yokozuna from './empire/yokozuna';
import ashenMarshal from './templars/ashen_marshal';
import cinderHusk from './templars/cinder_husk';
import hollowKing from './barrow/hollow_king';
import masterlessBlade from './empire/masterless_blade';
import paleEmpress from './barrow/pale_empress';
import fallenGrandmaster from './templars/fallen_grandmaster';
import redWarchief from './orcs/red_warchief';
import ironPraetor from './legion/iron_praetor';
import cardinal from './templars/cardinal';
import ballista from './templars/ballista';
import catapult from './templars/catapult';
import trebuchet from './templars/trebuchet';
import crossbowmen from './templars/crossbowmen';
import crusader from './templars/crusader';
import footArcher from './templars/foot_archer';
import knight from './templars/knight';
import knightBrother from './templars/knight_brother';
import longbowmen from './templars/longbowmen';
import marshal from './templars/marshal';
import monk from './templars/monk';
import priest from './templars/priest';
import scout from './templars/scout';
import squire from './templars/squire';
import bearsark from './northmen/bearsark';
import berserker from './northmen/berserker';
import ulfhednar from './northmen/ulfhednar';
import frostJarl from './northmen/frost_jarl';
import harpooner from './northmen/harpooner';
import whaler from './northmen/whaler';
import seaWolfJarl from './northmen/sea_wolf_jarl';
import runeCarver from './northmen/rune_carver';
import runemaster from './northmen/runemaster';
import galdrElder from './northmen/galdr_elder';
import shieldmaiden from './northmen/shieldmaiden';
import valkyrie from './northmen/valkyrie';
import brynhild from './northmen/brynhild';
import oathsworn from './templars/oathsworn';
import paladin from './templars/paladin';
import holyChampion from './templars/holy_champion';
import raider from './northmen/raider';
import reaver from './northmen/reaver';
import frostbane from './northmen/frostbane';
import icePriest from './northmen/ice_priest';
import winterLord from './northmen/winter_lord';
import fimbulKing from './northmen/fimbul_king';
import risenGuard from './barrow/risen_guard';
import risenArcher from './barrow/risen_archer';
import risenMinion from './barrow/risen_minion';
import barrowWight from './barrow/barrow_wight';
import graveWight from './barrow/grave_wight';
import wightLord from './barrow/wight_lord';
import gravedigger from './barrow/gravedigger';
import boneCollector from './barrow/bone_collector';
import ossuaryKeeper from './barrow/ossuary_keeper';
import boneArcher from './barrow/bone_archer';
import deadeye from './barrow/deadeye';
import wraithArcher from './barrow/wraith_archer';
// The Barrow Host's later lines (spec 0052).
import shambler from './barrow/shambler';
import ghoul from './barrow/ghoul';
import ghast from './barrow/ghast';
import fallenKnight from './barrow/fallen_knight';
import deathKnight from './barrow/death_knight';
import dreadKnight from './barrow/dread_knight';
import bonePriest from './barrow/bone_priest';
import boneBishop from './barrow/bone_bishop';
import charnelPontiff from './barrow/charnel_pontiff';
import shade from './barrow/shade';
import banshee from './barrow/banshee';
import keeningQueen from './barrow/keening_queen';
import plagueBearer from './barrow/plague_bearer';
import pestilent from './barrow/pestilent';
import plagueLord from './barrow/plague_lord';
import necromancer from './barrow/necromancer';
import lich from './barrow/lich';
import archlich from './barrow/archlich';
// The Elves.
import swiftbow from './elves/swiftbow';
import stalker from './elves/stalker';
import boarcaller from './elves/boarcaller';
import oakheart from './elves/oakheart';
import bladedancer from './elves/bladedancer';
import wildBoar from './elves/wild_boar';
import thornweaver from './elves/thornweaver';
import galebow from './elves/galebow';
import stormbow from './elves/stormbow';
import manhunter from './elves/manhunter';
import paleHunter from './elves/pale_hunter';
import briarmage from './elves/briarmage';
import thornking from './elves/thornking';
import swordsinger from './elves/swordsinger';
import moonblade from './elves/moonblade';
import beastcaller from './elves/beastcaller';
import lordOfTheHunt from './elves/lord_of_the_hunt';
import elderOak from './elves/elder_oak';
import worldTree from './elves/world_tree';
import tuskedBoar from './elves/tusked_boar';
import direBoar from './elves/dire_boar';
import greatStag from './elves/great_stag';
import oakSapling from './elves/oak_sapling';
// The Deepforge Dwarves (spec 0112).
import anvilguard from './dwarves/anvilguard';
import forgewarden from './dwarves/forgewarden';
import anvilThane from './dwarves/anvil_thane';
import sapper from './dwarves/sapper';
import blastminer from './dwarves/blastminer';
import masterOfMines from './dwarves/master_of_mines';
import thunderer from './dwarves/thunderer';
import boomgunner from './dwarves/boomgunner';
import thunderlord from './dwarves/thunderlord';
import tinkerer from './dwarves/tinkerer';
import machinist from './dwarves/machinist';
import grandArtificer from './dwarves/grand_artificer';
import clockworkTurret from './dwarves/clockwork_turret';
import repeaterTurret from './dwarves/repeater_turret';
import grandTurret from './dwarves/grand_turret';
import steamKnight from './dwarves/steam_knight';
import steamLord from './dwarves/steam_lord';
import ironJuggernaut from './dwarves/iron_juggernaut';
import steamPilot from './dwarves/steam_pilot';
import steamPilotLord from './dwarves/steam_pilot_lord';
import steamPilotIron from './dwarves/steam_pilot_iron';
import mountainKing from './dwarves/mountain_king';
import highKing from './dwarves/high_king';
import worldbreaker from './dwarves/worldbreaker';
import masterBombardier from './dwarves/master_bombardier';
import siegewright from './dwarves/siegewright';
import doomcannon from './dwarves/doomcannon';
import dwarfCannon from './dwarves/dwarf_cannon';
// The Sun Sultanate (spec 0114).
import duneRunner from './sultanate/dune_runner';
import duneStalker from './sultanate/dune_stalker';
import sandWraith from './sultanate/sand_wraith';
import camelArcher from './sultanate/camel_archer';
import duneRider from './sultanate/dune_rider';
import horseLord from './sultanate/horse_lord';
import sunPriestess from './sultanate/sun_priestess';
import solarOracle from './sultanate/solar_oracle';
import highPriestess from './sultanate/high_priestess';
import sandWarden from './sultanate/sand_warden';
import duneWarden from './sultanate/dune_warden';
import sandstormLord from './sultanate/sandstorm_lord';
import djinnBinder from './sultanate/djinn_binder';
import lampKeeper from './sultanate/lamp_keeper';
import masterOfDjinn from './sultanate/master_of_djinn';
import djinn from './sultanate/djinn';
import lampDjinn from './sultanate/lamp_djinn';
import grandDjinn from './sultanate/grand_djinn';
import grandVizier from './sultanate/grand_vizier';
import shadowVizier from './sultanate/shadow_vizier';
import vizierOfNight from './sultanate/vizier_of_night';
import hedgeWitch from './coven/hedge_witch';
import cunningWoman from './coven/cunning_woman';
import wiseWoman from './coven/wise_woman';
import crowWitch from './coven/crow_witch';
import rookWitch from './coven/rook_witch';
import ravenMother from './coven/raven_mother';
import bogCrone from './coven/bog_crone';
import mireHag from './coven/mire_hag';
import fenMother from './coven/fen_mother';
import hearthWitch from './coven/hearth_witch';
import hollowWitch from './coven/hollow_witch';
import motherOfCats from './coven/mother_of_cats';
import blackCat from './coven/black_cat';
import cauldronCrone from './coven/cauldron_crone';
import witchQueen from './coven/witch_queen';
import queenOfHollows from './coven/queen_of_hollows';

import hastatus from './legion/hastatus';
import princeps from './legion/princeps';
import triarius from './legion/triarius';
import velite from './legion/velite';
import pilumHurler from './legion/pilum_hurler';
import lancerPrimus from './legion/lancer_primus';
import signifer from './legion/signifer';
import aquilifer from './legion/aquilifer';
import eagleBearer from './legion/eagle_bearer';
import legionStandard from './legion/legion_standard';
import aquilaStandard from './legion/aquila_standard';
import eagleStandard from './legion/eagle_standard';
import optio from './legion/optio';
import tesserarius from './legion/tesserarius';
import evocatus from './legion/evocatus';
import centurion from './legion/centurion';
import firstSpear from './legion/first_spear';
import tribune from './legion/tribune';
import legate from './legion/legate';
import consul from './legion/consul';
import imperator from './legion/imperator';
import grunt from './orcs/grunt';
import ravager from './orcs/ravager';
import bloodaxe from './orcs/bloodaxe';
import spearChucker from './orcs/spear_chucker';
import skullHurler from './orcs/skull_hurler';
import bonebreaker from './orcs/bonebreaker';
import wolfRider from './orcs/wolf_rider';
import packRider from './orcs/pack_rider';
import wolfLord from './orcs/wolf_lord';
import bloodShaman from './orcs/blood_shaman';
import skullSeer from './orcs/skull_seer';
import spiritCaller from './orcs/spirit_caller';
import bloodTotem from './orcs/blood_totem';
import skullTotem from './orcs/skull_totem';
import pitBrute from './orcs/pit_brute';
import gorebelly from './orcs/gorebelly';
import mountainhide from './orcs/mountainhide';
import chieftain from './orcs/chieftain';
import warlord from './orcs/warlord';
import bloodking from './orcs/bloodking';
import juggler from './circus/juggler';
import knifeJuggler from './circus/knife_juggler';
import masterOfBlades from './circus/master_of_blades';
import strongman from './circus/strongman';
import ironStrongman from './circus/iron_strongman';
import titanOfTheRing from './circus/titan_of_the_ring';
import acrobat from './circus/acrobat';
import trapezeArtist from './circus/trapeze_artist';
import flyingStar from './circus/flying_star';
import fireEater from './circus/fire_eater';
import flamebreather from './circus/flamebreather';
import infernoShowman from './circus/inferno_showman';
import lionTamer from './circus/lion_tamer';
import beastTamer from './circus/beast_tamer';
import masterOfBeasts from './circus/master_of_beasts';
import ringmaster from './circus/ringmaster';
import grandRingmaster from './circus/grand_ringmaster';
import masterOfCeremonies from './circus/master_of_ceremonies';
import circusLion from './circus/circus_lion';
import greatLion from './circus/great_lion';
import circusBear from './circus/circus_bear';
import cursedHunter from './moonbound/cursed_hunter';
import silverbolt from './moonbound/silverbolt';
import moonhunter from './moonbound/moonhunter';
import farmhand from './moonbound/farmhand';
import ripper from './moonbound/ripper';
import bloodmoonBeast from './moonbound/bloodmoon_beast';
import packRunner from './moonbound/pack_runner';
import packStalker from './moonbound/pack_stalker';
import packlord from './moonbound/packlord';
import moonPriestess from './moonbound/moon_priestess';
import howlingSeer from './moonbound/howling_seer';
import voiceOfTheMoon from './moonbound/voice_of_the_moon';
import hulkingBrute from './moonbound/hulking_brute';
import ironhide from './moonbound/ironhide';
import moonColossus from './moonbound/moon_colossus';
import alpha from './moonbound/alpha';
import elderAlpha from './moonbound/elder_alpha';
import wolfKing from './moonbound/wolf_king';
import acolyte from './cult/acolyte';
import zealot from './cult/zealot';
import dragonPriest from './cult/dragon_priest';
import scaleGuard from './cult/scale_guard';
import wyrmGuard from './cult/wyrm_guard';
import dragonKnight from './cult/dragon_knight';
import emberMonk from './cult/ember_monk';
import flameTongue from './cult/flame_tongue';
import dragonBreath from './cult/dragon_breath';
import koboldDigger from './cult/kobold_digger';
import koboldChief from './cult/kobold_chief';
import koboldKing from './cult/kobold_king';
import hoardKeeper from './cult/hoard_keeper';
import goldWarden from './cult/gold_warden';
import treasurer from './cult/treasurer';
import wyvernRider from './cult/wyvern_rider';
import skyLancer from './cult/sky_lancer';
import wyrmLord from './cult/wyrm_lord';
import dragonEgg from './cult/dragon_egg';
import dragonWhelp from './cult/dragon_whelp';
import drake from './cult/drake';
import greatDragon from './cult/great_dragon';
import kobold from './cult/kobold';
import glassNoviceUnit from './mirror/glass_novice';
import mirrorMonkUnit from './mirror/mirror_monk';
import speculumUnit from './mirror/speculum';
import shardThrowerUnit from './mirror/shard_thrower';
import glassArcherUnit from './mirror/glass_archer';
import prismArcherUnit from './mirror/prism_archer';
import lensGrinderUnit from './mirror/lens_grinder';
import lanternLensUnit from './mirror/lantern_lens';
import sunLensUnit from './mirror/sun_lens';
import silveredSisterUnit from './mirror/silvered_sister';
import mirrorSaintUnit from './mirror/mirror_saint';
import lookingGlassAbbessUnit from './mirror/looking_glass_abbess';
import echoUnit from './mirror/echo';
import doppelUnit from './mirror/doppel';
import perfectCopyUnit from './mirror/perfect_copy';
import kaleidoscopeChildUnit from './mirror/kaleidoscope_child';
import kaleidoscopeUnit from './mirror/kaleidoscope';
import theShatteredOneUnit from './mirror/the_shattered_one';
import glassShardUnit from './mirror/glass_shard';
import scribeUnit from './library/scribe';
import copyistUnit from './library/copyist';
import illuminatorUnit from './library/illuminator';
import librarianUnit from './library/librarian';
import archivistUnit from './library/archivist';
import keeperOfTheClosedStacksUnit from './library/keeper_of_the_closed_stacks';
import footnoteUnit from './library/footnote';
import marginaliaUnit from './library/marginalia';
import errataUnit from './library/errata';
import bookwormUnit from './library/bookworm';
import bookwyrmUnit from './library/bookwyrm';
import indexDragonUnit from './library/index_dragon';
import inkBlotUnit from './library/ink_blot';
import inkGolemUnit from './library/ink_golem';
import inkColossusUnit from './library/ink_colossus';
import readerUnit from './library/reader';
import storytellerUnit from './library/storyteller';
import theLastChapterUnit from './library/the_last_chapter';
import paperWormUnit from './library/paper_worm';
import clockKnightUnit from './hourglass/clock_knight';
import pendulumKnightUnit from './hourglass/pendulum_knight';
import secondHandUnit from './hourglass/second_hand';
import chroniclerUnit from './hourglass/chronicler';
import prophetUnit from './hourglass/prophet';
import theForeseerUnit from './hourglass/the_foreseer';
import sandNoviceUnit from './hourglass/sand_novice';
import timeMonkUnit from './hourglass/time_monk';
import abbotOfHoursUnit from './hourglass/abbot_of_hours';
import mothOfHoursUnit from './hourglass/moth_of_hours';
import duskMothUnit from './hourglass/dusk_moth';
import lastMomentUnit from './hourglass/last_moment';
import sundialKeeperUnit from './hourglass/sundial_keeper';
import noonPriestUnit from './hourglass/noon_priest';
import highNoonUnit from './hourglass/high_noon';
import childOfYesterdayUnit from './hourglass/child_of_yesterday';
import oldManOfTomorrowUnit from './hourglass/old_man_of_tomorrow';
import theEternalUnit from './hourglass/the_eternal';
import yesterdaysSelfUnit from './hourglass/yesterdays_self';
import sleeperUnit from './dream/sleeper';
import lucidUnit from './dream/lucid';
import oneiromancerUnit from './dream/oneiromancer';
import dreamKnightUnit from './dream/dream_knight';
import somnambulistUnit from './dream/somnambulist';
import wakingLordUnit from './dream/waking_lord';
import nightmareUnit from './dream/nightmare';
import nightHagUnit from './dream/night_hag';
import mareQueenUnit from './dream/mare_queen';
import countingSheepUnit from './dream/counting_sheep';
import ramOfDreamsUnit from './dream/ram_of_dreams';
import goldenFleeceUnit from './dream/golden_fleece';
import sandmanUnit from './dream/sandman';
import dustmanUnit from './dream/dustman';
import theSandmanUnit from './dream/the_sandman';
import insomniacUnit from './dream/insomniac';
import watcherUnit from './dream/watcher';
import theUnsleepingUnit from './dream/the_unsleeping';
import dreamSheepUnit from './dream/dream_sheep';
import pawnUnit from './chess/pawn';
import veteranPawnUnit from './chess/veteran_pawn';
import ironPawnUnit from './chess/iron_pawn';
import rookUnit from './chess/rook';
import towerUnit from './chess/tower';
import castleUnit from './chess/castle';
import courtKnightUnit from './chess/court_knight';
import knightErrantUnit from './chess/knight_errant';
import blackKnightUnit from './chess/black_knight';
import bishopUnit from './chess/bishop';
import archbishopUnit from './chess/archbishop';
import cardinalOfSquaresUnit from './chess/cardinal_of_squares';
import queensGuardUnit from './chess/queens_guard';
import queensHandUnit from './chess/queens_hand';
import theQueenUnit from './chess/the_queen';
import princeUnit from './chess/prince';
import regentUnit from './chess/regent';
import theKingUnit from './chess/the_king';
import brambleImpUnit from './bramble/bramble_imp';
import briarImpUnit from './bramble/briar_imp';
import thornwardenUnit from './bramble/thornwarden';
import brambleArcherUnit from './bramble/bramble_archer';
import thornstalkerUnit from './bramble/thornstalker';
import thornMarksmanUnit from './bramble/thorn_marksman';
import briarCroneUnit from './bramble/briar_crone';
import thornMatriarchUnit from './bramble/thorn_matriarch';
import motherOfBramblesUnit from './bramble/mother_of_brambles';
import brambleStalkerUnit from './bramble/bramble_stalker';
import thornStalkerUnit from './bramble/thorn_stalker';
import brambleReaperUnit from './bramble/bramble_reaper';
import thorncallerUnit from './bramble/thorncaller';
import briarLordUnit from './bramble/briar_lord';
import briarCrownUnit from './bramble/briar_crown';
import brambleHeartUnit from './bramble/bramble_heart';
import briarColossusUnit from './bramble/briar_colossus';
import thicketThatWalksUnit from './bramble/thicket_that_walks';
import sootlingUnit from './unlit/sootling';
import ashlingUnit from './unlit/ashling';
import emberShadeUnit from './unlit/ember_shade';
import candleThiefUnit from './unlit/candle_thief';
import lampThiefUnit from './unlit/lamp_thief';
import lanternbaneUnit from './unlit/lanternbane';
import lanternEaterUnit from './unlit/lantern_eater';
import glareEaterUnit from './unlit/glare_eater';
import umbralWardenUnit from './unlit/umbral_warden';
import paleCutthroatUnit from './unlit/pale_cutthroat';
import paleStalkerUnit from './unlit/pale_stalker';
import pallidExecutionerUnit from './unlit/pallid_executioner';
import vesperUnit from './unlit/vesper';
import vesperaUnit from './unlit/vespera';
import motherOfEmbersUnit from './unlit/mother_of_embers';
import wardenOfAshesUnit from './unlit/warden_of_ashes';
import ashSovereignUnit from './unlit/ash_sovereign';
import theLongDarkUnit from './unlit/the_long_dark';

export const characters: readonly CharacterDef[] = [
  ashenMarshal,
  cinderHusk,
  hollowKing,
  masterlessBlade,
  paleEmpress,
  fallenGrandmaster,
  redWarchief,
  ironPraetor,
  cardinal,
  crossbowmen,
  crusader,
  footArcher,
  knight,
  knightBrother,
  longbowmen,
  marshal,
  monk,
  priest,
  scout,
  squire,
  genin,
  ironShogun,
  frostJarl,
  chunin,
  jonin,
  samaneraMonk,
  bhikkhuMonk,
  theraMonk,
  ashigaru,
  gokenin,
  daimyo,
  joninGenin,
  theraStatue,
  daoInitiate,
  daoist,
  daoMaster,
  ofudaScribe,
  onmyoji,
  grandOnmyoji,
  shikigamiFox,
  rikishi,
  sekiwake,
  yokozuna,
  bearsark,
  berserker,
  ulfhednar,
  harpooner,
  whaler,
  seaWolfJarl,
  runeCarver,
  runemaster,
  galdrElder,
  shieldmaiden,
  valkyrie,
  brynhild,
  oathsworn,
  paladin,
  holyChampion,
  raider,
  reaver,
  frostbane,
  icePriest,
  winterLord,
  fimbulKing,
  risenGuard,
  risenArcher,
  risenMinion,
  barrowWight,
  graveWight,
  wightLord,
  gravedigger,
  boneCollector,
  ossuaryKeeper,
  boneArcher,
  deadeye,
  wraithArcher,
  shambler,
  ghoul,
  ghast,
  fallenKnight,
  deathKnight,
  dreadKnight,
  bonePriest,
  boneBishop,
  charnelPontiff,
  shade,
  banshee,
  keeningQueen,
  plagueBearer,
  pestilent,
  plagueLord,
  necromancer,
  lich,
  archlich,
  ballista,
  catapult,
  trebuchet,
  swiftbow,
  thornweaver,
  stalker,
  boarcaller,
  oakheart,
  bladedancer,
  wildBoar,
  galebow,
  stormbow,
  manhunter,
  paleHunter,
  briarmage,
  thornking,
  swordsinger,
  moonblade,
  beastcaller,
  lordOfTheHunt,
  elderOak,
  worldTree,
  tuskedBoar,
  direBoar,
  greatStag,
  oakSapling,
  anvilguard,
  forgewarden,
  anvilThane,
  sapper,
  blastminer,
  masterOfMines,
  thunderer,
  boomgunner,
  thunderlord,
  tinkerer,
  machinist,
  grandArtificer,
  clockworkTurret,
  repeaterTurret,
  grandTurret,
  steamKnight,
  steamLord,
  ironJuggernaut,
  steamPilot,
  steamPilotLord,
  steamPilotIron,
  mountainKing,
  highKing,
  worldbreaker,
  masterBombardier,
  siegewright,
  doomcannon,
  dwarfCannon,
  duneRunner,
  duneStalker,
  sandWraith,
  camelArcher,
  duneRider,
  horseLord,
  sunPriestess,
  solarOracle,
  highPriestess,
  sandWarden,
  duneWarden,
  sandstormLord,
  djinnBinder,
  lampKeeper,
  masterOfDjinn,
  djinn,
  lampDjinn,
  grandDjinn,
  grandVizier,
  shadowVizier,
  vizierOfNight,
  hedgeWitch,
  cunningWoman,
  wiseWoman,
  crowWitch,
  rookWitch,
  ravenMother,
  bogCrone,
  mireHag,
  fenMother,
  hearthWitch,
  hollowWitch,
  motherOfCats,
  blackCat,
  cauldronCrone,
  witchQueen,
  queenOfHollows,
  hastatus,
  princeps,
  triarius,
  velite,
  pilumHurler,
  lancerPrimus,
  signifer,
  aquilifer,
  eagleBearer,
  legionStandard,
  aquilaStandard,
  eagleStandard,
  optio,
  tesserarius,
  evocatus,
  centurion,
  firstSpear,
  tribune,
  legate,
  consul,
  imperator,
  grunt,
  ravager,
  bloodaxe,
  spearChucker,
  skullHurler,
  bonebreaker,
  wolfRider,
  packRider,
  wolfLord,
  bloodShaman,
  skullSeer,
  spiritCaller,
  bloodTotem,
  skullTotem,
  pitBrute,
  gorebelly,
  mountainhide,
  chieftain,
  warlord,
  bloodking,
  juggler,
  knifeJuggler,
  masterOfBlades,
  strongman,
  ironStrongman,
  titanOfTheRing,
  acrobat,
  trapezeArtist,
  flyingStar,
  fireEater,
  flamebreather,
  infernoShowman,
  lionTamer,
  beastTamer,
  masterOfBeasts,
  ringmaster,
  grandRingmaster,
  masterOfCeremonies,
  circusLion,
  greatLion,
  circusBear,
  cursedHunter,
  silverbolt,
  moonhunter,
  farmhand,
  ripper,
  bloodmoonBeast,
  packRunner,
  packStalker,
  packlord,
  moonPriestess,
  howlingSeer,
  voiceOfTheMoon,
  hulkingBrute,
  ironhide,
  moonColossus,
  alpha,
  elderAlpha,
  wolfKing,
  acolyte,
  zealot,
  dragonPriest,
  scaleGuard,
  wyrmGuard,
  dragonKnight,
  emberMonk,
  flameTongue,
  dragonBreath,
  koboldDigger,
  koboldChief,
  koboldKing,
  hoardKeeper,
  goldWarden,
  treasurer,
  wyvernRider,
  skyLancer,
  wyrmLord,
  dragonEgg,
  dragonWhelp,
  drake,
  greatDragon,
  kobold,
  glassNoviceUnit,
  mirrorMonkUnit,
  speculumUnit,
  shardThrowerUnit,
  glassArcherUnit,
  prismArcherUnit,
  lensGrinderUnit,
  lanternLensUnit,
  sunLensUnit,
  silveredSisterUnit,
  mirrorSaintUnit,
  lookingGlassAbbessUnit,
  echoUnit,
  doppelUnit,
  perfectCopyUnit,
  kaleidoscopeChildUnit,
  kaleidoscopeUnit,
  theShatteredOneUnit,
  glassShardUnit,
  scribeUnit,
  copyistUnit,
  illuminatorUnit,
  librarianUnit,
  archivistUnit,
  keeperOfTheClosedStacksUnit,
  footnoteUnit,
  marginaliaUnit,
  errataUnit,
  bookwormUnit,
  bookwyrmUnit,
  indexDragonUnit,
  inkBlotUnit,
  inkGolemUnit,
  inkColossusUnit,
  readerUnit,
  storytellerUnit,
  theLastChapterUnit,
  paperWormUnit,
  clockKnightUnit,
  pendulumKnightUnit,
  secondHandUnit,
  chroniclerUnit,
  prophetUnit,
  theForeseerUnit,
  sandNoviceUnit,
  timeMonkUnit,
  abbotOfHoursUnit,
  mothOfHoursUnit,
  duskMothUnit,
  lastMomentUnit,
  sundialKeeperUnit,
  noonPriestUnit,
  highNoonUnit,
  childOfYesterdayUnit,
  oldManOfTomorrowUnit,
  theEternalUnit,
  yesterdaysSelfUnit,
  sleeperUnit,
  lucidUnit,
  oneiromancerUnit,
  dreamKnightUnit,
  somnambulistUnit,
  wakingLordUnit,
  nightmareUnit,
  nightHagUnit,
  mareQueenUnit,
  countingSheepUnit,
  ramOfDreamsUnit,
  goldenFleeceUnit,
  sandmanUnit,
  dustmanUnit,
  theSandmanUnit,
  insomniacUnit,
  watcherUnit,
  theUnsleepingUnit,
  dreamSheepUnit,
  pawnUnit,
  veteranPawnUnit,
  ironPawnUnit,
  rookUnit,
  towerUnit,
  castleUnit,
  courtKnightUnit,
  knightErrantUnit,
  blackKnightUnit,
  bishopUnit,
  archbishopUnit,
  cardinalOfSquaresUnit,
  queensGuardUnit,
  queensHandUnit,
  theQueenUnit,
  princeUnit,
  regentUnit,
  theKingUnit,
  brambleImpUnit,
  briarImpUnit,
  thornwardenUnit,
  brambleArcherUnit,
  thornstalkerUnit,
  thornMarksmanUnit,
  briarCroneUnit,
  thornMatriarchUnit,
  motherOfBramblesUnit,
  brambleStalkerUnit,
  thornStalkerUnit,
  brambleReaperUnit,
  thorncallerUnit,
  briarLordUnit,
  briarCrownUnit,
  brambleHeartUnit,
  briarColossusUnit,
  thicketThatWalksUnit,
  sootlingUnit,
  ashlingUnit,
  emberShadeUnit,
  candleThiefUnit,
  lampThiefUnit,
  lanternbaneUnit,
  lanternEaterUnit,
  glareEaterUnit,
  umbralWardenUnit,
  paleCutthroatUnit,
  paleStalkerUnit,
  pallidExecutionerUnit,
  vesperUnit,
  vesperaUnit,
  motherOfEmbersUnit,
  wardenOfAshesUnit,
  ashSovereignUnit,
  theLongDarkUnit,
];

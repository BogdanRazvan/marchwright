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
import adeptApprentice from './mages/adept_apprentice';
import adeptArchmage from './mages/adept_archmage';
import adeptEnchanter from './mages/adept_enchanter';
import adeptFrostweaver from './mages/adept_frostweaver';
import adeptPyromancer from './mages/adept_pyromancer';
import adeptSpellguard from './mages/adept_spellguard';
import arcaneApprentice from './mages/arcane_apprentice';
import arcaneArchmage from './mages/arcane_archmage';
import arcaneEnchanter from './mages/arcane_enchanter';
import arcaneFrostweaver from './mages/arcane_frostweaver';
import arcanePyromancer from './mages/arcane_pyromancer';
import arcaneSpellguard from './mages/arcane_spellguard';
import archonApprentice from './mages/archon_apprentice';
import archonArchmage from './mages/archon_archmage';
import archonEnchanter from './mages/archon_enchanter';
import archonFrostweaver from './mages/archon_frostweaver';
import archonPyromancer from './mages/archon_pyromancer';
import archonSpellguard from './mages/archon_spellguard';
import eternalApprentice from './mages/eternal_apprentice';
import eternalArchmage from './mages/eternal_archmage';
import eternalEnchanter from './mages/eternal_enchanter';
import eternalFrostweaver from './mages/eternal_frostweaver';
import eternalPyromancer from './mages/eternal_pyromancer';
import eternalSpellguard from './mages/eternal_spellguard';
import mageApprentice from './mages/mage_apprentice';
import mageArchmage from './mages/mage_archmage';
import mageEnchanter from './mages/mage_enchanter';
import mageFrostweaver from './mages/mage_frostweaver';
import magePyromancer from './mages/mage_pyromancer';
import mageSpellguard from './mages/mage_spellguard';
import runeboundApprentice from './mages/runebound_apprentice';
import runeboundArchmage from './mages/runebound_archmage';
import runeboundEnchanter from './mages/runebound_enchanter';
import runeboundFrostweaver from './mages/runebound_frostweaver';
import runeboundPyromancer from './mages/runebound_pyromancer';
import runeboundSpellguard from './mages/runebound_spellguard';
import wardedApprentice from './mages/warded_apprentice';
import wardedArchmage from './mages/warded_archmage';
import wardedEnchanter from './mages/warded_enchanter';
import wardedFrostweaver from './mages/warded_frostweaver';
import wardedPyromancer from './mages/warded_pyromancer';
import wardedSpellguard from './mages/warded_spellguard';
import ancientGroveWarden from './rangers/ancient_grove_warden';
import ancientHawkeye from './rangers/ancient_hawkeye';
import ancientLongbowman from './rangers/ancient_longbowman';
import ancientScout from './rangers/ancient_scout';
import ancientThornDruid from './rangers/ancient_thorn_druid';
import ancientTrapper from './rangers/ancient_trapper';
import apexGroveWarden from './rangers/apex_grove_warden';
import apexHawkeye from './rangers/apex_hawkeye';
import apexLongbowman from './rangers/apex_longbowman';
import apexScout from './rangers/apex_scout';
import apexThornDruid from './rangers/apex_thorn_druid';
import apexTrapper from './rangers/apex_trapper';
import elderGroveWarden from './rangers/elder_grove_warden';
import elderHawkeye from './rangers/elder_hawkeye';
import elderLongbowman from './rangers/elder_longbowman';
import elderScout from './rangers/elder_scout';
import elderThornDruid from './rangers/elder_thorn_druid';
import elderTrapper from './rangers/elder_trapper';
import keenGroveWarden from './rangers/keen_grove_warden';
import keenHawkeye from './rangers/keen_hawkeye';
import keenLongbowman from './rangers/keen_longbowman';
import keenScout from './rangers/keen_scout';
import keenThornDruid from './rangers/keen_thorn_druid';
import keenTrapper from './rangers/keen_trapper';
import rangerDruid from './rangers/ranger_druid';
import rangerHawkeye from './rangers/ranger_hawkeye';
import rangerLongbow from './rangers/ranger_longbow';
import rangerScout from './rangers/ranger_scout';
import rangerTrapper from './rangers/ranger_trapper';
import rangerWarden from './rangers/ranger_warden';
import thornboundGroveWarden from './rangers/thornbound_grove_warden';
import thornboundHawkeye from './rangers/thornbound_hawkeye';
import thornboundLongbowman from './rangers/thornbound_longbowman';
import thornboundScout from './rangers/thornbound_scout';
import thornboundThornDruid from './rangers/thornbound_thorn_druid';
import thornboundTrapper from './rangers/thornbound_trapper';
import wildGroveWarden from './rangers/wild_grove_warden';
import wildHawkeye from './rangers/wild_hawkeye';
import wildLongbowman from './rangers/wild_longbowman';
import wildScout from './rangers/wild_scout';
import wildThornDruid from './rangers/wild_thorn_druid';
import wildTrapper from './rangers/wild_trapper';
import armoredBulwarkBot from './robots/armored_bulwark_bot';
import armoredBuzzsaw from './robots/armored_buzzsaw';
import armoredEngineerBot from './robots/armored_engineer_bot';
import armoredGunDrone from './robots/armored_gun_drone';
import armoredLaserPlatform from './robots/armored_laser_platform';
import armoredTitanMech from './robots/armored_titan_mech';
import bulwarkBotMkIi from './robots/bulwark_bot_mk_ii';
import bulwarkBotMkIii from './robots/bulwark_bot_mk_iii';
import bulwarkBotOmega from './robots/bulwark_bot_omega';
import buzzsawMkIi from './robots/buzzsaw_mk_ii';
import buzzsawMkIii from './robots/buzzsaw_mk_iii';
import buzzsawOmega from './robots/buzzsaw_omega';
import engineerBotMkIi from './robots/engineer_bot_mk_ii';
import engineerBotMkIii from './robots/engineer_bot_mk_iii';
import engineerBotOmega from './robots/engineer_bot_omega';
import gunDroneMkIi from './robots/gun_drone_mk_ii';
import gunDroneMkIii from './robots/gun_drone_mk_iii';
import gunDroneOmega from './robots/gun_drone_omega';
import laserPlatformMkIi from './robots/laser_platform_mk_ii';
import laserPlatformMkIii from './robots/laser_platform_mk_iii';
import laserPlatformOmega from './robots/laser_platform_omega';
import reinforcedBulwarkBot from './robots/reinforced_bulwark_bot';
import reinforcedBuzzsaw from './robots/reinforced_buzzsaw';
import reinforcedEngineerBot from './robots/reinforced_engineer_bot';
import reinforcedGunDrone from './robots/reinforced_gun_drone';
import reinforcedLaserPlatform from './robots/reinforced_laser_platform';
import reinforcedTitanMech from './robots/reinforced_titan_mech';
import robotBulwark from './robots/robot_bulwark';
import robotEngineer from './robots/robot_engineer';
import robotGunner from './robots/robot_gunner';
import robotLaser from './robots/robot_laser';
import robotSaw from './robots/robot_saw';
import robotTitan from './robots/robot_titan';
import sentryTurret from './robots/sentry_turret';
import titanMechMkIi from './robots/titan_mech_mk_ii';
import titanMechMkIii from './robots/titan_mech_mk_iii';
import titanMechOmega from './robots/titan_mech_omega';
import titaniumBulwarkBot from './robots/titanium_bulwark_bot';
import titaniumBuzzsaw from './robots/titanium_buzzsaw';
import titaniumEngineerBot from './robots/titanium_engineer_bot';
import titaniumGunDrone from './robots/titanium_gun_drone';
import titaniumLaserPlatform from './robots/titanium_laser_platform';
import titaniumTitanMech from './robots/titanium_titan_mech';
import ashenMarshal from './templars/ashen_marshal';
import cardinal from './templars/cardinal';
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

export const characters: readonly CharacterDef[] = [
  adeptApprentice,
  adeptArchmage,
  adeptEnchanter,
  adeptFrostweaver,
  adeptPyromancer,
  adeptSpellguard,
  arcaneApprentice,
  arcaneArchmage,
  arcaneEnchanter,
  arcaneFrostweaver,
  arcanePyromancer,
  arcaneSpellguard,
  archonApprentice,
  archonArchmage,
  archonEnchanter,
  archonFrostweaver,
  archonPyromancer,
  archonSpellguard,
  eternalApprentice,
  eternalArchmage,
  eternalEnchanter,
  eternalFrostweaver,
  eternalPyromancer,
  eternalSpellguard,
  mageApprentice,
  mageArchmage,
  mageEnchanter,
  mageFrostweaver,
  magePyromancer,
  mageSpellguard,
  runeboundApprentice,
  runeboundArchmage,
  runeboundEnchanter,
  runeboundFrostweaver,
  runeboundPyromancer,
  runeboundSpellguard,
  wardedApprentice,
  wardedArchmage,
  wardedEnchanter,
  wardedFrostweaver,
  wardedPyromancer,
  wardedSpellguard,
  ancientGroveWarden,
  ancientHawkeye,
  ancientLongbowman,
  ancientScout,
  ancientThornDruid,
  ancientTrapper,
  apexGroveWarden,
  apexHawkeye,
  apexLongbowman,
  apexScout,
  apexThornDruid,
  apexTrapper,
  elderGroveWarden,
  elderHawkeye,
  elderLongbowman,
  elderScout,
  elderThornDruid,
  elderTrapper,
  keenGroveWarden,
  keenHawkeye,
  keenLongbowman,
  keenScout,
  keenThornDruid,
  keenTrapper,
  rangerDruid,
  rangerHawkeye,
  rangerLongbow,
  rangerScout,
  rangerTrapper,
  rangerWarden,
  thornboundGroveWarden,
  thornboundHawkeye,
  thornboundLongbowman,
  thornboundScout,
  thornboundThornDruid,
  thornboundTrapper,
  wildGroveWarden,
  wildHawkeye,
  wildLongbowman,
  wildScout,
  wildThornDruid,
  wildTrapper,
  armoredBulwarkBot,
  armoredBuzzsaw,
  armoredEngineerBot,
  armoredGunDrone,
  armoredLaserPlatform,
  armoredTitanMech,
  bulwarkBotMkIi,
  bulwarkBotMkIii,
  bulwarkBotOmega,
  buzzsawMkIi,
  buzzsawMkIii,
  buzzsawOmega,
  engineerBotMkIi,
  engineerBotMkIii,
  engineerBotOmega,
  gunDroneMkIi,
  gunDroneMkIii,
  gunDroneOmega,
  laserPlatformMkIi,
  laserPlatformMkIii,
  laserPlatformOmega,
  reinforcedBulwarkBot,
  reinforcedBuzzsaw,
  reinforcedEngineerBot,
  reinforcedGunDrone,
  reinforcedLaserPlatform,
  reinforcedTitanMech,
  robotBulwark,
  robotEngineer,
  robotGunner,
  robotLaser,
  robotSaw,
  robotTitan,
  sentryTurret,
  titanMechMkIi,
  titanMechMkIii,
  titanMechOmega,
  titaniumBulwarkBot,
  titaniumBuzzsaw,
  titaniumEngineerBot,
  titaniumGunDrone,
  titaniumLaserPlatform,
  titaniumTitanMech,
  ashenMarshal,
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
];

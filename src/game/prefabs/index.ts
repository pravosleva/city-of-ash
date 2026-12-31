// src/game/prefabs/index.ts
import type { PrefabBuilder } from '../../engine/render/prefabs/types'
import { buildJuggernautPrefab } from './juggernautPrefab'
import { buildStreetlightPrefab } from './streetlightPrefab'
import { buildHovercarPrefab } from './hovercarPrefab'
import { buildSaloonBarPrefab } from './saloonBarPrefab'
import { buildAttackDogPrefab } from './attackDogPrefab'
import { buildRedCapPrefab } from './redCapPrefab'
import { buildHydraBossPrefab } from './hydraBossPrefab'
import { buildZombiePrefab } from './zombiePrefab'
import { buildCityPropPrefab } from './cityPropPrefab'
import { buildFireBossPrefab } from './fireBossPrefab'
import { buildFerrisWheelPrefab } from './ferrisWheelPrefab'
import { buildTowerCranePrefab } from './towerCranePrefab'
import { buildFarmPropPrefab } from './farmPropPrefab'
import { buildAshNursePrefab } from './ashNursePrefab'
import { buildPyramidWardenPrefab } from './pyramidWardenPrefab'
import { buildRailwayTrackPrefab } from './railwayTrackPrefab'
import { buildTrainPassengerPrefab } from './trainPassengerPrefab'
import { buildLabPropPrefab } from './labPropPrefab'
import { buildChimeraBossPrefab } from './chimeraBossPrefab'
import { buildXenAlienPrefab } from './xenAlienPrefab'
import { buildHalfLifePrefab } from './halfLifePrefab'
import { buildHalfLifeEnemyPrefab } from './halfLifeEnemyPrefab'
import { buildRedCapHeadPrefab } from './redCapHeadPrefab'
import { buildMoneyCasePrefab } from './moneyCasePrefab'
import { buildNoirPropPrefab } from './noirPropPrefab'
import { buildBloodSplatterPrefab } from './bloodSplatterPrefab'
import { buildNightclubPrefab } from './nightclubPrefab'
import { buildSupermarketPrefab } from './supermarketPrefab'
import { buildSubwayPrefab } from './subwayPrefab'
import { buildStationAttendantPrefab } from './stationAttendantPrefab'
import { buildSecurityTurretPrefab } from './securityTurretPrefab'
import { buildEd209BossPrefab } from './ed209BossPrefab'
import { buildSpiderDronePrefab } from './spiderDronePrefab'
import { buildCentaurBossPrefab } from './centaurBossPrefab'
import { buildPortPrefab } from './portPrefab'
import { buildLeviathanBossPrefab } from './leviathanBossPrefab'
import { buildArchonBossPrefab } from './archonBossPrefab'
import { buildEldritchHorrorPrefab } from './eldritchHorrorPrefab'
import { buildEldritchHorrorV2Prefab } from './eldritchHorrorV2Prefab'
import { buildSporeCrawlerPrefab } from './sporeCrawlerPrefab'
import { buildBioEnforcerPrefab } from './bioEnforcerPrefab'
import { buildCryoLabPrefab } from './cryoLabPrefab'
import { buildCryoJuggernautPrefab } from './cryoJuggernautPrefab'
import { buildIncubatorPrefab } from './incubatorPrefab'
import { buildBroodMatriarchPrefab } from './broodMatriarchPrefab'
import { buildSecretHangarPrefab } from './secretHangarPrefab'
import { buildPlasmaMortarOrbPrefab } from './plasmaMortarOrbPrefab'
import { buildReactorWellPrefab } from './reactorWellPrefab'
import { buildCoreWyrmBossPrefab } from './coreWyrmBossPrefab'
import { buildOmegaSovereignPrefab } from './omegaSovereignPrefab'
import { buildEldritchHorrorV3Prefab } from './eldritchHorrorV3Prefab'
import { buildTyphoonFactoryPrefab } from './typhoonFactoryPrefab'
import { buildElectricalBreakerPrefab } from './electricalBreakerPrefab'
import { buildSupermarketInteriorPrefab } from './supermarketInteriorPrefab'
import { buildArchonMechPrefab } from './archonMechPrefab'
import { buildVendingMachinePrefab } from './vendingMachinePrefab'
import { buildChillerSystemPrefab } from './chillerSystemPrefab'
import { buildCryoWormPrefab } from './cryoWormPrefab'
import { buildBartenderEnemyPrefab } from './bartenderEnemyPrefab'
import { buildBartenderHeadPrefab } from './bartenderHeadPrefab'
import { buildBartenderSeatedPrefab } from './bartenderSeatedPrefab'
import { buildSecretLabExperimentPrefab } from './secretLabExperimentPrefab'
import { buildGltfModelPrefab } from '~/engine/render/prefabs/gltfModelPrefab'

export const GAME_PREFABS: Record<string, PrefabBuilder> = {
  'gltf-model': buildGltfModelPrefab,
  juggernaut: buildJuggernautPrefab,
  streetlight: buildStreetlightPrefab,
  hovercar: buildHovercarPrefab,
  'saloon-bar': buildSaloonBarPrefab,
  'attack-dog': buildAttackDogPrefab,
  'red-cap': buildRedCapPrefab,
  'hydra-boss': buildHydraBossPrefab,
  zombie: buildZombiePrefab,
  'city-prop': buildCityPropPrefab,
  'fire-boss': buildFireBossPrefab,
  'ferris-wheel': buildFerrisWheelPrefab,
  'tower-crane': buildTowerCranePrefab,
  'farm-prop': buildFarmPropPrefab,
  'ash-nurse': buildAshNursePrefab,
  'pyramid-warden': buildPyramidWardenPrefab,
  'railway-track': buildRailwayTrackPrefab,
  'train-passenger': buildTrainPassengerPrefab,
  'lab-prop': buildLabPropPrefab,
  'chimera-boss': buildChimeraBossPrefab,
  'xen-alien': buildXenAlienPrefab,
  'half-life': buildHalfLifePrefab,
  'hl-enemy': buildHalfLifeEnemyPrefab,
  'red-cap-head': buildRedCapHeadPrefab,
  'money-case': buildMoneyCasePrefab,

  'noir-prop': buildNoirPropPrefab,
  'blood-splatter': buildBloodSplatterPrefab,
  nightclub: buildNightclubPrefab,
  supermarket: buildSupermarketPrefab,
  'subway-prop': buildSubwayPrefab,
  'station-attendant': buildStationAttendantPrefab,
  'security-turret': buildSecurityTurretPrefab,
  'ed209-boss': buildEd209BossPrefab,
  'spider-drone': buildSpiderDronePrefab,
  'centaur-boss': buildCentaurBossPrefab,
  'port-prop': buildPortPrefab,
  'leviathan-boss': buildLeviathanBossPrefab,
  'archon-boss': buildArchonBossPrefab,
  'eldritch-horror': buildEldritchHorrorPrefab,
  'eldritch-horror-v2': buildEldritchHorrorV2Prefab,
  'spore-crawler': buildSporeCrawlerPrefab,
  'bio-enforcer': buildBioEnforcerPrefab,
  'cryo-prop': buildCryoLabPrefab,
  'cryo-juggernaut': buildCryoJuggernautPrefab,
  'incubator-prop': buildIncubatorPrefab,
  'brood-matriarch': buildBroodMatriarchPrefab,
  'secret-hangar-prop': buildSecretHangarPrefab,
  'plasma-mortar-orb': buildPlasmaMortarOrbPrefab,
  'reactor-well-prop': buildReactorWellPrefab,
  'core-wyrm-boss': buildCoreWyrmBossPrefab,
  'omega-sovereign': buildOmegaSovereignPrefab,
  'eldritch-horror-v3': buildEldritchHorrorV3Prefab,
  'typhoon-factory': buildTyphoonFactoryPrefab,
  'electrical-breaker': buildElectricalBreakerPrefab,
  'supermarket-interior': buildSupermarketInteriorPrefab,
  'archon-mech': buildArchonMechPrefab,
  'vending-machine': buildVendingMachinePrefab,
  'chiller-system': buildChillerSystemPrefab,
  'cryo-worm': buildCryoWormPrefab,

  'bartender-enemy': buildBartenderEnemyPrefab,
  'bartender-head': buildBartenderHeadPrefab,
  'bartender-seated': buildBartenderSeatedPrefab,

  'secret-lab-prop': buildSecretLabExperimentPrefab,
}

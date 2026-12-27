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

export const GAME_PREFABS: Record<string, PrefabBuilder> = {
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
}

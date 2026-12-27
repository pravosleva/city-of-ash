import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

/**
 * Демо-миссия: «Многоуровневый полигон»
 * Демонстрация поддержки elevation в WalkableZone:
 * верхний мостик (+1.6м), ступенчатые пандусы, основной уровень (0м) и утопленный канал путей (-0.8м).
 */
export const MISSION_0K_ELEVATION_DEMO: ScenarioDefinition = {
  id: 'elevation-demo',
  nextMissionId: 'demo-zenith-finale-sandbox',
  previewBannerUrl: 'https://pravosleva.pro',
  isForDebugMode: true,
  title: {
    ru: '[PRIMARY=Полигон высот][SECONDARY=Демо уровней]',
    en: '[PRIMARY=Elevation Range][SECONDARY=Levels Demo]',
  },
  initialObjective: {
    ru: 'Спуститесь с верхнего мостика (+1.6м) в утопленный рельсовый канал (-0.8м) и поднимитесь на финальный подиум (+1.2м)',
    en: 'Descend from the upper bridge (+1.6m) into the sunken rail channel (-0.8m) and climb to the final podium (+1.2m)',
  },
  showRadar: true,
  topDownCameraHeight: 18,
  skyPreset: 'moonlight',
  fogColor: 0x0f172a,
  fogDensity: 0.012,
  ambientLightIntensity: 1.15,

  victoryScreen: {
    title: {
      ru: 'ПОЛИГОН ВЫСОТ ПРОЙДЕН!',
      en: 'ELEVATION RANGE COMPLETE!',
    },
    message: {
      ru: 'Вы успешно протестировали многоуровневые платформы, спуск на утопленные пути и подъём на верхний ярус.',
      en: 'You successfully tested multi-level platforms, sunken rail tracks, and elevated walkways.',
    },
    continueLabel: {
      ru: 'Далее',
      en: 'Next',
    },
  },

  bounds: {
    width: 84,
    depth: 44,
    showBorder: true,
    borderColor: 0x38bdf8,
    walkableZones: [
      // 1. Верхний командный мостик (+1.6 м)
      { id: 'elev-upper-deck', x: -30, z: 0, width: 12, depth: 12, elevation: 1.6, color: 0x334155 },
      // 2. Ступенчатый спуск с мостика на базовый уровень (1.0 м -> 0.5 м)
      { id: 'elev-step-down-1', x: -22, z: 0, width: 4, depth: 8, elevation: 1.0, color: 0x475569 },
      { id: 'elev-step-down-2', x: -18, z: 0, width: 4, depth: 8, elevation: 0.5, color: 0x64748b },
      // 3. Основной центральный перрон (0.0 м)
      { id: 'elev-main-plaza', x: -8, z: 0, width: 16, depth: 18, elevation: 0, color: 0x1e293b },
      // 4. Ступенька вниз в утопленный рельсовый канал (-0.4 м -> -0.8 м)
      { id: 'elev-track-step', x: 2, z: 0, width: 4, depth: 10, elevation: -0.4, color: 0x334155 },
      { id: 'elev-sunken-tracks', x: 12, z: 0, width: 16, depth: 16, elevation: -0.8, color: 0x0f172a },
      // 5. Ступенчатый подъём на финальный подиум (-0.2 м -> +0.5 м -> +1.2 м)
      { id: 'elev-climb-1', x: 22, z: 0, width: 4, depth: 8, elevation: -0.2, color: 0x334155 },
      { id: 'elev-climb-2', x: 26, z: 0, width: 4, depth: 8, elevation: 0.5, color: 0x475569 },
      { id: 'elev-final-podium', x: 33, z: 0, width: 10, depth: 12, elevation: 1.2, color: 0x0f2922 },
    ],
  },

  entities: [
    // Старт игрока на верхнем мостике (+1.6 м)
    {
      id: 'player',
      kind: 'player',
      position: { x: -32, y: 1.6, z: 0 },
      hp: 100,
      maxHp: 100,
      size: { x: 0.9, y: 1.8, z: 0.9 },
      color: 0x38bdf8,
      collisionMode: 'solid',
    },

    // Припасы на верхнем мостике (y = 1.6)
    {
      id: 'demo-upper-ammo',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -28, y: 1.6, z: -3.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x38bdf8,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 24 },
    },

    // Ориентиры-колонны на основном уровне (y = 0)
    {
      id: 'demo-pillar-n',
      kind: 'prop',
      prefab: 'subway-prop',
      position: { x: -8, y: 0, z: -6.5 },
      size: { x: 1.2, y: 4.0, z: 1.2 },
      color: 0x38bdf8,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'station-pillar' },
    },
    {
      id: 'demo-pillar-s',
      kind: 'prop',
      prefab: 'subway-prop',
      position: { x: -8, y: 0, z: 6.5 },
      size: { x: 1.2, y: 4.0, z: 1.2 },
      color: 0x38bdf8,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'station-pillar' },
    },

    // Рельсы и мишени в утопленном канале (y = -0.8)
    {
      id: 'demo-sunken-rail-bed',
      kind: 'prop',
      prefab: 'subway-prop',
      position: { x: 12, y: 0, z: 0 },
      size: { x: 15, y: 0.14, z: 4.8 },
      color: 0x38bdf8,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'subway-tracks' },
    },
    {
      id: 'demo-turret-1',
      kind: 'enemy',
      prefab: 'turret',
      position: { x: 15, y: -0.8, z: -5.2 },
      hp: 90,
      size: { x: 1.1, y: 1.4, z: 1.1 },
      color: 0xf43f5e,
      collisionMode: 'solid',
      meta: { aggroRange: 20, fireRate: 1.0 },
    },
    {
      id: 'demo-turret-2',
      kind: 'enemy',
      prefab: 'turret',
      position: { x: 15, y: -0.8, z: 5.2 },
      hp: 90,
      size: { x: 1.1, y: 1.4, z: 1.1 },
      color: 0xf43f5e,
      collisionMode: 'solid',
      meta: { aggroRange: 20, fireRate: 1.0 },
    },
    {
      id: 'demo-medkit-sunken',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 11, y: -0.8, z: 0 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 50 },
    },

    // Финальный телепорт на верхнем подиуме (+1.2 м)
    {
      id: 'demo-exit-teleporter',
      kind: 'prop',
      prefab: 'teleporter',
      position: { x: 34.5, y: 1.2, z: 0 },
      size: { x: 2.2, y: 1.8, z: 2.2 },
      color: 0x10b981,
      collisionMode: 'passable',
      meta: { noBulletDamage: true },
    },
    {
      id: 'zone-demo-exit',
      kind: 'trigger',
      position: { x: 34.5, y: 1.2, z: 0 },
      size: { x: 3.6, y: 0.4, z: 3.6 },
      color: 0x10b981,
      collisionMode: 'passable',
      meta: { hidden: true, zoneName: 'demo-exit-zone' },
    },
  ],

  rules: [
    {
      id: 'demo-welcome',
      name: 'Инструкция демо-полигона высот',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-demo-start', source: 'elapsedSec', operator: 'gte', value: 0.05 },
      ],
      actions: [
        { id: 'a-demo-wep', type: 'setFlag', key: 'weaponsDisabled', value: false },
        {
          id: 'a-demo-dlg',
          type: 'showDialog',
          speaker: { ru: 'Инструктор полигона', en: 'Range Instructor' },
          text: {
            ru: 'Вы на верхнем мостике (+1.6 м). Попробуйте режим от 1-го лица [V] и вид сверху, спуститесь в рельсовый канал (-0.8 м) и поднимитесь к телепорту на подиуме (+1.2 м)!',
            en: 'You are on the upper bridge (+1.6m). Try First-Person [V] and Top-Down views, drop into the sunken track channel (-0.8m), and climb to the podium teleporter (+1.2m)!',
          },
        },
        { id: 'a-demo-wait', type: 'wait', ms: 4600 },
        { id: 'a-demo-clear', type: 'clearDialog' },
      ],
    },
    {
      id: 'demo-victory',
      name: 'Завершение демо-полигона',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-demo-exit', source: 'playerZone', operator: 'eq', value: 'demo-exit-zone' },
      ],
      actions: [
        { id: 'a-demo-win', type: 'completeMission' },
      ],
    },
  ],
}

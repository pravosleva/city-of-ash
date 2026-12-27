import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_0SB_9_BLOOD_DEMO: ScenarioDefinition = {
  id: 'blood-fx-demo',
  isForDebugMode: true,
  previewBannerUrl: 'https://pravosleva.pro',
  title: {
    ru: '[PRIMARY=Демо-полигон: Уровни высоты, брызги крови и миномёт][SECONDARY=Отладочная сцена]',
    en: '[PRIMARY=Demo Range: Elevation, Blood FX & Mortar][SECONDARY=Debug Scene]',
  },
  unlockPlasma: true,
  unlockMinigun: true,
  topDownCameraHeight: 15,
  skyPreset: 'sunset',
  initialObjective: {
    ru: 'Протестируйте подъём/спуск по уровням, следы крови на гладком и ребристом контейнерах у охранника, затем активируйте терминал выхода ([E])',
    en: 'Test elevation ramps, blood splatters on smooth and ribbed containers by the guard, then activate the exit terminal ([E])',
  },
  bounds: {
    width: 34,
    depth: 30,
    showBorder: true,
    borderColor: 0xdc2626,
    walkableZones: [
      // Основной нижний полигон (elevation: 0)
      { id: 'demo-arena', x: -2, z: 0, width: 24, depth: 26, color: 0x291812, elevation: 0 },
      // Ступенчатый подъём на возвышенную площадку слева (elevation: 0.4 -> 0.8 -> 1.2)
      { id: 'demo-step-1', x: -12, z: 6, width: 4, depth: 3.5, color: 0x3b231a, elevation: 0.4 },
      { id: 'demo-step-2', x: -12, z: 2.5, width: 4, depth: 3.5, color: 0x472a1f, elevation: 0.8 },
      // Верхняя платформа (elevation: 1.2) для теста обрезки луж у края и полёта головы вниз
      { id: 'demo-high-platform', x: -12, z: -4.5, width: 6, depth: 10.5, color: 0x523124, elevation: 1.2 },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 8.5 },
      hp: 100,
      color: 0x38bdf8,
    },

    // === 1. ЗОМБИ НА ВОЗВЫШЕННОЙ ПЛАТФОРМЕ (elevation: 1.2) ===
    {
      id: 'demo-target-zombie',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: -11.5, y: 1.2, z: -6.5 },
      hp: 45,
      maxHp: 45,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0x3f6212,
      collisionMode: 'passable',
      meta: { noShoot: true, chaseSpeed: 0, aggroRange: 0, noKnockback: true },
    },

    // === 2. КРАСНАЯ КЕПКА, БАРМЕН И ШЕРИФ ===
    {
      id: 'demo-target-redcap',
      kind: 'enemy',
      prefab: 'red-cap',
      position: { x: -6.5, y: 0, z: -6.5 },
      hp: 40,
      maxHp: 40,
      size: { x: 1.0, y: 1.8, z: 1.0 },
      color: 0xef4444,
      collisionMode: 'solid',
      meta: { noShoot: true, chaseSpeed: 0, aggroRange: 0, noKnockback: true },
    },
    {
      id: 'demo-target-bartender',
      kind: 'enemy',
      prefab: 'bartender-enemy',
      position: { x: -2.8, y: 0, z: -7.5 },
      hp: 40,
      maxHp: 40,
      size: { x: 0.95, y: 1.8, z: 0.95 },
      color: 0xf8fafc,
      collisionMode: 'solid',
      meta: { noShoot: true, chaseSpeed: 0, aggroRange: 0, noKnockback: true },
    },
    {
      id: 'demo-target-sheriff',
      kind: 'enemy',
      prefab: 'sheriff-boss',
      position: { x: 0.5, y: 0, z: -7.5 },
      hp: 60,
      maxHp: 60,
      size: { x: 1.4, y: 2.3, z: 1.4 },
      color: 0x451a03,
      collisionMode: 'solid',
      meta: { noShoot: true, chaseSpeed: 0, aggroRange: 0, noKnockback: true },
    },

    // === 3. ОХРАННИК (guard) МЕЖДУ ДВУМЯ КОНТЕЙНЕРАМИ (ГЛАДКИМ И РЕБРИСТЫМ) ===
    {
      id: 'demo-container-smooth',
      kind: 'prop',
      prefab: 'smooth-container',
      position: { x: 4.2, y: 0, z: -3.5 },
      size: { x: 1.6, y: 2.5, z: 4.8 },
      color: 0x475569,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'demo-target-guard',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 6.4, y: 0, z: -3.5 },
      hp: 40,
      maxHp: 40,
      size: { x: 0.9, y: 1.8, z: 0.9 },
      color: 0xb45309,
      collisionMode: 'solid',
      meta: { noShoot: true, chaseSpeed: 0, aggroRange: 0, noKnockback: true },
    },
    {
      id: 'demo-container-ribbed',
      kind: 'prop',
      prefab: 'ribbed-container',
      position: { x: 8.6, y: 0, z: -3.5 },
      size: { x: 1.6, y: 2.5, z: 4.8 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },

    // === 4. СТАЦИОНАРНЫЙ МИНОМЁТ ===
    {
      id: 'demo-target-mortar',
      kind: 'enemy',
      prefab: 'mortar',
      position: { x: -1.2, y: 0, z: -11.0 },
      hp: 100,
      maxHp: 100,
      size: { x: 1.4, y: 1.5, z: 1.4 },
      color: 0xf97316,
      collisionMode: 'solid',
      meta: {
        chaseSpeed: 0,
        aggroRange: 28,
        minRange: 2.5,
        shootInterval: 3.4,
        flightSec: 1.65,
        peakHeight: 9.0,
        blastRadius: 2.5,
        projectileDamage: 16,
        leadFactor: 1.2,
      },
    },

    // === АПТЕЧКА И ТЕРМИНАЛ ЗАВЕРШЕНИЯ ДЕМО ===
    {
      id: 'demo-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -3.5, y: 0, z: 9.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 80 },
    },
    {
      id: 'demo-exit-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 3.5, y: 0, z: 9.5 },
      size: { x: 1.2, y: 1.5, z: 1.2 },
      color: 0x10b981,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'завершения демо-сцены',
          en: 'completing the demo scene',
        },
      },
    },
  ],

  rules: [
    {
      id: 'demo-kill-redcap',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-rc-dead', source: 'entity.isAlive', targetId: 'demo-target-redcap', operator: 'eq', value: false },
      ],
      actions: [
        {
          id: 'a-rc-cam',
          type: 'focusCamera',
          x: -6.5,
          z: -6.5,
          durationMs: 2200,
          heightScale: 0.72,
        },
        {
          id: 'a-rc-slowmo',
          type: 'setTimeScale',
          scale: 0.3,
          durationMs: 2000,
        },
        {
          id: 'a-rc-head',
          type: 'spawnEntity',
          spec: {
            id: 'demo-fx-redcap-head',
            kind: 'prop',
            prefab: 'red-cap-head',
            position: { x: -6.5, y: 0, z: -6.5 },
            color: 0xef4444,
            collisionMode: 'passable',
            meta: { noBulletDamage: true, victimId: 'demo-target-redcap' },
          },
        },
      ],
    },

    {
      id: 'demo-kill-bartender',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-bt-dead', source: 'entity.isAlive', targetId: 'demo-target-bartender', operator: 'eq', value: false },
      ],
      actions: [
        {
          id: 'a-bt-splat',
          type: 'spawnEntity',
          spec: {
            id: 'demo-fx-bartender-blood',
            kind: 'prop',
            prefab: 'blood-splatter',
            position: { x: -2.8, y: 0, z: -7.5 },
            color: 0xdc2626,
            collisionMode: 'passable',
            meta: {
              noBulletDamage: true,
              victimId: 'demo-target-bartender',
              hitHeight: 1.15,
              intensity: 1.2,
            },
          },
        },
      ],
    },

    {
      id: 'demo-kill-sheriff',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-sh-dead', source: 'entity.isAlive', targetId: 'demo-target-sheriff', operator: 'eq', value: false },
      ],
      actions: [
        {
          id: 'a-sh-splat',
          type: 'spawnEntity',
          spec: {
            id: 'demo-fx-sheriff-blood',
            kind: 'prop',
            prefab: 'blood-splatter',
            position: { x: 0.5, y: 0, z: -7.5 },
            color: 0xdc2626,
            collisionMode: 'passable',
            meta: {
              noBulletDamage: true,
              victimId: 'demo-target-sheriff',
              hitHeight: 1.45,
              intensity: 1.5,
            },
          },
        },
      ],
    },

    {
      id: 'demo-complete',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-exit-hacked', source: 'entity.state', targetId: 'demo-exit-terminal', operator: 'eq', value: 'hacked' },
      ],
      actions: [{ id: 'a-demo-win', type: 'completeMission' }],
    },
  ],
}

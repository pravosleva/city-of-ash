import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

const DEMO_ROBOT_GLB_URL = [
  'https:/',
  'threejs.org',
  'examples',
  'models',
  'gltf',
  'RobotExpressive',
  'RobotExpressive.glb',
].join('/')

const DEMO_BUILDING_GLB_URL = [
  'https:/',
  'threejs.org',
  'examples',
  'models',
  'gltf',
  'LittlestTokyo.glb',
].join('/')

export const MISSION_0L: ScenarioDefinition = {
  id: 'demo-gltf-model-showcase',
  nextMissionId: 'demo-zenith-finale-sandbox',
  previewBannerUrl: 'https://pravosleva.pro',
  isForDebugMode: true,
  title: {
    ru: '[PRIMARY=Демо 0L: Внешние 3D-модели (.glb)][SECONDARY=Здания, персонажи, кэш и AnimationMixer]',
    en: '[PRIMARY=Demo 0L: External 3D Models (.glb)][SECONDARY=Buildings, Characters, Cache & AnimationMixer]',
  },
  topDownCameraHeight: 20,
  initialObjective: {
    ru: 'Идея стенда: демонстрация загрузки крупного .glb-здания и анимированных .glb-персонажей через ModelCacheService. Осмотрите здание и нажмите [E] у терминала для вызова спарринг-бота.',
    en: 'Demo concept: showcases loading a large .glb building and animated .glb characters via ModelCacheService. Inspect the building and press [E] at the terminal to spawn a sparring bot.',
  },
  bounds: {
    width: 48,
    depth: 48,
    showBorder: true,
    borderColor: 0x38bdf8,
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 14 },
      hp: 100,
      color: 0x38bdf8,
    },
    // Крупное многоэтажное .glb-здание в глубине площади (с авто-подгонкой под 14 x 12 x 14 м и встроенной анимацией)
    {
      id: 'demo-glb-building',
      kind: 'prop',
      prefab: 'gltf-model',
      position: { x: 0, y: 0, z: -14 },
      size: { x: 14, y: 12, z: 14 },
      color: 0x38bdf8,
      collisionMode: 'solid',
      meta: {
        noBulletDamage: true,
        modelUrl: DEMO_BUILDING_GLB_URL,
        animSpeed: 1.0,
      },
    },
    {
      id: 'gltf-control-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -4.2, y: 0, z: 6 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x38bdf8,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'запуска боевого протокола и спавна второго .glb-бота из кэша',
          en: 'activate combat protocol and spawn cached .glb bot',
        },
      },
    },
    // Демонстрационный NPC на базе внешней .glb-модели со скелетной анимацией
    {
      id: 'demo-glb-android',
      kind: 'prop',
      prefab: 'gltf-model',
      position: { x: -4.5, y: 0, z: -2 },
      size: { x: 1.4, y: 2.2, z: 1.4 },
      color: 0x38bdf8,
      collisionMode: 'solid',
      meta: {
        noBulletDamage: true,
        modelUrl: DEMO_ROBOT_GLB_URL,
        animClip: 'Wave',
        animSpeed: 1.0,
      },
    },
  ],
  rules: [
    {
      id: 'demo-0l-activate-bot',
      name: 'Переключение клипа анимации и мгновенный спавн копии .glb из ModelCacheService',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c1', source: 'entity.state', targetId: 'gltf-control-terminal', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-cam',
          type: 'focusCamera',
          x: 0,
          z: -4,
          durationMs: 2400,
          heightScale: 0.85,
        },
        {
          id: 'a-dlg',
          type: 'showDialog',
          speaker: { ru: 'Терминал сборки', en: 'Assembly Terminal' },
          text: {
            ru: 'Здание и роботы загружены через ModelCacheService; боевой бот клонирован мгновенно из кэша (SkeletonUtils.clone)!',
            en: 'Building and robots loaded via ModelCacheService; combat bot cloned instantly from cache (SkeletonUtils.clone)!',
          },
        },
        // Переключаем анимацию стоящего андроида на танец
        {
          id: 'a-dance',
          type: 'setEntityState',
          targetId: 'demo-glb-android',
          state: 'Dance',
        },
        // Спавним враждебного бота из того же закэшированного .glb с клипом 'Running'
        {
          id: 'a-spawn-glb-enemy',
          type: 'spawnEntity',
          spec: {
            id: 'demo-glb-hunter',
            kind: 'enemy',
            prefab: 'gltf-model',
            position: { x: 6.5, y: 0, z: -2 },
            hp: 120,
            size: { x: 1.4, y: 2.2, z: 1.4 },
            color: 0xf43f5e,
            collisionMode: 'solid',
            meta: {
              modelUrl: DEMO_ROBOT_GLB_URL,
              animClip: 'Running',
              animSpeed: 1.15,
              chaseSpeed: 3.6,
              aggroRange: 36,
              fireRate: 1.5,
              bulletDamage: 10,
            },
          },
        },
        {
          id: 'a-obj',
          type: 'setObjective',
          text: {
            ru: 'Победите спарринг-бота (.glb), чтобы завершить демо-стенд!',
            en: 'Defeat the sparring .glb bot to complete the demo showcase!',
          },
        },
        { id: 'a-wait', type: 'wait', ms: 2000 },
        { id: 'a-clr', type: 'clearDialog' },
      ],
    },
    {
      id: 'demo-0l-win',
      name: 'Завершение демо 0L',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-dead', source: 'entity.isAlive', targetId: 'demo-glb-hunter', operator: 'eq', value: false },
      ],
      actions: [{ id: 'a-win', type: 'completeMission' }],
    },
  ],
}

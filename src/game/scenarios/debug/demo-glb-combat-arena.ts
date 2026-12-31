import type { ScenarioDefinition } from '../../../engine/scenario/ScenarioService'

const TOKYO_BUILDING_URL = './models/LittlestTokyo.glb'
const SOLDIER_GLB_URL = './models/Soldier.glb'
const ROBOT_GLB_URL = './models/RobotExpressive.glb'
const HELMET_GLB_URL = './models/DamagedHelmet.glb'

export const DEMO_GLB_COMBAT_ARENA: ScenarioDefinition = {
  id: 'demo-glb-combat-arena',
  nextMissionId: 'demo-zenith-finale-sandbox',
  previewBannerUrl: 'https://pravosleva.pro',
  isForDebugMode: true,
  title: {
    ru: '[PRIMARY=Эксперимент: Боевой квартал (.glb)][SECONDARY=Здание, патруль солдат, робот и артефакт]',
    en: '[PRIMARY=Experiment: .glb Combat District][SECONDARY=Building, Soldier Patrol, Robot & Relic]',
  },
  unlockPlasma: true,
  unlockMinigun: true,
  topDownCameraHeight: 20,
  skyPreset: 'sunset',
  fogColor: 0x161b26,
  fogDensity: 0.014,
  ambientLightIntensity: 0.95,
  initialObjective: {
    ru: 'Зачистите квартал от .glb-патруля, затем активируйте терминал у главного здания ([E]) для вызова кибер-робота',
    en: 'Clear the district of the .glb patrol, then activate the terminal by the main building ([E]) to summon the cyber-robot',
  },
  bounds: {
    width: 52,
    depth: 52,
    showBorder: true,
    borderColor: 0x38bdf8,
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 18 },
      hp: 100,
      maxHp: 100,
      color: 0x38bdf8,
    },

    // 1. Крупное многоэтажное здание (.glb) в северной части площади
    {
      id: 'glb-district-landmark',
      kind: 'prop',
      prefab: 'gltf-model',
      position: { x: 0, y: 0, z: -15 },
      size: { x: 15, y: 12.5, z: 15 },
      color: 0x38bdf8,
      collisionMode: 'solid',
      meta: {
        noBulletDamage: true,
        modelUrl: TOKYO_BUILDING_URL,
        animSpeed: 1.0,
        enableShadows: false,
      },
    },

    // 2. Высокодетализированный шлем-энергоядро (.glb) на постаменте перед зданием
    {
      id: 'glb-relic-helmet',
      kind: 'prop',
      prefab: 'gltf-model',
      position: { x: 0, y: 1.1, z: -4.5 },
      size: { x: 1.3, y: 1.3, z: 1.3 },
      color: 0xf59e0b,
      collisionMode: 'passable',
      meta: {
        noBulletDamage: true,
        modelUrl: HELMET_GLB_URL,
        alignBottomToZero: false,
        rotY: 0,
      },
    },

    // 3. Терминал запуска второй волны
    {
      id: 'glb-arena-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -4.5, y: 0, z: -4.5 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x38bdf8,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'перегрузки энергоядра и вызова тяжёлого кибер-робота (.glb)',
          en: 'overload the power relic and summon the heavy cyber-robot (.glb)',
        },
      },
    },

    // 4. Патруль из двух .glb-солдат (Soldier.glb) — клонируются из одного кэша с независимыми AnimationMixer
    {
      id: 'glb-soldier-west',
      kind: 'enemy',
      prefab: 'gltf-model',
      position: { x: -9, y: 0, z: 2 },
      hp: 110,
      size: { x: 1.0, y: 1.85, z: 1.0 },
      color: 0xf43f5e,
      collisionMode: 'solid',
      meta: {
        modelUrl: SOLDIER_GLB_URL,
        modelYawOffset: Math.PI, // Soldier.glb в исходнике смотрит вдоль -Z, разворачиваем на +Z
        animClip: 'Run',
        animSpeed: 1.1,
        chaseSpeed: 3.4,
        aggroRange: 38,
        fireRate: 1.3,
        bulletDamage: 10,
      },
    },
    {
      id: 'glb-soldier-east',
      kind: 'enemy',
      prefab: 'gltf-model',
      position: { x: 9, y: 0, z: 2 },
      hp: 110,
      size: { x: 1.0, y: 1.85, z: 1.0 },
      color: 0xf43f5e,
      collisionMode: 'solid',
      meta: {
        modelUrl: SOLDIER_GLB_URL,
        modelYawOffset: Math.PI,
        animClip: 'Run',
        animSpeed: 1.1,
        chaseSpeed: 3.4,
        aggroRange: 38,
        fireRate: 1.3,
        bulletDamage: 10,
      },
    },

    // Аптечка и патроны на флангах
    {
      id: 'glb-arena-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -14, y: 0, z: 10 },
      size: { x: 1.0, y: 1.0, z: 1.0 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 80 },
    },
    {
      id: 'glb-arena-ammo',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 14, y: 0, z: 10 },
      size: { x: 1.1, y: 1.1, z: 1.1 },
      color: 0xf59e0b,
      meta: { pickupType: 'ammo-minigun', ammoAmount: 180 },
    },
  ],
  rules: [
    {
      id: 'glb-arena-lock-terminal',
      name: 'Блокировка терминала до зачистки патруля',
      once: true,
      logic: 'AND',
      conditions: [{ id: 'c-init', source: 'elapsedSec', operator: 'gte', value: 0.05 }],
      actions: [
        { id: 'a-lock', type: 'setEntityState', targetId: 'glb-arena-terminal', state: 'hacked' },
      ],
    },
    {
      id: 'glb-arena-patrol-cleared',
      name: 'Разблокировка терминала после уничтожения обоих .glb-солдат',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-s1', source: 'entity.isAlive', targetId: 'glb-soldier-west', operator: 'eq', value: false },
        { id: 'c-s2', source: 'entity.isAlive', targetId: 'glb-soldier-east', operator: 'eq', value: false },
      ],
      actions: [
        { id: 'a-unlock', type: 'setEntityState', targetId: 'glb-arena-terminal', state: 'idle' },
        {
          id: 'a-dlg-unlock',
          type: 'showDialog',
          speaker: { ru: 'Тактический сканер', en: 'Tactical Scanner' },
          text: {
            ru: 'Патруль нейтрализован. Терминал у постамента со шлемом разблокирован!',
            en: 'Patrol neutralized. The terminal beside the helmet pedestal is now unlocked!',
          },
        },
        {
          id: 'a-obj-term',
          type: 'setObjective',
          text: {
            ru: 'Активируйте терминал ([E]) для вызова финального кибер-робота (.glb)',
            en: 'Activate the terminal ([E]) to summon the final cyber-robot (.glb)',
          },
        },
        { id: 'a-w1', type: 'wait', ms: 2600 },
        { id: 'a-c1', type: 'clearDialog' },
      ],
    },
    {
      id: 'glb-arena-summon-boss',
      name: 'Спавн тяжёлого кибер-робота (.glb) при активации терминала',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-patrol-ok', source: 'entity.isAlive', targetId: 'glb-soldier-west', operator: 'eq', value: false },
        { id: 'c-patrol-ok2', source: 'entity.isAlive', targetId: 'glb-soldier-east', operator: 'eq', value: false },
        { id: 'c-term', source: 'entity.state', targetId: 'glb-arena-terminal', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        { id: 'a-flag-boss', type: 'setFlag', key: 'glbBossSpawned', value: true },
        {
          id: 'a-cam-boss',
          type: 'focusCamera',
          x: 0,
          z: -4.5,
          durationMs: 2400,
          heightScale: 0.78,
          turnSpeed: 2.6,
        },
        {
          id: 'a-slowmo',
          type: 'setTimeScale',
          scale: 0.38,
          durationMs: 1600,
        },
        {
          id: 'a-spawn-boss',
          type: 'spawnEntity',
          spec: {
            id: 'glb-cyber-champion',
            kind: 'enemy',
            prefab: 'gltf-model',
            position: { x: 0, y: 0, z: -6.5 },
            hp: 420,
            maxHp: 420,
            size: { x: 1.6, y: 2.5, z: 1.6 },
            color: 0xf97316,
            collisionMode: 'solid',
            meta: {
              isBoss: true,
              bossTitle: {
                ru: 'СТРАЖ КВАРТАЛА «ЭКСПРЕССИВ-01» (.GLB)',
                en: 'DISTRICT GUARDIAN "EXPRESSIVE-01" (.GLB)',
              },
              modelUrl: ROBOT_GLB_URL,
              animClip: 'Running',
              animSpeed: 1.2,
              chaseSpeed: 3.9,
              aggroRange: 48,
              fireRate: 1.8,
              bulletDamage: 14,
            },
          },
        },
        {
          id: 'a-obj-boss',
          type: 'setObjective',
          text: {
            ru: 'Уничтожьте Стража квартала «Экспрессив-01» (.glb)!',
            en: 'Destroy District Guardian "Expressive-01" (.glb)!',
          },
        },
      ],
    },
    {
      id: 'glb-arena-victory',
      name: 'Завершение экспериментальной миссии',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-boss-spawned', source: 'flag', targetId: 'glbBossSpawned', operator: 'eq', value: true },
        { id: 'c-boss-dead', source: 'entity.isAlive', targetId: 'glb-cyber-champion', operator: 'eq', value: false },
      ],
      actions: [
        {
          id: 'a-win-slowmo',
          type: 'setTimeScale',
          scale: 0.35,
          durationMs: 1800,
        },
        { id: 'a-win-wait', type: 'wait', ms: 1900 },
        { id: 'a-complete', type: 'completeMission' },
      ],
    },
  ],
}

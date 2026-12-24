import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_0J: ScenarioDefinition = {
  id: 'demo-day-night-cycle',
  nextMissionId: 'demo-zenith-finale-sandbox',
  previewBannerUrl: 'https://pravosleva.pro',
  isForDebugMode: true,
  title: {
    ru: '[PRIMARY=Демо 0J: Ускоренный закат и ночь][SECONDARY=Смена освещения и неба]',
    en: '[PRIMARY=Demo 0J: Accelerated Sunset & Night][SECONDARY=Dynamic Day-Night Cycle]',
  },
  unlockPlasma: true,
  topDownCameraHeight: 19,
  skyPreset: 'sunrise',
  fogColor: 0x94a3b8,
  fogDensity: 0.011,
  ambientLightIntensity: 1.15,
  dayNightTransition: {
    startSec: 4,
    durationSec: 20,
    nightFogColor: 0x090b10,
    nightFogDensity: 0.032,
    nightAmbientIntensity: 0.34,
  },
  initialObjective: {
    ru: 'Идея стенда: демонстрация плавного перехода времени суток (dayNightTransition: startSec 4 -> durationSec 20) от утреннего неба (sunrise) к глухой ночи с густым туманом, лунным светом, падающим пеплом (ashEffect) и ночным спавном Безликих Медсестёр. Наблюдайте за освещением в течение 20 секунд.',
    en: 'Demo concept: showcases smooth dynamic time-of-day transition (dayNightTransition: startSec 4 -> durationSec 20) from morning sky (sunrise) to pitch-black night with dense fog, moonlight, falling ash (ashEffect), and nocturnal Ash Nurse spawns. Watch the lighting shift over 20 seconds.',
  },
  bounds: {
    width: 34,
    depth: 34,
    showBorder: true,
    borderColor: 0xfbbf24,
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 8 },
      hp: 100,
      color: 0x38bdf8,
    },
    { id: 'dn-tree-1', kind: 'prop', prefab: 'city-prop', position: { x: -8, y: 0, z: -4 }, size: { x: 1.8, y: 3.6, z: 1.8 }, color: 0x15803d, collisionMode: 'solid', meta: { noBulletDamage: true, propStyle: 'tree' } },
    { id: 'dn-tree-2', kind: 'prop', prefab: 'city-prop', position: { x: 8, y: 0, z: -4 }, size: { x: 1.8, y: 3.6, z: 1.8 }, color: 0x166534, collisionMode: 'solid', meta: { noBulletDamage: true, propStyle: 'tree' } },
    { id: 'dn-lamp-1', kind: 'prop', prefab: 'streetlight', position: { x: -6, y: 0, z: 4 }, color: 0x38bdf8, collisionMode: 'passable', meta: { noBulletDamage: true, rotY: 0 } },
    { id: 'dn-lamp-2', kind: 'prop', prefab: 'streetlight', position: { x: 6, y: 0, z: 4 }, color: 0xfbbf24, collisionMode: 'passable', meta: { noBulletDamage: true, rotY: Math.PI } },
  ],
  rules: [
    {
      id: 'sunset-starts-notice',
      name: 'Уведомление о начале заката (4-я секунда)',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-4s', source: 'elapsedSec', operator: 'gte', value: 4 },
      ],
      actions: [
        {
          id: 'a-4s-dlg',
          type: 'showDialog',
          speaker: { ru: 'Стенд «День/Ночь»', en: 'Day/Night Rig' },
          text: {
            ru: 'Запущен ускоренный переход в ночь (20 сек): солнце уходит за горизонт, сгущается туман.',
            en: 'Accelerated night transition started (20s): sun sets below the horizon, fog thickens.',
          },
        },
        { id: 'a-4s-w', type: 'wait', ms: 3200 },
        { id: 'a-4s-c', type: 'clearDialog' },
      ],
    },
    {
      id: 'nightfall-ash-and-patrol',
      name: 'Полная темнота (24-я секунда): включение пепла и спавн ночных врагов',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-24s', source: 'elapsedSec', operator: 'gte', value: 24 },
      ],
      actions: [
        {
          id: 'a-ash-on',
          type: 'setAtmosphere',
          fogColor: 0x090b10,
          fogDensity: 0.032,
          ambientLightIntensity: 0.34,
          transitionSec: 0.5,
          ashEffect: true,
        },
        {
          id: 'a-spawn-n1',
          type: 'spawnEntity',
          spec: {
            id: 'night-nurse-1',
            kind: 'enemy',
            prefab: 'ash-nurse',
            position: { x: -5, y: 0, z: -8 },
            hp: 95,
            size: { x: 0.85, y: 1.75, z: 0.85 },
            collisionMode: 'passable',
            meta: { noShoot: true, chaseSpeed: 5.2, aggroRange: 30, auraRadius: 1.3, auraDamage: 14, auraInterval: 0.75 },
          },
        },
        {
          id: 'a-spawn-n2',
          type: 'spawnEntity',
          spec: {
            id: 'night-nurse-2',
            kind: 'enemy',
            prefab: 'ash-nurse',
            position: { x: 5, y: 0, z: -8 },
            hp: 95,
            size: { x: 0.85, y: 1.75, z: 0.85 },
            collisionMode: 'passable',
            meta: { noShoot: true, chaseSpeed: 5.2, aggroRange: 30, auraRadius: 1.3, auraDamage: 14, auraInterval: 0.75 },
          },
        },
        {
          id: 'a-night-obj',
          type: 'setObjective',
          text: {
            ru: 'Наступила ночь! Одолейте двух ночных врагов в пепельном тумане для завершения теста.',
            en: 'Night has fallen! Defeat both nocturnal enemies in the ashen fog to complete the test.',
          },
        },
      ],
    },
    {
      id: 'demo-0j-win',
      name: 'Завершение демо 0J',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-nn1', source: 'entity.isAlive', targetId: 'night-nurse-1', operator: 'eq', value: false },
        { id: 'c-nn2', source: 'entity.isAlive', targetId: 'night-nurse-2', operator: 'eq', value: false },
      ],
      actions: [{ id: 'a-win', type: 'completeMission' }],
    },
  ],
}

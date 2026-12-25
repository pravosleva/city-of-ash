import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_0SB_9_BLOOD_DEMO: ScenarioDefinition = {
  id: 'blood-fx-demo',
  isForDebugMode: true,
  previewBannerUrl: 'https://pravosleva.pro',
  title: {
    ru: '[PRIMARY=Демо-полигон: Физика крови, выстрелов и миномёта][SECONDARY=Отладочная сцена]',
    en: '[PRIMARY=Demo Range: Blood, Impact & Mortar FX][SECONDARY=Debug Scene]',
  },
  unlockPlasma: true,
  unlockMinigun: true,
  topDownCameraHeight: 14,
  skyPreset: 'sunset',
  initialObjective: {
    ru: 'Протестируйте эффекты попаданий по манекенам и уничтожьте миномётную установку, затем активируйте терминал выхода ([E])',
    en: 'Test impact effects on the targets and destroy the mortar launcher, then activate the exit terminal ([E])',
  },
  bounds: {
    width: 28,
    depth: 26,
    showBorder: true,
    borderColor: 0xdc2626,
    walkableZones: [{ id: 'demo-arena', x: 0, z: 0, width: 26, depth: 24, color: 0x291812 }],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 7 },
      hp: 100,
      color: 0x38bdf8,
    },

    // === 4 МАНЕКЕНА-ЦЕЛИ ===
    {
      id: 'demo-target-redcap',
      kind: 'enemy',
      prefab: 'red-cap',
      position: { x: -7.5, y: 0, z: -4.5 },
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
      position: { x: -2.5, y: 0, z: -5.5 },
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
      position: { x: 2.5, y: 0, z: -5.5 },
      hp: 60,
      maxHp: 60,
      size: { x: 1.4, y: 2.3, z: 1.4 },
      color: 0x451a03,
      collisionMode: 'solid',
      meta: { noShoot: true, chaseSpeed: 0, aggroRange: 0, noKnockback: true },
    },
    {
      id: 'demo-target-guard',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 7.5, y: 0, z: -4.5 },
      hp: 40,
      maxHp: 40,
      size: { x: 0.9, y: 1.8, z: 0.9 },
      color: 0xb45309,
      collisionMode: 'solid',
      meta: { noShoot: true, chaseSpeed: 0, aggroRange: 0, noKnockback: true },
    },

    // === СТАЦИОНАРНЫЙ МИНОМЁТ ===
    {
      id: 'demo-target-mortar',
      kind: 'enemy',
      prefab: 'mortar',
      position: { x: 0, y: 0, z: -8.5 },
      hp: 100,
      maxHp: 100,
      size: { x: 1.4, y: 1.5, z: 1.4 },
      color: 0xf97316,
      collisionMode: 'solid',
      meta: {
        chaseSpeed: 0,
        aggroRange: 28,
        minRange: 2.5,
        shootInterval: 3.2,
        flightSec: 1.65,
        peakHeight: 9.0,
        blastRadius: 2.5,
        projectileDamage: 18,
        leadFactor: 1.2,
      },
    },

    // === АПТЕЧКА И ТЕРМИНАЛ ЗАВЕРШЕНИЯ ДЕМО ===
    {
      id: 'demo-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -3.5, y: 0, z: 8.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 80 },
    },
    {
      id: 'demo-exit-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 3.5, y: 0, z: 8.5 },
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
    // 1. Смерть Красной Кепки -> слоумо + кино-камера + отлетающая голова со следом крови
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
          x: -7.5,
          z: -4.5,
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
            position: { x: -7.5, y: 0, z: -4.5 },
            color: 0xef4444,
            collisionMode: 'passable',
            meta: { noBulletDamage: true, victimId: 'demo-target-redcap' },
          },
        },
      ],
    },

    // 2. Смерть Бармена Джо -> направленный веер брызг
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
            position: { x: -2.5, y: 0, z: -5.5 },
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

    // 3. Смерть Шерифа Блэквуда -> усиленный фонтан и большая лужа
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
            position: { x: 2.5, y: 0, z: -5.5 },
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

    // 4. Смерть Бандита -> базовый брызг
    {
      id: 'demo-kill-guard',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-gd-dead', source: 'entity.isAlive', targetId: 'demo-target-guard', operator: 'eq', value: false },
      ],
      actions: [
        {
          id: 'a-gd-splat',
          type: 'spawnEntity',
          spec: {
            id: 'demo-fx-guard-blood',
            kind: 'prop',
            prefab: 'blood-splatter',
            position: { x: 7.5, y: 0, z: -4.5 },
            color: 0xdc2626,
            collisionMode: 'passable',
            meta: {
              noBulletDamage: true,
              victimId: 'demo-target-guard',
              hitHeight: 1.15,
              intensity: 1.0,
            },
          },
        },
      ],
    },

    // 5. Завершение демо-сцены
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

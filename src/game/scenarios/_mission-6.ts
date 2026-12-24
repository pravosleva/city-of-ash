import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_6: ScenarioDefinition = {
  id: 'omega-sector',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  isForDebugMode: true,
  title: '[PRIMARY=Миссия 6: Сектор Омега][SECONDARY=Demo]',
  nextMissionId: 'titan-protocol',
  initialObjective: 'Взломайте терминалы Западного и Восточного крыльев ([E]), чтобы снять блокировку Цитадели',
  timeLimitSec: 150,
  ambientMusicUrl: 'https://pravosleva.ru/docs/_exp/music/run_dmc_walk_this_way.mp3',
  ambientMusicVolume: 0.3,
  victoryScreen: {
    title: 'Ядро Омега взломано!',
    message: 'Все защитные контуры сектора подавлены, данные загружены. Операция успешно завершена!',
    continueLabel: 'К Миссии 7 →',
    victorySoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/games/audio/gta-san-andreas.mp3',
  },
  defeatScreen: {
    title: '⚠️ Связь с оперативником потеряна',
    message: 'Система обороны Сектора Омега оказалась сильнее. Попробуйте использовать тактические бонусы в крыльях.',
    retryLabel: '↻ Повторить операцию',
  },
  bounds: {
    width: 44,
    depth: 48,
    showBorder: true,
    borderColor: 0x38bdf8,
    walkableZones: [
      // 1. Южный док высадки
      { id: 'arrival-dock', x: 0, z: 18, width: 14, depth: 8, color: 0x131c2e },
      // 2. Центральный атриум (развилка)
      { id: 'central-atrium', x: 0, z: 6, width: 12, depth: 16, color: 0x162033 },
      // 3. Западный переход и реакторное крыло
      { id: 'west-corridor', x: -10, z: 6, width: 8, depth: 4, color: 0x182236 },
      { id: 'west-wing', x: -16, z: 2, width: 8, depth: 14, color: 0x1e293b },
      // 4. Восточный переход и арсенал
      { id: 'east-corridor', x: 10, z: 6, width: 8, depth: 4, color: 0x182236 },
      { id: 'east-wing', x: 16, z: 2, width: 8, depth: 14, color: 0x1e293b },
      // 5. Северный мост и Цитадель ИИ
      { id: 'north-bridge', x: 0, z: -6, width: 6, depth: 8, color: 0x182236 },
      { id: 'omega-vault', x: 0, z: -16, width: 18, depth: 12, color: 0x1e1b4b },
    ],
  },
  entities: [
    // Игрок
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 19 },
      hp: 100,
      color: 0x38bdf8,
    },

    // Триггер входа в центральный атриум (сюжетный брифинг)
    {
      id: 'atrium-sensor',
      kind: 'trigger',
      position: { x: 0, y: 0, z: 10 },
      size: { x: 10, y: 0.2, z: 3 },
      color: 0x38bdf8,
      meta: { zoneName: 'atrium-entry' },
    },

    // Охрана центрального атриума
    {
      id: 'atrium-guard-1',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: -3.5, y: 0, z: 4 },
      hp: 80,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xf43f5e,
      collisionMode: 'solid',
    },
    {
      id: 'atrium-guard-2',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 3.5, y: 0, z: 4 },
      hp: 80,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xf43f5e,
      collisionMode: 'solid',
    },

    // === ЗАПАДНОЕ КРЫЛО (Реакторный отсек + аптечка) ===
    {
      id: 'west-hazard',
      kind: 'enemy',
      prefab: 'hazard-bot',
      position: { x: -16, y: 0, z: 4 },
      hp: 95,
      size: { x: 1.4, y: 1.4, z: 1.4 },
      color: 0xa855f7,
      collisionMode: 'solid',
      meta: { auraRadius: 3.2, auraDamage: 15, auraInterval: 0.75, noShoot: true },
    },
    {
      id: 'west-guard',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: -16, y: 0, z: -2 },
      hp: 90,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xe11d48,
      collisionMode: 'solid',
    },
    {
      id: 'west-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -18.5, y: 0, z: 6 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 50 },
    },
    {
      id: 'west-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -16, y: 0, z: -4 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: 'взлома западного узла',
      },
    },

    // === ВОСТОЧНОЕ КРЫЛО (Арсенал + OVERDRIVE) ===
    {
      id: 'east-slow-field',
      kind: 'prop',
      position: { x: 16, y: 0, z: 4 },
      size: { x: 7.4, y: 0.12, z: 3.5 },
      color: 0x6366f1,
      collisionMode: 'slow',
      slowFactor: 0.45,
    },
    {
      id: 'east-turret',
      kind: 'enemy',
      prefab: 'turret',
      position: { x: 16, y: 0, z: -1 },
      hp: 90,
      size: { x: 1.5, y: 1.7, z: 1.5 },
      color: 0xdc2626,
      collisionMode: 'solid',
    },
    {
      id: 'east-guard',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 14, y: 0, z: -2 },
      hp: 85,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xf43f5e,
      collisionMode: 'solid',
    },
    {
      id: 'east-overdrive',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 18.5, y: 0, z: 6 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xfbbf24,
      meta: { pickupType: 'overdrive', durationSec: 15 },
    },
    {
      id: 'east-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 16, y: 0, z: -4 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: 'взлома восточного узла',
      },
    },

    // === ГЛАВНЫЙ ШЛЮЗ И ЦИТАДЕЛЬ ОМЕГА ===
    {
      id: 'omega-gate',
      kind: 'door',
      position: { x: 0, y: 0, z: -9.8 },
      size: { x: 6, y: 3.0, z: 0.6 },
      hp: 99999,
      color: 0xa855f7,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: 'Шлюз Цитадели заблокирован! Активируйте терминалы в Западном и Восточном крыльях.',
      },
    },
    {
      id: 'citadel-turret-left',
      kind: 'enemy',
      prefab: 'turret',
      position: { x: -5.5, y: 0, z: -15 },
      hp: 100,
      size: { x: 1.6, y: 1.8, z: 1.6 },
      color: 0xdc2626,
      collisionMode: 'solid',
    },
    {
      id: 'citadel-turret-right',
      kind: 'enemy',
      prefab: 'turret',
      position: { x: 5.5, y: 0, z: -15 },
      hp: 100,
      size: { x: 1.6, y: 1.8, z: 1.6 },
      color: 0xdc2626,
      collisionMode: 'solid',
    },
    {
      id: 'citadel-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -7.5, y: 0, z: -19 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 50 },
    },
    {
      id: 'omega-core-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 0, y: 0, z: -19.5 },
      size: { x: 1.6, y: 1.8, z: 1.6 },
      color: 0xf59e0b,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: 'загрузки данных ядра Омега',
      },
    },
    // В Восточном крыле (арсенал)
    {
      id: 'east-ammo-plasma',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 18.5, y: 0, z: 2.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 12 },
    },
    // В Западном крыле (реактор)
    {
      id: 'west-ammo-blaster',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -18.5, y: 0, z: 2.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x38bdf8,
      meta: { pickupType: 'ammo-blaster', ammoAmount: 36 },
    },
    // В Цитадели Омега перед турелями
    {
      id: 'citadel-ammo-plasma',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 7.5, y: 0, z: -19 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 8 },
    },
  ],
  rules: [
    // 1. Вход в атриум -> сюжетная подсказка
    {
      id: 'atrium-briefing',
      name: 'Брифинг в атриуме',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-atr', source: 'playerZone', operator: 'eq', value: 'atrium-entry' },
      ],
      actions: [
        {
          id: 'a-atr-1',
          type: 'showDialog',
          speaker: 'Координатор',
          text: 'Впереди Цитадель ИИ. На востоке зафиксирован модуль OVERDRIVE, на западе — медблок. Выбирайте маршрут!',
        },
        { id: 'a-atr-2', type: 'wait', ms: 3200 },
        { id: 'a-atr-3', type: 'clearDialog' },
      ],
    },

    // 2. Взлом западного терминала
    {
      id: 'west-hacked',
      name: 'Западный узел взломан',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-west', source: 'entity.state', targetId: 'west-terminal', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        { id: 'a-w1', type: 'showDialog', speaker: 'Система', text: 'Западный реакторный узел деактивирован!' },
        { id: 'a-w2', type: 'wait', ms: 1800 },
        { id: 'a-w3', type: 'clearDialog' },
      ],
    },

    // 3. Взлом восточного терминала
    {
      id: 'east-hacked',
      name: 'Восточный узел взломан',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-east', source: 'entity.state', targetId: 'east-terminal', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        { id: 'a-e1', type: 'showDialog', speaker: 'Система', text: 'Восточный узел арсенала деактивирован!' },
        { id: 'a-e2', type: 'wait', ms: 1800 },
        { id: 'a-e3', type: 'clearDialog' },
      ],
    },

    // 4. Оба крыла взломаны -> открываем шлюз Цитадели и устраиваем засаду в атриуме!
    {
      id: 'unlock-citadel-and-ambush',
      name: 'Открытие Цитадели и засада перехватчиков',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-both-w', source: 'entity.state', targetId: 'west-terminal', operator: 'eq', value: 'hacked' },
        { id: 'c-both-e', source: 'entity.state', targetId: 'east-terminal', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-gate-open',
          type: 'setEntityState',
          targetId: 'omega-gate',
          state: 'open',
          soundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/transition/audio/transition-16-cyberpank.mp3',
        },
        {
          id: 'a-ambush-1',
          type: 'spawnEntity',
          spec: {
            id: 'ambush-guard-left',
            kind: 'enemy',
            prefab: 'guard',
            position: { x: -3, y: 0, z: 2 },
            hp: 90,
            size: { x: 0.9, y: 1.7, z: 0.9 },
            color: 0xf59e0b,
            collisionMode: 'solid',
          },
        },
        {
          id: 'a-ambush-2',
          type: 'spawnEntity',
          spec: {
            id: 'ambush-guard-right',
            kind: 'enemy',
            prefab: 'guard',
            position: { x: 3, y: 0, z: 2 },
            hp: 90,
            size: { x: 0.9, y: 1.7, z: 0.9 },
            color: 0xf59e0b,
            collisionMode: 'solid',
          },
        },
        {
id: 'a-obj-citadel',
type: 'setObjective',
text: 'Шлюз Цитадели открыт! Прорвитесь через засаду и взломайте Ядро Омега ([E])',
},
{
id: 'a-dlg-ambush',
type: 'showDialog',
speaker: 'Тревога ИИ',
text: 'Обнаружено вторжение! Элитные стражи направлены в центральный атриум!',
},
{ id: 'a-wait-ambush', type: 'wait', ms: 2600 },
{ id: 'a-clear-ambush', type: 'clearDialog' },
],
},
// 5. Финал: взлом главного терминала Ядра Омега
{
id: 'omega-core-hacked',
name: 'Завершение операции Сектор Омега',
once: true,
logic: 'AND',
conditions: [
{ id: 'c-win-omega', source: 'entity.state', targetId: 'omega-core-terminal', operator: 'eq', value: 'hacked' },
],
actions: [
{ id: 'a-win-1', type: 'setObjective', text: 'Данные Ядра Омега получены!' },
{ id: 'a-win-2', type: 'completeMission' },
],
},
],
}
import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_0I: ScenarioDefinition = {
  id: 'demo-zones-and-teleporters',
  nextMissionId: 'demo-day-night-cycle',
  previewBannerUrl: 'https://pravosleva.pro',
  isForDebugMode: true,
  title: {
    ru: '[PRIMARY=Демо 0I: Платформы, мосты и телепорты][SECONDARY=Навигация по зонам]',
    en: '[PRIMARY=Demo 0I: Platforms, Bridges & Teleporters][SECONDARY=Multi-Zone Navigation]',
  },
  unlockPlasma: true,
  topDownCameraHeight: 18,
  initialObjective: {
    ru: 'Идея стенда: демонстрация многозонной геометрии (walkableZones: 4 платформы и мосты), отслеживания зоны игрока (playerZone), запертого лазерного шлюза и двусторонних телепортов (pickupType: "teleporter") для мгновенного перемещения на изолированный остров с терминалом. Телепортируйтесь на западный остров, взломайте терминал ([E]) и откройте мост на север.',
    en: 'Demo concept: showcases multi-zone level geometry (walkableZones: 4 platforms and bridges), reactive playerZone tracking, locked blast gates, and two-way teleporters (pickupType: "teleporter") to reach an isolated terminal island. Teleport to the west island, hack the terminal ([E]), and unlock the north bridge.',
  },
  bounds: {
    width: 42,
    depth: 36,
    showBorder: true,
    borderColor: 0x06b6d4,
    walkableZones: [
      { id: 'south-hub', x: 0, z: 10, width: 16, depth: 10, color: 0x131c2e },
      { id: 'central-bridge', x: 0, z: 0, width: 5, depth: 10, color: 0x1e293b },
      { id: 'isolated-west-island', x: -13, z: 0, width: 10, depth: 10, color: 0x172554 },
      { id: 'north-extraction', x: 0, z: -10, width: 14, depth: 10, color: 0x0f2922 },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 12 },
      hp: 100,
      color: 0x38bdf8,
    },

    // Двусторонний телепорт: Южный хаб <-> Изолированный западный остров
    {
      id: 'tp-hub-to-island',
      kind: 'trigger',
      prefab: 'teleporter',
      position: { x: -5.5, y: 0, z: 10 },
      size: { x: 1.8, y: 1.5, z: 1.8 },
      color: 0x06b6d4,
      meta: { pickupType: 'teleporter', targetX: -13, targetZ: 3 },
    },
    {
      id: 'tp-island-to-hub',
      kind: 'trigger',
      prefab: 'teleporter',
      position: { x: -13, y: 0, z: 3 },
      size: { x: 1.8, y: 1.5, z: 1.8 },
      color: 0x06b6d4,
      meta: { pickupType: 'teleporter', targetX: -5.5, targetZ: 10 },
    },

    // Терминал управления мостом на изолированном острове
    {
      id: 'island-bridge-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -13, y: 0, z: -2.5 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'снятия блокировки северного моста',
          en: 'unlock north bridge gate',
        },
      },
    },

    // Запертые ворота на северном мосту
    {
      id: 'north-bridge-gate',
      kind: 'door',
      position: { x: 0, y: 0, z: -4.8 },
      size: { x: 5, y: 3.0, z: 0.6 },
      hp: 99999,
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: {
          ru: 'Шлюз заблокирован! Используйте голубой телепорт слева, чтобы попасть на западный остров к терминалу.',
          en: 'Gate locked! Step into the cyan teleporter on the left to reach the terminal on the west island.',
        },
      },
    },

    // Охранник северной платформы
    {
      id: 'north-platform-guard',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 0, y: 0, z: -9.5 },
      hp: 75,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xf43f5e,
      collisionMode: 'solid',
    },

    // Финишная зона на северной платформе
    {
      id: 'north-finish-zone',
      kind: 'trigger',
      position: { x: 0, y: 0, z: -12.5 },
      size: { x: 6, y: 0.2, z: 3 },
      color: 0x10b981,
      meta: { zoneName: 'demo-0i-exit' },
    },
  ],
  rules: [
    {
      id: 'island-arrival-hint',
      name: 'Подсказка при телепортации на остров',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-isl', source: 'playerZone', operator: 'eq', value: 'isolated-west-island' },
      ],
      actions: [
        {
          id: 'a-isl-dlg',
          type: 'showDialog',
          speaker: { ru: 'Навигатор', en: 'Navigator' },
          text: {
            ru: 'Телепортация завершена! Взломайте терминал ([E]) и возвращайтесь через портал на центральный мост.',
            en: 'Teleportation complete! Hack the terminal ([E]) and step back through the portal to the central bridge.',
          },
        },
        { id: 'a-isl-w', type: 'wait', ms: 2600 },
        { id: 'a-isl-c', type: 'clearDialog' },
      ],
    },
    {
      id: 'unlock-north-bridge',
      name: 'Открытие северного моста с демонстрацией в кадре',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-term', source: 'entity.state', targetId: 'island-bridge-terminal', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-cam-gate',
          type: 'focusCamera',
          x: 0,
          z: -5,
          durationMs: 1800,
          heightScale: 0.85,
        },
        {
          id: 'a-open-gate',
          type: 'setEntityState',
          targetId: 'north-bridge-gate',
          state: 'open',
        },
        {
          id: 'a-obj',
          type: 'setObjective',
          text: {
            ru: 'Шлюз открыт! Вернитесь телепортом, пройдите по мосту и войдите в зелёную зону на севере.',
            en: 'Gate open! Teleport back, cross the bridge, and enter the green extraction zone in the north.',
          },
        },
      ],
    },
    {
      id: 'demo-0i-complete',
      name: 'Завершение демо 0I',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-exit', source: 'playerZone', operator: 'eq', value: 'demo-0i-exit' },
      ],
      actions: [{ id: 'a-win', type: 'completeMission' }],
    },
  ],
}

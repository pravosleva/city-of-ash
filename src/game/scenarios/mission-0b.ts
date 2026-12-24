import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_0B: ScenarioDefinition = {
  id: 'sector-7-hazard',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  isForDebugMode: true,
  title: '[PRIMARY=Миссия 3: Плазменный барьер]',
  initialObjective: 'Уничтожьте генератор с красной зоной издалека ([Space]). Не подходите близко!',
  victoryScreen: {
    title: 'Плазменный генератор подавлен!',
    message: 'Путь к центральному ядру полностью свободен. Все три сектора зачищены.',
    continueLabel: 'Завершить операцию',
  },
  bounds: {
    width: 24,
    depth: 32,
    showBorder: true,
    borderColor: 0xf43f5e,
    walkableZones: [
      { id: 'start-pad', x: 0, z: 9, width: 12, depth: 8, color: 0x131c2e },
      { id: 'main-bridge', x: 0, z: -1, width: 8, depth: 12, color: 0x182236 },
      { id: 'reactor-pad', x: 0, z: -11, width: 12, depth: 8, color: 0x11242b },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 10 },
      hp: 100,
      color: 0x38bdf8,
    },
    {
      id: 'tesla-guard',
      kind: 'enemy',
      prefab: 'hazard-bot',
      position: { x: 0, y: 0, z: -1 },
      hp: 80,
      size: { x: 1.3, y: 2.0, z: 1.3 },
      color: 0xe11d48,
      collisionMode: 'solid',
      meta: {
        auraRadius: 3.8,
        auraDamage: 25,
        auraInterval: 0.6,
        noShoot: true,
      },
    },
    {
      id: 'sector-gate',
      kind: 'door',
      position: { x: 0, y: 0, z: -7 },
      size: { x: 8, y: 2.8, z: 0.6 },
      color: 0xf59e0b,
      collisionMode: 'solid',
    },
    {
      id: 'core-zone',
      kind: 'trigger',
      position: { x: 0, y: 0, z: -12 },
      size: { x: 6, y: 0.2, z: 5 },
      color: 0x10b981,
      meta: { zoneName: 'reactor-core' },
    },
  ],
  rules: [
    {
      id: 'hazard-destroyed',
      name: 'Открыть шлюз после уничтожения генератора',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c1', source: 'entity.isAlive', targetId: 'tesla-guard', operator: 'eq', value: false },
      ],
      actions: [
        {
          id: 'a1',
          type: 'showDialog',
          speaker: 'Командный центр',
          text: 'Опасное поле отключено! Шлюз за генератором открывается...',
        },
        { id: 'a2', type: 'wait', ms: 1000 },
        {
          id: 'a3',
          type: 'setEntityState',
          targetId: 'sector-gate',
          state: 'open',
          soundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/transition/audio/transition-16-cyberpank.mp3',
        },
        { id: 'a4', type: 'setObjective', text: 'Пройдите через открытый шлюз в зону ядра' },
        { id: 'a5', type: 'wait', ms: 2000 },
        { id: 'a6', type: 'clearDialog' },
      ],
    },
    {
      id: 'reactor-reached',
      name: 'Завершение третьей миссии',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c2', source: 'entity.state', targetId: 'sector-gate', operator: 'eq', value: 'open' },
        { id: 'c3', source: 'playerZone', operator: 'eq', value: 'reactor-core' },
      ],
      actions: [
        { id: 'a7', type: 'setObjective', text: 'Сектор зачищен!' },
        { id: 'a8', type: 'completeMission' },
      ],
    },
    {
      id: 'player-defeated',
      name: 'Поражение при гибели игрока',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c4', source: 'entity.isAlive', targetId: 'player', operator: 'eq', value: false },
      ],
      actions: [
        { id: 'a9', type: 'setObjective', text: 'Миссия провалена: оперативник погиб в красной зоне' },
      ],
    },
  ],
}

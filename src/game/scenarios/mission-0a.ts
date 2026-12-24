import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_0A: ScenarioDefinition = {
  id: 'sector-7-guards',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webpp',
  isForDebugMode: true,
  title: '[PRIMARY=Миссия 2: Двойная охрана шлюза]',
  initialObjective: 'Нейтрализуйте обоих охранников у шлюза (WASD + Space / E)',
  victoryScreen: {
    title: 'The End!',
    message: 'Конец.',
    continueLabel: 'Продолжить →',
    bannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webpp',
  },
  bounds: {
    width: 24,
    depth: 28,
    showBorder: true,
    borderColor: 0x38bdf8,
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 7 },
      hp: 100,
      color: 0x38bdf8,
    },
    // Левый охранник
    {
      id: 'guard-left',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: -2.8, y: 0, z: 0 },
      hp: 40,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xf43f5e,
      collisionMode: 'solid',
    },
    // Правый охранник
    {
      id: 'guard-right',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 2.8, y: 0, z: 0 },
      hp: 40,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xe11d48,
      collisionMode: 'solid',
    },
    {
      id: 'sector-gate',
      kind: 'door',
      position: { x: 0, y: 0, z: -5 },
      size: { x: 4.5, y: 2.8, z: 0.6 },
      color: 0xf59e0b,
      collisionMode: 'solid',
    },
    {
      id: 'core-zone',
      kind: 'trigger',
      position: { x: 0, y: 0, z: -10 },
      size: { x: 5, y: 0.2, z: 5 },
      color: 0x10b981,
      meta: { zoneName: 'reactor-core' },
    },
  ],
  rules: [
    {
      id: 'guards-eliminated',
      name: 'Открыть шлюз после устранения охраны',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c1', source: 'entity.isAlive', targetId: 'guard-left', operator: 'eq', value: false },
        { id: 'c2', source: 'entity.isAlive', targetId: 'guard-right', operator: 'eq', value: false },
      ],
      actions: [
        { id: 'a3', type: 'setEntityState', targetId: 'sector-gate', state: 'open' },
        { id: 'a4', type: 'setObjective', text: 'Пройдите в зелёную зону реактора' },
        { id: 'a1', type: 'showDialog', speaker: 'Командный центр', text: 'Охрана нейтрализована! Шлюз открыт.' },
        { id: 'a5', type: 'wait', ms: 2000 },
        { id: 'a6', type: 'clearDialog' },
      ],

    },
    {
      id: 'reactor-reached',
      name: 'Победа при входе в реактор',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c3', source: 'entity.state', targetId: 'sector-gate', operator: 'eq', value: 'open' },
        { id: 'c4', source: 'playerZone', operator: 'eq', value: 'reactor-core' },
      ],
      actions: [
        { id: 'a7', type: 'setObjective', text: 'Миссия выполнена! Сектор зачищен.' },
        { id: 'a8', type: 'showDialog', speaker: 'Командный центр', text: 'Отличная работа!' },
        { id: 'a9-win', type: 'completeMission' }
      ],
    },
    {
      id: 'player-defeated',
      name: 'Поражение при гибели игрока',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c5', source: 'entity.isAlive', targetId: 'player', operator: 'eq', value: false },
      ],
      actions: [
        { id: 'a9', type: 'setObjective', text: 'Миссия провалена: оперативник погиб' },
      ],
    },
  ],
}

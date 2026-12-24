import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_0: ScenarioDefinition = {
  id: 'sector-7-breach',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  isForDebugMode: true,
  title: 'Сектор 7: Прорыв периметра',
  initialObjective: 'Подойдите к турели (WASD) и нейтрализуйте её (клавиша E)',
  victoryScreen: {
    title: 'Сектор 7-А зачищен!',
    message: 'Входной шлюз разблокирован. Впереди главный коридор с усиленной охраной.',
    continueLabel: 'Продолжить к шлюзу →',
    bannerUrl: 'https://pravosleva.pro/static/img/blog/2026-10-escape-to-angular-preview.webp',
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      // prefab: 'gltf:./models/ShaderBall.glb',
      position: { x: 0, y: 0, z: 6 },
      hp: 100,
      meta: {
        scale: 0.45,
        clipMap: { idle: 'Idle', run: 'Running', dead: 'Death' },
      },
    },
    {
      id: 'turret-alpha',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 0 },
      hp: 60,
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0xf43f5e,
      prefab: 'turret',
    },
    {
      id: 'sector-gate',
      kind: 'door',
      position: { x: 0, y: 0, z: -5 },
      size: { x: 4.5, y: 2.8, z: 0.6 },
      color: 0xf59e0b,
    },
    {
      id: 'core-zone',
      kind: 'trigger',
      position: { x: 0, y: 0, z: -10 },
      size: { x: 5, y: 0.2, z: 5 },
      color: 0x10b981,
      meta: { zoneName: 'reactor-core' },
    },
    {
      id: 'heavy-mech-1',
      kind: 'enemy',
      // prefab: 'gltf:./models/bot.glb',
      position: { x: 4, y: 0, z: -2 },
      hp: 120,
      size: { x: 1.5, y: 2.2, z: 1.5 },
      meta: {
        scale: 1.2,
        clipMap: { idle: 'Idle', run: 'Walk', dead: 'Death' }
      }
    },
  ],
  rules: [
    {
      id: 'turret-destroyed',
      name: 'Турель уничтожена -> Открыть шлюз',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c1', source: 'entity.isAlive', targetId: 'turret-alpha', operator: 'eq', value: false },
      ],
      actions: [
        { id: 'a1', type: 'showDialog', speaker: 'Командный центр', text: 'Турель подавлена! Взламываем замки шлюза...' },
        { id: 'a2', type: 'wait', ms: 1200 },
        { id: 'a3', type: 'setEntityState', targetId: 'sector-gate', state: 'open' },
        { id: 'a4', type: 'setObjective', text: 'Пройдите через открытый шлюз в зелёную зону реактора' },
        { id: 'a5', type: 'wait', ms: 2500 },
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
        { id: 'a7', type: 'setObjective', text: 'Сектор зачищен! Переход к следующей миссии...' },
        { id: 'a8', type: 'showDialog', speaker: 'Командный центр', text: 'Отличная работа! Готовим высадку в следующий сектор...' },
        {
          id: 'a9',
          type: 'completeMission',
          nextMissionId: 'sector-7-guards',
        },
      ],
    },
  ],
}

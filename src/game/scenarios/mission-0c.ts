import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_0C: ScenarioDefinition = {
  id: 'sector-7-flank',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  isForDebugMode: true,
  title: '[PRIMARY=Миссия 4: Фланговый манёвр]',
  nextMissionId: 'core-meltdown',
  ambientMusicUrl: 'https://pravosleva.ru/docs/_exp/music/korn_limp_bizkit_all_in_the_family.mp3',
  ambientMusicVolume: 0.3,
  initialObjective: 'Центральный щит заблокирован! Обойдите по флангам и взломайте оба терминала ([E])',
  victoryScreen: {
    title: 'Центральный реактор захвачен!',
    message: 'Оба фланговых терминала взломаны, защитный барьер снят, а главный узел обороны подавлен.',
    continueLabel: 'К Миссии 5 →',
  },
  timeLimitSec: 75,
  defeatScreen: {
    title: '⏰ Взлом не завершён вовремя!',
    message: 'Система безопасности перезагрузила коды доступа. Попробуйте пройти фланги быстрее.',
    retryLabel: '↻ Повторить штурм',
  },
  bounds: {
    width: 32,
    depth: 34,
    showBorder: true,
    borderColor: 0xa855f7,
    walkableZones: [
      { id: 'start-hub', x: 0, z: 12, width: 18, depth: 6, color: 0x131c2e },
      // Левый и правый тупиковые мосты с терминалами (не соединены с ареной босса!)
      { id: 'left-bridge', x: -7, z: 3.5, width: 4, depth: 13, color: 0x182236 },
      { id: 'right-bridge', x: 7, z: 3.5, width: 4, depth: 13, color: 0x182236 },
      // Единственный проход к боссу — через центральный коридор со щитом
      { id: 'center-corridor', x: 0, z: 2.5, width: 6, depth: 15, color: 0x162033 },
      { id: 'boss-arena', x: 0, z: -10, width: 14, depth: 10, color: 0x1e1b4b },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 13 },
      hp: 100,
      color: 0x38bdf8,
    },
    // Непроходимый силовой барьер в центре (исчезнет после взлома обоих терминалов)
    {
      id: 'center-shield',
      kind: 'door',
      position: { x: 0, y: 0, z: -4.5 },
      size: { x: 6, y: 3.0, z: 0.6 },
      hp: 99999,
      color: 0xa855f7,
      collisionMode: 'solid',
      meta: { unbreakable: true },
    },
    // Вязкие замедляющие поля на флангах (усиленное торможение)
    {
      id: 'slow-field-left',
      kind: 'prop',
      position: { x: -7, y: 0, z: 4 },
      size: { x: 3.8, y: 0.12, z: 4.5 },
      color: 0x6366f1,
      collisionMode: 'slow',
      slowFactor: 0.4,
    },
    {
      id: 'slow-field-right',
      kind: 'prop',
      position: { x: 7, y: 0, z: 4 },
      size: { x: 3.8, y: 0.12, z: 4.5 },
      color: 0x6366f1,
      collisionMode: 'slow',
      slowFactor: 0.4,
    },
    // Фланговые охранники
    {
      id: 'flank-guard-left',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: -7, y: 0, z: -1 },
      hp: 80,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xf43f5e,
      collisionMode: 'solid',
    },
    {
      id: 'flank-guard-right',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 7, y: 0, z: -1 },
      hp: 80,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xf43f5e,
      collisionMode: 'solid',
    },
    // Два терминала взлома в конце левого и правого мостов (активируются клавишей [E])
    {
      id: 'terminal-left',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -7, y: 0, z: -2 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: 'взлома левого терминала',
      },
    },
    {
      id: 'terminal-right',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 7, y: 0, z: -2 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: 'взлома правого терминала',
      },
    },
    // Главная турель-босс перед ядром реактора
    {
      id: 'boss-turret',
      kind: 'enemy',
      prefab: 'turret',
      position: { x: 0, y: 0, z: -9 },
      hp: 100,
      size: { x: 1.6, y: 1.8, z: 1.6 },
      color: 0xdc2626,
      collisionMode: 'solid',
    },
    // Финальная зона захвата
    {
      id: 'core-zone',
      kind: 'trigger',
      position: { x: 0, y: 0, z: -12.5 },
      size: { x: 6, y: 0.2, z: 3 },
      color: 0x10b981,
      meta: { zoneName: 'reactor-core' },
    },

    {
      id: 'ammo-blaster-center',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -1.8, y: 0, z: 7.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x38bdf8,
      meta: { pickupType: 'ammo-blaster', ammoAmount: 24 },
    },
    {
      id: 'ammo-plasma-center',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 1.8, y: 0, z: 7.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 8 },
    },
  ],
  rules: [
    // Подсказка при взломе левого терминала (клавиша [E] наносит 20 урона двери -> isAlive = false)
    {
      id: 'left-terminal-hacked',
      name: 'Взлом левого терминала',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-tl', source: 'entity.state', targetId: 'terminal-left', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        { id: 'a-tl-1', type: 'showDialog', speaker: 'Система', text: 'Левый терминал взломан! Остался правый терминал.' },
        { id: 'a-tl-2', type: 'wait', ms: 1800 },
        { id: 'a-tl-3', type: 'clearDialog' },
      ],
    },
    // Подсказка при взломе правого терминала
    {
      id: 'right-terminal-hacked',
      name: 'Взлом правого терминала',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-tr', source: 'entity.state', targetId: 'terminal-right', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        { id: 'a-tr-1', type: 'showDialog', speaker: 'Система', text: 'Правый терминал взломан! Остался левый терминал.' },
        { id: 'a-tr-2', type: 'wait', ms: 1800 },
        { id: 'a-tr-3', type: 'clearDialog' },
      ],
    },
    // Когда взломаны ОБА терминала -> открываем центральный силовой щит!
    {
      id: 'both-terminals-hacked',
      name: 'Снятие центрального щита',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-both-1', source: 'entity.state', targetId: 'terminal-left', operator: 'eq', value: 'hacked' },
        { id: 'c-both-2', source: 'entity.state', targetId: 'terminal-right', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-open-1',
          type: 'setEntityState',
          targetId: 'center-shield',
          state: 'open',
          soundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/mechanisms/audio/mech-3-energy-off.mp3',
        },
        { id: 'a-open-2', type: 'setObjective', text: 'Центральный щит снят! Уничтожьте турель-босса и займите ядро' },
        { id: 'a-open-3', type: 'showDialog', speaker: 'Командный центр', text: 'Оба контура взломаны! Центральный барьер деактивирован.' },
        { id: 'a-open-4', type: 'wait', ms: 2200 },
        { id: 'a-open-5', type: 'clearDialog' },
      ],
    },
    // Финальная победа: турель-босс уничтожена и игрок в зоне ядра
    // {
    //   id: 'final-victory',
    //   name: 'Захват центрального реактора',
    //   once: true,
    //   logic: 'AND',
    //   conditions: [
    //     { id: 'c-win-1', source: 'entity.isAlive', targetId: 'boss-turret', operator: 'eq', value: false },
    //     { id: 'c-win-2', source: 'playerZone', operator: 'eq', value: 'reactor-core' },
    //   ],
    //   actions: [
    //     { id: 'a-win-1', type: 'setObjective', text: 'Операция «Сектор 7» успешно завершена!' },
    //     { id: 'a-win-2', type: 'completeMission' },
    //   ],
    // },
    {
      id: 'final-victory',
      name: 'Захват центрального реактора',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-win-shield', source: 'entity.state', targetId: 'center-shield', operator: 'eq', value: 'open' },
        { id: 'c-win-1', source: 'entity.isAlive', targetId: 'boss-turret', operator: 'eq', value: false },
        { id: 'c-win-2', source: 'playerZone', operator: 'eq', value: 'reactor-core' },
      ],
      actions: [
        { id: 'a-win-1', type: 'setObjective', text: 'Операция «Сектор 7» успешно завершена!' },
        { id: 'a-win-2', type: 'completeMission' },
      ],
    },
    {
      id: 'player-defeated',
      name: 'Поражение при гибели игрока',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-dead', source: 'entity.isAlive', targetId: 'player', operator: 'eq', value: false },
      ],
      actions: [
        { id: 'a-dead', type: 'setObjective', text: 'Миссия провалена: оперативник погиб при штурме' },
      ],
    },
  ],
}

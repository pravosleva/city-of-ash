import type { ScenarioDefinition } from '../scenario/ScenarioService'

export const MISSION_9: ScenarioDefinition = {
  id: 'western-saloon',
  title: 'Миссия 9: Салун «Пыльный каньон»',
  unlockPlasma: true,
  topDownCameraHeight: 16,
  initialObjective: 'Пройдите по главной улице в салун и поговорите с барменом у стойки ([E])',
  timeLimitSec: 160,
  victoryScreen: {
    title: 'Каньон освобождён!',
    message: 'Шериф-ренегат Блэквуд повержен, а в салуне снова играет пианино.',
    continueLabel: 'Завершить кампанию 🏆',
    victorySoundUrl: 'https://pravosleva.pro',
  },
  defeatScreen: {
    title: '🤠 Вас подстрелили у салуна',
    message: 'Сначала разберитесь с быстрой сторожевой собакой, затем используйте укрытия против Шерифа.',
    retryLabel: '↻ Повторить дуэль',
  },
  bounds: {
    width: 34,
    depth: 46,
    showBorder: true,
    borderColor: 0xd97706,
    walkableZones: [
      // 1. Пыльная улица вестерн-городка (z от 10 до 22)
      { id: 'dusty-street', x: 0, z: 16, width: 24, depth: 12, color: 0x451a03 },
      // 2. Входная веранда салуна (z от 6 до 10)
      { id: 'saloon-porch', x: 0, z: 8, width: 10, depth: 4, color: 0x78350f },
      // 3. Основной зал таверны с барной стойкой (z от -8 до 6)
      { id: 'saloon-hall', x: 0, z: -1, width: 18, depth: 14, color: 0x5c2d16 },
      // 4. Задний двор / загон для дуэли с боссом (z от -22 до -8)
      { id: 'saloon-backyard', x: 0, z: -15, width: 22, depth: 14, color: 0x3f2312 },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 20 },
      hp: 100,
      color: 0x38bdf8,
    },

    // Уличные фонари в тёплом янтарном свете
    {
      id: 'street-lamp-w',
      kind: 'prop',
      prefab: 'streetlight',
      position: { x: -8, y: 0, z: 12 },
      color: 0xf59e0b,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, rotY: 0 },
    },
    {
      id: 'street-lamp-e',
      kind: 'prop',
      prefab: 'streetlight',
      position: { x: 8, y: 0, z: 12 },
      color: 0xf59e0b,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, rotY: Math.PI },
    },

    // Бандиты на улице перед салуном
    {
      id: 'street-bandit-1',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: -4.5, y: 0, z: 13 },
      hp: 75,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xb45309,
      collisionMode: 'solid',
    },
    {
      id: 'street-bandit-2',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 4.5, y: 0, z: 13 },
      hp: 75,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xb45309,
      collisionMode: 'solid',
    },

    // === САЛУН: БАРНАЯ СТОЙКА И БАРМЕН ===
    {
      id: 'saloon-bar-counter',
      kind: 'prop',
      prefab: 'saloon-bar',
      position: { x: -4.2, y: 0, z: -1 },
      size: { x: 6.2, y: 1.2, z: 1.2 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    // Интерактивный терминал-колокольчик на барной стойке для разговора с барменом
    {
      id: 'bartender-bell',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -1.4, y: 0, z: 0.2 },
      size: { x: 1.1, y: 1.3, z: 1.1 },
      color: 0xf59e0b,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: 'разговора с барменом',
      },
    },

    // Припасы в таверне
    {
      id: 'saloon-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 6.5, y: 0, z: 2 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 50 },
    },
    {
      id: 'saloon-ammo',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 6.5, y: 0, z: -3 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x38bdf8,
      meta: { pickupType: 'ammo-blaster', ammoAmount: 36 },
    },

    // Дверь на задний двор салуна
    {
      id: 'backyard-saloon-door',
      kind: 'door',
      position: { x: 0, y: 0, z: -7.8 },
      size: { x: 5, y: 2.8, z: 0.5 },
      hp: 99999,
      color: 0xd97706,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: 'Дверь на задний двор заперта! Поговорите с барменом у стойки ([E]).',
      },
    },

    // === ЗАДНИЙ ДВОР: МИНИ-БОСС И ЗЛАЯ СОБАКА ===
    {
      id: 'boss-sheriff',
      kind: 'enemy',
      prefab: 'juggernaut',
      position: { x: 0, y: 0, z: -17 },
      hp: 340,
      maxHp: 340,
      size: { x: 1.8, y: 2.3, z: 1.8 },
      color: 0xb45309,
      collisionMode: 'solid',
      meta: {
        isBoss: true,
        bossTitle: 'ШЕРИФ-РЕНЕГАТ БЛЭКВУД',
        auraRadius: 3.0,
        auraDamage: 18,
        auraInterval: 0.85,
      },
    },
    {
      id: 'sheriff-guard-dog',
      kind: 'enemy',
      prefab: 'attack-dog',
      position: { x: 2.6, y: 0, z: -15.5 },
      hp: 95,
      maxHp: 95,
      size: { x: 0.8, y: 0.9, z: 0.9 },
      color: 0x78350f,
      collisionMode: 'passable',
      meta: {
        noShoot: true,
        chaseSpeed: 6.4,
        aggroRange: 16,
        auraRadius: 1.35,
        auraDamage: 14,
        auraInterval: 0.65,
      },
    },
    {
      id: 'backyard-overdrive',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -8.5, y: 0, z: -15 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xfbbf24,
      meta: { pickupType: 'overdrive', durationSec: 12 },
    },
    {
      id: 'backyard-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 8.5, y: 0, z: -15 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 50 },
    },
  ],
  rules: [
    {
      id: 'bartender-opens-backdoor',
      name: 'Диалог с барменом',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-bar', source: 'entity.state', targetId: 'bartender-bell', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-bar-1',
          type: 'setEntityState',
          targetId: 'backyard-saloon-door',
          state: 'open',
          soundUrl: 'https://pravosleva.pro',
        },
        {
          id: 'a-bar-2',
          type: 'setObjective',
          text: 'Выйдите на задний двор салуна и одолейте Шерифа Блэквуда и его пса!',
        },
        {
          id: 'a-bar-3',
          type: 'showDialog',
          speaker: 'Бармен Джо',
          text: 'Блэквуд засел на заднем дворе! Осторожнее — с ним его бешеный пёс, не подпускай его близко!',
        },
        { id: 'a-bar-4', type: 'wait', ms: 3000 },
        { id: 'a-bar-5', type: 'clearDialog' },
      ],
    },
    {
      id: 'saloon-duel-victory',
      name: 'Победа над Шерифом и псом',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-sh-dead', source: 'entity.isAlive', targetId: 'boss-sheriff', operator: 'eq', value: false },
        { id: 'c-dog-dead', source: 'entity.isAlive', targetId: 'sheriff-guard-dog', operator: 'eq', value: false },
      ],
      actions: [
        { id: 'a-saloon-win-1', type: 'setObjective', text: 'Шериф Блэквуд и его пёс обезврежены!' },
        { id: 'a-saloon-win-2', type: 'completeMission' },
      ],
    },
  ],
}

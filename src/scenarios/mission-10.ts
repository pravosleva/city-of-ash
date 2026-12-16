import type { ScenarioDefinition } from '../scenario/ScenarioService'

export const MISSION_10: ScenarioDefinition = {
  id: 'orbital-zenith',
  title: 'Миссия 10: Орбитальная станция «Зенит-9»',
  unlockPlasma: true,
  topDownCameraHeight: 18,
  initialObjective: 'Зачистите стыковочный шлюз и войдите в синий телепорт к реакторному отсеку',
  timeLimitSec: 240,
  ambientMusicUrl: 'https://pravosleva.pro',
  victoryScreen: {
    title: '🏆 КАМПАНИЯ ПРОЙДЕНА!',
    message: 'Командор Кейн повержен, орбитальная станция «Зенит-9» полностью освобождена. Блестящая работа, оперативник!',
    continueLabel: 'В главное меню',
    victorySoundUrl: 'https://pravosleva.pro',
  },
  defeatScreen: {
    title: '⚠️ Связь с орбитальной станцией прервана',
    message: 'Используйте телепорты для манёвра и плазмоган ([2]) против брони Командора Кейна.',
    retryLabel: '↻ Повторить финальный штурм',
  },
  bounds: {
    width: 52,
    depth: 54,
    showBorder: true,
    borderColor: 0x06b6d4,
    walkableZones: [
      // 1. Южный стыковочный шлюз (z от 14 до 24)
      { id: 'docking-bay', x: 0, z: 19, width: 14, depth: 10, color: 0x0f172a },
      // 2. Центральный реакторный отсек (z от -4 до 10)
      { id: 'reactor-wing', x: 0, z: 3, width: 26, depth: 14, color: 0x131c2e },
      // 3. Шлюзовой переход на командный мостик (z от -12 до -4)
      { id: 'bridge-airlock', x: 0, z: -8, width: 8, depth: 8, color: 0x1e293b },
      // 4. Командный мостик финального босса (z от -25 до -12)
      { id: 'command-bridge', x: 0, z: -18.5, width: 24, depth: 13, color: 0x1e1b4b },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 21 },
      hp: 100,
      color: 0x38bdf8,
    },

    // === ОТСЕК 1: СТЫКОВОЧНЫЙ ШЛЮЗ И ТЕЛЕПОРТ ===
    {
      id: 'dock-guard-1',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: -3.5, y: 0, z: 17 },
      hp: 85,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0x06b6d4,
      collisionMode: 'solid',
    },
    {
      id: 'dock-guard-2',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 3.5, y: 0, z: 17 },
      hp: 85,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0x06b6d4,
      collisionMode: 'solid',
    },
    // Синий телепорт из шлюза в реакторный отсек (0, 8)
    {
      id: 'teleporter-to-reactor',
      kind: 'trigger',
      prefab: 'teleporter',
      position: { x: 0, y: 0, z: 15.5 },
      size: { x: 1.8, y: 1.5, z: 1.8 },
      color: 0x06b6d4,
      meta: {
        pickupType: 'teleporter',
        targetX: 0,
        targetZ: 8,
      },
    },

    // === ОТСЕК 2: КРЫЛО РЕАКТОРОВ И ЛАЗЕРНЫЕ БАРЬЕРЫ ===
    {
      id: 'reactor-hazard-l',
      kind: 'enemy',
      prefab: 'hazard-bot',
      position: { x: -7.5, y: 0, z: 4 },
      hp: 105,
      size: { x: 1.4, y: 1.4, z: 1.4 },
      color: 0xa855f7,
      collisionMode: 'solid',
      meta: { auraRadius: 3.1, auraDamage: 16, auraInterval: 0.75, noShoot: true },
    },
    {
      id: 'reactor-hazard-r',
      kind: 'enemy',
      prefab: 'hazard-bot',
      position: { x: 7.5, y: 0, z: 4 },
      hp: 105,
      size: { x: 1.4, y: 1.4, z: 1.4 },
      color: 0xa855f7,
      collisionMode: 'solid',
      meta: { auraRadius: 3.1, auraDamage: 16, auraInterval: 0.75, noShoot: true },
    },
    {
      id: 'reactor-turret-center',
      kind: 'enemy',
      prefab: 'turret',
      position: { x: 0, y: 0, z: 1 },
      hp: 110,
      size: { x: 1.5, y: 1.7, z: 1.5 },
      color: 0xdc2626,
      collisionMode: 'solid',
    },
    {
      id: 'reactor-term-west',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -11, y: 0, z: 0 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: { interactable: true, hackable: true, actionLabel: 'отключения западного контура' },
    },
    {
      id: 'reactor-term-east',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 11, y: 0, z: 0 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: { interactable: true, hackable: true, actionLabel: 'отключения восточного контура' },
    },

    // Припасы в реакторном отсеке
    {
      id: 'reactor-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -11, y: 0, z: 7.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 55 },
    },
    {
      id: 'reactor-plasma-ammo',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 11, y: 0, z: 7.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 16 },
    },

    // Главный лазерный барьер командного мостика
    {
      id: 'bridge-laser-gate',
      kind: 'door',
      position: { x: 0, y: 0, z: -11.8 },
      size: { x: 8, y: 3.2, z: 0.6 },
      hp: 99999,
      color: 0xef4444,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: 'Лазерный барьер мостика активен! Отключите оба контура в реакторном отсеке ([E]).',
      },
    },

    // === ОТСЕК 3: ФИНАЛЬНЫЙ БОСС И АРЕНА МОСТИКА ===
    {
      id: 'bridge-overdrive',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -9.5, y: 0, z: -18 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xfbbf24,
      meta: { pickupType: 'overdrive', durationSec: 15 },
    },
    {
      id: 'bridge-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 9.5, y: 0, z: -18 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 60 },
    },
  ],
  rules: [
    // Шаг 1: Отключение обоих контуров -> открываем лазерный барьер мостика и спавним Командора Кейна
    {
      id: 'open-command-bridge',
      name: 'Открытие командного мостика и выход финального босса',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-rw', source: 'entity.state', targetId: 'reactor-term-west', operator: 'eq', value: 'hacked' },
        { id: 'c-re', source: 'entity.state', targetId: 'reactor-term-east', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-spawn-final-boss',
          type: 'spawnEntity',
          spec: {
            id: 'boss-archon-kane',
            kind: 'enemy',
            prefab: 'juggernaut',
            position: { x: 0, y: 0, z: -21 },
            hp: 480,
            maxHp: 480,
            size: { x: 2.0, y: 2.5, z: 2.0 },
            color: 0x7c3aed,
            collisionMode: 'solid',
            meta: {
              isBoss: true,
              bossTitle: 'КОМАНДОР КЕЙН «АРХОНТ»',
              auraRadius: 3.6,
              auraDamage: 22,
              auraInterval: 0.8,
            },
          },
        },
        {
          id: 'a-spawn-guard-1',
          type: 'spawnEntity',
          spec: {
            id: 'bridge-elite-1',
            kind: 'enemy',
            prefab: 'guard',
            position: { x: -5.5, y: 0, z: -19.5 },
            hp: 95,
            size: { x: 0.9, y: 1.7, z: 0.9 },
            color: 0xa855f7,
            collisionMode: 'solid',
          },
        },
        {
          id: 'a-spawn-guard-2',
          type: 'spawnEntity',
          spec: {
            id: 'bridge-elite-2',
            kind: 'enemy',
            prefab: 'guard',
            position: { x: 5.5, y: 0, z: -19.5 },
            hp: 95,
            size: { x: 0.9, y: 1.7, z: 0.9 },
            color: 0xa855f7,
            collisionMode: 'solid',
          },
        },
        {
          id: 'a-open-bridge-gate',
          type: 'setEntityState',
          targetId: 'bridge-laser-gate',
          state: 'open',
          soundUrl: 'https://pravosleva.pro',
        },
        {
          id: 'a-bridge-music',
          type: 'changeMusic',
          musicUrl: 'https://pravosleva.ru',
          volume: 0.4,
        },
        {
          id: 'a-bridge-obj',
          type: 'setObjective',
          text: 'Лазерный барьер снят! Войдите на мостик и одолейте Командора Кейна!',
        },
        {
          id: 'a-bridge-dlg',
          type: 'showDialog',
          speaker: 'Командор Кейн',
          text: 'Ты добрался до мостика «Зенита-9»... Но из этого отсека живым выйдет только один!',
        },
        { id: 'a-bridge-wait', type: 'wait', ms: 2800 },
        { id: 'a-bridge-clear', type: 'clearDialog' },
      ],
    },

    // Шаг 2: Победа над финальным боссом -> завершение всей кампании
    {
      id: 'zenith-final-victory',
      name: 'Победа над Командором Кейном',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-gate-open', source: 'entity.state', targetId: 'bridge-laser-gate', operator: 'eq', value: 'open' },
        { id: 'c-kane-dead', source: 'entity.isAlive', targetId: 'boss-archon-kane', operator: 'eq', value: false },
      ],
      actions: [
        { id: 'a-zenith-win-1', type: 'setObjective', text: 'Командор Кейн повержен! Станция «Зенит-9» освобождена!' },
        { id: 'a-zenith-win-2', type: 'completeMission' },
      ],
    },
  ],
}

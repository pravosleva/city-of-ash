import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_10: ScenarioDefinition = {
  id: 'orbital-zenith',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  isForDebugMode: true,
  title: '[PRIMARY=Миссия 10: Орбитальная станция «Зенит-9»]',
  unlockPlasma: true,
  topDownCameraHeight: 19,
  initialObjective: 'Поговорите с Главным инженером в стыковочном шлюзе ([E])',
  timeLimitSec: 300,
  ambientMusicUrl: 'https://pravosleva.ru/docs/_exp/music/korn_falling_away_from_me.mp3',
  victoryScreen: {
    title: 'КАМПАНИЯ ПРОЙДЕНА',
    message: 'Трёхглавый Гидра-Архонт уничтожен, орбитальная станция «Зенит-9» полностью освобождена!',
    continueLabel: 'В главное меню',
    victorySoundUrl: 'https://pravosleva.ru/docs/_exp/music/limp_bizkit_gold_cobra_instrumental.mp3',
    bannerUrl: 'https://pravosleva.pro/static/img/blog/2026-10-escape-to-angular-preview.webp',
  },
  defeatScreen: {
    title: '⚠️ Связь со станцией прервана',
    message: 'Используйте телепорты для обхода крыльев, пополняйте плазму и следите за залпами Гидры.',
    retryLabel: '↻ Повторить финальный штурм',
  },
  bounds: {
    width: 62,
    depth: 64,
    showBorder: true,
    borderColor: 0x06b6d4,
    walkableZones: [
      // 1. Южный стыковочный шлюз (z от 18 до 28)
      { id: 'docking-bay', x: 0, z: 23, width: 16, depth: 10, color: 0x0f172a },
      // 2. Центральный реакторный отсек (z от -4 до 12)
      { id: 'reactor-center', x: 0, z: 4, width: 20, depth: 16, color: 0x131c2e },
      // 3. Западное крыло стабилизаторов (x от -27 до -15, z от -4 до 12)
      { id: 'west-stabilizer-wing', x: -21, z: 4, width: 12, depth: 16, color: 0x182236 },
      // 4. Восточное крыло стабилизаторов (x от 15 до 27, z от -4 до 12)
      { id: 'east-stabilizer-wing', x: 21, z: 4, width: 12, depth: 16, color: 0x182236 },
      // 5. Коридор на мостик (z от -12 до -4)
      { id: 'bridge-airlock', x: 0, z: -8, width: 8, depth: 8, color: 0x1e293b },
      // 6. Огромный Командный мостик финального босса (z от -29 до -12)
      { id: 'command-bridge', x: 0, z: -20.5, width: 28, depth: 17, color: 0x1e1b4b },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 25 },
      hp: 100,
      color: 0x38bdf8,
    },

    // === ОТСЕК 1: СТЫКОВОЧНЫЙ ШЛЮЗ И КВЕСТ ИНЖЕНЕРА ===
    {
      id: 'engineer-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -4.5, y: 0, z: 22 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x10b981,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: 'связи с Главным инженером',
      },
    },
    {
      id: 'dock-guard-1',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 4, y: 0, z: 21 },
      hp: 85,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0x06b6d4,
      collisionMode: 'solid',
    },
    // Телепорт из стыковочного шлюза в центральный реакторный отсек
    {
      id: 'tp-dock-to-center',
      kind: 'trigger',
      prefab: 'teleporter',
      position: { x: 0, y: 0, z: 19.5 },
      size: { x: 1.8, y: 1.5, z: 1.8 },
      color: 0x06b6d4,
      meta: { pickupType: 'teleporter', targetX: 0, targetZ: 10 },
    },

    // === ОТСЕК 2: ЦЕНТР РЕАКТОРА + МИНИ-БОСС КОМАНДОР КЕЙН ===
    {
      id: 'mini-boss-kane',
      kind: 'enemy',
      prefab: 'juggernaut',
      position: { x: 0, y: 0, z: 1 },
      hp: 260,
      maxHp: 260,
      size: { x: 1.8, y: 2.3, z: 1.8 },
      color: 0xd97706,
      collisionMode: 'solid',
      meta: {
        isBoss: true,
        bossTitle: 'КОМАНДОР КЕЙН (АВАНГАРД)',
        auraRadius: 3.0,
        auraDamage: 16,
        auraInterval: 0.85,
      },
    },
    // Телепорт в Западное крыло и обратно
    {
      id: 'tp-center-to-west',
      kind: 'trigger',
      prefab: 'teleporter',
      position: { x: -8, y: 0, z: 4 },
      size: { x: 1.8, y: 1.5, z: 1.8 },
      color: 0xa855f7,
      meta: { pickupType: 'teleporter', targetX: -17, targetZ: 4 },
    },
    {
      id: 'tp-west-to-center',
      kind: 'trigger',
      prefab: 'teleporter',
      position: { x: -17, y: 0, z: 9.5 },
      size: { x: 1.8, y: 1.5, z: 1.8 },
      color: 0x06b6d4,
      meta: { pickupType: 'teleporter', targetX: -6, targetZ: 8 },
    },
    // Телепорт в Восточное крыло и обратно
    {
      id: 'tp-center-to-east',
      kind: 'trigger',
      prefab: 'teleporter',
      position: { x: 8, y: 0, z: 4 },
      size: { x: 1.8, y: 1.5, z: 1.8 },
      color: 0xf59e0b,
      meta: { pickupType: 'teleporter', targetX: 17, targetZ: 4 },
    },
    {
      id: 'tp-east-to-center',
      kind: 'trigger',
      prefab: 'teleporter',
      position: { x: 17, y: 0, z: 9.5 },
      size: { x: 1.8, y: 1.5, z: 1.8 },
      color: 0x06b6d4,
      meta: { pickupType: 'teleporter', targetX: 6, targetZ: 8 },
    },

    // === ЗАПАДНОЕ И ВОСТОЧНОЕ КРЫЛЬЯ: 3 АВАРИЙНЫХ ГЕНЕРАТОРА ПО КВЕСТУ ИНЖЕНЕРА ===
    {
      id: 'gen-west-1',
      kind: 'enemy',
      prefab: 'hazard-bot',
      position: { x: -23, y: 0, z: 0 },
      hp: 110,
      size: { x: 1.4, y: 1.4, z: 1.4 },
      color: 0xa855f7,
      collisionMode: 'solid',
      meta: { auraRadius: 3.2, auraDamage: 16, auraInterval: 0.75, noShoot: true },
    },
    {
      id: 'west-wing-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -24.5, y: 0, z: 9.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 55 },
    },
    {
      id: 'gen-east-1',
      kind: 'enemy',
      prefab: 'hazard-bot',
      position: { x: 23, y: 0, z: 0 },
      hp: 110,
      size: { x: 1.4, y: 1.4, z: 1.4 },
      color: 0xa855f7,
      collisionMode: 'solid',
      meta: { auraRadius: 3.2, auraDamage: 16, auraInterval: 0.75, noShoot: true },
    },
    {
      id: 'gen-east-2',
      kind: 'enemy',
      prefab: 'hazard-bot',
      position: { x: 23, y: 0, z: -2.2 },
      hp: 110,
      size: { x: 1.4, y: 1.4, z: 1.4 },
      color: 0xef4444,
      collisionMode: 'solid',
      meta: { auraRadius: 3.2, auraDamage: 16, auraInterval: 0.75, noShoot: true },
    },
    {
      id: 'east-wing-plasma',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 24.5, y: 0, z: 9.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 16 },
    },

    // === ЛАЗЕРНЫЙ БАРЬЕР КОМАНДНОГО МОСТИКА ===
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
        deniedMessage: 'Купол мостика под напряжением! Уничтожьте все 3 генератора в боковых крыльях.',
      },
    },

    // Припасы на командном мостике для схватки с трёхглавым боссом
    {
      id: 'bridge-overdrive',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -11.5, y: 0, z: -20 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xfbbf24,
      meta: { pickupType: 'overdrive', durationSec: 16 },
    },
    {
      id: 'bridge-medkit-l',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -11.5, y: 0, z: -15 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 60 },
    },
    {
      id: 'bridge-medkit-r',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 11.5, y: 0, z: -15 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 60 },
    },
    {
      id: 'bridge-plasma-r',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 11.5, y: 0, z: -20 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 16 },
    },
  ],
  rules: [
    // Шаг 1: Брифинг Главного инженера
    {
      id: 'engineer-briefing-quest',
      name: 'Задание Главного инженера',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-eng', source: 'entity.state', targetId: 'engineer-terminal', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-eng-obj',
          type: 'setObjective',
          text: 'Пройдите в телепорт, одолейте Кейна и уничтожьте 3 генератора в крыльях',
        },
        {
          id: 'a-eng-dlg1',
          type: 'showDialog',
          speaker: 'Главный инженер',
          text: 'Оперативник! Мостик заблокирован тремя генераторами в Западном и Восточном крыльях. Используй телепорты в реакторном зале!',
        },
        { id: 'a-eng-wait1', type: 'wait', ms: 2800 },
        {
          id: 'a-eng-dlg2',
          type: 'showDialog',
          speaker: 'Главный инженер',
          text: 'Как только уничтожишь все три генератора, я сразу сниму лазерный барьер. Будь готов к встрече с Гидра-Архонтом!',
        },
        { id: 'a-eng-wait2', type: 'wait', ms: 2600 },
        { id: 'a-eng-clear', type: 'clearDialog' },
      ],
    },

    // Шаг 2: Все 3 генератора уничтожены -> открываем мостик и спавним Трёхглавого Босса
    {
      id: 'generators-destroyed-spawn-hydra',
      name: 'Выход Трёхглавого Гидра-Архонта',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-g1', source: 'entity.isAlive', targetId: 'gen-west-1', operator: 'eq', value: false },
        { id: 'c-g2', source: 'entity.isAlive', targetId: 'gen-east-1', operator: 'eq', value: false },
        { id: 'c-g3', source: 'entity.isAlive', targetId: 'gen-east-2', operator: 'eq', value: false },
      ],
      actions: [
        {
          id: 'a-spawn-hydra',
          type: 'spawnEntity',
          spec: {
            id: 'boss-hydra-archon',
            kind: 'enemy',
            prefab: 'hydra-boss',
            position: { x: 0, y: 0, z: -23.5 },
            hp: 680,
            maxHp: 680,
            size: { x: 2.5, y: 3.1, z: 2.4 },
            color: 0x7c3aed,
            collisionMode: 'solid',
            meta: {
              isBoss: true,
              bossTitle: 'ТРЁХГЛАВЫЙ ГИДРА-АРХОНТ',
              auraRadius: 4.0,
              auraDamage: 24,
              auraInterval: 0.85,
            },
          },
        },
        {
          id: 'a-open-bridge',
          type: 'setEntityState',
          targetId: 'bridge-laser-gate',
          state: 'open',
          soundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/transition/audio/transition-16-cyberpank.mp3',
          // soundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/mechanisms/audio/mech-6.mp3',
        },
        {
          id: 'a-hydra-music',
          type: 'changeMusic',
          musicUrl: 'https://pravosleva.ru/docs/_exp/music/birth_of_the_dragon_ost2017_h_scott_salinas_feat_reza_safinia_dining_room_fight.mp3',
          loop: false, // Проиграется один раз без зацикливания
          volume: 0.42,
        },
        {
          id: 'a-hydra-obj',
          type: 'setObjective',
          text: 'Купол снят! Войдите на командный мостик и уничтожьте Трёхглавого Гидра-Архонта!',
        },
        {
          id: 'a-hydra-dlg',
          type: 'showDialog',
          speaker: 'Главный инженер',
          text: 'Все три генератора обесточены! Шлюз на мостик открыт — берегись его пятилучевых плазменных залпов!',
        },
        { id: 'a-hydra-wait', type: 'wait', ms: 2800 },
        { id: 'a-hydra-clear', type: 'clearDialog' },
      ],
    },
    
    // Шаг 3: Финальная победа
    {
      id: 'zenith-final-victory',
      name: 'Победа над Трёхглавым Гидра-Архонтом',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-bridge-open', source: 'entity.state', targetId: 'bridge-laser-gate', operator: 'eq', value: 'open' },
        { id: 'c-hydra-dead', source: 'entity.isAlive', targetId: 'boss-hydra-archon', operator: 'eq', value: false },
      ],
      actions: [
        { id: 'a-zenith-win-1', type: 'setObjective', text: 'Трёхглавый Гидра-Архонт повержен! Кампания завершена!' },
        { id: 'a-zenith-win-2', type: 'completeMission' },
      ],
    },
  ],
}

import type { ScenarioDefinition } from '../scenario/ScenarioService'

export const MISSION_9: ScenarioDefinition = {
  id: 'western-saloon',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  title: {
    ru: '[PRIMARY=Миссия 9: Салун «Пыльный каньон»]',
    en: '[PRIMARY=Mission 9: Dusty Canyon Saloon]',
  },
  nextMissionId: 'aurora-express-mystery',
  unlockPlasma: true,
  topDownCameraHeight: 17,
  initialObjective: {
    ru: 'Зайдите в салун «Пыльный каньон» и поговорите с барменом у стойки ([E])',
    en: 'Enter the Dusty Canyon Saloon and talk to the bartender at the counter ([E])',
  },
  timeLimitSec: 210,
  ambientMusicUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/vestern/audio/sound-5-epic-melody.mp3',
  ambientMusicVolume: 0.2,
  skyPreset: 'sunset',

  // ashEffect: true,
  // dayNightTransition: {
  //   startSec: 12,
  //   durationSec: 28,
  //   nightFogColor: 0x090b10,
  //   nightFogDensity: 0.032,
  //   nightAmbientIntensity: 0.35,
  // },

  victoryScreen: {
    title: {
      ru: 'Каньон освобождён!',
      en: 'Canyon Liberated!',
    },
    message: {
      ru: 'Банда Красной Кепки и Шериф-ренегат Блэквуд повержены. В таверне снова царит мир!',
      en: 'The Red Cap gang and Renegade Sheriff Blackwood are defeated. Peace returns to the tavern!',
    },
    continueLabel: {
      ru: 'Сесть на экспресс «Аврора»',
      en: 'Board the Aurora Express',
    },
    victorySoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/games/audio/gta-san-andreas.mp3',
    bannerUrl: 'https://habrastorage.org/r/w1560/webt/f1/lq/ka/f1lqkaveikdfqkb_rip_4vq4s_8.png',
    bannerLinkUrl: 'https://habr.com/ru/articles/1108938/',
  },
  defeatScreen: {
    title: {
      ru: '🤠 Дуэль проиграна',
      en: '🤠 Duel Lost',
    },
    message: {
      ru: 'Сначала устраните бандита в красной кепке в восточном переулке, а в финале не подпускайте пса близко.',
      en: 'Take out the Red Cap outlaw in the eastern alley first, and keep the guard hound at a distance during the showdown.',
    },
    retryLabel: {
      ru: '↻ Повторить миссию',
      en: '↻ Retry Mission',
    },
    // defeatSoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/fails/audio/fail-4.mp3',
  },
  bounds: {
    width: 88,
    depth: 66,
    showBorder: true,
    borderColor: 0xd97706,
    walkableZones: [
      // 1. Главная пыльная улица (z от 10 до 22)
      { id: 'dusty-street', x: 0, z: 16, width: 28, depth: 12, color: 0x451a03 },
      // 2. Восточный переулок — логово бандита в красной кепке (x от 14 до 24, z от -4 до 18)
      { id: 'east-alley', x: 19, z: 7, width: 10, depth: 22, color: 0x3b1706 },
      // 3. Западная тропа в прерию (x от -24 до -14, z от 10 до 20)
      { id: 'west-prairie-trail', x: -19, z: 15, width: 10, depth: 10, color: 0x5c2d16 },
      // 4. Открытые прерии и каньон со скалами и кактусами (x от -40 до -24, z от -18 до 24)
      { id: 'canyon-mesa-valley', x: -32, z: 3, width: 16, depth: 42, color: 0x713f12 },
      // 5. Веранда и просторный зал таверны (z от -8 до 10)
      { id: 'saloon-porch', x: -2, z: 8, width: 12, depth: 4, color: 0x78350f },
      { id: 'saloon-hall', x: -2, z: -1, width: 20, depth: 14, color: 0x5c2d16 },
      // 6. Задний двор салуна — арена Шерифа и злого пса (z от -23 до -8)
      { id: 'saloon-backyard', x: -2, z: -15.5, width: 22, depth: 15, color: 0x3f2312 },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: -2, y: 0, z: 20 },
      hp: 100,
      color: 0x38bdf8,
    },

    // Уличные фонари вдоль проспекта и переулка
    {
      id: 'street-lamp-w',
      kind: 'prop',
      prefab: 'streetlight',
      position: { x: -10, y: 0, z: 12 },
      color: 0xf59e0b,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, rotY: 0 },
    },
    {
      id: 'street-lamp-e',
      kind: 'prop',
      prefab: 'streetlight',
      position: { x: 10, y: 0, z: 12 },
      color: 0xf59e0b,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, rotY: Math.PI },
    },
    {
      id: 'alley-lamp',
      kind: 'prop',
      prefab: 'streetlight',
      position: { x: 22.5, y: 0, z: 4 },
      color: 0xef4444,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, rotY: Math.PI },
    },

    // Охрана на главной улице
    {
      id: 'street-bandit-1',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: -6, y: 0, z: 13 },
      hp: 75,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xb45309,
      collisionMode: 'solid',
    },
    {
      id: 'street-bandit-2',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 4, y: 0, z: 13 },
      hp: 75,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xb45309,
      collisionMode: 'solid',
    },

    // === ТАВЕРНА: БАРНАЯ СТОЙКА И БАРМЕН ДЖО (В ОДНОМ КАДРЕ СО ШЛЮЗОМ) ===
    {
      id: 'saloon-bar-counter',
      kind: 'prop',
      prefab: 'saloon-bar',
      position: { x: 4.2, y: 0, z: -4.2 },
      size: { x: 5.4, y: 1.2, z: 1.2 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    // Первый диалог с барменом (выдача задания)
    {
      id: 'bartender-quest-start',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 2.2, y: 0, z: -2.8 },
      size: { x: 2.2, y: 1.5, z: 1.5 },
      collisionMode: 'passable',
      meta: {
        hidden: true,
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'разговора с барменом Джо',
          en: 'talk to Bartender Joe',
        },
      },
    },

    // Припасы внутри салуна
    {
      id: 'saloon-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 5.8, y: 0, z: 2.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 50 },
    },
    {
      id: 'saloon-ammo',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 5.8, y: 0, z: -3.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x38bdf8,
      meta: { pickupType: 'ammo-blaster', ammoAmount: 36 },
    },

    // === ВОСТОЧНЫЙ ПЕРЕУЛОК: ПЕРСОНАЖ В КРАСНОЙ КЕПКЕ И ЕГО ОХРАНА ===
    {
      id: 'alley-guard-1',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 17, y: 0, z: 6 },
      hp: 80,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xb45309,
      collisionMode: 'solid',
    },
    {
      id: 'red-cap-bandit',
      kind: 'enemy',
      prefab: 'red-cap',
      position: { x: 19.5, y: 0, z: -1.5 },
      hp: 130,
      maxHp: 130,
      size: { x: 1.0, y: 1.8, z: 1.0 },
      color: 0xef4444,
      collisionMode: 'solid',
      meta: {
        avatarBorderColor: '#ef4444',
        // Можно указать свою картинку для цели в красной кепке:
        // avatarUrl: 'https://example.com',
      },
    },
    {
      id: 'alley-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 22, y: 0, z: -2.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 45 },
    },

    // === ШЛЮЗ И ГЛУХИЕ СТЕНЫ НА ЗАДНИЙ ДВОР САЛУНА (X от -12 до +8) ===
    {
      id: 'saloon-back-wall-left',
      kind: 'prop',
      position: { x: -8.25, y: 0, z: -7.8 },
      size: { x: 7.5, y: 3.0, z: 0.6 },
      color: 0x451a03,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'backyard-saloon-door',
      kind: 'door',
      position: { x: -2, y: 0, z: -7.8 },
      size: { x: 5.0, y: 2.8, z: 0.5 },
      hp: 99999,
      color: 0xd97706,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: {
          ru: 'Дверь на задний двор заперта! Выполните поручение бармена Джо.',
          en: 'The backyard door is locked! Complete Bartender Joe’s bounty first.',
        },
      },
    },
    {
      id: 'saloon-back-wall-right',
      kind: 'prop',
      position: { x: 4.25, y: 0, z: -7.8 },
      size: { x: 7.5, y: 3.0, z: 0.6 },
      color: 0x451a03,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },

    // === ЗАДНИЙ ДВОР: МИНИ-БОСС ШЕРИФ И ЗЛАЯ СОБАКА (С ОПЦИОНАЛЬНЫМИ АВАТАРАМИ) ===
    {
      id: 'backyard-overdrive',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -10.5, y: 0, z: -15.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xfbbf24,
      meta: { pickupType: 'overdrive', durationSec: 12 },
    },
    {
      id: 'backyard-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 6.5, y: 0, z: -15.5 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 50 },
    },

    // === СТАЯ ПТИЦ / СТЕРВЯТНИКОВ НАД САЛУНОМ И УЛИЦЕЙ ===
    {
      id: 'saloon-bird-1',
      kind: 'prop',
      prefab: 'bird',
      position: { x: -2, y: 0, z: -2 },
      color: 0x292524,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, orbitRadius: 9.5, orbitSpeed: 0.55, altitude: 6.8, phase: 0 },
    },
    {
      id: 'saloon-bird-2',
      kind: 'prop',
      prefab: 'bird',
      position: { x: -2, y: 0, z: -2 },
      color: 0x44403c,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, orbitRadius: 11, orbitSpeed: 0.48, altitude: 8.2, phase: 2.1 },
    },
    {
      id: 'street-bird-3',
      kind: 'prop',
      prefab: 'bird',
      position: { x: 8, y: 0, z: 12 },
      color: 0x1c1917,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, orbitRadius: 8.5, orbitSpeed: -0.6, altitude: 7.4, phase: 4.0 },
    },

    // === КАНЬОН И ПРЕРИИ ЗА САЛУНОМ: СКАЛЫ-МЕСЫ, КАКТУСЫ И ТАЙНИК ===
    {
      id: 'canyon-mesa-1',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -36.5, y: 0, z: 18 },
      size: { x: 5.5, y: 6.5, z: 5.5 },
      color: 0x9a3412,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'mesa-rock', rotY: 0.3 },
    },
    {
      id: 'canyon-mesa-2',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -27.5, y: 0, z: 4 },
      size: { x: 4.8, y: 5.2, z: 4.8 },
      color: 0xb45309,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'mesa-rock', rotY: -0.4 },
    },
    {
      id: 'canyon-mesa-3',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -36, y: 0, z: -12 },
      size: { x: 6.2, y: 7.4, z: 6.2 },
      color: 0x9a3412,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'mesa-rock', rotY: 0.6 },
    },
    {
      id: 'prairie-cactus-1',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -25.5, y: 0, z: 20 },
      size: { x: 1.2, y: 2.3, z: 1.2 },
      color: 0x15803d,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'cactus', rotY: 0.2 },
    },
    {
      id: 'prairie-cactus-2',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -38, y: 0, z: 6 },
      size: { x: 1.2, y: 2.3, z: 1.2 },
      color: 0x166534,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'cactus', rotY: 1.1 },
    },
    {
      id: 'prairie-cactus-3',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -26.5, y: 0, z: -7 },
      size: { x: 1.2, y: 2.3, z: 1.2 },
      color: 0x15803d,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'cactus', rotY: -0.6 },
    },
    {
      id: 'prairie-hay-1',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -21, y: 0, z: 11.5 },
      size: { x: 2.6, y: 2.2, z: 1.6 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'hay-bale', rotY: 0.25 },
    },
    {
      id: 'canyon-stash-plasma',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -31, y: 0, z: -14 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 16 },
    },
    {
      id: 'canyon-stash-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -29, y: 0, z: -14 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 55 },
    },

    // === ЗДАНИЯ В СТИЛЕ ВЕСТЕРН ВДОЛЬ ГЛАВНОЙ УЛИЦЫ И ПРЕРИИ ===
    {
      id: 'western-building-bank',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: 9.5, y: 0, z: 22.8 },
      size: { x: 6.2, y: 4.8, z: 4.4 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'western-building', signText: 'CANYON BANK', rotY: Math.PI },
    },
    {
      id: 'western-building-sheriff',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -12.5, y: 0, z: 6.5 },
      size: { x: 5.6, y: 4.5, z: 4.2 },
      color: 0x92400e,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'western-building', signText: 'SHERIFF OFFICE', rotY: 0 },
    },
    {
      id: 'western-building-store',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -13.5, y: 0, z: 22.8 },
      size: { x: 6.4, y: 4.9, z: 4.4 },
      color: 0x7c2d12,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'western-building', signText: 'GENERAL STORE', rotY: Math.PI },
    },
    {
      id: 'western-building-hotel',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -25.5, y: 0, z: 24.5 },
      size: { x: 6.8, y: 5.4, z: 4.6 },
      color: 0x854d0e,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'western-building', signText: 'DUSTY HOTEL', rotY: Math.PI },
    },
  ],
  rules: [
    // Шаг 1: Бармен выдаёт задание устранить бандита в красной кепке
    {
      id: 'bartender-gives-bounty',
      name: 'Бармен выдаёт задание на Красную Кепку',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-q1', source: 'entity.state', targetId: 'bartender-quest-start', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        { id: 'a-q1-despawn', type: 'despawnEntity', targetId: 'bartender-quest-start' },
        { id: 'a-q1-flag', type: 'setFlag', key: 'bountyAccepted', value: true },
        {
          id: 'a-q1-obj',
          type: 'setObjective',
          text: {
            ru: 'Отправляйтесь в восточный переулок и устраните бандита в красной кепке!',
            en: 'Head to the eastern alley and eliminate the Red Cap outlaw!',
          },
        },
        {
          id: 'a-q1-dlg1',
          type: 'showDialog',
          speaker: {
            ru: 'Бармен Джо',
            en: 'Bartender Joe',
          },
          text: {
            ru: 'Путник, выручай! В восточном переулке засел головорез в красной кепке — он перекрыл поставки в салун.',
            en: 'Stranger, help us out! A thug in a red cap has holed up in the eastern alley and cut off supplies to the saloon.',
          },
        },
        { id: 'a-q1-wait1', type: 'wait', ms: 2600 },
        {
          id: 'a-q1-dlg2',
          type: 'showDialog',
          speaker: {
            ru: 'Бармен Джо',
            en: 'Bartender Joe',
          },
          text: {
            ru: 'Разберись с ним и возвращайся ко мне — тогда я открою дверь на задний двор, где прячется Шериф Блэквуд!',
            en: 'Deal with him and come back to me — then I’ll unlock the backyard door where Sheriff Blackwood is hiding!',
          },
        },
        { id: 'a-q1-wait2', type: 'wait', ms: 2600 },
        { id: 'a-q1-clear', type: 'clearDialog' },
      ],
    },

    // Шаг 2: Бандит в красной кепке устранён -> спавним кнопку сдачи квеста у барной стойки
    {
      id: 'red-cap-eliminated',
      name: 'Цель в красной кепке устранена',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-rc-dead', source: 'entity.isAlive', targetId: 'red-cap-bandit', operator: 'eq', value: false },
      ],
      actions: [
        {
          id: 'a-rc-despawn-first',
          type: 'despawnEntity',
          targetId: 'bartender-quest-start',
        },
        {
          id: 'a-rc-spawn-bell',
          type: 'spawnEntity',
          spec: {
            id: 'bartender-quest-complete',
            kind: 'door',
            prefab: 'terminal',
            position: { x: 2.2, y: 0, z: -2.8 },
            size: { x: 2.2, y: 1.5, z: 1.5 },
            collisionMode: 'passable',
            meta: {
              hidden: true,
              interactable: true,
              hackable: true,
              actionLabel: {
                ru: 'доклада бармену о выполнении задания',
                en: 'report bounty completion to bartender',
              },
            },
          },
        },
        {
          id: 'a-rc-obj',
          type: 'setObjective',
          text: {
            ru: 'Бандит в красной кепке устранён! Вернитесь к бармену в салун ([E])',
            en: 'Red Cap outlaw eliminated! Return to the bartender in the saloon ([E])',
          },
        },
        {
          id: 'a-rc-dlg',
          type: 'showDialog',
          speaker: {
            ru: 'Рация',
            en: 'Radio',
          },
          text: {
            ru: 'С Красной Кепкой покончено! Пора вернуться в таверну к бармену Джо.',
            en: 'Red Cap is down! Time to head back to the tavern and talk to Bartender Joe.',
          },
        },
        { id: 'a-rc-wait', type: 'wait', ms: 2200 },
        { id: 'a-rc-clear', type: 'clearDialog' },
      ],
    },

    // Шаг 3: Игрок вернулся к бармену -> открываем шлюз и спавним Шерифа с псом
    {
      id: 'bartender-unlocks-boss-gate',
      name: 'Бармен открывает дверь и запускает босса',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-q2', source: 'entity.state', targetId: 'bartender-quest-complete', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-boss-music',
          type: 'changeMusic',
          musicUrl: 'https://pravosleva.ru/docs/_exp/music/korn_got_the_life.mp3',
          volume: 0.38,
        },
        {
          id: 'a-open-yard',
          type: 'setEntityState',
          targetId: 'backyard-saloon-door',
          state: 'open',
        },
        {
          id: 'a-spawn-dog',
          type: 'spawnEntity',
          spec: {
            id: 'sheriff-guard-dog',
            kind: 'enemy',
            prefab: 'attack-dog',
            position: { x: -1.6, y: 0, z: -12.5 },
            hp: 100,
            maxHp: 100,
            size: { x: 0.8, y: 0.9, z: 0.9 },
            color: 0x78350f,
            collisionMode: 'passable',
            meta: {
              noShoot: true,
              chaseSpeed: 6.5,
              aggroRange: 22,
              auraRadius: 1.35,
              auraDamage: 14,
              auraInterval: 0.65,
              avatarYOffset: 1.65,
              avatarScale: 0.8,
              avatarBorderColor: '#ef4444',
            },
          },
        },
        {
          id: 'a-spawn-boss',
          type: 'spawnEntity',
          spec: {
            id: 'boss-sheriff',
            kind: 'enemy',
            prefab: 'juggernaut',
            position: { x: -2, y: 0, z: -17.5 },
            hp: 340,
            maxHp: 340,
            size: { x: 1.8, y: 2.3, z: 1.8 },
            color: 0xb45309,
            collisionMode: 'solid',
            meta: {
              isBoss: true,
              bossTitle: {
                ru: 'ШЕРИФ-РЕНЕГАТ БЛЭКВУД',
                en: 'RENEGADE SHERIFF BLACKWOOD',
              },
              // avatarUrl: 'https://avatars.githubusercontent.com/u/19761493?v=4',
              auraRadius: 3.0,
              auraDamage: 18,
              auraInterval: 0.85,
            },
          },
        },
        {
          id: 'a-yard-obj',
          type: 'setObjective',
          text: {
            ru: 'Дверь открыта! Выйдите на задний двор и победите Шерифа Блэквуда и его пса',
            en: 'Door unlocked! Step into the backyard and defeat Sheriff Blackwood and his hound',
          },
        },
        {
          id: 'a-yard-dlg',
          type: 'showDialog',
          speaker: {
            ru: 'Бармен Джо',
            en: 'Bartender Joe',
          },
          text: {
            ru: 'Отличная работа! Я открыл засов на задний двор. Осторожнее — с Блэквудом его бешеный пёс!',
            en: 'Great job! I’ve unbolted the backyard door. Watch out — Blackwood has his rabid hound with him!',
          },
        },
        
        { id: 'a-yard-wait', type: 'wait', ms: 2600 },
        { id: 'a-yard-clear', type: 'clearDialog' },
      ],
    },

    // Шаг 4: Финал миссии
    {
      id: 'saloon-duel-victory',
      name: 'Победа над Шерифом и псом',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-yard-opened', source: 'entity.state', targetId: 'backyard-saloon-door', operator: 'eq', value: 'open' },
        { id: 'c-sh-dead', source: 'entity.isAlive', targetId: 'boss-sheriff', operator: 'eq', value: false },
        { id: 'c-dog-dead', source: 'entity.isAlive', targetId: 'sheriff-guard-dog', operator: 'eq', value: false },
      ],
      actions: [
        {
          id: 'a-saloon-win-1',
          type: 'setObjective',
          text: {
            ru: 'Шериф Блэквуд и его пёс обезврежены!',
            en: 'Sheriff Blackwood and his hound neutralized!',
          },
        },
        { id: 'a-saloon-win-2', type: 'completeMission' },
      ],
    },
  ],
}
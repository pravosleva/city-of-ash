import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_01_COLD_TRAIL: ScenarioDefinition = {
  id: 'noir-01-cold-trail',
  nextMissionId: 'noir-02-crimson-velvet',
  previewBannerUrl:
    'https://pravosleva.pro',
  title: {
    ru: '[PRIMARY=Глава I: Холодный след][SECONDARY=Переулки Сектора-4 → Токийский квартал]',
    en: '[PRIMARY=Chapter I: Cold Trail][SECONDARY=Sector-4 Alleys → Tokyo District]',
  },
  topDownCameraHeight: 16,
  skyPreset: 'night',
  fogColor: 0x080a0f,
  fogDensity: 0.025,
  ambientLightIntensity: 0.8,
  ashEffect: true,
  initialObjective: {
    ru: 'Пройдите по тёмному переулку и осмотрите коммуникатор связной ([E])',
    en: 'Walk down the dark alley and inspect the informant’s communicator ([E])',
  },
  timeLimitSec: 480,
  ambientMusicUrl:
    'https://pravosleva.pro',
  ambientMusicVolume: 0.24,
  victoryScreen: {
    title: {
      ru: 'ГЛАВА I ЗАВЕРШЕНА: ФЛЕШКА У КАЯ',
      en: 'CHAPTER I COMPLETE: FLASH DRIVE RECOVERED',
    },
    message: {
      ru: 'Звонок старому коллеге вывел на токийский квартал, а якудза у входа в клуб заплатили свинцом. На флешке — коды доступа в VIP-ложу «Алого бархата».',
      en: 'A call to an old colleague led to the Tokyo district, and the yakuza outside the club paid in lead. The flash drive holds VIP access codes to Crimson Velvet.',
    },
    continueLabel: {
      ru: 'К Главе II',
      en: 'To Chapter II',
    },
  },
  defeatScreen: {
    title: {
      ru: '💀 Дождь смыл ещё одно имя',
      en: '💀 The Rain Washed Away Another Name',
    },
    message: {
      ru: 'Используйте укрытия против турели на проспекте и подберите плазменную винтовку в западном кармане перед штурмом токийского квартала.',
      en: 'Use cover against the avenue turret and pick up the Plasma Rifle in the west alcove before storming the Tokyo district.',
    },
    retryLabel: {
      ru: 'Повторить главу',
      en: 'Retry Chapter',
    },
    defeatSoundUrl:
      'https://pravosleva.pro',
  },
  bounds: {
    width: 96,
    depth: 148,
    showBorder: true,
    borderColor: 0xdc2626,
    walkableZones: [
      // 1. Узкий переулок (z от 34 до 62)
      { id: 'south-alley', x: 0, z: 48, width: 10, depth: 28, color: 0x0d0f14 },
      // 2. Проспект с таксофоном (z от 4 до 34 — стыкуется с south-alley на z = 34)
      { id: 'main-avenue', x: 0, z: 19, width: 32, depth: 30, color: 0x14171f },
      // 3. Западный карман с плазмой (x от -28 до -16, стыкуется с main-avenue на x = -16)
      { id: 'west-alcove', x: -22, z: 19, width: 12, depth: 16, color: 0x101218 },
      // 4. Соединительный переход-шлюз (z от -4 до 4 — стыкуется с main-avenue и токийским кварталом)
      { id: 'tokyo-bridge', x: 0, z: 0, width: 16, depth: 8, color: 0x12141a },
      // 5. Насыщенный токийский квартал и площадь перед клубом (z от -48 до -4)
      { id: 'tokyo-district', x: 0, z: -26, width: 42, depth: 44, color: 0x161116 },
    ],
  },

  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 58 },
      hp: 100,
      color: 0xf8fafc,
    },

    // === ЗОНА 1: ПЕРЕУЛОК (МЕСТО ГИБЕЛИ СВЯЗНОЙ «СТЕКЛО») ===
    {
      id: 'alley-facade-west',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -8.2, y: 0, z: 48 },
      size: { x: 5.0, y: 10.5, z: 26 },
      color: 0x111319,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'building-facade', rotY: 0 },
    },
    {
      id: 'alley-facade-east',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 8.2, y: 0, z: 48 },
      size: { x: 5.0, y: 9.5, z: 26 },
      color: 0x13161d,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'building-facade', rotY: 0 },
    },
    {
      id: 'alley-trash-1',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -3.5, y: 0, z: 54 },
      size: { x: 1.8, y: 1.3, z: 1.2 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'alley-trash', rotY: 0.2 },
    },
    {
      id: 'alley-lamp-1',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 4.5, y: 0, z: 41.5 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'streetlight', flicker: true, rotY: Math.PI },
    },
    {
      id: 'fallen-informant-glass',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 1.4, y: 0, z: 42.8 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'fallen-informant', rotY: 0.6 },
    },
    {
      id: 'informant-clue-comm',
      kind: 'door',
      prefab: 'pickup',
      position: { x: 2.2, y: 0, z: 42.2 },
      size: { x: 1.2, y: 1.2, z: 1.2 },
      color: 0xdc2626,
      collisionMode: 'passable',
      meta: {
        pickupType: 'clue',
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'осмотра разбитого коммуникатора «Стекла»',
          en: 'inspect Glass’s shattered communicator',
        },
      },
    },
    {
      id: 'alley-sentry-1',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: -3.2, y: 0, z: 33 },
      hp: 80,
      size: { x: 0.9, y: 1.8, z: 0.9 },
      color: 0x334155,
      collisionMode: 'solid',
      meta: { chaseSpeed: 2.9, aggroRange: 15 },
    },
    {
      id: 'alley-sentry-2',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 3.2, y: 0, z: 32 },
      hp: 80,
      size: { x: 0.9, y: 1.8, z: 0.9 },
      color: 0x334155,
      collisionMode: 'solid',
      meta: { chaseSpeed: 2.9, aggroRange: 15 },
    },

    // === ЗОНА 2: ПРОСПЕКТ СЕКТОРА-4 И УЛИЧНЫЙ ТАКСОФОН ===
    {
      id: 'payphone-booth-frame',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -11.5, y: 0, z: 22 },
      size: { x: 1.4, y: 2.4, z: 1.4 },
      color: 0xdc2626,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'vent-unit', rotY: Math.PI / 2 },
    },
    {
      id: 'payphone-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -11.5, y: 0, z: 22 },
      size: { x: 1.1, y: 2.3, z: 0.9 },
      color: 0xdc2626,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        terminalStyle: 'payphone',
        rotY: Math.PI / 2,
        actionLabel: {
          ru: 'звонка коллеге Маку по таксофону',
          en: 'call colleague Mac on the payphone',
        },
      },
    },
    {
      id: 'avenue-sign-payphone',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -14.8, y: 0, z: 25 },
      size: { x: 0.5, y: 3.2, z: 3.8 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'neon-sign', signText: 'PHONE // 24H' },
    },
    {
      id: 'avenue-cover-1',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -5.5, y: 0, z: 16 },
      size: { x: 3.4, y: 1.4, z: 1.4 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'barricade' },
    },
    {
      id: 'avenue-cover-2',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 5.5, y: 0, z: 13 },
      size: { x: 3.4, y: 1.4, z: 1.4 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'barricade' },
    },
    {
      id: 'avenue-turret',
      kind: 'enemy',
      prefab: 'turret',
      position: { x: 0, y: 0, z: 8.5 },
      hp: 115,
      size: { x: 1.2, y: 1.5, z: 1.2 },
      color: 0xdc2626,
      collisionMode: 'solid',
      meta: { chaseSpeed: 0, aggroRange: 17, shootInterval: 1.3 },
    },
    {
      id: 'avenue-guard-e',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 10.5, y: 0, z: 15 },
      hp: 85,
      size: { x: 0.9, y: 1.8, z: 0.9 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { chaseSpeed: 3.0, aggroRange: 16 },
    },
    {
      id: 'avenue-bot-w',
      kind: 'enemy',
      prefab: 'hazard-bot',
      position: { x: -19, y: 0, z: 19 },
      hp: 90,
      size: { x: 1.1, y: 1.3, z: 1.1 },
      color: 0xdc2626,
      collisionMode: 'solid',
      meta: {
        chaseSpeed: 4.1,
        aggroRange: 15,
        noShoot: true,
        auraRadius: 1.7,
        auraDamage: 14,
        auraInterval: 0.8,
      },
    },
    {
      id: 'west-plasma-pickup',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -25.5, y: 0, z: 22 },
      size: { x: 1.1, y: 1.1, z: 1.1 },
      color: 0xdc2626,
      meta: { pickupType: 'weapon-plasma', ammoAmount: 24 },
    },
    {
      id: 'west-medkit',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -25.5, y: 0, z: 15.5 },
      size: { x: 1.0, y: 1.0, z: 1.0 },
      color: 0x22c55e,
      meta: { pickupType: 'medkit', healAmount: 65 },
    },
        // === ЗОНА 3: ШЛЮЗ В ТОКИЙСКИЙ КВАРТАЛ (ОТКРЫВАЕТСЯ ПОСЛЕ ЗАЧИСТКИ ПРОСПЕКТА) ===
    {
      id: 'tokyo-district-gate',
      kind: 'door',
      position: { x: 0, y: 0, z: 3.5 },
      size: { x: 16, y: 3.2, z: 0.6 },
      hp: 99999,
      color: 0xdc2626,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: {
          ru: 'Проход в токийский квартал перекрыт! Сначала позвоните коллеге по таксофону и зачистите проспект от врагов.',
          en: 'Passage to the Tokyo district is blocked! Call your colleague from the payphone and clear the avenue of enemies first.',
        },
      },
    },

    // === ЗОНА 4: НАСЫЩЕННЫЙ ТОКИЙСКИЙ ГОРОДОК И НОЧНОЙ КЛУБ «АЛЫЙ БАРХАТ» ===
    // Левый и правый ряды многоэтажных зданий с окнами и кондиционерами
    {
      id: 'tokyo-building-w1',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -23.5, y: 0, z: -16 },
      size: { x: 5.0, y: 12.0, z: 20 },
      color: 0x0f1117,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'building-facade', rotY: 0 },
    },
    {
      id: 'tokyo-building-w2',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -23.5, y: 0, z: -37 },
      size: { x: 5.0, y: 13.5, z: 20 },
      color: 0x12141c,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'building-facade', rotY: 0 },
    },
    {
      id: 'tokyo-building-e1',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 23.5, y: 0, z: -16 },
      size: { x: 5.0, y: 11.5, z: 20 },
      color: 0x0f1117,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'building-facade', rotY: 0 },
    },
    {
      id: 'tokyo-building-e2',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 23.5, y: 0, z: -37 },
      size: { x: 5.0, y: 13.0, z: 20 },
      color: 0x12141c,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'building-facade', rotY: 0 },
    },

    // Неоновые вывески токийских улочек (катакана / неон)
    {
      id: 'tokyo-sign-w1',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -19.8, y: 0, z: -12 },
      size: { x: 0.5, y: 3.4, z: 4.0 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'neon-sign', signText: 'カブキ // RAMEN' },
    },
    {
      id: 'tokyo-sign-e1',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 19.8, y: 0, z: -14 },
      size: { x: 0.5, y: 3.4, z: 4.0 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'neon-sign', signText: 'トーキョー // 88' },
    },
    {
      id: 'tokyo-sign-w2',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -19.8, y: 0, z: -31 },
      size: { x: 0.5, y: 3.5, z: 4.2 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'neon-sign', signText: 'シンジケート // VIP' },
    },
    {
      id: 'tokyo-sign-e2',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 19.8, y: 0, z: -31 },
      size: { x: 0.5, y: 3.5, z: 4.2 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'neon-sign', signText: 'レッドベルベット' },
    },

    // Уличные фонари вдоль площади перед клубом
    {
      id: 'tokyo-lamp-w1',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -18.5, y: 0, z: -21 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'streetlight', flicker: false, rotY: 0 },
    },
    {
      id: 'tokyo-lamp-e1',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 18.5, y: 0, z: -21 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'streetlight', flicker: true, rotY: Math.PI },
    },

    // Плотная городская застройка: укрытия, вентиляция, мусорные баки и контейнеры
    {
      id: 'tokyo-cover-w',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -7.5, y: 0, z: -22 },
      size: { x: 3.4, y: 1.5, z: 1.5 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'barricade' },
    },
    {
      id: 'tokyo-cover-e',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 7.5, y: 0, z: -22 },
      size: { x: 3.4, y: 1.5, z: 1.5 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'barricade' },
    },
    {
      id: 'tokyo-cover-center',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 0, y: 0, z: -15 },
      size: { x: 3.6, y: 1.35, z: 1.4 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'barricade' },
    },
    {
      id: 'tokyo-vent-w',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -15.5, y: 0, z: -28 },
      size: { x: 2.2, y: 1.8, z: 1.6 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'vent-unit', rotY: 0 },
    },
    {
      id: 'tokyo-trash-e',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 15.5, y: 0, z: -28 },
      size: { x: 1.8, y: 1.3, z: 1.2 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'alley-trash', rotY: -0.3 },
    },

    // Припасы по краям площади перед перестрелкой с якудза
    {
      id: 'tokyo-medkit-w',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -15.5, y: 0, z: -18 },
      size: { x: 1.0, y: 1.0, z: 1.0 },
      color: 0x22c55e,
      meta: { pickupType: 'medkit', healAmount: 70 },
    },
    {
      id: 'tokyo-plasma-ammo-e',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 15.5, y: 0, z: -18 },
      size: { x: 1.0, y: 1.0, z: 1.0 },
      color: 0xdc2626,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 24 },
    },

    // Здание ночного клуба «АЛЫЙ БАРХАТ» в глубине токийской площади (z = -46)
    {
      id: 'club-facade-west',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: -9.5, y: 0, z: -46.5 },
      size: { x: 12.0, y: 11.0, z: 4.5 },
      color: 0x09090b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'building-facade', rotY: 0 },
    },
    {
      id: 'club-facade-east',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 9.5, y: 0, z: -46.5 },
      size: { x: 12.0, y: 11.0, z: 4.5 },
      color: 0x09090b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'building-facade', rotY: 0 },
    },
    {
      id: 'club-marquee-sign',
      kind: 'prop',
      prefab: 'noir-prop',
      position: { x: 0, y: 0, z: -43.8 },
      size: { x: 0.4, y: 3.8, z: 6.4 },
      collisionMode: 'solid',
      meta: {
        noBulletDamage: true,
        propStyle: 'neon-sign',
        signText: 'CRIMSON VELVET',
        rotY: Math.PI / 2,
      },
    },
    // Входные двери клуба, из которых выходят два якудза
    {
      id: 'club-entrance-doors',
      kind: 'door',
      position: { x: 0, y: 0, z: -44.2 },
      size: { x: 6.8, y: 3.2, z: 0.6 },
      hp: 99999,
      color: 0xdc2626,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: {
          ru: 'Двери VIP-клуба заперты изнутри.',
          en: 'The VIP club doors are locked from the inside.',
        },
      },
    },
  ],
    rules: [
    // === АКТ 1: ВСТУПИТЕЛЬНЫЙ НУАР-КАДР В УЗКОМ ПЕРЕУЛКЕ ===
    {
      id: 'noir-01-intro-monologue',
      name: 'Вступительный монолог Кая в переулке',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-intro-2s', source: 'elapsedSec', operator: 'gte', value: 2 },
      ],
      actions: [
        {
          id: 'a-intro-dlg',
          type: 'showDialog',
          speaker: {
            ru: 'Кай (За кадром)',
            en: 'Kai (Voiceover)',
          },
          text: {
            ru: '«Полночь. Задворки Сектора-4. В этих переулках не горят вывески, а дождь пахнет ржавчиной и порохом. „Стекло“ ждала меня в конце проулка... или то, что от неё осталось».',
            en: '«Midnight. Sector-4 backstreets. Signs stay dark in these alleys, and the rain smells of rust and gunpowder. "Glass" was waiting at the end of the lane... or what’s left of her.»',
          },
        },
        { id: 'a-intro-wait', type: 'wait', ms: 4000 },
        { id: 'a-intro-clear', type: 'clearDialog' },
      ],
    },

    // === АКТ 2: ОСМОТР РАЗБИТОГО КОММУНИКАТОРА СВЯЗНОЙ ===
    {
      id: 'noir-01-inspect-comm',
      name: 'Осмотр места встречи и наводка камеры на таксофон',
      once: true,
      logic: 'AND',
      conditions: [
        {
          id: 'c-comm-hacked',
          source: 'entity.state',
          targetId: 'informant-clue-comm',
          operator: 'eq',
          value: 'hacked',
        },
      ],
      actions: [
        { id: 'a-comm-hide', type: 'despawnEntity', targetId: 'informant-clue-comm' },
        {
          id: 'a-comm-focus-phone',
          type: 'focusCamera',
          x: -11.5,
          z: 22,
          durationMs: 2800,
          heightScale: 0.78,
        },
        {
          id: 'a-comm-obj',
          type: 'setObjective',
          text: {
            ru: 'Подойдите к телефонной будке на проспекте и позвоните коллеге ([E])',
            en: 'Walk up to the payphone booth on the avenue and call your colleague ([E])',
          },
        },
        {
          id: 'a-comm-dlg',
          type: 'showDialog',
          speaker: {
            ru: 'Кай',
            en: 'Kai',
          },
          text: {
            ru: '«Чип памяти вырван. Но на корпусе осталась метка курьеров синдиката. Вон уличный таксофон на углу проспекта — наберу Мака из убойного».',
            en: '«The memory chip is ripped out. Still, a syndicate courier tag is stamped on the casing. There’s a payphone booth on the avenue corner—I’ll call Mac from Homicide.»',
          },
        },
        { id: 'a-comm-wait', type: 'wait', ms: 3800 },
        { id: 'a-comm-clear', type: 'clearDialog' },
      ],
    },

    // === АКТ 3: ЗВОНОК КОЛЛЕГЕ ПО ТАКСОФОНУ ===
    {
      id: 'noir-01-payphone-call',
      name: 'Звонок бывшему коллеге Маку (наводка на клуб)',
      once: true,
      logic: 'AND',
      conditions: [
        {
          id: 'c-phone-used',
          source: 'entity.state',
          targetId: 'payphone-terminal',
          operator: 'eq',
          value: 'hacked',
        },
      ],
      actions: [
        { id: 'a-phone-flag', type: 'setFlag', key: 'calledColleague', value: true },
        {
          id: 'a-phone-dlg1',
          type: 'showDialog',
          speaker: {
            ru: 'Детектив Мак (По линии)',
            en: 'Detective Mac (On the Line)',
          },
          text: {
            ru: '«Кай?! Ты спятил звонить по открытой линии? Слушай быстро: люди с курьерским грузом ушли в токийский квартал, в закрытый клуб „Алый бархат“ ближе к центру».',
            en: '«Kai?! Are you crazy calling on an open line? Listen fast: the crew with the courier package headed into the Tokyo district, straight to the Crimson Velvet club downtown.»',
          },
        },
        { id: 'a-phone-wait1', type: 'wait', ms: 3800 },
        {
          id: 'a-phone-dlg2',
          type: 'showDialog',
          speaker: {
            ru: 'Кай',
            en: 'Kai',
          },
          text: {
            ru: '«Понял тебя, Мак. Осталось убрать хвост на проспекте — и я иду в гости к якудза».',
            en: '«Got it, Mac. Once I clear the tail on this avenue, I’m paying the yakuza a visit.»',
          },
        },
        {
          id: 'a-phone-obj',
          type: 'setObjective',
          text: {
            ru: 'Уничтожьте всех оставшихся врагов на проспекте, чтобы открыть шлюз в токийский квартал!',
            en: 'Eliminate all remaining enemies on the avenue to unlock the gate to the Tokyo district!',
          },
        },
        { id: 'a-phone-wait2', type: 'wait', ms: 3200 },
        { id: 'a-phone-clear', type: 'clearDialog' },
      ],
    },

    // === АКТ 4: ОТКРЫТИЕ ШЛЮЗА ПОСЛЕ ЗВОНКА И УБИЙСТВА ПОСЛЕДНЕГО ВРАГА ===
    {
      id: 'noir-01-open-tokyo-gate',
      name: 'Открытие прохода в токийский квартал после зачистки',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-gate-called', source: 'flag', targetId: 'calledColleague', operator: 'eq', value: true },
        { id: 'c-gate-e1', source: 'entity.isAlive', targetId: 'alley-sentry-1', operator: 'eq', value: false },
        { id: 'c-gate-e2', source: 'entity.isAlive', targetId: 'alley-sentry-2', operator: 'eq', value: false },
        { id: 'c-gate-e3', source: 'entity.isAlive', targetId: 'avenue-turret', operator: 'eq', value: false },
        { id: 'c-gate-e4', source: 'entity.isAlive', targetId: 'avenue-guard-e', operator: 'eq', value: false },
        { id: 'c-gate-e5', source: 'entity.isAlive', targetId: 'avenue-bot-w', operator: 'eq', value: false },
      ],
      actions: [
        {
          id: 'a-tokyo-gate-focus',
          type: 'focusCamera',
          x: 0,
          z: 3.5,
          durationMs: 2200,
          heightScale: 0.88,
        },
        {
          id: 'a-tokyo-gate-open',
          type: 'setEntityState',
          targetId: 'tokyo-district-gate',
          state: 'open',
          soundUrl:
            'https://pravosleva.pro',
        },
        {
          id: 'a-tokyo-gate-obj',
          type: 'setObjective',
          text: {
            ru: 'Периметр чист! Пройдите через открытый шлюз в токийский квартал к клубу «Алый бархат».',
            en: 'Perimeter clear! Head through the open gate into the Tokyo district toward Crimson Velvet.',
          },
        },
      ],
    },

    // === АКТ 5: ВЫХОД ДВУХ ЯКУДЗА ИЗ КЛУБА «АЛЫЙ БАРХАТ» И ПЕРЕСТРЕЛКА ===
    {
      id: 'noir-01-yakuza-ambush',
      name: 'Выход двух якудза из дверей клуба в слоумо',
      once: true,
      logic: 'AND',
      conditions: [
        {
          id: 'c-tokyo-gate-opened',
          source: 'entity.state',
          targetId: 'tokyo-district-gate',
          operator: 'eq',
          value: 'open',
        },
        {
          id: 'c-near-club',
          source: 'entity.distanceTo',
          targetId: 'player',
          otherId: 'club-entrance-doors',
          operator: 'lte',
          value: 22,
        },
      ],
      actions: [
        {
          id: 'a-yak-music',
          type: 'changeMusic',
          musicUrl:
            'https://pravosleva.ru',
          volume: 0.32,
          loop: true,
        },
        {
          id: 'a-yak-atm',
          type: 'setAtmosphere',
          fogColor: 0x18070c,
          fogDensity: 0.028,
          ambientLightIntensity: 0.55,
          transitionSec: 0.8,
          ashEffect: true,
        },
        {
          id: 'a-yak-cam',
          type: 'focusCamera',
          x: 0,
          z: -39,
          durationMs: 2800,
          heightScale: 0.82,
        },
        {
          id: 'a-yak-slowmo',
          type: 'setTimeScale',
          scale: 0.32,
          durationMs: 2400,
          fade: {
            fadeInBefore: true,
            fadeOutAfter: true,
            opacity: 0.35,
          },
        },
        {
          id: 'a-club-doors-open',
          type: 'setEntityState',
          targetId: 'club-entrance-doors',
          state: 'open',
          soundUrl:
            'https://pravosleva.pro',
        },
        // Два элитных якудза выходят из дверей клуба «Алый бархат»
        {
          id: 'a-spawn-yakuza-1',
          type: 'spawnEntity',
          spec: {
            id: 'yakuza-enforcer-1',
            kind: 'enemy',
            prefab: 'guard',
            position: { x: -2.0, y: 0, z: -42.5 },
            hp: 150,
            maxHp: 150,
            size: { x: 1.0, y: 1.9, z: 1.0 },
            color: 0xdc2626,
            collisionMode: 'solid',
            meta: {
              chaseSpeed: 3.6,
              aggroRange: 45,
              shootInterval: 1.05,
              projectileDamage: 15,
            },
          },
        },
        {
          id: 'a-spawn-yakuza-2',
          type: 'spawnEntity',
          spec: {
            id: 'yakuza-enforcer-2',
            kind: 'enemy',
            prefab: 'guard',
            position: { x: 2.0, y: 0, z: -42.5 },
            hp: 150,
            maxHp: 150,
            size: { x: 1.0, y: 1.9, z: 1.0 },
            color: 0xf8fafc,
            collisionMode: 'solid',
            meta: {
              chaseSpeed: 3.6,
              aggroRange: 45,
              shootInterval: 1.05,
              projectileDamage: 15,
            },
          },
        },
        {
          id: 'a-yak-dlg',
          type: 'showDialog',
          speaker: {
            ru: 'Боевик Якудза',
            en: 'Yakuza Enforcer',
          },
          text: {
            ru: '«Это тот самый коп из Сектора-4! Флешка должна остаться у нас — прикончить его!»',
            en: '«That’s the cop from Sector-4! The flash drive stays with us—waste him!»',
          },
        },
        {
          id: 'a-yak-obj',
          type: 'setObjective',
          text: {
            ru: 'Ликвидируйте обоих якудза у входа в клуб «Алый бархат»!',
en: 'Eliminate both yakuza enforcers outside the Crimson Velvet club!',
},
},
{ id: 'a-yak-wait', type: 'wait', ms: 3000 },
{ id: 'a-yak-clear', type: 'clearDialog' },
],
},
// === АКТ 6: ПОСЛЕ УБИЙСТВА ОБОИХ ЯКУДЗА ПОЯВЛЯЕТСЯ ФЛЕШКА ===
{
id: 'noir-01-drop-flashdrive',
name: 'Появление флешки после гибели последнего якудза',
once: true,
logic: 'AND',
conditions: [
{ id: 'c-yak-started', source: 'playerZone', operator: 'eq', value: 'tokyo-district' },
{ id: 'c-yak1-dead', source: 'entity.isAlive', targetId: 'yakuza-enforcer-1', operator: 'eq', value: false },
{ id: 'c-yak2-dead', source: 'entity.isAlive', targetId: 'yakuza-enforcer-2', operator: 'eq', value: false },
],
actions: [
{
id: 'a-flash-focus',
type: 'focusCamera',
x: 0,
z: -39,
durationMs: 2200,
heightScale: 0.78,
},
{
id: 'a-spawn-flashdrive',
type: 'spawnEntity',
spec: {
id: 'club-access-flashdrive',
kind: 'door',
prefab: 'pickup',
position: { x: 0, y: 0, z: -39.5 },
size: { x: 1.2, y: 1.2, z: 1.2 },
color: 0xdc2626,
collisionMode: 'passable',
meta: {
pickupType: 'clue',
interactable: true,
hackable: true,
actionLabel: {
ru: 'подбора зашифрованной флешки якудза',
en: 'pick up the encrypted yakuza flash drive',
},
},
},
},
{
id: 'a-flash-obj',
type: 'setObjective',
text: {
ru: 'Оба якудза нейтрализованы! Подберите флешку на пороге клуба ([E]).',
en: 'Both yakuza neutralized! Pick up the flash drive at the club entrance ([E]).',
},
},
{
id: 'a-flash-dlg',
type: 'showDialog',
speaker: {
ru: 'Кай',
en: 'Kai',
},
text: {
ru: '«Один из них выронил носитель прямо у входа. Посмотрим, что там записано».',
en: '«One of them dropped the drive right by the entrance. Let’s see what’s on it.»',
},
},
{ id: 'a-flash-wait', type: 'wait', ms: 2800 },
{ id: 'a-flash-clear', type: 'clearDialog' },
],
},
// === АКТ 7: ПОДБОР ФЛЕШКИ -> БЛЭКАУТ, ЗАКАДРОВЫЙ МОНОЛОГ И КОНЕЦ ГЛАВЫ I ===
{
id: 'noir-01-flashdrive-blackout-victory',
name: 'Блэкаут и финальный текст при подборе флешки',
once: true,
logic: 'AND',
conditions: [
{
id: 'c-flash-picked',
source: 'entity.state',
targetId: 'club-access-flashdrive',
operator: 'eq',
value: 'hacked',
},
],
actions: [
{ id: 'a-flash-despawn', type: 'despawnEntity', targetId: 'club-access-flashdrive' },
{
id: 'a-blackout-slowmo',
type: 'setTimeScale',
scale: 0.35,
durationMs: 3600,
},
{ id: 'a-blackout-in', type: 'fadeScreen', opacity: 1 },
{ id: 'a-blackout-wait1', type: 'wait', ms: 900 },
{
id: 'a-blackout-dlg',
type: 'showDialog',
speaker: {
ru: 'Кай (За кадром)',
en: 'Kai (Voiceover)',
},
text: {
ru: '«Флешка у меня. Внутри — коды доступа в VIP-ложу „Алого бархата“ и имя бухгалтера, который ведёт двойную кассу. Ночь только начинается...»',
en: '«I’ve got the drive. Inside are VIP access codes to Crimson Velvet and the name of the accountant running the double books. The night is just getting started...»',
},
},
{ id: 'a-blackout-wait2', type: 'wait', ms: 3400 },
{ id: 'a-blackout-clear', type: 'clearDialog' },
{ id: 'a-blackout-complete', type: 'completeMission' },
],
},
],
}
import type { ScenarioDefinition } from '../scenario/ScenarioService'

export const MISSION_7: ScenarioDefinition = {
  id: 'titan-protocol',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  isForDebugMode: false,
  title: {
    ru: '[PRIMARY=Миссия 7: Протокол «Титан»]',
    en: '[PRIMARY=Mission 7: Titan Protocol]',
  },
  nextMissionId: 'city-recon-walk',
  unlockPlasma: true,
  initialObjective: {
    ru: 'Прорвитесь через аванпост и отключите оба терминала блокировки ([E])',
    en: 'Break through the outpost and disable both lockdown terminals ([E])',
  },
  timeLimitSec: 180,
  victoryScreen: {
    title: {
      ru: 'Титан повержен!',
      en: 'Titan Defeated!',
    },
    message: {
      ru: 'Экзо-страж «Титан-01» уничтожен, реактор комплекса разгерметизирован. Вы выбираетесь через аварийный шлюз НИИ на улицы вечернего города!',
      en: 'Exo-Guardian "Titan-01" is destroyed and the facility reactor is depressurized. You escape through the research lab emergency airlock into the evening city streets!',
    },
    continueLabel: {
      ru: 'Выйти в город (Миссия 7b)',
      en: 'Exit to the City (Mission 7b)',
    },
    victorySoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/games/audio/gta-san-andreas.mp3',
    bannerUrl: 'https://habrastorage.org/r/w1560/webt/f1/lq/ka/f1lqkaveikdfqkb_rip_4vq4s_8.png',
    bannerLinkUrl: 'https://habr.com/ru/articles/1108938/',
  },
  defeatScreen: {
    title: {
      ru: '💀 Экзо-страж удержал Цитадель',
      en: '💀 Exo-Guardian Held the Citadel',
    },
    message: {
      ru: 'Используйте плазмоган ([2]) на средней дистанции и следите за красной аурой ближнего боя Титана.',
      en: 'Use the Plasma Rifle ([2]) at mid-range and watch out for Titan’s red melee shockwave aura.',
    },
    retryLabel: {
      ru: '↻ Повторить штурм босса',
      en: '↻ Retry Boss Assault',
    },
    defeatSoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/fails/audio/fail-4.mp3',
  },
  bounds: {
    width: 38,
    depth: 48,
    showBorder: true,
    borderColor: 0xdc2626,
        walkableZones: [
      // 1. Южный плацдарм (z от 12 до 22 — стыкуется вплотную с outpost-hall на z = 12)
      { id: 'vanguard-pad', x: 0, z: 17, width: 14, depth: 10, color: 0x131c2e },
      // 2. Аванпост с двумя фланговыми нишами (z от 2 до 12)
      { id: 'outpost-hall', x: 0, z: 7, width: 24, depth: 10, color: 0x162033 },
      // 3. Шлюзовой коридор к арене босса (z от -6 до 2)
      { id: 'boss-corridor', x: 0, z: -2, width: 8, depth: 8, color: 0x1e293b },
      // 4. Большая арена мини-босса (z от -22 до -6)
      { id: 'titan-arena', x: 0, z: -14, width: 26, depth: 16, color: 0x1e1b4b },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 19 },
      hp: 100,
      color: 0x38bdf8,
    },

    // Аванпост: охрана и терминалы снятия блокировки
    {
      id: 'outpost-guard-l',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: -7, y: 0, z: 7 },
      hp: 85,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xf43f5e,
      collisionMode: 'solid',
    },
    {
      id: 'outpost-guard-r',
      kind: 'enemy',
      prefab: 'guard',
      position: { x: 7, y: 0, z: 7 },
      hp: 85,
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0xf43f5e,
      collisionMode: 'solid',
    },
    {
      id: 'outpost-terminal-l',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -10, y: 0, z: 4 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'отключения левого замка',
          en: 'disable left lock',
        },
      },
    },
    {
      id: 'outpost-terminal-r',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 10, y: 0, z: 4 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'отключения правого замка',
          en: 'disable right lock',
        },
      },
    },

    // Припасы перед входом на арену босса
    {
      id: 'prep-ammo-blaster',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -2.2, y: 0, z: 1 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x38bdf8,
      meta: { pickupType: 'ammo-blaster', ammoAmount: 36 },
    },
    {
      id: 'prep-ammo-plasma',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 2.2, y: 0, z: 1 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 12 },
    },

    // Главные ворота арены Титана
    {
      id: 'titan-gate',
      kind: 'door',
      position: { x: 0, y: 0, z: -5.8 },
      size: { x: 8, y: 3.2, z: 0.7 },
      hp: 99999,
      color: 0xdc2626,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: {
          ru: 'Гермозатвор арены Титана заблокирован! Отключите оба терминала в аванпосте.',
          en: 'Titan arena blast door is locked! Disable both terminals in the outpost.',
        },
      },
    },

    // Сенсор входа на арену босса
    {
      id: 'arena-entry-sensor',
      kind: 'trigger',
      position: { x: 0, y: 0, z: -8 },
      size: { x: 10, y: 0.2, z: 3 },
      color: 0xdc2626,
      meta: { zoneName: 'titan-arena-entry' },
    },

    // === МИНИ-БОСС: ТЯЖЁЛЫЙ ДЖАГГЕРНАУТ «ТИТАН-01» ===
    {
      id: 'boss-titan',
      kind: 'enemy',
      prefab: 'juggernaut',
      position: { x: 0, y: 0, z: -16 },
      hp: 420,
      maxHp: 420,
      size: { x: 1.9, y: 2.4, z: 1.9 },
      color: 0xdc2626,
      collisionMode: 'solid',
      meta: {
        isBoss: true,
        bossTitle: {
          ru: 'ЭКЗО-СТРАЖ «ТИТАН-01»',
          en: 'EXO-GUARDIAN "TITAN-01"',
        },
        avatarUrl: 'https://avatars.githubusercontent.com/u/19761493?v=4',
        auraRadius: 3.4,
        auraDamage: 20,
        auraInterval: 0.8,
      },
    },

    // Тактические припасы по краям арены босса
    {
      id: 'arena-medkit-w',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -10.5, y: 0, z: -14 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 50 },
    },
    {
      id: 'arena-medkit-e',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 10.5, y: 0, z: -14 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 50 },
    },
    {
      id: 'arena-overdrive',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 0, y: 0, z: -20 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xfbbf24,
      meta: { pickupType: 'overdrive', durationSec: 14 },
    },
    {
      id: 'arena-plasma-ammo',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -10.5, y: 0, z: -19 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 12 },
    },

    // Декоративные крио-колбы комплекса по флангам зала и арены Титана
    {
      id: 'titan-bio-tank-nw',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: -11.2, y: 0, z: -8.5 },
      size: { x: 1.5, y: 3.1, z: 1.5 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: { propStyle: 'bio-tank', specimenType: 'alien' },
    },
    {
      id: 'titan-bio-tank-ne',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: 11.2, y: 0, z: -8.5 },
      size: { x: 1.5, y: 3.1, z: 1.5 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: { propStyle: 'bio-tank', specimenType: 'specimen' },
    },
    {
      id: 'titan-bio-tank-sw',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: -10.5, y: 0, z: 10.2 },
      size: { x: 1.5, y: 3.1, z: 1.5 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: { propStyle: 'bio-tank', specimenType: 'alien' },
    },
    {
      id: 'titan-bio-tank-se',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: 10.5, y: 0, z: 10.2 },
      size: { x: 1.5, y: 3.1, z: 1.5 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: { propStyle: 'bio-tank', specimenType: 'specimen' },
    },
  ],
  rules: [
    {
      id: 'unlock-titan-arena',
      name: 'Открытие гермозатвора арены Титана',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-t1', source: 'entity.state', targetId: 'outpost-terminal-l', operator: 'eq', value: 'hacked' },
        { id: 'c-t2', source: 'entity.state', targetId: 'outpost-terminal-r', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-gate',
          type: 'setEntityState',
          targetId: 'titan-gate',
          state: 'open',
          soundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/transition/audio/transition-16-cyberpank.mp3',
        },
        {
          id: 'a-obj',
          type: 'setObjective',
          text: {
            ru: 'Затвор открыт! Войдите в зал и уничтожьте экзо-стража «Титан-01»',
            en: 'Blast door open! Enter the chamber and destroy Exo-Guardian "Titan-01"',
          },
        },
        {
          id: 'a-boss-music',
          type: 'changeMusic',
          musicUrl: 'https://pravosleva.ru/docs/_exp/music/korn_got_the_life.mp3',
          volume: 0.38,
        },
        {
          id: 'a-dlg',
          type: 'showDialog',
          speaker: {
            ru: 'Система безопасности',
            en: 'Security System',
          },
          text: {
            ru: 'Внимание! Активирован протокол «Титан». Экзо-страж переведён в боевой режим.',
            en: 'Warning! Titan Protocol activated. Exo-Guardian switched to combat mode.',
          },
        },
        { id: 'a-wait', type: 'wait', ms: 2400 },
        { id: 'a-clear', type: 'clearDialog' },
      ],
    },
    {
      id: 'titan-boss-intro',
      name: 'Вход на арену босса',
      once: true,
      logic: 'AND',
      conditions: [{ id: 'c-entry', source: 'playerZone', operator: 'eq', value: 'titan-arena-entry' }],
      actions: [
        {
          id: 'a-boss-dlg',
          type: 'showDialog',
          speaker: 'ТИТАН-01',
          text: {
            ru: 'ОБНАРУЖЕН НАРУШИТЕЛЬ ПЕРИМЕТРА. УНИЧТОЖЕНИЕ НЕИЗБЕЖНО.',
            en: 'PERIMETER INTRUDER DETECTED. TERMINATION IS INEVITABLE.',
          },
        },
        { id: 'a-boss-wait', type: 'wait', ms: 2200 },
        { id: 'a-boss-clear', type: 'clearDialog' },
      ],
    },
    {
      id: 'titan-phase-2-reinforcements',
      name: 'Подкрепление при падении HP Титана ниже 210',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-hp50', source: 'entity.hp', targetId: 'boss-titan', operator: 'lte', value: 210 },
        { id: 'c-alive', source: 'entity.isAlive', targetId: 'boss-titan', operator: 'eq', value: true },
      ],
      actions: [
        {
          id: 'a-p2-dlg',
          type: 'showDialog',
          speaker: {
            ru: 'ТИТАН-01',
            en: 'TITAN-01',
          },
          text: {
            ru: 'КРИТИЧЕСКОЕ ПОВРЕЖДЕНИЕ БРОНИ. ВЫЗОВ ДРОНОВ ПОДДЕРЖКИ.',
            en: 'CRITICAL ARMOR DAMAGE. DEPLOYING SUPPORT DRONES.',
          },
        },
        {
          id: 'a-p2-g1',
          type: 'spawnEntity',
          spec: {
            id: 'titan-escort-left',
            kind: 'enemy',
            prefab: 'guard',
            position: { x: -8, y: 0, z: -10 },
            hp: 70,
            size: { x: 0.9, y: 1.7, z: 0.9 },
            color: 0xf59e0b,
            collisionMode: 'solid',
          },
        },
        {
          id: 'a-p2-g2',
          type: 'spawnEntity',
          spec: {
            id: 'titan-escort-right',
            kind: 'enemy',
            prefab: 'guard',
            position: { x: 8, y: 0, z: -10 },
            hp: 70,
            size: { x: 0.9, y: 1.7, z: 0.9 },
            color: 0xf59e0b,
            collisionMode: 'solid',
          },
        },
        { id: 'a-p2-wait', type: 'wait', ms: 2200 },
        { id: 'a-p2-clear', type: 'clearDialog' },
      ],
    },
    {
      id: 'titan-defeated-victory',
      name: 'Победа над Титаном',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-boss-dead', source: 'entity.isAlive', targetId: 'boss-titan', operator: 'eq', value: false },
      ],
      actions: [
        { id: 'a-despawn-escort-l', type: 'despawnEntity', targetId: 'titan-escort-left' },
        { id: 'a-despawn-escort-r', type: 'despawnEntity', targetId: 'titan-escort-right' },
        {
          id: 'a-win-obj',
          type: 'setObjective',
          text: {
            ru: 'Протокол «Титан» нейтрализован!',
            en: 'Titan Protocol neutralized!',
          },
        },
        { id: 'a-win-end', type: 'completeMission' },
      ],
    },
  ],
}

import type { ScenarioDefinition } from '../scenario/ScenarioService'

export const MISSION_7: ScenarioDefinition = {
  id: 'titan-protocol',
  title: 'Миссия 7: Протокол «Титан»',
  nextMissionId: 'city-recon-walk',
  unlockPlasma: true,
  initialObjective: 'Прорвитесь через аванпост и отключите оба терминала блокировки ([E])',
  timeLimitSec: 180,
  victoryScreen: {
    title: 'Титан повержен!',
    message: 'Тяжёлый экзо-страж «Титан-01» уничтожен, главный реактор комплекса полностью под контролем.',
    continueLabel: 'К Миссии 7b →',
    victorySoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/games/audio/gta-san-andreas.mp3',
  },
  defeatScreen: {
    title: '💀 Экзо-страж удержал Цитадель',
    message: 'Используйте плазмоган ([2]) на средней дистанции и следите за красной аурой ближнего боя Титана.',
    retryLabel: '↻ Повторить штурм босса',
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
      meta: { interactable: true, hackable: true, actionLabel: 'отключения левого замка' },
    },
    {
      id: 'outpost-terminal-r',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 10, y: 0, z: 4 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: { interactable: true, hackable: true, actionLabel: 'отключения правого замка' },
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
        deniedMessage: 'Гермозатвор арены Титана заблокирован! Отключите оба терминала в аванпосте.',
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
        bossTitle: 'ЭКЗО-СТРАЖ «ТИТАН-01»',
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
        { id: 'a-obj', type: 'setObjective', text: 'Затвор открыт! Войдите в зал и уничтожьте экзо-стража «Титан-01»' },
        {
          id: 'a-boss-music',
          type: 'changeMusic',
          musicUrl: 'https://pravosleva.ru/docs/_exp/music/korn_got_the_life.mp3',
          volume: 0.38,
        },
        {
          id: 'a-dlg',
          type: 'showDialog',
          speaker: 'Система безопасности',
          text: 'Внимание! Активирован протокол «Титан». Экзо-страж переведён в боевой режим.',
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
          text: 'ОБНАРУЖЕН НАРУШИТЕЛЬ ПЕРИМЕТРА. УНИЧТОЖЕНИЕ НЕИЗБЕЖНО.',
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
          speaker: 'ТИТАН-01',
          text: 'КРИТИЧЕСКОЕ ПОВРЕЖДЕНИЕ БРОНИ. ВЫЗОВ ДРОНОВ ПОДДЕРЖКИ.',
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
        { id: 'a-win-obj', type: 'setObjective', text: 'Протокол «Титан» нейтрализован!' },
        { id: 'a-win-end', type: 'completeMission' },
      ],
    },
  ],
}

/*
import type { ScenarioDefinition } from '../scenario/ScenarioService'

export const MISSION_7B: ScenarioDefinition = {
  id: 'city-recon-walk',
  title: 'Миссия 8: Вечерний мегаполис (Обзор)',
  nextMissionId: 'neon-skyscrapers',
  unlockPlasma: true,
  topDownCameraHeight: 19,
  initialObjective: 'Осмотрите вечерний город, воспользуйтесь подземным переходом и дойдите до зелёной зоны',
  timeLimitSec: 240,
  ambientMusicUrl: 'https://pravosleva.ru/docs/_exp/music/snowy_white_rabbit_bundrick_looking_for_somebody.mp3',
*/
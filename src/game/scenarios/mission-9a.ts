import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_9A: ScenarioDefinition = {
  id: 'aurora-express-mystery',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  title: {
    ru: '[PRIMARY=Экспресс «Аврора»][SECONDARY=Дело в вагоне-ресторане]',
    en: '[PRIMARY=Aurora Express][SECONDARY=Murder in the Dining Car]',
  },
  nextMissionId: 'silent-ridge',
  // unlockPlasma: true,
  topDownCameraHeight: 14,
  skyPreset: 'sunrise',
  fogColor: 0x1e293b,
  fogDensity: 0.011,
  ambientLightIntensity: 1.15,
  initialObjective: {
    ru: 'Поговорите с Начальником поезда в хвостовом тамбуре ([E])',
    en: 'Talk to the Train Conductor in the rear vestibule ([E])',
  },
  timeLimitSec: 360,
  ambientMusicUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/atmosphere/audio/slow-moving-train-noise-from-inside.mp3',
  ambientMusicVolume: 0.22, // jay_z_99_problems.mp3
  victoryScreen: {
    title: {
      ru: 'Дело раскрыто, Крио-ключ у вас!',
      en: 'Case Solved, Cryo-Key Recovered!',
    },
    message: {
      ru: 'Полковник Вэнс разоблачён и обезврежен. Поезд экстренно остановился у заваленного туннеля перед пепельным городком Сайлент-Ридж!',
      en: 'Colonel Vance has been exposed and neutralized. The train made an emergency stop by the collapsed tunnel outside the ashen town of Silent Ridge!',
    },
    continueLabel: {
      ru: 'Далее',
      en: 'Next',
    },
    victorySoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/games/audio/gta-san-andreas.mp3',
    bannerUrl: 'https://habrastorage.org/r/w1560/webt/f1/lq/ka/f1lqkaveikdfqkb_rip_4vq4s_8.png',
    bannerLinkUrl: 'https://habr.com/ru/articles/1114418/',
  },
  defeatScreen: {
    title: {
      ru: '🚂 Заговорщики захватили состав',
      en: '🚂 Conspirators Seized the Train',
    },
    message: {
      ru: 'В узком вагоне используйте столик как укрытие и переключитесь на плазмоган ([2]) против Полковника Вэнса.',
      en: 'In the narrow carriage, use tables for cover and switch to the Plasma Rifle ([2]) against Colonel Vance.',
    },
    retryLabel: {
      ru: 'Повторить',
      en: 'Retry',
    },
    // defeatSoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/fails/audio/fail-4.mp3',
    defeatSoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/load/audio/load-20.mp3',
  },
  bounds: {
    width: 14,
    depth: 56,
    showBorder: true,
    borderColor: 0xf59e0b,
    walkableZones: [
      { id: 'tail-observation-deck', x: 0, z: 14.0, width: 4.4, depth: 1.8, color: 0x291509 },
      { id: 'tail-vestibule', x: 0, z: 11.8, width: 5.0, depth: 2.6, color: 0x1e293b },
      { id: 'main-carriage', x: 0, z: 1.25, width: 5.4, depth: 18.5, color: 0x4c0519 },
      // Длинный багажный вагон (z от -30.0 до -8.0, длина 22 м для набегающей волны зомби)
      { id: 'baggage-carriage', x: 0, z: -19.0, width: 5.2, depth: 22.0, color: 0x1e293b },
    ],
  },

  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0.6, y: 0, z: 14.0 },
      hp: 100,
      color: 0x38bdf8,
    },
    // === РЕЛЬСЫ СЗАДИ ЗА КОРМОЙ И СПЕРЕДИ ПЕРЕД ЛОКОМОТИВОМ ===
    {
      id: 'aurora-railway-rear',
      kind: 'prop',
      prefab: 'railway-track',
      position: { x: 0, y: 0, z: 19.2 },
      size: { x: 3.4, y: 0.1, z: 8.0 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true },
    },
    // Передние рельсы перед удлинённым багажным вагоном
    {
      id: 'aurora-railway-front',
      kind: 'prop',
      prefab: 'railway-track',
      position: { x: 0, y: 0, z: -34.0 },
      size: { x: 3.4, y: 0.1, z: 8.0 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true },
    },

    // === ДЕТАЛИЗИРОВАННАЯ КОРМА ВАГОНА (БУФЕРА, СЦЕПКА, СУФЛЕ И СИГНАЛЬНЫЕ ОГНИ) ===
    {
      id: 'tail-railing-south',
      kind: 'prop',
      position: { x: 0, y: 0, z: 14.9 },
      size: { x: 4.4, y: 1.05, z: 0.2 },
      color: 0xd97706,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'tail-railing-west',
      kind: 'prop',
      position: { x: -2.2, y: 0, z: 14.0 },
      size: { x: 0.2, y: 1.05, z: 1.8 },
      color: 0xd97706,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'tail-railing-east',
      kind: 'prop',
      position: { x: 2.2, y: 0, z: 14.0 },
      size: { x: 0.2, y: 1.05, z: 1.8 },
      color: 0xd97706,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    // Буферный брус, левый/правый буфера и автосцепка на корме
    {
      id: 'tail-buffer-beam',
      kind: 'prop',
      position: { x: 0, y: 0, z: 15.1 },
      size: { x: 4.2, y: 0.45, z: 0.28 },
      color: 0x0f172a,
      collisionMode: 'passable',
      meta: { noBulletDamage: true },
    },
    {
      id: 'tail-buffer-left',
      kind: 'prop',
      position: { x: -1.35, y: 0, z: 15.45 },
      size: { x: 0.42, y: 0.42, z: 0.55 },
      color: 0x334155,
      collisionMode: 'passable',
      meta: { noBulletDamage: true },
    },
    {
      id: 'tail-buffer-right',
      kind: 'prop',
      position: { x: 1.35, y: 0, z: 15.45 },
      size: { x: 0.42, y: 0.42, z: 0.55 },
      color: 0x334155,
      collisionMode: 'passable',
      meta: { noBulletDamage: true },
    },
    {
      id: 'tail-coupler-center',
      kind: 'prop',
      position: { x: 0, y: 0, z: 15.55 },
      size: { x: 0.34, y: 0.34, z: 0.7 },
      color: 0x475569,
      collisionMode: 'passable',
      meta: { noBulletDamage: true },
    },
    {
      id: 'tail-beacon-left',
      kind: 'prop',
      position: { x: -2.05, y: 0, z: 15.05 },
      size: { x: 0.26, y: 1.35, z: 0.26 },
      color: 0xef4444,
      collisionMode: 'passable',
      meta: { noBulletDamage: true },
    },
    {
      id: 'tail-beacon-right',
      kind: 'prop',
      position: { x: 2.05, y: 0, z: 15.05 },
      size: { x: 0.26, y: 1.35, z: 0.26 },
      color: 0xef4444,
      collisionMode: 'passable',
      meta: { noBulletDamage: true },
    },
    // Торцевая стена вагона с резиновым переходным суфле по центру
    {
      id: 'tail-end-wall-w',
      kind: 'prop',
      position: { x: -1.75, y: 0, z: 13.1 },
      size: { x: 1.5, y: 2.4, z: 0.3 },
      color: 0x451a03,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'tail-end-wall-e',
      kind: 'prop',
      position: { x: 1.75, y: 0, z: 13.1 },
      size: { x: 1.5, y: 2.4, z: 0.3 },
      color: 0x451a03,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },

    // === СТЕНЫ КОМПАКТНОГО ТАМБУРА ===
    {
      id: 'vestibule-wall-w',
      kind: 'prop',
      position: { x: -2.5, y: 0, z: 11.8 },
      size: { x: 0.3, y: 2.4, z: 2.7 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'vestibule-wall-e',
      kind: 'prop',
      position: { x: 2.5, y: 0, z: 11.8 },
      size: { x: 0.3, y: 2.4, z: 2.7 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'vestibule-divider-w',
      kind: 'prop',
      position: { x: -1.85, y: 0, z: 10.5 },
      size: { x: 1.7, y: 2.4, z: 0.3 },
      color: 0x451a03,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, bulletPassable: true },
    },
    {
      id: 'vestibule-divider-e',
      kind: 'prop',
      position: { x: 1.85, y: 0, z: 10.5 },
      size: { x: 1.7, y: 2.4, z: 0.3 },
      color: 0x451a03,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, bulletPassable: true },
    },

    // === ЛЕВЫЙ (ЗАПАДНЫЙ) БОРТ: ОКНА В КУПЕ №3 И КУПЕ ПОЛКОВНИКА, ГЛУХАЯ СТЕНА У БАРА ===
    // Подоконник 0.80 м по всей длине левого борта
    {
      id: 'main-west-sill',
      kind: 'prop',
      position: { x: -2.7, y: 0, z: 1.25 },
      size: { x: 0.3, y: 0.8, z: 18.6 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    // Простенки левого борта оставляют окно шириной ~1.1 м в купе №3 (z = 8.4) и в купе Полковника (z = -6.0),
    // а участок бара (z от 0.2 до 6.6) закрыт сплошной глухой стеной без окна!
    {
      id: 'main-west-wall-coupe3-s',
      kind: 'prop',
      position: { x: -2.7, y: 0, z: 9.75 },
      size: { x: 0.32, y: 2.3, z: 1.5 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'main-west-wall-bar-solid',
      kind: 'prop',
      position: { x: -2.7, y: 0, z: 2.6 },
      size: { x: 0.32, y: 2.3, z: 6.4 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'main-west-wall-colonel-s',
      kind: 'prop',
      position: { x: -2.7, y: 0, z: -4.2 },
      size: { x: 0.32, y: 2.3, z: 2.2 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'main-west-wall-colonel-n',
      kind: 'prop',
      position: { x: -2.7, y: 0, z: -7.35 },
      size: { x: 0.32, y: 2.3, z: 1.3 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },

    // === ПРАВЫЙ (ВОСТОЧНЫЙ) БОРТ: СТАНДАРТНЫЕ Ж/Д ОКНА ШИРИНОЙ ~1.1 М И ПОДОКОННИКОМ 0.80 М ===
    {
      id: 'main-east-sill',
      kind: 'prop',
      position: { x: 2.7, y: 0, z: 1.25 },
      size: { x: 0.3, y: 0.8, z: 18.6 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'main-east-pillar-1',
      kind: 'prop',
      position: { x: 2.7, y: 0, z: 9.2 },
      size: { x: 0.32, y: 2.3, z: 2.6 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'main-east-pillar-2',
      kind: 'prop',
      position: { x: 2.7, y: 0, z: 5.0 },
      size: { x: 0.32, y: 2.3, z: 3.6 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'main-east-pillar-3',
      kind: 'prop',
      position: { x: 2.7, y: 0, z: 0.4 },
      size: { x: 0.32, y: 2.3, z: 3.4 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'main-east-pillar-4',
      kind: 'prop',
      position: { x: 2.7, y: 0, z: -5.2 },
      size: { x: 0.32, y: 2.3, z: 5.6 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },

    // Стены головного багажного отсека
    {
      id: 'train-end-wall-north',
      kind: 'prop',
      position: { x: 0, y: 0, z: -30.0 },
      size: { x: 5.4, y: 2.5, z: 0.4 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'baggage-wall-east',
      kind: 'prop',
      position: { x: 2.6, y: 0, z: -19.0 },
      size: { x: 0.3, y: 2.4, z: 22.2 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
{
id: 'baggage-wall-east',
kind: 'prop',
position: { x: 2.6, y: 0, z: -12.25 },
size: { x: 0.3, y: 2.4, z: 8.6 },
color: 0x1e293b,
collisionMode: 'solid',
meta: { noBulletDamage: true },
},
// === 1. ТАМБУР: НАЧАЛЬНИК ПОЕЗДА ===
{
id: 'train-conductor-visual',
kind: 'prop',
prefab: 'train-passenger',
position: { x: -1.4, y: 0, z: 11.8 },
size: { x: 0.9, y: 1.7, z: 0.9 },
color: 0x1e3a8a,
collisionMode: 'solid',
meta: { noBulletDamage: true, characterStyle: 'conductor' },
},
{
id: 'conductor-talk-zone',
kind: 'door',
prefab: 'terminal',
position: { x: -0.6, y: 0, z: 11.8 },
size: { x: 1.4, y: 1.5, z: 1.8 },
collisionMode: 'passable',
meta: {
hidden: true,
interactable: true,
hackable: true,
actionLabel: {
          ru: 'разговора с Начальником поезда',
          en: 'talk to Train Conductor',
        },
},
},
// === 2. КУПЕ №3 (С ОКНОМ СЛЕВА): ГРАФИНЯ МОРОЗОВА ===
    {
      id: 'coupe3-wall-north',
      kind: 'prop',
      position: { x: -1.75, y: 0, z: 6.4 },
      size: { x: 1.7, y: 2.2, z: 0.25 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, bulletPassable: true },
    },
    {
      id: 'suspect-countess-visual',
      kind: 'prop',
      prefab: 'train-passenger',
      position: { x: -1.7, y: 0, z: 8.6 },
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0x7e22ce,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, characterStyle: 'woman' },
    },
    {
      id: 'suspect-countess-talk',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -0.7, y: 0, z: 8.6 },
      size: { x: 1.4, y: 1.5, z: 1.6 },
      collisionMode: 'passable',
      meta: {
        hidden: true,
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'опроса Графини Морозовой',
          en: 'question Countess Morozova',
        },
      },
    },

    // === 3. ЗОНА БАРА (С ЧИТАЕМОЙ ВЫВЕСКОЙ И БЕЗ БОЧЕК В ПРОХОДЕ) + ЧЕЛОВЕК В ЦИЛИНДРЕ СЛЕВА ===
    {
      id: 'dining-bar-counter',
      kind: 'prop',
      prefab: 'saloon-bar',
      position: { x: -1.95, y: 0, z: 3.2 },
      size: { x: 3.4, y: 1.1, z: 0.85 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: {
        noBulletDamage: true,
        bulletPassable: true,
        rotY: Math.PI / 2,
        robotBartender: true,
        hideBarrels: true,
        signText: '★ AURORA BAR ★',
        signFlip: true,
      },
    },
    // Человек в цилиндре (Доктор Штерн) перемещён налево к окну (за баром)
    {
      id: 'suspect-doctor-visual',
      kind: 'prop',
      prefab: 'train-passenger',
      position: { x: -1.8, y: 0, z: -1.4 },
      size: { x: 0.9, y: 1.8, z: 0.9 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, characterStyle: 'top-hat' },
    },
    {
      id: 'suspect-doctor-talk',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -0.8, y: 0, z: -1.4 },
      size: { x: 1.4, y: 1.5, z: 1.6 },
      collisionMode: 'passable',
      meta: {
        hidden: true,
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'опроса Доктора Штерна',
          en: 'question Doctor Stern',
        },
      },
    },
    // Тело убитого курьера рядом с Доктором Штерном (место осмотра)
    {
      id: 'murdered-courier-body',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: -1.35, y: 0, z: -2.45 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'fallen-scientist', rotY: 0.65 },
    },


    // === 4. ПОСЛЕДНЕЕ КУПЕ ДЛЯ ПОЛКОВНИКА ВЭНСА (СЛЕВА) ===
    {
      id: 'colonel-coupe-wall-south',
      kind: 'prop',
      position: { x: -1.75, y: 0, z: -4.2 },
      size: { x: 1.7, y: 2.2, z: 0.25 },
      color: 0x78350f,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, bulletPassable: true },
    },
    {
      id: 'suspect-colonel-visual',
      kind: 'prop',
      prefab: 'juggernaut',
      position: { x: -1.6, y: 0, z: -6.0 },
      size: { x: 1.1, y: 1.9, z: 1.1 },
      color: 0x15803d,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'suspect-colonel-talk',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -0.5, y: 0, z: -6.0 },
      size: { x: 1.5, y: 1.5, z: 1.8 },
      collisionMode: 'passable',
      meta: {
        hidden: true,
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'опроса Полковника Вэнса',
          en: 'question Colonel Vance',
        },
      },
    },

    // === ТРИ УЛИКИ РАВНОМЕРНО ВДОЛЬ ПРАВОГО БОРТА (ШАГ 6.2 М) ===
    // УЛИКА №1: Разбитые карманные часы (юг правой стороны)
    {
      id: 'clue-pocket-watch',
      kind: 'door',
      prefab: 'pickup',
      position: { x: 1.8, y: 0, z: 6.2 },
      size: { x: 1.1, y: 1.1, z: 1.1 },
      color: 0xfbbf24,
      collisionMode: 'passable',
      meta: {
        pickupType: 'clue',
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'осмотра Улики №1 (Разбитые часы)',
          en: 'inspect Clue #1 (Shattered Pocket Watch)',
        },
      },
    },
    // УЛИКА №2: Пепельница и схема космодрома (центр правой стороны)
    {
      id: 'clue-cigar-scheme',
      kind: 'door',
      prefab: 'pickup',
      position: { x: 1.8, y: 0, z: 0.0 },
      size: { x: 1.1, y: 1.1, z: 1.1 },
      color: 0x38bdf8,
      collisionMode: 'passable',
      meta: {
        pickupType: 'clue',
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'осмотра Улики №2 (Пепельница и схема космодрома)',
          en: 'inspect Clue #2 (Ashtray & Spaceport Blueprint)',
        },
      },
    },
    // УЛИКА №3: Оторванная золотая пуговица мундира (север правой стороны, у двери багажного отсека)
    {
      id: 'clue-uniform-button',
      kind: 'door',
      prefab: 'pickup',
      position: { x: 1.8, y: 0, z: -6.2 },
      size: { x: 1.1, y: 1.1, z: 1.1 },
      color: 0xf43f5e,
      collisionMode: 'passable',
      meta: {
        pickupType: 'clue',
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'осмотра Улики №3 (Золотая пуговица у двери багажного отсека)',
          en: 'inspect Clue #3 (Gold Uniform Button by Baggage Door)',
        },
      },
    },

    // === ДВЕРЬ В БАГАЖНЫЙ ОТСЕК ===
    {
      id: 'baggage-door',
      kind: 'door',
      position: { x: 0, y: 0, z: -8.0 },
      size: { x: 5.0, y: 2.4, z: 0.5 },
      hp: 99999,
      color: 0xd97706,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: {
          ru: 'Багажный отсек заперт! Сначала осмотрите все 3 улики в поезде.',
          en: 'Baggage compartment is locked! Inspect all 3 clues on the train first.',
        },
      },
    },
// Припасы в салоне
{
id: 'dining-medkit',
kind: 'trigger',
prefab: 'pickup',
position: { x: 1.7, y: 0, z: 5.2 },
size: { x: 1, y: 1, z: 1 },
color: 0x10b981,
meta: { pickupType: 'medkit', healAmount: 55 },
},
],
rules: [
// 1. Повторяемый вводный диалог с Начальником поезда в тамбуре
{
id: 'conductor-briefing',
name: 'Вводная Начальника поезда',
once: false,
logic: 'AND',
conditions: [
{ id: 'c-cond', source: 'entity.state', targetId: 'conductor-talk-zone', operator: 'eq', value: 'hacked' },
],
actions: [
{
id: 'a-cond-obj',
type: 'setObjective',
text: {
            ru: 'Осмотрите 3 улики в вагоне и опросите троих пассажиров ([E])',
            en: 'Inspect the 3 clues in the carriage and question the three passengers ([E])',
          },
},
{
id: 'a-cond-dlg',
type: 'showDialog',
speaker: {
            ru: 'Начальник поезда',
            en: 'Train Conductor',
          },
          text: {
            ru: 'В купе №3 найден убитым курьер станции «Зенит-9»! У него пропал Крио-ключ. Осмотрите 3 улики и опросите троих пассажиров!',
            en: 'A courier from Station Zenith-9 was found murdered in Compartment #3! His Cryo-Key is missing. Inspect the 3 clues and question the three passengers!',
          },
},
{ id: 'a-cond-wait', type: 'wait', ms: 4200 },
{ id: 'a-cond-clear', type: 'clearDialog' },
{ id: 'a-cond-reset', type: 'setEntityState', targetId: 'conductor-talk-zone', state: 'idle' },
],
},
// 2. Повторяемые реплики трёх подозреваемых при опросе на [E]
{
id: 'interrogate-countess',
name: 'Показания Графини Морозовой',
once: false,
logic: 'AND',
conditions: [
{ id: 'c-cnt', source: 'entity.state', targetId: 'suspect-countess-talk', operator: 'eq', value: 'hacked' },
],
actions: [
{
id: 'a-cnt-dlg',
type: 'showDialog',
speaker: {
            ru: 'Графиня Морозова',
            en: 'Countess Morozova',
          },
          text: {
            ru: 'Я весь вечер читала в купе №3. Около 23:15 мимо двери прошёл Полковник Вэнс — от него пахло дорогими сигарами и машинным маслом!',
            en: 'I was reading in Compartment #3 all evening. Around 23:15, Colonel Vance walked past my door — he smelled of expensive cigars and machine oil!',
          },
},
{ id: 'a-cnt-wait', type: 'wait', ms: 4000 },
{ id: 'a-cnt-clear', type: 'clearDialog' },
{ id: 'a-cnt-reset', type: 'setEntityState', targetId: 'suspect-countess-talk', state: 'idle' },
],
},
{
id: 'interrogate-doctor',
name: 'Показания Доктора Штерна',
once: false,
logic: 'AND',
conditions: [
{ id: 'c-doc', source: 'entity.state', targetId: 'suspect-doctor-talk', operator: 'eq', value: 'hacked' },
],
actions: [
{
id: 'a-doc-dlg',
type: 'showDialog',
speaker: {
            ru: 'Доктор Штерн',
            en: 'Doctor Stern',
          },
          text: {
            ru: 'Я осматривал тело в купе №3. Удар нанесён тяжёлой армейской перчаткой ровно в 23:15 — в этот момент разбились карманные часы курьера.',
            en: 'I examined the body in Compartment #3. The blow was struck with a heavy military gauntlet at exactly 23:15 — shattering the courier’s pocket watch.',
          },
},
{ id: 'a-doc-wait', type: 'wait', ms: 4000 },
{ id: 'a-doc-clear', type: 'clearDialog' },
{ id: 'a-doc-reset', type: 'setEntityState', targetId: 'suspect-doctor-talk', state: 'idle' },
],
},
{
id: 'interrogate-colonel',
name: 'Показания Полковника Вэнса',
once: false,
logic: 'AND',
conditions: [
{ id: 'c-col', source: 'entity.state', targetId: 'suspect-colonel-talk', operator: 'eq', value: 'hacked' },
],
actions: [
{
id: 'a-col-dlg',
type: 'showDialog',
speaker: {
            ru: 'Полковник Вэнс',
            en: 'Colonel Vance',
          },
          text: {
            ru: 'Вздор! Я не выходил из своего купе до самого утра и понятия не имею, где находится багажный отсек этого старого состава.',
            en: 'Nonsense! I haven’t left my compartment all night and have no idea where the baggage car is on this old train.',
          },
},
{ id: 'a-col-wait', type: 'wait', ms: 3800 },
{ id: 'a-col-clear', type: 'clearDialog' },
{ id: 'a-col-reset', type: 'setEntityState', targetId: 'suspect-colonel-talk', state: 'idle' },
],
},
// 3. Осмотр 3 улик
{
id: 'inspect-clue-1',
name: 'Улика №1: Разбитые часы',
once: true,
logic: 'AND',
conditions: [
{ id: 'c-cl1', source: 'entity.state', targetId: 'clue-pocket-watch', operator: 'eq', value: 'hacked' },
],
actions: [
{ id: 'a-cl1-flag', type: 'setFlag', key: 'clue1', value: true },
{ id: 'a-cl1-hide', type: 'despawnEntity', targetId: 'clue-pocket-watch' },
{
id: 'a-cl1-dlg',
type: 'showDialog',
speaker: {
            ru: 'Детектив (Мысли)',
            en: 'Detective (Thoughts)',
          },
          text: {
            ru: 'Улика №1: Стрелки часов курьера замерли на 23:15. Значит, преступление совершено ровно в этот момент.',
            en: 'Clue #1: The courier’s watch hands stopped at 23:15. That means the crime occurred at that exact moment.',
          },
},
{ id: 'a-cl1-wait', type: 'wait', ms: 3400 },
{ id: 'a-cl1-clear', type: 'clearDialog' },
],
},
{
id: 'inspect-clue-2',
name: 'Улика №2: Схема космодрома',
once: true,
logic: 'AND',
conditions: [
{ id: 'c-cl2', source: 'entity.state', targetId: 'clue-cigar-scheme', operator: 'eq', value: 'hacked' },
],
actions: [
{ id: 'a-cl2-flag', type: 'setFlag', key: 'clue2', value: true },
{ id: 'a-cl2-hide', type: 'despawnEntity', targetId: 'clue-cigar-scheme' },
{
id: 'a-cl2-dlg',
type: 'showDialog',
speaker: {
            ru: 'Детектив (Мысли)',
            en: 'Detective (Thoughts)',
          },
          text: {
            ru: 'Улика №2: В пепельнице пепел редкой сигары и обгоревший план секретного космодрома за городом Сайлент-Ридж!',
            en: 'Clue #2: Rare cigar ash in the ashtray and a charred blueprint of a secret spaceport beyond Silent Ridge!',
          },
},
{ id: 'a-cl2-wait', type: 'wait', ms: 3600 },
{ id: 'a-cl2-clear', type: 'clearDialog' },
],
},
{
id: 'inspect-clue-3',
name: 'Улика №3: Золотая пуговица мундира',
once: true,
logic: 'AND',
conditions: [
{ id: 'c-cl3', source: 'entity.state', targetId: 'clue-uniform-button', operator: 'eq', value: 'hacked' },
],
actions: [
{ id: 'a-cl3-flag', type: 'setFlag', key: 'clue3', value: true },
{ id: 'a-cl3-hide', type: 'despawnEntity', targetId: 'clue-uniform-button' },
{
id: 'a-cl3-dlg',
type: 'showDialog',
speaker: {
            ru: 'Детектив (Мысли)',
            en: 'Detective (Thoughts)',
          },
          text: {
            ru: 'Улика №3: Оторванная золотая пуговица с гербом генштаба прямо у двери багажного отсека. На зелёном мундире Полковника Вэнса как раз не хватает одной!',
            en: 'Clue #3: A torn gold button with the General Staff crest right by the baggage door. Colonel Vance’s green uniform is missing one!',
          },
},
{ id: 'a-cl3-wait', type: 'wait', ms: 3800 },
{ id: 'a-cl3-clear', type: 'clearDialog' },
],
},
    // 4. Все 3 улики собраны -> точка оглашения выводов у столика
    {
    id: 'all-clues-collected-summon',
    name: 'Все улики собраны — оглашение выводов в стиле Пуаро',
    once: true,
    logic: 'AND',
    conditions: [
    { id: 'c-all-1', source: 'flag', targetId: 'clue1', operator: 'eq', value: true },
    { id: 'c-all-2', source: 'flag', targetId: 'clue2', operator: 'eq', value: true },
    { id: 'c-all-3', source: 'flag', targetId: 'clue3', operator: 'eq', value: true },
    ],
        actions: [
      {
        id: 'a-spawn-deduction',
        type: 'spawnEntity',
        spec: {
          id: 'poirot-denouement-point',
          kind: 'door',
          prefab: 'terminal',
          position: { x: 0.4, y: 0, z: 3.2 },
          size: { x: 2.2, y: 1.5, z: 2.2 },
          collisionMode: 'passable',
          meta: {
            hidden: true,
            interactable: true,
            hackable: true,
            actionLabel: {
              ru: 'оглашения выводов расследования у барной стойки',
              en: 'announce deduction findings by the bar counter',
            },
          },
        },
      },
      {
        id: 'a-all-obj',
        type: 'setObjective',
        text: {
          ru: 'Все 3 улики собраны! Встаньте у барной стойки и разоблачите убийцу ([E])',
          en: 'All 3 clues gathered! Stand by the bar counter and expose the killer ([E])',
        },
      },
      {
        id: 'a-all-dlg',
        type: 'showDialog',
        speaker: {
          ru: 'Детектив',
          en: 'Detective',
        },
        text: {
          ru: 'Картина ясна! Пора встать у барной стойки и назвать имя преступника ([E]).',
          en: 'Everything fits! Time to stand by the bar counter and name the culprit ([E]).',
        },
      },
      { id: 'a-all-wait', type: 'wait', ms: 3200 },
      { id: 'a-all-clear', type: 'clearDialog' },
    ],

    },
    // 5. Кинематографичная развязка: разоблачение Полковника Вэнса, выход под слоумо, натиск 6 зомби и тайник бармена с миниганом
  {
    id: 'poirot-denouement-action',
    name: 'Разоблачение Полковника Вэнса и бой в вагоне',
    once: true,
    logic: 'AND',
    conditions: [
      { id: 'c-den', source: 'entity.state', targetId: 'poirot-denouement-point', operator: 'eq', value: 'hacked' },
    ],
    actions: [
      { id: 'a-den-despawn-zone', type: 'despawnEntity', targetId: 'poirot-denouement-point' },
      { id: 'a-den-despawn-npc', type: 'despawnEntity', targetId: 'suspect-colonel-visual' },
      { id: 'a-den-despawn-talk', type: 'despawnEntity', targetId: 'suspect-colonel-talk' },
      {
        id: 'a-den-music',
        type: 'changeMusic',
        musicUrl: 'https://pravosleva.ru/docs/_exp/music/jay_z_99_problems.mp3',
        volume: 0.25,
      },
      {
        id: 'a-den-cam',
        type: 'focusCamera',
        x: -0.4,
        z: -5.2,
        durationMs: 3600,
        heightScale: 0.72,
        turnSpeed: 2.2, // плавный кинематографичный поворот на Вэнса
      },
      {
        id: 'a-den-slowmo',
        type: 'setTimeScale',
        scale: 0.35,
        durationMs: 3600,
      },
      {
        id: 'a-spawn-boss-vance',
        type: 'spawnEntity',
        spec: {
          id: 'boss-colonel-vance',
          kind: 'enemy',
          prefab: 'juggernaut',
          position: { x: -1.6, y: 0, z: -6.0 },
          hp: 450,
          maxHp: 450,
          size: { x: 1.4, y: 2.1, z: 1.4 },
          color: 0x15803d,
          collisionMode: 'solid',
          meta: {
            isBoss: true,
            bossTitle: {
              ru: 'ПОЛКОВНИК ВЭНС (АГЕНТ «ЗЕНИТА»)',
              en: 'COLONEL VANCE (ZENITH AGENT)',
            },
            scriptedWaypoints: [
              { x: 0.0, z: -6.0 },
              { x: 0.0, z: -4.2 },
            ],
            scriptedSpeed: 3.2,
            chaseSpeed: 1.55,
            aggroRange: 45,
            auraRadius: 2.0,
            auraDamage: 14,
            auraInterval: 0.85,
          },
        },
      },
      {
        id: 'a-den-dlg',
        type: 'showDialog',
        speaker: {
          ru: 'Полковник Вэнс',
          en: 'Colonel Vance',
        },
        text: {
          ru: 'Проклятый сыщик! Крио-ключ достанется мне — я уже дёрнул стоп-кран у перевала Сайлент-Ридж! Взять его!',
          en: 'Meddling detective! The Cryo-Key is mine — I already pulled the emergency brake at Silent Ridge pass! Get him!',
        },
      },
      { id: 'a-den-wait', type: 'wait', ms: 3400 },
      { id: 'a-den-clear', type: 'clearDialog' },
      {
        id: 'a-open-baggage',
        type: 'setEntityState',
        targetId: 'baggage-door',
        state: 'open',
      },
      // {
      //   id: 'a-spawn-baggage-z1',
      //   type: 'spawnEntity',
      //   spec: {
      //     id: 'baggage-zombie-1',
      //     kind: 'enemy',
      //     prefab: 'zombie',
      //     position: { x: -1.3, y: 0, z: -13.5 },
      //     hp: 135,
      //     size: { x: 0.9, y: 1.7, z: 0.9 },
      //     color: 0x475569,
      //     collisionMode: 'passable',
      //     meta: { noShoot: true, chaseSpeed: 4.8, aggroRange: 50, auraRadius: 1.2, auraDamage: 12, auraInterval: 0.75 },
      //   },
      // },
      // {
      //   id: 'a-spawn-baggage-z2',
      //   type: 'spawnEntity',
      //   spec: {
      //     id: 'baggage-zombie-2',
      //     kind: 'enemy',
      //     prefab: 'zombie',
      //     position: { x: 1.3, y: 0, z: -16.5 },
      //     hp: 135,
      //     size: { x: 0.9, y: 1.7, z: 0.9 },
      //     color: 0x3f6212,
      //     collisionMode: 'passable',
      //     meta: { noShoot: true, chaseSpeed: 5.0, aggroRange: 50, auraRadius: 1.2, auraDamage: 12, auraInterval: 0.75 },
      //   },
      // },
      {
        id: 'a-spawn-baggage-z3',
        type: 'spawnEntity',
        spec: {
          id: 'baggage-zombie-3',
          kind: 'enemy',
          prefab: 'zombie',
          position: { x: -1.1, y: 0, z: -19.5 },
          hp: 135,
          size: { x: 0.9, y: 1.7, z: 0.9 },
          color: 0x334155,
          collisionMode: 'passable',
          meta: { noShoot: true, chaseSpeed: 5.2, aggroRange: 50, auraRadius: 1.2, auraDamage: 14, auraInterval: 0.75 },
        },
      },
      {
        id: 'a-spawn-baggage-z4',
        type: 'spawnEntity',
        spec: {
          id: 'baggage-zombie-4',
          kind: 'enemy',
          prefab: 'zombie',
          position: { x: 1.1, y: 0, z: -22.5 },
          hp: 135,
          size: { x: 0.9, y: 1.7, z: 0.9 },
          color: 0x475569,
          collisionMode: 'passable',
          meta: { noShoot: true, chaseSpeed: 5.4, aggroRange: 50, auraRadius: 1.2, auraDamage: 14, auraInterval: 0.75 },
        },
      },
      {
        id: 'a-spawn-baggage-z5',
        type: 'spawnEntity',
        spec: {
          id: 'baggage-zombie-5',
          kind: 'enemy',
          prefab: 'zombie',
          position: { x: -1.2, y: 0, z: -25.5 },
          hp: 135,
          size: { x: 0.9, y: 1.7, z: 0.9 },
          color: 0x3f6212,
          collisionMode: 'passable',
          meta: { noShoot: true, chaseSpeed: 5.6, aggroRange: 50, auraRadius: 1.2, auraDamage: 14, auraInterval: 0.75 },
        },
      },
      {
        id: 'a-spawn-baggage-z6',
        type: 'spawnEntity',
        spec: {
          id: 'baggage-zombie-6',
          kind: 'enemy',
          prefab: 'zombie',
          position: { x: 1.2, y: 0, z: -28.5 },
          hp: 135,
          size: { x: 0.9, y: 1.7, z: 0.9 },
          color: 0x334155,
          collisionMode: 'passable',
          meta: { noShoot: true, chaseSpeed: 5.8, aggroRange: 50, auraRadius: 1.2, auraDamage: 14, auraInterval: 0.75 },
        },
      },
      {
        id: 'a-spawn-bar-minigun',
        type: 'spawnEntity',
        spec: {
          id: 'bar-secret-minigun',
          kind: 'trigger',
          prefab: 'pickup',
          position: { x: -0.95, y: 0, z: 3.2 },
          size: { x: 1.2, y: 1.2, z: 1.2 },
          color: 0xfbbf24,
          meta: { pickupType: 'weapon-minigun', ammoAmount: 180 },
        },
      },
      {
        id: 'a-den-obj',
        type: 'setObjective',
        text: {
          ru: 'Возьмите Миниган ([3]) у бармена и сдержите натиск Вэнса и зомби (вплотную бейте [E])!',
          en: 'Grab the Minigun ([3]) from the bartender at the counter and hold off Vance and the zombies!',
        },
      },
      {
        id: 'a-bartender-dlg',
        type: 'showDialog',
        speaker: {
          ru: 'Робот-бармен «Авроры»',
          en: 'Aurora Robot Bartender',
        },
        text: {
          ru: 'Патронов на всех не хватит, сэр! Я открыл оружейный сейф под стойкой — забирайте тяжёлый миниган ([3])!',
          en: 'You won’t have enough ammo for all of them, sir! I opened the under-counter gun safe — take the heavy minigun ([3])!',
        },
      },
      { id: 'a-bartender-wait', type: 'wait', ms: 3400 },
      { id: 'a-bartender-clear', type: 'clearDialog' },
    ],
  },
  // 6. Победа при устранении Полковника Вэнса и всех 6 зомби
  {
    id: 'train-mystery-victory',
    name: 'Дело в экспрессе «Аврора» раскрыто',
    once: true,
    logic: 'AND',
    conditions: [
      { id: 'c-v-boss', source: 'entity.isAlive', targetId: 'boss-colonel-vance', operator: 'eq', value: false },
      { id: 'c-v-z4', source: 'entity.isAlive', targetId: 'baggage-zombie-4', operator: 'eq', value: false },
      { id: 'c-v-z5', source: 'entity.isAlive', targetId: 'baggage-zombie-5', operator: 'eq', value: false },
      { id: 'c-v-z6', source: 'entity.isAlive', targetId: 'baggage-zombie-6', operator: 'eq', value: false },
    ],
    actions: [
      {
        id: 'a-train-win-1',
        type: 'setObjective',
        text: {
          ru: 'Крио-ключ возвращён! Выходим к пепельному городку Сайлент-Ридж!',
          en: 'Cryo-Key recovered! Stepping out into the ashen town of Silent Ridge!',
        },
      },
      { id: 'a-train-win-2', type: 'completeMission' },
    ],
  },
],
}
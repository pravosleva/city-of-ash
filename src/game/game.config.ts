import { type UiThemeId } from '../engine/core/storageVersion'
import type { LocalizedString } from '../engine/core/I18nService'

const env: Record<string, unknown> =
  (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, unknown> }).env) ||
  (typeof process !== 'undefined' ? (process.env as Record<string, unknown>) : {})

const rawPrefix = typeof env.VITE_LS_PREFIX === 'string' ? env.VITE_LS_PREFIX.trim() : ''
const rawDefaultTheme =
  typeof env.VITE_DEFAULT_UI_THEME === 'string' ? env.VITE_DEFAULT_UI_THEME.trim() : ''

export const STORAGE_PREFIX = rawPrefix || 'reactive-3d-engine'

export interface CreditEntry {
  role: LocalizedString
  lines: LocalizedString[]
}

export interface LandingFeatureEntry {
  title: LocalizedString
  desc: LocalizedString
}

export const GAME_CONFIG = {
  /** Уникальный префикс для localStorage (чтобы сохранения разных игр не пересекались) */
  storageNamespace: STORAGE_PREFIX,

  /** Тема интерфейса по умолчанию при первом запуске */
  defaultTheme: (rawDefaultTheme as UiThemeId) || 'pixel',

  /** Ссылка на баннер экрана победы (если пусто — баннер скрывается) */
  victoryBannerUrl: '',

  /** Финальные титры кампании (HudModals.tsx) */
  credits: {
    badge: {
      ru: '★ КАМПАНИЯ ЗАВЕРШЕНА ★',
      en: '★ CAMPAIGN COMPLETED ★',
    } satisfies LocalizedString,
    title: {
      ru: 'REACTIVE 3D ENGINE: ХРОНИКИ «ЗЕНИТА»',
      en: 'REACTIVE 3D ENGINE: CHRONICLES OF ZENITH',
    } satisfies LocalizedString,
    entries: [
      {
        role: {
          ru: 'Идея, архитектура и геймдизайн',
          en: 'Concept, Architecture & Game Design',
        },
        lines: ['Den (pravosleva)'],
      },
      {
        role: {
          ru: 'Реактивное ядро и 3D-рендеринг',
          en: 'Reactive Core & 3D Rendering',
        },
        lines: ['@pravosleva/reactive-engine & Three.js'],
      },
      {
        role: {
          ru: 'Пройденные рубежи кампании',
          en: 'Campaign Sectors Cleared',
        },
        lines: [
          {
            ru: 'Неоновый мегаполис • Заброшенная ферма • Салун «Пыльный каньон»',
            en: 'Neon Metropolis • Haunted Farm • Dusty Canyon Saloon',
          },
          {
            ru: 'Экспресс «Аврора» • Пепельный Сайлент-Ридж • Станция «Зенит-9»',
            en: 'Aurora Express • Ashen Silent Ridge • Station Zenith-9',
          },
        ],
      },
      {
        role: {
          ru: 'Нейтрализованные угрозы',
          en: 'Threats Neutralized',
        },
        lines: [
          {
            ru: 'Командор Кейн • Полковник Вэнс • Палач с Пирамидой',
            en: 'Commander Kane • Colonel Vance • Pyramid Executioner',
          },
          {
            ru: 'Гидра-Архонт • Химера-Пиромант (Нулевой Инкубатор)',
            en: 'Hydra-Archon • Chimera Pyromancer (Zero Incubator)',
          },
        ],
      },
      {
        role: {
          ru: 'Особая благодарность',
          en: 'Special Thanks',
        },
        lines: [
          {
            ru: 'Всем испытателям и защитникам орбиты Земли',
            en: 'To all playtesters and defenders of Earth orbit',
          },
        ],
      },
    ] satisfies CreditEntry[],
    footer: {
      ru: 'СПАСИБО ЗА ИГРУ!',
      en: 'THANK YOU FOR PLAYING!',
    } satisfies LocalizedString,
  },

  /** Контент главной страницы промо-проекта (LandingPage) */
  landing: {
    badge: 'REACTIVE 3D ENGINE',
    description: {
      ru: 'Шутер от 1-го и 3-го лица на базе @pravosleva/reactive-engine и Three.js. Пройдите сюжетную кампанию, переключайте ретро и современные UI-темы или создавайте свои уровни.',
      en: 'First- and third-person WebGL shooter powered by @pravosleva/reactive-engine and Three.js. Play through the story campaign, switch retro & modern UI skins, or build your own levels.',
    } satisfies LocalizedString,
    features: [
      {
        title: { ru: '⚡ Zero-VDOM Ядро', en: '⚡ Zero-VDOM Core' },
        desc: {
          ru: 'Точечные обновления DOM и 60 FPS WebGL-цикл на сигналах без лишних аллокаций.',
          en: 'Surgical DOM updates and a 60 FPS WebGL loop powered by signals with zero allocations.',
        },
      },
      {
        title: { ru: '🎬 Декларативные сцены', en: '🎬 Declarative Scenes' },
        desc: {
          ru: 'Кат-сцены, управление камерой, слоумо, смена погоды, дня/ночи и музыки из JSON.',
          en: 'Cutscenes, camera focus, slow-mo, weather, day/night cycles, and audio driven by JSON.',
        },
      },
      {
        title: { ru: '🎨 25 UI-скинов на лету', en: '🎨 25 Live UI Themes' },
        desc: {
          ru: 'Мгновенная смена стиля: от Pixel и GNOME до DOOM (1993), Sin City и GTA: Vice City.',
          en: 'Instant theme switching: from Pixel and GNOME to DOOM (1993), Sin City, and GTA: Vice City.',
        },
      },
      {
        title: { ru: '🛠 Кампания и редактор', en: '🛠 Campaign & Editor' },
        desc: {
          ru: 'Сюжетные локации (мегаполис, ферма, салун, экспресс, орбита) + конструктор уровней.',
          en: 'Story sectors (metropolis, farm, saloon, express, orbit) + visual level builder.',
        },
      },
    ] satisfies LandingFeatureEntry[],
  }
} as const

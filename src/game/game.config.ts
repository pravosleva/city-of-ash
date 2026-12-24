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
  name: string
}

export const GAME_CONFIG = {
  /** Уникальный префикс для localStorage (чтобы сохранения разных игр не пересекались) */
  storageNamespace: STORAGE_PREFIX,

  /** Тема интерфейса по умолчанию при первом запуске */
  defaultTheme: rawDefaultTheme,

  /** Ссылка на баннер экрана победы (если пусто — баннер скрывается) */
  victoryBannerUrl: '',

  /** Титры игры */
  credits: [
    {
      role: { ru: 'Движок и архитектура', en: 'Engine & Architecture' },
      name: 'pravosleva',
    },
    {
      role: { ru: 'Сценарий и дизайн уровней', en: 'Story & Level Design' },
      name: 'Author Name',
    },
  ] satisfies CreditEntry[],
} as const

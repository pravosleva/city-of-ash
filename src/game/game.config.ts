import { type UiThemeId } from '../engine/core/storageVersion'
import type { LocalizedString } from '../engine/core/I18nService'

const rawPrefix =
  typeof import.meta.env.VITE_LS_PREFIX === 'string'
    ? import.meta.env.VITE_LS_PREFIX.trim()
    : ''

export const STORAGE_PREFIX = rawPrefix || 'reactive-3d-engine'

export interface CreditEntry {
  role: LocalizedString
  name: string
}

export const GAME_CONFIG = {
  /** Уникальный префикс для localStorage (чтобы сохранения разных игр не пересекались) */
  storageNamespace: STORAGE_PREFIX,

  /** Тема интерфейса по умолчанию при первом запуске */
  defaultTheme:
    ((import.meta.env.VITE_DEFAULT_UI_THEME as string | undefined)?.trim() as UiThemeId) ||
    'pixel',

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

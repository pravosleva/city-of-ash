import pkg from '../../../package.json'
import { GAME_CONFIG, STORAGE_PREFIX } from '../../game/game.config'

export const APP_VERSION = pkg.version
export const ENGINE_VERSION = '0.0.2-alpha.68'

function readEnv(key: string): string | undefined {
  const metaEnv =
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: Record<string, string | boolean | undefined> }).env
      : undefined
  const procEnv =
    typeof process !== 'undefined'
      ? (process.env as Record<string, string | undefined>)
      : undefined

  const raw = metaEnv?.[key] ?? procEnv?.[key]
  return raw !== undefined ? String(raw) : undefined
}

/** Формирует изолированный ключ localStorage с учётом VITE_LS_PREFIX */
export function getStorageKey(key: string): string {
  const cleanKey = key.replace(/^:+/, '')
  return `${STORAGE_PREFIX}:${cleanKey}`
}

export const makeStorageKey = getStorageKey

const STORAGE_APP_VERSION_KEY = getStorageKey('re_3d_app_version')

export function syncStorageWithAppVersion(): boolean {
  if (typeof localStorage === 'undefined') return false

  try {
    const savedVersion = localStorage.getItem(STORAGE_APP_VERSION_KEY)

    if (savedVersion !== APP_VERSION) {
      const prefixWithColon = `${STORAGE_PREFIX}:`
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(prefixWithColon) && key !== STORAGE_APP_VERSION_KEY) {
          localStorage.removeItem(key)
        }
      }
      localStorage.setItem(STORAGE_APP_VERSION_KEY, APP_VERSION)
      return true
    }
  } catch {
    // Игнорируем ошибки доступа к localStorage
  }

  return false
}

export const IS_DEBUG_MODE = readEnv('VITE_DEBUG_MODE_ENABLED') === '1'

const rawMultilingualFlag = readEnv('VITE_MULTILINGUAL_SUPPORT_ENABLED') ?? '0'
export const IS_MULTILINGUAL_ENABLED = rawMultilingualFlag.trim() === '1'

export type UiThemeId =
  | 'pixel'
  | 'gnome'
  | 'win95'
  | 'quake3'
  | 'doom'
  | 'gtasa'
  | 'neumorphism'
  | 'mui'
  | 'apple'
  | 'fluent'
  | 'breeze'
  | 'oneui'
  | 'flat'
  | 'glass'
  | 'brutal'
  | 'brutal-dark'
  | 'brutal-lime'
  | 'mts'
  | 'beeline'
  | 'tele2'
  | 'nfs'
  | 'comic'
  | 'noir'
  | 'spiderverse'
  | 'gtavc'

const ALL_KNOWN_THEMES: readonly UiThemeId[] = [
  'pixel',
  'gnome',
  'win95',
  'quake3',
  'doom',
  'gtasa',
  'neumorphism',
  'mui',
  'apple',
  'fluent',
  'breeze',
  'oneui',
  'flat',
  'glass',
  'brutal',
  'brutal-dark',
  'brutal-lime',
  'mts',
  'beeline',
  'tele2',
  'nfs',
  'comic',
  'noir',
  'spiderverse',
  'gtavc',
]

const rawThemesEnv = readEnv('VITE_UI_THEMES') ?? 'pixel'

export const ENABLED_UI_THEMES: readonly UiThemeId[] = (() => {
  const parsed = rawThemesEnv
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((id): id is UiThemeId => ALL_KNOWN_THEMES.includes(id as UiThemeId))
  return parsed.length > 0 ? Array.from(new Set(parsed)) : ['pixel']
})()

export const IS_THEME_SWITCHER_ENABLED = ENABLED_UI_THEMES.length > 1

// SOUND SETTINGS

export const AUDIO_PREVIEW_AMBIENT_URL = (readEnv('VITE_AUDIO_PREVIEW_AMBIENT_URL') ?? '').trim()

export const AUDIO_PREVIEW_SFX_URL = (readEnv('VITE_AUDIO_PREVIEW_SFX_URL') ?? '').trim()

export const IS_LANDING_FEATURES_ENABLED =
  (readEnv('VITE_LANDING_FEATURES_ENABLED') ?? '0').trim() === '1'

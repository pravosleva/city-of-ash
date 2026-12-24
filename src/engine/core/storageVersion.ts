import pkg from '../../../package.json'

export const APP_VERSION = pkg.version
import { GAME_CONFIG, STORAGE_PREFIX } from '../../game/game.config'

/** Формирует изолированный ключ localStorage с учётом VITE_LS_PREFIX */
export function getStorageKey(key: string): string {
  const cleanKey = key.replace(/^:+/, '')
  return `${STORAGE_PREFIX}:${cleanKey}`
}

const STORAGE_APP_VERSION_KEY = `${STORAGE_PREFIX}:re_3d_app_version`

export function syncStorageWithAppVersion(): boolean {
  if (typeof localStorage === 'undefined') return false

  try {
    const savedVersion = localStorage.getItem(STORAGE_APP_VERSION_KEY)

    if (savedVersion !== APP_VERSION) {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('re_3d_')) {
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

const metaEnv = (import.meta as { env?: Record<string, string | boolean | undefined> }).env

export const IS_DEBUG_MODE =
  (metaEnv?.VITE_DEBUG_MODE_ENABLED ?? process.env?.VITE_DEBUG_MODE_ENABLED) === '1'

const rawMultilingualFlag =
  (typeof import.meta !== 'undefined' ? import.meta.env?.VITE_MULTILINGUAL_SUPPORT_ENABLED : undefined) ??
  (typeof process !== 'undefined' ? process.env?.VITE_MULTILINGUAL_SUPPORT_ENABLED : undefined) ??
  '0'

export const IS_MULTILINGUAL_ENABLED = String(rawMultilingualFlag).trim() === '1'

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

const rawThemesEnv = String(
  (metaEnv?.VITE_UI_THEMES ?? process.env?.VITE_UI_THEMES ?? 'pixel')
)

export const ENABLED_UI_THEMES: readonly UiThemeId[] = (() => {
  const parsed = rawThemesEnv
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((id): id is UiThemeId => ALL_KNOWN_THEMES.includes(id as UiThemeId))
  return parsed.length > 0 ? Array.from(new Set(parsed)) : ['pixel']
})()

export const IS_THEME_SWITCHER_ENABLED = ENABLED_UI_THEMES.length > 1

// SOUND SETTINGS

export const AUDIO_PREVIEW_AMBIENT_URL = String(
  metaEnv?.VITE_AUDIO_PREVIEW_AMBIENT_URL ?? process.env?.VITE_AUDIO_PREVIEW_AMBIENT_URL ?? ''
).trim()

export const AUDIO_PREVIEW_SFX_URL = String(
  metaEnv?.VITE_AUDIO_PREVIEW_SFX_URL ?? process.env?.VITE_AUDIO_PREVIEW_SFX_URL ?? ''
).trim()

export function makeStorageKey(suffix: string): string {
  return `${GAME_CONFIG.storageNamespace}:${suffix}`
}
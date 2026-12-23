import pkg from '../../package.json'

export const APP_VERSION = pkg.version
const STORAGE_APP_VERSION_KEY = 're_3d_app_version'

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

export const IS_THEME_SWITCHER_ENABLED =
  String((import.meta as { env?: Record<string, unknown> }).env?.VITE_UI_THEME_SWITCHER_ENABLED ?? '0') === '1'

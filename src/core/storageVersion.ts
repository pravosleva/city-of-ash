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

export const IS_DEBUG_MODE = import.meta.env.VITE_DEBUG_MODE_ENABLED === '1'

import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { IS_THEME_SWITCHER_ENABLED } from './storageVersion'

export type UiThemeId = 'pixel' | 'gnome'

const STORAGE_THEME_KEY = 'reactive-3d-engine:ui_theme_v1'

const loadInitialTheme = (): UiThemeId => {
  if (!IS_THEME_SWITCHER_ENABLED) return 'pixel'
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY)
    if (saved === 'gnome' || saved === 'pixel') return saved
  } catch {}
  return 'pixel'
}

export class ThemeService extends BaseREServiceEnhanced {
  public readonly isEnabled = IS_THEME_SWITCHER_ENABLED
  public readonly theme = this.engine.signal<UiThemeId>(loadInitialTheme())

  public onInit(): void {
    this.engine.effect(() => {
      const current = this.theme.value
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-ui-theme', current)
      }
      if (this.isEnabled) {
        try {
          localStorage.setItem(STORAGE_THEME_KEY, current)
        } catch {}
      }
    })
  }

  public setTheme = (next: UiThemeId): void => {
    if (!this.isEnabled) return
    this.theme.value = next
  }

  public toggleTheme = (): void => {
    if (!this.isEnabled) return
    this.theme.value = this.theme.value === 'pixel' ? 'gnome' : 'pixel'
  }
}

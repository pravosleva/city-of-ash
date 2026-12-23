import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { ENABLED_UI_THEMES, IS_THEME_SWITCHER_ENABLED, type UiThemeId } from './storageVersion'
import type { UiKey } from './I18nService'

export interface UiThemeMeta {
  id: UiThemeId
  labelKey: UiKey
  loadCss: () => Promise<unknown>
}

export const UI_THEMES_REGISTRY: Record<UiThemeId, UiThemeMeta> = {
  pixel: {
    id: 'pixel',
    labelKey: 'about.system.themePixel',
    loadCss: () => import('../theme-pixel.css'),
  },
  gnome: {
    id: 'gnome',
    labelKey: 'about.system.themeGnome',
    loadCss: () => import('../theme-gnome.css'),
  },
  win95: {
    id: 'win95',
    labelKey: 'about.system.themeWin95',
    loadCss: () => import('../theme-win95.css'),
  },
}

const STORAGE_THEME_KEY = 'reactive-3d-engine:ui_theme_v1'

const loadInitialTheme = (): UiThemeId => {
  const defaultTheme = ENABLED_UI_THEMES[0] ?? 'pixel'
  if (!IS_THEME_SWITCHER_ENABLED) return defaultTheme
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY) as UiThemeId | null
    if (saved && ENABLED_UI_THEMES.includes(saved)) return saved
  } catch {}
  return defaultTheme
}

export class ThemeService extends BaseREServiceEnhanced {
  public readonly availableThemes = ENABLED_UI_THEMES.map((id) => UI_THEMES_REGISTRY[id])
  public readonly isEnabled = IS_THEME_SWITCHER_ENABLED
  public readonly theme = this.engine.signal<UiThemeId>(loadInitialTheme())

  public async applyThemeCss(id: UiThemeId): Promise<void> {
    await UI_THEMES_REGISTRY[id]?.loadCss()
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-ui-theme', id)
    }
  }

  public onInit(): void {
    this.engine.effect(() => {
      const current = this.theme.value
      void this.applyThemeCss(current)
      if (this.isEnabled) {
        try {
          localStorage.setItem(STORAGE_THEME_KEY, current)
        } catch {}
      }
    })
  }

  public setTheme = (next: UiThemeId): void => {
    if (!ENABLED_UI_THEMES.includes(next)) return
    this.theme.value = next
  }
}

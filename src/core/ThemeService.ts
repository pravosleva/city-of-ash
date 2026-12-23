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
  quake3: {
    id: 'quake3',
    labelKey: 'about.system.themeQuake3',
    loadCss: () => import('../theme-quake3.css'),
  },
  doom: {
    id: 'doom',
    labelKey: 'about.system.themeDoom',
    loadCss: () => import('../theme-doom.css'),
  },
  gtasa: {
    id: 'gtasa',
    labelKey: 'about.system.themeGtaSa',
    loadCss: () => import('../theme-gtasa.css'),
  },
  neumorphism: {
    id: 'neumorphism',
    labelKey: 'about.system.themeNeumorphism',
    loadCss: () => import('../theme-neumorphism.css'),
  },
  mui: {
    id: 'mui',
    labelKey: 'about.system.themeMui',
    loadCss: () => import('../theme-mui.css'),
  },
  apple: {
    id: 'apple',
    labelKey: 'about.system.themeApple',
    loadCss: () => import('../theme-apple.css'),
  },
  fluent: {
    id: 'fluent',
    labelKey: 'about.system.themeFluent',
    loadCss: () => import('../theme-fluent.css'),
  },
  breeze: {
    id: 'breeze',
    labelKey: 'about.system.themeBreeze',
    loadCss: () => import('../theme-breeze.css'),
  },
  oneui: {
    id: 'oneui',
    labelKey: 'about.system.themeOneUi',
    loadCss: () => import('../theme-oneui.css'),
  },
  flat: {
    id: 'flat',
    labelKey: 'about.system.themeFlat',
    loadCss: () => import('../theme-flat.css'),
  },
  glass: {
    id: 'glass',
    labelKey: 'about.system.themeGlass',
    loadCss: () => import('../theme-glass.css'),
  },
  brutal: {
    id: 'brutal',
    labelKey: 'about.system.themeBrutal',
    loadCss: () => import('../theme-brutal.css'),
  },
  'brutal-dark': {
    id: 'brutal-dark',
    labelKey: 'about.system.themeBrutalDark',
    loadCss: () => import('../theme-brutal-dark.css'),
  },
  'brutal-lime': {
    id: 'brutal-lime',
    labelKey: 'about.system.themeBrutalLime',
    loadCss: () => import('../theme-brutal-lime.css'),
  },
  mts: {
    id: 'mts',
    labelKey: 'about.system.themeMts',
    loadCss: () => import('../theme-mts.css'),
  },
  beeline: {
    id: 'beeline',
    labelKey: 'about.system.themeBeeline',
    loadCss: () => import('../theme-beeline.css'),
  },
  tele2: {
    id: 'tele2',
    labelKey: 'about.system.themeTele2',
    loadCss: () => import('../theme-tele2.css'),
  },
  nfs: {
    id: 'nfs',
    labelKey: 'about.system.themeNfs',
    loadCss: () => import('../theme-nfs.css'),
  },
  comic: {
    id: 'comic',
    labelKey: 'about.system.themeComic',
    loadCss: () => import('../theme-comic.css'),
  },
  noir: {
    id: 'noir',
    labelKey: 'about.system.themeNoir',
    loadCss: () => import('../theme-noir.css'),
  },
  spiderverse: {
    id: 'spiderverse',
    labelKey: 'about.system.themeSpiderverse',
    loadCss: () => import('../theme-spiderverse.css'),
  },
  gtavc: {
    id: 'gtavc',
    labelKey: 'about.system.themeGtavc',
    loadCss: () => import('../theme-gtavc.css'),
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

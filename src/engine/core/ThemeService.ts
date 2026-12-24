import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import type { UiKey } from './I18nService'
import { GAME_CONFIG } from '../../game/game.config'
import {
  ENABLED_UI_THEMES,
  IS_THEME_SWITCHER_ENABLED,
  getStorageKey,
  type UiThemeId,
} from './storageVersion'

const STORAGE_THEME_KEY = getStorageKey('ui_theme_v1')

export interface UiThemeMeta {
  id: UiThemeId
  labelKey: UiKey
  loadCss: () => Promise<unknown>
}

export const UI_THEMES_REGISTRY: Record<UiThemeId, UiThemeMeta> = {
  pixel: {
    id: 'pixel',
    labelKey: 'about.system.themePixel',
    loadCss: () => import('../themes/theme-pixel.css'),
  },
  gnome: {
    id: 'gnome',
    labelKey: 'about.system.themeGnome',
    loadCss: () => import('../themes/theme-gnome.css'),
  },
  win95: {
    id: 'win95',
    labelKey: 'about.system.themeWin95',
    loadCss: () => import('../themes/theme-win95.css'),
  },
  quake3: {
    id: 'quake3',
    labelKey: 'about.system.themeQuake3',
    loadCss: () => import('../themes/theme-quake3.css'),
  },
  doom: {
    id: 'doom',
    labelKey: 'about.system.themeDoom',
    loadCss: () => import('../themes/theme-doom.css'),
  },
  gtasa: {
    id: 'gtasa',
    labelKey: 'about.system.themeGtaSa',
    loadCss: () => import('../themes/theme-gtasa.css'),
  },
  neumorphism: {
    id: 'neumorphism',
    labelKey: 'about.system.themeNeumorphism',
    loadCss: () => import('../themes/theme-neumorphism.css'),
  },
  mui: {
    id: 'mui',
    labelKey: 'about.system.themeMui',
    loadCss: () => import('../themes/theme-mui.css'),
  },
  apple: {
    id: 'apple',
    labelKey: 'about.system.themeApple',
    loadCss: () => import('../themes/theme-apple.css'),
  },
  fluent: {
    id: 'fluent',
    labelKey: 'about.system.themeFluent',
    loadCss: () => import('../themes/theme-fluent.css'),
  },
  breeze: {
    id: 'breeze',
    labelKey: 'about.system.themeBreeze',
    loadCss: () => import('../themes/theme-breeze.css'),
  },
  oneui: {
    id: 'oneui',
    labelKey: 'about.system.themeOneUi',
    loadCss: () => import('../themes/theme-oneui.css'),
  },
  flat: {
    id: 'flat',
    labelKey: 'about.system.themeFlat',
    loadCss: () => import('../themes/theme-flat.css'),
  },
  glass: {
    id: 'glass',
    labelKey: 'about.system.themeGlass',
    loadCss: () => import('../themes/theme-glass.css'),
  },
  brutal: {
    id: 'brutal',
    labelKey: 'about.system.themeBrutal',
    loadCss: () => import('../themes/theme-brutal.css'),
  },
  'brutal-dark': {
    id: 'brutal-dark',
    labelKey: 'about.system.themeBrutalDark',
    loadCss: () => import('../themes/theme-brutal-dark.css'),
  },
  'brutal-lime': {
    id: 'brutal-lime',
    labelKey: 'about.system.themeBrutalLime',
    loadCss: () => import('../themes/theme-brutal-lime.css'),
  },
  mts: {
    id: 'mts',
    labelKey: 'about.system.themeMts',
    loadCss: () => import('../themes/theme-mts.css'),
  },
  beeline: {
    id: 'beeline',
    labelKey: 'about.system.themeBeeline',
    loadCss: () => import('../themes/theme-beeline.css'),
  },
  tele2: {
    id: 'tele2',
    labelKey: 'about.system.themeTele2',
    loadCss: () => import('../themes/theme-tele2.css'),
  },
  nfs: {
    id: 'nfs',
    labelKey: 'about.system.themeNfs',
    loadCss: () => import('../themes/theme-nfs.css'),
  },
  comic: {
    id: 'comic',
    labelKey: 'about.system.themeComic',
    loadCss: () => import('../themes/theme-comic.css'),
  },
  noir: {
    id: 'noir',
    labelKey: 'about.system.themeNoir',
    loadCss: () => import('../themes/theme-noir.css'),
  },
  spiderverse: {
    id: 'spiderverse',
    labelKey: 'about.system.themeSpiderverse',
    loadCss: () => import('../themes/theme-spiderverse.css'),
  },
  gtavc: {
    id: 'gtavc',
    labelKey: 'about.system.themeGtavc',
    loadCss: () => import('../themes/theme-gtavc.css'),
  },
}

const resolveDefaultTheme = (): UiThemeId => {
  if (ENABLED_UI_THEMES.includes(GAME_CONFIG.defaultTheme)) {
    return GAME_CONFIG.defaultTheme
  }
  return ENABLED_UI_THEMES[0] ?? 'pixel'
}

const loadInitialTheme = (): UiThemeId => {
  const defaultTheme = resolveDefaultTheme()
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
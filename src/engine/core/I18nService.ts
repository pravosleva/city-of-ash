import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { getGameTitle } from './appConfig'
import { GAME_CONFIG } from '../../game/game.config'
import { GAME_LOCALE_OVERRIDES } from '../../game/locale.overrides'
import { IS_MULTILINGUAL_ENABLED, getStorageKey } from './storageVersion'

const STORAGE_KEY = getStorageKey('locale')

export type Locale = 'ru' | 'en'
export type LocalizedString = string | { ru: string; en?: string }

export const UI_DICT = {
  ru: {
    'menu.play': 'Начать миссию',
    'menu.resume': 'Продолжить бой',
    'menu.about': 'О проекте',
    'menu.logs': 'Логи',
    'about.badge': 'О ПРОЕКТЕ',
    'about.backMenu': 'В меню',
    'about.backFull': 'Вернуться в главное меню',
    'about.tab.overview': 'Обзор',
    'about.tab.stack': 'Архитектура',
    'about.tab.controls': 'Управление',
    'about.overview.text':
      'Интерактивный 3D-движок и сюжетный шутер от первого и третьего лица на базе **@pravosleva/reactive-engine** и **Three.js**. ИИ противников, смена погоды, музыка и события миссий управляются декларативными сценариями.',
    'about.stack.item1': '**Zero-VDOM JSX** и DI-контейнер на `@pravosleva/reactive-engine`',
    'about.stack.item2': '**Three.js** с zero-allocation циклом симуляции и 2x радаром',
    'about.stack.item3': 'Встроенный **hash-роутер** и конструктор миссий с экспортом в JSON',
    'about.controls.moveKey': 'WASD / Стик',
    'about.controls.moveLabel': 'Движение',
    'about.controls.fireKey': 'ЛКМ / Огонь',
    'about.controls.fireLabel': 'Стрельба',
    'about.controls.interactKey': 'E',
    'about.controls.interactLabel': 'Терминалы / шлюзы',
    'about.controls.cameraKey': 'V / H',
    'about.controls.cameraLabel': 'Камера / оружие',
    'about.controls.objectiveKey': 'Tab / J',
    'about.controls.objectiveLabel': 'Текущая задача',
    'about.controls.pauseKey': 'Esc',
    'about.controls.pauseLabel': 'Пауза',
    'hud.objective': 'ТЕКУЩАЯ ЗАДАЧА',
    'hud.understood': 'Понятно',
    'hud.pause': 'Игра на паузе',
    'hud.fire': 'ОГОНЬ',
    'about.tab.system': 'Система',
    'about.system.version': 'Версия сборки',
    'about.system.mode': 'Режим работы',
    'about.system.modeDebug': 'DEBUG',
    'about.system.modeProd': 'Стандартный (кампания)',
    'about.system.pwa': 'Установка PWA',
    'about.system.pwaInstalled': 'Установлено как приложение',
    'about.system.pwaBrowser': 'Запущено в браузере',
    'about.system.openLogs': 'Открыть журнал событий',
    'about.system.engineVersion': 'Версия движка',

    'about.system.theme': 'Тема интерфейса',
    'about.system.themePixel': 'Pixel (Material You)',
    'about.system.themeGnome': 'GNOME (Libadwaita)',
    'about.system.themeWin95': 'Windows 95',
    'about.system.themeQuake3': 'Quake III Arena',
    'about.system.themeDoom': 'DOOM (1993)',
    'about.system.themeGtavc': 'GTA: Vice City',
    'about.system.themeGtaSa': 'GTA: San Andreas',
    'about.system.themeNeumorphism': 'Neumorphism',
    'about.system.themeMui': 'Material UI',
    'about.system.themeApple': 'Apple HIG (macOS)',
    'about.system.themeFluent': 'Fluent (Windows 11)',
    'about.system.themeBreeze': 'KDE Breeze',
    'about.system.themeOneUi': 'Samsung One UI',
    'about.system.themeFlat': 'Flat Design',
    'about.system.themeGlass': 'Glassmorphism',
    'about.system.themeBrutal': 'Neobrutalism',
    'about.system.themeBrutalDark': 'Neobrutalism Dark',
    'about.system.themeBrutalLime': 'Neobrutalism Lime',
    'about.system.themeMts': 'МТС (MTS Red)',
    'about.system.themeBeeline': 'Билайн (Beeline)',
    'about.system.themeTele2': 'Tele2 (Другие правила)',
    'about.system.themeNfs': 'Need for Speed',
    'about.system.themeComic': 'Комикс (Pop-Art)',
    'about.system.themeNoir': 'Нуар (Sin City)',
    'about.system.themeSpiderverse': 'Spider-Verse (Кибер-комикс)',
  },
  en: {
    'menu.play': 'Start Mission',
    'menu.resume': 'Resume Battle',
    'menu.about': 'About',
    'menu.logs': 'Logs',
    'about.badge': 'ABOUT',
    'about.backMenu': 'Menu',
    'about.backFull': 'Back to Main Menu',
    'about.tab.overview': 'Overview',
    'about.tab.stack': 'Architecture',
    'about.tab.controls': 'Controls',
    'about.overview.text':
      'Interactive 3D engine and first/third-person shooter built on **@pravosleva/reactive-engine** and **Three.js**. Enemy AI, weather transitions, music themes, and mission events are driven by declarative scenarios.',
    'about.stack.item1': '**Zero-VDOM JSX** and DI container powered by `@pravosleva/reactive-engine`',
    'about.stack.item2': '**Three.js** with a zero-allocation simulation loop and 2x radar',
    'about.stack.item3': 'Built-in **hash router** and mission editor with JSON export',
    'about.controls.moveKey': 'WASD / Stick',
    'about.controls.moveLabel': 'Move',
    'about.controls.fireKey': 'LMB / Fire',
    'about.controls.fireLabel': 'Fire',
    'about.controls.interactKey': 'E',
    'about.controls.interactLabel': 'Terminals / gates',
    'about.controls.cameraKey': 'V / H',
    'about.controls.cameraLabel': 'Camera / weapon',
    'about.controls.objectiveKey': 'Tab / J',
    'about.controls.objectiveLabel': 'Current objective',
    'about.controls.pauseKey': 'Esc',
    'about.controls.pauseLabel': 'Pause',
    'hud.objective': 'CURRENT OBJECTIVE',
    'hud.understood': 'Got it',
    'hud.pause': 'Game Paused',
    'hud.fire': 'FIRE',
    'about.tab.system': 'System',
    'about.system.version': 'Build version',
    'about.system.mode': 'Build mode',
    'about.system.modeDebug': 'DEBUG',
    'about.system.modeProd': 'Standard (campaign)',
    'about.system.pwa': 'PWA status',
    'about.system.pwaInstalled': 'Installed as app',
    'about.system.pwaBrowser': 'Running in browser',
    'about.system.openLogs': 'Open event log',
    'about.system.engineVersion': 'Engine version',

    'about.system.theme': 'UI Theme',
    'about.system.themePixel': 'Pixel (Material You)',
    'about.system.themeGnome': 'GNOME (Libadwaita)',
    'about.system.themeWin95': 'Windows 95',
    'about.system.themeQuake3': 'Quake III Arena',
    'about.system.themeDoom': 'DOOM (1993)',
    'about.system.themeGtavc': 'GTA: Vice City',
    'about.system.themeGtaSa': 'GTA: San Andreas',
    'about.system.themeNeumorphism': 'Neumorphism',
    'about.system.themeMui': 'Material UI',
    'about.system.themeApple': 'Apple HIG (macOS)',
    'about.system.themeFluent': 'Fluent (Windows 11)',
    'about.system.themeBreeze': 'KDE Breeze',
    'about.system.themeOneUi': 'Samsung One UI',
    'about.system.themeFlat': 'Flat Design',
    'about.system.themeGlass': 'Glassmorphism',
    'about.system.themeBrutal': 'Neobrutalism',
    'about.system.themeBrutalDark': 'Neobrutalism Dark',
    'about.system.themeBrutalLime': 'Neobrutalism Lime',
    'about.system.themeMts': 'MTS Red',
    'about.system.themeBeeline': 'Beeline',
    'about.system.themeTele2': 'Tele2',
    'about.system.themeNfs': 'Need for Speed',
    'about.system.themeComic': 'Comic (Pop-Art)',
    'about.system.themeNoir': 'Dark Noir (Sin City)',
    'about.system.themeSpiderverse': 'Cyber-Comic (Spider-Verse)',
  },
} as const

export type UiKey = keyof typeof UI_DICT.ru

export class I18nService extends BaseREServiceEnhanced {
  public readonly isEnabled = IS_MULTILINGUAL_ENABLED
  public readonly locale = this.engine.signal<Locale>(this.loadInitialLocale())

  constructor(...args: ConstructorParameters<typeof BaseREServiceEnhanced>) {
    super(...args)
    if (typeof document !== 'undefined') {
      document.title = getGameTitle(this.locale.value)
    }
  }

  private loadInitialLocale(): Locale {
    if (!this.isEnabled) return 'ru'
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === 'ru' || saved === 'en') return saved
    } catch {}
    if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('ru')) {
      return 'ru'
    }
    return 'en'
  }

  public setLocale(next: Locale): void {
    if (!this.isEnabled) return
    if (this.locale.value === next) return
    this.locale.value = next
    if (typeof document !== 'undefined') {
      document.title = getGameTitle(next)
    }
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {}
  }

  public toggleLocale(): void {
    this.setLocale(this.locale.value === 'ru' ? 'en' : 'ru')
  }

  public t(key: UiKey): string {
    const lang = this.isEnabled ? this.locale.value : 'ru'
    return (
      GAME_LOCALE_OVERRIDES[lang]?.[key] ??
      UI_DICT[lang][key] ??
      GAME_LOCALE_OVERRIDES.ru?.[key] ??
      UI_DICT.ru[key]
    )
  }

  /** Поддерживает как обычную string, так и { ru, en } внутри сценариев миссий */
  public text(value: LocalizedString | undefined | null, fallback = ''): string {
    if (!value) return fallback
    if (typeof value === 'string') return value
    const lang = this.isEnabled ? this.locale.value : 'ru'
    return value[lang] ?? value.ru ?? fallback
  }
}

export interface RichTextDomFactory {
  createTextNode: (text: string) => Node
  createElement: (tagName: 'strong' | 'code') => HTMLElement
}

export function renderRichText(
  text: string,
  factory: RichTextDomFactory | undefined = typeof document !== 'undefined' ? document : undefined
): Node[] {
  if (!factory) return []

  const nodes: Node[] = []
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(factory.createTextNode(text.slice(lastIndex, match.index)))
    }

    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      const strong = factory.createElement('strong')
      strong.textContent = token.slice(2, -2)
      nodes.push(strong)
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const code = factory.createElement('code')
      code.textContent = token.slice(1, -1)
      nodes.push(code)
    }

    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < text.length) {
  nodes.push(factory.createTextNode(text.slice(lastIndex)))
  }
  return nodes
}
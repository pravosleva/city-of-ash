import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { IS_MULTILINGUAL_ENABLED } from './storageVersion'

export type Locale = 'ru' | 'en'
export type LocalizedString = string | { ru: string; en?: string }

const STORAGE_KEY = 'reactive-3d-engine:locale'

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
    'hud.objective': 'ТЕКУЩАЯ ЗАДАЧА',
    'hud.understood': 'Понятно',
    'hud.pause': 'Игра на паузе',
    'hud.fire': 'ОГОНЬ',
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
      'Interactive 3D engine and first/third-person shooter built on @pravosleva/reactive-engine and Three.js. Enemy AI, weather transitions, music themes, and mission events are driven by declarative scenarios.',
    'hud.objective': 'CURRENT OBJECTIVE',
    'hud.understood': 'Got it',
    'hud.pause': 'Game Paused',
    'hud.fire': 'FIRE',
  },
} as const

export type UiKey = keyof typeof UI_DICT.ru

export class I18nService extends BaseREServiceEnhanced {
  public readonly isEnabled = IS_MULTILINGUAL_ENABLED
  public readonly locale = this.engine.signal<Locale>(this.loadInitialLocale())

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
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {}
  }

  public toggleLocale(): void {
    this.setLocale(this.locale.value === 'ru' ? 'en' : 'ru')
  }

  public t(key: UiKey): string {
    const lang = this.isEnabled ? this.locale.value : 'ru'
    return UI_DICT[lang][key] ?? UI_DICT.ru[key]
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

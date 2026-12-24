import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { I18nService } from './I18nService'

describe('I18nService — локализация интерфейса, миссий и хранение в localStorage', () => {
  const store = new Map<string, string>()

  beforeEach(() => {
    store.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    })
  })

  it('переключает язык, сохраняет выбор в localStorage и резолвит LocalizedString', () => {
    const engine = new ReactiveEngine()
    const i18n = engine.inject(I18nService)

    if (!i18n.isEnabled) return

    i18n.setLocale('en')
    expect(i18n.locale.value).toBe('en')
    expect(store.get('reactive-3d-engine:locale')).toBe('en')
    expect(i18n.t('menu.about')).toBe('About')
    expect(i18n.text({ ru: 'Миссия 1', en: 'Mission 1' })).toBe('Mission 1')
    expect(i18n.text('Обычная строка')).toBe('Обычная строка')

    i18n.toggleLocale()
    expect(i18n.locale.value).toBe('ru')
    expect(i18n.t('menu.about')).toBe('О проекте')
  })
})

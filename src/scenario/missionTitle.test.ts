import { describe, it, expect } from 'vitest'
import { parseMissionTitle, formatCleanMissionTitle } from './missionTitle'
import { ALL_BUILT_IN_MISSIONS } from './ScenarioEditorService'

describe('parseMissionTitle & formatCleanMissionTitle', () => {
  it('извлекает PRIMARY и SECONDARY из строки с явными тегами', () => {
    const res = parseMissionTitle('[PRIMARY=Миссия 7B: Вечерний мегаполис][SECONDARY=Обзор]')
    expect(res).toEqual({
      main: 'Миссия 7B: Вечерний мегаполис',
      sub: 'Обзор',
    })
  })

  it('корректно обрабатывает строку только с тегом PRIMARY без SECONDARY', () => {
    const res = parseMissionTitle('[PRIMARY=Миссия 8: Неоновые небоскрёбы]')
    expect(res).toEqual({
      main: 'Миссия 8: Неоновые небоскрёбы',
      sub: null,
    })
  })

  it('поддерживает обратную совместимость для заголовков со скобками и без тегов', () => {
    expect(parseMissionTitle('Миссия 10: Станция «Зенит-9» (Биолаборатория)')).toEqual({
      main: 'Миссия 10: Станция «Зенит-9»',
      sub: 'Биолаборатория',
    })

    expect(parseMissionTitle('Тренировочный полигон')).toEqual({
      main: 'Тренировочный полигон',
      sub: null,
    })
  })

  it('очищает теги для отображения на экране победы и в заголовках HUD', () => {
    expect(
      formatCleanMissionTitle('[PRIMARY=Миссия 9A: Экспресс «Аврора»][SECONDARY=Дело в вагоне-ресторане]')
    ).toBe('Миссия 9A: Экспресс «Аврора» (Дело в вагоне-ресторане)')

    expect(formatCleanMissionTitle('[PRIMARY=Миссия 7: Протокол «Титан»]')).toBe(
      'Миссия 7: Протокол «Титан»'
    )
  })

  it('успешно парсит заголовки всех встроенных миссий без пустого main', () => {
    for (const mission of ALL_BUILT_IN_MISSIONS) {
      const parsed = parseMissionTitle(mission.title)
      expect(parsed.main.length).toBeGreaterThan(0)
      expect(parsed.main).not.toContain('[PRIMARY=')
      expect(parsed.main).not.toContain('[SECONDARY=')
    }
  })
})

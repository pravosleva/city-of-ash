import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { ScenarioEditorService } from './ScenarioEditorService'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key)
    },
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

describe('ScenarioEditorService — префабы и конструктор триггеров', () => {
  let engine: ReactiveEngine
  let editor: ScenarioEditorService

  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage())
    engine = new ReactiveEngine()
    editor = engine.inject(ScenarioEditorService)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('addTerminal создаёт сущность с prefab="terminal" и флагами hackable / interactable', () => {
    const beforeCount = editor.draft.value.entities.length
    editor.addTerminal()

    expect(editor.draft.value.entities.length).toBe(beforeCount + 1)
    const created = editor.draft.value.entities.at(-1)!
    expect(created.kind).toBe('door')
    expect(created.prefab).toBe('terminal')
    expect(created.meta?.hackable).toBe(true)
    expect(created.meta?.interactable).toBe(true)
    expect(editor.isDraftModified.value).toBe(true)
  })

  it('updateEntityPrefab при выборе "terminal" автоматически настраивает метаданные взлома', () => {
    editor.addEntity()
    const target = editor.draft.value.entities.at(-1)!

    editor.updateEntityPrefab(target.id, 'terminal')

    const updated = editor.draft.value.entities.find((e) => e.id === target.id)!
    expect(updated.prefab).toBe('terminal')
    expect(updated.kind).toBe('door')
    expect(updated.meta?.hackable).toBe(true)
  })

  it('позволяет добавлять, изменять и удалять условия (conditions) и действия (actions) в правиле', () => {
    editor.addTerminal()
    const terminal = editor.draft.value.entities.at(-1)!

    editor.addRule()
    const rule = editor.draft.value.rules.at(-1)!
    const initialCondId = rule.conditions![0].id

    // Меняем условие на проверку взлома терминала
    editor.updateCondition(rule.id, initialCondId, {
      source: 'entity.state',
      targetId: terminal.id,
      operator: 'eq',
      value: 'hacked',
    })

    // Добавляем второе условие
    editor.addConditionToRule(rule.id)
    expect(editor.draft.value.rules.find((r) => r.id === rule.id)!.conditions!.length).toBe(2)

    // Заменяем действие на completeMission
    const initialActId = rule.actions![0].id
    editor.replaceAction(rule.id, initialActId, {
      id: initialActId,
      type: 'completeMission',
    })

    const finalRule = editor.draft.value.rules.find((r) => r.id === rule.id)!
    expect(finalRule.conditions![0]).toMatchObject({
      source: 'entity.state',
      targetId: terminal.id,
      value: 'hacked',
    })
    expect(finalRule.actions![0].type).toBe('completeMission')

    // Удаляем добавленное условие и действие
    editor.removeCondition(rule.id, finalRule.conditions![1].id)
    editor.removeAction(rule.id, initialActId)

    const cleanedRule = editor.draft.value.rules.find((r) => r.id === rule.id)!
    expect(cleanedRule.conditions!.length).toBe(1)
    expect(cleanedRule.actions!.length).toBe(0)
  })
})

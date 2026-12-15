import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import type { EntitySpec } from '../core/WorldService'
import {
  ScenarioService,
  type ScenarioAction,
  type ScenarioCondition,
  type ScenarioDefinition,
  type ScenarioRule,
} from './ScenarioService'
import { DEMO_MISSION } from '../scenarios/demo-mission'
import { MISSION_2 } from '../scenarios/mission-2'
import { MISSION_3 } from '../scenarios/mission-3'

const STORAGE_SCENARIOS_KEY = 're_3d_custom_scenarios_v1'
const STORAGE_ACTIVE_DRAFT_KEY = 're_3d_active_draft_v1'

export const BUILT_IN_MISSIONS: ScenarioDefinition[] = [
  DEMO_MISSION,
  MISSION_2,
  MISSION_3,
]


// const DEFAULT_EDITABLE_MISSION: ScenarioDefinition = {
//   id: 'custom-mission-1',
//   title: 'Сектор 7: Прорыв периметра',
//   initialObjective: 'Подойдите к турели (WASD) и нейтрализуйте её (клавиша E)',
//   entities: [
//     { id: 'player', kind: 'player', position: { x: 0, y: 0, z: 6 }, hp: 100, color: 0x38bdf8 },
//     {
//       id: 'turret-alpha',
//       kind: 'enemy',
//       position: { x: 0, y: 0, z: 0 },
//       hp: 60,
//       size: { x: 1.4, y: 1.6, z: 1.4 },
//       color: 0xf43f5e,
//     },
//     {
//       id: 'sector-gate',
//       kind: 'door',
//       position: { x: 0, y: 0, z: -5 },
//       size: { x: 4.5, y: 2.8, z: 0.6 },
//       color: 0xf59e0b,
//     },
//     {
//       id: 'core-zone',
//       kind: 'trigger',
//       position: { x: 0, y: 0, z: -10 },
//       size: { x: 5, y: 0.2, z: 5 },
//       color: 0x10b981,
//       meta: { zoneName: 'reactor-core' },
//     },
//   ],
//   rules: [
//     {
//       id: 'rule-open-gate',
//       name: 'Открыть шлюз после уничтожения турели',
//       once: true,
//       logic: 'AND',
//       conditions: [
//         { id: 'c1', source: 'entity.isAlive', targetId: 'turret-alpha', operator: 'eq', value: false },
//       ],
//       actions: [
//         { id: 'a1', type: 'showDialog', speaker: 'Командный центр', text: 'Турель подавлена! Открываем шлюз...' },
//         { id: 'a2', type: 'wait', ms: 1000 },
//         { id: 'a3', type: 'setEntityState', targetId: 'sector-gate', state: 'open' },
//         { id: 'a4', type: 'setObjective', text: 'Пройдите в зелёную зону реактора' },
//         { id: 'a5', type: 'wait', ms: 2000 },
//         { id: 'a6', type: 'clearDialog' },
//       ],
//     },
//     {
//       id: 'rule-win',
//       name: 'Победа при входе в реактор',
//       once: true,
//       logic: 'AND',
//       conditions: [
//         { id: 'c2', source: 'entity.state', targetId: 'sector-gate', operator: 'eq', value: 'open' },
//         { id: 'c3', source: 'playerZone', operator: 'eq', value: 'reactor-core' },
//       ],
//       actions: [
//         { id: 'a7', type: 'setObjective', text: 'Миссия выполнена! Сектор зачищен.' },
//         { id: 'a8', type: 'showDialog', speaker: 'Командный центр', text: 'Отличная работа!' },
//       ],
//     },
//     {
//       id: 'player-defeated',
//       name: 'Поражение при гибели игрока',
//       once: true,
//       logic: 'AND',
//       conditions: [
//         { id: 'cond-player-dead', source: 'entity.isAlive', targetId: 'player', operator: 'eq', value: false },
//       ],
//       actions: [
//         { id: 'act-fail-obj', type: 'setObjective', text: 'Миссия провалена: оперативник погиб' },
//         { id: 'act-fail-dlg', type: 'showDialog', speaker: 'Система', text: 'Критическое повреждение скафандра. Нажмите «Рестарт» для повторной попытки.' },
//       ],
//     },
//   ],
// }

export class ScenarioEditorService extends BaseREServiceEnhanced {
  private readonly scenarios = this.engine.inject(ScenarioService)

  public readonly isOpen = this.engine.signal(false)
  public readonly activeTab = this.engine.signal<'visual' | 'json' | 'library'>('visual')

  public readonly savedScenarios = this.engine.signal<ScenarioDefinition[]>(
    this.loadSavedList()
  )
  public readonly draft = this.engine.signal<ScenarioDefinition>(
    this.loadInitialDraft()
  )
  public readonly jsonText = this.engine.signal(
    JSON.stringify(this.draft.value, null, 2)
  )
  public readonly jsonError = this.engine.signal<string | null>(null)
  public readonly saveNotice = this.engine.signal<string | null>(null)

  public selectMissionById = (id: string): void => {
    const builtIn = BUILT_IN_MISSIONS.find((m) => m.id === id)
    if (builtIn) {
      this.syncJsonFromDraft(structuredClone(builtIn))
      return
    }
    const saved = this.savedScenarios.value.find((m) => m.id === id)
    if (saved) {
      this.syncJsonFromDraft(structuredClone(saved))
    }
  }

  public onInit(): void {
    // Автосохранение текущего черновика и библиотеки в localStorage
    this.engine.effect(() => {
      try {
        localStorage.setItem(STORAGE_ACTIVE_DRAFT_KEY, JSON.stringify(this.draft.value))
      } catch {
        // Игнорируем переполнение квоты storage
      }
    })

    this.engine.effect(() => {
      try {
        localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(this.savedScenarios.value))
      } catch {
        // Игнорируем переполнение квоты storage
      }
    })
  }

  private loadInitialDraft(): ScenarioDefinition {
    try {
      const raw = localStorage.getItem(STORAGE_ACTIVE_DRAFT_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as ScenarioDefinition
        if (parsed && typeof parsed.id === 'string' && Array.isArray(parsed.entities) && Array.isArray(parsed.rules)) {
          return parsed
        }
      }
    } catch {
      // Игнорируем повреждённый JSON
    }
    return structuredClone(DEMO_MISSION)
  }

  private loadSavedList(): ScenarioDefinition[] {
    try {
      const raw = localStorage.getItem(STORAGE_SCENARIOS_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }

  public toggleOpen = (): void => {
    this.isOpen.value = !this.isOpen.value
  }

  private syncJsonFromDraft(next: ScenarioDefinition): void {
    this.draft.value = next
    this.jsonText.value = JSON.stringify(next, null, 2)
    this.jsonError.value = null
  }

  public updateTitle = (title: string): void => {
    this.syncJsonFromDraft({ ...this.draft.value, title })
  }

  public updateInitialObjective = (initialObjective: string): void => {
    this.syncJsonFromDraft({ ...this.draft.value, initialObjective })
  }

  public addEntity = (): void => {
    const idx = this.draft.value.entities.length + 1
    const newEntity: EntitySpec = {
      id: `enemy-${idx}`,
      kind: 'enemy',
      position: { x: (idx % 3) * 3 - 3, y: 0, z: -2 },
      hp: 40,
      size: { x: 1.2, y: 1.4, z: 1.2 },
      color: 0xe11d48,
    }
    this.syncJsonFromDraft({
      ...this.draft.value,
      entities: [...this.draft.value.entities, newEntity],
    })
  }

  public removeEntity = (id: string): void => {
    if (id === 'player') return
    this.syncJsonFromDraft({
      ...this.draft.value,
      entities: this.draft.value.entities.filter((e) => e.id !== id),
    })
  }

  public updateEntityCoord = (id: string, axis: 'x' | 'z', val: number): void => {
    if (Number.isNaN(val)) return
    this.syncJsonFromDraft({
      ...this.draft.value,
      entities: this.draft.value.entities.map((e) =>
        e.id === id ? { ...e, position: { ...e.position, [axis]: val } } : e
      ),
    })
  }

  public addRule = (): void => {
    const idx = this.draft.value.rules.length + 1
    const newCondition: ScenarioCondition = {
      id: `cond-${Date.now()}`,
      source: 'playerZone',
      operator: 'eq',
      value: 'reactor-core',
    }
    const newAction: ScenarioAction = {
      id: `act-${Date.now()}`,
      type: 'showDialog',
      speaker: 'Система',
      text: `Сработало правило #${idx}`,
    }
    const newRule: ScenarioRule = {
      id: `rule-${Date.now()}`,
      name: `Новое правило #${idx}`,
      once: true,
      logic: 'AND',
      conditions: [newCondition],
      actions: [newAction],
    }
    this.syncJsonFromDraft({
      ...this.draft.value,
      rules: [...this.draft.value.rules, newRule],
    })
  }

  public removeRule = (ruleId: string): void => {
    this.syncJsonFromDraft({
      ...this.draft.value,
      rules: this.draft.value.rules.filter((r) => r.id !== ruleId),
    })
  }

  public onJsonEdit = (raw: string): void => {
    this.jsonText.value = raw
    try {
      const parsed = JSON.parse(raw) as ScenarioDefinition
      if (!parsed || !Array.isArray(parsed.entities) || !Array.isArray(parsed.rules)) {
        throw new Error('JSON должен содержать массивы entities и rules')
      }
      this.draft.value = parsed
      this.jsonError.value = null
    } catch (err) {
      this.jsonError.value = (err as Error).message
    }
  }

  /** Сохранить текущий сценарий в пользовательскую библиотеку localStorage */
  public saveCurrentToLibrary = (): void => {
    if (this.jsonError.value) return
    const current = structuredClone(this.draft.value)
    if (!current.id || current.id === 'custom-mission-1') {
      current.id = `mission-${Date.now()}`
    }

    const existingIdx = this.savedScenarios.value.findIndex((s) => s.id === current.id)
    if (existingIdx >= 0) {
      const updated = [...this.savedScenarios.value]
      updated[existingIdx] = current
      this.savedScenarios.value = updated
    } else {
      this.savedScenarios.value = [current, ...this.savedScenarios.value]
    }

    this.syncJsonFromDraft(current)
    this.saveNotice.value = `Сценарий «${current.title}» сохранён`
    setTimeout(() => {
      this.saveNotice.value = null
    }, 2200)
  }

  /** Загрузить сценарий из библиотеки и сразу запустить в 3D */
  public loadAndRunFromLibrary = (id: string): void => {
    const found = this.savedScenarios.value.find((s) => s.id === id)
    if (!found) return
    this.syncJsonFromDraft(structuredClone(found))
    this.applyAndRun()
  }

  public deleteFromLibrary = (id: string): void => {
    this.savedScenarios.value = this.savedScenarios.value.filter((s) => s.id !== id)
  }

  public resetToDefault = (): void => {
    localStorage.removeItem(STORAGE_ACTIVE_DRAFT_KEY)
    this.syncJsonFromDraft(structuredClone(DEMO_MISSION))
  }

  public applyAndRun = (): void => {
    if (this.jsonError.value) return
    this.scenarios.loadScenario(structuredClone(this.draft.value))
    this.isOpen.value = false
  }

  // public toggleEntitySolid = (id: string): void => {
  //   this.syncJsonFromDraft({
  //     ...this.draft.value,
  //     entities: this.draft.value.entities.map((e) => {
  //       if (e.id !== id) return e
  //       const currentSolid = e.solid ?? (e.kind === 'door' || e.kind === 'enemy')
  //       return { ...e, solid: !currentSolid }
  //     }),
  //   })
  // }

  public updateEntityCollision = (
    id: string,
    collisionMode: 'solid' | 'slow' | 'passable',
    slowFactor?: number
  ): void => {
    this.syncJsonFromDraft({
      ...this.draft.value,
      entities: this.draft.value.entities.map((e) => {
        if (e.id !== id) return e
        return {
          ...e,
          collisionMode,
          slowFactor: slowFactor ?? e.slowFactor ?? 0.35,
        }
      }),
    })
  }

  public updateBounds = (
    patch: Partial<{
      width: number
      depth: number
      showBorder: boolean
      borderColor: number
      walkableZones: Array<{
        id: string
        x: number
        z: number
        width: number
        depth: number
        color?: number
      }>
    }>
  ): void => {
    const currentBounds = this.draft.value.bounds ?? {
      width: 24,
      depth: 28,
      showBorder: true,
      borderColor: 0x38bdf8,
    }
    this.syncJsonFromDraft({
      ...this.draft.value,
      bounds: { ...currentBounds, ...patch },
    })
  }

}

import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import type { EntitySpec } from '../core/WorldService'
import {
  ScenarioService,
  type ScenarioAction,
  type ScenarioCondition,
  type ScenarioDefinition,
  type ScenarioRule,
} from './ScenarioService'
import { MISSION_0 as DEMO_MISSION } from '../../game/scenarios/mission-0'
// import { MISSION_0A } from '../scenarios/mission-0a'
// import { MISSION_0B } from '../scenarios/mission-0b'
// import { MISSION_0C } from '../scenarios/mission-0c'
// import { MISSION_0D } from '~/scenarios/mission-0d'
// import { MISSION_0E } from '~/scenarios/mission-0e'
import { MISSION_7 } from '~/game/scenarios/mission-7'
import { MISSION_8 } from '~/game/scenarios/mission-8'
import { MISSION_9 } from '~/game/scenarios/mission-9'
import { MISSION_10 } from '~/game/scenarios/mission-10'
import { MISSION_7B } from '~/game/scenarios/mission-7b'
import { MISSION_8A } from '~/game/scenarios/mission-8a'
import { MISSION_9A } from '~/game/scenarios/mission-9a'
import { MISSION_9B } from '~/game/scenarios/mission-9b'
import { MISSION_9C } from '~/game/scenarios/mission-9c'
import { getStorageKey, IS_DEBUG_MODE } from '~/engine/core/storageVersion'
import { MISSION_0F } from '~/game/scenarios/mission-0f'
import { MISSION_0G } from '~/game/scenarios/mission-0g'
import { MISSION_0H } from '~/game/scenarios/mission-0h'
import { MISSION_0I } from '~/game/scenarios/mission-0i'
import { MISSION_0J } from '~/game/scenarios/mission-0j'
import { MISSION_0SB_10_ZENITH } from '~/game/scenarios/mission-0sb-10-zenith'
import { MISSION_0SB_8_INFERNO } from '~/game/scenarios/mission-0sb-8-inferno'
import { MISSION_0SB_8A_INTRO } from '~/game/scenarios/mission-0sb-8a-intro'
import { MISSION_0SB_8A_GATE } from '~/game/scenarios/mission-0sb-8a-gate'
import { MISSION_0SB_9A_FINAL } from '~/game/scenarios/mission-0sb-9a-final'
import { MISSION_0SB_9_BLOOD_DEMO } from '~/game/scenarios/mission-0sb-9-blood-demo'
import { MISSION_0K_ELEVATION_DEMO } from '~/game/scenarios/mission-0k-elevation-demo'
import { MISSION_0L } from '~/game/scenarios/mission-0l'

const STORAGE_SCENARIOS_KEY = getStorageKey('re_3d_custom_scenarios_v1')
const STORAGE_ACTIVE_DRAFT_KEY = getStorageKey('re_3d_active_draft_v1')

export const ALL_BUILT_IN_MISSIONS: ScenarioDefinition[] = [
  // DEMO_MISSION,
  // MISSION_0F,
  // MISSION_0A,
  // MISSION_0B,
  // MISSION_0C,
  // MISSION_0D,
  // MISSION_0E,
  MISSION_0F,
  MISSION_0G,
  MISSION_0H,
  MISSION_0I,
  MISSION_0J,
  MISSION_0K_ELEVATION_DEMO,
  MISSION_0L,
  MISSION_0SB_8_INFERNO,
  MISSION_0SB_8A_INTRO,
  MISSION_0SB_8A_GATE,
  MISSION_0SB_9_BLOOD_DEMO,
  MISSION_0SB_9A_FINAL,
  MISSION_0SB_10_ZENITH,
  MISSION_7,
  MISSION_7B,
  MISSION_8,
  MISSION_8A,
  MISSION_9,
  MISSION_9A,
  MISSION_9B,
  MISSION_9C,
  MISSION_10,
]

export const BUILT_IN_MISSIONS: ScenarioDefinition[] = ALL_BUILT_IN_MISSIONS.filter(
  (m) => IS_DEBUG_MODE || !m.isForDebugMode
)

export interface SavedScenarioEntry {
  savedAt: number
  scenario: ScenarioDefinition
}

interface StoredDraftEntry {
  updatedAt: number
  isModified: boolean
  scenario: ScenarioDefinition
}

export class ScenarioEditorService extends BaseREServiceEnhanced {
  private readonly scenarios = this.engine.inject(ScenarioService)

  public readonly isOpen = this.engine.signal(false)
  public readonly activeTab = this.engine.signal<'visual' | 'json' | 'library'>('visual')

  public readonly savedScenarios = this.engine.signal<SavedScenarioEntry[]>(
    this.loadSavedList()
  )
  public readonly draft = this.engine.signal<ScenarioDefinition>(
    this.loadInitialDraft().scenario
  )
  /** Изменён ли текущий сценарий относительно встроенного шаблона */
  public readonly isDraftModified = this.engine.signal<boolean>(
    this.loadInitialDraft().isModified
  )
  /** Timestamp последнего сохранения черновика в localStorage (null = чистый шаблон из кода) */
  public readonly draftUpdatedAt = this.engine.signal<number | null>(
    this.loadInitialDraft().updatedAt
  )
  
  public readonly jsonText = this.engine.signal(
    JSON.stringify(this.draft.value, null, 2)
  )
  public readonly jsonError = this.engine.signal<string | null>(null)
  public readonly saveNotice = this.engine.signal<string | null>(null)

  private uidSeq = 0
  private nextId(prefix: string): string {
    return `${prefix}-${Date.now()}-${++this.uidSeq}`
  }

  public selectMissionById = (id: string): void => {
    const builtIn = BUILT_IN_MISSIONS.find((m) => m.id === id)
    if (builtIn) {
      this.isDraftModified.value = false
      this.draftUpdatedAt.value = null
      this.syncJsonFromDraft(structuredClone(builtIn), false)
      return
    }
    const saved = this.savedScenarios.value.find((entry) => entry.scenario.id === id)
    if (saved) {
      this.isDraftModified.value = true
      this.draftUpdatedAt.value = saved.savedAt
      this.syncJsonFromDraft(structuredClone(saved.scenario), false)
    }
  }

  /** Сбрасывает локальные правки текущей миссии к исходному встроенному шаблону */
  public resetCurrentToBuiltIn = (): void => {
    const currentId = this.draft.value.id
    const sourceTemplate =
      BUILT_IN_MISSIONS.find((m) => m.id === currentId) ?? BUILT_IN_MISSIONS[0] ?? DEMO_MISSION

    localStorage.removeItem(STORAGE_ACTIVE_DRAFT_KEY)
    this.isDraftModified.value = false
    this.draftUpdatedAt.value = null
    this.syncJsonFromDraft(structuredClone(sourceTemplate), false)

    this.saveNotice.value = `Восстановлен исходный шаблон «${sourceTemplate.title}»`
    setTimeout(() => {
      this.saveNotice.value = null
    }, 2500)
  }

  public onInit(): void {
    this.engine.effect(() => {
      try {
        const payload: StoredDraftEntry = {
          updatedAt: this.draftUpdatedAt.value ?? Date.now(),
          isModified: this.isDraftModified.value,
          scenario: this.draft.value,
        }
        localStorage.setItem(STORAGE_ACTIVE_DRAFT_KEY, JSON.stringify(payload))
      } catch {
        // Игнорируем ошибку квоты
      }
    })

    this.engine.effect(() => {
      try {
        localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(this.savedScenarios.value))
      } catch {
        // Игнорируем ошибку квоты
      }
    })
  }

  private loadInitialDraft(): { scenario: ScenarioDefinition; isModified: boolean; updatedAt: number | null } {
    const fallbackScenario = structuredClone(BUILT_IN_MISSIONS[0] ?? DEMO_MISSION)

    const isForbiddenDebugMission = (sc: ScenarioDefinition): boolean => {
      if (IS_DEBUG_MODE) return false
      if (sc.isForDebugMode) return true
      const template = ALL_BUILT_IN_MISSIONS.find((m) => m.id === sc.id)
      return Boolean(template?.isForDebugMode)
    }

    try {
      const raw = localStorage.getItem(STORAGE_ACTIVE_DRAFT_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && parsed.scenario && Array.isArray(parsed.scenario.entities)) {
          if (isForbiddenDebugMission(parsed.scenario)) {
            localStorage.removeItem(STORAGE_ACTIVE_DRAFT_KEY)
            return { scenario: fallbackScenario, isModified: false, updatedAt: null }
          }
          return {
            scenario: parsed.scenario,
            isModified: Boolean(parsed.isModified),
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : null,
          }
        }
        if (parsed && Array.isArray(parsed.entities) && Array.isArray(parsed.rules)) {
          if (isForbiddenDebugMission(parsed)) {
            localStorage.removeItem(STORAGE_ACTIVE_DRAFT_KEY)
            return { scenario: fallbackScenario, isModified: false, updatedAt: null }
          }
          return { scenario: parsed, isModified: true, updatedAt: Date.now() }
        }
      }
    } catch {
      // Fallback
    }
    return { scenario: fallbackScenario, isModified: false, updatedAt: null }
  }

  private loadSavedList(): SavedScenarioEntry[] {
    try {
      const raw = localStorage.getItem(STORAGE_SCENARIOS_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed.map((item) =>
        item && item.scenario
          ? item
          : { savedAt: Date.now(), scenario: item as ScenarioDefinition }
      )
    } catch {
      return []
    }
  }

  public toggleOpen = (): void => {
    this.isOpen.value = !this.isOpen.value
  }

  private syncJsonFromDraft(next: ScenarioDefinition, markModified = true): void {
    this.draft.value = next
    this.jsonText.value = JSON.stringify(next, null, 2)
    this.jsonError.value = null
    if (markModified) {
      this.isDraftModified.value = true
      this.draftUpdatedAt.value = Date.now()
    }
  }

  public updateTitle = (title: string): void => {
    this.syncJsonFromDraft({ ...this.draft.value, title })
  }

  public updateInitialObjective = (initialObjective: string): void => {
    this.syncJsonFromDraft({ ...this.draft.value, initialObjective })
  }

  public addEntity = (): void => {
    const idx = this.draft.value.entities.length + 1
    const player = this.draft.value.entities.find((e) => e.id === 'player')
    const baseX = player ? player.position.x : 0
    const baseZ = player ? player.position.z - 2 : 0
    const id = `enemy-${idx}`

    const newEntity: EntitySpec = {
      id,
      kind: 'enemy',
      position: { x: baseX + ((idx % 3) - 1) * 1.5, y: 0, z: baseZ },
      hp: 80,
      size: { x: 1.2, y: 1.4, z: 1.2 },
      color: 0xe11d48,
    }
    this.selectedEntityId.value = id
    this.syncJsonFromDraft({
      ...this.draft.value,
      entities: [newEntity, ...this.draft.value.entities],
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

  public readonly selectedEntityId = this.engine.signal<string | null>(null)

  public addRule = (): void => {
    const idx = this.draft.value.rules.length + 1
    const newCondition: ScenarioCondition = {
      id: this.nextId('cond'),
      source: 'playerZone',
      operator: 'eq',
      value: 'reactor-core',
    }
    const newAction: ScenarioAction = {
      id: this.nextId('act'),
      type: 'showDialog',
      speaker: 'Система',
      text: `Сработало правило #${idx}`,
    }
    const newRule: ScenarioRule = {
      id: this.nextId('rule'),
      name: `Новое правило #${idx}`,
      once: true,
      logic: 'AND',
      conditions: [newCondition],
      actions: [newAction],
    }
    this.syncJsonFromDraft({
      ...this.draft.value,
      rules: [newRule, ...this.draft.value.rules],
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
    const now = Date.now()

    // Если редактировали встроенную миссию, при сохранении в библиотеку даём ей уникальный ID копии
    if (BUILT_IN_MISSIONS.some((m) => m.id === current.id)) {
      current.id = `${current.id}-custom-${now}`
    }

    const entry: SavedScenarioEntry = { savedAt: now, scenario: current }
    const existingIdx = this.savedScenarios.value.findIndex((s) => s.scenario.id === current.id)

    if (existingIdx >= 0) {
      const updated = [...this.savedScenarios.value]
      updated[existingIdx] = entry
      this.savedScenarios.value = updated
    } else {
      this.savedScenarios.value = [entry, ...this.savedScenarios.value]
    }

    this.draftUpdatedAt.value = now
    this.syncJsonFromDraft(current, false)
    this.saveNotice.value = `Сохранено в библиотеку (${new Date(now).toLocaleTimeString()})`
    setTimeout(() => {
      this.saveNotice.value = null
    }, 2500)
  }

  /** Загрузить сценарий из библиотеки и сразу запустить в 3D */
  public loadAndRunFromLibrary = (id: string): void => {
    const found = this.savedScenarios.value.find((s) => s.scenario.id === id)
    if (!found) return
    this.isDraftModified.value = true
    this.draftUpdatedAt.value = found.savedAt
    this.syncJsonFromDraft(structuredClone(found.scenario), false)
    this.applyAndRun()
  }

  public deleteFromLibrary = (id: string): void => {
    this.savedScenarios.value = this.savedScenarios.value.filter((s) => s.scenario.id !== id)
  }

  public resetToDefault = (): void => {
    localStorage.removeItem(STORAGE_ACTIVE_DRAFT_KEY)
    this.syncJsonFromDraft(structuredClone(BUILT_IN_MISSIONS[0] ?? DEMO_MISSION))
  }

  public applyAndRun = (): void => {
    if (this.jsonError.value) return
    this.scenarios.loadScenario(structuredClone(this.draft.value))
    this.isOpen.value = false
  }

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

  public addTerminal = (): void => {
    const idx = this.draft.value.entities.length + 1
    const player = this.draft.value.entities.find((e) => e.id === 'player')
    const baseX = player ? player.position.x : 0
    const baseZ = player ? player.position.z - 2 : 0
    const id = `terminal-${idx}`

    const newTerminal: EntitySpec = {
      id,
      kind: 'door',
      prefab: 'terminal',
      position: { x: baseX + ((idx % 3) - 1) * 1.5, y: 0, z: baseZ },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      collisionMode: 'solid',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: 'взлома терминала',
      },
    }
    this.selectedEntityId.value = id
    this.syncJsonFromDraft({
      ...this.draft.value,
      entities: [newTerminal, ...this.draft.value.entities],
    })
  }

  public updateEntityPrefab = (id: string, prefab: string): void => {
    this.syncJsonFromDraft({
      ...this.draft.value,
      entities: this.draft.value.entities.map((e) => {
        if (e.id !== id) return e
        const normalizedPrefab = prefab || undefined
        if (normalizedPrefab === 'terminal') {
          return {
            ...e,
            kind: 'door',
            prefab: 'terminal',
            color: 0x06b6d4,
            collisionMode: 'solid',
            meta: {
              ...e.meta,
              interactable: true,
              hackable: true,
              actionLabel: e.meta?.actionLabel ?? 'взлома терминала',
            },
          }
        }
        if (normalizedPrefab === 'pickup') {
          return {
            ...e,
            kind: 'trigger',
            prefab: 'pickup',
            color: 0x10b981,
            collisionMode: 'passable',
            meta: {
              ...e.meta,
              pickupType: e.meta?.pickupType ?? 'medkit',
              healAmount: e.meta?.healAmount ?? 40,
            },
          }
        }
        if (normalizedPrefab === 'skyscraper') {
          return {
            ...e,
            kind: 'prop',
            prefab: 'skyscraper',
            size: { x: 6, y: 15, z: 6 },
            collisionMode: 'solid',
            meta: {
              ...e.meta,
              noBulletDamage: true,
            },
          }
        }
        return {
          ...e,
          prefab: normalizedPrefab,
        }
      }),
    })
  }

  // Adds

    public updateRuleMeta = (
    ruleId: string,
    patch: Partial<Pick<ScenarioRule, 'name' | 'logic' | 'once'>>
  ): void => {
    this.syncJsonFromDraft({
      ...this.draft.value,
      rules: this.draft.value.rules.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)),
    })
  }

  public addConditionToRule = (ruleId: string): void => {
    const firstNonPlayer = this.draft.value.entities.find((e) => e.id !== 'player')
    const newCond: ScenarioCondition = firstNonPlayer
      ? {
          id: this.nextId('cond'),
          source: firstNonPlayer.meta?.hackable ? 'entity.state' : 'entity.isAlive',
          targetId: firstNonPlayer.id,
          operator: 'eq',
          value: firstNonPlayer.meta?.hackable ? 'hacked' : false,
        }
      : {
          id: this.nextId('cond'),
          source: 'playerZone',
          operator: 'eq',
          value: 'reactor-core',
        }

    this.syncJsonFromDraft({
      ...this.draft.value,
      rules: this.draft.value.rules.map((r) =>
        r.id === ruleId ? { ...r, conditions: [...(r.conditions ?? []), newCond] } : r
      ),
    })
  }

  public updateCondition = (
    ruleId: string,
    condId: string,
    patch: Partial<ScenarioCondition>
  ): void => {
    this.syncJsonFromDraft({
      ...this.draft.value,
      rules: this.draft.value.rules.map((r) => {
        if (r.id !== ruleId) return r
        return {
          ...r,
          conditions: (r.conditions ?? []).map((c) => (c.id === condId ? { ...c, ...patch } : c)),
        }
      }),
    })
  }

  public removeCondition = (ruleId: string, condId: string): void => {
    this.syncJsonFromDraft({
      ...this.draft.value,
      rules: this.draft.value.rules.map((r) =>
        r.id === ruleId
          ? { ...r, conditions: (r.conditions ?? []).filter((c) => c.id !== condId) }
          : r
      ),
    })
  }

  public addActionToRule = (ruleId: string): void => {
    const newAction: ScenarioAction = {
      id: this.nextId('act'),
      type: 'showDialog',
      speaker: 'Система',
      text: 'Событие активировано!',
    }
    this.syncJsonFromDraft({
      ...this.draft.value,
      rules: this.draft.value.rules.map((r) =>
        r.id === ruleId ? { ...r, actions: [...(r.actions ?? []), newAction] } : r
      ),
    })
  }

  public replaceAction = (ruleId: string, actionId: string, nextAction: ScenarioAction): void => {
    this.syncJsonFromDraft({
      ...this.draft.value,
      rules: this.draft.value.rules.map((r) => {
        if (r.id !== ruleId) return r
        return {
          ...r,
          actions: (r.actions ?? []).map((a) => (a.id === actionId ? nextAction : a)),
        }
      }),
    })
  }

  public removeAction = (ruleId: string, actionId: string): void => {
    this.syncJsonFromDraft({
      ...this.draft.value,
      rules: this.draft.value.rules.map((r) =>
        r.id === ruleId
          ? { ...r, actions: (r.actions ?? []).filter((a) => a.id !== actionId) }
          : r
      ),
    })
  }

  public addPickup = (
    pickupType: 'medkit' | 'overdrive' | 'ammo-blaster' | 'ammo-plasma' = 'medkit'
  ): void => {
    const idx = this.draft.value.entities.length + 1
    const player = this.draft.value.entities.find((e) => e.id === 'player')
    const baseX = player ? player.position.x : 0
    const baseZ = player ? player.position.z - 2 : 0
    const id = `pickup-${pickupType}-${idx}`

    const colorMap: Record<typeof pickupType, number> = {
      medkit: 0x10b981,
      overdrive: 0xfbbf24,
      'ammo-blaster': 0x38bdf8,
      'ammo-plasma': 0xa855f7,
    }

    const metaMap: Record<typeof pickupType, Record<string, unknown>> = {
      medkit: { pickupType: 'medkit', healAmount: 40 },
      overdrive: { pickupType: 'overdrive', durationSec: 10 },
      'ammo-blaster': { pickupType: 'ammo-blaster', ammoAmount: 24 },
      'ammo-plasma': { pickupType: 'ammo-plasma', ammoAmount: 8 },
    }

    const newPickup: EntitySpec = {
      id,
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: baseX + ((idx % 3) - 1) * 1.5, y: 0, z: baseZ },
      size: { x: 1, y: 1, z: 1 },
      color: colorMap[pickupType],
      meta: metaMap[pickupType],
    }

    this.selectedEntityId.value = id
    this.syncJsonFromDraft({
      ...this.draft.value,
      entities: [newPickup, ...this.draft.value.entities],
    })
  }

  public updateShowRadar = (showRadar: boolean): void => {
    this.syncJsonFromDraft({
      ...this.draft.value,
      showRadar,
    })
  }

  public addSkyscraper = (): void => {
    const idx = this.draft.value.entities.length + 1
    const player = this.draft.value.entities.find((e) => e.id === 'player')
    const baseX = player ? player.position.x + 6 : 6
    const baseZ = player ? player.position.z - 4 : 0
    const id = `tower-${idx}`

    const neonPalette = [0x38bdf8, 0xf43f5e, 0xa855f7, 0xfbbf24, 0x10b981]
    const color = neonPalette[idx % neonPalette.length]
    const height = 12 + (idx % 4) * 3 // 12, 15, 18 или 21 единица высоты

    const newTower: EntitySpec = {
      id,
      kind: 'prop',
      prefab: 'skyscraper',
      position: { x: baseX, y: 0, z: baseZ },
      size: { x: 6, y: height, z: 6 },
      color,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    }

    this.selectedEntityId.value = id
    this.syncJsonFromDraft({
      ...this.draft.value,
      entities: [newTower, ...this.draft.value.entities],
    })
  }

}

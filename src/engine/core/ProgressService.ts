import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { BUILT_IN_MISSIONS } from '../scenario/ScenarioEditorService'
import { getStorageKey } from './storageVersion'

export interface CampaignProgressState {
  /** Список ID пройденных миссий */
  completedIds: string[]
  /** Список ID разблокированных миссий (первая открыта всегда) */
  unlockedIds: string[]
  /** ID последней запущенной или следующей доступной миссии */
  lastMissionId: string
}

const STORAGE_PROGRESS_KEY = getStorageKey('re_3d_campaign_progress_v1')

export class ProgressService extends BaseREServiceEnhanced {
  public readonly state = this.engine.signal<CampaignProgressState>(this.loadProgress())

  /** Количество пройденных встроенных миссий */
  public readonly completedCount = this.engine.computed(() => {
    const completed = new Set(this.state.value.completedIds)
    return BUILT_IN_MISSIONS.filter((m) => completed.has(m.id)).length
  })

  public onInit(): void {
    this.engine.effect(() => {
      try {
        localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(this.state.value))
      } catch {
        // Игнорируем ошибки квоты localStorage
      }
    })
  }

  private getDefaultState(): CampaignProgressState {
    const firstId = BUILT_IN_MISSIONS[0]?.id ?? 'sector-7-breach'
    return {
      completedIds: [],
      unlockedIds: [firstId],
      lastMissionId: firstId,
    }
  }

  private loadProgress(): CampaignProgressState {
    const fallback = this.getDefaultState()
    try {
      const raw = localStorage.getItem(STORAGE_PROGRESS_KEY)
      if (!raw) return fallback
      const parsed = JSON.parse(raw) as Partial<CampaignProgressState>
      const firstId = fallback.unlockedIds[0]
      const completed = Array.isArray(parsed.completedIds) ? parsed.completedIds : []

      const unlockedSet = new Set<string>([
        firstId,
        ...(Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : []),
      ])

      // Гарантируем, что для каждой пройденной миссии открыта следующая по списку
      for (const compId of completed) {
        const idx = BUILT_IN_MISSIONS.findIndex((m) => m.id === compId)
        if (idx >= 0 && BUILT_IN_MISSIONS.length > idx + 1) {
          unlockedSet.add(BUILT_IN_MISSIONS[idx + 1].id)
        }
      }

      const unlocked = Array.from(unlockedSet)
      const isValidLastMission =
        typeof parsed.lastMissionId === 'string' &&
        parsed.lastMissionId.length > 0 &&
        BUILT_IN_MISSIONS.some((m) => m.id === parsed.lastMissionId) &&
        unlocked.includes(parsed.lastMissionId)

      return {
        completedIds: completed,
        unlockedIds: unlocked,
        lastMissionId: isValidLastMission ? parsed.lastMissionId! : firstId,
      }
    } catch {
      return fallback
    }
  }

  public isCompleted(missionId: string): boolean {
    return this.state.value.completedIds.includes(missionId)
  }

  public isUnlocked(missionId: string): boolean {
    const metaEnv = (import.meta as { env?: { DEV?: boolean; MODE?: string } }).env
    if (metaEnv?.DEV && metaEnv?.MODE !== 'test') return true
    // Пользовательские сценарии из библиотеки (не из BUILT_IN_MISSIONS) доступны всегда
    const isBuiltIn = BUILT_IN_MISSIONS.some((m) => m.id === missionId)
    if (!isBuiltIn) return true
    return this.state.value.unlockedIds.includes(missionId)
  }

  public setLastMission(missionId: string): void {
    if (this.state.value.lastMissionId === missionId) return
    this.saveProgress({
      ...this.state.value,
      lastMissionId: missionId,
    })
  }

  /** Фиксирует победу в миссии и разблокирует следующую */
  public markMissionCompleted(missionId: string, nextMissionId?: string | null): void {
    const current = this.state.value
    const completedSet = new Set(current.completedIds)
    completedSet.add(missionId)

    const unlockedSet = new Set(current.unlockedIds)
    unlockedSet.add(missionId)

    const currentIdx = BUILT_IN_MISSIONS.findIndex((m) => m.id === missionId)
    const resolvedNextId =
      nextMissionId ??
      (currentIdx >= 0 && BUILT_IN_MISSIONS.length > currentIdx + 1
        ? BUILT_IN_MISSIONS[currentIdx + 1].id
        : null)

    if (resolvedNextId) {
      unlockedSet.add(resolvedNextId)
    }

    this.saveProgress({
      completedIds: Array.from(completedSet),
      unlockedIds: Array.from(unlockedSet),
      lastMissionId: resolvedNextId ?? missionId,
    })
  }

  public resetProgress = (): void => {
    try {
      localStorage.removeItem(STORAGE_PROGRESS_KEY)
    } catch {
      // Игнорируем
    }
    this.saveProgress(this.getDefaultState())
  }

  private saveProgress(nextState: CampaignProgressState): void {
    this.state.value = nextState
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(nextState))
    } catch {
      // Игнорируем ошибки квоты localStorage
    }
  }
}

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { ProgressService } from '~/engine/core/ProgressService'
import { BUILT_IN_MISSIONS } from '~/engine/scenario/ScenarioEditorService'
import { getStorageKey } from './storageVersion'

describe('ProgressService', () => {
  let storageMap: Map<string, string>

  beforeEach(() => {
    vi.useFakeTimers()
    storageMap = new Map<string, string>()

    vi.stubGlobal('localStorage', {
      getItem: vi.fn((key: string) => storageMap.get(key) ?? null),
      setItem: vi.fn((key: string, value: string) => {
        storageMap.set(key, value)
      }),
      removeItem: vi.fn((key: string) => {
        storageMap.delete(key)
      }),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('должен открывать только первую миссию на старте новой кампании', () => {
    const engine = new ReactiveEngine()
    const progress = engine.inject(ProgressService)

    const firstId = BUILT_IN_MISSIONS[0].id
    const secondId = BUILT_IN_MISSIONS[1].id

    expect(progress.completedCount.value).toBe(0)
    expect(progress.isUnlocked(firstId)).toBe(true)
    expect(progress.isUnlocked(secondId)).toBe(false)
    expect(progress.isCompleted(firstId)).toBe(false)
    expect(progress.state.value.lastMissionId).toBe(firstId)
  })

  it('должен отмечать миссию пройденной, разблокировать следующую и сохранять прогресс в localStorage', async () => {
    const engine = new ReactiveEngine()
    const progress = engine.inject(ProgressService)
    await vi.advanceTimersByTimeAsync(0)

    const firstId = BUILT_IN_MISSIONS[0].id
    const secondId = BUILT_IN_MISSIONS[1].id

    progress.markMissionCompleted(firstId)

    expect(progress.isCompleted(firstId)).toBe(true)
    expect(progress.isUnlocked(secondId)).toBe(true)
    expect(progress.completedCount.value).toBe(1)
    expect(progress.state.value.lastMissionId).toBe(secondId)

    // Создаём новый экземпляр движка (имитация перезагрузки страницы) -> прогресс восстанавливается
    const nextEngine = new ReactiveEngine()
    const restoredProgress = nextEngine.inject(ProgressService)

    expect(restoredProgress.isCompleted(firstId)).toBe(true)
    expect(restoredProgress.isUnlocked(secondId)).toBe(true)
    expect(restoredProgress.completedCount.value).toBe(1)
    expect(restoredProgress.state.value.lastMissionId).toBe(secondId)
  })

  it('должен всегда разрешать запуск пользовательских сценариев вне BUILT_IN_MISSIONS', () => {
    const engine = new ReactiveEngine()
    const progress = engine.inject(ProgressService)

    expect(progress.isUnlocked('my-custom-scenario-123')).toBe(true)
  })

  it('должен сбрасывать весь прогресс к начальному состоянию', async () => {
    const engine = new ReactiveEngine()
    const progress = engine.inject(ProgressService)
    await vi.advanceTimersByTimeAsync(0)

    const firstId = BUILT_IN_MISSIONS[0].id
    const secondId = BUILT_IN_MISSIONS[1].id

    progress.markMissionCompleted(firstId)
    expect(progress.completedCount.value).toBe(1)

    progress.resetProgress()

    expect(progress.completedCount.value).toBe(0)
    expect(progress.isCompleted(firstId)).toBe(false)
    expect(progress.isUnlocked(secondId)).toBe(false)
    expect(progress.state.value.lastMissionId).toBe(firstId)
  })
})

describe('ProgressService — сохранение и валидация прогресса кампании', () => {
  let store: Map<string, string>

  beforeEach(() => {
    store = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val)
      },
      removeItem: (key: string) => {
        store.delete(key)
      },
      clear: () => {
        store.clear()
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('транзитивно разблокирует следующую миссию и откатывает невалидный lastMissionId на первую доступную', () => {
    const firstId = BUILT_IN_MISSIONS[0]!.id
    const secondId = BUILT_IN_MISSIONS[1]!.id

    localStorage.setItem(
      getStorageKey('re_3d_campaign_progress_v1'),
      JSON.stringify({
        completedIds: [firstId],
        unlockedIds: [firstId],
        lastMissionId: 'hidden-debug-mission-id',
      })
    )

    const engine = new ReactiveEngine()
    const progress = engine.inject(ProgressService)

    expect(progress.isUnlocked(firstId)).toBe(true)
    expect(progress.isUnlocked(secondId)).toBe(true)
    expect(progress.state.value.lastMissionId).toBe(firstId)
  })

  it('синхронно сохраняет прогресс в localStorage сразу при вызове markMissionCompleted', () => {
    const firstId = BUILT_IN_MISSIONS[0]!.id
    const secondId = BUILT_IN_MISSIONS[1]!.id

    const engine = new ReactiveEngine()
    const progress = engine.inject(ProgressService)

    progress.markMissionCompleted(firstId, secondId)

    const raw = localStorage.getItem(getStorageKey('re_3d_campaign_progress_v1'))
    expect(raw).not.toBeNull()
    const saved = JSON.parse(raw!)
    expect(saved.completedIds).toContain(firstId)
    expect(saved.unlockedIds).toContain(secondId)
    expect(saved.lastMissionId).toBe(secondId)
  })
})

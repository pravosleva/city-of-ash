import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { ProgressService } from '~/core/ProgressService'
import { BUILT_IN_MISSIONS } from '~/scenario/ScenarioEditorService'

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

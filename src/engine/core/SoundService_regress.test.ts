import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { SoundService } from './SoundService'

class FakeAudio {
  public static instances: FakeAudio[] = []
  public static nextPlayPromise: Promise<void> | null = null

  public src: string
  public preload = ''
  public loop = false
  public volume = 1
  public currentTime = 0
  public paused = true
  private listeners = new Map<string, Array<() => void>>()

  constructor(src = '') {
    this.src = src
    FakeAudio.instances.push(this)
  }

  public load = vi.fn()

  public cloneNode(): FakeAudio {
    return new FakeAudio(this.src)
  }

  public play = vi.fn((): Promise<void> => {
    if (FakeAudio.nextPlayPromise) {
      const custom = FakeAudio.nextPlayPromise
      FakeAudio.nextPlayPromise = null
      return custom.then(() => {
        this.paused = false
      })
    }
    this.paused = false
    return Promise.resolve()
  })

  public pause = vi.fn(() => {
    this.paused = true
  })

  public addEventListener(event: string, cb: () => void): void {
    const list = this.listeners.get(event) ?? []
    list.push(cb)
    this.listeners.set(event, list)
  }
}

describe('SoundService — защита от наложения ambient-треков', () => {
  let engine: ReactiveEngine
  let sound: SoundService

  beforeEach(() => {
    vi.useFakeTimers()
    FakeAudio.instances = []
    FakeAudio.nextPlayPromise = null
    vi.stubGlobal('Audio', FakeAudio)
    engine = new ReactiveEngine()
    sound = engine.inject(SoundService)
  })

  afterEach(() => {
    sound.destroy()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('не создаёт дубликат и не накладывает трек при повторном вызове playAmbientMusic с тем же URL', async () => {
    const trackUrl = 'https://example.com'

    sound.playAmbientMusic(trackUrl, 0.25, true)
    await Promise.resolve()

    // Имитируем паузу при уходе на баннер и возврат в игру с повторным вызовом того же трека
    sound.setMusicPaused(true)
    await Promise.resolve()

    sound.setMusicPaused(false)
    sound.playAmbientMusic(trackUrl, 0.28, true)
    await Promise.resolve()

    // Создан ровно один экземпляр Audio без дублирования
    const playingTracks = FakeAudio.instances.filter((a) => a.play.mock.calls.length > 0 && !a.paused)
    expect(playingTracks.length).toBe(1)
    expect(playingTracks[0]?.volume).toBeCloseTo(0.14, 5)
    expect(playingTracks[0]?.play).toHaveBeenCalledTimes(2)
  })

  it('останавливает предыдущий трек при переключении на новый ambient-трек', async () => {
    sound.playAmbientMusic('https://example.com', 0.3, true)
    await Promise.resolve()

    sound.playAmbientMusic('https://example.com', 0.35, true)
    await Promise.resolve()

    vi.advanceTimersByTime(500)

    const playingTracks = FakeAudio.instances.filter((a) => a.play.mock.calls.length > 0 && !a.paused)
    expect(playingTracks.length).toBe(1)
    expect(playingTracks[0]?.src).toBe('https://example.com')
  })

  it('не возобновляет одноразовый победный звук после сворачивания/возврата окна', () => {
    const gongUrl = 'https://example.com'
    sound.playVictory(gongUrl, false)

    const gongInstance = FakeAudio.instances.find((a) => a.play.mock.calls.length > 0)!
    expect(gongInstance).toBeDefined()
    expect(gongInstance.play).toHaveBeenCalledTimes(1)

    sound.setMusicPaused(true)
    sound.setMusicPaused(false)

    expect(gongInstance.play).toHaveBeenCalledTimes(1)
  })

  it('не вызывает pause() до разрешения промиса play() и исключает AbortError при быстрой паузе', async () => {
    let resolvePlay!: () => void
    FakeAudio.nextPlayPromise = new Promise<void>((res) => {
      resolvePlay = res
    })

    // 1. Запускаем трек (промис play() ещё не разрешён — файл скачивается)
    sound.playAmbientMusic('https://example.com', 0.3, true)

    const instance = FakeAudio.instances[0]!
    expect(instance.play).toHaveBeenCalledTimes(1)
    instance.pause.mockClear()

    // 2. Имитируем быстрое нажатие паузы во время загрузки файла
    sound.setMusicPaused(true)
    expect(instance.pause).not.toHaveBeenCalled()

    // 3. Браузер завершает загрузку и разрешает play() — трек безопасно ставится на паузу без AbortError
    resolvePlay()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()

    expect(instance.pause).toHaveBeenCalledTimes(1)
    expect(instance.paused).toBe(true)
  })
})

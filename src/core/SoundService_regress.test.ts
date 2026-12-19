import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { SoundService } from './SoundService'

class FakeAudio {
  public static instances: FakeAudio[] = []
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

  public play = vi.fn(async () => {
    this.paused = false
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

    // Имитируем паузу при уходе на баннер и повторный запуск того же трека при возврате
    sound.setMusicPaused(true)
    await Promise.resolve()

    sound.playAmbientMusic(trackUrl, 0.28, true)
    await Promise.resolve()

    // Фильтруем только реально запущенные (play) экземпляры Audio
    const playingTracks = FakeAudio.instances.filter((a) => a.play.mock.calls.length > 0 && !a.paused)
    expect(playingTracks.length).toBe(1)
    expect(playingTracks[0]?.volume).toBe(0.28)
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

    // Имитируем уход на баннер (пауза) и возврат на экран победы
    sound.setMusicPaused(true)
    sound.setMusicPaused(false)

    // Одноразовый победный звук не должен запускаться повторно
    expect(gongInstance.play).toHaveBeenCalledTimes(1)
  })

})

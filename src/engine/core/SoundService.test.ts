import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { SoundService } from './SoundService'
import { WorldService } from './WorldService'
import { LoopService } from './LoopService'
import { ScenarioService } from '~/engine/scenario/ScenarioService'
import { MenuService } from './MenuService'
import { getStorageKey } from './storageVersion'

describe('SoundService', () => {
  let engine: ReactiveEngine
  let sound: SoundService
  let mockOscillators: Array<{
    type: string
    start: ReturnType<typeof vi.fn>
    stop: ReturnType<typeof vi.fn>
    connect: ReturnType<typeof vi.fn>
  }>
  let mockBufferSources: Array<{
    buffer: unknown
    start: ReturnType<typeof vi.fn>
    stop: ReturnType<typeof vi.fn>
    connect: ReturnType<typeof vi.fn>
  }>
  let mockAudioContext: {
    currentTime: number
    sampleRate: number
    state: string
    destination: object
    resume: ReturnType<typeof vi.fn>
    close: ReturnType<typeof vi.fn>
    createOscillator: ReturnType<typeof vi.fn>
    createGain: ReturnType<typeof vi.fn>
    createBuffer: ReturnType<typeof vi.fn>
    createBufferSource: ReturnType<typeof vi.fn>
    createBiquadFilter: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    mockOscillators = []
    mockBufferSources = []

    mockAudioContext = {
      currentTime: 0,
      sampleRate: 44100,
      state: 'suspended',
      destination: {},
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
      createOscillator: vi.fn(() => {
        const osc = {
          type: 'sine',
          frequency: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        }
        mockOscillators.push(osc)
        return osc
      }),
      createGain: vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      })),
      createBuffer: vi.fn((_channels: number, length: number) => ({
        getChannelData: () => new Float32Array(length),
      })),
      createBufferSource: vi.fn(() => {
        const src = {
          buffer: null,
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        }
        mockBufferSources.push(src)
        return src
      }),
      createBiquadFilter: vi.fn(() => ({
        type: 'lowpass',
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      })),
    }

    vi.stubGlobal('window', {
      AudioContext: vi.fn(() => mockAudioContext),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })

    engine = new ReactiveEngine()
    sound = engine.inject(SoundService)
  })

  afterEach(() => {
    sound.destroy()
    vi.unstubAllGlobals()
  })

  it('должен лениво создавать AudioContext, возобновлять его и синтезировать выстрел игрока', () => {
    expect(window.AudioContext).not.toHaveBeenCalled()

    sound.playShoot()

    expect(window.AudioContext).toHaveBeenCalledTimes(1)
    expect(mockAudioContext.resume).toHaveBeenCalledTimes(1)
    expect(mockOscillators).toHaveLength(1)
    expect(mockOscillators[0].type).toBe('sawtooth')
    expect(mockOscillators[0].start).toHaveBeenCalledWith(0)
    expect(mockOscillators[0].stop).toHaveBeenCalledWith(0.12)
  })

  it('должен блокировать воспроизведение звуков при включённом режиме без звука (isMuted)', () => {
    sound.toggleMute()
    expect(sound.isMuted.value).toBe(true)

    sound.playShoot()
    sound.playEnemyShoot()
    sound.playHit(true)
    sound.playExplosion()
    sound.playSuccess()

    expect(window.AudioContext).not.toHaveBeenCalled()
    expect(mockOscillators).toHaveLength(0)
    expect(mockBufferSources).toHaveLength(0)
  })

  it('должен кэшировать буфер белого шума при повторных взрывах', () => {
    sound.playExplosion()
    sound.playExplosion()

    expect(mockAudioContext.createBuffer).toHaveBeenCalledTimes(1)
    expect(mockBufferSources).toHaveLength(2)
    expect(mockBufferSources[0].start).toHaveBeenCalledTimes(1)
    expect(mockBufferSources[1].start).toHaveBeenCalledTimes(1)
  })

  it('должен проигрывать аккорд из 4 нот при вызове playSuccess', () => {
    sound.playSuccess()

    expect(mockOscillators).toHaveLength(4)
    expect(mockOscillators.every((osc) => osc.type === 'triangle')).toBe(true)
    expect(mockOscillators[3].start).toHaveBeenCalledWith(0.24)
  })

    it('должен корректно обрабатывать отсутствие файла на сервере (404 / NetworkError) и вызывать fallback без неперехваченных исключений', async () => {
    const fallbackSpy = vi.fn()
    const createdAudios: Array<{
      src: string
      volume: number
      play: ReturnType<typeof vi.fn>
      cloneNode: ReturnType<typeof vi.fn>
    }> = []

    class MockBrokenAudio {
      public src: string
      public preload = ''
      public volume = 1
      public paused = true
      public currentTime = 0
      public loop = false
      public play = vi.fn().mockRejectedValue(new DOMException('Failed to load because no supported source was found.', 'NotSupportedError'))
      public pause = vi.fn()
      public load = vi.fn()
      public cloneNode = vi.fn(() => {
        const clone = new MockBrokenAudio(this.src)
        createdAudios.push(clone)
        return clone
      })

      constructor(url = '') {
        this.src = url
      }
    }

    vi.stubGlobal('Audio', MockBrokenAudio)

    // 1. Внешний эффект (playAudioUrl) не падает и запускает синтезированный fallback
    sound.playAudioUrl('https://example.com/e', fallbackSpy)
    await Promise.resolve()
    await Promise.resolve()

    expect(fallbackSpy).toHaveBeenCalledTimes(1)

    // 2. Победный трек (playVictory) при ошибке сети откатывается на playVictorySynth()
    sound.playVictory('https://example.com/0', false)
    await Promise.resolve()
    await Promise.resolve()

    expect(mockOscillators.length).toBe(4) // 4 ноты синтезированного аккорда победы
  })

  it('не генерирует AbortError и корректно ставит на паузу трек, если пауза или смена миссии произошли ДО завершения play()', async () => {
    let resolveFirstPlay!: () => void
    const firstPlayPromise = new Promise<void>((res) => {
      resolveFirstPlay = res
    })

    const instances: MockPendingAudio[] = []
    class MockPendingAudio {
      public src: string
      public preload = ''
      public volume = 1
      public paused = true
      public currentTime = 0
      public loop = false
      public play = vi.fn(() => {
        this.paused = false
        return instances.length === 1 ? firstPlayPromise : Promise.resolve()
      })
      public pause = vi.fn(() => {
        this.paused = true
      })
      public load = vi.fn()
      public cloneNode = vi.fn(() => new MockPendingAudio(this.src))

      constructor(url = '') {
        this.src = url
        instances.push(this)
      }
    }

    vi.stubGlobal('Audio', MockPendingAudio)

    // 1. Запускаем фоновую музыку, пока play() ещё висит в pending
    sound.playAmbientMusic('https://example.com/a', 0.3, true)
    const track1 = instances[0]!
    expect(track1.play).toHaveBeenCalledTimes(1)

    // 2. Мгновенно ставим на паузу ДО того, как промис play() зарезолвился
    sound.setMusicPaused(true)
    // Не должно быть немедленного вызова pause() во время pending play(), чтобы избежать AbortError
    expect(track1.pause).not.toHaveBeenCalled()

    // 3. Когда браузер наконец разрешает play(), трек должен автоматически встать на паузу
    resolveFirstPlay()
    await firstPlayPromise
    await Promise.resolve()

    expect(track1.pause).toHaveBeenCalledTimes(1)
    expect(track1.paused).toBe(true)
  })

  it('при быстрой смене ambientMusic или мгновенном старте следующей миссии поверх победы старый трек обрывается без наложения', () => {
    vi.useFakeTimers()

    const instances: MockSyncAudio[] = []
    class MockSyncAudio {
      public src: string
      public preload = ''
      public volume = 1
      public paused = true
      public currentTime = 0
      public loop = false
      public play = vi.fn(() => {
        this.paused = false
        return Promise.resolve()
      })
      public pause = vi.fn(() => {
        this.paused = true
      })
      public load = vi.fn()
      public cloneNode = vi.fn(() => new MockSyncAudio(this.src))

      constructor(url = '') {
        this.src = url
        instances.push(this)
      }
    }

    vi.stubGlobal('Audio', MockSyncAudio)

    // 1. Включается победный трек предыдущей миссии
    sound.playVictory('https://example.com/0', false)
    const victoryTrack = instances[instances.length - 1]!
    expect(victoryTrack.paused).toBe(false)

    // 2. Пользователь мгновенно (через 50 мс) нажимает «Следующая миссия» -> стартует новый ambient
    vi.advanceTimersByTime(50)
    sound.playAmbientMusic('https://example.com/a', 0.25, true)
    const nextAmbientTrack = instances[instances.length - 1]!

    // Прокручиваем таймер кроссфейда (8 * 50 = 400 мс)
    vi.advanceTimersByTime(450)

    expect(victoryTrack.pause).toHaveBeenCalled()
    expect(victoryTrack.paused).toBe(true)
    expect(nextAmbientTrack.paused).toBe(false)

    vi.useRealTimers()
  })

  it('не дублирует и не перезапускает с начала тот же самый ambient-трек при повторных вызовах или триггерах', () => {
    const instances: MockSingleAudio[] = []
    class MockSingleAudio {
      public src: string
      public preload = ''
      public volume = 1
      public paused = true
      public currentTime = 0
      public loop = false
      public play = vi.fn(() => {
        this.paused = false
        return Promise.resolve()
      })
      public pause = vi.fn(() => {
        this.paused = true
      })
      public load = vi.fn()

      constructor(url = '') {
        this.src = url
        instances.push(this)
      }
    }

    vi.stubGlobal('Audio', MockSingleAudio)

    sound.playAmbientMusic('https://example.com/a', 0.2, true)
    const track = instances[0]!
    track.currentTime = 42.5

    // Повторный вызов с тем же URL (например, при переинициализации правила) меняет только громкость, но не сбрасывает позицию
    sound.playAmbientMusic('https://example.com/a', 0.35, true)

    expect(instances).toHaveLength(1)
    expect(track.currentTime).toBe(42.5)
    expect(track.volume).toBeCloseTo(0.175, 5)
    expect(track.play).toHaveBeenCalledTimes(1)
  })

  it('bindLifecycleAudio корректно проигрывает кастомный defeatSoundUrl 1 раз и не даёт паузе заглушить трек поражения', () => {
    const world = engine.inject(WorldService)
    const loop = engine.inject(LoopService)
    const menu = engine.inject(MenuService)
    const scenarios = engine.inject(ScenarioService)

    const playAmbientSpy = vi.spyOn(sound, 'playAmbientMusic').mockImplementation(() => {})
    const setMusicPausedSpy = vi.spyOn(sound, 'setMusicPaused').mockImplementation(() => {})

    const dispose = sound.bindLifecycleAudio({
      isPlayerDead: () => menu.isPlayerDead.value,
      isTimeExpired: () => scenarios.isTimeExpired.value,
      isMissionCompleted: () => scenarios.isMissionCompleted.value,
      isPaused: () => loop.isPaused.value,
      isPlayingScreen: () => menu.screenMode.value === 'playing',
      keepAmbientOnVictory: () => false,
      getDefeatSoundUrl: () => 'https://example.com/1',
    })

    menu.screenMode.value = 'playing'
    world.spawn({ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 40 })
    setMusicPausedSpy.mockClear()

    // Игрок погибает и одновременно срабатывает пауза экрана поражения
    world.damage('player', 40)
    loop.isPaused.value = true

    expect(playAmbientSpy).toHaveBeenCalledTimes(1)
    expect(playAmbientSpy).toHaveBeenCalledWith('https://example.com/1', 0.35, false)
    // После смерти игрока эффект паузы не должен вызывать setMusicPaused(true)
    expect(setMusicPausedSpy).not.toHaveBeenCalledWith(true)

    dispose()
  })

    it('должен сохранять настройки громкости (musicVolume, sfxVolume, isMuted) в localStorage и восстанавливать их при инициализации', async () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: vi.fn((key: string) => store.get(key) ?? null),
      setItem: vi.fn((key: string, val: string) => {
        store.set(key, val)
      }),
      removeItem: vi.fn((key: string) => {
        store.delete(key)
      }),
    })

    const flush = () => new Promise((r) => setTimeout(r, 0))
    await flush()

    // 1. Изменяем громкость и проверяем запись в localStorage
    sound.musicVolume.value = 0.45
    sound.sfxVolume.value = 0.6
    sound.isMuted.value = true
    await flush()

    const savedRaw = store.get(getStorageKey('reactive-3d-engine:audio_v1'))
    expect(savedRaw).toBeTruthy()
    expect(JSON.parse(savedRaw!)).toEqual({
      musicVolume: 0.45,
      sfxVolume: 0.6,
      isMuted: true,
    })

    // 2. Создаём новый экземпляр движка и проверяем восстановление настроек
    const freshEngine = new ReactiveEngine()
    const freshSound = freshEngine.inject(SoundService)

    expect(freshSound.musicVolume.value).toBe(0.45)
    expect(freshSound.sfxVolume.value).toBe(0.6)
    expect(freshSound.isMuted.value).toBe(true)

    await flush()
    freshSound.destroy()
  })

  it('должен масштабировать громкость фоновой музыки и аудио-эффектов в соответствии с musicVolume и sfxVolume', async () => {
    const playedAudios: Array<{ volume: number }> = []

    class MockAudio {
      public src: string
      public preload = ''
      public loop = false
      public currentTime = 0
      public paused = true
      public volume = 1
      constructor(url = '') {
        this.src = url
      }
      public load = vi.fn()
      public play = vi.fn(() => {
        this.paused = false
        playedAudios.push(this)
        return Promise.resolve()
      })
      public pause = vi.fn(() => {
        this.paused = true
      })
      public cloneNode = vi.fn(() => {
        const clone = new MockAudio(this.src)
        return clone
      })
    }

    vi.stubGlobal('Audio', MockAudio as unknown as typeof Audio)

    const flush = () => new Promise((r) => setTimeout(r, 0))
    await flush()

    sound.musicVolume.value = 0.5
    sound.sfxVolume.value = 0.4

    // 1. Фоновая музыка с базовой громкостью 0.8 * musicVolume 0.5 = 0.4
    sound.playAmbientMusic('https://example.com', 0.8, true)
    expect(playedAudios[0]?.volume).toBeCloseTo(0.4, 5)

    // Изменение musicVolume на лету сразу обновляет громкость играющего трека
    sound.musicVolume.value = 0.25
    await flush()
    expect(playedAudios[0]?.volume).toBeCloseTo(0.2, 5)

    // 2. Звуковой эффект по URL с базовой громкостью 0.75 * sfxVolume 0.4 = 0.3
    sound.playAudioUrl('https://example.com')
    expect(playedAudios[1]?.volume).toBeCloseTo(0.3, 5)
  })

})

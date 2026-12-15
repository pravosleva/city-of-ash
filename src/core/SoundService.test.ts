import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { SoundService } from './SoundService'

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
})

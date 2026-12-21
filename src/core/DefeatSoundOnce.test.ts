import { describe, it, expect, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from './WorldService'
import { LoopService } from './LoopService'
import { MenuService } from './MenuService'
import { ScenarioService } from '../scenario/ScenarioService'
import { SoundService } from './SoundService'

describe('SoundService — защита звука поражения от наложения и бесконечного повтора', () => {
  it('playDefeat() блокирует повторное наложение осцилляторов в течение 1.5 сек', () => {
    const engine = new ReactiveEngine()
    const sound = engine.inject(SoundService)

    const createOscillator = vi.fn(() => ({
      type: 'sawtooth',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      disconnect: vi.fn(),
      onended: null,
    }))

    vi.spyOn(sound as unknown as { getAudioContext: () => unknown }, 'getAudioContext').mockReturnValue({
      currentTime: 0,
      destination: {},
      createOscillator,
      createBiquadFilter: () => ({
        type: 'lowpass',
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
      }),
      createGain: () => ({
        gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
      }),
    })

    // Имитируем 10 быстрых вызовов подряд за один кадр/секунду
    for (let i = 0; 10 > i; i++) {
      sound.playDefeat()
    }

    // Должен создаться только 1 осциллятор, а не 10 наложенных друг на друга!
    expect(createOscillator).toHaveBeenCalledTimes(1)
  })

  it('bindLifecycleAudio озвучивает поражение строго 1 раз за раунд и сбрасывается при рестарте', () => {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)
    const loop = engine.inject(LoopService)
    const menu = engine.inject(MenuService)
    const scenarios = engine.inject(ScenarioService)
    const sound = engine.inject(SoundService)

    const playDefeatSpy = vi.spyOn(sound, 'playDefeat').mockImplementation(() => {})
    const stopMusicSpy = vi.spyOn(sound, 'stopMusic').mockImplementation(() => {})

    const dispose = sound.bindLifecycleAudio({
      isPlayerDead: () => menu.isPlayerDead.value,
      isTimeExpired: () => scenarios.isTimeExpired.value,
      isMissionCompleted: () => scenarios.isMissionCompleted.value,
      isPaused: () => loop.isPaused.value,
      isPlayingScreen: () => menu.screenMode.value === 'playing',
      keepAmbientOnVictory: () => Boolean(scenarios.activeScenario.value?.keepAmbientOnVictory),
      getDefeatSoundUrl: () => scenarios.activeDefeatScreen.value?.defeatSoundUrl,
    })

    menu.screenMode.value = 'playing'
    world.spawn({ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 50 })

    // 1. Гибель игрока
    world.damage('player', 50)
    expect(playDefeatSpy).toHaveBeenCalledTimes(1)
    expect(stopMusicSpy).toHaveBeenCalledTimes(1)

    // 2. Вторичные изменения сигналов на экране поражения
    loop.isPaused.value = true
    world.spawn({ id: 'extra-enemy', kind: 'enemy', position: { x: 2, y: 0, z: 2 }, hp: 50 })
    world.despawn('extra-enemy')
    world.damage('player', 10)
    expect(playDefeatSpy).toHaveBeenCalledTimes(1)

    // 3. Рестарт миссии и повторное поражение
    world.clearWorld()
    world.spawn({ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 })
    loop.isPaused.value = false
    world.damage('player', 100)
    expect(playDefeatSpy).toHaveBeenCalledTimes(2)

    dispose()
  })

  it('MenuService озвучивает и логирует поражение строго 1 раз, даже если missionElapsedSec продолжает тикать после смерти игрока', () => {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)
    const menu = engine.inject(MenuService)
    const scenarios = engine.inject(ScenarioService)
    const sound = engine.inject(SoundService)

    const playAudioUrlSpy = vi.spyOn(sound, 'playAudioUrl').mockImplementation(() => {})
    const playDefeatSpy = vi.spyOn(sound, 'playDefeat').mockImplementation(() => {})

    menu.screenMode.value = 'playing'
    world.spawn({ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 50 })

    // 1. Игрок погибает
    world.damage('player', 50)
    expect(menu.isPlayerDead.value).toBe(true)

    // 2. Симулируем 10 кадров игрового цикла после смерти (missionElapsedSec продолжает расти)
    for (let i = 1; 10 >= i; i++) {
      scenarios.missionElapsedSec.value = i * 0.016
    }

    // Должен быть строго 1 вызов звука поражения, а не 11 наложенных друг на друга!
    expect(playAudioUrlSpy.mock.calls.length + playDefeatSpy.mock.calls.length).toBe(1)
  })

})

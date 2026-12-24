import { describe, it, expect, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from './WorldService'
import { LoopService } from './LoopService'
import { MenuService } from './MenuService'
import { ScenarioService } from '../scenario/ScenarioService'
import { SoundService } from './SoundService'
import { AnalyticsService } from './AnalyticsService'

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

  it('MenuService и bindLifecycleAudio озвучивают и логируют поражение строго 1 раз, даже если missionElapsedSec продолжает тикать после смерти игрока', async () => {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)
    const loop = engine.inject(LoopService)
    const menu = engine.inject(MenuService)
    const scenarios = engine.inject(ScenarioService)
    const sound = engine.inject(SoundService)
    const analytics = engine.inject(AnalyticsService)

    const trackSpy = vi.spyOn(analytics, 'trackEvent').mockImplementation(() => {})
    const playDefeatSpy = vi.spyOn(sound, 'playDefeat').mockImplementation(() => {})

    // Дожидаемся асинхронного вызова MenuService.onInit()
    await new Promise((r) => setTimeout(r, 0))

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

    // 1. Игрок погибает
    world.damage('player', 50)
    expect(menu.isPlayerDead.value).toBe(true)

    // 2. Симулируем 10 кадров игрового цикла после смерти (missionElapsedSec продолжает расти)
    for (let i = 1; 10 >= i; i++) {
      scenarios.missionElapsedSec.value = i * 0.016
    }

    // И звук поражения, и событие аналитики mission_fail должны сработать строго 1 раз!
    expect(playDefeatSpy).toHaveBeenCalledTimes(1)
    expect(trackSpy.mock.calls.filter(([name]) => name === 'mission_fail')).toHaveLength(1)

    dispose()
  })

  it('при выходе в главное меню (exitToMenu) после поражения звук/трек проигрыша немедленно останавливается и не играет в меню', async () => {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)
    const loop = engine.inject(LoopService)
    const menu = engine.inject(MenuService)
    const scenarios = engine.inject(ScenarioService)
    const sound = engine.inject(SoundService)

    await new Promise((r) => setTimeout(r, 0))

    const stopMusicSpy = vi.spyOn(sound, 'stopMusic')
    const playDefeatSpy = vi.spyOn(sound, 'playDefeat').mockImplementation(() => {})

    const dispose = sound.bindLifecycleAudio({
      isPlayerDead: () => menu.isPlayerDead.value,
      isTimeExpired: () => scenarios.isTimeExpired.value,
      isMissionCompleted: () => scenarios.isMissionCompleted.value,
      isPaused: () => loop.isPaused.value,
      isPlayingScreen: () => menu.screenMode.value === 'playing',
      keepAmbientOnVictory: () => Boolean(scenarios.activeScenario.value?.keepAmbientOnVictory),
      getDefeatSoundUrl: () => 'https://example.com',
    })

    menu.screenMode.value = 'playing'
    world.spawn({ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 50 })

    // 1. Игрок погибает -> запускается трек поражения
    world.damage('player', 50)
    expect(menu.isPlayerDead.value).toBe(true)

    stopMusicSpy.mockClear()
    playDefeatSpy.mockClear()

    // 2. Игрок нажимает «Выйти в главное меню» на экране поражения
    menu.exitToMenu()

    expect(menu.screenMode.value).toBe('menu')
    // Музыка/трек поражения должны быть остановлены при выходе в меню!
    expect(stopMusicSpy).toHaveBeenCalledTimes(1)
    expect(playDefeatSpy).not.toHaveBeenCalled()

    dispose()
  })

  it('exitToMenu переводит screenMode в menu ДО вызова stopMusic(), исключая повторный запуск трека поражения', async () => {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)
    const menu = engine.inject(MenuService)
    const sound = engine.inject(SoundService)

    await new Promise((r) => setTimeout(r, 0))

    let screenModeDuringStop: string | null = null
    vi.spyOn(sound, 'stopMusic').mockImplementation(() => {
      screenModeDuringStop = menu.screenMode.value
    })

    menu.screenMode.value = 'playing'
    world.spawn({ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 50 })
    world.damage('player', 50)
    expect(menu.isPlayerDead.value).toBe(true)

    menu.exitToMenu()

    expect(screenModeDuringStop).toBe('menu')
  })

})

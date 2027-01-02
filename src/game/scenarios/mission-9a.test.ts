import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../../engine/core/WorldService'
import { SoundService } from '../../engine/core/SoundService'
import { ScenarioService } from '../../engine/scenario/ScenarioService'
import { MISSION_9A } from './mission-9a'

describe('MISSION_9A: Экспресс «Аврора» (Детектив в вагоне-ресторане)', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let scenarios: ScenarioService
  let sound: SoundService

  beforeEach(() => {
    vi.useFakeTimers()
    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    sound = engine.inject(SoundService)

    vi.spyOn(sound, 'stopMusic').mockImplementation(() => {})
    vi.spyOn(sound, 'preloadAudio').mockImplementation(() => {})
    vi.spyOn(sound, 'playAmbientMusic').mockImplementation(() => {})
    vi.spyOn(sound, 'playAudioUrl').mockImplementation(() => {})

    scenarios = engine.inject(ScenarioService)
    scenarios.loadScenario(MISSION_9A)
  })

  afterEach(() => {
    scenarios.stopScenario()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('должен позволять повторно опрашивать начальника поезда и подозреваемых (once: false)', async () => {
    const countessZone = world.getEntity('suspect-countess-talk')!
    expect(countessZone.state.value).toBe('idle')

    // 1-й опрос Графини Морозовой
    countessZone.state.value = 'hacked'
    expect(scenarios.dialog.value?.speaker).toBe('Графиня Морозова')
    expect(scenarios.dialog.value?.text).toContain('23:15')

    // Ждём завершения расчётной паузы чтения длинного диалога (dialogLen * 55 + 1200)
    await vi.advanceTimersByTimeAsync(10500)
    await Promise.resolve()

    expect(scenarios.dialog.value).toBeNull()
    expect(countessZone.state.value).toBe('idle')

    // 2-й опрос того же персонажа срабатывает повторно
    countessZone.state.value = 'hacked'
    expect(scenarios.dialog.value?.speaker).toBe('Графиня Морозова')
  })

  it('должен пройти полный цикл расследования: сбор 3 улик -> разоблачение Полковника Вэнса -> победа', async () => {
    // До сбора улик точка разоблачения отсутствует, а дверь в багажный вагон закрыта
    expect(world.getEntity('poirot-denouement-point')).toBeUndefined()
    expect(world.getEntity('baggage-door')?.state.value).toBe('idle')

    // 1. Осматриваем Улику №1 (Разбитые часы)
    const clue1 = world.getEntity('clue-pocket-watch')!
    clue1.state.value = 'hacked'
    expect(world.flag('clue1', false).value).toBe(true)
    expect(world.getEntity('clue-pocket-watch')).toBeUndefined()
    expect(world.getEntity('poirot-denouement-point')).toBeUndefined()

    // 2. Осматриваем Улику №2 (Пепельница и схема космодрома)
    const clue2 = world.getEntity('clue-cigar-scheme')!
    clue2.state.value = 'hacked'
    expect(world.flag('clue2', false).value).toBe(true)
    expect(world.getEntity('clue-cigar-scheme')).toBeUndefined()
    expect(world.getEntity('poirot-denouement-point')).toBeUndefined()

    // 3. Осматриваем Улику №3 (Золотая пуговица мундира) -> появляется точка оглашения выводов
    const clue3 = world.getEntity('clue-uniform-button')!
    clue3.state.value = 'hacked'
    expect(world.flag('clue3', false).value).toBe(true)
    expect(world.getEntity('clue-uniform-button')).toBeUndefined()

    const denouementPoint = world.getEntity('poirot-denouement-point')
    expect(denouementPoint).toBeDefined()
    expect(scenarios.currentObjective.value).toContain('разоблачите убийцу')

    // 4. Игрок оглашает выводы у барной стойки -> включается слоумо выхода Вэнса без выноса камеры за стены вагона
    denouementPoint!.state.value = 'hacked'

    expect(scenarios.timeScaleOverride.value).toBe(0.35)
    expect(scenarios.cameraFocus.value).toEqual({
      x: -0.4,
      z: -5.2,
      heightScale: 0.72,
      turnSpeed: 2.2,
    })
    expect(world.getEntity('poirot-denouement-point')).toBeUndefined()
    expect(world.getEntity('suspect-colonel-visual')).toBeUndefined()
    expect(world.getEntity('suspect-colonel-talk')).toBeUndefined()
    expect(world.getEntity('boss-colonel-vance')?.isAlive.value).toBe(true)

    // Ждём окончания кат-сцены и длинной реплики Вэнса -> открывается багажный вагон
    await vi.advanceTimersByTimeAsync(12000)
    await Promise.resolve()

    expect(world.getEntity('baggage-door')?.state.value).toBe('open')

    expect(world.getEntity('bar-secret-minigun')).toBeDefined()
    expect(world.getEntity('baggage-zombie-1')).toBeUndefined()
    expect(world.getEntity('baggage-zombie-4')?.isAlive.value).toBe(true)
    expect(world.getEntity('baggage-zombie-6')?.isAlive.value).toBe(true)
    expect(scenarios.isMissionCompleted.value).toBe(false)

    // 5. Побеждаем Полковника Вэнса (450 HP) и всех 3 бегущих зомби (135 HP) -> миссия завершается победой
    world.damage('boss-colonel-vance', 500)
    world.damage('baggage-zombie-4', 150)
    world.damage('baggage-zombie-5', 150)
    expect(scenarios.isMissionCompleted.value).toBe(false)

    world.damage('baggage-zombie-6', 150)
    expect(scenarios.isMissionCompleted.value).toBe(true)
    expect(scenarios.nextMissionId.value).toBe('silent-ridge')
  })
})

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../../engine/core/WorldService'
import { SoundService } from '../../engine/core/SoundService'
import { ScenarioService } from '../../engine/scenario/ScenarioService'
import { MISSION_9B } from './mission-9b'

describe('MISSION_9B: Пепельный городок Сайлент-Ридж (позитивные и негативные сценарии)', () => {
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
    scenarios.loadScenario(MISSION_9B)
  })

  afterEach(() => {
    scenarios.stopScenario()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('негативный сценарий: ворота космодрома заблокированы при неполном сборе предохранителей (0, 1 или 2 из 3)', () => {
    const gate = world.getEntity('cosmodrome-gate')!
    expect(gate.state.value).toBe('idle')
    const denied = gate.meta.deniedMessage as { ru: string; en?: string } | string
    const deniedText = typeof denied === 'string' ? denied : denied.ru
    expect(deniedText).toContain('Соберите все 3 предохранителя')
    expect(scenarios.currentObjective.value).toContain('найдите 3 предохранителя')

    // Собираем только 1-й предохранитель (у клиники) -> флаг установлен, но ворота по-прежнему закрыты
    world.getEntity('fuse-hospital')!.state.value = 'hacked'
    expect(world.flag('fuse1', false).value).toBe(true)
    expect(world.getEntity('fuse-hospital')).toBeUndefined()
    expect(gate.state.value).toBe('idle')
    expect(world.getEntity('boss-pyramid-warden')).toBeUndefined()

    // Собираем 2-й предохранитель (на заправке) -> всё ещё не хватает третьего, ворота закрыты
    world.getEntity('fuse-gas-station')!.state.value = 'hacked'
    expect(world.flag('fuse2', false).value).toBe(true)
    expect(gate.state.value).toBe('idle')
    expect(world.getEntity('boss-pyramid-warden')).toBeUndefined()
  })

  it('должен показывать стартовую подсказку Навигатора при начале движения, а с наступлением ночи выводить тревогу и спавнить Безликих Медсестёр', async () => {
    // До начала движения игрока вступительный диалог ещё не запущен (защита от старта сирены в меню)
    expect(scenarios.dialog.value).toBeNull()

    // Игрок начинает движение -> появляется вступительный диалог Навигатора, а Медсестёр ещё нет
    world.getEntity('player')!.state.value = 'run'
    expect(scenarios.dialog.value?.speaker).toBe('Навигатор')
    expect(scenarios.dialog.value?.text).toContain('3 предохранителя')
    expect(world.getEntity('ash-nurse-1')).toBeUndefined()

    // Ждём завершения стартового диалога с учётом длины текста (~8.3 сек) -> диалог закрывается
    await vi.advanceTimersByTimeAsync(10800)
    expect(scenarios.dialog.value).toBeNull()
    expect(world.getEntity('ash-nurse-1')).toBeUndefined()

    // Ждём 38 сек до сирены + 10 сек до полной темноты после закрытия стартового диалога (48500 мс)
    await vi.advanceTimersByTimeAsync(48500)
    expect(scenarios.dialog.value?.speaker).toBe('ТРЕВОГА')

    expect(scenarios.dialog.value?.text).toContain('опустилась тьма')
    expect(world.getEntity('ash-nurse-1')?.isAlive.value).toBe(true)
    expect(world.getEntity('ash-nurse-2')?.isAlive.value).toBe(true)
    expect(world.getEntity('ash-nurse-3')?.isAlive.value).toBe(true)
  })

  it('негативный сценарий: при гибели игрока или живом боссе победа не засчитывается даже при открытых воротах', () => {
    // Собираем все 3 предохранителя -> ворота открываются, появляется Палач с Пирамидой
    world.getEntity('fuse-hospital')!.state.value = 'hacked'
    world.getEntity('fuse-gas-station')!.state.value = 'hacked'
    world.getEntity('fuse-square')!.state.value = 'hacked'

    expect(world.getEntity('cosmodrome-gate')?.state.value).toBe('open')
    expect(world.getEntity('boss-pyramid-warden')?.isAlive.value).toBe(true)
    expect(scenarios.currentObjective.value).toContain('Одолейте Палача с Пирамидой')

    // Игрок забегает в зону шаттла, НЕ убив босса -> победа не срабатывает
    world.playerZone.value = 'cosmodrome-shuttle'
    expect(scenarios.isMissionCompleted.value).toBe(false)

    // Игрок погибает в бою -> isAlive = false, статус поражения фиксируется в defeatScreen
    world.damage('player', 150)
    expect(world.getEntity('player')?.isAlive.value).toBe(false)
    expect(scenarios.isMissionCompleted.value).toBe(false)
    expect(scenarios.activeDefeatScreen.value?.title).toContain('Тьма поглотила Сайлент-Ридж')
  })

  it('позитивный сценарий: сбор 3 предохранителей -> победа над Палачом -> посадка на шаттл к Миссии 10', () => {
    world.getEntity('fuse-hospital')!.state.value = 'hacked'
    world.getEntity('fuse-gas-station')!.state.value = 'hacked'
    world.getEntity('fuse-square')!.state.value = 'hacked'

    expect(world.getEntity('cosmodrome-gate')?.state.value).toBe('open')
    expect(scenarios.dialog.value?.speaker).toBe('Навигатор')
    expect(scenarios.dialog.value?.text).toContain('ворота космодрома открыты')

    // Побеждаем Палача с Пирамидой
    world.damage('boss-pyramid-warden', 400)
    expect(world.getEntity('boss-pyramid-warden')?.isAlive.value).toBe(false)
    expect(scenarios.isMissionCompleted.value).toBe(false)

    // Входим в шлюз шаттла -> миссия завершена с переходом к orbital-zenith
    world.playerZone.value = 'cosmodrome-shuttle'
    expect(scenarios.isMissionCompleted.value).toBe(true)
    expect(scenarios.nextMissionId.value).toBe('orbital-zenith')
  })
})

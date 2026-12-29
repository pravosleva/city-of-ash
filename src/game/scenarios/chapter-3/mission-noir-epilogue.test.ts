import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../../../engine/core/WorldService'
import { LoopService } from '../../../engine/core/LoopService'
import { SoundService } from '../../../engine/core/SoundService'
import { ScenarioService } from '../../../engine/scenario/ScenarioService'
import { CHAPTER_3_MISSION_NOIR_EPILOGUE } from './mission-noir-epilogue'

describe('CHAPTER_3_MISSION_NOIR_EPILOGUE — сценарные ветвления и доступность дверей', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let loop: LoopService
  let scenarios: ScenarioService
  let rafCallback: FrameRequestCallback | null = null
  let fakeNow = 1000

  beforeEach(async () => {
    vi.useFakeTimers()
    rafCallback = null
    fakeNow = 1000

    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafCallback = cb
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    vi.spyOn(performance, 'now').mockImplementation(() => fakeNow)

    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    loop = engine.inject(LoopService)
    scenarios = engine.inject(ScenarioService)
    engine.inject(SoundService).isMuted.value = true

    scenarios.loadScenario(CHAPTER_3_MISSION_NOIR_EPILOGUE)
    loop.onFrame((dt) => {
      scenarios.missionElapsedSec.value += dt
    })
    loop.start()
    await vi.advanceTimersByTimeAsync(0)
  })

  afterEach(() => {
    loop.stop()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  const tick = async (ms: number) => {
    const steps = Math.max(1, Math.ceil(ms / 50))
    const stepMs = ms / steps
    for (let i = 0; steps > i; i++) {
      fakeNow += stepMs
      if (rafCallback) {
        const cb = rafCallback
        rafCallback = null
        cb(fakeNow)
      }
      await vi.advanceTimersByTimeAsync(stepMs)
    }
  }

  /** Вспомогательный хелпер: переносит игрока в логическую триггерную зону по её zoneName (без привязки к координатам) */
  const enterTriggerZone = (zoneName: string) => {
    const trigger = Array.from(world.getAllEntities()).find((e) => e.meta.zoneName === zoneName)
    expect(trigger).toBeDefined()
    const player = world.getEntity('player')!
    player.pos.x = trigger!.pos.x
    player.pos.z = trigger!.pos.z
    world.playerZone.value = zoneName
  }

  it('должен удерживать ворота завода «Тайфун» закрытыми до звонка по таксофону и блокировать электрощит клуба на старте', async () => {
    await tick(100)

    const foundryGate = world.getEntity('foundry-inner-gate')
    const clubBreaker = world.getEntity('club-backdoor-breaker')

    expect(foundryGate?.state.value).toBe('idle')
    // На старте электрощит чёрного хода переведён в hacked, чтобы игрок не мог открыть клуб до зачистки стройплощадки
    expect(clubBreaker?.state.value).toBe('hacked')

    // Попытка открыть ворота завода напрямую без звонка Дэну сбрасывается предохранителем обратно в idle
    foundryGate!.state.value = 'open'
    await tick(100)
    expect(world.getEntity('foundry-inner-gate')?.state.value).toBe('idle')
  })

  it('должен открывать ворота завода после звонка по таксофону и разоблачать Маркуса после взлома главного сервера', async () => {
    await tick(100)

    // 1. Активируем уличный таксофон -> открываются и удаляются ворота завода «Тайфун»
    world.getEntity('payphone-main')!.state.value = 'hacked'
    await tick(150)

    expect(world.flag('foundryGateUnlocked', false).value).toBe(true)
    expect(world.getEntity('foundry-inner-gate')).toBeUndefined()

    // 2. Взламываем главный сервер завода -> выставляется флаг разоблачения Маркуса
    world.getEntity('factory-intel-terminal')!.state.value = 'hacked'
    await tick(150)

    expect(world.flag('marcusExposed', false).value).toBe(true)
  })

  it('должен спавнить второго робота ED-209 с задержкой 28 секунд и разблокировать электрощит клуба только после гибели всех 3 боссов стройплощадки', async () => {
    await tick(100)

    // Проходим ветку таксофона и завода
    world.getEntity('payphone-main')!.state.value = 'hacked'
    await tick(100)
    world.getEntity('factory-intel-terminal')!.state.value = 'hacked'
    await tick(100)

    // Перемещаем игрока в зону засады на стройплощадке по её имени (без привязки к числам координат)
    enterTriggerZone('deal-ambush-zone')
    await tick(150)

    expect(world.flag('siteBossesSpawned', false).value).toBe(true)
    expect(world.getEntity('ep-site-eldritch-v3')).toBeDefined()
    expect(world.getEntity('ep-site-ed209-alpha')).toBeDefined()
    // Второй робот ещё не появился до истечения 28 секунд
    expect(world.getEntity('ep-site-ed209-beta')).toBeUndefined()

    // Убиваем первых двух боссов — электрощит клуба всё ещё заблокирован, пока не появится и не погибнет второй ED-209
    world.damage('ep-site-eldritch-v3', 99999)
    world.damage('ep-site-ed209-alpha', 99999)
    await tick(150)
    expect(world.getEntity('club-backdoor-breaker')?.state.value).toBe('hacked')

    // Проматываем 28 секунд -> появляется второй робот ED-209
    await tick(28100)
    expect(world.getEntity('ep-site-ed209-beta')).toBeDefined()

    // Уничтожаем второго робота -> электрощит чёрного хода клуба разблокируется ('idle')
    world.damage('ep-site-ed209-beta', 99999)
    await tick(150)

    expect(world.flag('siteBossesDefeated', false).value).toBe(true)
    expect(world.getEntity('club-backdoor-breaker')?.state.value).toBe('idle')
  })

  it('должен открывать чёрный ход клуба, отключать турели при гибели Маркуса и завершать кампанию кинематографичным финалом', async () => {
    await tick(100)

    // Быстро продвигаем предварительные этапы до разблокировки электрощита клуба
    world.getEntity('payphone-main')!.state.value = 'hacked'
    await tick(100)
    world.getEntity('factory-intel-terminal')!.state.value = 'hacked'
    await tick(100)

    enterTriggerZone('deal-ambush-zone')
    await tick(150)
    world.damage('ep-site-eldritch-v3', 99999)
    world.damage('ep-site-ed209-alpha', 99999)
    await tick(28100)
    world.damage('ep-site-ed209-beta', 99999)
    await tick(150)

    // Отключаем разблокированный электрощит чёрного хода -> открывается дверь, выезжают турели и спавнится Маркус
    world.getEntity('club-backdoor-breaker')!.state.value = 'hacked'
    await tick(800)

    expect(world.flag('marcusRaidStarted', false).value).toBe(true)
    expect(world.getEntity('club-back-door')).toBeUndefined()
    expect(world.getEntity('club-alley-turret-w')?.isAlive.value).toBe(true)
    expect(world.getEntity('club-alley-turret-e')?.isAlive.value).toBe(true)
    expect(world.getEntity('villain-marcus')?.isAlive.value).toBe(true)

    // Ликвидируем Маркуса (не трогая турели) -> турели автоматически уничтожаются, спавнится голова и миссия завершается победой
    world.damage('villain-marcus', 99999)
    await tick(150)

    expect(world.flag('marcusEliminated', false).value).toBe(true)
    expect(world.getEntity('marcus-severed-head')).toBeDefined()
    expect(world.getEntity('club-alley-turret-w')?.isAlive.value).toBe(false)
    expect(world.getEntity('club-alley-turret-e')?.isAlive.value).toBe(false)

    // Проматываем длительность слоумо и трёх финальных реплик (~24 сек с учётом computeReadDurationMs) -> автоматическое завершение миссии
    await tick(26000)
    expect(scenarios.isMissionCompleted.value).toBe(true)
  })
})

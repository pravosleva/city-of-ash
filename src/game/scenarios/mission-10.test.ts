import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../../engine/core/WorldService'
import { ScenarioService } from '../../engine/scenario/ScenarioService'
import { MISSION_10 } from './mission-10'

describe('MISSION_10: Орбитальная станция «Зенит-9»', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let scenarios: ScenarioService

  beforeEach(() => {
    vi.useFakeTimers()
    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    scenarios = engine.inject(ScenarioService)
    scenarios.loadScenario(structuredClone(MISSION_10))
  })

  afterEach(() => {
    scenarios.stopScenario()
    vi.useRealTimers()
  })

  it('должен разрушить криокапсулу bio-tank-1 на 5-й секунде, сгенерировать осколки и выпустить зомби', async () => {
    // До 5-й секунды капсула цела, осколков и сбежавшего зомби нет
    expect(world.getEntity('bio-tank-1')).toBeDefined()
    expect(world.getEntity('bio-tank-1-broken')).toBeUndefined()
    expect(world.getEntity('bio-tank-1-escapee')).toBeUndefined()
    expect(scenarios.lastExplosion.value).toBeNull()

    // Проматываем время миссии до 5.0 секунд
    scenarios.missionElapsedSec.value = 5.0
    await vi.advanceTimersByTimeAsync(0)

    // 1. Целая капсула удалена, появилась разбитая оболочка
    expect(world.getEntity('bio-tank-1')).toBeUndefined()
    expect(world.getEntity('bio-tank-1-broken')).toBeDefined()

    // 2. Сгенерировано событие взрыва/осколков в координатах капсулы (-11, 0.9, 37)
    const explosion = scenarios.lastExplosion.value
    expect(explosion).not.toBeNull()
    expect(explosion?.x).toBe(-11)
    expect(explosion?.z).toBe(37)
    expect(explosion?.color).toBe(0xa855f7)

    // 3. Из капсулы появился агрессивный зомби-лаборант
    const escapee = world.getEntity('bio-tank-1-escapee')
    expect(escapee).toBeDefined()
    expect(escapee?.kind).toBe('enemy')
    expect(escapee?.isAlive.value).toBe(true)
  })

  it('должен при уничтожении 5 генераторов выпустить Химеру, взорвать стол с мониторами и убить учёного', async () => {
    expect(world.getEntity('control-monitors-desk')).toBeDefined()
    expect(world.getEntity('lead-scientist-npc')).toBeDefined()
    expect(world.getEntity('fallen-lead-scientist')).toBeUndefined()

    // Уничтожаем все 5 генераторов вокруг командного пункта
    for (let i = 1; 5 >= i; i++) {
      const gen = world.getEntity(`omega-gen-${i}`)
      expect(gen).toBeDefined()
      gen!.isAlive.value = false
    }
    await vi.advanceTimersByTimeAsync(0)

    // Шлюз открылся сразу
    expect(world.getEntity('omega-boss-gate')?.state.value).toBe('open')

    // Ждём 450 мс предпрорывной паузы -> Нулевой Инкубатор взрывается и появляется Химера
    await vi.advanceTimersByTimeAsync(500)
    expect(world.getEntity('omega-zero-incubator-core')).toBeUndefined()
    expect(world.getEntity('omega-zero-incubator-broken')).toBeDefined()
    expect(world.getEntity('boss-omega-chimera')).toBeDefined()

    // Ждём ещё 650 мс рывка Химеры до командного пункта -> стол взорван и учёный погиб
    await vi.advanceTimersByTimeAsync(700)
    expect(world.getEntity('control-monitors-desk')).toBeUndefined()
    expect(scenarios.lastExplosion.value?.z).toBe(-35)

    // Учёный погиб и заменён на лежащее тело
    expect(world.getEntity('lead-scientist-npc')).toBeUndefined()
    expect(world.getEntity('fallen-lead-scientist')).toBeDefined()
  })

  it('должен убить Главного инженера в стыковочном шлюзе, если Химера приблизится к нему (entity.distanceTo)', async () => {
    expect(world.getEntity('chief-engineer-visual')).toBeDefined()
    expect(world.getEntity('fallen-chief-engineer')).toBeUndefined()

    // Выпускаем Химеру (уничтожаем 5 генераторов)
    for (let i = 1; 5 >= i; i++) {
      world.getEntity(`omega-gen-${i}`)!.isAlive.value = false
    }
    await vi.advanceTimersByTimeAsync(500)

    const chimera = world.getEntity('boss-omega-chimera')!
    expect(chimera).toBeDefined()

    // Перемещаем Химеру вплотную к Главному инженеру (-4.2, 48) и обновляем тик времени
    chimera.pos.x = -4.2
    chimera.pos.z = 46.5
    scenarios.missionElapsedSec.value += 0.1
    await vi.advanceTimersByTimeAsync(0)

    expect(world.getEntity('chief-engineer-visual')).toBeUndefined()
    expect(world.getEntity('fallen-chief-engineer')).toBeDefined()
    expect(scenarios.dialog.value?.text).toContain('Главный инженер')
  })

  it('должен при победе над Химерой запустить слоумо, взорвать капсулы, затемнить экран и завершить миссию', async () => {
    // Уничтожаем 5 генераторов -> открывается шлюз и появляется Химера
    for (let i = 1; 5 >= i; i++) {
      world.getEntity(`omega-gen-${i}`)!.isAlive.value = false
    }
    await vi.advanceTimersByTimeAsync(3700)
    expect(scenarios.isCutscene.value).toBe(false)

    // Убиваем финального босса
    const chimera = world.getEntity('boss-omega-chimera')!
    chimera.isAlive.value = false
    await vi.advanceTimersByTimeAsync(0)

    // 1. Сразу после гибели Химеры включились кат-сцена, слоумо и фокус камеры, взорвалась первая капсула
    expect(scenarios.isCutscene.value).toBe(true)
    expect(scenarios.timeScaleOverride.value).toBe(0.28)
    expect(scenarios.cameraFocus.value?.z).toBe(-52)
    expect(scenarios.screenFade.value).toBe(0)
    expect(world.getEntity('omega-pod-nw')).toBeUndefined()
    expect(scenarios.isMissionCompleted.value).toBe(false)

    // 2. После цепной детонации (350 + 400 = 750 мс) взорваны остальные капсулы/консоль, экран не перекрыт затемнением
    await vi.advanceTimersByTimeAsync(800)
    expect(world.getEntity('omega-pod-ne')).toBeUndefined()
    expect(world.getEntity('omega-rear-console')).toBeUndefined()
    expect(scenarios.screenFade.value).toBe(0)
    expect(scenarios.isMissionCompleted.value).toBe(false)

    // 3. После завершения слоумо и паузы (ещё 1450 мс) миссия завершена, а экран победы и титры полностью видны
    await vi.advanceTimersByTimeAsync(1500)
    expect(scenarios.timeScaleOverride.value).toBe(1)
    expect(scenarios.screenFade.value).toBe(0)
    expect(scenarios.isMissionCompleted.value).toBe(true)
  })

})

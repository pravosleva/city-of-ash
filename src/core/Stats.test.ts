import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from './WorldService'
import { InputService } from './InputService'
import { LoopService } from './LoopService'
import { CombatService } from './CombatService'
import { SoundService } from './SoundService'
import { ScenarioService } from '../scenario/ScenarioService'

function setupFakeRaf() {
  let currentTime = 1000
  let tickCallback: FrameRequestCallback | null = null

  vi.spyOn(performance, 'now').mockImplementation(() => currentTime)
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    tickCallback = cb
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {
    tickCallback = null
  })

  return {
    step(dtMs: number) {
      currentTime += dtMs
      tickCallback?.(currentTime)
    },
  }
}

describe('CombatService & LoopService — боевая статистика и время миссии', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let input: InputService
  let loop: LoopService
  let combat: CombatService
  let scenarios: ScenarioService
  let sound: SoundService

  beforeEach(() => {
    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    input = engine.inject(InputService)
    loop = engine.inject(LoopService)
    scenarios = engine.inject(ScenarioService)
    sound = engine.inject(SoundService)

    vi.spyOn(sound, 'playShoot').mockImplementation(() => {})
    vi.spyOn(sound, 'playPlasmaShoot').mockImplementation(() => {})
    vi.spyOn(sound, 'playHit').mockImplementation(() => {})
    vi.spyOn(sound, 'playExplosion').mockImplementation(() => {})
    vi.spyOn(sound, 'stopMusic').mockImplementation(() => {})
    vi.spyOn(sound, 'preloadAudio').mockImplementation(() => {})
    vi.spyOn(sound, 'playAmbientMusic').mockImplementation(() => {})
    vi.spyOn(sound, 'playObjectiveUpdate').mockImplementation(() => {})

    combat = engine.inject(CombatService)
  })

  afterEach(() => {
    loop.stop()
    scenarios.stopScenario()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('корректно считает выстрелы, попадания, нанесённый урон и уничтоженных врагов', () => {
    world.setBounds({ width: 50, depth: 50 })
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    // Враг с 40 HP прямо по линии огня (-Z) на дистанции 3 единицы
    world.spawn({
      id: 'enemy-1',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 1 },
      hp: 40,
      size: { x: 1, y: 1.5, z: 1 },
    })

    const raf = setupFakeRaf()
    loop.start()

    // 1. Делаем первый выстрел (20 урона) и отпускаем кнопку огня
    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    raf.step(20)
    vi.spyOn(input, 'isPressed').mockReturnValue(false)

    expect(combat.shotsFired.value).toBe(1)

    // Проматываем полёт пули и откат оружия (9 * 30 = 270 мс > cooldown 260 мс)
    for (let i = 0; i < 9; i++) {
      raf.step(30)
    }

    expect(combat.shotsHit.value).toBe(1)
    expect(combat.totalDamageDealt.value).toBe(20)
    expect(combat.enemiesDefeated.value).toBe(0)

    // 2. Делаем один выстрел мимо (разворачиваем прицел в сторону +X)
    input.cameraMode.value = 'fps'
    input.yaw = -Math.PI / 2
    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    raf.step(20)
    vi.spyOn(input, 'isPressed').mockReturnValue(false)

    expect(combat.shotsFired.value).toBe(2)

    // Ждём откат затвора (7 * 40 = 280 мс > 260 мс) перед 3-м выстрелом
    for (let i = 0; i < 7; i++) {
      raf.step(40)
    }

    // 3. Возвращаем прицел на врага (-Z) и добиваем вторым попаданием
    input.yaw = 0
    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    raf.step(20)
    vi.spyOn(input, 'isPressed').mockReturnValue(false)

    for (let i = 0; i < 6; i++) {
      raf.step(30)
    }

    expect(combat.shotsFired.value).toBe(3)
    expect(combat.shotsHit.value).toBe(2)
    expect(combat.totalDamageDealt.value).toBe(40)
    expect(combat.enemiesDefeated.value).toBe(1)
  })

  it('учитывает 5 выпущенных зарядов в shotsFired при выстреле из плазмогана', () => {
    world.setBounds({ width: 50, depth: 50 })
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
    })

    combat.hasPlasmaWeapon.value = true
    combat.switchWeapon('plasma')

    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    const raf = setupFakeRaf()
    loop.start()
    raf.step(20)

    expect(combat.shotsFired.value).toBe(5)
  })

  it('накапливает missionElapsedSec только во время активной игры (не на паузе) и сбрасывает при загрузке нового сценария', () => {
    scenarios.loadScenario({
      id: 'timer-stat-test',
      title: 'Тест таймера статистики',
      initialObjective: 'Старт',
      entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 }],
      rules: [],
    })

    const raf = setupFakeRaf()
    loop.start()

    // 10 кадров по 50 мс = 0.50 сек чистого времени
    for (let i = 0; i < 10; i++) {
      raf.step(50)
    }
    expect(scenarios.missionElapsedSec.value).toBeCloseTo(0.5, 2)

    // Ставим на паузу -> время не должно увеличиваться
    loop.isPaused.value = true
    for (let i = 0; i < 10; i++) {
      raf.step(50)
    }
    expect(scenarios.missionElapsedSec.value).toBeCloseTo(0.5, 2)

    // Снимаем паузу -> время снова идёт
    loop.isPaused.value = false
    raf.step(50)
    expect(scenarios.missionElapsedSec.value).toBeCloseTo(0.55, 2)

    // Перезагрузка сценария обнуляет статистику и время
    scenarios.loadScenario({
      id: 'timer-stat-test',
      title: 'Тест таймера статистики',
      initialObjective: 'Старт',
      entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 }],
      rules: [],
    })
    expect(scenarios.missionElapsedSec.value).toBe(0)
    expect(combat.shotsFired.value).toBe(0)
  })
})

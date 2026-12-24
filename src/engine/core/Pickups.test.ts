import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from './WorldService'
import { InputService } from './InputService'
import { LoopService } from './LoopService'
import { CombatService } from './CombatService'
import { SoundService } from './SoundService'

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

describe('CombatService — подбираемые бонусы (medkit & overdrive)', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let input: InputService
  let loop: LoopService
  let combat: CombatService
  let sound: SoundService

  beforeEach(() => {
    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    input = engine.inject(InputService)
    loop = engine.inject(LoopService)
    sound = engine.inject(SoundService)

    vi.spyOn(sound, 'playShoot').mockImplementation(() => {})
    vi.spyOn(sound, 'playHit').mockImplementation(() => {})
    vi.spyOn(sound, 'playExplosion').mockImplementation(() => {})
    vi.spyOn(sound, 'playObjectiveUpdate').mockImplementation(() => {})
    vi.spyOn(sound, 'playTerminalHack').mockImplementation(() => {})

    combat = engine.inject(CombatService)
  })

  afterEach(() => {
    loop.stop()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('аптечка (medkit) не тратится при полном HP и восстанавливает здоровье при ранении', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
      color: 0x38bdf8,
    })

    world.spawn({
      id: 'medkit-1',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 0.4, y: 0, z: 0 }, // Внутри радиуса подбора 1.15
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 45 },
    })

    const raf = setupFakeRaf()
    loop.start()

    // 1. При полном здоровье (100/100) аптечка остаётся на карте
    raf.step(16)
    expect(world.getEntity('medkit-1')?.isActive.value).toBe(true)
    expect(player.hp.value).toBe(100)

    // 2. Игрок получает урон -> здоровье падает до 40
    world.damage('player', 60)
    expect(player.hp.value).toBe(40)

    // 3. На следующем тике аптечка подбирается (+45 HP -> 85 HP) и исчезает
    raf.step(16)
    expect(player.hp.value).toBe(85)
    expect(world.getEntity('medkit-1')?.isActive.value ?? false).toBe(false)
    expect(sound.playObjectiveUpdate).toHaveBeenCalledTimes(1)
  })

  it('аптечка не превышает maxHp игрока', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
      color: 0x38bdf8,
    })
    world.damage('player', 15) // 85 HP

    world.spawn({
      id: 'medkit-big',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 0, y: 0, z: 0 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 50 },
    })

    const raf = setupFakeRaf()
    loop.start()
    raf.step(16)

    expect(player.hp.value).toBe(100)
    expect(world.getEntity('medkit-big')).toBeUndefined()
  })

  it('модуль OVERDRIVE ускоряет стрельбу, усиливает пули (25 урона, золотой цвет) и отсчитывает таймер', () => {
    world.setBounds({ width: 50, depth: 50 })
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
      color: 0x38bdf8,
    })

    world.spawn({
      id: 'pickup-od',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 0.2, y: 0, z: 0 },
      color: 0xfbbf24,
      meta: { pickupType: 'overdrive', durationSec: 2 },
    })

    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    combat.drawWeapon(true)
    
    const raf = setupFakeRaf()
    loop.start()

    // Первый кадр: подбор бонуса + первый выстрел в режиме OVERDRIVE
    raf.step(20)

    expect(world.getEntity('pickup-od')).toBeUndefined()
    expect(combat.overdriveRemainingSec.value).toBeCloseTo(2, 2)
    expect(sound.playTerminalHack).toHaveBeenCalledTimes(1)

    const bullets = combat.getProjectiles()
    expect(bullets.length).toBe(1)
    expect(bullets[0].damage).toBe(26)
    expect(bullets[0].color).toBe(0xfbbf24)

    // Через 0.16 сек (обычный кулдаун 0.28 ещё не прошёл, но OVERDRIVE 0.14 уже готов) -> второй выстрел
    for (let i = 0; i < 4; i++) {
      raf.step(40) // +160 мс
    }
    expect(combat.getProjectiles().length).toBe(2)

    // Спустя ещё 2 секунды бонус заканчивается (отпускаем курок на время ожидания, чтобы не расстрелять весь запас)
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    for (let i = 0; i < 50; i++) {
      raf.step(40) // +2000 мс
    }
    expect(combat.overdriveRemainingSec.value).toBe(0)

    // Нажимаем огонь снова и проверяем, что свежий снаряд вернулся к стандарту (20 урона, 0x38bdf8)
    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    raf.step(40)
    const latestBullet = combat.getProjectiles().at(-1)!
    expect(latestBullet.damage).toBe(20)
    expect(latestBullet.color).toBe(0x38bdf8)
  })

  it('очистка мира (clearWorld) сбрасывает активный таймер OVERDRIVE и снаряды', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
      color: 0x38bdf8,
    })
    world.spawn({
      id: 'pickup-od',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 0, y: 0, z: 0 },
      color: 0xfbbf24,
      meta: { pickupType: 'overdrive', durationSec: 10 },
    })

    const raf = setupFakeRaf()
    loop.start()
    raf.step(16)

    expect(combat.overdriveRemainingSec.value).toBeGreaterThan(9)

    world.clearWorld()
    expect(combat.overdriveRemainingSec.value).toBe(0)
    expect(combat.getProjectiles().length).toBe(0)
  })
})

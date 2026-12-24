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

describe('CombatService — арсенал, магазины, перезарядка и плазмоган', () => {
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
    vi.spyOn(sound, 'playPlasmaShoot').mockImplementation(() => {})
    vi.spyOn(sound, 'playReloadStart').mockImplementation(() => {})
    vi.spyOn(sound, 'playReloadFinish').mockImplementation(() => {})
    vi.spyOn(sound, 'playEmptyClick').mockImplementation(() => {})
    vi.spyOn(sound, 'playObjectiveUpdate').mockImplementation(() => {})
    vi.spyOn(sound, 'playTerminalHack').mockImplementation(() => {})

    combat = engine.inject(CombatService)
  })

  afterEach(() => {
    loop.stop()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('расходует патроны в обойме карабина и запускает автоматическую перезарядку по окончании магазина', () => {
    world.setBounds({ width: 60, depth: 60 })
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
    })

    // Оставляем в обойме 2 патрона и 10 в запасе
    combat.blasterClip.value = 2
    combat.blasterReserve.value = 10

    combat.drawWeapon(true)

    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    const raf = setupFakeRaf()
    loop.start()

    // 1-й выстрел: в обойме остаётся 1 патрон
    raf.step(30)
    expect(combat.blasterClip.value).toBe(1)
    expect(combat.isReloading.value).toBe(false)

    // Ждём окончания кулдауна (0.26с) и делаем 2-й выстрел -> обойма пуста (0), запускается автоперезарядка
    for (let i = 0; i < 7; i++) {
      raf.step(40) // +280 мс
    }
    expect(combat.blasterClip.value).toBe(0)
    expect(combat.isReloading.value).toBe(true)
    expect(sound.playReloadStart).toHaveBeenCalledTimes(1)

    // Отпускаем огонь и проматываем время перезарядки (1.05с -> ~28 шагов по 40 мс)
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    for (let i = 0; i < 28; i++) {
      raf.step(40)
    }

    expect(combat.isReloading.value).toBe(false)
    expect(combat.blasterClip.value).toBe(10)
    expect(combat.blasterReserve.value).toBe(0)
    expect(sound.playReloadFinish).toHaveBeenCalledTimes(1)
  })

  it('издаёт пустой щелчок (playEmptyClick), если обойма и запас полностью пусты', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
    })

    combat.blasterClip.value = 0
    combat.blasterReserve.value = 0

    combat.drawWeapon(true)

    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    const raf = setupFakeRaf()
    loop.start()
    raf.step(30)

    expect(combat.getProjectiles().length).toBe(0)
    expect(combat.isReloading.value).toBe(false)
    expect(sound.playEmptyClick).toHaveBeenCalledTimes(1)
  })

  it('блокирует переключение на плазмоган до его разблокировки и выпускает веер из 5 зарядов после открытия', () => {
    world.setBounds({ width: 60, depth: 60 })
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
    })

    // 1. По умолчанию плазмоган закрыт
    expect(combat.hasPlasmaWeapon.value).toBe(false)
    combat.switchWeapon('plasma')
    expect(combat.currentWeapon.value).toBe('blaster')

    // 2. Разблокируем плазмоган и переключаемся на него
    combat.hasPlasmaWeapon.value = true
    combat.switchWeapon('plasma')
    expect(combat.currentWeapon.value).toBe('plasma')

    // 3. Выстрел из плазмогана создаёт 5 фиолетовых снарядов и тратит 1 заряд обоймы
    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    const raf = setupFakeRaf()
    loop.start()
    raf.step(30)

    expect(combat.plasmaClip.value).toBe(3)
    expect(sound.playPlasmaShoot).toHaveBeenCalledTimes(1)

    const bullets = combat.getProjectiles()
    expect(bullets.length).toBe(5)
    expect(bullets.every((b) => b.damage === 14 && b.color === 0xa855f7)).toBe(true)
  })

  it('подбор ящиков ammo-blaster и ammo-plasma пополняет запас патронов и открывает плазмоган при первом подборе', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
    })

    combat.blasterReserve.value = 10

    world.spawn({
      id: 'box-blaster',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 0.3, y: 0, z: 0 },
      meta: { pickupType: 'ammo-blaster', ammoAmount: 24 },
    })

    world.spawn({
      id: 'box-plasma',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 0, y: 0, z: 0.3 },
      meta: { pickupType: 'ammo-plasma', ammoAmount: 8 },
    })

    const raf = setupFakeRaf()
    loop.start()
    raf.step(16)

    // Пополнены патроны карабина (10 + 24 = 34) и впервые открыт плазмоган с переключением на него
    expect(combat.blasterReserve.value).toBe(34)
    expect(combat.hasPlasmaWeapon.value).toBe(true)
    expect(combat.currentWeapon.value).toBe('plasma')
  })

  it('пропускает пули сквозь простреливаемые препятствия (bulletPassable: true) и блокирует об обычные стены', () => {
    world.setBounds({ width: 60, depth: 60 })
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
    })

    // 1. Простреливаемая перегородка на пути пули (z = -2)
    world.spawn({
      id: 'wooden-partition',
      kind: 'prop',
      position: { x: 0, y: 0, z: -2 },
      size: { x: 2, y: 2, z: 0.3 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, bulletPassable: true },
    })

    // 2. Враг за простреливаемой перегородкой (z = -4)
    const enemy = world.spawn({
      id: 'enemy-behind-partition',
      kind: 'enemy',
      position: { x: 0, y: 0, z: -4 },
      hp: 50,
    })

    combat.drawWeapon(true)
    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    const raf = setupFakeRaf()
    loop.start()

    // Выстрел по умолчанию летит вдоль -Z (lastAim = { x: 0, z: -1 })
    raf.step(30)
    expect(combat.getProjectiles().length).toBe(1)

    // Проматываем ~250 мс (скорость пули 18 ед/с -> пролетает ~4.5 ед., проходит сквозь z=-2 и попадает во врага на z=-4)
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    for (let i = 0; i < 6; i++) {
      raf.step(40)
    }

    expect(enemy.hp.value).toBe(30) // 50 - 20 урона от карабина
    expect(combat.getProjectiles().length).toBe(0)

    // 3. Теперь ставим обычную глухую стену (без bulletPassable) перед врагом (z = -2)
    world.spawn({
      id: 'concrete-wall',
      kind: 'prop',
      position: { x: 0, y: 0, z: -2 },
      size: { x: 2, y: 2, z: 0.3 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    })

    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    for (let i = 0; i < 8; i++) {
      raf.step(40) // дожидаемся кулдауна (0.26с) и стреляем
    }
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    for (let i = 0; i < 6; i++) {
      raf.step(40)
    }

    // Пуля остановилась о бетонную стену, здоровье врага не изменилось
    expect(enemy.hp.value).toBe(30)
  })

})

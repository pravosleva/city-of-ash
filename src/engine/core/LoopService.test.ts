import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { InputService } from './InputService'
import { LoopService } from './LoopService'
import { WorldService } from './WorldService'

describe('LoopService', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let input: InputService
  let loop: LoopService
  let rafCallback: FrameRequestCallback | null = null

  beforeEach(() => {
    rafCallback = null
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafCallback = cb
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())

    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    input = engine.inject(InputService)
    loop = engine.inject(LoopService)
  })

  afterEach(() => {
    loop.stop()
    vi.unstubAllGlobals()
  })

  const advanceFrame = (nowMs: number) => {
    if (!rafCallback) throw new Error('requestAnimationFrame не запланирован')
    const cb = rafCallback
    rafCallback = null
    cb(nowMs)
  }

  it('должен двигать игрока в соответствии с вводом и вызывать хуки рендера', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
    })

    // Мокаем движение строго вперёд (ось Z: -1)
    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })

    const frameHook = vi.fn()
    loop.onFrame(frameHook)

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // Делаем шаг кадра длиной 20 мс (dt = 0.02s, скорость = 7.5 => сдвиг на -0.15)
    advanceFrame(1020)

    expect(player.pos.x).toBeCloseTo(0)
    expect(player.pos.z).toBeCloseTo(-0.15)
    expect(frameHook).toHaveBeenCalledTimes(1)
  })

  it('должен определять вход в триггер-зону и ближайший интерактивный объект', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 10 },
    })

    world.spawn({
      id: 'turret-1',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 0 },
      hp: 50,
    })

    world.spawn({
      id: 'zone-reactor',
      kind: 'trigger',
      position: { x: 0, y: 0, z: -5 },
      size: { x: 4, y: 1, z: 4 },
      meta: { zoneName: 'reactor' },
    })

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // 1. Игрок далеко от всех объектов
    advanceFrame(1016)
    expect(world.playerZone.value).toBe('spawn')
    expect(world.interactTargetId.value).toBeNull()

    // 2. Перемещаем игрока вплотную к турели (радиус взаимодействия 2.6)
    player.pos.z = 1.5
    advanceFrame(1032)
    expect(world.interactTargetId.value).toBe('turret-1')
    expect(world.playerZone.value).toBe('spawn')

    // 3. Перемещаем игрока внутрь триггер-зоны реактора
    player.pos.z = -5
    advanceFrame(1048)
    expect(world.playerZone.value).toBe('reactor')
    expect(world.interactTargetId.value).toBeNull()
  })

  it('должен приостанавливать физику, движение и рендер-хуки на паузе', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
    })
    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 1, z: 0 })

    const frameHook = vi.fn()
    loop.onFrame(frameHook)

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    loop.isPaused.value = true
    advanceFrame(1020)

    expect(player.pos.x).toBe(0)
    expect(frameHook).not.toHaveBeenCalled()
  })

  it('должен блокировать проход через закрытый твёрдый шлюз и пропускать после его открытия', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
    })

    const gate = world.spawn({
      id: 'gate-1',
      kind: 'door',
      position: { x: 0, y: 0, z: -1 },
      size: { x: 4, y: 2.5, z: 0.6 },
      solid: true,
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // Пытаемся пройти сквозь закрытый шлюз — позиция должна упереться в барьер
    advanceFrame(1050)
    advanceFrame(1100)
    expect(player.pos.z).toBeGreaterThan(-0.3)

    // Открываем шлюз -> теперь игрок свободно проходит
    gate.state.value = 'open'
    advanceFrame(1150)
    advanceFrame(1200)
    expect(-0.5 > player.pos.z).toBe(true)
  })

  it('должен плавно синхронизировать player.pos.y при переходе игрока между зонами разной высоты', () => {
    world.setBounds({
      width: 40,
      depth: 20,
      walkableZones: [
        { id: 'platform', x: 0, z: 0, width: 10, depth: 10, elevation: 0 },
        { id: 'tracks', x: 10, z: 0, width: 10, depth: 10, elevation: -0.8 },
      ],
    })
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
    })

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // Перемещаем игрока в утопленную зону путей
    player.pos.x = 12
    advanceFrame(1050)
    expect(player.pos.y).toBeLessThan(0)
    expect(player.pos.y).toBeGreaterThan(-0.8)

    // После серии кадров по 50 мс высота стабилизируется на -0.8
    for (let i = 1; 20 >= i; i++) {
      advanceFrame(1050 + i * 50)
    }
    expect(player.pos.y).toBeCloseTo(-0.8, 2)
  })

})

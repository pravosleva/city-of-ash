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

describe('Terminal hacking, zone seams & FPS movement', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let input: InputService
  let loop: LoopService
  let combat: CombatService

  beforeEach(() => {
    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    input = engine.inject(InputService)
    loop = engine.inject(LoopService)
    const sound = engine.inject(SoundService)
    vi.spyOn(sound, 'playShoot').mockImplementation(() => {})
    vi.spyOn(sound, 'playHit').mockImplementation(() => {})
    vi.spyOn(sound, 'playExplosion').mockImplementation(() => {})
    vi.spyOn(sound, 'playDoorOpen').mockImplementation(() => {})
    vi.spyOn(sound, 'playTerminalHack').mockImplementation(() => {})
    vi.spyOn(sound, 'playAccessDenied').mockImplementation(() => {})
    combat = engine.inject(CombatService)
  })

  afterEach(() => {
    loop.stop()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('должен позволять игроку бесшовно проходить стык смежных зон (как start-hub и left-bridge)', () => {
    world.setBounds({
      width: 32,
      depth: 34,
      walkableZones: [
        { id: 'start-hub', x: 0, z: 12, width: 18, depth: 6 },   // Z: 9..15
        { id: 'left-bridge', x: -7, z: 3, width: 4, depth: 12 }, // Z: -3..9
      ],
    })

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: -7, y: 0, z: 9.6 },
      hp: 100,
      color: 0x38bdf8,
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const raf = setupFakeRaf()
    loop.start()

    for (let i = 0; i < 10; i++) {
      raf.step(30)
    }

    expect(player.pos.z).toBeLessThan(8.5)
  })

  it('в FPS-режиме при повороте на 90° вправо (yaw = -π/2) клавиша W двигает строго вдоль +X', () => {
    world.setBounds({ width: 40, depth: 40 })
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
      color: 0x38bdf8,
    })

    input.cameraMode.value = 'fps'
    input.yaw = -Math.PI / 2
    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })

    const raf = setupFakeRaf()
    loop.start()
    raf.step(40)

    expect(player.pos.x).toBeGreaterThan(0.25)
    expect(Math.abs(player.pos.z)).toBeLessThan(1e-5)
  })

  it('переключает interactTargetId с взломанного терминала на закрытый шлюз и убирает его после открытия шлюза', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
      color: 0x38bdf8,
    })

    const shield = world.spawn({
      id: 'center-shield',
      kind: 'door',
      position: { x: 0, y: 0, z: -1.5 },
      hp: 99999,
      color: 0xa855f7,
      meta: { unbreakable: true },
    })

    const terminal = world.spawn({
      id: 'terminal-left',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 1, y: 0, z: 0 },
      color: 0x06b6d4,
      meta: { interactable: true, hackable: true },
    })

    const raf = setupFakeRaf()
    loop.start()
    raf.step(16)

    // 1. Ближайший объект (dist = 1.0) — невзломанный терминал
    expect(world.interactTargetId.value).toBe('terminal-left')

    // 2. После взлома терминал исключается -> следующим становится закрытый шлюз для проверки доступа [E]
    terminal.state.value = 'hacked'
    raf.step(16)
    expect(world.interactTargetId.value).toBe('center-shield')

    // 3. После открытия шлюза подсказка взаимодействия полностью исчезает
    shield.state.value = 'open'
    raf.step(16)
    expect(world.interactTargetId.value).toBeNull()
  })

  it('пули игрока останавливаются об терминал (kind: door), не разрушая его', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 2 },
      hp: 100,
      color: 0x38bdf8,
    })

    const terminal = world.spawn({
      id: 'terminal-left',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 0, y: 0, z: 0 },
      hp: 20,
      size: { x: 1.4, y: 1.6, z: 1.4 },
      color: 0x06b6d4,
      meta: { interactable: true, hackable: true },
    })

    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    const raf = setupFakeRaf()
    loop.start()

    for (let i = 0; i < 6; i++) {
      raf.step(30)
    }

    expect(terminal.isAlive.value).toBe(true)
    expect(terminal.hp.value).toBe(20)
    expect(combat.getProjectiles().length).toBe(0)
  })

  it('в FPS-режиме при развороте на 180° (yaw = π) клавиша W двигает строго вдоль +Z и не обнуляется CombatService', () => {
    world.setBounds({ width: 40, depth: 40 })
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
      color: 0x38bdf8,
    })

    input.cameraMode.value = 'fps'
    input.yaw = Math.PI // Разворот на 180° (смотрим назад, вдоль +Z)
    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 }) // Нажата W

    const raf = setupFakeRaf()
    loop.start()
    raf.step(40) // dt = 0.04s -> ожидаемое смещение ~ +0.3 по Z

    expect(player.pos.z).toBeGreaterThan(0.25)
    expect(Math.abs(player.pos.x)).toBeLessThan(1e-5)
  })

})

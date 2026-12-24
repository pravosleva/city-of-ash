import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { InputService } from './InputService'

describe('InputService', () => {
  let engine: ReactiveEngine
  let input: InputService
  let winTarget: EventTarget
  let docTarget: EventTarget & {
    pointerLockElement: unknown
    exitPointerLock: () => void
  }

    const makeKeyEvent = (type: string, code: string, tagName = 'BODY') => {
    const ev = new Event(type) as Event & { code: string }
    ev.code = code
    Object.defineProperty(ev, 'target', {
      value: Object.assign(new EventTarget(), { tagName }),
      configurable: true,
    })
    Object.defineProperty(ev, 'preventDefault', {
      value: vi.fn(),
      configurable: true,
    })
    return ev
  }

  const makeMouseEvent = (
    type: string,
    opts: { button?: number; target?: unknown; movementX?: number; movementY?: number } = {}
  ) => {
    const ev = new Event(type) as Event & {
      button: number
      movementX: number
      movementY: number
    }
    ev.button = opts.button ?? 0
    ev.movementX = opts.movementX ?? 0
    ev.movementY = opts.movementY ?? 0
    Object.defineProperty(ev, 'target', {
      value: opts.target ?? null,
      configurable: true,
    })
    return ev
  }

  beforeEach(() => {
    winTarget = new EventTarget()
    docTarget = Object.assign(new EventTarget(), {
      pointerLockElement: null as unknown,
      exitPointerLock: vi.fn(),
    })

    vi.stubGlobal('window', winTarget)
    vi.stubGlobal('document', docTarget)

    engine = new ReactiveEngine()
    input = engine.inject(InputService)
    input.attach()
  })

  afterEach(() => {
    input.destroy()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('должен отслеживать нажатия WASD/стрелок и нормализовать диагональный вектор движения', () => {
    expect(input.getMoveAxis()).toEqual({ x: 0, z: 0 })

    winTarget.dispatchEvent(makeKeyEvent('keydown', 'KeyW'))
    expect(input.isPressed('KeyW')).toBe(true)
    expect(input.getMoveAxis()).toEqual({ x: 0, z: -1 })

    winTarget.dispatchEvent(makeKeyEvent('keydown', 'KeyD'))
    const diag = input.getMoveAxis()
    expect(diag.x).toBeCloseTo(Math.SQRT1_2, 5)
    expect(diag.z).toBeCloseTo(-Math.SQRT1_2, 5)
    expect(Math.hypot(diag.x, diag.z)).toBeCloseTo(1, 5)

    winTarget.dispatchEvent(makeKeyEvent('keyup', 'KeyW'))
    expect(input.isPressed('KeyW')).toBe(false)
    expect(input.getMoveAxis()).toEqual({ x: 1, z: 0 })

    winTarget.dispatchEvent(new Event('blur'))
    expect(input.getMoveAxis()).toEqual({ x: 0, z: 0 })
  })

  it('должен обновлять lastActionKey для клавиш действий и игнорировать ввод внутри INPUT/TEXTAREA/SELECT', () => {
    winTarget.dispatchEvent(makeKeyEvent('keydown', 'KeyE'))
    expect(input.lastActionKey.value).toBe('KeyE')

    winTarget.dispatchEvent(makeKeyEvent('keyup', 'KeyE'))
    expect(input.lastActionKey.value).toBeNull()

    winTarget.dispatchEvent(makeKeyEvent('keydown', 'Space', 'INPUT'))
    expect(input.isPressed('Space')).toBe(false)
    expect(input.lastActionKey.value).toBeNull()
  })

  it('должен переключать режим камеры по клавише V и освобождать PointerLock при возврате в top-down', () => {
    const fakeCanvas = { requestPointerLock: vi.fn() } as unknown as HTMLElement
    input.setPointerTarget(fakeCanvas)

    expect(input.cameraMode.value).toBe('top-down')

    // 1. Нажимаем V -> переход в fps
    winTarget.dispatchEvent(makeKeyEvent('keydown', 'KeyV'))
    expect(input.cameraMode.value).toBe('fps')

    // 2. Эмулируем активный PointerLock и удержание W на бегу
    docTarget.pointerLockElement = fakeCanvas
    docTarget.dispatchEvent(new Event('pointerlockchange'))
    expect(input.isPointerLocked.value).toBe(true)

    winTarget.dispatchEvent(makeKeyEvent('keydown', 'KeyW'))
    expect(input.isPressed('KeyW')).toBe(true)

    // 3. Нажимаем V снова -> переход в top-down и вызов exitPointerLock
    winTarget.dispatchEvent(makeKeyEvent('keydown', 'KeyV'))
    expect(input.cameraMode.value).toBe('top-down')
    expect(docTarget.exitPointerLock).toHaveBeenCalledTimes(1)

    // После выхода в top-down событие pointerlockchange не сбрасывает зажатую клавишу W
    docTarget.pointerLockElement = null
    docTarget.dispatchEvent(new Event('pointerlockchange'))
    expect(input.isPointerLocked.value).toBe(false)
    expect(input.isPressed('KeyW')).toBe(true)
  })

  it('должен обновлять yaw/pitch от движения мыши в FPS, ограничивать наклон и вычислять getLookDirXZ', () => {
    const fakeCanvas = { requestPointerLock: vi.fn() } as unknown as HTMLElement
    input.setPointerTarget(fakeCanvas)
    input.cameraMode.value = 'fps'

    // Клик по canvas без захвата курсора вызывает requestPointerLock
    winTarget.dispatchEvent(makeMouseEvent('mousedown', { button: 0, target: fakeCanvas }))
    expect(fakeCanvas.requestPointerLock).toHaveBeenCalledTimes(1)
    expect(input.isMouseDown).toBe(false)

    // После активации PointerLock повторный ЛКМ включает огонь (isMouseDown = true)
    docTarget.pointerLockElement = fakeCanvas
    docTarget.dispatchEvent(new Event('pointerlockchange'))

    winTarget.dispatchEvent(makeMouseEvent('mousedown', { button: 0, target: fakeCanvas }))
    expect(input.isMouseDown).toBe(true)

    winTarget.dispatchEvent(makeMouseEvent('mouseup', { button: 0 }))
    expect(input.isMouseDown).toBe(false)

    // Начальный взгляд направлен вдоль -Z
    expect(input.getLookDirXZ().x).toBeCloseTo(0, 5)
    expect(input.getLookDirXZ().z).toBeCloseTo(-1, 5)

    // Поворот мыши и проверка ограничения pitch (clamp)
    winTarget.dispatchEvent(makeMouseEvent('mousemove', { movementX: 100, movementY: -120 }))
    expect(input.yaw).toBeCloseTo(-0.22, 4)
    expect(input.pitch).toBeCloseTo(0.264, 4)

    for (let i = 0; 10 > i; i++) {
      winTarget.dispatchEvent(makeMouseEvent('mousemove', { movementX: 0, movementY: -120 }))
    }
    expect(input.pitch).toBeCloseTo(Math.PI * 0.42, 4)
  })

})

describe('InputService: блокировка ввода во время кат-сцены (isInputLocked)', () => {
  it('должен обнулять вектор движения и игнорировать поворот камеры при isInputLocked = true', () => {
    const engine = new ReactiveEngine()
    const input = engine.inject(InputService)

    input.setTouchMove(0.8, -0.6)
    expect(input.getMoveAxis()).toEqual({ x: 0.8, z: -0.6 })

    input.isInputLocked = true
    expect(input.getMoveAxis()).toEqual({ x: 0, z: 0 })

    const prevYaw = input.yaw
    input.applyTouchLookDelta(50, 20)
    expect(input.yaw).toBe(prevYaw)

    input.isInputLocked = false
    expect(input.getMoveAxis()).toEqual({ x: 0.8, z: -0.6 })
  })
})

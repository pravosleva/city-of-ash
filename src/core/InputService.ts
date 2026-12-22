import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { AnalyticsService } from './AnalyticsService'

export type CameraMode = 'top-down' | 'fps'

const detectMobileTouch = (): boolean => {
  if (typeof window === 'undefined') return false
  const hasCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const isMobileViewport = Math.min(window.innerWidth, window.innerHeight) <= 900
  return hasCoarsePointer && isMobileViewport
}

export class InputService extends BaseREServiceEnhanced {
  public isInputLocked = false
  private readonly analytics = this.engine.inject(AnalyticsService)
  private readonly pressedKeys = new Set<string>()
  public readonly lastActionKey = this.engine.signal<string | null>(null)

  /** Режим камеры: вид сверху или шутер от 1-го лица */
  public readonly cameraMode = this.engine.signal<CameraMode>('top-down')
  public readonly isPointerLocked = this.engine.signal<boolean>(false)

  /** Горизонтальный (yaw) и вертикальный (pitch) углы взгляда в радианах */
  public yaw = 0
  public pitch = 0
  public isMouseDown = false

  private pointerTarget: HTMLElement | null = null

  public setPointerTarget(el: HTMLElement | null): void {
    this.pointerTarget = el
  }

  public requestPointerLock(): void {
    if (this.isTouchDevice.value) return
    if (this.cameraMode.value !== 'fps' || !this.pointerTarget) return
    if (document.pointerLockElement !== this.pointerTarget) {
      this.pointerTarget.requestPointerLock?.()
    }
  }

  public exitPointerLock(): void {
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.()
    }
  }

  public resetLook(): void {
    this.yaw = 0
    this.pitch = 0
    this.isMouseDown = false
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      e.preventDefault()
    }

    this.pressedKeys.add(e.code)
    if (
      e.code === 'KeyE' ||
      e.code === 'Space' ||
      e.code === 'KeyR' ||
      e.code === 'Digit1' ||
      e.code === 'Digit2' ||
      e.code === 'Digit3' ||
      e.code === 'KeyQ' ||
      e.code === 'KeyH'
    ) {
      this.lastActionKey.value = e.code
    }

    if (e.code === 'KeyV') {
      e.preventDefault()
      this.toggleCameraMode()
      return
    }
  }

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.pressedKeys.delete(e.code)
    if (this.lastActionKey.value === e.code) {
      this.lastActionKey.value = null
    }
  }

  private readonly onMouseDown = (e: MouseEvent): void => {
    if (e.button !== 0 || this.cameraMode.value !== 'fps') return
    if (this.pointerTarget && e.target === this.pointerTarget) {
      if (!this.isPointerLocked.value) {
        this.requestPointerLock()
      } else {
        this.isMouseDown = true
      }
    }
  }

  private readonly onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.isMouseDown = false
    }
  }

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (this.isInputLocked) return
    if (this.cameraMode.value !== 'fps' || !this.isPointerLocked.value) return
    const sensitivity = 0.0022
    const dx = Math.max(-120, Math.min(120, e.movementX))
    const dy = Math.max(-120, Math.min(120, e.movementY))

    this.yaw -= dx * sensitivity
    while (this.yaw > Math.PI) this.yaw -= Math.PI * 2
    while (this.yaw < -Math.PI) this.yaw += Math.PI * 2

    this.pitch -= dy * sensitivity
    const maxPitch = Math.PI * 0.42
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch))
  }

  private readonly onPointerLockChange = (): void => {
    const locked = Boolean(this.pointerTarget && document.pointerLockElement === this.pointerTarget)
    this.isPointerLocked.value = locked
    if (!locked) {
      this.isMouseDown = false
      if (this.cameraMode.value === 'fps') {
        this.pressedKeys.clear()
      }
    }
  }

  private readonly onBlur = (): void => {
    this.pressedKeys.clear()
    this.lastActionKey.value = null
    this.isMouseDown = false
  }

  public attach(): void {
    if (typeof window === 'undefined') return
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('mousedown', this.onMouseDown)
    window.addEventListener('mouseup', this.onMouseUp)
    window.addEventListener('mousemove', this.onMouseMove)
    window.addEventListener('pointerdown', this.onPointerDown)
    window.addEventListener('blur', this.onBlur)
    document.addEventListener('pointerlockchange', this.onPointerLockChange)
  }

  public isPressed(code: string): boolean {
    if (code === 'Space' && this.isTouchFireDown) return true
    return this.pressedKeys.has(code)
  }

  public getMoveAxis(): { x: number; z: number } {
    if (this.isInputLocked) return { x: 0, z: 0 }
    let x = this.touchMove.x
    let z = this.touchMove.z
    if (this.pressedKeys.has('KeyW') || this.pressedKeys.has('ArrowUp')) z -= 1
    if (this.pressedKeys.has('KeyS') || this.pressedKeys.has('ArrowDown')) z += 1
    if (this.pressedKeys.has('KeyA') || this.pressedKeys.has('ArrowLeft')) x -= 1
    if (this.pressedKeys.has('KeyD') || this.pressedKeys.has('ArrowRight')) x += 1

    const len = Math.hypot(x, z)
    if (len > 1) {
      x /= len
      z /= len
    }
    return { x, z }
  }

  /** Единичный вектор направления взгляда в горизонтальной плоскости XZ для FPS-режима */
  public getLookDirXZ(): { x: number; z: number } {
    return {
      x: -Math.sin(this.yaw),
      z: -Math.cos(this.yaw),
    }
  }

  public destroy(): void {
    if (typeof window === 'undefined') return
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('mousedown', this.onMouseDown)
    window.removeEventListener('mouseup', this.onMouseUp)
    window.removeEventListener('mousemove', this.onMouseMove)
    window.removeEventListener('pointerdown', this.onPointerDown)
    window.removeEventListener('blur', this.onBlur)
    document.removeEventListener('pointerlockchange', this.onPointerLockChange)
  }

  public toggleCameraMode(): void {
    const nextMode: CameraMode = this.cameraMode.value === 'fps' ? 'top-down' : 'fps'
    this.cameraMode.value = nextMode

    if (nextMode === 'top-down') {
      this.exitPointerLock()
    }

    this.analytics.trackEvent('camera_mode_change', {
      mode: nextMode,
      is_touch: this.isTouchDevice.value,
    })
  }

  /** Аналоговый вектор виртуального стика (-1..1) и флаг удержания кнопки огня на тач-экране */
  private touchMove = { x: 0, z: 0 }
  public isTouchFireDown = false
  public readonly isTouchDevice = this.engine.signal<boolean>(detectMobileTouch())

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      if (!this.isTouchDevice.value) this.isTouchDevice.value = true
    } else if (e.pointerType === 'mouse') {
      if (this.isTouchDevice.value) this.isTouchDevice.value = false
    }
  }

  public setTouchMove(x: number, z: number): void {
    this.touchMove.x = Math.max(-1, Math.min(1, x))
    this.touchMove.z = Math.max(-1, Math.min(1, z))
  }

  public setTouchFire(down: boolean): void {
    this.isTouchFireDown = down
    this.isMouseDown = down
  }

  public triggerVirtualAction(code: string): void {
    this.lastActionKey.value = code
    setTimeout(() => {
      if (this.lastActionKey.value === code) {
        this.lastActionKey.value = null
      }
    }, 60)
  }

  public applyTouchLookDelta(dx: number, dy: number): void {
    if (this.isInputLocked) return
    if (this.cameraMode.value !== 'fps') return
    const sensitivity = 0.0045
    this.yaw -= dx * sensitivity
    while (this.yaw > Math.PI) this.yaw -= Math.PI * 2
    while (this.yaw < -Math.PI) this.yaw += Math.PI * 2

    this.pitch -= dy * sensitivity
    const maxPitch = Math.PI * 0.42
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch))
  }

}

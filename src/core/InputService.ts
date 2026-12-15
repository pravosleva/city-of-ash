import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'

export class InputService extends BaseREServiceEnhanced {
  private readonly pressedKeys = new Set<string>()
  public readonly lastActionKey = this.engine.signal<string | null>(null)

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      e.preventDefault()
    }

    this.pressedKeys.add(e.code)
    if (e.code === 'KeyE' || e.code === 'Space') {
      this.lastActionKey.value = e.code
    }
  }

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.pressedKeys.delete(e.code)
    if (this.lastActionKey.value === e.code) {
      this.lastActionKey.value = null
    }
  }

  private readonly onBlur = (): void => {
    this.pressedKeys.clear()
    this.lastActionKey.value = null
  }

  public attach(): void {
    if (typeof window === 'undefined') return
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', this.onBlur)
  }

  public isPressed(code: string): boolean {
    return this.pressedKeys.has(code)
  }

  public getMoveAxis(): { x: number; z: number } {
    let x = 0
    let z = 0
    if (this.pressedKeys.has('KeyW') || this.pressedKeys.has('ArrowUp')) z -= 1
    if (this.pressedKeys.has('KeyS') || this.pressedKeys.has('ArrowDown')) z += 1
    if (this.pressedKeys.has('KeyA') || this.pressedKeys.has('ArrowLeft')) x -= 1
    if (this.pressedKeys.has('KeyD') || this.pressedKeys.has('ArrowRight')) x += 1

    const len = Math.hypot(x, z)
    if (len > 0) {
      x /= len
      z /= len
    }
    return { x, z }
  }

  public destroy(): void {
    if (typeof window === 'undefined') return
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('blur', this.onBlur)
  }
}

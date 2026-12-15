import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'

export class SoundService extends BaseREServiceEnhanced {
  public readonly isMuted = this.engine.signal<boolean>(false)

  private ctx: AudioContext | null = null
  private noiseBuffer: AudioBuffer | null = null

  private ensureContext(): AudioContext | null {
    if (this.isMuted.value || typeof window === 'undefined') return null

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }

    return this.ctx
  }

  /** Создаёт и кэширует 1-секундный буфер белого шума для взрывов и ударов */
  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const length = ctx.sampleRate
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; length > i; i++) {
        data[i] = Math.random() * 2 - 1
      }
      this.noiseBuffer = buffer
    }
    return this.noiseBuffer
  }

  public toggleMute = (): void => {
    this.isMuted.value = !this.isMuted.value
  }

  /** Звук выстрела игрока (лазерный импульс) */
  public playShoot(): void {
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(860, now)
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.12)

    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(now)
    osc.stop(now + 0.12)
  }

  /** Звук выстрела вражеской турели (более низкий плазменный тон) */
  public playEnemyShoot(): void {
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'square'
    osc.frequency.setValueAtTime(420, now)
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.16)

    gain.gain.setValueAtTime(0.1, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(now)
    osc.stop(now + 0.16)
  }

  /** Звук попадания в цель / получения урона игроком */
  public playHit(isPlayerDamage = false): void {
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime

    if (!isPlayerDamage) {
      // Попадание по врагу: короткий металлический щелчок по броне
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(340, now)
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.11)

      gain.gain.setValueAtTime(0.14, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now)
      osc.stop(now + 0.11)
      return
    }

    // Попадание по игроку: 1) глубокий басовый удар по броне + 2) короткий сигнал тревоги щита
    const thudOsc = ctx.createOscillator()
    const thudGain = ctx.createGain()
    thudOsc.type = 'sine'
    thudOsc.frequency.setValueAtTime(145, now)
    thudOsc.frequency.exponentialRampToValueAtTime(34, now + 0.19)

    thudGain.gain.setValueAtTime(0.28, now)
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19)

    thudOsc.connect(thudGain)
    thudGain.connect(ctx.destination)
    thudOsc.start(now)
    thudOsc.stop(now + 0.19)

    // Второй слой: короткий электронный бип пробития
    const alertOsc = ctx.createOscillator()
    const alertGain = ctx.createGain()
    alertOsc.type = 'square'
    alertOsc.frequency.setValueAtTime(540, now)
    alertOsc.frequency.setValueAtTime(380, now + 0.06)

    alertGain.gain.setValueAtTime(0.07, now)
    alertGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13)

    alertOsc.connect(alertGain)
    alertGain.connect(ctx.destination)
    alertOsc.start(now)
    alertOsc.stop(now + 0.13)
  }

  /** Звук взрыва / уничтожения врага (фильтрованный белый шум) */
  public playExplosion(): void {
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const noise = ctx.createBufferSource()
    noise.buffer = this.getNoiseBuffer(ctx)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(950, now)
    filter.frequency.exponentialRampToValueAtTime(65, now + 0.45)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.28, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45)

    noise.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)

    noise.start(now)
    noise.stop(now + 0.45)
  }

  /** Звуковой сигнал победы / открытия шлюза */
  public playSuccess(): void {
    const ctx = this.ensureContext()
    if (!ctx) return

    const notes = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.08
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, start)

      gain.gain.setValueAtTime(0.14, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(start)
      osc.stop(start + 0.25)
    })
  }

  public destroy(): void {
    this.ctx?.close().catch(() => {})
    this.ctx = null
  }
}

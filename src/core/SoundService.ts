import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { DebugLogService } from './DebugLogService'

export class SoundService extends BaseREServiceEnhanced {
  private readonly debugLog = this.engine.inject(DebugLogService)
  public readonly isMuted = this.engine.signal<boolean>(false)

  private ctx: AudioContext | null = null
  private noiseBuffer: AudioBuffer | null = null

  private activeMusic: HTMLAudioElement | null = null
  private activeMusicUrl: string | null = null
  private isAmbientLoop = false
  private isMusicPaused = false
  private fadeTimer: ReturnType<typeof setInterval> | null = null

  private playPromise: Promise<void> | null = null

  private clearFadeTimer(): void {
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer)
      this.fadeTimer = null
    }
  }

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
    const nextMuted = !this.isMuted.value
    this.isMuted.value = nextMuted

    if (nextMuted) {
      this.activeMusic?.pause()
    } else if (this.activeMusic && this.isAmbientLoop) {
      this.activeMusic.play().catch(() => {})
    }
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

  /** Звонкий металлический перезвон при подборе ключа */
  public playKeyPickup(): void {
    if (this.isMuted.value) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    // Три быстрых звонких обертона, имитирующих звон связки ключей
    const freqs = [1318.5, 1760, 2349.3] // E6 -> A6 -> D7
    freqs.forEach((freq, idx) => {
      const start = now + idx * 0.055
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, start)

      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.16, start + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(start)
      osc.stop(start + 0.25)
    })
  }

  /** Тяжёлый металлический лязг при попадании по бронированному боссу */
  public playArmorHit(): void {
    if (this.isMuted.value) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(195, now)
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.14)

    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(now)
    osc.stop(now + 0.16)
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
    this.stopMusic()
    this.ctx?.close().catch(() => {})
    this.ctx = null
  }

  private getAudioContext(): AudioContext | null {
    if (this.isMuted.value || typeof window === 'undefined') return null
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null

    const holder = this as unknown as { ctx?: AudioContext }
    if (!holder.ctx) {
      holder.ctx = new AudioCtx()
    }
    if (holder.ctx.state === 'suspended') {
      void holder.ctx.resume()
    }
    return holder.ctx
  }

  /** Двухтональный цифровой сигнал успешного взлома терминала */
  public playTerminalHack(): void {
    const ctx = this.getAudioContext()
    if (!ctx) return

    const now = ctx.currentTime
    const notes = [523.25, 783.99, 1046.5] // C5 -> G5 -> C6

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const start = now + idx * 0.075

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, start)

      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.15)
    })
  }

  /** Короткий радио-сигнал при обновлении задачи / диалога */
  public playObjectiveUpdate(): void {
    const ctx = this.getAudioContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(660, now)
    osc.frequency.setValueAtTime(880, now + 0.06)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.1, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.15)
  }

  private lastDefeatAt = 0
  private activeDefeatOsc: OscillatorNode | null = null

  /** Связывает реактивные сигналы поражения/паузы со звуковым движком без дублирования */
  public bindLifecycleAudio(deps: {
    isPlayerDead: () => boolean
    isTimeExpired: () => boolean
    isMissionCompleted: () => boolean
    isPaused: () => boolean
    isPlayingScreen: () => boolean
    keepAmbientOnVictory: () => boolean
    getDefeatSoundUrl: () => string | undefined
    isVictoryMusicKept?: () => boolean
  }): () => void {
    const disposeMusicPause = this.engine.effect(() => {
      const keepVictoryMusic = Boolean(deps.isVictoryMusicKept?.() || deps.isMissionCompleted())
      if (keepVictoryMusic && deps.keepAmbientOnVictory()) {
        this.setMusicPaused(false)
        return
      }
      if (!deps.isPlayingScreen()) {
        this.setMusicPaused(true)
        return
      }
      if (deps.isPlayerDead() || deps.isTimeExpired()) {
        return
      }
      if (deps.isMissionCompleted()) {
        this.setMusicPaused(true)
        return
      }
      this.setMusicPaused(deps.isPaused())
    })

    let wasDefeated = false
    const disposeDefeat = this.engine.effect(() => {
      const defeated = Boolean(deps.isPlayerDead() || deps.isTimeExpired())
      if (defeated && !wasDefeated) {
        wasDefeated = true
        this.engine.untrack(() => {
          this.stopMusic()
          const defeatUrl = deps.getDefeatSoundUrl()
          if (defeatUrl) {
            this.playAmbientMusic(defeatUrl, 0.35, false)
          } else {
            this.playDefeat()
          }
        })
      } else if (!defeated) {
        wasDefeated = false
      }
    })

    return () => {
      disposeMusicPause()
      disposeDefeat()
    }
  }

  /** Звук провала миссии / гибели оперативника */
  public playDefeat(): void {
    const nowMs = Date.now()
    if (1500 > nowMs - this.lastDefeatAt) return
    this.lastDefeatAt = nowMs

    if (this.activeDefeatOsc) {
      try {
        this.activeDefeatOsc.stop()
        this.activeDefeatOsc.disconnect()
      } catch {}
      this.activeDefeatOsc = null
    }

    const ctx = this.getAudioContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    this.activeDefeatOsc = osc

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(220, now)
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.65)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(550, now)

    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    osc.onended = () => {
      if (this.activeDefeatOsc === osc) {
        this.activeDefeatOsc = null
      }
    }
    osc.start(now)
    osc.stop(now + 0.7)
  }

  private readonly audioCache = new Map<string, HTMLAudioElement>()

  /** Проигрывает внешний аудиофайл по URL с кэшированием и фолбэком на процедурный синтез */
  public playAudioUrl(url?: string, fallback?: () => void): void {
    if (this.isMuted.value) return
    if (!url || typeof Audio === 'undefined') {
      fallback?.()
      return
    }

    let audio = this.audioCache.get(url)
    if (!audio) {
      audio = new Audio(url)
      audio.preload = 'auto'
      this.audioCache.set(url, audio)
    }

    const clone = audio.cloneNode(true) as HTMLAudioElement
    clone.volume = 0.75
    clone.play().catch(() => {
      // Если браузер заблокировал автовоспроизведение или файл недоступен — играем синтезированный звук
      fallback?.()
    })
  }

  /** Звук «Доступ разрешён» (Access Granted) в стиле терминалов Half-Life */
  public playDoorOpen(customUrl?: string): void {
    this.playAudioUrl(customUrl, () => {
      const ctx = this.getAudioContext()
      if (!ctx) return

      const now = ctx.currentTime

      // Вспомогательный генератор чёткого электронного импульса считывателя
      const playTone = (freq: number, startTime: number, duration: number, volume: number) => {
        const osc = ctx.createOscillator()
        const subOsc = ctx.createOscillator()
        const gain = ctx.createGain()

        // Основной тон + лёгкий гармоник на октаву выше для характерного тембра считывателя Black Mesa
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, startTime)

        subOsc.type = 'sine'
        subOsc.frequency.setValueAtTime(freq * 2, startTime)

        const subGain = ctx.createGain()
        subGain.gain.setValueAtTime(0.18, startTime)

        gain.gain.setValueAtTime(0.001, startTime)
        gain.gain.linearRampToValueAtTime(volume, startTime + 0.006)
        gain.gain.setValueAtTime(volume * 0.85, startTime + duration * 0.75)
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration)

        osc.connect(gain)
        subOsc.connect(subGain)
        subGain.connect(gain)
        gain.connect(ctx.destination)

        osc.start(startTime)
        subOsc.start(startTime)
        osc.stop(startTime + duration + 0.01)
        subOsc.stop(startTime + duration + 0.01)
      }

      // 1. Первый короткий писк считывателя (A5 = 880 Гц)
      playTone(880, now, 0.075, 0.12)

      // 2. Второй подтверждающий писк (D6 = 1174.66 Гц)
      playTone(1174.66, now + 0.105, 0.17, 0.14)

      // 3. Сухой щелчок электромагнитного замка после подтверждения доступа
      const latchOsc = ctx.createOscillator()
      const latchGain = ctx.createGain()
      const latchStart = now + 0.25

      latchOsc.type = 'square'
      latchOsc.frequency.setValueAtTime(190, latchStart)
      latchOsc.frequency.exponentialRampToValueAtTime(52, latchStart + 0.045)

      latchGain.gain.setValueAtTime(0.001, latchStart)
      latchGain.gain.linearRampToValueAtTime(0.16, latchStart + 0.004)
      latchGain.gain.exponentialRampToValueAtTime(0.001, latchStart + 0.05)

      latchOsc.connect(latchGain)
      latchGain.connect(ctx.destination)
      latchOsc.start(latchStart)
      latchOsc.stop(latchStart + 0.055)
    })
  }

  /** Двойной низкий сигнал отказа в доступе (Access Denied в стиле Half-Life) */
  public playAccessDenied(): void {
    const ctx = this.getAudioContext()
    if (!ctx) return

    const now = ctx.currentTime

    const playBuzz = (startTime: number, duration: number) => {
      const osc = ctx.createOscillator()
      const subOsc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()

      // Низкий резкий зуммер (146.83 Гц = D3 + октава ниже 73.42 Гц)
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(146.83, startTime)

      subOsc.type = 'square'
      subOsc.frequency.setValueAtTime(73.42, startTime)

      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(520, startTime)

      gain.gain.setValueAtTime(0.001, startTime)
      gain.gain.linearRampToValueAtTime(0.22, startTime + 0.008)
      gain.gain.setValueAtTime(0.2, startTime + duration * 0.8)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration)

      osc.connect(filter)
      subOsc.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)

      osc.start(startTime)
      subOsc.start(startTime)
      osc.stop(startTime + duration + 0.01)
      subOsc.stop(startTime + duration + 0.01)
    }

    // Два резких низких импульса с короткой паузой
    playBuzz(now, 0.11)
    playBuzz(now + 0.155, 0.14)
  }

  /** Предзагружает список внешних аудиофайлов в кэш до начала игры */
  public preloadAudio(urls: readonly string[]): void {
    if (typeof Audio === 'undefined') return

    for (const url of urls) {
      if (!url || this.audioCache.has(url)) continue
      const audio = new Audio(url)
      audio.preload = 'auto'
      audio.load()
      this.audioCache.set(url, audio)
    }
  }

  /** Победный трек (если keepAmbient = true и customUrl не задан — не обрываем текущий трек) */
  public playVictory(customUrl?: string, keepAmbient = false): void {
    this.clearFadeTimer()
    if (!keepAmbient || customUrl) {
      this.stopMusic()
    }
    if (this.isMuted.value) return

    if (customUrl && typeof Audio !== 'undefined') {
      let baseAudio = this.audioCache.get(customUrl)
      if (!baseAudio) {
        baseAudio = new Audio(customUrl)
        baseAudio.preload = 'auto'
        this.audioCache.set(customUrl, baseAudio)
      }

      const track = baseAudio.cloneNode(true) as HTMLAudioElement
      track.volume = 0.7
      this.activeMusic = track
      track.play().catch(() => {
        this.activeMusic = null
        this.playVictorySynth()
      })
      return
    }

    if (!keepAmbient) {
      this.playVictorySynth()
    }
  }

  private playVictorySynth(): void {
    const ctx = this.getAudioContext()
    if (!ctx) return

    const now = ctx.currentTime
    const chord = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const start = now + idx * 0.09

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, start)

      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.15, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.48)
    })
  }

  /** Останавливает текущую фоновую музыку или трек конца миссии */
  public stopMusic(): void {
    if (this.activeDefeatOsc) {
      try {
        this.activeDefeatOsc.stop()
        this.activeDefeatOsc.disconnect()
      } catch {}
      this.activeDefeatOsc = null
    }
    this.clearFadeTimer()
    if (!this.activeMusic) {
      this.activeMusicUrl = null
      this.isAmbientLoop = false
      return
    }
    this.activeMusic.pause()
    this.activeMusic.currentTime = 0
    this.activeMusic = null
    this.activeMusicUrl = null
    this.isAmbientLoop = false
  }

  /** Ставит фоновый трек миссии на паузу или возобновляет его безопасно без AbortError */
  public setMusicPaused(paused: boolean): void {
    this.isMusicPaused = paused
    const track = this.activeMusic
    if (!track || !this.isAmbientLoop) return

    if (paused) {
      if (this.playPromise) {
        this.playPromise
          .then(() => {
            if (this.isMusicPaused && this.activeMusic === track && !track.paused) {
              track.pause()
            }
          })
          .catch(() => {})
      } else if (!track.paused) {
        track.pause()
      }
    } else if (!this.isMuted.value && track.paused) {
      const p = track.play()
      this.playPromise = p
      p.then(() => {
        if (this.playPromise === p) this.playPromise = null
        if (this.isMusicPaused && this.activeMusic === track) {
          track.pause()
        }
      }).catch((err: unknown) => {
        if (this.playPromise === p) this.playPromise = null
        if ((err as { name?: string })?.name !== 'AbortError') {
          this.debugLog.log('AUDIO_ERR', 'resume play() rejected', {
            name: (err as { name?: string })?.name,
            msg: (err as { message?: string })?.message,
          })
        }
      })
    }
  }
  
  /** Запускает фоновую музыку миссии без дублирования одного и того же трека */
  public playAmbientMusic(url?: string, volume = 0.32, loop = true): void {
    const targetVol = Math.max(0, Math.min(1, volume))

    // 1. Защита от повторного запуска и наложения того же самого трека
    if (url && this.activeMusic && this.activeMusicUrl === url && this.isAmbientLoop) {
      this.clearFadeTimer()
      const track = this.activeMusic
      track.loop = loop
      track.volume = targetVol
      if (!this.isMuted.value && !this.isMusicPaused && track.paused) {
        const p = track.play()
        this.playPromise = p
        p.then(() => {
          if (this.playPromise === p) this.playPromise = null
          if (this.isMusicPaused && this.activeMusic === track) {
            track.pause()
          }
        }).catch(() => {
          if (this.playPromise === p) this.playPromise = null
        })
      }
      return
    }

    // 2. Если играет другой трек — отменяем старый таймер затухания и плавно гасим предыдущий трек
    this.clearFadeTimer()
    const prevTrack = this.activeMusic
    if (prevTrack) {
      this.activeMusic = null
      this.activeMusicUrl = null
      this.isAmbientLoop = false
      const startVol = prevTrack.volume
      const fadeSteps = 8
      let step = 0
      this.fadeTimer = setInterval(() => {
        step += 1
        prevTrack.volume = Math.max(0, startVol * (1 - step / fadeSteps))
        if (step >= fadeSteps) {
          this.clearFadeTimer()
          prevTrack.pause()
          prevTrack.currentTime = 0
        }
      }, 50)
    }

    if (!url || typeof Audio === 'undefined') return

    let track = this.audioCache.get(url)
    if (!track) {
      track = new Audio(url)
      track.preload = 'auto'
      this.audioCache.set(url, track)
    }

    track.currentTime = 0
    track.loop = loop
    track.volume = targetVol
    this.activeMusic = track
    this.activeMusicUrl = url
    this.isAmbientLoop = true

    if (!this.isMuted.value && !this.isMusicPaused) {
      const p = track.play()
      this.playPromise = p
      p.then(() => {
        if (this.playPromise === p) this.playPromise = null
        if (this.isMusicPaused && this.activeMusic === track) {
          track.pause()
        }
      }).catch((err: unknown) => {
        if (this.playPromise === p) this.playPromise = null
        if ((err as { name?: string })?.name !== 'AbortError') {
          this.debugLog.log('AUDIO_ERR', 'track.play() rejected', {
            name: (err as { name?: string })?.name,
            msg: (err as { message?: string })?.message,
          })
        }
      })
    }
  }

  /** Тяжёлый залп плазменного дробовика */
  public playPlasmaShoot(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(240, now)
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.24)

    gain.gain.setValueAtTime(0.24, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.26)
  }

  /** Извлечение обоймы при начале перезарядки */
  public playReloadStart(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(480, now)
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.09)

    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.11)
  }

  /** Щелчок затвора при завершении перезарядки / подборе патронов */
  public playReloadFinish(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    const playClick = (freq: number, offset: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(freq, now + offset)
      gain.gain.setValueAtTime(0.12, now + offset)
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + offset)
      osc.stop(now + offset + 0.065)
    }

    playClick(360, 0)
    playClick(620, 0.07)
  }

  /** Сухой щелчок пустого магазина */
  public playEmptyClick(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(920, now)
    gain.gain.setValueAtTime(0.09, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.035)
  }

  /** HL_ENEMY Нарастающий ультразвуковой писк зарядки волны Хаундая */
  public playHoundeyeCharge(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(320, now)
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.6)

    gain.gain.setValueAtTime(0.01, now)
    gain.gain.linearRampToValueAtTime(0.14, now + 0.52)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.64)
  }

  /** HL_ENEMY Выброс звуковой ударной волны Хаундая */
  public playHoundeyeBlast(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(980, now)
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.34)

    gain.gain.setValueAtTime(0.28, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.38)
  }

}

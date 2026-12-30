import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { DebugLogService } from './DebugLogService'
import { AUDIO_PREVIEW_AMBIENT_URL, AUDIO_PREVIEW_SFX_URL, getStorageKey } from './storageVersion'

const STORAGE_AUDIO_KEY = getStorageKey('city-of-ash:audio_v1')

interface AudioPrefs {
  musicVolume: number
  sfxVolume: number
  isMuted: boolean
}

export interface ProximityAudioConfig {
  /** URL зацикленного аудиофайла (гул сервоприводов, шаги меха, работа двигателя) */
  url: string
  /** Дистанция (в метрах), ближе которой громкость максимальна (`maxVolume`) */
  minRadius: number
  /** Дистанция (в метрах), дальше которой громкость падает до `minVolume` (или 0, если `stopOutOfRange: true`) */
  maxRadius: number
  /** Минимальная громкость (от 0 до 1) на границе `maxRadius` */
  minVolume: number
  /** Максимальная громкость (от 0 до 1) внутри `minRadius` */
  maxVolume: number
  /** Если true — полностью останавливает воспроизведение за пределами `maxRadius` для экономии ресурсов */
  stopOutOfRange?: boolean
  /** Если true — трек звучит только в момент ведения огня (`lastShotAt`), заменяя одиночные синтезированные выстрелы */
  onlyWhenFiring?: boolean
}

const loadAudioPrefs = (): AudioPrefs => {
  try {
    const raw = localStorage.getItem(STORAGE_AUDIO_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AudioPrefs>
      return {
        musicVolume: Math.max(0, Math.min(1, Number(parsed.musicVolume ?? 0.5))),
        sfxVolume: Math.max(0, Math.min(1, Number(parsed.sfxVolume ?? 0.5))),
        isMuted: Boolean(parsed.isMuted),
      }
    }
  } catch {}
  return { musicVolume: 0.5, sfxVolume: 0.5, isMuted: false }
}

export class SoundService extends BaseREServiceEnhanced {
  private readonly debugLog = this.engine.inject(DebugLogService)
  private readonly initialPrefs = loadAudioPrefs()

  public readonly isMuted = this.engine.signal<boolean>(this.initialPrefs.isMuted)
  public readonly musicVolume = this.engine.signal<number>(this.initialPrefs.musicVolume)
  public readonly sfxVolume = this.engine.signal<number>(this.initialPrefs.sfxVolume)
  public readonly isAudioModalOpen = this.engine.signal<boolean>(false)

  private ctx: AudioContext | null = null
  private sfxGain: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null

  private activeMusic: HTMLAudioElement | null = null
  private activeMusicUrl: string | null = null
  private baseTrackVolume = 0.32
  private isAmbientLoop = false
  private isMusicPaused = false
  private fadeTimer: ReturnType<typeof setInterval> | null = null

  private playPromise: Promise<void> | null = null

  private previewMusic: HTMLAudioElement | null = null
  private pausedMainMusicForPreview = false

  private readonly proximityTracks = new Map<
    string,
    { audio: HTMLAudioElement; url: string; playPromise: Promise<void> | null }
  >()

  private startPreviewAmbient(): void {
    if (this.isMuted.value || !AUDIO_PREVIEW_AMBIENT_URL || typeof Audio === 'undefined') return

    // Если сейчас играет трек активной миссии — временно ставим его на паузу
    if (this.activeMusic && !this.activeMusic.paused) {
      this.activeMusic.pause()
      this.pausedMainMusicForPreview = true
    }

    if (!this.previewMusic) {
      const audio = new Audio(AUDIO_PREVIEW_AMBIENT_URL)
      audio.loop = true
      this.previewMusic = audio
    }

    this.previewMusic.volume = Math.max(0, Math.min(1, 0.35 * this.musicVolume.value))
    if (this.previewMusic.paused) {
      this.previewMusic.play().catch(() => {})
    }
  }

  private stopPreviewAmbient(): void {
    if (this.previewMusic) {
      this.previewMusic.pause()
      this.previewMusic.currentTime = 0
      this.previewMusic = null
    }

    // Если ставили основной трек миссии на паузу ради предпросмотра — возвращаем его (если игра не на паузе)
    if (this.pausedMainMusicForPreview) {
      this.pausedMainMusicForPreview = false
      if (this.activeMusic && !this.isMuted.value && !this.isMusicPaused) {
        this.activeMusic.play().catch(() => {})
      }
    }
  }

  /** Проигрывает тестовый эффект при изменении ползунка громкости SFX */
  public playPreviewSfx(): void {
    if (this.isMuted.value || this.sfxVolume.value <= 0) return
    this.playAudioUrl(AUDIO_PREVIEW_SFX_URL || undefined, () => {
      this.playObjectiveUpdate()
    })
  }

  private getAudioContext(): AudioContext | null {
    return this.ensureContext()?.ctx ?? null
  }

  public onInit(): void {
    this.engine.effect(() => {
      const prefs: AudioPrefs = {
        musicVolume: this.musicVolume.value,
        sfxVolume: this.sfxVolume.value,
        isMuted: this.isMuted.value,
      }
      try {
        localStorage.setItem(STORAGE_AUDIO_KEY, JSON.stringify(prefs))
      } catch {}

      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain?.setValueAtTime?.(prefs.isMuted ? 0 : prefs.sfxVolume, this.ctx.currentTime)
      }

      if (this.activeMusic) {
        this.activeMusic.volume = prefs.isMuted
          ? 0
          : Math.max(0, Math.min(1, this.baseTrackVolume * prefs.musicVolume))
      }

      if (this.previewMusic) {
        this.previewMusic.volume = prefs.isMuted
          ? 0
          : Math.max(0, Math.min(1, 0.35 * prefs.musicVolume))
      }
    })

    this.engine.effect(() => {
      const isOpen = this.isAudioModalOpen.value
      const muted = this.isMuted.value
      this.engine.untrack(() => {
        if (isOpen && !muted) {
          this.startPreviewAmbient()
        } else {
          this.stopPreviewAmbient()
        }
      })
    })
  }

  private clearFadeTimer(): void {
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer)
      this.fadeTimer = null
    }
  }

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.isMuted.value || typeof window === 'undefined') return null

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.sfxGain = this.ctx.createGain()
      this.sfxGain.gain.setValueAtTime(this.sfxVolume.value, this.ctx.currentTime)
      this.sfxGain.connect(this.ctx.destination)
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }

    return { ctx: this.ctx, out: this.sfxGain ?? this.ctx.destination }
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
      for (const entry of this.proximityTracks.values()) {
        entry.audio.pause()
      }
    } else if (this.activeMusic && this.isAmbientLoop && !this.isMusicPaused) {
      this.activeMusic.play().catch(() => {})
    }
  }

  /** Звук выстрела игрока (лазерный импульс) */
  public playShoot(): void {
    const audio = this.ensureContext()
    if (!audio) return
    const { ctx, out } = audio

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(860, now)
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.12)

    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)

    osc.connect(gain)
    gain.connect(out)

    osc.start(now)
    osc.stop(now + 0.12)
  }

  /** Звонкий металлический перезвон при подборе ключа */
  public playKeyPickup(): void {
    const audio = this.ensureContext()
    if (!audio) return
    const { ctx, out } = audio

    const now = ctx.currentTime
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
      gain.connect(out)

      osc.start(start)
      osc.stop(start + 0.25)
    })
  }

  /** Тяжёлый металлический лязг при попадании по бронированному боссу */
  public playArmorHit(): void {
    const audio = this.ensureContext()
    if (!audio) return
    const { ctx, out } = audio

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(195, now)
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.14)

    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15)

    osc.connect(gain)
    gain.connect(out)

    osc.start(now)
    osc.stop(now + 0.16)
  }

  /** Звук выстрела вражеской турели (более низкий плазменный тон) */
  public playEnemyShoot(): void {
    const audio = this.ensureContext()
    if (!audio) return
    const { ctx, out } = audio

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'square'
    osc.frequency.setValueAtTime(420, now)
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.16)

    gain.gain.setValueAtTime(0.1, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)

    osc.connect(gain)
    gain.connect(out)

    osc.start(now)
    osc.stop(now + 0.16)
  }

  /** Звук попадания в цель / получения урона игроком */
  public playHit(isPlayerDamage = false): void {
    const audio = this.ensureContext()
    if (!audio) return
    const { ctx, out } = audio

    const now = ctx.currentTime

    if (!isPlayerDamage) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(340, now)
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.11)

      gain.gain.setValueAtTime(0.14, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11)

      osc.connect(gain)
      gain.connect(out)

      osc.start(now)
      osc.stop(now + 0.11)
      return
    }

    const thudOsc = ctx.createOscillator()
    const thudGain = ctx.createGain()
    thudOsc.type = 'sine'
    thudOsc.frequency.setValueAtTime(145, now)
    thudOsc.frequency.exponentialRampToValueAtTime(34, now + 0.19)

    thudGain.gain.setValueAtTime(0.28, now)
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19)

    thudOsc.connect(thudGain)
    thudGain.connect(out)
    thudOsc.start(now)
    thudOsc.stop(now + 0.19)

    const alertOsc = ctx.createOscillator()
    const alertGain = ctx.createGain()
    alertOsc.type = 'square'
    alertOsc.frequency.setValueAtTime(540, now)
    alertOsc.frequency.setValueAtTime(380, now + 0.06)

    alertGain.gain.setValueAtTime(0.07, now)
    alertGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13)

    alertOsc.connect(alertGain)
    alertGain.connect(out)
    alertOsc.start(now)
    alertOsc.stop(now + 0.13)
  }

  /** Звук взрыва / уничтожения врага (фильтрованный белый шум) */
  public playExplosion(): void {
    const audio = this.ensureContext()
    if (!audio) return
    const { ctx, out } = audio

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
    gain.connect(out)

    noise.start(now)
    noise.stop(now + 0.45)
  }

  /** Звуковой сигнал победы / открытия шлюза */
  public playSuccess(): void {
    const audio = this.ensureContext()
    if (!audio) return
    const { ctx, out } = audio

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
      gain.connect(out)

      osc.start(start)
      osc.stop(start + 0.25)
    })
  }

  public destroy(): void {
    this.stopAllProximityLoops()
    this.stopMusic()
    this.sfxGain?.disconnect?.()
    this.sfxGain = null
    this.ctx?.close?.().catch?.(() => {})
    this.ctx = null
  }
    /** Двухтональный цифровой сигнал успешного взлома терминала */
  public playTerminalHack(): void {
    const audio = this.ensureContext()
    if (!audio) return
    const { ctx, out } = audio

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
      gain.connect(out)
      osc.start(start)
      osc.stop(start + 0.15)
    })
  }

  /** Короткий радио-сигнал при обновлении задачи / диалога */
  public playObjectiveUpdate(): void {
    const audio = this.ensureContext()
    if (!audio) return
    const { ctx, out } = audio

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
    gain.connect(out)
    osc.start(now)
    osc.stop(now + 0.15)
  }

  private lastDefeatAt = -10000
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
        this.activeDefeatOsc.stop?.()
        this.activeDefeatOsc.disconnect?.()
      } catch {}
      this.activeDefeatOsc = null
    }

    const ctx = this.getAudioContext()
    if (!ctx) return
    const out = this.sfxGain ?? ctx.destination

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    this.activeDefeatOsc = osc

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(220, now)
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.65)

    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68)

    if (typeof ctx.createBiquadFilter === 'function') {
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(550, now)
      osc.connect(filter)
      filter.connect(gain)
    } else {
      osc.connect(gain)
    }

    gain.connect(out)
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
    if (this.isMuted.value || this.sfxVolume.value <= 0) return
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
    clone.volume = Math.max(0, Math.min(1, 0.75 * this.sfxVolume.value))
    clone.play().catch(() => {
      fallback?.()
    })
  }

  /** Звук «Доступ разрешён» (Access Granted) в стиле терминалов Half-Life */
  public playDoorOpen(customUrl?: string): void {
    this.playAudioUrl(customUrl, () => {
      const audio = this.ensureContext()
      if (!audio) return
      const { ctx, out } = audio

      const now = ctx.currentTime

      const playTone = (freq: number, startTime: number, duration: number, volume: number) => {
        const osc = ctx.createOscillator()
        const subOsc = ctx.createOscillator()
        const gain = ctx.createGain()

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
        gain.connect(out)

        osc.start(startTime)
        subOsc.start(startTime)
        osc.stop(startTime + duration + 0.01)
        subOsc.stop(startTime + duration + 0.01)
      }

      playTone(880, now, 0.075, 0.12)
      playTone(1174.66, now + 0.105, 0.17, 0.14)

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
      latchGain.connect(out)
      latchOsc.start(latchStart)
      latchOsc.stop(latchStart + 0.055)
    })
  }

  /** Двойной низкий сигнал отказа в доступе (Access Denied в стиле Half-Life) */
  public playAccessDenied(): void {
    const audio = this.ensureContext()
    if (!audio) return
    const { ctx, out } = audio

    const now = ctx.currentTime

    const playBuzz = (startTime: number, duration: number) => {
      const osc = ctx.createOscillator()
      const subOsc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()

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
      gain.connect(out)

      osc.start(startTime)
      subOsc.start(startTime)
      osc.stop(startTime + duration + 0.01)
      subOsc.stop(startTime + duration + 0.01)
    }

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
      this.baseTrackVolume = 0.7
      track.volume = Math.max(0, Math.min(1, this.baseTrackVolume * this.musicVolume.value))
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
const audio = this.ensureContext()
if (!audio) return
const { ctx, out } = audio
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
gain.connect(out)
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

  /**
   * Синхронизирует позиционные зацикленные треки живых сущностей (например, гул механизмов ED-209)
   * с учётом расстояния от игрока, глобальной громкости SFX, Muted и паузы игры.
   */
  public syncProximityLoops(
    sources: ReadonlyArray<{
      id: string
      distance: number
      config: ProximityAudioConfig
    }>,
    isGamePaused = false
  ): void {
    if (typeof Audio === 'undefined') return

    const activeIds = new Set<string>()
    const shouldSilence = this.isMuted.value || isGamePaused || this.sfxVolume.value <= 0

    for (const src of sources) {
      const { id, distance, config } = src
      if (!config.url) continue
      activeIds.add(id)

      const minR = Math.max(0, Number(config.minRadius ?? 2))
      const maxR = Math.max(minR + 0.1, Number(config.maxRadius ?? 25))
      const minV = Math.max(0, Math.min(1, Number(config.minVolume ?? 0)))
      const maxV = Math.max(minV, Math.min(1, Number(config.maxVolume ?? 0.5)))

      const outOfRange = Boolean(config.stopOutOfRange) && distance > maxR

      // Линейная интерполяция громкости: 1 в пределах minRadius -> 0 на границе maxRadius
      const t = Math.max(0, Math.min(1, (distance - minR) / (maxR - minR)))
      const rawVol = outOfRange ? 0 : maxV + (minV - maxV) * t
      const finalVol = shouldSilence ? 0 : Math.max(0, Math.min(1, rawVol * this.sfxVolume.value))

      let entry = this.proximityTracks.get(id)

      // Если у сущности сменился URL трека — пересоздаём канал
      if (entry && entry.url !== config.url) {
        entry.audio.pause()
        entry.audio.currentTime = 0
        this.proximityTracks.delete(id)
        entry = undefined
      }

      if (!entry) {
        if (shouldSilence || outOfRange || finalVol <= 0.001) continue
        const audio = new Audio(config.url)
        audio.loop = true
        audio.preload = 'auto'
        audio.volume = finalVol
        entry = { audio, url: config.url, playPromise: null }
        this.proximityTracks.set(id, entry)

        const p = audio.play()
        entry.playPromise = p
        p.then(() => {
          if (entry && entry.playPromise === p) entry.playPromise = null
        }).catch(() => {
          if (entry && entry.playPromise === p) entry.playPromise = null
        })
        continue
      }

      entry.audio.volume = finalVol

      if (shouldSilence || outOfRange || finalVol <= 0.001) {
        if (!entry.audio.paused) {
          if (entry.playPromise) {
            const target = entry
            entry.playPromise
              .then(() => {
                if (target.audio.volume <= 0.001 && !target.audio.paused) {
                  target.audio.pause()
                }
              })
              .catch(() => {})
          } else {
            entry.audio.pause()
          }
        }
      } else if (entry.audio.paused) {
        const target = entry
        const p = entry.audio.play()
        entry.playPromise = p
        p.then(() => {
          if (target.playPromise === p) target.playPromise = null
        }).catch(() => {
          if (target.playPromise === p) target.playPromise = null
        })
      }
    }

    // Останавливаем и удаляем каналы тех сущностей, которые погибли, исчезли или деактивированы
    for (const [id, entry] of this.proximityTracks.entries()) {
      if (!activeIds.has(id)) {
        entry.audio.pause()
        entry.audio.currentTime = 0
        this.proximityTracks.delete(id)
      }
    }
  }

  /** Принудительно останавливает все позиционные лупы (при выходе в меню или смене миссии) */
  public stopAllProximityLoops(): void {
    for (const entry of this.proximityTracks.values()) {
      entry.audio.pause()
      entry.audio.currentTime = 0
    }
    this.proximityTracks.clear()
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
const rawTargetVol = Math.max(0, Math.min(1, volume))
this.baseTrackVolume = rawTargetVol
const effectiveVol = this.isMuted.value ? 0 : rawTargetVol * this.musicVolume.value
if (url && this.activeMusic && this.activeMusicUrl === url && this.isAmbientLoop) {
this.clearFadeTimer()
const track = this.activeMusic
track.loop = loop
track.volume = effectiveVol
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
track.volume = effectiveVol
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
const audio = this.ensureContext()
if (!audio) return
const { ctx, out } = audio
const now = ctx.currentTime
const osc = ctx.createOscillator()
const gain = ctx.createGain()
osc.type = 'sawtooth'
osc.frequency.setValueAtTime(240, now)
osc.frequency.exponentialRampToValueAtTime(42, now + 0.24)
gain.gain.setValueAtTime(0.24, now)
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25)
osc.connect(gain)
gain.connect(out)
osc.start(now)
osc.stop(now + 0.26)
}
/** Извлечение обоймы при начале перезарядки */
public playReloadStart(): void {
const audio = this.ensureContext()
if (!audio) return
const { ctx, out } = audio
const now = ctx.currentTime
const osc = ctx.createOscillator()
const gain = ctx.createGain()
osc.type = 'triangle'
osc.frequency.setValueAtTime(480, now)
osc.frequency.exponentialRampToValueAtTime(210, now + 0.09)
gain.gain.setValueAtTime(0.14, now)
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
osc.connect(gain)
gain.connect(out)
osc.start(now)
osc.stop(now + 0.11)
}
/** Щелчок затвора при завершении перезарядки / подборе патронов */
public playReloadFinish(): void {
const audio = this.ensureContext()
if (!audio) return
const { ctx, out } = audio
const now = ctx.currentTime
const playClick = (freq: number, offset: number) => {
const osc = ctx.createOscillator()
const gain = ctx.createGain()
osc.type = 'square'
osc.frequency.setValueAtTime(freq, now + offset)
gain.gain.setValueAtTime(0.12, now + offset)
gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06)
osc.connect(gain)
gain.connect(out)
osc.start(now + offset)
osc.stop(now + offset + 0.065)
}
playClick(360, 0)
playClick(620, 0.07)
}
/** Сухой щелчок пустого магазина */
public playEmptyClick(): void {
const audio = this.ensureContext()
if (!audio) return
const { ctx, out } = audio
const now = ctx.currentTime
const osc = ctx.createOscillator()
const gain = ctx.createGain()
osc.type = 'square'
osc.frequency.setValueAtTime(920, now)
gain.gain.setValueAtTime(0.09, now)
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03)
osc.connect(gain)
gain.connect(out)
osc.start(now)
osc.stop(now + 0.035)
}
/** HL_ENEMY Нарастающий ультразвуковой писк зарядки волны Хаундая */
public playHoundeyeCharge(): void {
const audio = this.ensureContext()
if (!audio) return
const { ctx, out } = audio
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
gain.connect(out)
osc.start(now)
osc.stop(now + 0.64)
}
/** HL_ENEMY Выброс звуковой ударной волны Хаундая */
public playHoundeyeBlast(): void {
const audio = this.ensureContext()
if (!audio) return
const { ctx, out } = audio
const now = ctx.currentTime
const osc = ctx.createOscillator()
const gain = ctx.createGain()
osc.type = 'triangle'
osc.frequency.setValueAtTime(980, now)
osc.frequency.exponentialRampToValueAtTime(52, now + 0.34)
gain.gain.setValueAtTime(0.28, now)
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36)
osc.connect(gain)
gain.connect(out)
osc.start(now)
osc.stop(now + 0.38)
}
}
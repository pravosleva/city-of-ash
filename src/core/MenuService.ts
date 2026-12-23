import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { LoopService } from './LoopService'
import { WorldService } from './WorldService'
import { ScenarioService } from '../scenario/ScenarioService'
import { BUILT_IN_MISSIONS, ScenarioEditorService } from '../scenario/ScenarioEditorService'
import { SoundService } from './SoundService'
import { ProgressService } from './ProgressService'
import { InputService } from './InputService'
import { PwaService } from './PwaService'
import { AnalyticsService } from './AnalyticsService'
import { DebugLogService } from './DebugLogService'
import { useRouter } from '@pravosleva/reactive-engine/router'

export type ScreenMode = 'menu' | 'playing'

export interface MainMenuConfig {
  title: string
  subtitle: string
  accentColor: string
}

const STORAGE_MENU_KEY = 're_3d_menu_config_v1'

const DEFAULT_MENU_CONFIG: MainMenuConfig = {
  title: 'SECTOR-7: REACTIVE 3D',
  subtitle: 'Движок игр с настраиваемыми сценариями на сигналах',
  accentColor: '#38bdf8',
}

export class MenuService extends BaseREServiceEnhanced {
  private readonly loop = this.engine.inject(LoopService)
  private readonly world = this.engine.inject(WorldService)
  private readonly scenarios = this.engine.inject(ScenarioService)
  private readonly editor = this.engine.inject(ScenarioEditorService)
  private readonly sound = this.engine.inject(SoundService)
  private readonly input = this.engine.inject(InputService)
  private readonly analytics = this.engine.inject(AnalyticsService)
  private readonly router = useRouter()

  private readonly debugLog = this.engine.inject(DebugLogService)
  private lastPointerUnlockAt = -1000

  public readonly screenMode = this.engine.signal<ScreenMode>('menu')
  public readonly config = this.engine.signal<MainMenuConfig>(this.loadConfig())
  public readonly isCustomizingMenu = this.engine.signal(false)

  /** Индекс выбранного пункта на экране победы (0 = В главное меню, 1 = Продолжить) */
  public readonly victoryCursor = this.engine.signal(1)

  /** Индекс выбранного пункта в главном меню (0 = Играть, 1 = Конструктор) */
  public readonly menuCursor = this.engine.signal(0)

  /** Индекс выбранного пункта на экране поражения (0 = Попробовать, 1 = Выйти в меню) */
  public readonly gameOverCursor = this.engine.signal(0)

  /** Реактивная проверка смерти игрока с подпиской на пересоздание мира */
  public readonly isPlayerDead = this.engine.computed(() => {
    void this.world.entityIds.value
    const player = this.world.getEntity('player')
    const dead = player ? !player.isAlive.value : false
    return dead || this.scenarios.isTimeExpired.value
  })

  public readonly isCampaignFinished = this.engine.signal(false)

  /** ID следующей миссии, ожидающей нажатия кнопки «Продолжить» (null = последняя миссия) */
  public readonly pendingNextMissionId = this.engine.signal<string | null>(null)

  private readonly progress = this.engine.inject(ProgressService)

  public readonly isVictoryMusicKept = this.engine.signal(false)
  
  private readonly pwa = this.engine.inject(PwaService)

  private isCurrentRunFinished = false

  public onInit(): void {
    this.loop.isPaused.value = true

    this.engine.effect(() => {
      try {
        localStorage.setItem(STORAGE_MENU_KEY, JSON.stringify(this.config.value))
      } catch {
        // Игнорируем ошибку storage
      }
    })

    // [ANALYTICS] 1. Событие поражения (гибель игрока или истечение времени)
    let wasPlayerDead = false
    this.engine.effect(() => {
      const deadInPlay = Boolean(this.isPlayerDead.value && this.screenMode.value === 'playing')
      if (deadInPlay && !wasPlayerDead) {
        wasPlayerDead = true
        this.isCurrentRunFinished = true
        this.engine.untrack(() => {
          this.gameOverCursor.value = 0
          this.input.exitPointerLock()

          this.analytics.trackEvent('mission_fail', {
            mission_id: this.editor.draft.value.id,
            elapsed_sec: Math.round(this.scenarios.missionElapsedSec.value),
            reason: this.scenarios.isTimeExpired.value ? 'time_expired' : 'player_died',
          })
        })
      } else if (!deadInPlay) {
        wasPlayerDead = false
      }
    })

    // [ALALYTICS] 2. Событие успешного завершения миссии
    this.engine.effect(() => {
      if (!this.scenarios.isMissionCompleted.value || this.screenMode.value !== 'playing') return

      this.isCurrentRunFinished = true
      this.engine.untrack(() => {
        this.input.exitPointerLock()

        const currentId = this.editor.draft.value.id
        const explicitNextId = this.scenarios.nextMissionId.value
        const currentIdx = BUILT_IN_MISSIONS.findIndex((m) => m.id === currentId)

        const targetNextId =
          explicitNextId ??
          (currentIdx >= 0 && BUILT_IN_MISSIONS.length > currentIdx + 1
            ? BUILT_IN_MISSIONS[currentIdx + 1].id
            : null)
        if (targetNextId) {
          this.victoryCursor.value = 1
          this.pendingNextMissionId.value = targetNextId
        }

        this.progress.markMissionCompleted(currentId, targetNextId)

        this.analytics.trackEvent('mission_complete', {
          mission_id: currentId,
          elapsed_sec: Math.round(this.scenarios.missionElapsedSec.value),
          is_campaign_end: !targetNextId,
        })

        const keepAmbient = Boolean(this.scenarios.activeScenario.value?.keepAmbientOnVictory)
        this.isVictoryMusicKept.value = keepAmbient
        const victorySoundUrl = this.scenarios.activeVictoryScreen.value?.victorySoundUrl
        this.sound.playVictory(victorySoundUrl, keepAmbient)

        this.loop.isPaused.value = true
        if (targetNextId) {
          this.pendingNextMissionId.value = targetNextId
        } else {
          this.isCampaignFinished.value = true
        }
      })
    })

    let wasPointerLockedInFps = false

    this.engine.effect(() => {
      const isFps = this.input.cameraMode.value === 'fps'
      const isLocked = this.input.isPointerLocked.value

      if (isFps && isLocked) {
        wasPointerLockedInFps = true
        return
      }

      // Ставим на паузу только если курсор БЫЛ захвачен в FPS и игрок нажал Esc
      if (
        wasPointerLockedInFps &&
        isFps &&
        !isLocked &&
        this.screenMode.value === 'playing' &&
        !this.isPlayerDead.value &&
        !this.pendingNextMissionId.value &&
        !this.isCampaignFinished.value
      ) {
        this.lastPointerUnlockAt = performance.now()
        this.debugLog.log('PTR_UNLOCK_PAUSE', 'Auto-paused on pointer unlock', {
          wasPaused: this.loop.isPaused.value,
          cameraMode: this.input.cameraMode.value,
        })
        this.loop.isPaused.value = true
      }

      if (!isLocked) {
        wasPointerLockedInFps = false
      }
    })
  }

  public continueCampaign = (): void => {
    const targetId = this.progress.state.value.lastMissionId
    this.editor.selectMissionById(targetId)
    this.startGame()
  }

  public proceedToNextMission = (): void => {
    const nextId = this.pendingNextMissionId.value
    if (!nextId) return
    this.pendingNextMissionId.value = null
    this.editor.selectMissionById(nextId)
    this.startGame()
  }

  private loadConfig(): MainMenuConfig {
    try {
      const raw = localStorage.getItem(STORAGE_MENU_KEY)
      return raw ? { ...DEFAULT_MENU_CONFIG, ...JSON.parse(raw) } : { ...DEFAULT_MENU_CONFIG }
    } catch {
      return { ...DEFAULT_MENU_CONFIG }
    }
  }

  public updateConfig(patch: Partial<MainMenuConfig>): void {
    this.config.value = { ...this.config.value, ...patch }
  }

  private ensurePlayRoute(): void {
    try {
      const router = useRouter()
      if (router.path.value !== '/play') {
        router.navigate('/play')
      }
    } catch {
      if (typeof window !== 'undefined' && window.location.hash !== '#/play') {
        window.location.hash = '#/play'
      }
    }
  }

  public startGame = (): void => {
    if (this.router.path.value !== '/play') {
      this.ensurePlayRoute()
    }
    this.isVictoryMusicKept.value = false
    this.isCurrentRunFinished = false
    const targetId = this.editor.draft.value.id
    if (!this.progress.isUnlocked(targetId)) return

    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }

    this.progress.setLastMission(targetId)
    this.isCampaignFinished.value = false
    this.pendingNextMissionId.value = null

    // 1. Мгновенно гасим саундтрек победы предыдущей миссии
    this.sound.stopMusic()

    // 2. Переводим цикл и экран в активный режим 'playing' ДО загрузки сценария,
    // чтобы эффект в main.tsx не поставил музыку на паузу внутри батча loadScenario
    this.engine.batch(() => {
      this.scenarios.isMissionCompleted.value = false
      this.loop.isPaused.value = false
      this.screenMode.value = 'playing'
      if (typeof window !== 'undefined' && window.location.hash !== '#/play') {
        window.location.hash = '#/play'
      }
      this.gameOverCursor.value = 0
    })
    this.sound.setMusicPaused(false)
    this.input.resetLook()

    // 3. Загружаем новый сценарий — playAmbientMusic увидит paused=false и запустит трек внутри клика
    this.scenarios.loadScenario(structuredClone(this.editor.draft.value))

    if (this.input.cameraMode.value === 'fps') {
      this.input.requestPointerLock()
    }

    // Авторазворачивание на весь экран для мобильного браузера (если ещё не установлено PWA)
    if (
      this.input.isTouchDevice.value &&
      !this.pwa.isInstalled.value &&
      typeof document !== 'undefined'
    ) {
      const el = document.documentElement as unknown as {
        requestFullscreen?: () => Promise<void>
        webkitRequestFullscreen?: () => Promise<void>
      }
      const req = el.requestFullscreen || el.webkitRequestFullscreen
      req?.call(document.documentElement)?.catch?.(() => {})
    }

    // [ANALYTICS] Старт миссии
    this.analytics.trackEvent('mission_start', {
      mission_id: targetId,
      camera_mode: this.input.cameraMode.value,
      is_touch: this.input.isTouchDevice.value,
    })
  }

  public exitToMenu = (): void => {
    this.debugLog.log('EXIT_MENU', 'Start exitToMenu', {
      hash: typeof window !== 'undefined' ? window.location.hash : 'no-win',
      screenModeBefore: this.screenMode.value,
      pausedBefore: this.loop.isPaused.value,
    })
    this.input.exitPointerLock()
    const isVictoryState =
      this.scenarios.isMissionCompleted.value ||
      Boolean(this.pendingNextMissionId.value) ||
      this.isCampaignFinished.value
    const wasDeadOrCompleted = this.isCurrentRunFinished || this.isPlayerDead.value || isVictoryState
    const keepVictoryAmbient =
      isVictoryState &&
      Boolean(this.scenarios.activeScenario.value?.keepAmbientOnVictory)

    this.engine.batch(() => {
      if (this.router.path.value !== '/play') {
        this.ensurePlayRoute()
        this.debugLog.log('EXIT_MENU', 'After ensurePlayRoute', {
          hash: typeof window !== 'undefined' ? window.location.hash : 'no-win',
          screenModeAfter: this.screenMode.value,
        })
      }
      this.scenarios.isMissionCompleted.value = false
      this.pendingNextMissionId.value = null
      this.isCampaignFinished.value = false
      this.loop.isPaused.value = true
      this.menuCursor.value = 0
      this.screenMode.value = 'menu'
    })

    if (wasDeadOrCompleted) {
      this.scenarios.stopScenario()
      this.world.clearWorld()
      if (!keepVictoryAmbient) {
        this.sound.stopMusic()
      }
    }
  }
  
  /** Обработка навигации стрелками Up/Down и подтверждения по Enter */
  public handleKeyDown = (e: KeyboardEvent): void => {
    // 0. Закрытие открытых панелей редактора по Escape
    if (e.code === 'Escape') {
      if (e.repeat) return

      const msSincePointerUnlock = performance.now() - this.lastPointerUnlockAt
      this.debugLog.log('ESC_KEY', 'Escape pressed', {
        screenMode: this.screenMode.value,
        isPaused: this.loop.isPaused.value,
        isLocked: this.input.isPointerLocked.value,
        msSincePointerUnlock: Math.round(msSincePointerUnlock),
      })

      if (this.editor.isOpen.value) {
        e.preventDefault()
        this.editor.toggleOpen()
        return
      }
      if (this.isCustomizingMenu.value) {
        e.preventDefault()
        this.isCustomizingMenu.value = false
        return
      }
      // Игнорируем Escape, если он пришёл в течение 150 мс после системного pointerlockchange (тот же физический клик)
      if (msSincePointerUnlock >= 0 && 150 > msSincePointerUnlock) {
        e.preventDefault()
        return
      }
      if (
        this.screenMode.value === 'playing' &&
        !this.isPlayerDead.value &&
        !this.pendingNextMissionId.value &&
        !this.isCampaignFinished.value
      ) {
        e.preventDefault()
        this.togglePause()
        return
      }
    }

    if (this.editor.isOpen.value || this.isCustomizingMenu.value) return

    // Навигация и подтверждение на промежуточном экране успеха миссии (0 = В меню, 1 = Продолжить)
    if (this.screenMode.value === 'playing' && this.pendingNextMissionId.value) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault()
        this.victoryCursor.value = this.victoryCursor.value === 0 ? 1 : 0
        return
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault()
        if (this.victoryCursor.value === 0) {
          this.exitToMenu()
        } else {
          this.proceedToNextMission()
        }
      }
      return
    }

    const isUp = e.code === 'ArrowUp' || e.code === 'KeyW'
    const isDown = e.code === 'ArrowDown' || e.code === 'KeyS'
    const isConfirm = e.code === 'Enter' || e.code === 'Space'

    // 1. Навигация в Главном меню
    if (this.screenMode.value === 'menu') {
      // - Защита от перехвата клавиш на / и /about
      const hash = typeof window !== 'undefined' ? window.location.hash : ''
      const isPlayRoute = !hash || hash === '#' || hash.startsWith('#/play')
      if (this.screenMode.value === 'menu' && !isPlayRoute) {
        return
      }
      // -
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault()
        const total = BUILT_IN_MISSIONS.length
        const curIdx = Math.max(0, BUILT_IN_MISSIONS.findIndex((m) => m.id === this.editor.draft.value.id))
        const nextIdx = e.code === 'ArrowLeft' ? (curIdx + total - 1) % total : (curIdx + 1) % total
        this.editor.selectMissionById(BUILT_IN_MISSIONS[nextIdx].id)
        return
      }

      if (isUp || isDown) {
        e.preventDefault()
        this.menuCursor.value = this.menuCursor.value === 0 ? 1 : 0
      } else if (isConfirm) {
        e.preventDefault()
        if (this.menuCursor.value === 0) this.startGame()
        else this.editor.toggleOpen()
      }
      return
    }

    // 2. Навигация на экране поражения
    if (this.screenMode.value === 'playing' && this.isPlayerDead.value) {
      if (isUp || isDown) {
        e.preventDefault()
        this.gameOverCursor.value = this.gameOverCursor.value === 0 ? 1 : 0
      } else if (isConfirm) {
        e.preventDefault()
        if (this.gameOverCursor.value === 0) this.startGame()
        else this.exitToMenu()
      }
      return
    }

    // 3. Навигация в меню паузы (4 пункта при доступном Fullscreen или 3 пункта без него)
    if (this.screenMode.value === 'playing' && this.loop.isPaused.value) {
      const canUseFullscreen =
        !this.pwa.isInstalled.value &&
        typeof document !== 'undefined' &&
        Boolean(
          document.documentElement.requestFullscreen ||
            (document.documentElement as unknown as { webkitRequestFullscreen?: () => Promise<void> })
              .webkitRequestFullscreen
        )
      const itemCount = canUseFullscreen ? 4 : 3

      if (isUp) {
        e.preventDefault()
        this.pauseCursor.value = (this.pauseCursor.value + itemCount - 1) % itemCount
      } else if (isDown) {
        e.preventDefault()
        this.pauseCursor.value = (this.pauseCursor.value + 1) % itemCount
      } else if (isConfirm) {
        e.preventDefault()
        const idx = this.pauseCursor.value
        if (idx === 0) {
          this.loop.isPaused.value = false
          if (this.input.cameraMode.value === 'fps') {
            this.input.requestPointerLock()
          }
        } else if (canUseFullscreen && idx === 1) {
          const doc = document as unknown as {
            fullscreenElement?: Element | null
            webkitFullscreenElement?: Element | null
            exitFullscreen?: () => Promise<void>
            webkitExitFullscreen?: () => Promise<void>
          }
          const el = document.documentElement as unknown as {
            requestFullscreen?: () => Promise<void>
            webkitRequestFullscreen?: () => Promise<void>
          }
          if (doc.fullscreenElement || doc.webkitFullscreenElement) {
            ;(doc.exitFullscreen || doc.webkitExitFullscreen)?.call(document)?.catch?.(() => {})
          } else {
            ;(el.requestFullscreen || el.webkitRequestFullscreen)
              ?.call(document.documentElement)
              ?.catch?.(() => {})
          }
        } else if (idx === (canUseFullscreen ? 2 : 1)) {
          this.startGame()
        } else {
          this.exitToMenu()
        }
      }
    }
  }

  /** Индекс выбранного пункта в меню паузы (0 = Продолжить, 1 = Рестарт, 2 = Выйти в меню) */
  public readonly pauseCursor = this.engine.signal(0)

  public togglePause = (): void => {
    if (this.screenMode.value !== 'playing' || this.isPlayerDead.value) return
    const nextPaused = !this.loop.isPaused.value
    this.loop.isPaused.value = nextPaused
    if (nextPaused) {
      this.pauseCursor.value = 0
      this.input.exitPointerLock() // <-- освобождаем мышь при паузе
    } else {
      this.input.requestPointerLock()
    }
  }

  public canResumeActiveRun(): boolean {
    const active = this.scenarios.activeScenario.value
    const player = this.world.getEntity('player')
    return (
      Boolean(active) &&
      active?.id === this.editor.draft.value.id &&
      !this.isCurrentRunFinished &&
      !this.scenarios.isMissionCompleted.value &&
      !this.scenarios.isTimeExpired.value &&
      !this.isPlayerDead.value &&
      Boolean(player?.isAlive.value)
    )
  }

}

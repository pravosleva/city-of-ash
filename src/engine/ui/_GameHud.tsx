import { Show, inject, useEngine, domEffect, onCleanup } from '@pravosleva/reactive-engine/dom'
import { LoopService } from '../core/LoopService'
import { WorldService } from '../core/WorldService'
import { ScenarioService } from '../scenario/ScenarioService'
import { ScenarioEditorService } from '../scenario/ScenarioEditorService'
import { MenuService } from '../core/MenuService'
import { MainMenuOverlay } from './MainMenuOverlay'
import { SoundService } from '../core/SoundService'
import { InputService } from '~/engine/core/InputService'
import { CombatService } from '~/engine/core/CombatService'
import { ThreeRenderService } from '~/engine/render/ThreeRenderService'
import { PwaService } from '~/engine/core/PwaService'
import { APP_VERSION, IS_DEBUG_MODE } from '~/engine/core/storageVersion'
import { DebugLogService } from '~/engine/core/DebugLogService'
import { I18nService } from '~/engine/core/I18nService'
import { formatCleanMissionTitle } from '../scenario/missionTitle'
import { RouterView } from '@pravosleva/reactive-engine/router'

export const GameHud = () => {
  const engine = useEngine()
  const loop = inject(LoopService)
  const world = inject(WorldService)
  const scenarios = inject(ScenarioService)
  const targetId = () => world.interactTargetId.value
  const editor = inject(ScenarioEditorService)
  const menu = inject(MenuService)
  const sound = inject(SoundService)
  const input = inject(InputService)
  const combat = inject(CombatService)
  const debugLog = inject(DebugLogService)
  const i18n = inject(I18nService)
  const isEn = () => i18n.isEnabled && i18n.locale.value === 'en'

  void editor
  void sound

  const isObjectiveModalOpen = engine.signal(false)
  const isObjectiveHighlighted = engine.signal(false)
  let lastObjectiveText = ''
  let objHighlightTimer: ReturnType<typeof setTimeout> | null = null

  domEffect(() => {
    const obj = scenarios.currentObjective.value
    if (obj && lastObjectiveText && obj !== lastObjectiveText) {
      isObjectiveHighlighted.value = true
      if (objHighlightTimer) clearTimeout(objHighlightTimer)
      objHighlightTimer = setTimeout(() => {
        isObjectiveHighlighted.value = false
      }, 1800)
    }
    lastObjectiveText = obj
  })

  const onObjectiveKeyDown = (e: KeyboardEvent) => {
    if (menu.screenMode.value !== 'playing' || menu.isPlayerDead.value || menu.pendingNextMissionId.value) {
      return
    }
    if (e.code === 'Tab' || e.code === 'KeyJ') {
      e.preventDefault()
      const nextOpen = !isObjectiveModalOpen.value
      isObjectiveModalOpen.value = nextOpen
      loop.isPaused.value = nextOpen
      if (nextOpen) {
        input.exitPointerLock()
      } else if (input.cameraMode.value === 'fps') {
        input.requestPointerLock()
      }
    } else if (e.code === 'Escape' && isObjectiveModalOpen.value) {
      e.preventDefault()
      e.stopPropagation()
      isObjectiveModalOpen.value = false
      loop.isPaused.value = false
      if (input.cameraMode.value === 'fps') {
        input.requestPointerLock()
      }
    }
  }
  window.addEventListener('keydown', onObjectiveKeyDown, true)
  onCleanup(() => {
    window.removeEventListener('keydown', onObjectiveKeyDown, true)
    if (objHighlightTimer) clearTimeout(objHighlightTimer)
  })

  // -- PWA
  const pwa = inject(PwaService)

  const isFullscreenSupported =
    typeof document !== 'undefined' &&
    Boolean(
      document.documentElement.requestFullscreen ||
        (document.documentElement as unknown as { webkitRequestFullscreen?: () => Promise<void> })
          .webkitRequestFullscreen
    )
  const isStandaloneOrPwa = () => {
    if (pwa.isInstalled.value) return true
    if (typeof window === 'undefined') return false
    const mqStandalone =
      typeof window.matchMedia === 'function' &&
      (window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.matchMedia('(display-mode: minimal-ui)').matches)
    const iosStandalone =
      (window.navigator as unknown as { standalone?: boolean } | undefined)?.standalone === true
    return mqStandalone || iosStandalone
  }

  const canUseFullscreen = () => isFullscreenSupported && !isStandaloneOrPwa()
  // --

  // -- Profiler
  const render = inject(ThreeRenderService)

  const showProfiler = engine.signal(false)
  const perfSnapshot = engine.signal({
    fps: 60,
    entities: 0,
    bullets: 0,
    geometries: 0,
    textures: 0,
    drawCalls: 0,
    triangles: 0,
    heapMb: null as string | null,
  })

  const onProfilerKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'F3') {
      e.preventDefault()
      showProfiler.value = !showProfiler.value
    }
  }
  window.addEventListener('keydown', onProfilerKeyDown)

  const perfTimer = setInterval(() => {
    if (!showProfiler.value) return

    const gl = render.getPerfStats()
    const perfMem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
    const heapMb = perfMem
      ? `${(perfMem.usedJSHeapSize / (1024 * 1024)).toFixed(1)} MB`
      : null

    perfSnapshot.value = {
      fps: loop.fps.value,
      entities: world.entityIds.value.length,
      bullets: combat.getProjectiles().length,
      geometries: gl.geometries,
      textures: gl.textures,
      drawCalls: gl.calls,
      triangles: gl.triangles,
      heapMb,
    }
  }, 250)

  onCleanup(() => {
    window.removeEventListener('keydown', onProfilerKeyDown)
    clearInterval(perfTimer)
  })
  // --

  // -- DIALOGS
  const displayedDialog = engine.signal<{ speaker: string; text: string } | null>(null)
  const isDialogClosing = engine.signal<boolean>(false)
  let dialogHideTimer: ReturnType<typeof setTimeout> | null = null

  domEffect(() => {
    const current = scenarios.dialog.value
    if (dialogHideTimer) {
      clearTimeout(dialogHideTimer)
      dialogHideTimer = null
    }

    if (current) {
      isDialogClosing.value = false
      displayedDialog.value = current
    } else if (displayedDialog.value) {
      isDialogClosing.value = true
      dialogHideTimer = setTimeout(() => {
        displayedDialog.value = null
        isDialogClosing.value = false
      }, 260)
    }
  })

  onCleanup(() => {
    if (dialogHideTimer) clearTimeout(dialogHideTimer)
  })
  // --

  const interactLabel = () => {
    const id = targetId()
    if (!id) return ''
    const entity = world.getEntity(id)
    const en = isEn()
    if (!entity) return en ? `interact with ${id}` : `взаимодействия с ${id}`

    if (typeof entity.meta.actionLabel === 'string') {
      return entity.meta.actionLabel
    }
    if (entity.id.includes('terminal')) {
      const side = entity.id.includes('left')
        ? en
          ? ' (left)'
          : ' (левый)'
        : entity.id.includes('right')
          ? en
            ? ' (right)'
            : ' (правый)'
          : ''
      return en ? `hack terminal${side}` : `взлома терминала${side}`
    }
    if (entity.kind === 'door') {
      return en ? 'open gate' : 'открытия шлюза'
    }
    if (entity.kind === 'enemy') {
      return en ? 'melee strike' : 'ближней атаки'
    }
    if (entity.meta.unbreakable) {
      return en ? 'check gate access' : 'проверки доступа к шлюзу'
    }
    return en
      ? `interact with ${String(entity.meta.label ?? id)}`
      : `взаимодействия с ${String(entity.meta.label ?? id)}`
  }

  const isDamagedFlash = engine.signal(false)
  let lastPlayerHp = 100

  engine.effect(() => {
    void world.entityIds.value
    const hp = world.getEntity('player')?.hp.value ?? 100
    if (lastPlayerHp > hp && hp > 0) {
      isDamagedFlash.value = true
      setTimeout(() => {
        isDamagedFlash.value = false
      }, 180)
    }
    lastPlayerHp = hp
  })

  // -- Critical HP
  const screenFlashMode = engine.signal<'none' | 'hit' | 'heal' | 'overdrive'>('none')
  let prevPlayerHp: number | null = null
  let prevOverdriveSec = 0
  let flashTimer: ReturnType<typeof setTimeout> | null = null

  const triggerScreenFlash = (mode: 'hit' | 'heal' | 'overdrive', durationMs = 360) => {
    screenFlashMode.value = mode
    if (flashTimer) clearTimeout(flashTimer)
    flashTimer = setTimeout(() => {
      screenFlashMode.value = 'none'
    }, durationMs)
  }

  domEffect(() => {
    void world.entityIds.value
    const p = world.getEntity('player')
    if (!p || !p.isAlive.value || menu.screenMode.value !== 'playing') {
      prevPlayerHp = null
      screenFlashMode.value = 'none'
      return
    }

    const hp = p.hp.value
    if (prevPlayerHp !== null && hp !== prevPlayerHp) {
      triggerScreenFlash(hp < prevPlayerHp ? 'hit' : 'heal')
    }
    prevPlayerHp = hp
  })

  domEffect(() => {
    const remaining = combat.overdriveRemainingSec.value
    if (menu.screenMode.value === 'playing' && remaining > prevOverdriveSec + 0.5) {
      triggerScreenFlash('overdrive', 420)
    }
    prevOverdriveSec = remaining
  })

  const isCriticalHp = () => {
    void world.entityIds.value
    const p = world.getEntity('player')
    if (!p || !p.isAlive.value || menu.screenMode.value !== 'playing') return false
    return p.hp.value > 0 && p.hp.value / (p.maxHp || 100) <= 0.25
  }
  // --

  // -- Radar
  let radarCanvas: HTMLCanvasElement | null = null
  const isRadarVisible = () =>
    menu.screenMode.value === 'playing' &&
    scenarios.activeScenario.value?.showRadar !== false
  const drawRadarFrame = () => {
    if (!radarCanvas || !isRadarVisible()) return
    if (menu.screenMode.value !== 'playing') return

    const ctx = radarCanvas.getContext('2d')
    if (!ctx) return

    const size = radarCanvas.width
    const half = size * 0.5
    ctx.clearRect(0, 0, size, size)

    const b = world.bounds.value
    const zones =
      b.walkableZones && b.walkableZones.length > 0
        ? b.walkableZones
        : [{ id: 'main', x: 0, z: 0, width: b.width, depth: b.depth }]

    let maxExtent = Math.max(b.width, b.depth) * 0.5
    for (const z of zones) {
      maxExtent = Math.max(
        maxExtent,
        Math.abs(z.x) + z.width * 0.5,
        Math.abs(z.z) + z.depth * 0.5
      )
    }
    const scale = (half - 14) / Math.max(1, maxExtent)

    const toRadarX = (wx: number) => half + wx * scale
    const toRadarY = (wz: number) => half + wz * scale

    // 1. Фон радара и концентрические кольца дальности
    ctx.save()
    ctx.beginPath()
    ctx.arc(half, half, half - 2, 0, Math.PI * 2)
    ctx.clip()

    ctx.fillStyle = 'rgba(8, 13, 22, 0.88)'
    ctx.fillRect(0, 0, size, size)

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)'
    ctx.lineWidth = 1
    for (const r of [0.33, 0.66, 1]) {
      ctx.beginPath()
      ctx.arc(half, half, (half - 4) * r, 0, Math.PI * 2)
      ctx.stroke()
    }

    // 2. Платформы и мосты (walkableZones)
    for (const z of zones) {
      const rx = toRadarX(z.x - z.width * 0.5)
      const ry = toRadarY(z.z - z.depth * 0.5)
      const rw = z.width * scale
      const rd = z.depth * scale

      ctx.fillStyle = 'rgba(30, 41, 59, 0.85)'
      ctx.fillRect(rx, ry, rw, rd)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)'
      ctx.strokeRect(rx, ry, rw, rd)
    }

    // 3. Сущности (враги, терминалы, закрытые двери, бонусы)
    for (const ent of world.getAllEntities()) {
      if (ent.id === 'player' || !ent.isActive.value) continue
      if (ent.kind !== 'door' && !ent.isAlive.value) continue

      const ex = toRadarX(ent.pos.x)
      const ey = toRadarY(ent.pos.z)

      if (ent.kind === 'enemy') {
        ctx.fillStyle = '#f43f5e'
        ctx.beginPath()
        ctx.arc(ex, ey, 3.6, 0, Math.PI * 2)
        ctx.fill()
      } else if (ent.kind === 'door') {
        if (ent.state.value === 'open') continue
        if (ent.meta.hackable) {
          ctx.fillStyle = ent.state.value === 'hacked' ? '#10b981' : '#06b6d4'
          ctx.fillRect(ex - 3.5, ey - 3.5, 7, 7)
        } else {
          // Закрытый силовой шлюз
          ctx.fillStyle = '#a855f7'
          const dw = Math.max(4, ent.size.x * scale)
          const dd = Math.max(2.5, ent.size.z * scale)
          ctx.fillRect(ex - dw * 0.5, ey - dd * 0.5, dw, dd)
        }
      } else if (ent.kind === 'trigger' && ent.meta.pickupType) {
        const pt = String(ent.meta.pickupType)
        ctx.fillStyle =
          pt === 'medkit'
            ? '#10b981'
            : pt === 'ammo-blaster'
              ? '#38bdf8'
              : pt === 'ammo-plasma'
                ? '#a855f7'
                : '#fbbf24'
        ctx.beginPath()
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // 4. Игрок и конус направления взгляда
    const player = world.getEntity('player')
    if (player && player.isAlive.value) {
      const px = toRadarX(player.pos.x)
      const py = toRadarY(player.pos.z)

      const look =
        input.cameraMode.value === 'fps'
          ? input.getLookDirXZ()
          : { x: 0, z: -1 }
      const angle = Math.atan2(look.z, look.x)

      // Сектор обзора
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)'
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.arc(px, py, 22, angle - 0.48, angle + 0.48)
      ctx.closePath()
      ctx.fill()

      // Маркер игрока
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(px, py, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }

    ctx.restore()
  }

  const unhookRadar = loop.onFrame(() => {
    drawRadarFrame()
  })
  onCleanup(unhookRadar)
  // --

  const getMissionStats = () => {
    const totalSec = Math.max(0, Math.round(scenarios.missionElapsedSec.value))
    const mins = Math.floor(totalSec / 60)
    const secs = totalSec % 60
    const timeFormatted = `${mins}:${secs < 10 ? '0' : ''}${secs}`

    const fired = combat.shotsFired.value
    const hit = combat.shotsHit.value
    const accuracy = fired > 0 ? Math.min(100, Math.round((hit / fired) * 100)) : 0

    return {
      timeFormatted,
      enemiesDefeated: combat.enemiesDefeated.value,
      accuracy,
      damageDealt: Math.round(combat.totalDamageDealt.value),
    }
  }

  // -- Active boss
  const getActiveBoss = () => {
    void world.entityIds.value
    if (menu.screenMode.value !== 'playing') return null

    const player = world.getEntity('player')
    if (!player || !player.isAlive.value) return null

    for (const ent of world.getAllEntities()) {
      if (ent.kind !== 'enemy' || !ent.isAlive.value || !ent.isActive.value) continue
      const isBoss =
        ent.prefab === 'juggernaut' ||
        ent.prefab === 'hydra-boss' ||
        ent.prefab === 'fire-boss' ||
        Boolean(ent.meta.isBoss)
      if (!isBoss) continue

      const dist = Math.hypot(player.pos.x - ent.pos.x, player.pos.z - ent.pos.z)
      // Показываем полоску, когда игрок вошёл на арену (dist <= 22) или уже ранил босса
      if (22 >= dist || ent.maxHp > ent.hp.value) {
        const hp = Math.max(0, Math.round(ent.hp.value))
        const maxHp = ent.maxHp || 100
        const pct = Math.min(100, Math.round((hp / maxHp) * 100))
        const title =
          typeof ent.meta.bossTitle === 'string'
            ? ent.meta.bossTitle
            : isEn()
              ? 'EXO-GUARDIAN "TITAN-01"'
              : 'ЭКЗО-СТРАЖ «ТИТАН-01»'
        const avatarUrl =
          typeof ent.meta.avatarUrl === 'string' && ent.meta.avatarUrl.trim()
            ? ent.meta.avatarUrl.trim()
            : null
        return { id: ent.id, title, avatarUrl, hp, maxHp, pct }
      }
    }
    return null
  }
  // --

  const knobOffset = engine.signal({ x: 0, y: 0 })
  const isVictoryInteractive = engine.signal(false)
  let victoryInteractTimer: ReturnType<typeof setTimeout> | null = null

  domEffect(() => {
    if (victoryInteractTimer) {
      clearTimeout(victoryInteractTimer)
      victoryInteractTimer = null
    }
    if (menu.pendingNextMissionId.value) {
      isVictoryInteractive.value = false
      victoryInteractTimer = setTimeout(() => {
        isVictoryInteractive.value = true
      }, 450)
    } else {
      isVictoryInteractive.value = false
    }
  })

  onCleanup(() => {
    if (victoryInteractTimer) clearTimeout(victoryInteractTimer)
  })
  let lookTouchRef: { id: number; x: number; y: number } | null = null

  // -- Fullscreen
  const isFullscreen = engine.signal<boolean>(
    typeof document !== 'undefined' &&
      Boolean(
        document.fullscreenElement ||
          (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement
      )
  )

  const onFullscreenChange = () => {
    const doc = document as unknown as {
      fullscreenElement?: Element | null
      webkitFullscreenElement?: Element | null
    }
    isFullscreen.value = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement)
  }

  document.addEventListener('fullscreenchange', onFullscreenChange)
  document.addEventListener('webkitfullscreenchange', onFullscreenChange)
  onCleanup(() => {
    document.removeEventListener('fullscreenchange', onFullscreenChange)
    document.removeEventListener('webkitfullscreenchange', onFullscreenChange)
  })

  const toggleFullscreen = () => {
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
      const exit = doc.exitFullscreen || doc.webkitExitFullscreen
      exit?.call(document)?.catch?.(() => {})
    } else {
      const req = el.requestFullscreen || el.webkitRequestFullscreen
      req?.call(document.documentElement)?.catch?.(() => {})
    }
  }
  // --

  const getHpState = () => {
    void world.entityIds.value
    const p = world.getEntity('player')
    const hp = p ? Math.max(0, Math.round(p.hp.value)) : 0
    const maxHp = p?.maxHp ?? 100
    const pct = Math.min(100, Math.round((hp / maxHp) * 100))
    const color = pct > 50 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444'
    return { hp, maxHp, pct, color }
  }

  const getWeaponHudState = () => {
    const w = combat.currentWeapon.value
    const isPlasma = w === 'plasma'
    const isMinigun = w === 'minigun'
    const clip = isPlasma
      ? combat.plasmaClip.value
      : isMinigun
        ? combat.minigunClip.value
        : combat.blasterClip.value
    const reserve = isPlasma
      ? combat.plasmaReserve.value
      : isMinigun
        ? combat.minigunReserve.value
        : combat.blasterReserve.value
    const clipSize = combat.WEAPON_SPECS[w].clipSize
    const reloading = combat.isReloading.value
    const progressPct = Math.round(combat.reloadProgress.value * 100)
    const clipPct = Math.min(100, Math.round((clip / Math.max(1, clipSize)) * 100))
    const accent = isPlasma ? '#a855f7' : isMinigun ? '#f59e0b' : '#38bdf8'
    const isLow = !reloading && clip <= Math.ceil(clipSize * 0.25)

    const label = isEn()
      ? w === 'blaster'
        ? 'Carbine'
        : w === 'plasma'
          ? 'Plasma'
          : 'Minigun'
      : combat.WEAPON_SPECS[w].label

    return {
      label,
      clip,
      reserve,
      reloading,
      progressPct,
      clipPct,
      accent,
      isLow,
    }
  }

  const hasOtherAmmo = () => {
    const w = combat.currentWeapon.value
    return (
      (w !== 'blaster' &&
        combat.blasterClip.value + combat.blasterReserve.value > 0) ||
      (w !== 'plasma' &&
        combat.hasPlasmaWeapon.value &&
        combat.plasmaClip.value + combat.plasmaReserve.value > 0) ||
      (w !== 'minigun' &&
        combat.hasMinigunWeapon.value &&
        combat.minigunClip.value + combat.minigunReserve.value > 0)
    )
  }

  return (
    <div
      class="hud-overlay"
      style={{
        boxShadow: () =>
          isDamagedFlash.value ? 'inset 0 0 80px rgba(239, 68, 68, 0.7)' : 'none',
        transition: 'box-shadow 0.12s ease-out',
      }}
    >
      {/* Компактная кнопка паузы в левом верхнем углу */}
      <Show
        when={() =>
          menu.screenMode.value === 'playing' &&
          !loop.isPaused.value &&
          !menu.isPlayerDead.value &&
          !menu.pendingNextMissionId.value &&
          !menu.isCampaignFinished.value
        }
      >
        <button
          type="button"
          class="hud-pause-btn"
          title={isEn() ? 'Pause [ Esc ]' : 'Пауза [ Esc ]'}
          onClick={() => {
            loop.isPaused.value = true
          }}
        >
          ⏸
        </button>
      </Show>

      <Show
        when={() =>
          menu.screenMode.value === 'playing' &&
          !loop.isPaused.value &&
          !menu.isPlayerDead.value &&
          !menu.pendingNextMissionId.value &&
          !menu.isCampaignFinished.value &&
          Boolean(scenarios.currentObjective.value)
        }
      >
        <button
          type="button"
          class={() => `hud-objective-chip${isObjectiveHighlighted.value ? ' updated' : ''}`}
          title={isEn() ? 'Current objective [ Tab / J ]' : 'Текущая задача миссии [ Tab / J ]'}
          onClick={() => {
            isObjectiveModalOpen.value = true
            loop.isPaused.value = true
            input.exitPointerLock()
          }}
        >
          <span class="hud-objective-chip-dot" />
          <span class="hud-objective-chip-text">{() => scenarios.currentObjective.value}</span>
        </button>
      </Show>

      {/* Единый верхний стек: полоска босса + диалоги */}
      <div class="hud-top-stack">
        <Show when={() => !loop.isPaused.value && getActiveBoss() !== null}>
          <div class="hud-boss-bar">
            <Show when={() => Boolean(getActiveBoss()?.avatarUrl)}>
              <img
                class="hud-boss-avatar"
                src={() => getActiveBoss()?.avatarUrl ?? ''}
                alt="Boss avatar"
              />
            </Show>
            <div class="hud-boss-body">
              <div class="hud-boss-header">
                <span class="hud-boss-name">⚠️ {() => getActiveBoss()?.title ?? ''}</span>
                <span class="hud-boss-hp">
                  {() => {
                    const b = getActiveBoss()
                    return b ? `${b.hp} / ${b.maxHp}` : ''
                  }}
                </span>
              </div>
              <div class="hud-boss-track">
                <div
                  class="hud-boss-fill"
                  style={{
                    width: () => `${getActiveBoss()?.pct ?? 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </Show>

        <Show when={() => !loop.isPaused.value && displayedDialog.value !== null}>
          <div
            class={() =>
              `hud-dialog ${isDialogClosing.value ? 'dialog-exit' : 'dialog-enter'}`
            }
          >
            <div class="hud-dialog-speaker">{() => displayedDialog.value?.speaker ?? ''}</div>
            <div class="hud-dialog-text">{() => displayedDialog.value?.text ?? ''}</div>
          </div>
        </Show>
      </div>

      {/* Подсказка взаимодействия ближе к центру экрана */}
      <Show
        when={() =>
          menu.screenMode.value === 'playing' &&
          !loop.isPaused.value &&
          !menu.isPlayerDead.value &&
          !scenarios.isMissionCompleted.value &&
          !scenarios.isTimeExpired.value &&
          Boolean(world.interactTargetId.value)
        }
      >
        <div class="interact-prompt">
          {() => (isEn() ? 'Press ' : 'Нажмите ')}
          <strong>[ E ]</strong>
          {() => (isEn() ? ' to ' : ' для ')}
          {interactLabel}
        </div>
      </Show>

      {/* Промежуточный экран успеха между миссиями */}
      <Show when={() => Boolean(menu.pendingNextMissionId.value)}>
        <div class="pause-modal" style={{ background: 'rgba(11, 15, 23, 0.88)' }}>
          <div
            class="victory-card"
            style={{
              pointerEvents: () => (isVictoryInteractive.value ? 'auto' : 'none'),
            }}
          >
            <div class="menu-badge" style={{ color: '#34d399' }}>
              {() => (isEn() ? '✔ MISSION COMPLETED' : '✔ МИССИЯ ВЫПОЛНЕНА')}
            </div>

            <h2 style={{ fontSize: '26px', color: '#f0f6fc' }}>
              {() =>
                scenarios.activeVictoryScreen.value?.title ??
                (isEn()
                  ? `Stage "${scenarios.activeScenarioTitle.value}" completed`
                  : `Этап «${scenarios.activeScenarioTitle.value}» завершён`)
              }
            </h2>

            <Show when={() => Boolean(scenarios.activeVictoryScreen.value?.bannerUrl?.trim())}>
              <Show
                when={() => Boolean(scenarios.activeVictoryScreen.value?.bannerLinkUrl?.trim())}
                fallback={
                  <img
                    class="victory-banner"
                    src={() => scenarios.activeVictoryScreen.value?.bannerUrl?.trim() ?? ''}
                    alt="Mission Banner"
                  />
                }
              >
                <a
                  class="victory-banner"
                  href={() => scenarios.activeVictoryScreen.value?.bannerLinkUrl?.trim() ?? '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <img
                    src={() => scenarios.activeVictoryScreen.value?.bannerUrl?.trim() ?? ''}
                    alt="Mission Banner"
                  />
                </a>
              </Show>
            </Show>

            <p style={{ color: '#c9d1d9', fontSize: '14.5px', lineHeight: '1.5' }}>
              {() =>
                scenarios.activeVictoryScreen.value?.message ??
                (isEn()
                  ? 'Perimeter cleared, intel transmitted to HQ. Squad is ready for deployment to the next sector.'
                  : 'Периметр зачищен, данные переданы в штаб. Группа готова к высадке в следующий сектор.')
              }
            </p>

            <div class="victory-stats-grid">
              <div class="victory-stat-cell">
                <span class="victory-stat-label">{() => (isEn() ? '⏱ Time' : '⏱ Время')}</span>
                <strong class="victory-stat-val">{() => getMissionStats().timeFormatted}</strong>
              </div>
              <div class="victory-stat-cell">
                <span class="victory-stat-label">{() => (isEn() ? 'Accuracy' : 'Точность')}</span>
                <strong class="victory-stat-val" style={{ color: '#38bdf8' }}>
                  {() => `${getMissionStats().accuracy}%`}
                </strong>
              </div>
              <div class="victory-stat-cell">
                <span class="victory-stat-label">{() => (isEn() ? 'Eliminated' : 'Устранено')}</span>
                <strong class="victory-stat-val" style={{ color: '#f43f5e' }}>
                  {() => getMissionStats().enemiesDefeated}
                </strong>
              </div>
              <div class="victory-stat-cell">
                <span class="victory-stat-label">{() => (isEn() ? 'Damage' : 'Урон')}</span>
                <strong class="victory-stat-val" style={{ color: '#fbbf24' }}>
                  {() => getMissionStats().damageDealt}
                </strong>
              </div>
            </div>

            <button
              type="button"
              class="menu-item-btn selected"
              style={{ textAlign: 'center', marginTop: '6px' }}
              onClick={menu.proceedToNextMission}
            >
              {() =>
                scenarios.activeVictoryScreen.value?.continueLabel ??
                (isEn() ? 'Continue' : 'Продолжить')
              }
            </button>

            <div class="menu-hint">
              {() =>
                isEn()
                  ? 'Press [ Enter ] or click above to proceed to the next mission'
                  : 'Нажмите [ Enter ] или кнопку выше для перехода к следующей миссии'
              }
            </div>
          </div>

          <div class="pixel-version-bar">
            <button
              type="button"
              class="pixel-log-chip"
              onClick={() => {
                debugLog.isModalOpen.value = true
              }}
            >
              <span>{() => i18n.t('menu.logs')}</span>
              <span class="pixel-log-chip-count">{() => debugLog.entries.value.length}</span>
            </button>
            <Show when={() => IS_DEBUG_MODE}>
              <span class="debug-mode-badge">DEBUG</span>
            </Show>
            <span>
              v{APP_VERSION} {() => (pwa.isInstalled.value ? '(PWA)' : '')}
            </span>
          </div>
        </div>
      </Show>

      {/* Оверлей паузы (вызов по [Esc] или кнопке в шапке) */}
      <Show
        when={() =>
          loop.isPaused.value &&
          menu.screenMode.value === 'playing' &&
          !menu.isPlayerDead.value &&
          !menu.pendingNextMissionId.value &&
          !menu.isCampaignFinished.value
        }
      >
        <div class="pause-modal">
          <h2 style={{ fontSize: '26px' }}>{() => i18n.t('hud.pause')}</h2>
          <p style={{ color: '#8b949e', fontSize: '13.5px' }}>
            {() =>
              isEn()
                ? 'WASD / Arrows — move • [ Space ] — fire • [ E ] — interact • [ Esc ] — pause'
                : 'WASD / Стрелки — движение • [ Space ] — выстрел • [ E ] — действие • [ Esc ] — пауза'
            }
          </p>

          <div class="menu-actions" style={{ width: '280px' }}>
            <button
              type="button"
              class={() => `menu-item-btn ${menu.pauseCursor.value === 0 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.pauseCursor.value = 0
              }}
              onClick={() => {
                loop.isPaused.value = false
                input.requestPointerLock()
              }}
            >
              {() => (isEn() ? 'Resume Game' : 'Вернуться в игру')}
            </button>

            <Show when={() => canUseFullscreen()}>
              <button
                type="button"
                class={() =>
                  `menu-item-btn menu-item-btn-icon ${menu.pauseCursor.value === 1 ? 'selected' : ''}`
                }
                onMouseEnter={() => {
                  menu.pauseCursor.value = 1
                }}
                onClick={toggleFullscreen}
              >
                <span>{() => (isFullscreen.value ? '🗗' : '⛶')}</span>
                <span>
                  {() =>
                    isFullscreen.value
                      ? isEn()
                        ? 'Exit Fullscreen'
                        : 'Выйти из полного экрана'
                      : isEn()
                        ? 'Fullscreen'
                        : 'На весь экран'
                  }
                </span>
              </button>
            </Show>

            <button
              type="button"
              class={() =>
                `menu-item-btn ${menu.pauseCursor.value === (canUseFullscreen() ? 2 : 1) ? 'selected' : ''}`
              }
              onMouseEnter={() => {
                menu.pauseCursor.value = canUseFullscreen() ? 2 : 1
              }}
              onClick={menu.startGame}
            >
              {() => (isEn() ? 'Restart Mission' : 'Начать заново')}
            </button>

            <button
              type="button"
              class={() =>
                `menu-item-btn ${menu.pauseCursor.value === (canUseFullscreen() ? 3 : 2) ? 'selected' : ''}`
              }
              onMouseEnter={() => {
                menu.pauseCursor.value = canUseFullscreen() ? 3 : 2
              }}
              onClick={menu.exitToMenu}
            >
              {() => (isEn() ? 'Exit to Main Menu' : 'Выйти в главное меню')}
            </button>
          </div>

          <div class="menu-hint">
            {() =>
              isEn()
                ? 'Use [ ↑ / ↓ ] and [ Enter ] or [ Esc ] to resume'
                : 'Используйте [ ↑ / ↓ ] и [ Enter ] или [ Esc ] для возврата'
            }
          </div>
        </div>
      </Show>

      {/* Экран поражения с выбором стрелками ↑ / ↓ и Enter */}
      <Show when={menu.isPlayerDead}>
        <div class="pause-modal" style={{ background: 'rgba(69, 10, 10, 0.86)' }}>
          <h2 style={{ color: '#f87171', fontSize: '28px' }}>
            {() =>
              scenarios.activeDefeatScreen.value?.title ??
              (isEn() ? '💀 Mission Failed' : '💀 Миссия провалена')
            }
          </h2>
          <p style={{ color: '#fecaca' }}>
            {() =>
              scenarios.activeDefeatScreen.value?.message ??
              (isEn()
                ? 'Operative neutralized. Choose an action:'
                : 'Оперативник нейтрализован. Выберите действие:')
            }
          </p>

          <div class="menu-actions" style={{ width: '280px' }}>
            <button
              type="button"
              class={() => `menu-item-btn danger-opt ${menu.gameOverCursor.value === 0 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.gameOverCursor.value = 0
              }}
              onClick={menu.startGame}
            >
              {() =>
                scenarios.activeDefeatScreen.value?.retryLabel ??
                (isEn() ? '↻ Try Again' : '↻ Попробовать снова')
              }
            </button>

            <button
              type="button"
              class={() => `menu-item-btn ${menu.gameOverCursor.value === 1 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.gameOverCursor.value = 1
              }}
              onClick={menu.exitToMenu}
            >
              {() => (isEn() ? 'Exit to Main Menu' : 'Выйти в главное меню')}
            </button>
          </div>
          <div class="menu-hint">
            {() => (isEn() ? 'Use [ ↑ / ↓ ] and [ Enter ]' : 'Используйте [ ↑ / ↓ ] и [ Enter ]')}
          </div>
        </div>
      </Show>

      {/* Финальные титры кампании под музыкальный трек */}
      <Show when={menu.isCampaignFinished}>
        <div class="pause-modal" style={{ background: 'rgba(6, 10, 18, 0.94)' }}>
          <div class="menu-badge" style={{ color: '#38bdf8' }}>
            {() => (isEn() ? '★ CAMPAIGN COMPLETED ★' : '★ КАМПАНИЯ ЗАВЕРШЕНА ★')}
          </div>
          <h2 style={{ color: '#f0f6fc', fontSize: '26px', marginBottom: '4px' }}>
            {() =>
              isEn()
                ? 'REACTIVE 3D ENGINE: CHRONICLES OF ZENITH'
                : 'REACTIVE 3D ENGINE: ХРОНИКИ «ЗЕНИТА»'
            }
          </h2>

          <div class="credits-viewport">
            <div class="credits-roll">
              <div>
                <div class="credits-role">
                  {() => (isEn() ? 'Concept, Architecture & Game Design' : 'Идея, архитектура и геймдизайн')}
                </div>
                <div class="credits-name">Den (pravosleva)</div>
              </div>
              <div>
                <div class="credits-role">
                  {() => (isEn() ? 'Reactive Core & 3D Rendering' : 'Реактивное ядро и 3D-рендеринг')}
                </div>
                <div class="credits-name">@pravosleva/reactive-engine &amp; Three.js</div>
              </div>
              <div>
                <div class="credits-role">
                  {() => (isEn() ? 'Campaign Sectors Cleared' : 'Пройденные рубежи кампании')}
                </div>
                <div class="credits-name">
                  {() =>
                    isEn()
                      ? 'Neon Metropolis • Haunted Farm • Dusty Canyon Saloon'
                      : 'Неоновый мегаполис • Заброшенная ферма • Салун «Пыльный каньон»'
                  }
                  <br />
                  {() =>
                    isEn()
                      ? 'Aurora Express • Ashen Silent Ridge • Station Zenith-9'
                      : 'Экспресс «Аврора» • Пепельный Сайлент-Ридж • Станция «Зенит-9»'
                  }
                </div>
              </div>
              <div>
                <div class="credits-role">
                  {() => (isEn() ? 'Threats Neutralized' : 'Нейтрализованные угрозы')}
                </div>
                <div class="credits-name">
                  {() =>
                    isEn()
                      ? 'Commander Kane • Colonel Vance • Pyramid Executioner'
                      : 'Командор Кейн • Полковник Вэнс • Палач с Пирамидой'
                  }
                  <br />
                  {() =>
                    isEn()
                      ? 'Hydra-Archon • Chimera Pyromancer (Zero Incubator)'
                      : 'Гидра-Архонт • Химера-Пиромант (Нулевой Инкубатор)'
                  }
                </div>
              </div>
              <div>
                <div class="credits-role">
                  {() => (isEn() ? 'Special Thanks' : 'Особая благодарность')}
                </div>
                <div class="credits-name">
                  {() =>
                    isEn()
                      ? 'To all playtesters and defenders of Earth orbit'
                      : 'Всем испытателям и защитникам орбиты Земли'
                  }
                </div>
              </div>
              <div style={{ marginTop: '16px', color: '#34d399', fontWeight: '700', fontSize: '18px' }}>
                {() => (isEn() ? 'THANK YOU FOR PLAYING!' : 'СПАСИБО ЗА ИГРУ!')}
              </div>
            </div>
          </div>

          <button
            type="button"
            class="menu-item-btn selected"
            style={{ width: '280px', textAlign: 'center', marginTop: '8px' }}
            onClick={() => {
              menu.isCampaignFinished.value = false
              menu.exitToMenu()
            }}
          >
            {() => i18n.t('about.backFull')}
          </button>
        </div>
      </Show>

            <Show when={() => input.cameraMode.value === 'fps' && menu.screenMode.value === 'playing' && !loop.isPaused.value}>
        <div
          style={{
            position: 'fixed',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            width: '18px',
            height: '18px',
            pointerEvents: 'none',
          }}
        >
          <div style={{ position: 'absolute', left: '8px', top: '0', width: '2px', height: '6px', background: '#4ade80' }} />
          <div style={{ position: 'absolute', left: '8px', bottom: '0', width: '2px', height: '6px', background: '#4ade80' }} />
          <div style={{ position: 'absolute', top: '8px', left: '0', width: '6px', height: '2px', background: '#4ade80' }} />
          <div style={{ position: 'absolute', top: '8px', right: '0', width: '6px', height: '2px', background: '#4ade80' }} />
        </div>

        <Show when={() => !input.isPointerLocked.value && !input.isTouchDevice.value}>
          <div
            class="dialog-box"
            style={{ bottom: '80px', cursor: 'pointer', pointerEvents: 'auto' }}
            onClick={() => input.requestPointerLock()}
          >
            {() =>
              isEn()
                ? '🖱 Click screen to lock mouse (LMB — fire, WASD — move)'
                : '🖱 Кликните по экрану, чтобы захватить мышь (ЛКМ — огонь, WASD — движение)'
            }
          </div>
        </Show>
      </Show>

      <MainMenuOverlay />

      {/* Виньетка по краям экрана: урон, критическое HP, лечение или OVERDRIVE */}
      <div
        class={() => {
          const mode = screenFlashMode.value
          const crit = isCriticalHp()
          if (mode === 'none' && !crit) return 'damage-vignette'
          const classes = ['damage-vignette', 'active']
          if (mode === 'hit') classes.push('hit-flash')
          if (mode === 'heal') classes.push('heal-flash')
          if (mode === 'overdrive') classes.push('overdrive-flash')
          if (crit && mode !== 'heal' && mode !== 'overdrive') classes.push('critical')
          return classes.join(' ')
        }}
      />

      {/* Тактический радар-миникарта */}
      <Show when={isRadarVisible}>
        <div class="hud-radar-corner">
          <canvas
            width={164}
            height={164}
            ref={(el: HTMLElement) => {
              radarCanvas = el as HTMLCanvasElement
              drawRadarFrame()
            }}
          />
          <div class="hud-radar-legend">
            <span>{() => (isEn() ? '● Enemy' : '● Враг')}</span>
            <span>{() => (isEn() ? '■ Terminal' : '■ Терминал')}</span>
            <span>{() => (isEn() ? '● Pickup' : '● Бонус')}</span>
          </div>
        </div>
      </Show>

      {/* Оверлей телеметрии производительности (F3) */}
      <Show when={() => showProfiler.value}>
        <div
          style={{
            position: 'fixed',
            left: '20px',
            top: '96px',
            zIndex: '40',
            pointerEvents: 'none',
            background: 'rgba(10, 14, 22, 0.92)',
            backdropFilter: 'blur(6px)',
            border: '1px solid #30363d',
            borderRadius: '8px',
            padding: '10px 12px',
            fontFamily: 'monospace',
            fontSize: '11.5px',
            lineHeight: '1.55',
            color: '#c9d1d9',
            minWidth: '215px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55)',
          }}
        >
          <div style={{ color: '#38bdf8', fontWeight: '700', marginBottom: '4px' }}>
            PROFILER [ F3 ]
          </div>
          <div>
            FPS:{' '}
            <strong
              style={{
                color: () =>
                  perfSnapshot.value.fps >= 50
                    ? '#10b981'
                    : perfSnapshot.value.fps >= 30
                      ? '#f59e0b'
                      : '#ef4444',
              }}
            >
              {() => perfSnapshot.value.fps}
            </strong>
          </div>
          <div>
            Entities / Bullets:{' '}
            <strong>
              {() => `${perfSnapshot.value.entities} / ${perfSnapshot.value.bullets}`}
            </strong>
          </div>
          <div>
            WebGL Geometries:{' '}
            <strong style={{ color: '#fbbf24' }}>{() => perfSnapshot.value.geometries}</strong>
          </div>
          <div>
            WebGL Textures: <strong>{() => perfSnapshot.value.textures}</strong>
          </div>
          <div>
            Draw Calls / Tris:{' '}
            <strong>
              {() => `${perfSnapshot.value.drawCalls} / ${perfSnapshot.value.triangles}`}
            </strong>
          </div>
          <Show when={() => perfSnapshot.value.heapMb !== null}>
            <div>
              JS Heap: <strong style={{ color: '#a5d6ff' }}>{() => perfSnapshot.value.heapMb}</strong>
            </div>
          </Show>
        </div>
      </Show>

      {/* Единый блок здоровья и активного оружия */}
      <Show when={() => menu.screenMode.value === 'playing'}>
        <div class="hud-status-card">
          <div class="hud-status-section">
            <div class="hud-hp-header">
              <span class="hud-hp-label">✚ HP</span>
              <span
                class="hud-hp-value"
                style={{ color: () => getHpState().color }}
              >
                {() => `${getHpState().hp} / ${getHpState().maxHp}`}
              </span>
            </div>
            <div class="hud-hp-bar-track">
              <div
                class="hud-hp-bar-fill"
                style={{
                  width: () => `${getHpState().pct}%`,
                  background: () => getHpState().color,
                }}
              />
            </div>
          </div>

          <div class="hud-status-divider" />

          <div class="hud-status-section">
            <Show when={() => !input.isTouchDevice.value}>
              <div class="hud-weapon-slots">
                <span
                  class={() =>
                    `weapon-slot-pill${combat.currentWeapon.value === 'blaster' ? ' active blaster' : ''}`
                  }
                >
                  {() => (isEn() ? '[ 1 ] Carbine' : '[ 1 ] Карабин')}
                </span>
                <Show when={() => combat.hasPlasmaWeapon.value}>
                  <span
                    class={() =>
                      `weapon-slot-pill${combat.currentWeapon.value === 'plasma' ? ' active plasma' : ''}`
                    }
                  >
                    {() => (isEn() ? '[ 2 ] Plasma' : '[ 2 ] Плазма')}
                  </span>
                </Show>
                <Show when={() => combat.hasMinigunWeapon.value}>
                  <span
                    class={() =>
                      `weapon-slot-pill${combat.currentWeapon.value === 'minigun' ? ' active minigun' : ''}`
                    }
                  >
                    [ 3 ] Minigun
                  </span>
                </Show>
              </div>
            </Show>

            <Show
              when={() => combat.isWeaponDrawn.value}
              fallback={
                <div style={{ display: 'contents' }}>
                  <div class="hud-weapon-main">
                    <span class="hud-weapon-title" style={{ color: '#94a3b8' }}>
                      🕊 WEAPON
                    </span>
                    <span class="hud-ammo-counter" style={{ color: '#64748b' }}>
                      HIDDEN
                    </span>
                  </div>
                  <div class="hud-hp-bar-track">
                    <div
                      class="hud-hp-bar-fill"
                      style={{
                        width: '100%',
                        background: 'rgba(148, 163, 184, 0.25)',
                      }}
                    />
                  </div>
                </div>
              }
            >
              <div style={{ display: 'contents' }}>
                <div class="hud-weapon-main">
                  <span
                    class="hud-weapon-title"
                    style={{ color: () => getWeaponHudState().accent }}
                  >
                    {() => getWeaponHudState().label.toUpperCase()}
                  </span>

                  <span
                    class="hud-ammo-counter"
                    style={{
                      color: () => {
                        const st = getWeaponHudState()
                        if (st.reloading) return st.accent
                        if (st.clip === 0 && st.reserve === 0) {
                          return hasOtherAmmo() ? '#f59e0b' : '#ef4444'
                        }
                        if (st.isLow) return '#f59e0b'
                        return '#f0f6fc'
                      },
                    }}
                  >
                    {() => {
                      const st = getWeaponHudState()
                      if (st.reloading) return `↻ ${st.progressPct}%`
                      if (st.clip === 0 && st.reserve === 0) {
                        return hasOtherAmmo()
                          ? isEn()
                            ? 'SWITCH [Q]'
                            : 'СМЕНА [Q]'
                          : isEn()
                            ? '0 / 0 (EMPTY)'
                            : '0 / 0 (ПУСТО)'
                      }
                      if (st.isLow && st.reserve > 0) {
                        return `${st.clip} / ${st.reserve} [R]`
                      }
                      return `${st.clip} / ${st.reserve}`
                    }}
                  </span>
                </div>

                <div class="hud-hp-bar-track">
                  <div
                    class="hud-hp-bar-fill"
                    style={{
                      width: () => {
                        const st = getWeaponHudState()
                        return `${st.reloading ? st.progressPct : st.clipPct}%`
                      },
                      background: () => {
                        const st = getWeaponHudState()
                        if (st.clip === 0 && st.reserve === 0) {
                          return hasOtherAmmo() ? '#f59e0b' : '#ef4444'
                        }
                        if (st.isLow && !st.reloading) return '#f59e0b'
                        return st.accent
                      },
                    }}
                  />
                </div>
              </div>
            </Show>
          </div>
        </div>
      </Show>

      {/* Экран просьбы повернуть телефон горизонтально */}
      <div class="portrait-rotate-overlay">
        <div style={{ fontSize: '46px' }}>📱↻</div>
        <h3 style={{ fontSize: '20px', color: '#38bdf8' }}>
          {() => (isEn() ? 'Rotate your device to landscape' : 'Поверните устройство горизонтально')}
        </h3>
        <p style={{ fontSize: '14px', color: '#94a3b8', maxWidth: '300px' }}>
          {() =>
            isEn()
              ? 'For comfortable stick movement and aiming, the game runs in landscape orientation.'
              : 'Для удобного управления стиком и прицеливания игра работает в альбомной ориентации.'
          }
        </p>
      </div>

      {/* Мобильное тач-управление в альбомном режиме */}
      <Show
        when={() =>
          input.isTouchDevice.value &&
          menu.screenMode.value === 'playing' &&
          !loop.isPaused.value &&
          !menu.isPlayerDead.value &&
          !menu.pendingNextMissionId.value &&
          !menu.isCampaignFinished.value
        }
      >
        <div class="touch-controls-layer">
          <div
            class="touch-look-zone"
            onTouchStart={(e: TouchEvent) => {
              const t = e.changedTouches[0]
              if (t) lookTouchRef = { id: t.identifier, x: t.clientX, y: t.clientY }
            }}
            onTouchMove={(e: TouchEvent) => {
              if (!lookTouchRef) return
              for (let i = 0; e.changedTouches.length > i; i++) {
                const t = e.changedTouches[i]
                if (t.identifier === lookTouchRef.id) {
                  input.applyTouchLookDelta(t.clientX - lookTouchRef.x, t.clientY - lookTouchRef.y)
                  lookTouchRef = { id: t.identifier, x: t.clientX, y: t.clientY }
                }
              }
            }}
            onTouchEnd={() => {
              lookTouchRef = null
            }}
          >
            <Show when={() => input.cameraMode.value === 'fps'}>
              <div class="touch-look-hint" aria-hidden="true">
                <span class="look-arrow up">▲</span>
                <span class="look-arrow left">◀</span>
                <span class="look-icon">↻</span>
                <span class="look-arrow right">▶</span>
                <span class="look-arrow down">▼</span>
              </div>
            </Show>
          </div>

          <div class="touch-left-cluster">
            <Show when={() => canUseFullscreen()}>
              <button
                type="button"
                class={() => `touch-btn btn-fs-orbit${isFullscreen.value ? ' active' : ''}`}
                title={isEn() ? 'Fullscreen' : 'Полный экран'}
                onTouchStart={(e: TouchEvent) => {
                  e.stopPropagation()
                  toggleFullscreen()
                }}
              >
                {() => (isFullscreen.value ? '🗗' : '⛶')}
              </button>
            </Show>

            <button
              type="button"
              class="touch-btn btn-pause-orbit"
              title={isEn() ? 'Pause' : 'Пауза'}
              onTouchStart={(e: TouchEvent) => {
                e.stopPropagation()
                loop.isPaused.value = true
              }}
            >
              [ Esc ]
            </button>

            <button
              type="button"
              class="touch-btn btn-v-orbit"
              title={isEn() ? 'Switch camera [V]' : 'Сменить камеру [V]'}
              onTouchStart={(e: TouchEvent) => {
                e.stopPropagation()
                input.toggleCameraMode()
              }}
            >
              [ V ]
            </button>

            <button
              type="button"
              class="touch-btn btn-h-orbit"
              title={isEn() ? 'Holster/draw weapon [ H ]' : 'Убрать/достать оружие [ H ]'}
              disabled={() => combat.hasActiveEnemies.value}
              onTouchStart={(e: TouchEvent) => {
                e.stopPropagation()
                if (combat.hasActiveEnemies.value) return
                input.triggerVirtualAction('KeyH')
              }}
            >
              [ H ]
            </button>

            <div
              class="touch-joystick-base"
              onTouchStart={(e: TouchEvent) => {
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                const t = e.changedTouches[0]
                if (!t) return
                const dx = t.clientX - (rect.left + rect.width * 0.5)
                const dy = t.clientY - (rect.top + rect.height * 0.5)
                const maxR = 42
                const dist = Math.min(maxR, Math.hypot(dx, dy))
                const ang = Math.atan2(dy, dx)
                const kx = Math.cos(ang) * dist
                const ky = Math.sin(ang) * dist
                knobOffset.value = { x: kx, y: ky }
                input.setTouchMove(kx / maxR, ky / maxR)
              }}
              onTouchMove={(e: TouchEvent) => {
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                const t = e.changedTouches[0]
                if (!t) return
                const dx = t.clientX - (rect.left + rect.width * 0.5)
                const dy = t.clientY - (rect.top + rect.height * 0.5)
                const maxR = 42
                const dist = Math.min(maxR, Math.hypot(dx, dy))
                const ang = Math.atan2(dy, dx)
                const kx = Math.cos(ang) * dist
                const ky = Math.sin(ang) * dist
                knobOffset.value = { x: kx, y: ky }
                input.setTouchMove(kx / maxR, ky / maxR)
              }}
              onTouchEnd={() => {
                knobOffset.value = { x: 0, y: 0 }
                input.setTouchMove(0, 0)
              }}
            >
              <div
                class="touch-joystick-knob"
                style={{
                  transform: () =>
                    `translate(${knobOffset.value.x}px, ${knobOffset.value.y}px)`,
                }}
              />
            </div>
          </div>

          <div class="touch-actions-cluster">
            <button
              type="button"
              class={() => {
                if (!combat.isWeaponDrawn.value) return 'touch-btn btn-q'
                const w = combat.currentWeapon.value
                const blasterTotal = combat.blasterClip.value + combat.blasterReserve.value
                const plasmaTotal = combat.hasPlasmaWeapon.value
                  ? combat.plasmaClip.value + combat.plasmaReserve.value
                  : 0
                const minigunTotal = combat.hasMinigunWeapon.value
                  ? combat.minigunClip.value + combat.minigunReserve.value
                  : 0

                const curTotal =
                  w === 'plasma' ? plasmaTotal : w === 'minigun' ? minigunTotal : blasterTotal

                if (curTotal > 0) return 'touch-btn btn-q'

                const hasAmmoElsewhere =
                  (w !== 'blaster' && blasterTotal > 0) ||
                  (w !== 'plasma' && plasmaTotal > 0) ||
                  (w !== 'minigun' && minigunTotal > 0)

                return `touch-btn btn-q ${hasAmmoElsewhere ? 'switch-ammo' : 'no-ammo'}`
              }}
              onTouchStart={() => input.triggerVirtualAction('KeyQ')}
            >
              [ Q ]
            </button>

            <button
              type="button"
              class={() => {
                const w = combat.currentWeapon.value
                const clip =
                  w === 'plasma'
                    ? combat.plasmaClip.value
                    : w === 'minigun'
                      ? combat.minigunClip.value
                      : combat.blasterClip.value
                const reserve =
                  w === 'plasma'
                    ? combat.plasmaReserve.value
                    : w === 'minigun'
                      ? combat.minigunReserve.value
                      : combat.blasterReserve.value
                const clipSize = combat.WEAPON_SPECS[w].clipSize
                const needsReload =
                  combat.isWeaponDrawn.value &&
                  !combat.isReloading.value &&
                  reserve > 0 &&
                  clip <= Math.ceil(clipSize * 0.25)

                return `touch-btn btn-r${needsReload ? ' low-ammo' : ''}`
              }}
              onTouchStart={() => input.triggerVirtualAction('KeyR')}
            >
              [ R ]
            </button>

            <button
              type="button"
              class="touch-btn interact btn-e"
              onTouchStart={() => input.triggerVirtualAction('KeyE')}
            >
              [ E ]
            </button>
            <button
              type="button"
              class="touch-btn fire"
              onTouchStart={() => input.setTouchFire(true)}
              onTouchEnd={() => input.setTouchFire(false)}
              onTouchCancel={() => input.setTouchFire(false)}
            >
              {() => i18n.t('hud.fire')}
            </button>
          </div>
        </div>
      </Show>

      {/* Модальное окно обновления PWA */}
      <Show
        when={() =>
          pwa.needRefresh.value &&
          (menu.screenMode.value === 'menu' || loop.isPaused.value)
        }
      >
        <div class="pause-modal" style={{ zIndex: 9998, background: 'rgba(8, 12, 20, 0.92)' }}>
          <div class="victory-card" style={{ borderColor: '#38bdf8', maxWidth: '420px' }}>
            <div class="menu-badge" style={{ color: '#38bdf8' }}>
              {() => (isEn() ? 'PWA UPDATE AVAILABLE' : 'ДОСТУПНО ОБНОВЛЕНИЕ PWA')}
            </div>

            <h2 style={{ fontSize: '21px', color: '#f0f6fc' }}>
              {() => (isEn() ? 'New build is ready' : 'Вышла новая сборка игры')}
            </h2>

            <div class="pwa-version-compare">
              <div class="pwa-ver-box old">
                <span>{() => (isEn() ? 'Current' : 'Текущая')}</span>
                <strong>v{pwa.currentVersion}</strong>
              </div>
              <span class="pwa-ver-arrow">→</span>
              <div class="pwa-ver-box new">
                <span>{() => (isEn() ? 'New version' : 'Новая версия')}</span>
                <strong>
                  {() =>
                    pwa.availableVersion.value
                      ? `v${pwa.availableVersion.value}`
                      : isEn()
                        ? 'Available'
                        : 'Доступна'
                  }
                </strong>
              </div>
            </div>

            <p style={{ color: '#94a3b8', fontSize: '13px', lineHeight: '1.45' }}>
              {() =>
                isEn()
                  ? 'Update the app to load fixes, new scenarios, and UI improvements. Campaign progress is preserved.'
                  : 'Обновите приложение, чтобы загрузить исправления, новые сценарии и улучшения интерфейса. Прогресс кампании сохранится.'
              }
            </p>

            <div style={{ display: 'grid', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                class="menu-item-btn selected"
                style={{ textAlign: 'center' }}
                disabled={() => pwa.isUpdating.value}
                onClick={() => {
                  void pwa.confirmUpdate()
                }}
              >
                {() =>
                  pwa.isUpdating.value
                    ? isEn()
                      ? '⏳ Updating...'
                      : '⏳ Обновление...'
                    : isEn()
                      ? '↻ Update Now'
                      : '↻ Обновить сейчас'
                }
              </button>

              <button
                type="button"
                class="menu-item-btn"
                style={{ textAlign: 'center', fontSize: '13px', color: '#94a3b8' }}
                onClick={() => pwa.dismissUpdate()}
              >
                {() => (isEn() ? 'Later' : 'Позже')}
              </button>
            </div>
          </div>
        </div>
      </Show>

      {/* Модальное окно журнала событий */}
      <Show when={() => debugLog.isModalOpen.value}>
        <div class="pause-modal" style={{ zIndex: 9999, background: 'rgba(6, 10, 18, 0.96)', padding: '16px' }}>
          <div style={{ width: 'min(680px, 95vw)', display: 'grid', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ color: '#38bdf8', fontSize: '15px' }}>
                {() => (isEn() ? `Event Log (v${APP_VERSION})` : `Журнал событий (v${APP_VERSION})`)}
              </strong>
              <button
                type="button"
                class="pixel-log-chip"
                onClick={() => {
                  debugLog.isModalOpen.value = false
                }}
              >
                {() => (isEn() ? '✕ Close' : '✕ Закрыть')}
              </button>
            </div>

            <pre
              style={{
                background: '#0d1117',
                border: '1px solid #30363d',
                borderRadius: '10px',
                padding: '10px',
                maxHeight: '55vh',
                overflow: 'auto',
                fontSize: '11px',
                lineHeight: '1.45',
                color: '#c9d1d9',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                margin: 0,
              }}
            >
              {() =>
                debugLog.formatAll() || (isEn() ? 'No events recorded yet' : 'Событий пока нет')
              }
            </pre>

            <button
              type="button"
              class="menu-item-btn selected"
              style={{ textAlign: 'center' }}
              onClick={() => {
                void debugLog.copyToClipboard()
              }}
            >
              {() =>
                debugLog.copyStatus.value || (isEn() ? 'Copy Logs' : 'Скопировать логи')
              }
            </button>
          </div>
        </div>
      </Show>

      {/* Модальное окно текущей задачи миссии */}
      <Show when={() => isObjectiveModalOpen.value && menu.screenMode.value === 'playing'}>
        <div
          class="pause-modal"
          style={{ zIndex: 35 }}
          onClick={(e: MouseEvent) => {
            if (e.target === e.currentTarget) {
              isObjectiveModalOpen.value = false
              loop.isPaused.value = false
              if (input.cameraMode.value === 'fps') input.requestPointerLock()
            }
          }}
        >
          <div class="objective-card">
            <div class="objective-card-header">
              <span class="objective-card-badge">{() => i18n.t('hud.objective')}</span>
              <Show when={() => scenarios.remainingTimeSec.value !== null}>
                <span
                  style={{
                    fontSize: '12px',
                    color: 'var(--md-warning)',
                    fontWeight: '600',
                    background: 'rgba(255, 217, 125, 0.12)',
                    border: '1px solid rgba(255, 217, 125, 0.28)',
                    borderRadius: '9999px',
                    padding: '3px 10px',
                  }}
                >
                  ⏱ {() => {
                    const sec = Math.max(0, Math.ceil(scenarios.remainingTimeSec.value ?? 0))
                    const mins = Math.floor(sec / 60)
                    const rem = sec % 60
                    const prefix = isEn() ? 'Remaining' : 'Осталось'
                    return `${prefix}: ${mins}:${rem < 10 ? `0${rem}` : rem}`
                  }}
                </span>
              </Show>
            </div>
            <div class="objective-card-mission">
              {() => formatCleanMissionTitle(scenarios.activeScenarioTitle.value)}
            </div>
            <div class="objective-card-text">
              {() =>
                scenarios.currentObjective.value ||
                (isEn() ? 'Explore the sector' : 'Исследуйте сектор')
              }
            </div>
            <button
              type="button"
              class="menu-item-btn selected"
              style={{ marginTop: '4px' }}
              onClick={() => {
                isObjectiveModalOpen.value = false
                loop.isPaused.value = false
                if (input.cameraMode.value === 'fps') input.requestPointerLock()
              }}
            >
              {() => `${i18n.t('hud.understood')} [ Tab ]`}
            </button>
          </div>
        </div>
      </Show>

      <RouterView />
    </div>
  )
}

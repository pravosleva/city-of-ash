import { Show, inject, useEngine, domEffect, onCleanup } from '@pravosleva/reactive-engine/dom'
import { LoopService } from '~/engine/core/LoopService'
import { WorldService } from '~/engine/core/WorldService'
import { ScenarioService } from '~/engine/scenario/ScenarioService'
import { MenuService } from '~/engine/core/MenuService'
import { InputService } from '~/engine/core/InputService'
import { CombatService } from '~/engine/core/CombatService'
import { ThreeRenderService } from '~/engine/render/ThreeRenderService'
import { I18nService, LocalizedString } from '~/engine/core/I18nService'
import { HudRadar } from './HudRadar'
import { HudStatusCard } from './HudStatusCard'
import { TouchControls } from './TouchControls'
import { HudModals } from './HudModals'
import { useRouter, RouterView } from '@pravosleva/reactive-engine/router'
import { ModelCacheService } from '~/engine/render/ModelCacheService'

export const GameHud = () => {
  const engine = useEngine()
  const loop = inject(LoopService)
  const world = inject(WorldService)
  const scenarios = inject(ScenarioService)
  const menu = inject(MenuService)
  const input = inject(InputService)
  const combat = inject(CombatService)
  const render = inject(ThreeRenderService)
  const i18n = inject(I18nService)
  const isEn = () => i18n.isEnabled && i18n.locale.value === 'en'
  const router = useRouter()

  const modelCache = inject(ModelCacheService)
  const isAssetLoading = () =>
    menu.screenMode.value === 'playing' &&
    (modelCache.pendingCount.value > 0 || render.isCompilingScene.value)

  const targetId = () => world.interactTargetId.value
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

  domEffect(() => {
    const mode = menu.screenMode.value
    const path = router.path.value
    const shouldShow = mode === 'menu' && path === '/play'
    console.log('[HUD_DEBUG] MainMenuOverlay check:', { mode, path, shouldShow })
  })

  const onObjectiveKeyDown = (e: KeyboardEvent) => {
    if (
      menu.screenMode.value !== 'playing' ||
      menu.isPlayerDead.value ||
      menu.pendingNextMissionId.value
    ) {
      return
    }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && scenarios.dialog.value) {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      e.preventDefault()
      e.stopPropagation()
      scenarios.skipActiveDialog()
      return
    }
    if (scenarios.isCutscene.value) {
      return
    }
    if (
      menu.screenMode.value !== 'playing' ||
      menu.isPlayerDead.value ||
      menu.pendingNextMissionId.value ||
      scenarios.isCutscene.value
    ) {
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

  // -- Profiler (F3)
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

  // -- Dialogs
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
  const interactLabel = () => {
    const id = targetId()
    if (!id) return ''
    const entity = world.getEntity(id)
    const en = isEn()
    if (!entity) return en ? `interact with ${id}` : `взаимодействия с ${id}`

    if (entity.meta.actionLabel) {
      return i18n.text(entity.meta.actionLabel as LocalizedString)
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
    if (entity.kind === 'door') return en ? 'open gate' : 'открытия шлюза'
    if (entity.kind === 'enemy') return en ? 'melee strike' : 'ближней атаки'
    if (entity.meta.unbreakable) return en ? 'check gate access' : 'проверки доступа к шлюзу'
    return en
      ? `interact with ${String(entity.meta.label ?? id)}`
      : `взаимодействия с ${String(entity.meta.label ?? id)}`
  }

  // -- Screen flashes & vignette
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
      if (22 >= dist || ent.maxHp > ent.hp.value) {
        const hp = Math.max(0, Math.round(ent.hp.value))
        const maxHp = ent.maxHp || 100
        const pct = Math.min(100, Math.round((hp / maxHp) * 100))
        const title = i18n.text(ent.meta.bossTitle as LocalizedString)
        const avatarUrl =
          typeof ent.meta.avatarUrl === 'string' && ent.meta.avatarUrl.trim()
            ? ent.meta.avatarUrl.trim()
            : null
        return { id: ent.id, title, avatarUrl, hp, maxHp, pct }
      }
    }
    return null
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
      {/* Киношные полосы во время кат-сцены */}
      <div class={() => `cinematic-bar top${scenarios.isCutscene.value ? ' active' : ''}`} />
      <div class={() => `cinematic-bar bottom${scenarios.isCutscene.value ? ' active' : ''}`} />

        <div
          class="cinematic-fade"
          style={{ opacity: () => String(scenarios.screenFade.value) }}
        />

      {/* Кнопка паузы */}
      <Show
        when={() =>
          menu.screenMode.value === 'playing' &&
          !loop.isPaused.value &&
          !menu.isPlayerDead.value &&
          !menu.pendingNextMissionId.value &&
          !menu.isCampaignFinished.value && !scenarios.isCutscene.value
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

      {/* Чип текущей задачи */}
      <Show
        when={() =>
          menu.screenMode.value === 'playing' &&
          !loop.isPaused.value &&
          !menu.isPlayerDead.value &&
          !menu.pendingNextMissionId.value &&
          !menu.isCampaignFinished.value &&
          Boolean(scenarios.currentObjective.value) && !scenarios.isCutscene.value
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
      
      {/* Верхний стек: босс-бар и диалоги */}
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
                  style={{ width: () => `${getActiveBoss()?.pct ?? 0}%` }}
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
            onClick={() => scenarios.skipActiveDialog()}
          >
            <div class="hud-dialog-header">
              <div class="hud-dialog-speaker">{() => displayedDialog.value?.speaker ?? ''}</div>
              <button
                type="button"
                class="pixel-log-chip hud-dialog-next-btn"
                onPointerDown={(e: PointerEvent) => {
                  e.stopPropagation()
                  scenarios.skipActiveDialog()
                }}
                onClick={(e: MouseEvent) => {
                  e.stopPropagation()
                }}
              >
                <span>{() => (isEn() ? 'Next [ Enter ]' : 'Далее [ Enter ]')}</span>
              </button>
            </div>
            <div class="hud-dialog-text">{() => displayedDialog.value?.text ?? ''}</div>
          </div>
        </Show>
      </div>

      {/* Подсказка взаимодействия [E] */}
      <Show
        when={() =>
          menu.screenMode.value === 'playing' &&
          !loop.isPaused.value &&
          !menu.isPlayerDead.value &&
          !scenarios.isMissionCompleted.value &&
          !scenarios.isTimeExpired.value &&
          Boolean(world.interactTargetId.value) && !scenarios.isCutscene.value
        }
      >
        <div class="interact-prompt">
          {() => (isEn() ? 'Press ' : 'Нажмите ')}
          <strong>[ E ]</strong>
          {() => (isEn() ? ' to ' : ' для ')}
          {interactLabel}
        </div>
      </Show>

      {/* FPS-прицел и подсказка захвата мыши */}
      <Show when={() => input.cameraMode.value === 'fps' && menu.screenMode.value === 'playing' && !loop.isPaused.value && !scenarios.isCutscene.value}>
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

         <Show
          when={() =>
            input.cameraMode.value === 'fps' &&
            !input.isPointerLocked.value &&
            !loop.isPaused.value &&
            !input.isTouchDevice.value
          }
        >
          <div
            class="interact-prompt"
            style={{
              top: 'auto',
              bottom: '20px',
              left: '50%',
              transform: 'translateX(-50%)',
              fontSize: '12.5px',
              padding: '6px 16px',
              zIndex: 15,
            }}
          >
            {() =>
              i18n.locale.value === 'en'
                ? 'Click the screen to capture mouse (LMB — fire, WASD — move)'
                : 'Кликните по экрану, чтобы захватить мышь (ЛКМ — огонь, WASD — движение)'
            }
          </div>
        </Show>
      </Show>

      {/* Виньетка урона / лечения / overdrive */}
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

      {/* Профайлер F3 */}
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
      
      {/* Тактический оверлей загрузки 3D-ассетов и прогрева шейдеров */}
      <Show when={isAssetLoading}>
        <div class="sector-loading-overlay">
          <div class="sector-loading-card">
            <div class="sector-loading-badge">
              {() => (isEn() ? 'SECTOR INITIALIZATION' : 'ИНИЦИАЛИЗАЦИЯ СЕКТОРА')}
            </div>
            <div class="sector-loading-title">
              {() =>
                modelCache.pendingCount.value > 0
                  ? isEn()
                    ? `Synchronizing 3D assets (${modelCache.pendingCount.value})...`
                    : `Синхронизация 3D-моделей (${modelCache.pendingCount.value})...`
                  : isEn()
                    ? 'Compiling WebGL shaders...'
                    : 'Прогрев шейдеров и геометрии...'
              }
            </div>
            <div class="sector-loading-bar">
              <div class="sector-loading-bar-fill" />
            </div>
          </div>
        </div>
      </Show>

      <HudRadar />
      <HudStatusCard />
      <TouchControls />
      <HudModals isObjectiveModalOpen={isObjectiveModalOpen} />
      <RouterView router={router} />
    </div>
  )
}

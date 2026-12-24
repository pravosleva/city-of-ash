import { Show, inject, useEngine, onCleanup } from '@pravosleva/reactive-engine/dom'
import { LoopService } from '~/engine/core/LoopService'
import { MenuService } from '~/engine/core/MenuService'
import { InputService } from '~/engine/core/InputService'
import { CombatService } from '~/engine/core/CombatService'
import { PwaService } from '~/engine/core/PwaService'
import { I18nService } from '~/engine/core/I18nService'
import { ScenarioService } from '~/engine/scenario/ScenarioService'

export const TouchControls = () => {
  const engine = useEngine()
  const loop = inject(LoopService)
  const menu = inject(MenuService)
  const input = inject(InputService)
  const combat = inject(CombatService)
  const pwa = inject(PwaService)
  const i18n = inject(I18nService)
  const scenarios = inject(ScenarioService)
  const isEn = () => i18n.isEnabled && i18n.locale.value === 'en'

  const knobOffset = engine.signal({ x: 0, y: 0 })
  let lookTouchRef: { id: number; x: number; y: number } | null = null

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

  return (
    <div style={{ display: 'contents' }}>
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

      <Show
        when={() =>
          input.isTouchDevice.value &&
          menu.screenMode.value === 'playing' &&
          !loop.isPaused.value &&
          !scenarios.isCutscene.value &&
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
    </div>
  )
}

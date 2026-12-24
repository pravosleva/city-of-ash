import { Show, inject, useEngine, domEffect, onCleanup } from '@pravosleva/reactive-engine/dom'
import { LoopService } from '~/engine/core/LoopService'
import { ScenarioService } from '~/engine/scenario/ScenarioService'
import { MenuService } from '~/engine/core/MenuService'
import { InputService } from '~/engine/core/InputService'
import { CombatService } from '~/engine/core/CombatService'
import { PwaService } from '~/engine/core/PwaService'
import { APP_VERSION, IS_DEBUG_MODE } from '~/engine/core/storageVersion'
import { DebugLogService } from '~/engine/core/DebugLogService'
import { I18nService } from '~/engine/core/I18nService'
import { formatCleanMissionTitle } from '~/engine/scenario/missionTitle'
import { SoundService } from '~/engine/core/SoundService'

export const HudModals = (props: { isObjectiveModalOpen: { value: boolean } }) => {
  const engine = useEngine()
  const loop = inject(LoopService)
  const scenarios = inject(ScenarioService)
  const menu = inject(MenuService)
  const input = inject(InputService)
  const combat = inject(CombatService)
  const pwa = inject(PwaService)
  const debugLog = inject(DebugLogService)
  const i18n = inject(I18nService)
  const sound = inject(SoundService)
  const isEn = () => i18n.isEnabled && i18n.locale.value === 'en'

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

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '10px',
                marginTop: '6px',
              }}
            >
              <button
                type="button"
                class={() => `menu-item-btn${menu.victoryCursor.value === 0 ? ' selected' : ''}`}
                style={{ textAlign: 'center', fontSize: '13.5px' }}
                onMouseEnter={() => {
                  menu.victoryCursor.value = 0
                }}
                onClick={menu.exitToMenu}
              >
                {() => (isEn() ? 'Main Menu' : 'В главное меню')}
              </button>

              <button
                type="button"
                class={() => `menu-item-btn${menu.victoryCursor.value === 1 ? ' selected' : ''}`}
                style={{ textAlign: 'center', fontSize: '13.5px' }}
                onMouseEnter={() => {
                  menu.victoryCursor.value = 1
                }}
                onClick={menu.proceedToNextMission}
              >
                {() =>
                  scenarios.activeVictoryScreen.value?.continueLabel ??
                  (isEn() ? 'Continue' : 'Продолжить')
                }
              </button>
            </div>

            <div class="menu-hint">
              {() =>
                isEn()
                  ? 'Use [ ← / → ] and [ Enter ] or click a button above'
                  : 'Используйте [ ← / → ] и [ Enter ] или нажмите кнопку выше'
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

      {/* Оверлей паузы */}
      <Show
        when={() =>
          loop.isPaused.value &&
          menu.screenMode.value === 'playing' &&
          !menu.isPlayerDead.value &&
          !menu.pendingNextMissionId.value &&
          !menu.isCampaignFinished.value &&
          !props.isObjectiveModalOpen.value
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

      {/* Экран поражения */}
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
                (isEn() ? 'Try Again' : 'Попробовать снова')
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

      {/* Финальные титры кампании */}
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
      
      {/* Модальное окно обновления PWA */}
      <Show
        when={() =>
          pwa.needRefresh.value &&
          (menu.screenMode.value === 'menu' || loop.isPaused.value)
        }
      >
        <div class="pause-modal" style={{ zIndex: 9998, background: 'rgba(8, 12, 20, 0.92)' }}>
          <div class="victory-card" style={{ maxWidth: '420px' }}>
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
                      ? 'Updating...'
                      : 'Обновление...'
                    : isEn()
                      ? 'Update Now'
                      : 'Обновить сейчас'
                }
              </button>

              {/* <button
                type="button"
                class="menu-item-btn"
                style={{ textAlign: 'center', fontSize: '13px', color: '#94a3b8' }}
                onClick={() => pwa.dismissUpdate()}
              >
                {() => (isEn() ? 'Later' : 'Позже')}
              </button> */}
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
      <Show when={() => props.isObjectiveModalOpen.value && menu.screenMode.value === 'playing'}>
        <div
          class="pause-modal"
          style={{ zIndex: 35 }}
          onClick={(e: MouseEvent) => {
            if (e.target === e.currentTarget) {
              props.isObjectiveModalOpen.value = false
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
                props.isObjectiveModalOpen.value = false
                loop.isPaused.value = false
                if (input.cameraMode.value === 'fps') input.requestPointerLock()
              }}
            >
              {() => `${i18n.t('hud.understood')} [ Tab ]`}
            </button>
          </div>
        </div>
      </Show>

      {/* Модальное окно настроек звука */}
      <Show when={() => sound.isAudioModalOpen.value}>
        <div
          class="pause-modal"
          style={{ zIndex: 9997, background: 'rgba(8, 12, 20, 0.92)' }}
          onClick={(e: MouseEvent) => {
            if (e.target === e.currentTarget) sound.isAudioModalOpen.value = false
          }}
        >
          <div class="victory-card" style={{ maxWidth: '380px', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <span class="objective-card-badge">
                {() => (isEn() ? 'AUDIO SETTINGS' : 'НАСТРОЙКИ ЗВУКА')}
              </span>
              <button
                type="button"
                class="pixel-log-chip"
                onClick={sound.toggleMute}
              >
                <span>
                  {() =>
                    sound.isMuted.value
                      ? isEn() ? '🔇 Muted' : '🔇 Без звука'
                      : isEn() ? '🔊 Sound On' : '🔊 Звук вкл.'
                  }
                </span>
              </button>
            </div>

            <label style={{ display: 'grid', gap: '6px', textAlign: 'left', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{() => (isEn() ? 'Music volume' : 'Громкость музыки')}</span>
                <strong>{() => `${Math.round(sound.musicVolume.value * 100)}%`}</strong>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={() => String(Math.round(sound.musicVolume.value * 100))}
                onInput={(e: Event) => {
                  const val = Number((e.currentTarget as HTMLInputElement).value) / 100
                  sound.musicVolume.value = val
                  if (val > 0 && sound.isMuted.value) sound.isMuted.value = false
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: '6px', textAlign: 'left', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{() => (isEn() ? 'SFX volume' : 'Громкость эффектов')}</span>
                <strong>{() => `${Math.round(sound.sfxVolume.value * 100)}%`}</strong>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={() => String(Math.round(sound.sfxVolume.value * 100))}
                onInput={(e: Event) => {
                  const val = Number((e.currentTarget as HTMLInputElement).value) / 100
                  sound.sfxVolume.value = val
                  if (val > 0 && sound.isMuted.value) sound.isMuted.value = false
                }}
                onChange={() => {
                  sound.playPreviewSfx()
                }}
              />
            </label>

            <button
              type="button"
              class="menu-item-btn selected"
              style={{ textAlign: 'center', marginTop: '4px' }}
              onClick={() => {
                sound.isAudioModalOpen.value = false
              }}
            >
              {() => (isEn() ? 'Done' : 'Готово')}
            </button>
          </div>
        </div>
      </Show>

    </div>
  )
}


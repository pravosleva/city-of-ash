import { For, Show, inject } from '@pravosleva/reactive-engine/dom'
import { MenuService } from '../core/MenuService'
import { BUILT_IN_MISSIONS, ScenarioEditorService } from '../scenario/ScenarioEditorService'
import { SoundService } from '../core/SoundService'
import { ProgressService } from '../core/ProgressService'
import { InputService } from '~/core/InputService'
import { ScenarioService } from '../scenario/ScenarioService'
import { WorldService } from '../core/WorldService'
import { LoopService } from '../core/LoopService'
import { APP_VERSION, IS_DEBUG_MODE } from '../core/storageVersion'
import { PwaService } from '~/core/PwaService'
import { DebugLogService } from '~/core/DebugLogService'
import { Link, useRouter } from '@pravosleva/reactive-engine/router'

export const parseMissionTitle = (rawTitle: string): { main: string; sub: string | null } => {
  const primaryMatch = rawTitle.match(/\[PRIMARY=([^\]]+)\]/)
  const secondaryMatch = rawTitle.match(/\[SECONDARY=([^\]]+)\]/)

  if (primaryMatch) {
    return {
      main: primaryMatch[1].trim(),
      sub: secondaryMatch ? secondaryMatch[1].trim() : null,
    }
  }

  // Обратная совместимость для миссий без тегов [PRIMARY=...]
  const parenMatch = rawTitle.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/)
  if (parenMatch) {
    return { main: parenMatch[1].trim(), sub: parenMatch[2].trim() }
  }

  return { main: rawTitle.trim(), sub: null }
}

const MissionSlider = () => {
  const editor = inject(ScenarioEditorService)
  const progress = inject(ProgressService)
  
  let touchStartX = 0

  const stepMission = (delta: number) => {
    const total = BUILT_IN_MISSIONS.length
    const curIdx = Math.max(
      0,
      BUILT_IN_MISSIONS.findIndex((m) => m.id === editor.draft.value.id)
    )
    const nextIdx = (curIdx + delta + total) % total
    editor.selectMissionById(BUILT_IN_MISSIONS[nextIdx].id)
  }

  return (
    <div
      class="mission-slider"
      onTouchStart={(e: TouchEvent) => {
        touchStartX = e.changedTouches[0]?.clientX ?? 0
      }}
      onTouchEnd={(e: TouchEvent) => {
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX
        if (Math.abs(dx) > 36) {
          stepMission(dx < 0 ? 1 : -1)
        }
      }}
    >
      <button
        type="button"
        class="mission-slider-arrow prev"
        title="Предыдущая миссия"
        aria-label="Предыдущая миссия"
        onClick={() => stepMission(-1)}
      >
      </button>

      <div class="mission-slider-card">
        <Show
          when={() =>
            Boolean(
              (
                editor.draft.value.previewBannerUrl ??
                editor.draft.value.victoryScreen?.bannerUrl
              )?.trim()
            )
          }
        >
          <img
            class="mission-slider-thumb"
            src={() =>
              (
                editor.draft.value.previewBannerUrl ??
                editor.draft.value.victoryScreen?.bannerUrl
              )?.trim() ?? ''
            }
            alt="Mission preview"
          />
        </Show>

                <div class="mission-slider-body">
          <div class="mission-slider-meta">
            <span>
              {() => {
                const idx = BUILT_IN_MISSIONS.findIndex((m) => m.id === editor.draft.value.id)
                return `МИССИЯ ${idx + 1} ИЗ ${BUILT_IN_MISSIONS.length}`
              }}
            </span>
            <span
              style={{
                color: () =>
                  progress.isUnlocked(editor.draft.value.id) ? 'var(--md-success)' : 'var(--md-error)',
              }}
            >
              {() =>
                progress.isUnlocked(editor.draft.value.id) ? '✔ ДОСТУПНА' : '🔒 ЗАБЛОКИРОВАНА'
              }
            </span>
          </div>

          <div class="mission-slider-title">
            {() => parseMissionTitle(editor.draft.value.title).main}
          </div>

          <Show when={() => parseMissionTitle(editor.draft.value.title).sub !== null}>
            <div class="mission-slider-subtitle">
              {() => parseMissionTitle(editor.draft.value.title).sub ?? ''}
            </div>
          </Show>

          <div class="mission-slider-dots">
            {BUILT_IN_MISSIONS.map((m) => (
              <button
                type="button"
                class={() =>
                  `mission-dot${editor.draft.value.id === m.id ? ' active' : ''}`
                }
                title={m.title}
                onClick={() => editor.selectMissionById(m.id)}
              />
            ))}
          </div>
        </div>

      </div>

      <button
        type="button"
        class="mission-slider-arrow next"
        title="Следующая миссия"
        aria-label="Следующая миссия"
        onClick={() => stepMission(1)}
      >
        {/* <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg> */}
      </button>
    </div>
  )
}

export const MainMenuOverlay = () => {
  const menu = inject(MenuService)
  const editor = inject(ScenarioEditorService)
  const sound = inject(SoundService)
  const progress = inject(ProgressService)
  const input = inject(InputService)
  const scenarios = inject(ScenarioService)
  const world = inject(WorldService)
  const loop = inject(LoopService)
  const pwa = inject(PwaService)
  const debugLog = inject(DebugLogService)

  const canResumeCurrentRun = () => {
    const active = scenarios.activeScenario.value
    const player = world.getEntity('player')
    return (
      Boolean(active) &&
      active?.id === editor.draft.value.id &&
      !scenarios.isMissionCompleted.value &&
      !scenarios.isTimeExpired.value &&
      Boolean(player?.isAlive.value)
    )
  }

  const resumeCurrentRun = () => {
    menu.screenMode.value = 'playing'
    loop.isPaused.value = false
    sound.setMusicPaused(false)
    if (input.cameraMode.value === 'fps') {
      input.requestPointerLock()
    }
  }

  const isRootRoute = () => {
    try {
      return useRouter().path.value === '/'
    } catch {
      return true
    }
  }

  return (
    <Show when={() => menu.screenMode.value === 'menu' && isRootRoute()}>
      <div class="main-menu-backdrop">
        <div class="main-menu-card">
          {/* <div class="menu-badge">REACTIVE 3D ENGINE v3.1</div>
          <h1 style={{ color: () => menu.config.value.accentColor }}>
            {() => menu.config.value.title}
          </h1> */}
          {/* <p class="menu-subtitle">{() => menu.config.value.subtitle}</p> */}

          {/* <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              type="button"
              class="hud-btn secondary"
              style={{ padding: '4px 10px', fontSize: '12px' }}
              onClick={sound.toggleMute}
            >
              {() => (sound.isMuted.value ? '🔇' : '🔊')}
            </button>
          </div> */}

          {/* <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '12.5px',
            }}
          >
            <span style={{ color: '#c9d1d9' }}>
              Прогресс кампании:{' '}
              <strong style={{ color: '#34d399' }}>
                {() => `${progress.completedCount.value} / ${BUILT_IN_MISSIONS.length}`}
              </strong>
            </span>

            <Show when={() => progress.completedCount.value > 0}>
              <button
                type="button"
                class="hud-btn secondary"
                style={{ padding: '3px 8px', fontSize: '11.5px' }}
                onClick={() => {
                  progress.resetProgress()
                  editor.selectMissionById(BUILT_IN_MISSIONS[0].id)
                }}
              >
                ↺ Сбросить прогресс
              </button>
            </Show>
          </div> */}

          {/* <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              class={() => `hud-btn ${input.cameraMode.value === 'top-down' ? '' : 'secondary'}`}
              style={{ flex: 1 }}
              onClick={() => {
                input.cameraMode.value = 'top-down'
              }}
            >
              Вид сверху
            </button>
            <button
              type="button"
              class={() => `hud-btn ${input.cameraMode.value === 'fps' ? '' : 'secondary'}`}
              style={{ flex: 1 }}
              onClick={() => {
                input.cameraMode.value = 'fps'
              }}
            >
              Шутер (1-е лицо)
            </button>
          </div> */}

          {/* Селектор миссии перед стартом */}
          <MissionSlider />

          {/* Кнопки меню: если выбранная миссия уже идёт — даём продолжить без сброса или начать заново */}
          <div class="menu-actions">
            <Show
              when={canResumeCurrentRun}
              fallback={
                <button
                  type="button"
                  class={() =>
                    `menu-item-btn ${
                      progress.isUnlocked(editor.draft.value.id) && menu.menuCursor.value === 0
                        ? 'selected'
                        : ''
                    }`
                  }
                  style={{
                    opacity: () => (progress.isUnlocked(editor.draft.value.id) ? 1 : 0.55),
                  }}
                  onMouseEnter={() => {
                    menu.menuCursor.value = 0
                  }}
                  onClick={() => {
                    if (progress.isUnlocked(editor.draft.value.id)) {
                      menu.startGame()
                    } else {
                      editor.selectMissionById(progress.state.value.lastMissionId)
                    }
                  }}
                >
                  <span>
                    {() =>
                      progress.isUnlocked(editor.draft.value.id)
                        ? 'Начать миссию'
                        : '🔒 Пройдите предыдущую миссию'
                    }
                  </span>
                </button>
              }
            >
              <div class="menu-primary-row">
                <button
                  type="button"
                  class={() => `menu-item-btn ${menu.menuCursor.value === 0 ? 'selected' : ''}`}
                  onMouseEnter={() => {
                    menu.menuCursor.value = 0
                  }}
                  onClick={resumeCurrentRun}
                >
                  <span>
                    Продолжить бой
                  </span>
                </button>

                <button
                  type="button"
                  class={() => `menu-item-btn ${menu.menuCursor.value === 1 ? 'selected' : ''}`}
                  onMouseEnter={() => {
                    menu.menuCursor.value = 1
                  }}
                  onClick={menu.startGame}
                >
                  <span>↻ Начать заново</span>
                </button>
              </div>
            </Show>

            <Show when={() => pwa.isIosHintVisible.value}>
              <div style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center' }}>
                Нажмите «Поделиться» (□↑) внизу Safari → «На экран „Домой“»
              </div>
            </Show>
            <Show when={() => !pwa.isInstalled.value && (pwa.canInstall.value || pwa.isIosSafari)}>
              <button
                type="button"
                class="hud-btn"
                style={{ borderColor: 'rgba(16, 185, 129, 0.5)', color: '#34d399' }}
                onClick={() => {
                  void pwa.promptInstall()
                }}
              >
                Установить приложение (PWA)
              </button>
            </Show>
          </div>

          {/* Настройка внешнего вида главного меню */}
          {/* <button
            type="button"
            class="menu-customize-toggle"
            onClick={() => {
              menu.isCustomizingMenu.value = !menu.isCustomizingMenu.value
            }}
          >
            {() => (menu.isCustomizingMenu.value ? '▲ Скрыть настройки меню' : '⚙ Настроить главное меню')}
          </button> */}

          {/* <Show when={menu.isCustomizingMenu}>
            <div class="menu-customize-box">
              <label>
                <span>Заголовок игры</span>
                <input
                  type="text"
                  value={() => menu.config.value.title}
                  onInput={(e: Event) =>
                    menu.updateConfig({ title: (e.target as HTMLInputElement).value })
                  }
                />
              </label>
              <label>
                <span>Подзаголовок</span>
                <input
                  type="text"
                  value={() => menu.config.value.subtitle}
                  onInput={(e: Event) =>
                    menu.updateConfig({ subtitle: (e.target as HTMLInputElement).value })
                  }
                />
              </label>
              <label>
                <span>Акцентный цвет</span>
                <input
                  type="color"
                  value={() => menu.config.value.accentColor}
                  onInput={(e: Event) =>
                    menu.updateConfig({ accentColor: (e.target as HTMLInputElement).value })
                  }
                />
              </label>
            </div>
          </Show> */}

          <div class="menu-hint">
            В бою: [ V ] — сменить камеру | В меню: [ ↑ / ↓ ] — выбор, [ Enter ] — подтвердить
          </div>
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
          <span>Логи</span>
          <span class="pixel-log-chip-count">{() => debugLog.entries.value.length}</span>
        </button>
        <Show when={() => IS_DEBUG_MODE}>
          <span class="debug-mode-badge">DEBUG</span>
        </Show>
        <Link to="/about" class="pixel-log-chip" style={{ textDecoration: 'none' }}>
          <span>О проекте</span>
        </Link>
        <span>
          v{APP_VERSION} {() => (pwa.isInstalled.value ? '(PWA)' : '')}
        </span>
      </div>

    </Show>
  )
}
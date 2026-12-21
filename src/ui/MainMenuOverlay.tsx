import { Show, inject } from '@pravosleva/reactive-engine/dom'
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
import { I18nService } from '~/core/I18nService'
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
  const i18n = inject(I18nService)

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

  const getDraftTitle = () => parseMissionTitle(i18n.text(editor.draft.value.title))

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
        title={i18n.locale.value === 'en' ? 'Previous mission' : 'Предыдущая миссия'}
        aria-label={i18n.locale.value === 'en' ? 'Previous mission' : 'Предыдущая миссия'}
        onClick={() => stepMission(-1)}
      />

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
                return i18n.locale.value === 'en'
                  ? `MISSION ${idx + 1} OF ${BUILT_IN_MISSIONS.length}`
                  : `МИССИЯ ${idx + 1} ИЗ ${BUILT_IN_MISSIONS.length}`
              }}
            </span>
            <span
              style={{
                color: () =>
                  progress.isUnlocked(editor.draft.value.id) ? 'var(--md-success)' : 'var(--md-error)',
              }}
            >
              {() =>
                progress.isUnlocked(editor.draft.value.id)
                  ? i18n.locale.value === 'en'
                    ? '✔ UNLOCKED'
                    : '✔ ДОСТУПНА'
                  : i18n.locale.value === 'en'
                    ? '🔒 LOCKED'
                    : '🔒 ЗАБЛОКИРОВАНА'
              }
            </span>
          </div>

          <div class="mission-slider-title">
            {() => getDraftTitle().main}
          </div>

          <Show when={() => getDraftTitle().sub !== null}>
            <div class="mission-slider-subtitle">
              {() => getDraftTitle().sub ?? ''}
            </div>
          </Show>

          <div class="mission-slider-dots">
            {BUILT_IN_MISSIONS.map((m) => (
              <button
                type="button"
                class={() =>
                  `mission-dot${editor.draft.value.id === m.id ? ' active' : ''}`
                }
                title={() => i18n.text(m.title)}
                onClick={() => editor.selectMissionById(m.id)}
              />
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        class="mission-slider-arrow next"
        title={i18n.locale.value === 'en' ? 'Next mission' : 'Следующая миссия'}
        aria-label={i18n.locale.value === 'en' ? 'Next mission' : 'Следующая миссия'}
        onClick={() => stepMission(1)}
      />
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
  const i18n = inject(I18nService)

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
                        ? i18n.t('menu.play')
                        : i18n.locale.value === 'en'
                          ? '🔒 Complete previous mission first'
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
                  <span>{() => i18n.t('menu.resume')}</span>
                </button>

                <button
                  type="button"
                  class={() => `menu-item-btn ${menu.menuCursor.value === 1 ? 'selected' : ''}`}
                  onMouseEnter={() => {
                    menu.menuCursor.value = 1
                  }}
                  onClick={menu.startGame}
                >
                  <span>
                    {() => (i18n.locale.value === 'en' ? '↻ Restart' : '↻ Начать заново')}
                  </span>
                </button>
              </div>
            </Show>

            <Show when={() => pwa.isIosHintVisible.value}>
              <div style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center' }}>
                {() =>
                  i18n.locale.value === 'en'
                    ? 'Tap Share (□↑) at the bottom of Safari → "Add to Home Screen"'
                    : 'Нажмите «Поделиться» (□↑) внизу Safari → «На экран „Домой“»'
                }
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
                {() =>
                  i18n.locale.value === 'en' ? 'Install App (PWA)' : 'Установить приложение (PWA)'
                }
              </button>
            </Show>
          </div>

          <div class="menu-hint">
            {() =>
              i18n.locale.value === 'en'
                ? 'In battle: [ V ] — switch camera | In menu: [ ↑ / ↓ ] — select, [ Enter ] — confirm'
                : 'В бою: [ V ] — сменить камеру | В меню: [ ↑ / ↓ ] — выбор, [ Enter ] — подтвердить'
            }
          </div>
        </div>
      </div>

      <div class="pixel-version-bar">
        <Show when={() => i18n.isEnabled}>
          <button
            type="button"
            class="pixel-log-chip"
            title="Переключить язык / Switch language"
            onClick={() => i18n.toggleLocale()}
          >
            <span>{() => (i18n.locale.value === 'ru' ? '🌐 RU' : '🌐 EN')}</span>
          </button>
        </Show>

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

        <Link to="/about" class="pixel-log-chip" style={{ textDecoration: 'none' }}>
          <span>{() => i18n.t('menu.about')}</span>
        </Link>

        <span>
          v{APP_VERSION} {() => (pwa.isInstalled.value ? '(PWA)' : '')}
        </span>
      </div>
    </Show>
  )
}
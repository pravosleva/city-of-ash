import { Show, inject, useEngine } from '@pravosleva/reactive-engine/dom'
import { Link } from '@pravosleva/reactive-engine/router'
import { I18nService } from '../core/I18nService'
import { SoundService } from '../core/SoundService'
import { ThemeService } from '../core/ThemeService'
import { ProgressService } from '../core/ProgressService'
import { BUILT_IN_MISSIONS } from '../scenario/ScenarioEditorService'
import { parseMissionTitle } from '~/engine/scenario/missionTitle'
import { getGameTitle } from '~/engine/core/appConfig'
import { GAME_CONFIG } from '~/game/game.config'
import {
  APP_VERSION,
  IS_DEBUG_MODE,
  IS_LANDING_FEATURES_ENABLED,
  type UiThemeId,
} from '../core/storageVersion'

type LandingTab = 'hero' | 'features' | 'sectors'

export const LandingPage = () => {
  const engine = useEngine()
  const i18n = inject(I18nService)
  const sound = inject(SoundService)
  const themeService = inject(ThemeService)
  const progress = inject(ProgressService)

  const activeTab = engine.signal<LandingTab>('hero')
  const isEn = () => i18n.isEnabled && i18n.locale.value === 'en'

  const bgUrl = `${import.meta.env.BASE_URL}landing-bg.webp`

  const getCompletedCount = () => {
    const completed = progress.state.value.completedIds
    return BUILT_IN_MISSIONS.filter((m) => completed.includes(m.id)).length
  }

  return (
    <div class="main-menu-backdrop landing-backdrop">
      {/* Фоновое изображение на весь экран + тематическое затемнение */}
      <div
        class="landing-bg-layer"
        style={{ backgroundImage: `url("${bgUrl}")` }}
        aria-hidden="true"
      />
      <div class="landing-bg-vignette" aria-hidden="true" />

      <div class="victory-card landing-card">
        {/* Верхняя панель: бейдж + версия + быстрые настройки */}
        <div class="landing-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span class="objective-card-badge">{GAME_CONFIG.landing.badge}</span>
            <span
              style={{
                fontFamily: "'Roboto Mono', monospace",
                fontSize: '11.5px',
                opacity: 0.78,
              }}
            >
              v{APP_VERSION}
            </span>
            <Show when={() => IS_DEBUG_MODE}>
              <span class="debug-mode-badge">DEBUG</span>
            </Show>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Show when={() => i18n.isEnabled}>
              <button
                type="button"
                class="pixel-log-chip"
                onClick={() => i18n.toggleLocale()}
              >
                <span>{() => (i18n.locale.value === 'ru' ? '🌐 RU' : '🌐 EN')}</span>
              </button>
            </Show>

            <button
              type="button"
              class="pixel-log-chip"
              title={isEn() ? 'Audio settings' : 'Настройки звука'}
              onClick={() => {
                sound.isAudioModalOpen.value = true
              }}
            >
              <span>{() => (sound.isMuted.value ? '🔇' : '🔊')}</span>
            </button>
          </div>
        </div>

        {/* Сегментированный переключатель вкладок */}
        <div class="pixel-segmented-row" role="tablist" style={{ display: 'flex' }}>
          <button
            type="button"
            role="tab"
            style={{ flex: '1 1 0' }}
            class={() => `pixel-segment-btn${activeTab.value === 'hero' ? ' active' : ''}`}
            onClick={() => {
              activeTab.value = 'hero'
            }}
          >
            {() => (isEn() ? 'Overview' : 'Обзор')}
          </button>

          <Show when={() => IS_LANDING_FEATURES_ENABLED}>
            <button
              type="button"
              role="tab"
              style={{ flex: '1 1 0' }}
              class={() => `pixel-segment-btn${activeTab.value === 'features' ? ' active' : ''}`}
              onClick={() => {
                activeTab.value = 'features'
              }}
            >
              {() => (isEn() ? 'Features' : 'Возможности')}
            </button>
          </Show>

          <button
            type="button"
            role="tab"
            style={{ flex: '1 1 0' }}
            class={() => `pixel-segment-btn${activeTab.value === 'sectors' ? ' active' : ''}`}
            onClick={() => {
              activeTab.value = 'sectors'
            }}
          >
            {() => (isEn() ? 'Sectors' : 'Локации')}
          </button>
        </div>

        {/* Контент активного таба */}
        <div class="pixel-tab-panel landing-tab-body">
          {/* Таб 1: Главный экран / описание из GAME_CONFIG.landing.description */}
          <Show when={() => activeTab.value === 'hero'}>
            <div style={{ display: 'grid', gap: '8px' }}>
              <h1>{() => getGameTitle(i18n.locale.value)}</h1>
              <p class="landing-desc">
                {() => i18n.text(GAME_CONFIG.landing.description)}
              </p>
            </div>
          </Show>

          {/* Таб 2: Сетка 2x2 ключевых возможностей из GAME_CONFIG.landing.features */}
          <Show when={() => IS_LANDING_FEATURES_ENABLED && activeTab.value === 'features'}>
            <div class="landing-features-grid">
              {GAME_CONFIG.landing.features.map((feat) => (
                <div class="victory-stat-cell landing-feature-cell">
                  <strong>{() => i18n.text(feat.title)}</strong>
                  <span>{() => i18n.text(feat.desc)}</span>
                </div>
              ))}
            </div>
          </Show>

          {/* Таб 3: Все сюжетные локации кампании */}
          <Show when={() => activeTab.value === 'sectors'}>
            <div class="landing-sectors-grid">
              {BUILT_IN_MISSIONS.map((mission, idx) => {
                const badge = String(idx + 1).padStart(2, '0')
                const getParts = () => parseMissionTitle(i18n.text(mission.title))
                const getFallbackDesc = () => i18n.text(mission.initialObjective)

                return (
                  <div class="victory-stat-cell landing-sector-cell">
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                      <kbd
                        class="pixel-kbd"
                        style={{ padding: '1px 6px', fontSize: '10.5px', marginTop: '1px' }}
                      >
                        {badge}
                      </kbd>
                      <strong>{() => getParts().main}</strong>
                    </div>
                    <span>{() => getParts().sub || getFallbackDesc()}</span>
                  </div>
                )
              })}
            </div>
          </Show>
        </div>

        {/* Быстрый выбор темы прямо с главной страницы (если включено в .env) */}
        <Show when={() => themeService.isEnabled}>
          <div class="landing-theme-row">
            <span style={{ fontSize: '12.5px', opacity: 0.85 }}>
              {() => i18n.t('about.system.theme')}
            </span>
            <select
              class="menu-select"
              style={{ height: '34px', lineHeight: '32px', fontSize: '12.5px' }}
              value={() => themeService.theme.value}
              onChange={(e: Event) => {
                const val = (e.currentTarget as HTMLSelectElement).value as UiThemeId
                themeService.setTheme(val)
              }}
            >
              {themeService.availableThemes.map((item) => (
                <option
                  value={item.id}
                  selected={() => themeService.theme.value === item.id}
                >
                  {() => i18n.t(item.labelKey)}
                </option>
              ))}
            </select>
          </div>
        </Show>

        {/* Главные кнопки действий */}
        <div class="menu-primary-row">
          <Link
            to="/play"
            class="menu-item-btn selected"
            style={{ textDecoration: 'none' }}
          >
            <span>
              {() =>
                getCompletedCount() > 0
                  ? isEn()
                    ? `Select Mission (${getCompletedCount()}/${BUILT_IN_MISSIONS.length})`
                    : `Выбор миссии (${getCompletedCount()}/${BUILT_IN_MISSIONS.length})`
                  : isEn()
                    ? 'Open Game Menu'
                    : 'Открыть меню игры'
              }
            </span>
          </Link>

          <Link
            to="/about"
            class="menu-item-btn"
            style={{ textDecoration: 'none' }}
          >
            <span>{() => i18n.t('menu.about')}</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

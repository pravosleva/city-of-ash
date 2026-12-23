import { Show, inject, useEngine } from '@pravosleva/reactive-engine/dom'
import { Link } from '@pravosleva/reactive-engine/router'
import { I18nService } from '../core/I18nService'
import { SoundService } from '../core/SoundService'
import { ThemeService } from '../core/ThemeService'
import { ProgressService } from '../core/ProgressService'
import { BUILT_IN_MISSIONS } from '../scenario/ScenarioEditorService'
import { APP_VERSION, IS_DEBUG_MODE, type UiThemeId } from '../core/storageVersion'
import { parseMissionTitle } from '~/scenario/missionTitle'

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

  const features = [
    {
      title: { ru: '⚡ Zero-VDOM Ядро', en: '⚡ Zero-VDOM Core' },
      desc: {
        ru: 'Точечные обновления DOM и 60 FPS WebGL-цикл на сигналах без лишних аллокаций.',
        en: 'Surgical DOM updates and a 60 FPS WebGL loop powered by signals with zero allocations.',
      },
    },
    {
      title: { ru: '🎬 Декларативные сцены', en: '🎬 Declarative Scenes' },
      desc: {
        ru: 'Кат-сцены, управление камерой, слоумо, смена погоды, дня/ночи и музыки из JSON.',
        en: 'Cutscenes, camera focus, slow-mo, weather, day/night cycles, and audio driven by JSON.',
      },
    },
    {
      title: { ru: '🎨 8 UI-скинов на лету', en: '🎨 8 Live UI Themes' },
      desc: {
        ru: 'Мгновенная смена стиля: от Pixel и GNOME до DOOM (1993), Quake III и GTA: SA.',
        en: 'Instant theme switching: from Pixel and GNOME to DOOM (1993), Quake III, and GTA: SA.',
      },
    },
    {
      title: { ru: '🛠 Кампания и редактор', en: '🛠 Campaign & Editor' },
      desc: {
        ru: 'Сюжетные локации (мегаполис, ферма, салун, экспресс, орбита) + конструктор уровней.',
        en: 'Story sectors (metropolis, farm, saloon, express, orbit) + visual level builder.',
      },
    },
  ] as const

  const sectors = [
    {
      badge: '01',
      name: { ru: 'НИИ «Сектор-7» и Мегаполис', en: 'Sector-7 Lab & Metropolis' },
      note: { ru: 'Ночные улицы, прорыв барьеров и титаны', en: 'Night avenues, barrier breaches & titans' },
    },
    {
      badge: '02',
      name: { ru: 'Заброшенная ферма и Салун', en: 'Abandoned Farm & Saloon' },
      note: { ru: 'Кукурузные поля, перестрелки и засады', en: 'Cornfields, shootouts & ambushes' },
    },
    {
      badge: '03',
      name: { ru: 'Бронепоезд и Орбита «Зенит»', en: 'Armored Train & Zenith Orbit' },
      note: { ru: 'Скоростной состав и финальный реактор', en: 'High-speed express & final reactor' },
    },
  ] as const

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
        {/* Верхняя панель: бейдж версии + быстрые настройки */}
        <div class="landing-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span class="objective-card-badge">REACTIVE 3D ENGINE</span>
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
        
                {/* Сегментированный переключатель вкладок (адаптируется под все 8 тем) */}
        <div class="pixel-segmented-row" role="tablist">
          <button
            type="button"
            role="tab"
            class={() => `pixel-segment-btn${activeTab.value === 'hero' ? ' active' : ''}`}
            onClick={() => {
              activeTab.value = 'hero'
            }}
          >
            {() => (isEn() ? 'Overview' : 'Обзор')}
          </button>

          <button
            type="button"
            role="tab"
            class={() => `pixel-segment-btn${activeTab.value === 'features' ? ' active' : ''}`}
            onClick={() => {
              activeTab.value = 'features'
            }}
          >
            {() => (isEn() ? 'Features' : 'Возможности')}
          </button>

          <button
            type="button"
            role="tab"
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
          {/* Таб 1: Главный экран / описание */}
          <Show when={() => activeTab.value === 'hero'}>
            <div style={{ display: 'grid', gap: '8px' }}>
              <h1 class="landing-title">
                {() =>
                  isEn()
                    ? 'Chronicles of Zenith: 3D Action & Scenario Engine'
                    : 'Хроники «Зенита»: 3D-экшен и движок сценариев'
                }
              </h1>
              <p class="landing-desc">
                {() =>
                  isEn()
                    ? 'First- and third-person WebGL shooter powered by @pravosleva/reactive-engine and Three.js. Play through the story campaign, switch retro & modern UI skins, or build your own levels.'
                    : 'Шутер от 1-го и 3-го лица на базе @pravosleva/reactive-engine и Three.js. Пройдите сюжетную кампанию, переключайте ретро и современные UI-темы или создавайте свои уровни.'
                }
              </p>
            </div>
          </Show>

          {/* Таб 2: Сетка 2x2 ключевых возможностей */}
          <Show when={() => activeTab.value === 'features'}>
            <div class="landing-features-grid">
              {features.map((feat) => (
                <div class="victory-stat-cell landing-feature-cell">
                  <strong>{() => (isEn() ? feat.title.en : feat.title.ru)}</strong>
                  <span>{() => (isEn() ? feat.desc.en : feat.desc.ru)}</span>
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

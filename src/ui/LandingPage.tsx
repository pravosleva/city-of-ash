import { Show, inject } from '@pravosleva/reactive-engine/dom'
import { Link } from '@pravosleva/reactive-engine/router'
import { I18nService } from '../core/I18nService'
import { SoundService } from '../core/SoundService'
import { ThemeService } from '../core/ThemeService'
import { ProgressService } from '../core/ProgressService'
import { BUILT_IN_MISSIONS } from '../scenario/ScenarioEditorService'
import { APP_VERSION, IS_DEBUG_MODE, type UiThemeId } from '../core/storageVersion'

export const LandingPage = () => {
  const i18n = inject(I18nService)
  const sound = inject(SoundService)
  const themeService = inject(ThemeService)
  const progress = inject(ProgressService)

  const isEn = () => i18n.isEnabled && i18n.locale.value === 'en'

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

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 35,
        display: 'grid',
        placeItems: 'center',
        padding: '14px 16px',
        overflowY: 'auto',
        background: 'rgba(10, 12, 16, 0.84)',
        backdropFilter: 'blur(16px)',
        pointerEvents: 'auto',
      }}
    >
      <div
        class="victory-card"
        style={{
          width: 'min(660px, 95vw)',
          display: 'grid',
          gridTemplateColumns: '1fr',
          gap: '14px',
          textAlign: 'left',
          margin: 'auto',
        }}
      >
        {/* Верхняя панель: бейдж версии + быстрые настройки */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span class="objective-card-badge">REACTIVE 3D ENGINE</span>
            <span
              style={{
                fontFamily: "'Roboto Mono', monospace",
                fontSize: '11.5px',
                opacity: 0.75,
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

        {/* Заголовок и описание витрины */}
        <div style={{ display: 'grid', gap: '6px' }}>
          <h1 style={{ fontSize: '26px', lineHeight: 1.2, margin: 0 }}>
            {() =>
              isEn()
                ? 'Chronicles of Zenith: 3D Action & Scenario Engine'
                : 'Хроники «Зенита»: 3D-экшен и движок сценариев'
            }
          </h1>
          <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.45, opacity: 0.85 }}>
            {() =>
              isEn()
                ? 'First- and third-person WebGL shooter powered by @pravosleva/reactive-engine and Three.js. Play through the story campaign, switch retro & modern UI skins, or build your own levels.'
                : 'Шутер от 1-го и 3-го лица на базе @pravosleva/reactive-engine и Three.js. Пройдите сюжетную кампанию, переключайте ретро и современные UI-темы или создавайте свои уровни.'
            }
          </p>
        </div>

        {/* Сетка 2x2 ключевых возможностей */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '8px',
          }}
        >
          {features.map((feat) => (
            <div
              class="victory-stat-cell"
              style={{
                alignItems: 'flex-start',
                textAlign: 'left',
                padding: '10px 12px',
                gap: '4px',
              }}
            >
              <strong style={{ fontSize: '13px' }}>
                {() => (isEn() ? feat.title.en : feat.title.ru)}
              </strong>
              <span style={{ fontSize: '12px', lineHeight: 1.38, opacity: 0.82 }}>
                {() => (isEn() ? feat.desc.en : feat.desc.ru)}
              </span>
            </div>
          ))}
        </div>

        {/* Быстрый выбор темы прямо с главной страницы (если включено в .env) */}
        <Show when={() => themeService.isEnabled}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              paddingTop: '2px',
            }}
          >
            <span style={{ fontSize: '12.5px', opacity: 0.8 }}>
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
                <option value={item.id}>
                  {() => i18n.t(item.labelKey)}
                </option>
              ))}
            </select>
          </div>
        </Show>

        {/* Главные кнопки действий */}
        <div class="menu-primary-row" style={{ marginTop: '4px' }}>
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

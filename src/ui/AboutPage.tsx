import { Show, inject, useEngine } from '@pravosleva/reactive-engine/dom'
import { Link } from '@pravosleva/reactive-engine/router'
import { MenuService } from '../core/MenuService'
import { APP_VERSION } from '../core/storageVersion'

type AboutTab = 'overview' | 'stack' | 'controls'

export const AboutPage = () => {
  const engine = useEngine()
  const menu = inject(MenuService)
  const activeTab = engine.signal<AboutTab>('overview')

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 40,
        display: 'grid',
        placeItems: 'center',
        padding: '12px 16px',
        overflowY: 'auto',
        background: 'rgba(15, 13, 12, 0.88)',
        backdropFilter: 'blur(18px)',
        pointerEvents: 'auto',
      }}
    >
      <div
        class="victory-card"
        style={{
          width: 'min(560px, 94vw)',
          display: 'grid',
          gridTemplateColumns: '1fr',
          gap: '12px',
          textAlign: 'left',
          margin: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span class="objective-card-badge">О ПРОЕКТЕ</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '3px 10px',
                borderRadius: '9999px',
                background: 'var(--md-surface-container)',
                border: '1px solid var(--md-outline-variant)',
                color: 'var(--md-on-surface-variant)',
                fontFamily: "'Roboto Mono', monospace",
                fontSize: '11px',
                fontWeight: '600',
              }}
            >
              v{APP_VERSION}
            </span>
          </div>

          <Link to="/" class="pixel-log-chip" style={{ textDecoration: 'none' }}>
            <span>В меню</span>
          </Link>
        </div>

        {/* <h2 style={{ margin: 0, fontSize: '20px' }}>
          {() => menu.config.value.title}
        </h2> */}

        {/* Сегментированный переключатель вкладок Material You */}
        <div class="pixel-segmented-row" role="tablist">
          <button
            type="button"
            role="tab"
            class={() => `pixel-segment-btn${activeTab.value === 'overview' ? ' active' : ''}`}
            onClick={() => {
              activeTab.value = 'overview'
            }}
          >
            Обзор
          </button>
          <button
            type="button"
            role="tab"
            class={() => `pixel-segment-btn${activeTab.value === 'stack' ? ' active' : ''}`}
            onClick={() => {
              activeTab.value = 'stack'
            }}
          >
            Архитектура
          </button>
          <button
            type="button"
            role="tab"
            class={() => `pixel-segment-btn${activeTab.value === 'controls' ? ' active' : ''}`}
            onClick={() => {
              activeTab.value = 'controls'
            }}
          >
            Управление
          </button>
        </div>

        {/* Контент активной вкладки */}
        <div class="pixel-tab-panel">
          <Show when={() => activeTab.value === 'overview'}>
            <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5, color: 'var(--md-on-surface)' }}>
              Интерактивный 3D-движок и сюжетный шутер от первого и третьего лица на базе{' '}
              <strong>@pravosleva/reactive-engine</strong> и <strong>Three.js</strong>. ИИ противников,
              смена погоды, музыка и события миссий управляются декларативными сценариями.
            </p>
          </Show>

          <Show when={() => activeTab.value === 'stack'}>
            <ul class="pixel-feature-list">
              <li class="pixel-feature-item">
                <span class="pixel-feature-dot" />
                <span>
                  <strong>Zero-VDOM JSX</strong> и DI-контейнер на{' '}
                  <code>@pravosleva/reactive-engine</code>
                </span>
              </li>
              <li class="pixel-feature-item">
                <span class="pixel-feature-dot" />
                <span>
                  <strong>Three.js</strong> с zero-allocation циклом симуляции и 2x радаром
                </span>
              </li>
              <li class="pixel-feature-item">
                <span class="pixel-feature-dot" />
                <span>
                  Встроенный <strong>hash-роутер</strong> и конструктор миссий с экспортом в JSON
                </span>
              </li>
            </ul>
          </Show>

          <Show when={() => activeTab.value === 'controls'}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '8px 18px',
              }}
            >
              <div class="pixel-key-row">
                <kbd class="pixel-kbd">WASD / Стик</kbd>
                <span>Движение</span>
              </div>
              <div class="pixel-key-row">
                <kbd class="pixel-kbd">ЛКМ / Огонь</kbd>
                <span>Стрельба</span>
              </div>
              <div class="pixel-key-row">
                <kbd class="pixel-kbd">E</kbd>
                <span>Терминалы / шлюзы</span>
              </div>
              <div class="pixel-key-row">
                <kbd class="pixel-kbd">V / H</kbd>
                <span>Камера / оружие</span>
              </div>
              <div class="pixel-key-row">
                <kbd class="pixel-kbd">Tab / J</kbd>
                <span>Текущая задача</span>
              </div>
              <div class="pixel-key-row">
                <kbd class="pixel-kbd">Esc</kbd>
                <span>Пауза</span>
              </div>
            </div>
          </Show>
        </div>

        <Link
          to="/"
          class="menu-item-btn selected"
          style={{
            textDecoration: 'none',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          Вернуться в главное меню
        </Link>
      </div>
    </div>
  )
}

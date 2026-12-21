import { inject } from '@pravosleva/reactive-engine/dom'
import { Link } from '@pravosleva/reactive-engine/router'
import { MenuService } from '../core/MenuService'
import { APP_VERSION } from '../core/storageVersion'

export const AboutPage = () => {
  const menu = inject(MenuService)

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 40,
        display: 'grid',
        placeItems: 'center',
        padding: '20px 16px',
        overflowY: 'auto',
        background: 'rgba(15, 13, 12, 0.88)',
        backdropFilter: 'blur(18px)',
        pointerEvents: 'auto',
      }}
    >
      <div
        class="victory-card"
        style={{
          width: 'min(640px, 94vw)',
          display: 'grid',
          gridTemplateColumns: '1fr',
          gap: '14px',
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
          <span class="objective-card-badge">О ПРОЕКТЕ • v{APP_VERSION}</span>
          <Link to="/" class="pixel-log-chip" style={{ textDecoration: 'none' }}>
            <span>В меню</span>
          </Link>
        </div>

        <h2 style={{ margin: 0, fontSize: '22px' }}>
          {() => menu.config.value.title}
        </h2>

        <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.55, color: 'var(--md-on-surface-variant)' }}>
          Интерактивный 3D-движок и сюжетный шутер от первого и третьего лица, построенный на базе
          реактивного графа сигналов <strong>@pravosleva/reactive-engine</strong> и рендерера{' '}
          <strong>Three.js</strong>. ИИ противников, смена погоды, музыкальные темы и триггеры
          миссий управляются декларативными сценариями.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '10px',
          }}
        >
          <div class="victory-stat-cell" style={{ textAlign: 'left', padding: '12px 14px' }}>
            <div class="victory-stat-label" style={{ marginBottom: '4px' }}>
              АРХИТЕКТУРА И СТЕК
            </div>
            <div style={{ fontSize: '13px', color: 'var(--md-on-surface)', lineHeight: 1.45 }}>
              Zero-VDOM JSX рендеринг, реактивный DI-контейнер сервисов, встроенный роутер{' '}
              <code>/router</code> и редактор миссий с экспортом в JSON.
            </div>
          </div>

          <div class="victory-stat-cell" style={{ textAlign: 'left', padding: '12px 14px' }}>
            <div class="victory-stat-label" style={{ marginBottom: '4px' }}>
              УПРАВЛЕНИЕ И КЛАВИШИ
            </div>
            <div style={{ fontSize: '13px', color: 'var(--md-on-surface)', lineHeight: 1.45 }}>
              <strong>WASD / Стики</strong> — движение • <strong>ЛКМ / Огонь</strong> — стрельба •{' '}
              <strong>[E]</strong> — терминалы • <strong>[V]</strong> — камера •{' '}
              <strong>[Tab / J]</strong> — цель миссии.
            </div>
          </div>
        </div>

        <Link
          to="/"
          class="menu-item-btn selected"
          style={{
            marginTop: '4px',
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

import { Show, inject, useEngine, domEffect } from '@pravosleva/reactive-engine/dom'
import { Link } from '@pravosleva/reactive-engine/router'
import { I18nService, renderRichText, type UiKey } from '../core/I18nService'
import { APP_VERSION } from '../core/storageVersion'

type AboutTab = 'overview' | 'stack' | 'controls'

export const AboutPage = () => {
  const engine = useEngine()
  const activeTab = engine.signal<AboutTab>('overview')
  const i18n = inject(I18nService)

  const RichText = (props: { textKey: UiKey }) => {
    let spanEl: HTMLSpanElement | null = null
    domEffect(() => {
      const text = i18n.t(props.textKey)
      if (spanEl) {
        spanEl.replaceChildren(...renderRichText(text))
      }
    })
    return (
      <span
        ref={(el: HTMLElement) => {
          spanEl = el as HTMLSpanElement
          spanEl.replaceChildren(...renderRichText(i18n.t(props.textKey)))
        }}
      />
    )
  }

  const controlRows: ReadonlyArray<{ keyId: UiKey; labelId: UiKey }> = [
    { keyId: 'about.controls.moveKey', labelId: 'about.controls.moveLabel' },
    { keyId: 'about.controls.fireKey', labelId: 'about.controls.fireLabel' },
    { keyId: 'about.controls.interactKey', labelId: 'about.controls.interactLabel' },
    { keyId: 'about.controls.cameraKey', labelId: 'about.controls.cameraLabel' },
    { keyId: 'about.controls.objectiveKey', labelId: 'about.controls.objectiveLabel' },
    { keyId: 'about.controls.pauseKey', labelId: 'about.controls.pauseLabel' },
  ]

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
            <span class="objective-card-badge">{() => i18n.t('about.badge')}</span>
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
            <Show when={() => i18n.isEnabled}>
              <button
                type="button"
                class="pixel-log-chip"
                onClick={() => i18n.toggleLocale()}
              >
                <span>{() => (i18n.locale.value === 'ru' ? '🌐 RU' : '🌐 EN')}</span>
              </button>
            </Show>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Link to="/" class="pixel-log-chip" style={{ textDecoration: 'none' }}>
              <span>{() => i18n.t('about.backMenu')}</span>
            </Link>
          </div>
        </div>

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
            {() => i18n.t('about.tab.overview')}
          </button>
          <button
            type="button"
            role="tab"
            class={() => `pixel-segment-btn${activeTab.value === 'stack' ? ' active' : ''}`}
            onClick={() => {
              activeTab.value = 'stack'
            }}
          >
            {() => i18n.t('about.tab.stack')}
          </button>
          <button
            type="button"
            role="tab"
            class={() => `pixel-segment-btn${activeTab.value === 'controls' ? ' active' : ''}`}
            onClick={() => {
              activeTab.value = 'controls'
            }}
          >
            {() => i18n.t('about.tab.controls')}
          </button>
        </div>

        {/* Контент активной вкладки */}
        <div class="pixel-tab-panel">
          <Show when={() => activeTab.value === 'overview'}>
            <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5, color: 'var(--md-on-surface)' }}>
              <RichText textKey="about.overview.text" />
            </p>
          </Show>

          <Show when={() => activeTab.value === 'stack'}>
            <ul class="pixel-feature-list">
              <li class="pixel-feature-item">
                <span class="pixel-feature-dot" />
                <RichText textKey="about.stack.item1" />
              </li>
              <li class="pixel-feature-item">
                <span class="pixel-feature-dot" />
                <RichText textKey="about.stack.item2" />
              </li>
              <li class="pixel-feature-item">
                <span class="pixel-feature-dot" />
                <RichText textKey="about.stack.item3" />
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
              {controlRows.map((row) => (
                <div class="pixel-key-row">
                  <kbd class="pixel-kbd">{() => i18n.t(row.keyId)}</kbd>
                  <span>{() => i18n.t(row.labelId)}</span>
                </div>
              ))}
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
          {() => i18n.t('about.backFull')}
        </Link>
      </div>
    </div>
  )
}

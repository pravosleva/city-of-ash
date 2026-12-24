import { Show, inject, useEngine, domEffect } from '@pravosleva/reactive-engine/dom'
import { Link } from '@pravosleva/reactive-engine/router'
import { I18nService, renderRichText, type UiKey } from '../core/I18nService'
import { APP_VERSION, ENGINE_VERSION, IS_DEBUG_MODE, UiThemeId } from '../core/storageVersion'
import { DebugLogService } from '../core/DebugLogService'
import { PwaService } from '../core/PwaService'
import { ThemeService } from '~/engine/core/ThemeService'

type AboutTab = 'overview' | 'stack' | 'controls' | 'system'

export const AboutPage = () => {
  const engine = useEngine()
  const activeTab = engine.signal<AboutTab>('overview')
  const i18n = inject(I18nService)
  const debugLog = inject(DebugLogService)
  const pwa = inject(PwaService)
  const themeService = inject(ThemeService)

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
    <div class="main-menu-backdrop about-backdrop">
      <div class="victory-card about-card">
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
            <Link to="/play" class="pixel-log-chip" style={{ textDecoration: 'none' }}>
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
          <button
            type="button"
            role="tab"
            class={() => `pixel-segment-btn${activeTab.value === 'system' ? ' active' : ''}`}
            onClick={() => {
              activeTab.value = 'system'
            }}
          >
            {() => i18n.t('about.tab.system')}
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

          <Show when={() => activeTab.value === 'system'}>
            <div
  style={{
    display: 'grid',
    gridColumn: '1 / -1',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '8px 16px',
    alignItems: 'center',
    fontSize: '12.5px',
  }}
>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--md-on-surface-variant)' }}>
                  {() => i18n.t('about.system.version')}
                </span>
                <code style={{ fontFamily: "'Roboto Mono', monospace" }}>v{APP_VERSION}</code>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    color:
                      'var(--md-on-surface-variant, var(--adw-fg-muted, var(--hig-label-secondary, rgba(255, 255, 255, 0.72))))',
                  }}
                >
                  {() => i18n.t('about.system.engineVersion')}
                </span>
                <span style={{ fontFamily: "'Roboto Mono', monospace", fontWeight: 700 }}>
                  v{ENGINE_VERSION}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--md-on-surface-variant)' }}>
                  {() => i18n.t('about.system.mode')}
                </span>
                <span
                  style={{
                    fontWeight: '700',
                    color: IS_DEBUG_MODE
                      ? 'var(--md-warning, var(--adw-warning, var(--w95-navy, #b45309)))'
                      : 'var(--md-success, var(--adw-success, #15803d))',
                  }}
                >
                  {() =>
                    IS_DEBUG_MODE
                      ? i18n.t('about.system.modeDebug')
                      : i18n.t('about.system.modeProd')
                  }
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--md-on-surface-variant)' }}>
                  {() => i18n.t('about.system.pwa')}
                </span>
                <span>
                  {() =>
                    pwa.isInstalled.value
                      ? i18n.t('about.system.pwaInstalled')
                      : i18n.t('about.system.pwaBrowser')
                  }
                </span>
              </div>

              <button
                type="button"
                class="pixel-log-chip"
                style={{ justifySelf: 'start', marginTop: '4px' }}
                onClick={() => {
                  debugLog.isModalOpen.value = true
                }}
              >
                <span>{() => i18n.t('about.system.openLogs')}</span>
                <span class="pixel-log-chip-count">{() => debugLog.entries.value.length}</span>
              </button>

              <Show when={() => themeService.isEnabled}>
                <div
                  style={{
                    gridColumn: '1 / -1',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    alignItems: 'center',
                    gap: '8px 16px',
                    paddingTop: '6px',
                    // borderTop: '1px solid rgba(128, 128, 128, 0.2)',
                  }}
                >
                  <span
                    style={{
                      color:
                        'var(--md-on-surface-variant, var(--adw-fg-muted, var(--hig-label-secondary, rgba(255, 255, 255, 0.72))))',
                    }}
                  >
                    {() => i18n.t('about.system.theme')}
                  </span>

                  <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                    <Show
                      when={() => themeService.availableThemes.length === 2}
                      fallback={
                        <select
                          class="menu-select"
                          style={{
                            height: '34px',
                            lineHeight: '30px',
                            fontSize: '12.5px',
                            width: '100%',
                            maxWidth: '240px',
                          }}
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
                      }
                    >
                      <div class="pixel-segmented-row" role="radiogroup">
                        {themeService.availableThemes.map((item) => (
                          <button
                            type="button"
                            role="radio"
                            class={() =>
                              `pixel-segment-btn${themeService.theme.value === item.id ? ' active' : ''}`
                            }
                            style={{ padding: '5px 11px', fontSize: '11.5px' }}
                            onClick={() => themeService.setTheme(item.id)}
                          >
                            {() => i18n.t(item.labelKey)}
                          </button>
                        ))}
                      </div>
                    </Show>
                  </div>
                </div>
              </Show>

            </div>
          </Show>
        </div>

        <div class="menu-primary-row" style={{ marginTop: '4px' }}>
          <Link
            to="/"
            class="menu-item-btn"
            style={{
              textDecoration: 'none',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <span>
              {() => (i18n.locale.value === 'en' ? '← Home' : '← На главную')}
            </span>
          </Link>

          <Link
            to="/play"
            class="menu-item-btn selected"
            style={{
              textDecoration: 'none',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <span>
              {() => (i18n.locale.value === 'en' ? 'Game Menu →' : 'В меню игры →')}
            </span>
          </Link>
        </div>

      </div>
    </div>
  )
}

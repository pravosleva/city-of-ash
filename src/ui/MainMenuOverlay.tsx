import { For, Show, inject } from '@pravosleva/reactive-engine/dom'
import { MenuService } from '../core/MenuService'
import { BUILT_IN_MISSIONS, ScenarioEditorService } from '../scenario/ScenarioEditorService'
import { SoundService } from '../core/SoundService'
import { ProgressService } from '../core/ProgressService'
import { InputService } from '~/core/InputService'
import { APP_VERSION } from '../core/storageVersion'

export const MainMenuOverlay = () => {
  const menu = inject(MenuService)
  const editor = inject(ScenarioEditorService)
  const sound = inject(SoundService)
  const progress = inject(ProgressService)
  const input = inject(InputService)

  return (
    <Show when={() => menu.screenMode.value === 'menu'}>
      <div class="main-menu-backdrop">
        <div class="main-menu-card">
          <div class="menu-badge">REACTIVE 3D ENGINE v3.1</div>
          <h1 style={{ color: () => menu.config.value.accentColor }}>
            {() => menu.config.value.title}
          </h1>
          <p class="menu-subtitle">{() => menu.config.value.subtitle}</p>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div class="menu-badge">REACTIVE 3D ENGINE v3.1</div>
            <button
              type="button"
              class="hud-btn secondary"
              style={{ padding: '4px 10px', fontSize: '12px' }}
              onClick={sound.toggleMute}
            >
              {() => (sound.isMuted.value ? '🔇' : '🔊')}
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              // background: '#0d1117',
              // border: '1px solid #30363d',
              // borderRadius: '8px',
              // padding: '8px 12px',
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
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              class={() => `hud-btn ${input.cameraMode.value === 'top-down' ? '' : 'secondary'}`}
              style={{ flex: 1 }}
              onClick={() => { input.cameraMode.value = 'top-down' }}
            >
              Вид сверху
            </button>
            <button
              type="button"
              class={() => `hud-btn ${input.cameraMode.value === 'fps' ? '' : 'secondary'}`}
              style={{ flex: 1 }}
              onClick={() => { input.cameraMode.value = 'fps' }}
            >
              Шутер (1-е лицо)
            </button>
          </div>


          {/* Селектор миссии перед стартом */}
          <label class="menu-mission-select-box">
            <span>Выберите миссию:</span>
            <select
              class="menu-mission-select"
              value={() => editor.draft.value.id}
              onChange={(e: Event) => {
                const nextId = (e.target as HTMLSelectElement).value
                editor.selectMissionById(nextId)
              }}
            >
              <optgroup label="Встроенные миссии">
                <For each={BUILT_IN_MISSIONS} keyFn={(m) => m.id}>
                  {(m) => {
                    const unlocked = () => progress.isUnlocked(m.id)
                    const done = () => progress.isCompleted(m.id)
                    return (
                      <option
                        value={m.id}
                        disabled={() => !unlocked()}
                        selected={editor.draft.value.id === m.id}
                      >
                        {() => `${done() ? '✅ ' : unlocked() ? '' : '🔒 '}${m.title}`}
                      </option>
                    )
                  }}
                </For>
              </optgroup>

              <Show when={() => editor.savedScenarios.value.length > 0}>
                <optgroup label="Мои сценарии (LocalStorage)">
                  <For each={editor.savedScenarios} keyFn={(entry) => entry.scenario.id}>
                    {(entry) => (
                      <option
                        value={entry.scenario.id}
                        selected={editor.draft.value.id === entry.scenario.id}
                      >
                        {entry.scenario.title} (
                        {new Date(entry.savedAt).toLocaleTimeString('ru-RU', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        )
                      </option>
                    )}
                  </For>
                </optgroup>
              </Show>
            </select>
          </label>

          {/* Кнопки меню с подсветкой выбранного стрелками пункта */}
          <div class="menu-actions">
            <button
              type="button"
              class={() => `menu-item-btn ${menu.menuCursor.value === 0 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.menuCursor.value = 0
              }}
              onClick={menu.startGame}
            >
              <span>{() => (menu.menuCursor.value === 0 ? '▶ ' : '')}Начать миссию</span>
            </button>

            {/* <button
              type="button"
              class={() => `menu-item-btn ${menu.menuCursor.value === 1 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.menuCursor.value = 1
              }}
              onClick={editor.toggleOpen}
            >
              <span>{() => (menu.menuCursor.value === 1 ? '▶ ' : '')}Конструктор сценариев</span>
            </button> */}
          </div>

          {/* Настройка внешнего вида главного меню */}
          <button
            type="button"
            class="menu-customize-toggle"
            onClick={() => {
              menu.isCustomizingMenu.value = !menu.isCustomizingMenu.value
            }}
          >
            {() => (menu.isCustomizingMenu.value ? '▲ Скрыть настройки меню' : '⚙ Настроить главное меню')}
          </button>

          <Show when={menu.isCustomizingMenu}>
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
          </Show>

          <div class="menu-hint">Навигация: [↑ / ↓] — выбор, [Enter] — подтвердить</div>
        </div>

        <div
          style={{
            position: 'fixed',
            right: '16px',
            bottom: '12px',
            fontSize: '12px',
            fontFamily: 'monospace',
            color: '#6e7681',
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        >
          v{APP_VERSION}
        </div>
      </div>
    </Show>
  )
}

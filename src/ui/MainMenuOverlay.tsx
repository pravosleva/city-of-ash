import { For, Show, inject } from '@pravosleva/reactive-engine/dom'
import { MenuService } from '../core/MenuService'
import { BUILT_IN_MISSIONS, ScenarioEditorService } from '../scenario/ScenarioEditorService'

export const MainMenuOverlay = () => {
  const menu = inject(MenuService)
  const editor = inject(ScenarioEditorService)

  return (
    <Show when={() => menu.screenMode.value === 'menu'}>
      <div class="main-menu-backdrop">
        <div class="main-menu-card">
          <div class="menu-badge">REACTIVE 3D ENGINE v3.1</div>
          <h1 style={{ color: () => menu.config.value.accentColor }}>
            {() => menu.config.value.title}
          </h1>
          <p class="menu-subtitle">{() => menu.config.value.subtitle}</p>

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
                  {(m) => (
                    <option value={m.id} selected={editor.draft.value.id === m.id}>
                      {m.title}
                    </option>
                  )}
                </For>
              </optgroup>

              <Show when={() => editor.savedScenarios.value.length > 0}>
                <optgroup label="Мои сценарии (LocalStorage)">
                  <For each={editor.savedScenarios} keyFn={(m) => m.id}>
                    {(m) => <option value={m.id}>{m.title}</option>}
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

            <button
              type="button"
              class={() => `menu-item-btn ${menu.menuCursor.value === 1 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.menuCursor.value = 1
              }}
              onClick={editor.toggleOpen}
            >
              <span>{() => (menu.menuCursor.value === 1 ? '▶ ' : '')}🛠 Конструктор сценариев</span>
            </button>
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
      </div>
    </Show>
  )
}

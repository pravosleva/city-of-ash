import { For, Show, inject } from '@pravosleva/reactive-engine/dom'
import { ScenarioEditorService } from '../scenario/ScenarioEditorService'
import { ScenarioService } from '../scenario/ScenarioService'

export const ScenarioEditorDrawer = () => {
  const editor = inject(ScenarioEditorService)
  const scenarios = inject(ScenarioService)

  const formatTimestamp = (ts: number | null): string => {
    if (!ts) return 'никогда'
    return new Date(ts).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  return (
    <Show when={editor.isOpen}>
      <aside class="editor-drawer">
        <div class="editor-header">
          <div>
            <h3>🛠 Конструктор сценариев</h3>
            <span class="editor-sub">
              Сработало триггеров: {() => scenarios.triggeredRuleIds.value.length}
            </span>
          </div>
          <button type="button" class="hud-btn secondary" onClick={editor.toggleOpen}>
            ✕ Закрыть
          </button>
        </div>

        {/* Статус текущего шаблона/черновика + кнопка возврата к оригиналу */}
        <div
          style={{
            padding: '8px 16px',
            background: '#0d1117',
            borderBottom: '1px solid #30363d',
            fontSize: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span style={{ color: () => (editor.isDraftModified.value ? '#fbbf24' : '#34d399') }}>
            {() =>
              editor.isDraftModified.value
                ? `● Черновик изменён (${formatTimestamp(editor.draftUpdatedAt.value)})`
                : '✔ Чистый встроенный шаблон'
            }
          </span>

          <Show when={editor.isDraftModified}>
            <button
              type="button"
              class="hud-btn secondary"
              style={{ padding: '3px 8px', fontSize: '11.5px' }}
              title="Отменить локальные правки и вернуть исходную версию миссии из кода"
              onClick={editor.resetCurrentToBuiltIn}
            >
              ↺ Вернуть оригинал
            </button>
          </Show>
        </div>

        {/* Переключатель Визуальный / JSON / Библиотека */}
        <div class="editor-tabs">
          <button
            type="button"
            class={() => `tab-btn ${editor.activeTab.value === 'visual' ? 'active' : ''}`}
            onClick={() => {
              editor.activeTab.value = 'visual'
            }}
          >
            Визуальный
          </button>
          <button
            type="button"
            class={() => `tab-btn ${editor.activeTab.value === 'json' ? 'active' : ''}`}
            onClick={() => {
              editor.activeTab.value = 'json'
            }}
          >
            JSON
          </button>
          <button
            type="button"
            class={() => `tab-btn ${editor.activeTab.value === 'library' ? 'active' : ''}`}
            onClick={() => {
              editor.activeTab.value = 'library'
            }}
          >
            Мои ({() => editor.savedScenarios.value.length})
          </button>
        </div>

        {/* Вкладка 1: Визуальный редактор */}
        <Show when={() => editor.activeTab.value === 'visual'}>
          <div class="editor-body">
            <label class="field-group">
              <span>Название миссии</span>
              <input
                type="text"
                value={() => editor.draft.value.title}
                onInput={(e: Event) => editor.updateTitle((e.target as HTMLInputElement).value)}
              />
            </label>

            <label class="field-group">
              <span>Стартовая цель</span>
              <input
                type="text"
                value={() => editor.draft.value.initialObjective}
                onInput={(e: Event) =>
                  editor.updateInitialObjective((e.target as HTMLInputElement).value)
                }
              />
            </label>

            <div class="coords-row" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <label>
                Ширина (X):{' '}
                <input
                  type="number"
                  min="6"
                  max="120"
                  step="2"
                  value={() => editor.draft.value.bounds?.width ?? 24}
                  onInput={(e: Event) =>
                    editor.updateBounds({ width: Math.max(6, Number((e.target as HTMLInputElement).value)) })
                  }
                />
              </label>
              <label>
                Длина (Z):{' '}
                <input
                  type="number"
                  min="6"
                  max="120"
                  step="2"
                  value={() => editor.draft.value.bounds?.depth ?? 28}
                  onInput={(e: Event) =>
                    editor.updateBounds({ depth: Math.max(6, Number((e.target as HTMLInputElement).value)) })
                  }
                />
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={() => editor.draft.value.bounds?.showBorder ?? true}
                  onChange={(e: Event) =>
                    editor.updateBounds({ showBorder: (e.target as HTMLInputElement).checked })
                  }
                />
                <span>Рамка границ</span>
              </label>
            </div>

            {/* Сущности на карте */}
            <div class="section-block">
              <div class="section-head">
                <strong>Сущности ({() => editor.draft.value.entities.length})</strong>
                <button type="button" class="hud-btn" onClick={editor.addEntity}>
                  + Враг
                </button>
              </div>

              <div class="items-list">
                <For each={() => editor.draft.value.entities} keyFn={(ent) => ent.id}>
                  {(ent) => (
                    <div class="editor-card-item">
                      <div class="item-row-top">
                        <code>{ent.id}</code>
                        <span class="badge-kind">{ent.kind}</span>
                        <Show when={() => ent.id !== 'player'}>
                          <button
                            type="button"
                            class="btn-del"
                            onClick={() => editor.removeEntity(ent.id)}
                          >
                            ✕
                          </button>
                        </Show>
                      </div>
                      <div class="coords-row">
                        <label>
                          X:{' '}
                          <input
                            type="number"
                            step="1"
                            value={ent.position.x}
                            onInput={(e: Event) =>
                              editor.updateEntityCoord(
                                ent.id,
                                'x',
                                Number((e.target as HTMLInputElement).value)
                              )
                            }
                          />
                        </label>
                        <label>
                          Z:{' '}
                          <input
                            type="number"
                            step="1"
                            value={ent.position.z}
                            onInput={(e: Event) =>
                              editor.updateEntityCoord(
                                ent.id,
                                'z',
                                Number((e.target as HTMLInputElement).value)
                              )
                            }
                          />
                        </label>
                      </div>
                      {/* <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={ent.solid ?? (ent.kind === 'door' || ent.kind === 'enemy')}
                          onChange={() => editor.toggleEntitySolid(ent.id)}
                        />
                        <span>Твёрдый</span>
                      </label> */}
                      <div class="coords-row" style={{ alignItems: 'center', marginTop: '4px' }}>
                        <select
                          style={{ background: '#161b22', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '6px', padding: '4px 6px', fontSize: '12px' }}
                          value={ent.collisionMode ?? (ent.kind === 'door' || ent.kind === 'enemy' ? 'solid' : 'passable')}
                          onChange={(e: Event) =>
                            editor.updateEntityCollision(
                              ent.id,
                              (e.target as HTMLSelectElement).value as 'solid' | 'slow' | 'passable'
                            )
                          }
                        >
                          <option value="solid">🧱 Непроходимый (solid)</option>
                          <option value="slow">🕸 Замедляет (slow)</option>
                          <option value="passable">👻 Проходимый (passable)</option>
                        </select>

                        <Show when={() => ent.collisionMode === 'slow'}>
                          <label>
                            Скорость:{' '}
                            <input
                              type="number"
                              step="0.05"
                              min="0.1"
                              max="1"
                              style={{ width: '56px' }}
                              value={ent.slowFactor ?? 0.35}
                              onInput={(e: Event) =>
                                editor.updateEntityCollision(
                                  ent.id,
                                  'slow',
                                  Number((e.target as HTMLInputElement).value)
                                )
                              }
                            />
                          </label>
                        </Show>
                      </div>

                    </div>
                  )}
                </For>
              </div>
            </div>

            {/* Правила и триггеры */}
            <div class="section-block">
              <div class="section-head">
                <strong>Триггеры ({() => editor.draft.value.rules.length})</strong>
                <button type="button" class="hud-btn" onClick={editor.addRule}>
                  + Правило
                </button>
              </div>

              <div class="items-list">
                <For each={() => editor.draft.value.rules} keyFn={(r) => r.id}>
                  {(rule) => (
                    <div class="editor-card-item">
                      <div class="item-row-top">
                        <strong>{rule.name ?? rule.id}</strong>
                        <button
                          type="button"
                          class="btn-del"
                          onClick={() => editor.removeRule(rule.id)}
                        >
                          ✕
                        </button>
                      </div>
                      <div class="rule-summary">
                        ЕСЛИ: {(rule.conditions ?? []).map((c) => `${c.source} ${c.operator} ${c.value}`).join(' И ')}
                      </div>
                      <div class="rule-summary">
                        ТО: {(rule.actions ?? []).map((a) => a.type).join(' → ')}
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </div>
          </div>
        </Show>

        {/* Вкладка 2: Прямое редактирование JSON */}
        <Show when={() => editor.activeTab.value === 'json'}>
          <div class="editor-body">
            <textarea
              class="json-textarea"
              value={editor.jsonText}
              onInput={(e: Event) => editor.onJsonEdit((e.target as HTMLTextAreaElement).value)}
            />
            <Show when={() => Boolean(editor.jsonError.value)}>
              <div class="json-error">⚠ {editor.jsonError}</div>
            </Show>
          </div>
        </Show>

        {/* Вкладка 3: Сохранённые в localStorage сценарии */}
        <Show when={() => editor.activeTab.value === 'library'}>
          <div class="editor-body">
            <div class="section-head">
              <strong>Библиотека в LocalStorage</strong>
              <button type="button" class="hud-btn secondary" onClick={editor.resetToDefault}>
                Сбросить шаблон
              </button>
            </div>

            <Show
              when={() => editor.savedScenarios.value.length > 0}
              fallback={
                <p style={{ color: '#8b949e', fontSize: '13px' }}>
                  Пока нет сохранённых сценариев. Нажмите «💾 Сохранить» внизу панели, чтобы добавить текущую миссию.
                </p>
              }
            >
              <div class="items-list">
                <For each={editor.savedScenarios} keyFn={(entry) => entry.scenario.id}>
                  {(entry) => (
                    <div class="editor-card-item">
                      <div class="item-row-top">
                        <strong>{entry.scenario.title}</strong>
                        <button
                          type="button"
                          class="btn-del"
                          onClick={() => editor.deleteFromLibrary(entry.scenario.id)}
                        >
                          ✕
                        </button>
                      </div>
                      <div class="rule-summary">
                        Записан: {formatTimestamp(entry.savedAt)}
                      </div>
                      <div class="rule-summary">
                        Сущностей: {entry.scenario.entities.length} • Триггеров: {entry.scenario.rules.length}
                      </div>
                      <button
                        type="button"
                        class="hud-btn"
                        style={{ marginTop: '4px' }}
                        onClick={() => editor.loadAndRunFromLibrary(entry.scenario.id)}
                      >
                        ▶ Загрузить и запустить
                      </button>
                    </div>
                  )}
                </For>

              </div>
            </Show>
          </div>
        </Show>

        <div class="editor-footer" style={{ display: 'grid', gap: '8px' }}>
          <Show when={() => Boolean(editor.saveNotice.value)}>
            <div style={{ color: '#10b981', fontSize: '12.5px', fontWeight: '600' }}>
              ✔ {editor.saveNotice}
            </div>
          </Show>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              class="hud-btn secondary"
              style={{ flex: '1' }}
              disabled={() => Boolean(editor.jsonError.value)}
              onClick={editor.saveCurrentToLibrary}
            >
              💾 Сохранить
            </button>
            <button
              type="button"
              class="hud-btn"
              style={{ flex: '2' }}
              disabled={() => Boolean(editor.jsonError.value)}
              onClick={editor.applyAndRun}
            >
              ▶ Запустить в 3D
            </button>
          </div>
        </div>
      </aside>
    </Show>
  )
}
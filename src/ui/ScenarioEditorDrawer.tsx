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

    const parseConditionValue = (
    source: string,
    raw: string
  ): string | number | boolean => {
    if (source === 'entity.isAlive') return raw === 'true'
    if (source === 'entity.hp') {
      const num = Number(raw)
      return Number.isNaN(num) ? 0 : num
    }
    if (raw === 'true') return true
    if (raw === 'false') return false
    return raw
  }

  const buildDefaultAction = (id: string, type: string): any => {
    const firstDoor = editor.draft.value.entities.find((e) => e.kind === 'door')
    switch (type) {
      case 'setObjective':
        return { id, type: 'setObjective', text: 'Новая цель миссии' }
      case 'showDialog':
        return { id, type: 'showDialog', speaker: 'Система', text: 'Сообщение...' }
      case 'clearDialog':
        return { id, type: 'clearDialog' }
      case 'wait':
        return { id, type: 'wait', ms: 1500 }
      case 'setEntityState':
        return {
          id,
          type: 'setEntityState',
          targetId: firstDoor?.id ?? 'center-shield',
          state: 'open',
        }
      case 'despawnEntity':
        return { id, type: 'despawnEntity', targetId: firstDoor?.id ?? '' }
      case 'completeMission':
        return { id, type: 'completeMission' }
      default:
        return { id, type: 'clearDialog' }
    }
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
                <button type="button" class="hud-btn secondary" onClick={editor.addTerminal}>
                  + Терминал
                </button>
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
                      <div class="coords-row" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'start', marginTop: '4px' }}>
                        <Show when={() => ent.id !== 'player'}>
                          <select
                            style={{ background: '#161b22', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '6px', padding: '4px 6px', fontSize: '12px' }}
                            value={ent.prefab ?? ''}
                            onChange={(e: Event) =>
                              editor.updateEntityPrefab(ent.id, (e.target as HTMLSelectElement).value)
                            }
                          >
                            <option value="">📦 Стандартный блок</option>
                            <option value="turret">🔫 Турель (turret)</option>
                            <option value="guard">🛡 Охранник (guard)</option>
                            <option value="hazard-bot">☢ Генератор AoE (hazard-bot)</option>
                            <option value="terminal">💻 Терминал (terminal)</option>
                          </select>
                        </Show>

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
                    <div class="editor-card-item" style={{ gap: '8px' }}>
                      {/* Заголовок правила и логика AND/OR */}
                      <div class="item-row-top">
                        <input
                          type="text"
                          style={{
                            flex: '1',
                            background: '#161b22',
                            color: '#f0f6fc',
                            border: '1px solid #30363d',
                            borderRadius: '6px',
                            padding: '4px 8px',
                            fontSize: '12.5px',
                            fontWeight: '600',
                          }}
                          value={rule.name ?? rule.id}
                          onInput={(e: Event) =>
                            editor.updateRuleMeta(rule.id, {
                              name: (e.target as HTMLInputElement).value,
                            })
                          }
                        />
                        <select
                          style={{
                            background: '#161b22',
                            color: '#38bdf8',
                            border: '1px solid #30363d',
                            borderRadius: '6px',
                            padding: '4px 6px',
                            fontSize: '11.5px',
                          }}
                          value={rule.logic ?? 'AND'}
                          onChange={(e: Event) =>
                            editor.updateRuleMeta(rule.id, {
                              logic: (e.target as HTMLSelectElement).value as 'AND' | 'OR',
                            })
                          }
                        >
                          <option value="AND">Все (И)</option>
                          <option value="OR">Любое (ИЛИ)</option>
                        </select>
                        <button
                          type="button"
                          class="btn-del"
                          onClick={() => editor.removeRule(rule.id)}
                        >
                          ✕
                        </button>
                      </div>

                      {/* Блок условий ЕСЛИ */}
                      <div style={{ display: 'grid', gap: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', color: '#8b949e' }}>
                          <span>ЕСЛИ (условия):</span>
                          <button
                            type="button"
                            class="hud-btn secondary"
                            style={{ padding: '2px 7px', fontSize: '11px' }}
                            onClick={() => editor.addConditionToRule(rule.id)}
                          >
                            + Условие
                          </button>
                        </div>

                        <For each={() => rule.conditions ?? []} keyFn={(c) => c.id}>
                          {(cond) => (
                            <div
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                flexWrap: 'wrap',
                                gap: '4px',
                                alignItems: 'center',
                                background: '#161b22',
                                padding: '6px',
                                borderRadius: '6px',
                                border: '1px solid #21262d',
                              }}
                            >
                              <select
                                style={{ background: '#0d1117', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 5px', fontSize: '11.5px' }}
                                value={cond.source}
                                onChange={(e: Event) => {
                                  const nextSource = (e.target as HTMLSelectElement).value as any
                                  const defaultEntity = editor.draft.value.entities[0]?.id ?? 'player'
                                  editor.updateCondition(rule.id, cond.id, {
                                    source: nextSource,
                                    targetId: nextSource.startsWith('entity.') ? (cond.targetId ?? defaultEntity) : undefined,
                                    value:
                                      nextSource === 'entity.isAlive'
                                        ? false
                                        : nextSource === 'entity.state'
                                          ? 'hacked'
                                          : nextSource === 'entity.hp'
                                            ? 0
                                            : 'reactor-core',
                                  })
                                }}
                              >
                                <option>entity.state</option>
                                <option>entity.isAlive</option>
                                <option>entity.hp</option>
                                <option value="playerZone">playerZone</option>
                                <option value="flag">flag</option>
                              </select>

                              <Show when={() => cond.source.startsWith('entity.')}>
                                <select
                                  style={{ background: '#0d1117', color: '#79c0ff', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 5px', fontSize: '11.5px' }}
                                  value={cond.targetId ?? ''}
                                  onChange={(e: Event) =>
                                    editor.updateCondition(rule.id, cond.id, {
                                      targetId: (e.target as HTMLSelectElement).value,
                                    })
                                  }
                                >
                                  <For each={() => editor.draft.value.entities} keyFn={(ent) => ent.id}>
                                    {(ent) => <option value={ent.id}>{ent.id}</option>}
                                  </For>
                                </select>
                              </Show>

                              <select
                                style={{ background: '#0d1117', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 5px', fontSize: '11.5px' }}
                                value={cond.operator}
                                onChange={(e: Event) =>
                                  editor.updateCondition(rule.id, cond.id, {
                                    operator: (e.target as HTMLSelectElement).value as any,
                                  })
                                }
                              >
                                <option value="eq">==</option>
                                <option value="neq">!=</option>
                                <option value="lt">&lt;</option>
                                <option value="lte">&lt;=</option>
                                <option value="gt">&gt;</option>
                                <option value="gte">&gt;=</option>
                              </select>

                              <input
                                type="text"
                                style={{ width: '84px', background: '#0d1117', color: '#a5d6ff', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 6px', fontSize: '11.5px' }}
                                value={String(cond.value)}
                                onInput={(e: Event) =>
                                  editor.updateCondition(rule.id, cond.id, {
                                    value: parseConditionValue(
                                      cond.source,
                                      (e.target as HTMLInputElement).value
                                    ),
                                  })
                                }
                              />

                              <button
                                type="button"
                                class="btn-del"
                                style={{ marginLeft: 'auto', fontSize: '11px' }}
                                onClick={() => editor.removeCondition(rule.id, cond.id)}
                              >
                                ✕
                              </button>
                            </div>
                          )}
                        </For>
                      </div>

                                            {/* Блок действий ТО */}
                      <div style={{ display: 'grid', gap: '6px', borderTop: '1px solid #21262d', paddingTop: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', color: '#8b949e' }}>
                          <span>ТО (действия):</span>
                          <button
                            type="button"
                            class="hud-btn secondary"
                            style={{ padding: '2px 7px', fontSize: '11px' }}
                            onClick={() => editor.addActionToRule(rule.id)}
                          >
                            + Действие
                          </button>
                        </div>

                        <For each={() => rule.actions ?? []} keyFn={(a) => a.id}>
                          {(act) => (
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '4px',
                                alignItems: 'center',
                                background: '#161b22',
                                padding: '6px',
                                borderRadius: '6px',
                                border: '1px solid #21262d',
                              }}
                            >
                              <select
                                style={{ background: '#0d1117', color: '#34d399', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 5px', fontSize: '11.5px' }}
                                value={act.type}
                                onChange={(e: Event) =>
                                  editor.replaceAction(
                                    rule.id,
                                    act.id,
                                    buildDefaultAction(act.id, (e.target as HTMLSelectElement).value)
                                  )
                                }
                              >
                                <option value="setEntityState">setEntityState</option>
                                <option value="setObjective">setObjective</option>
                                <option value="showDialog">showDialog</option>
                                <option value="clearDialog">clearDialog</option>
                                <option value="wait">wait</option>
                                <option value="despawnEntity">despawnEntity</option>
                                <option value="completeMission">completeMission</option>
                              </select>

                              <Show when={() => act.type === 'setEntityState'}>
                                <select
                                  style={{ background: '#0d1117', color: '#79c0ff', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 5px', fontSize: '11.5px' }}
                                  value={(act as any).targetId ?? ''}
                                  onChange={(e: Event) =>
                                    editor.replaceAction(rule.id, act.id, {
                                      ...(act as any),
                                      targetId: (e.target as HTMLSelectElement).value,
                                    })
                                  }
                                >
                                  <For each={() => editor.draft.value.entities} keyFn={(ent) => ent.id}>
                                    {(ent) => <option value={ent.id}>{ent.id}</option>}
                                  </For>
                                </select>
                                <input
                                  type="text"
                                  placeholder="state (open/hacked)"
                                  style={{ width: '74px', background: '#0d1117', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 6px', fontSize: '11.5px' }}
                                  value={(act as any).state ?? ''}
                                  onInput={(e: Event) =>
                                    editor.replaceAction(rule.id, act.id, {
                                      ...(act as any),
                                      state: (e.target as HTMLInputElement).value,
                                    })
                                  }
                                />
                              </Show>

                              <Show when={() => act.type === 'setObjective'}>
                                <input
                                  type="text"
                                  style={{ flex: '1', minWidth: '120px', background: '#0d1117', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 6px', fontSize: '11.5px' }}
                                  value={(act as any).text ?? ''}
                                  onInput={(e: Event) =>
                                    editor.replaceAction(rule.id, act.id, {
                                      ...(act as any),
                                      text: (e.target as HTMLInputElement).value,
                                    })
                                  }
                                />
                              </Show>

                              <Show when={() => act.type === 'showDialog'}>
                                <input
                                  type="text"
                                  placeholder="Спикер"
                                  style={{ width: '76px', background: '#0d1117', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 6px', fontSize: '11.5px' }}
                                  value={(act as any).speaker ?? ''}
                                  onInput={(e: Event) =>
                                    editor.replaceAction(rule.id, act.id, {
                                      ...(act as any),
                                      speaker: (e.target as HTMLInputElement).value,
                                    })
                                  }
                                />
                                <input
                                  type="text"
                                  placeholder="Текст диалога"
                                  style={{ flex: '1', minWidth: '110px', background: '#0d1117', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 6px', fontSize: '11.5px' }}
                                  value={(act as any).text ?? ''}
                                  onInput={(e: Event) =>
                                    editor.replaceAction(rule.id, act.id, {
                                      ...(act as any),
                                      text: (e.target as HTMLInputElement).value,
                                    })
                                  }
                                />
                              </Show>

                              <Show when={() => act.type === 'wait'}>
                                <input
                                  type="number"
                                  step="250"
                                  min="100"
                                  style={{ width: '72px', background: '#0d1117', color: '#f0f6fc', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 6px', fontSize: '11.5px' }}
                                  value={(act as any).ms ?? 1000}
                                  onInput={(e: Event) =>
                                    editor.replaceAction(rule.id, act.id, {
                                      ...(act as any),
                                      ms: Math.max(100, Number((e.target as HTMLInputElement).value)),
                                    })
                                  }
                                />
                                <span style={{ fontSize: '11px', color: '#8b949e' }}>мс</span>
                              </Show>

                              <Show when={() => act.type === 'despawnEntity'}>
                                <select
                                  style={{ background: '#0d1117', color: '#79c0ff', border: '1px solid #30363d', borderRadius: '4px', padding: '3px 5px', fontSize: '11.5px' }}
                                  value={(act as any).targetId ?? ''}
                                  onChange={(e: Event) =>
                                    editor.replaceAction(rule.id, act.id, {
                                      ...(act as any),
                                      targetId: (e.target as HTMLSelectElement).value,
                                    })
                                  }
                                >
                                  <For each={() => editor.draft.value.entities} keyFn={(ent) => ent.id}>
                                    {(ent) => <option value={ent.id}>{ent.id}</option>}
                                  </For>
                                </select>
                              </Show>

                              <button
                                type="button"
                                class="btn-del"
                                style={{ marginLeft: 'auto', fontSize: '11px' }}
                                onClick={() => editor.removeAction(rule.id, act.id)}
                              >
                                ✕
                              </button>
                            </div>
                          )}
                        </For>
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
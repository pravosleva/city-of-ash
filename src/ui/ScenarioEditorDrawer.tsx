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

  const getMapMetrics = () => {
    const b = editor.draft.value.bounds
    const zones =
      b?.walkableZones && b.walkableZones.length > 0
        ? b.walkableZones
        : [{ id: 'main', x: 0, z: 0, width: b?.width ?? 24, depth: b?.depth ?? 28, color: 0x131c2e }]

    let minX = -((b?.width ?? 24) * 0.5)
    let maxX = (b?.width ?? 24) * 0.5
    let minZ = -((b?.depth ?? 28) * 0.5)
    let maxZ = (b?.depth ?? 28) * 0.5

    for (const z of zones) {
      minX = Math.min(minX, z.x - z.width * 0.5)
      maxX = Math.max(maxX, z.x + z.width * 0.5)
      minZ = Math.min(minZ, z.z - z.depth * 0.5)
      maxZ = Math.max(maxZ, z.z + z.depth * 0.5)
    }

    const pad = 2
    minX -= pad
    maxX += pad
    minZ -= pad
    maxZ += pad

    return {
      zones,
      minX,
      minZ,
      spanX: Math.max(1, maxX - minX),
      spanZ: Math.max(1, maxZ - minZ),
    }
  }

  const handleMapClick = (e: MouseEvent) => {
    const selectedId = editor.selectedEntityId.value
    if (!selectedId) return

    const container = e.currentTarget as HTMLElement
    const rect = container.getBoundingClientRect()
    if (!rect.width || !rect.height) return

    const { minX, minZ, spanX, spanZ } = getMapMetrics()
    const relX = (e.clientX - rect.left) / rect.width
    const relZ = (e.clientY - rect.top) / rect.height

    const worldX = Math.round((minX + relX * spanX) * 2) / 2
    const worldZ = Math.round((minZ + relZ * spanZ) * 2) / 2

    editor.updateEntityCoord(selectedId, 'x', worldX)
    editor.updateEntityCoord(selectedId, 'z', worldZ)
  }

  const getEntityDotColor = (ent: {
    kind: string
    prefab?: string
    id: string
    meta?: Record<string, unknown>
  }): string => {
    if (ent.id === 'player' || ent.kind === 'player') return '#38bdf8'
    if (ent.prefab === 'terminal') return '#06b6d4'
    if (ent.prefab === 'pickup') {
      const pt = String(ent.meta?.pickupType ?? '')
      if (pt === 'ammo-blaster') return '#38bdf8'
      if (pt === 'ammo-plasma') return '#a855f7'
      if (pt === 'overdrive') return '#fbbf24'
      return '#10b981'
    }
    if (ent.kind === 'enemy') return '#f43f5e'
    if (ent.kind === 'door') return '#a855f7'
    if (ent.kind === 'trigger') return '#10b981'
    if (ent.prefab === 'skyscraper') return '#64748b'
    return '#94a3b8'
  }

  let mapContainerEl: HTMLElement | null = null
  let draggingEntityId: string | null = null

  const applyClientPositionToEntity = (entityId: string, clientX: number, clientY: number) => {
    if (!mapContainerEl) return
    const rect = mapContainerEl.getBoundingClientRect()
    if (!rect.width || !rect.height) return

    const { minX, minZ, spanX, spanZ } = getMapMetrics()
    const relX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const relZ = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))

    const worldX = Math.round((minX + relX * spanX) * 2) / 2
    const worldZ = Math.round((minZ + relZ * spanZ) * 2) / 2

    editor.updateEntityCoord(entityId, 'x', worldX)
    editor.updateEntityCoord(entityId, 'z', worldZ)
  }

  const onWindowMouseMove = (e: MouseEvent) => {
    if (!draggingEntityId) return
    e.preventDefault()
    applyClientPositionToEntity(draggingEntityId, e.clientX, e.clientY)
  }

  const stopDragging = () => {
    if (!draggingEntityId) return
    draggingEntityId = null
    window.removeEventListener('mousemove', onWindowMouseMove)
    window.removeEventListener('mouseup', stopDragging)
  }

  const startDragging = (entityId: string, container: HTMLElement | null, clientX: number, clientY: number) => {
    if (!container) return
    editor.selectedEntityId.value = entityId
    mapContainerEl = container
    draggingEntityId = entityId
    applyClientPositionToEntity(entityId, clientX, clientY)

    window.addEventListener('mousemove', onWindowMouseMove)
    window.addEventListener('mouseup', stopDragging)
  }

  const findNearestEntityAtClientPos = (
    container: HTMLElement,
    clientX: number,
    clientY: number
  ): string | null => {
    const rect = container.getBoundingClientRect()
    if (!rect.width || !rect.height) return null

    const { minX, minZ, spanX, spanZ } = getMapMetrics()
    const relX = (clientX - rect.left) / rect.width
    const relZ = (clientY - rect.top) / rect.height
    const worldX = minX + relX * spanX
    const worldZ = minZ + relZ * spanZ

    let nearestId: string | null = null
    let bestDist = 2.2 // радиус захвата в мировых единицах

    for (const ent of editor.draft.value.entities) {
      const dist = Math.hypot(ent.position.x - worldX, ent.position.z - worldZ)
      if (bestDist > dist) {
        bestDist = dist
        nearestId = ent.id
      }
    }

    return nearestId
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
            {/* Интерактивная 2D-схема арены (вид сверху) */}
            <div
              style={{
                flexShrink: '0',
                background: '#0d1117',
                border: '1px solid #30363d',
                borderRadius: '8px',
                padding: '10px',
                display: 'grid',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px' }}>
                <strong style={{ color: '#c9d1d9' }}>🗺 Схема арены (вид сверху)</strong>
                <span style={{ color: '#8b949e' }}>
                  {() =>
                    editor.selectedEntityId.value
                      ? `Выбран: ${editor.selectedEntityId.value}`
                      : 'Кликните объект'
                  }
                </span>
              </div>

              {/* Контейнер 2D-схемы */}
              <div
                ref={(el: HTMLElement) => {
                  if (!el || el.dataset.dndBound) return
                  el.dataset.dndBound = '1'
                  mapContainerEl = el

                  el.addEventListener('mousedown', (e: MouseEvent) => {
                    if (e.button !== 0) return

                    const targetEl = (e.target as HTMLElement)?.closest('[data-entity-id]') as HTMLElement | null
                    const clickedId =
                      targetEl?.dataset.entityId ??
                      findNearestEntityAtClientPos(el, e.clientX, e.clientY)

                    // Если кликнули по объекту (или рядом с ним) — выбираем его, иначе двигаем уже выбранный
                    const targetEntityId = clickedId ?? editor.selectedEntityId.value
                    if (!targetEntityId) return

                    e.preventDefault()
                    e.stopPropagation()
                    startDragging(targetEntityId, el, e.clientX, e.clientY)
                  })
                }}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '200px',
                  background: '#080c12',
                  borderRadius: '6px',
                  border: '1px solid #21262d',
                  overflow: 'hidden',
                  userSelect: 'none',
                  cursor: () => (editor.selectedEntityId.value ? 'grab' : 'default'),
                }}
              >
                {/* Платформы и мосты (walkableZones) */}
                <For each={() => getMapMetrics().zones} keyFn={(z) => z.id}>
                  {(z) => (
                    <div
                      style={{
                        position: 'absolute',
                        left: () => {
                          const { minX, spanX } = getMapMetrics()
                          return `${((z.x - z.width * 0.5 - minX) / spanX) * 100}%`
                        },
                        top: () => {
                          const { minZ, spanZ } = getMapMetrics()
                          return `${((z.z - z.depth * 0.5 - minZ) / spanZ) * 100}%`
                        },
                        width: () => `${(z.width / getMapMetrics().spanX) * 100}%`,
                        height: () => `${(z.depth / getMapMetrics().spanZ) * 100}%`,
                        background: '#162033',
                        border: '1px solid rgba(56, 189, 248, 0.35)',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                </For>

                {/* Все сущности сценария */}
                <For each={() => editor.draft.value.entities} keyFn={(ent) => ent.id}>
                  {(ent) => {
                    const id = ent.id
                    const color = getEntityDotColor(ent)
                    const w = ent.size?.x ?? 1
                    const d = ent.size?.z ?? 1

                    const getLiveEntity = () =>
                      editor.draft.value.entities.find((item) => item.id === id) ?? ent

                    return (
                      <div
                        style={{
                          position: 'absolute',
                          left: () => {
                            const { minX, spanX } = getMapMetrics()
                            return `${((getLiveEntity().position.x - minX) / spanX) * 100}%`
                          },
                          top: () => {
                            const { minZ, spanZ } = getMapMetrics()
                            return `${((getLiveEntity().position.z - minZ) / spanZ) * 100}%`
                          },
                          width: () => `${Math.max(4, (w / getMapMetrics().spanX) * 100)}%`,
                          height: () => `${Math.max(4, (d / getMapMetrics().spanZ) * 100)}%`,
                          transform: 'translate(-50%, -50%)',
                          background: color,
                          opacity: ent.kind === 'trigger' ? '0.45' : '0.95',
                          borderRadius: '3px',
                          border: () =>
                            editor.selectedEntityId.value === id
                              ? '2px solid #fbbf24'
                              : '1px solid #ffffff',
                          boxShadow: () =>
                            editor.selectedEntityId.value === id
                              ? '0 0 0 3px rgba(251, 191, 36, 0.35)'
                              : 'none',
                          zIndex: () => (editor.selectedEntityId.value === id ? '5' : '2'),
                          cursor: 'grab',
                        }}
                        title={() => {
                          const live = getLiveEntity()
                          return `${id} (${live.position.x}, ${live.position.z})`
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            left: '50%',
                            bottom: '100%',
                            transform: 'translateX(-50%)',
                            marginBottom: '2px',
                            fontSize: '9.5px',
                            lineHeight: '1',
                            whiteSpace: 'nowrap',
                            color: () =>
                              editor.selectedEntityId.value === ent.id ? '#fbbf24' : '#cbd5e1',
                            fontWeight: () =>
                              editor.selectedEntityId.value === ent.id ? '700' : '500',
                            textShadow: '0 1px 2px #000',
                            pointerEvents: 'none',
                          }}
                        >
                          {ent.id}
                        </span>
                      </div>
                    )
                  }}
                </For>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#8b949e', flexWrap: 'wrap', gap: '6px' }}>
                <span>🔵 Игрок • 🔴 Враг • 💠 Терминал • 🟣 Щит</span>
                <span>Перетаскивайте объекты мышью</span>
              </div>
            </div>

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

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '12.5px',
                color: '#c9d1d9',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={() => editor.draft.value.showRadar !== false}
                onChange={(e: Event) =>
                  editor.updateShowRadar((e.target as HTMLInputElement).checked)
                }
              />
              <span>Показывать тактический радар в HUD</span>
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
                            <div class="section-head" style={{ flexWrap: 'wrap', gap: '6px' }}>
                <strong>Сущности ({() => editor.draft.value.entities.length})</strong>
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    class="hud-btn secondary"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    onClick={() => editor.addPickup('medkit')}
                  >
                    + Аптечка
                  </button>
                  <button
                    type="button"
                    class="hud-btn secondary"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    onClick={() => editor.addPickup('overdrive')}
                  >
                    + Буст
                  </button>
                  <button
                    type="button"
                    class="hud-btn secondary"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    onClick={() => editor.addPickup('ammo-blaster')}
                  >
                    + Патроны
                  </button>
                  <button
                    type="button"
                    class="hud-btn secondary"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    onClick={() => editor.addPickup('ammo-plasma')}
                  >
                    + Плазма
                  </button>
                  <button
                    type="button"
                    class="hud-btn secondary"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    onClick={editor.addTerminal}
                  >
                    + Терминал
                  </button>
                  <button
                    type="button"
                    class="hud-btn"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    onClick={editor.addEntity}
                  >
                    + Враг
                  </button>
                  <button
                    type="button"
                    class="hud-btn secondary"
                    style={{ padding: '4px 7px', fontSize: '11px' }}
                    onClick={editor.addSkyscraper}
                  >
                    + Небоскрёб
                  </button>
                </div>
              </div>

              <div class="items-list">
                <For each={() => editor.draft.value.entities} keyFn={(ent) => ent.id}>
                  {(ent) => {
                    const getLiveEntity = () =>
                      editor.draft.value.entities.find((item) => item.id === ent.id) ?? ent

                    return (
                      <div
                        class="editor-card-item"
                        style={{
                          borderColor: () =>
                            editor.selectedEntityId.value === ent.id ? '#fbbf24' : '#30363d',
                        }}
                        onClick={() => {
                          editor.selectedEntityId.value = ent.id
                        }}
                      >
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
                              step="0.5"
                              value={() => getLiveEntity().position.x}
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
                              step="0.5"
                              value={() => getLiveEntity().position.z}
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
                              <option value="pickup">💊 Бонус (pickup)</option>
                              <option value="skyscraper">🏙 Небоскрёб (skyscraper)</option>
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
                  }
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
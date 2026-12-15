import { For, Show, inject, onCleanup } from '@pravosleva/reactive-engine/dom'
import { useEngine } from '@pravosleva/reactive-engine/dom'
import { WorldService } from '../core/WorldService'
import { ThreeRenderService } from '../render/ThreeRenderService'

export const DebugOverlay = () => {
  const engine = useEngine()
  const world = inject(WorldService)
  const render = inject(ThreeRenderService)
  const tick = engine.signal(0)

  const timer = window.setInterval(() => {
    tick.value += 1
  }, 100)
  onCleanup(() => clearInterval(timer))

  return (
    <div
      style={{
        pointerEvents: 'auto',
        position: 'fixed',
        left: '20px',
        bottom: '20px',
        background: 'rgba(13, 17, 23, 0.9)',
        border: '1px solid #30363d',
        borderRadius: '8px',
        padding: '10px 14px',
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#8b949e',
        zIndex: 20,
        display: 'grid',
        gap: '4px',
      }}
    >
      <div style={{ color: '#38bdf8', fontWeight: '700' }}>
        🔍 3D Render Diagnostics
      </div>
      <div>
        Renderer: <strong style={{ color: '#f0f6fc' }}>{render.debugStatus}</strong>
      </div>
      <div>
        Entities in World ({() => world.entityIds.value.length}):
      </div>
      <Show
        when={() => world.entityIds.value.length > 0}
        fallback={<div style={{ color: '#f85149' }}>⚠ Мир пуст (0 сущностей)</div>}
      >
        <For each={world.entityIds} keyFn={(id) => id}>
          {(id) => {
            const ent = world.getEntity(id)
            return (
              <div style={{ color: '#c9d1d9', paddingLeft: '8px' }}>
                • {id} [{ent?.kind}] hp:{() => ent?.hp.value ?? 0} pos:(
                {() => {
                  void tick.value
                  return ent?.pos.x.toFixed(1) ?? '0.0'
                }}
                ,{' '}
                {() => {
                  void tick.value
                  return ent?.pos.z.toFixed(1) ?? '0.0'
                }}
                )
              </div>
            )
          }}
        </For>
      </Show>
    </div>
  )
}

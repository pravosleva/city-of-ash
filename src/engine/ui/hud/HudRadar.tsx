import { Show, inject, onCleanup } from '@pravosleva/reactive-engine/dom'
import { LoopService } from '~/engine/core/LoopService'
import { WorldService } from '~/engine/core/WorldService'
import { MenuService } from '~/engine/core/MenuService'
import { InputService } from '~/engine/core/InputService'
import { I18nService } from '~/engine/core/I18nService'
import { ScenarioService } from '~/engine/scenario/ScenarioService'

export const HudRadar = () => {
  const loop = inject(LoopService)
  const world = inject(WorldService)
  const menu = inject(MenuService)
  const input = inject(InputService)
  const scenarios = inject(ScenarioService)
  const i18n = inject(I18nService)
  const isEn = () => i18n.isEnabled && i18n.locale.value === 'en'

  let radarCanvas: HTMLCanvasElement | null = null

  const isRadarVisible = () =>
    menu.screenMode.value === 'playing' &&
    !scenarios.isCutscene.value &&
    scenarios.activeScenario.value?.showRadar !== false

  const drawRadarFrame = () => {
    if (!radarCanvas || !isRadarVisible()) return
    if (menu.screenMode.value !== 'playing') return

    const ctx = radarCanvas.getContext('2d')
    if (!ctx) return

    const size = radarCanvas.width
    const half = size * 0.5
    ctx.clearRect(0, 0, size, size)

    const b = world.bounds.value
    const zones =
      b.walkableZones && b.walkableZones.length > 0
        ? b.walkableZones
        : [{ id: 'main', x: 0, z: 0, width: b.width, depth: b.depth }]

    let maxExtent = Math.max(b.width, b.depth) * 0.5
    for (const z of zones) {
      maxExtent = Math.max(
        maxExtent,
        Math.abs(z.x) + z.width * 0.5,
        Math.abs(z.z) + z.depth * 0.5
      )
    }
    const scale = (half - 14) / Math.max(1, maxExtent)

    const toRadarX = (wx: number) => half + wx * scale
    const toRadarY = (wz: number) => half + wz * scale

    ctx.save()
    ctx.beginPath()
    ctx.arc(half, half, half - 2, 0, Math.PI * 2)
    ctx.clip()

    ctx.fillStyle = 'rgba(8, 13, 22, 0.88)'
    ctx.fillRect(0, 0, size, size)

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)'
    ctx.lineWidth = 1
    for (const r of [0.33, 0.66, 1]) {
      ctx.beginPath()
      ctx.arc(half, half, (half - 4) * r, 0, Math.PI * 2)
      ctx.stroke()
    }

    for (const z of zones) {
      const rx = toRadarX(z.x - z.width * 0.5)
      const ry = toRadarY(z.z - z.depth * 0.5)
      const rw = z.width * scale
      const rd = z.depth * scale

      ctx.fillStyle = 'rgba(30, 41, 59, 0.85)'
      ctx.fillRect(rx, ry, rw, rd)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)'
      ctx.strokeRect(rx, ry, rw, rd)
    }

    for (const ent of world.getAllEntities()) {
      if (ent.id === 'player' || !ent.isActive.value) continue
      if (ent.kind !== 'door' && !ent.isAlive.value) continue

      const ex = toRadarX(ent.pos.x)
      const ey = toRadarY(ent.pos.z)

      if (ent.kind === 'enemy') {
        ctx.fillStyle = '#f43f5e'
        ctx.beginPath()
        ctx.arc(ex, ey, 3.6, 0, Math.PI * 2)
        ctx.fill()
      } else if (ent.kind === 'door') {
        if (ent.state.value === 'open') continue
        if (ent.meta.hackable) {
          ctx.fillStyle = ent.state.value === 'hacked' ? '#10b981' : '#06b6d4'
          ctx.fillRect(ex - 3.5, ey - 3.5, 7, 7)
        } else {
          ctx.fillStyle = '#a855f7'
          const dw = Math.max(4, ent.size.x * scale)
          const dd = Math.max(2.5, ent.size.z * scale)
          ctx.fillRect(ex - dw * 0.5, ey - dd * 0.5, dw, dd)
        }
      } else if (ent.kind === 'trigger' && ent.meta.pickupType) {
        const pt = String(ent.meta.pickupType)
        ctx.fillStyle =
          pt === 'medkit'
            ? '#10b981'
            : pt === 'ammo-blaster'
              ? '#38bdf8'
              : pt === 'ammo-plasma'
                ? '#a855f7'
                : '#fbbf24'
        ctx.beginPath()
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const player = world.getEntity('player')
    if (player && player.isAlive.value) {
      const px = toRadarX(player.pos.x)
      const py = toRadarY(player.pos.z)

      const look =
        input.cameraMode.value === 'fps'
          ? input.getLookDirXZ()
          : { x: 0, z: -1 }
      const angle = Math.atan2(look.z, look.x)

      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)'
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.arc(px, py, 22, angle - 0.48, angle + 0.48)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(px, py, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }

    ctx.restore()
  }

  const unhookRadar = loop.onFrame(() => {
    drawRadarFrame()
  })
  onCleanup(unhookRadar)

  return (
    <Show when={isRadarVisible}>
      <div class="hud-radar-corner">
        <canvas
          width={164}
          height={164}
          ref={(el: HTMLElement) => {
            radarCanvas = el as HTMLCanvasElement
            drawRadarFrame()
          }}
        />
        <div class="hud-radar-legend">
          <span>{() => (isEn() ? '● Enemy' : '● Враг')}</span>
          <span>{() => (isEn() ? '■ Terminal' : '■ Терминал')}</span>
          <span>{() => (isEn() ? '● Pickup' : '● Бонус')}</span>
        </div>
      </div>
    </Show>
  )
}

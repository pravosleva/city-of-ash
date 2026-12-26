import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { InputService } from './InputService'
import { WorldService } from './WorldService'
import { ScenarioService } from '../scenario/ScenarioService'

export type FrameHook = (dt: number, elapsed: number) => void

export class LoopService extends BaseREServiceEnhanced {
  private readonly world = this.engine.inject(WorldService)
  private readonly input = this.engine.inject(InputService)
  private readonly scenarios = this.engine.inject(ScenarioService)

  public readonly isPaused = this.engine.signal(false)
  public readonly fps = this.engine.signal(60)

  private rafId: number | null = null
  private lastTime = 0
  private elapsed = 0
  private framesSinceFpsUpdate = 0
  private lastFpsTime = 0
  private readonly frameHooks = new Set<FrameHook>()

  public onFrame(hook: FrameHook): () => void {
    this.frameHooks.add(hook)
    return () => this.frameHooks.delete(hook)
  }

  public readonly timeScale = this.engine.signal<number>(1)
  private timeScaleTimer: ReturnType<typeof setTimeout> | null = null

  public start(): void {
    if (this.rafId != null) return
    this.lastTime = performance.now()
    this.lastFpsTime = this.lastTime

    const tick = (now: number) => {
      this.rafId = requestAnimationFrame(tick)

      const rawDt = (now - this.lastTime) / 1000
      this.lastTime = now
      const effectiveScale = this.timeScale.value * this.scenarios.timeScaleOverride.value
      const dt = Math.min(rawDt, 0.05) * effectiveScale

      this.framesSinceFpsUpdate++
      if (now - this.lastFpsTime >= 500) {
        this.fps.value = Math.round((this.framesSinceFpsUpdate * 1000) / (now - this.lastFpsTime))
        this.framesSinceFpsUpdate = 0
        this.lastFpsTime = now
      }

      if (this.isPaused.value) return
      this.elapsed += dt

      // 0. Обратный отсчёт времени на уровень
      const timeLeft = this.scenarios.remainingTimeSec.value
      if (!this.scenarios.isMissionCompleted.value && !this.scenarios.isTimeExpired.value) {
        this.scenarios.missionElapsedSec.value += dt
      }
      if (timeLeft !== null && !this.scenarios.isMissionCompleted.value) {
        const nextTime = Math.max(0, timeLeft - dt)
        this.scenarios.remainingTimeSec.value = nextTime
        if (nextTime === 0 && !this.scenarios.isTimeExpired.value) {
          this.scenarios.isTimeExpired.value = true
          this.scenarios.activeDefeatScreen.value = {
            title: '⏰ Время вышло!',
            message: 'Защитный контур реактора заблокировал сектор до завершения взлома.',
            ...(this.scenarios.activeDefeatScreen.value ?? {}),
          }
          this.isPaused.value = true
        }
      }

      // 1. Движение игрока (во время кат-сцены управление блокируется)
      const player = this.world.getEntity('player')
      if (player && this.scenarios.isCutscene.value && player.state.value !== 'idle') player.state.value = 'idle'
      if (player && player.isAlive.value && !this.scenarios.isCutscene.value) {
        const rawMove = this.input.getMoveAxis()
        const isMoving = rawMove.x !== 0 || rawMove.z !== 0
        const nextState = isMoving ? 'run' : 'idle'
        if (player.state.value !== nextState) {
          player.state.value = nextState
        }

        const playerRadius = 0.45

        // 1. Вычисляем замедление, если игрок пересекает зону 'slow'
        let speedMultiplier = 1
        for (const other of this.world.getAllEntities()) {
          if (other.id === 'player' || !other.isActive.value || !other.isAlive.value) continue
          if (other.collisionMode.value !== 'slow') continue

          const halfX = other.size.x * 0.5 + playerRadius
          const halfZ = other.size.z * 0.5 + playerRadius
          if (
            halfX > Math.abs(player.pos.x - other.pos.x) &&
            halfZ > Math.abs(player.pos.z - other.pos.z)
          ) {
            speedMultiplier = Math.min(speedMultiplier, other.slowFactor.value)
          }
        }

        let moveX = rawMove.x
        let moveZ = rawMove.z

        if (this.input.cameraMode.value === 'fps' && isMoving) {
          const forward = this.input.getLookDirXZ()
          // Вектор строго вправо относительно взгляда в XZ (+X вправо, +Z назад)
          const rightX = -forward.z
          const rightZ = forward.x

          const forwardAmount = -rawMove.z // W (-1) -> +1, S (+1) -> -1
          const rightAmount = rawMove.x    // D (+1) -> +1, A (-1) -> -1

          moveX = forward.x * forwardAmount + rightX * rightAmount
          moveZ = forward.z * forwardAmount + rightZ * rightAmount

          const len = Math.hypot(moveX, moveZ)
          if (len > 0) {
            moveX /= len
            moveZ /= len
          }
        }

        const speed = 7.5 * speedMultiplier
        player.pos.x += moveX * speed * dt
        player.pos.z += moveZ * speed * dt

        // 2. Жёсткое выталкивание из всех объектов в режиме 'solid' (MTV)
        for (const other of this.world.getAllEntities()) {
          if (other.id === 'player' || !other.isActive.value || !other.isAlive.value) continue
          if (other.collisionMode.value !== 'solid') continue
          if (other.kind === 'door' && other.state.value === 'open') continue

          const dx = player.pos.x - other.pos.x
          const dz = player.pos.z - other.pos.z

          if (other.collisionShape === 'circle') {
            const obsRadius = Math.max(other.size.x || 1, other.size.z || 1) * 0.46
            const minDist = obsRadius + playerRadius
            const dist = Math.hypot(dx, dz)

            if (minDist > dist) {
              const push = minDist - dist
              if (dist > 0.0001) {
                player.pos.x += (dx / dist) * push
                player.pos.z += (dz / dist) * push
              } else {
                player.pos.z += push
              }
            }
            continue
          }

          const rawHalfX = (other.size.x || 1) * 0.5
          const rawHalfZ = (other.size.z || 1) * 0.5
          const rotY = Number(other.meta.rotY ?? 0)
          const cos = Math.abs(Math.cos(rotY))
          const sin = Math.abs(Math.sin(rotY))

          const halfX = rawHalfX * cos + rawHalfZ * sin + playerRadius
          const halfZ = rawHalfX * sin + rawHalfZ * cos + playerRadius

          const overlapX = halfX - Math.abs(dx)
          const overlapZ = halfZ - Math.abs(dz)

          if (overlapX > 0 && overlapZ > 0) {
            if (overlapZ >= overlapX) {
              player.pos.x += dx >= 0 ? overlapX : -overlapX
            } else {
              player.pos.z += dz >= 0 ? overlapZ : -overlapZ
            }
          }
        }

        // 3. Удержание игрока внутри объединения зон сложного ландшафта
        const b = this.world.bounds.value
        const zones =
          b.walkableZones && b.walkableZones.length > 0
            ? b.walkableZones
            : [{ id: 'main', x: 0, z: 0, width: b.width, depth: b.depth }]

        const isInsideAnyZone = (px: number, pz: number): boolean => {
          for (const z of zones) {
            const halfW = z.width * 0.5
            const halfD = z.depth * 0.5
            if (halfW >= Math.abs(px - z.x) && halfD >= Math.abs(pz - z.z)) {
              return true
            }
          }
          return false
        }

        if (!isInsideAnyZone(player.pos.x, player.pos.z)) {
          let bestX = player.pos.x
          let bestZ = player.pos.z
          let bestDistSq = Infinity

          for (const z of zones) {
            const halfW = z.width * 0.5
            const halfD = z.depth * 0.5
            const clampedX = Math.max(z.x - halfW, Math.min(z.x + halfW, player.pos.x))
            const clampedZ = Math.max(z.z - halfD, Math.min(z.z + halfD, player.pos.z))
            const dSq = (player.pos.x - clampedX) ** 2 + (player.pos.z - clampedZ) ** 2

            if (bestDistSq > dSq) {
              bestDistSq = dSq
              bestX = clampedX
              bestZ = clampedZ
            }
          }

          player.pos.x = bestX
          player.pos.z = bestZ
        }
      }

      // 2. Проверка триггер-зон и ближайших интерактивных объектов
      let nearestInteractId: string | null = null
      let nearestDist = 1.55
      let detectedZone = 'spawn'

      if (player) {
        for (const entity of this.world.getAllEntities()) {
          if (entity.id === 'player' || !entity.isActive.value) continue
          const dist = Math.hypot(entity.pos.x - player.pos.x, entity.pos.z - player.pos.z)

          // Проверка входа в триггер-зону
          if (entity.kind === 'trigger') {
            const triggerRadius = Math.max(entity.size.x, entity.size.z) * 0.6
            if (triggerRadius >= dist) {
              detectedZone = String(entity.meta.zoneName ?? entity.id)
            }
          }

          // Поиск ближайшего интерактивного объекта (только двери, враги или помеченные interactable)
          const isInteractable =
            entity.state.value !== 'hacked' &&
            !(entity.kind === 'door' && entity.state.value === 'open') &&
            (entity.kind === 'door' ||
              entity.kind === 'enemy' ||
              entity.meta.interactable === true)

          if (isInteractable && entity.isAlive.value) {
            const maxInteractDist =
              typeof entity.meta.interactRadius === 'number'
                ? entity.meta.interactRadius
                : nearestDist
            if (maxInteractDist >= dist) {
              nearestDist = dist
              nearestInteractId = entity.id
            }
          }
        }

        // 3. Атомарное обновление сигналов мира
        if (
          this.world.playerZone.value !== detectedZone ||
          this.world.interactTargetId.value !== nearestInteractId
        ) {
          this.engine.batch(() => {
            this.world.playerZone.value = detectedZone
            this.world.interactTargetId.value = nearestInteractId
          })
        }

        // 4. Плавная синхронизация высоты игрока (Y) с elevation текущей WalkableZone
        const targetY = this.world.getElevationAt(player.pos.x, player.pos.z)
        if (Math.abs(targetY - player.pos.y) > 0.002) {
          player.pos.y += (targetY - player.pos.y) * Math.min(1, dt * 14)
        } else {
          player.pos.y = targetY
        }
      }

      // 4. Вызов хуков рендера (Three.js)
      for (const hook of this.frameHooks) {
        hook(dt, this.elapsed)
      }
    }

    // Первый запуск цикла за пределами tick!
    this.rafId = requestAnimationFrame(tick)
  }

  public stop(): void {
    if (this.timeScaleTimer) { clearTimeout(this.timeScaleTimer); this.timeScaleTimer = null } this.timeScale.value = 1
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  }

  public destroy(): void {
    this.stop()
  }
}

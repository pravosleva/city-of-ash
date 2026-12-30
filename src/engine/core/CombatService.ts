import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { InputService } from './InputService'
import { LoopService } from './LoopService'
import { WorldService } from './WorldService'
import { SoundService, type ProximityAudioConfig } from './SoundService'
import { ScenarioService } from '../scenario/ScenarioService'
import { DebugLogService } from './DebugLogService'

export type WeaponType = 'blaster' | 'plasma' | 'minigun'

export interface Projectile {
  id: string
  ownerId: string
  x: number
  z: number
  vx: number
  vz: number
  damage: number
  color: number
  ttl: number
  radius?: number
  splashRadius?: number
}

export interface MortarShell {
  id: string
  ownerId: string
  startX: number
  startZ: number
  targetX: number
  targetZ: number
  x: number
  y: number
  z: number
  elapsed: number
  duration: number
  peakHeight: number
  blastRadius: number
  damage: number
  color: number
}

export class CombatService extends BaseREServiceEnhanced {
  // Сигналы арсенала, обойм и перезарядки
  public readonly currentWeapon = this.engine.signal<WeaponType>('blaster')
  public readonly blasterClip = this.engine.signal<number>(12)
  public readonly blasterReserve = this.engine.signal<number>(48)
  public readonly plasmaClip = this.engine.signal<number>(4)
  public readonly plasmaReserve = this.engine.signal<number>(12)
  public readonly hasPlasmaWeapon = this.engine.signal<boolean>(false)

  public readonly isReloading = this.engine.signal<boolean>(false)
  public readonly reloadProgress = this.engine.signal<number>(0) // 0..1
  private readonly scenarios = this.engine.inject(ScenarioService)

  // Боевая статистика за текущую миссию
  public readonly shotsFired = this.engine.signal<number>(0)
  public readonly shotsHit = this.engine.signal<number>(0)
  public readonly enemiesDefeated = this.engine.signal<number>(0)
  public readonly totalDamageDealt = this.engine.signal<number>(0)
  private teleportCooldown = 0

  private reloadTimer = 0
  private reloadDuration = 1.1

  private readonly world = this.engine.inject(WorldService)
  private readonly loop = this.engine.inject(LoopService)
  private readonly input = this.engine.inject(InputService)
  private readonly sound = this.engine.inject(SoundService)
  private readonly debugLog = this.engine.inject(DebugLogService)

  public readonly overdriveRemainingSec = this.engine.signal<number>(0)

  private readonly projectiles: Projectile[] = []
  private lastAim = { x: 0, z: -1 }
  private playerCooldown = 0
  private readonly enemyCooldowns = new Map<string, number>()
  private bulletSeq = 0

  private readonly auraCooldowns = new Map<string, number>()

  public readonly isWeaponDrawn = this.engine.signal<boolean>(false)
  public readonly hasActiveEnemies = this.engine.signal<boolean>(false)
  private manualHolsterOverride: boolean | null = null

  public readonly hasMinigunWeapon = this.engine.signal<boolean>(false)
  public readonly minigunClip = this.engine.signal<number>(60)
  public readonly minigunReserve = this.engine.signal<number>(120)

  private readonly mortarShells: MortarShell[] = []
  private mortarSeq = 0

  private updateProximityAudio(): void {
    const player = this.world.getEntity('player')
    const sources: Array<{ id: string; distance: number; config: ProximityAudioConfig }> = []

    if (player && player.isAlive.value) {
      const nowMs = performance.now()
      for (const ent of this.world.getAllEntities()) {
        if (!ent.isAlive.value || !ent.isActive.value) continue
        const cfg = ent.meta.proximityAudio as ProximityAudioConfig | undefined
        if (!cfg || !cfg.url) continue

        if (cfg.onlyWhenFiring) {
          const lastShotAt = Number(ent.meta.lastShotAt ?? 0)
          const fireWindowMs = Math.max(260, Number(ent.meta.fireCooldown ?? 0.16) * 1000 + 110)
          if (0 >= lastShotAt || nowMs - lastShotAt > fireWindowMs) continue
        }

        const dist = Math.hypot(ent.pos.x - player.pos.x, ent.pos.z - player.pos.z)
        sources.push({ id: ent.id, distance: dist, config: cfg })
      }
    }

    this.sound.syncProximityLoops(sources, this.loop.isPaused.value)
  }

  public getMortarShells(): readonly MortarShell[] {
    return this.mortarShells
  }

  public drawWeapon(manual = false): void {
    const player = this.world.getEntity('player')
    if (player?.meta.weaponsDisabled || this.world.flag('weaponsDisabled', false).value) return
    if (manual) this.manualHolsterOverride = true
    this.isWeaponDrawn.value = true
  }

  public holsterWeapon(manual = false): void {
    if (manual && this.hasActiveEnemies.value) return
    if (manual) this.manualHolsterOverride = false
    this.cancelReload()
    this.isWeaponDrawn.value = false
  }

  public toggleHolster(): void {
    if (this.isWeaponDrawn.value) {
      this.holsterWeapon(true)
    } else {
      this.drawWeapon(true)
    }
  }

  private updateHazardAuras(dt: number): void {
    const player = this.world.getEntity('player')
    if (!player || !player.isAlive.value) return

    for (const entity of this.world.getAllEntities()) {
      if (entity.kind !== 'enemy' || !entity.isAlive.value || !entity.isActive.value) continue

      const distToPlayer = Math.hypot(player.pos.x - entity.pos.x, player.pos.z - entity.pos.z)

      // 1. Специальная звуковая атака по площади для Хаундая (останавливается, заряжает и бьёт волной)
      const hasSonicAttack = Boolean(entity.meta.sonicAttack)
      if (hasSonicAttack) {
        const triggerDist = Number(entity.meta.sonicTriggerDist ?? 3.1)
        const blastRadius = Number(entity.meta.sonicRadius ?? 3.7)
        const blastDamage = Number(entity.meta.sonicDamage ?? 22)
        const chargeDuration = Number(entity.meta.sonicChargeSec ?? 0.65)
        const cooldownDuration = Number(entity.meta.sonicCooldownSec ?? 1.25)

        let cd = Number(entity.meta.sonicCooldown ?? 0)
        let charge = Number(entity.meta.sonicCharge ?? 0)

        if (cd > 0) {
          cd = Math.max(0, cd - dt)
          entity.meta.sonicCooldown = cd
          entity.meta.sonicCharge = 0
        } else if (charge > 0 || triggerDist >= distToPlayer) {
          if (charge === 0) {
            this.sound.playHoundeyeCharge?.()
          }

          charge += dt / chargeDuration
          entity.meta.sonicCharge = Math.min(1, charge)

          if (charge >= 1) {
            entity.meta.sonicCharge = 0
            entity.meta.sonicCooldown = cooldownDuration
            entity.meta.sonicBlastAt = performance.now()
            this.sound.playHoundeyeBlast?.()

            if (blastRadius >= distToPlayer) {
              this.world.damage('player', blastDamage, {
                x: (player.pos.x - entity.pos.x) * 2.2,
                z: (player.pos.z - entity.pos.z) * 2.2,
              })
              this.sound.playHit(true)
            }
          }
        }
      }

      // 2. Преследование игрока быстрыми врагами (зомби, сторожевые собаки, Хаундай вне фазы зарядки волны)
      const chaseSpeed = Number(entity.meta.chaseSpeed ?? 0)
      const baseAggroRange = Number(entity.meta.aggroRange ?? 14)
      const isAlerted = entity.hp.value < entity.maxHp || Boolean(entity.meta.isBoss)
      const aggroRange = isAlerted ? Infinity : baseAggroRange
      const isChargingSonic =
        hasSonicAttack &&
        (Number(entity.meta.sonicCharge ?? 0) > 0 ||
          (Number(entity.meta.sonicCooldown ?? 0) > 0 && 2.6 >= distToPlayer))

      if (chaseSpeed > 0 && !isChargingSonic) {
        if (aggroRange >= distToPlayer && distToPlayer > 0.9) {
          const b = this.world.bounds.value
          const zones = b.walkableZones
          const isInsideZones = (px: number, pz: number) =>
            !zones ||
            zones.length === 0 ||
            zones.some(
              (z) =>
                z.width * 0.5 >= Math.abs(px - z.x) &&
                z.depth * 0.5 >= Math.abs(pz - z.z)
            )

          // Определяем целевую точку: если враг и игрок в разных зонах, ведём врага к центру стыка зон
          let targetX = player.pos.x
          let targetZ = player.pos.z

          // Если у врага заданы маршрутные точки выхода (например, выход через дверной проём), ведём его по ним
          const waypoints = entity.meta.scriptedWaypoints as Array<{ x: number; z: number }> | undefined
          if (waypoints && waypoints.length > 0) {
            const wp = waypoints[0]
            if (Math.hypot(wp.x - entity.pos.x, wp.z - entity.pos.z) <= 0.45) {
              waypoints.shift()
            }
          }

          if (waypoints && waypoints.length > 0) {
            targetX = waypoints[0].x
            targetZ = waypoints[0].z
          } else if (zones && zones.length > 1) {
            const isInZone = (px: number, pz: number, z: (typeof zones)[number]) =>
              z.width * 0.5 >= Math.abs(px - z.x) && z.depth * 0.5 >= Math.abs(pz - z.z)

            const zonesOverlap = (a: (typeof zones)[number], b: (typeof zones)[number]) => {
              const ox =
                Math.min(a.x + a.width * 0.5, b.x + b.width * 0.5) -
                Math.max(a.x - a.width * 0.5, b.x - b.width * 0.5)
              const oz =
                Math.min(a.z + a.depth * 0.5, b.z + b.depth * 0.5) -
                Math.max(a.z - a.depth * 0.5, b.z - b.depth * 0.5)
              return ox >= -0.35 && oz >= -0.35 && (ox > 0.2 || oz > 0.2)
            }

            const candidatePlayerZones = zones.filter((z) => isInZone(player.pos.x, player.pos.z, z))
            const candidateEnemyZones = zones.filter((z) => isInZone(entity.pos.x, entity.pos.z, z))

            const sharedZone = candidateEnemyZones.find((ez) =>
              candidatePlayerZones.some((pz) => pz.id === ez.id)
            )

            type ZoneItem = NonNullable<typeof zones>[number]
            let enemyZone: ZoneItem | undefined = sharedZone ?? candidateEnemyZones[0]
            let playerZone: ZoneItem | undefined = sharedZone ?? candidatePlayerZones[0]
            let bestNextStepZone: ZoneItem | undefined

            if (!sharedZone && candidateEnemyZones.length > 0 && candidatePlayerZones.length > 0) {
              const playerZoneIds = new Set(candidatePlayerZones.map((z) => z.id))
              const distMap = new Map<string, number>()
              const pointMap = new Map<string, { x: number; z: number }>()
              const cameFrom = new Map<string, ZoneItem>()
              const startMap = new Map<string, ZoneItem>()
              const unvisited = new Set<string>(zones.map((z) => z.id))

              for (const sz of candidateEnemyZones) {
                distMap.set(sz.id, 0)
                pointMap.set(sz.id, { x: entity.pos.x, z: entity.pos.z })
                startMap.set(sz.id, sz)
              }

              let bestEndZone: ZoneItem | null = null
              let bestEndDist = Infinity

              while (unvisited.size > 0) {
                let currId: string | null = null
                let minD = Infinity
                for (const id of unvisited) {
                  const d = distMap.get(id) ?? Infinity
                  if (minD > d) {
                    minD = d
                    currId = id
                  }
                }
                if (!currId || minD === Infinity) break
                unvisited.delete(currId)

                const curr = zones.find((z) => z.id === currId)!
                const currPt = pointMap.get(currId)!

                if (playerZoneIds.has(currId)) {
                  const totalD = minD + Math.hypot(player.pos.x - currPt.x, player.pos.z - currPt.z)
                  if (bestEndDist > totalD) {
                    bestEndDist = totalD
                    bestEndZone = curr
                  }
                  continue
                }

                for (const nextZ of zones) {
                  if (!unvisited.has(nextZ.id) || !zonesOverlap(curr, nextZ)) continue
                  const pX =
                    (Math.max(curr.x - curr.width * 0.5, nextZ.x - nextZ.width * 0.5) +
                      Math.min(curr.x + curr.width * 0.5, nextZ.x + nextZ.width * 0.5)) *
                    0.5
                  const pZ =
                    (Math.max(curr.z - curr.depth * 0.5, nextZ.z - nextZ.depth * 0.5) +
                      Math.min(curr.z + curr.depth * 0.5, nextZ.z + nextZ.depth * 0.5)) *
                    0.5
                  const edgeCost = Math.hypot(pX - currPt.x, pZ - currPt.z)
                  const candDist = minD + edgeCost
                  if ((distMap.get(nextZ.id) ?? Infinity) > candDist) {
                    distMap.set(nextZ.id, candDist)
                    pointMap.set(nextZ.id, { x: pX, z: pZ })
                    cameFrom.set(nextZ.id, curr)
                    startMap.set(nextZ.id, startMap.get(currId)!)
                  }
                }
              }

              if (bestEndZone) {
                const startZ = startMap.get(bestEndZone.id)!
                let trace: ZoneItem | undefined = bestEndZone
                while (trace && cameFrom.get(trace.id)?.id !== startZ.id) {
                  trace = cameFrom.get(trace.id)
                }
                enemyZone = startZ
                playerZone = bestEndZone
                bestNextStepZone = trace ?? bestEndZone
              }
            }

            if (enemyZone && playerZone && enemyZone.id !== playerZone.id) {
              const nextStepZone = bestNextStepZone ?? playerZone

              const minX = Math.max(enemyZone.x - enemyZone.width * 0.5, nextStepZone.x - nextStepZone.width * 0.5)
              const maxX = Math.min(enemyZone.x + enemyZone.width * 0.5, nextStepZone.x + nextStepZone.width * 0.5)
              const minZ = Math.max(enemyZone.z - enemyZone.depth * 0.5, nextStepZone.z - nextStepZone.depth * 0.5)
              const maxZ = Math.min(enemyZone.z + enemyZone.depth * 0.5, nextStepZone.z + nextStepZone.depth * 0.5)

              const overlapX = maxX - minX
              const overlapZ = maxZ - minZ

              if (overlapX >= -0.25 && overlapZ >= -0.25) {
                const isHeavyMech = entity.prefab === 'ed209-boss' || Boolean(entity.meta.wideAvoidance)
                const maxPad = Number(entity.meta.zonePortalPad ?? (isHeavyMech ? 1.25 : 0.8))
                const padRatio = isHeavyMech ? 0.44 : 0.35
                const padX = Math.min(maxPad, Math.max(0, overlapX * padRatio))
                const padZ = Math.min(maxPad, Math.max(0, overlapZ * padRatio))

                const useCenterAim = Boolean(entity.meta.centerPortalAim ?? isHeavyMech)
                const aimX = !useCenterAim && nextStepZone.id === playerZone.id ? player.pos.x : (minX + maxX) * 0.5
                const aimZ = !useCenterAim && nextStepZone.id === playerZone.id ? player.pos.z : (minZ + maxZ) * 0.5

                let pX =
                  overlapX > 0
                    ? Math.max(minX + padX, Math.min(maxX - padX, aimX))
                    : (minX + maxX) * 0.5
                let pZ =
                  overlapZ > 0
                    ? Math.max(minZ + padZ, Math.min(maxZ - padZ, aimZ))
                    : (minZ + maxZ) * 0.5

                if (overlapX >= overlapZ) {
                  const dirZ = Math.sign(nextStepZone.z - enemyZone.z) || 1
                  pZ += dirZ * 1.4
                } else {
                  const dirX = Math.sign(nextStepZone.x - enemyZone.x) || 1
                  pX += dirX * 1.4
                }

                targetX = pX
                targetZ = pZ
              }
            }

          }

          // - Телепортационный рывок (blink-dash) с фазой зарядки (0.85 сек) и окном контратаки
          const canBlinkDash =
            (entity.prefab === 'omega-sovereign' && entity.meta.shieldActive === false) ||
            Boolean(entity.meta.blinkDash)
          const nowMs = performance.now()
          const blinkChargeUntil = Number(entity.meta.blinkChargeUntil ?? 0)
          const blinkStunUntil = Number(entity.meta.blinkStunUntil ?? 0)

          if (canBlinkDash && blinkChargeUntil > 0) {
            if (nowMs >= blinkChargeUntil) {
              // Завершение зарядки -> перенос в заранее отмеченную точку
              const bx = Number(entity.meta.blinkTargetX ?? entity.pos.x)
              const bz = Number(entity.meta.blinkTargetZ ?? entity.pos.z)
              entity.meta.blinkChargeUntil = 0
              entity.meta.blinkFromX = entity.pos.x
              entity.meta.blinkFromZ = entity.pos.z
              entity.meta.blinkAt = nowMs
              entity.meta.blinkStunUntil = nowMs + 650 // 0.65 сек окно на реакцию игрока после телепорта
              entity.meta.nextBlinkAt = nowMs + 7800 + Math.random() * 1400

              entity.pos.x = bx
              entity.pos.z = bz
              entity.pos.y = this.world.getElevationAt(bx, bz)
              entity.meta.avoidUntil = 0
              entity.meta.stuckCheckTime = 0
              this.sound.playTerminalHack()
            }
            // Во время зарядки телепорта босс замирает на месте, предупреждая игрока
            continue
          }

          if (canBlinkDash && blinkStunUntil > nowMs) {
            // Кратковременная стабилизация после выхода из портала
            continue
          }

          if (canBlinkDash && targetX === player.pos.x && targetZ === player.pos.z && 24 >= distToPlayer) {
            const nextBlinkAt = Number(entity.meta.nextBlinkAt ?? 0)
            if (nextBlinkAt === 0) {
              entity.meta.nextBlinkAt = nowMs + 5500
            } else if (nowMs >= nextBlinkAt) {
              // Выбираем точку в передне-боковой полусфере игрока на дистанции 10.5 м (не прямо за спиной)
              const baseAngle = Math.atan2(entity.pos.z - player.pos.z, entity.pos.x - player.pos.x)
              const sideSign = Math.random() > 0.5 ? 1 : -1
              const candidateOffsets = [
                sideSign * 1.15,
                -sideSign * 1.15,
                sideSign * 1.55,
                -sideSign * 1.55,
                sideSign * 0.75,
              ]
              const radius = 10.5
              const bossRadius = Math.max(0.85, Math.min(entity.size.x || 1, entity.size.z || 1) * 0.45)

              for (const offset of candidateOffsets) {
                const ang = baseAngle + offset
                const bx = player.pos.x + Math.cos(ang) * radius
                const bz = player.pos.z + Math.sin(ang) * radius

                if (isInsideZones(bx, bz) && !this.isBlockedByObstacle(bx, bz, bossRadius)) {
                  entity.meta.blinkTargetX = bx
                  entity.meta.blinkTargetZ = bz
                  entity.meta.blinkChargeUntil = nowMs + 850
                  this.sound.playHoundeyeCharge?.()
                  break
                }
              }
            }
          }

          // -

          const dx = targetX - entity.pos.x
          const dz = targetZ - entity.pos.z
          const dist = Math.hypot(dx, dz) || 1
          let nx = dx / dist
          let nz = dz / dist

          const nowSec = performance.now() * 0.001

          // Боковой стрейф-уклонение для bio-enforcer (и врагов с meta.strafeDodge) на огневой дистанции
          const hasStrafeDodge = entity.prefab === 'bio-enforcer' || Boolean(entity.meta.strafeDodge)
          let speedMult = 1
          if (hasStrafeDodge && targetX === player.pos.x && targetZ === player.pos.z && 16 >= distToPlayer) {
            let strafeDir = Number(entity.meta.strafeDir ?? 0)
            let strafeUntil = Number(entity.meta.strafeUntil ?? 0)

            // Периодическая смена фланга стрейфа каждые 1.3..2.1 сек
            if (strafeDir === 0 || nowSec >= strafeUntil) {
              strafeDir = strafeDir === 0 ? (Math.random() > 0.5 ? 1 : -1) : -strafeDir
              entity.meta.strafeDir = strafeDir
              entity.meta.strafeUntil = nowSec + 1.3 + Math.random() * 0.8
            }

            // Резкий рывок в сторону при выстреле игрока
            const playerShotAt = Number(player.meta.lastShotAt ?? 0)
            const lastDodgeAt = Number(entity.meta.lastDodgeAt ?? 0)
            if (playerShotAt > lastDodgeAt && 180 > performance.now() - playerShotAt) {
              entity.meta.lastDodgeAt = playerShotAt
              strafeDir = -strafeDir
              entity.meta.strafeDir = strafeDir
              entity.meta.strafeUntil = nowSec + 1.1
              entity.meta.dodgeBoostUntil = nowSec + 0.34
            }

            if (Number(entity.meta.dodgeBoostUntil ?? 0) > nowSec) {
              speedMult = 1.38
            }

            // Перпендикуляр к линии прицела: на ближней дистанции (< 6.5 м) почти чистый боковой стрейф, дальше — диагональный обход
            const perpX = -nz * strafeDir
            const perpZ = nx * strafeDir
            const strafeWeight = 6.5 >= distToPlayer ? 0.92 : 0.68
            const forwardWeight = 4.2 >= distToPlayer ? -0.15 : 0.72

            const mixX = nx * forwardWeight + perpX * strafeWeight
            const mixZ = nz * forwardWeight + perpZ * strafeWeight
            const mixLen = Math.hypot(mixX, mixZ) || 1
            nx = mixX / mixLen
            nz = mixZ / mixLen
          }

          const isHeavyMech = entity.prefab === 'ed209-boss' || Boolean(entity.meta.wideAvoidance)
          const baseRadius = Math.max(0.42, Math.min(entity.size.x || 1, entity.size.z || 1) * 0.42)
          const avoidRadiusPad = Number(entity.meta.avoidRadiusPad ?? (isHeavyMech ? 0.06 : 0))
          const entityRadius = baseRadius + avoidRadiusPad

          const moveDist = chaseSpeed * speedMult * dt

          const isStepFree = (px: number, pz: number) =>
            isInsideZones(px, pz) && !this.isBlockedByObstacle(px, pz, entityRadius)

          // Определяем сторону обхода: если память истекла, зондируем оба фланга (+90° и -90°),
          // чтобы сразу выбрать открытый проход, а не глухой карман у границы зоны
          const avoidUntil = Number(entity.meta.avoidUntil ?? 0)
          let preferredSide = avoidUntil > nowSec ? Number(entity.meta.avoidSide ?? 1) : 0

          if (preferredSide === 0) {
            if (isStepFree(entity.pos.x + nx * moveDist, entity.pos.z + nz * moveDist)) {
              preferredSide = 1
            } else {
              // Проверяем свободу прохода слева (+90°) и справа (-90°) от вектора на цель
              const leftX = -nz
              const leftZ = nx
              const rightX = nz
              const rightZ = -nx

              let leftClear = 0
              let rightClear = 0
              for (let step = 1; 12 >= step; step++) {
                const probe = 0.42 * step
                if (leftClear === step - 1 && isStepFree(entity.pos.x + leftX * probe, entity.pos.z + leftZ * probe)) {
                  leftClear = step
                }
                if (rightClear === step - 1 && isStepFree(entity.pos.x + rightX * probe, entity.pos.z + rightZ * probe)) {
                  rightClear = step
                }
              }
              preferredSide = leftClear >= rightClear ? 1 : -1
            }
          }

          const s1 = preferredSide >= 0 ? 1 : -1
          const s2 = -s1

          // Веер углов от 0° до ±155° с приоритетом выбранного открытого фланга
          const angles = [
            0,
            0.5 * s1,
            0.95 * s1,
            1.45 * s1,
            1.95 * s1,
            2.4 * s1,
            2.7 * s1,
            0.5 * s2,
            0.95 * s2,
            1.45 * s2,
            1.95 * s2,
            2.4 * s2,
          ]

          let moved = false

          for (const ang of angles) {
            const cos = Math.cos(ang)
            const sin = Math.sin(ang)
            const dirX = nx * cos - nz * sin
            const dirZ = nx * sin + nz * cos

            const candX = entity.pos.x + dirX * moveDist
            const candZ = entity.pos.z + dirZ * moveDist

            if (isStepFree(candX, candZ)) {
              entity.pos.x = candX
              entity.pos.z = candZ
              moved = true

              if (ang !== 0) {
                entity.meta.avoidSide = ang > 0 ? 1 : -1
                entity.meta.avoidUntil = nowSec + 1.5
              }
              break
            }
          }

          if (!moved) {
            const candX = entity.pos.x + Math.sign(nx) * moveDist * 0.85
            if (isInsideZones(candX, entity.pos.z) && !this.isBlockedByObstacle(candX, entity.pos.z, entityRadius)) {
              entity.pos.x = candX
            }
            const candZ = entity.pos.z + Math.sign(nz) * moveDist * 0.85
            if (isInsideZones(entity.pos.x, candZ) && !this.isBlockedByObstacle(entity.pos.x, candZ, entityRadius)) {
              entity.pos.z = candZ
            }
          }
          entity.pos.y = this.world.getElevationAt(entity.pos.x, entity.pos.z)

          // Детектор застревания (только если враг ещё далеко от игрока: distToPlayer > 1.35)
          // - Когда стая псов или зомби догоняет игрока (distToPlayer <= 1.35) и замедляется для нанесения урона аурой, таймер детектора сбрасывается и [STUCK] не засоряет логи.
          // - Если же враг действительно упрётся в стену или препятствие на дистанции (distToPlayer > 1.35), диагностика сработает как прежде.
          if (1.35 >= distToPlayer) {
            entity.meta.stuckCheckTime = 0
            entity.meta.stuckLogged = false
          } else {
            const checkStart = Number(entity.meta.stuckCheckTime ?? 0)
            if (checkStart === 0) {
              entity.meta.stuckCheckTime = nowSec
              entity.meta.stuckCheckX = entity.pos.x
              entity.meta.stuckCheckZ = entity.pos.z
            } else if (nowSec - checkStart >= 1.0) {
              const movedDist = Math.hypot(
                entity.pos.x - Number(entity.meta.stuckCheckX ?? entity.pos.x),
                entity.pos.z - Number(entity.meta.stuckCheckZ ?? entity.pos.z)
              )
              const expectedMin = chaseSpeed * 0.18

                            if (expectedMin > movedDist) {
                entity.meta.avoidSide = -(Number(entity.meta.avoidSide ?? 1))
                entity.meta.avoidUntil = nowSec + 1.2

                // Для обычных врагов строим обходной угол вокруг ближайшего препятствия на открытом пространстве
                if (!isHeavyMech) {
                  let closestObs: (typeof entity) | null = null
                  let closestObsDist = 4.5
                  for (const obs of this.world.getAllEntities()) {
                    if (obs.id === entity.id || !obs.isActive.value || obs.collisionMode.value !== 'solid') continue
                    if (obs.kind === 'player' || obs.kind === 'enemy') continue
                    if (obs.kind === 'door' && obs.state.value === 'open') continue
                    const d = Math.hypot(obs.pos.x - entity.pos.x, obs.pos.z - entity.pos.z)
                    if (closestObsDist > d) {
                      closestObsDist = d
                      closestObs = obs
                    }
                  }

                  if (closestObs) {
                    const rotY = Number(closestObs.meta.rotY ?? 0)
                    const cos = Math.abs(Math.cos(rotY))
                    const sin = Math.abs(Math.sin(rotY))
                    const rawHX = (closestObs.size.x || 1) * 0.5
                    const rawHZ = (closestObs.size.z || 1) * 0.5
                    const padX = rawHX * cos + rawHZ * sin + entityRadius + 0.45
                    const padZ = rawHX * sin + rawHZ * cos + entityRadius + 0.45

                    const corners = [
                      { x: closestObs.pos.x - padX, z: closestObs.pos.z - padZ },
                      { x: closestObs.pos.x - padX, z: closestObs.pos.z + padZ },
                      { x: closestObs.pos.x + padX, z: closestObs.pos.z - padZ },
                      { x: closestObs.pos.x + padX, z: closestObs.pos.z + padZ },
                    ]

                    let bestCorner: { x: number; z: number } | null = null
                    let bestScore = Infinity
                    for (const c of corners) {
                      if (!isStepFree(c.x, c.z)) continue
                      const toPx = player.pos.x - c.x
                      const toPz = player.pos.z - c.z
                      const toPLen = Math.hypot(toPx, toPz) || 1
                      const forwardClear = isStepFree(c.x + (toPx / toPLen) * 1.1, c.z + (toPz / toPLen) * 1.1)
                      const score =
                        Math.hypot(c.x - entity.pos.x, c.z - entity.pos.z) +
                        toPLen +
                        (forwardClear ? 0 : 12)
                      if (bestScore > score) {
                        bestScore = score
                        bestCorner = c
                      }
                    }

                    if (bestCorner) {
                      entity.meta.scriptedWaypoints = [bestCorner]
                      entity.meta.avoidUntil = 0
                    }
                  }
                }

                // Для тяжёлых роботов на узких лестницах увеличиваем шаг выравнивания к центральной оси пролёта
                if (zones && zones.length > 0) {
                  const curZ = zones.find(
                    (z) => z.width * 0.5 >= Math.abs(entity.pos.x - z.x) && z.depth * 0.5 >= Math.abs(entity.pos.z - z.z)
                  )
                  if (curZ) {
                    const stepPull = isHeavyMech ? 0.35 : 0.18
                    const pullX = entity.pos.x + Math.sign(curZ.x - entity.pos.x) * stepPull
                    const pullZ = entity.pos.z + Math.sign(curZ.z - entity.pos.z) * stepPull
                    if (isStepFree(pullX, pullZ)) {
                      entity.pos.x = pullX
                      entity.pos.z = pullZ
                    }
                  }
                }
              }

              if (expectedMin > movedDist && !entity.meta.stuckLogged) {
                entity.meta.stuckLogged = true
                const nearbyObstacles = Array.from(this.world.getAllEntities())
                  .filter((e) => e.id !== entity.id && e.collisionMode.value === 'solid' && e.isAlive.value)
                  .map((e) => ({
                    id: e.id,
                    pos: { x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2) },
                    size: { x: e.size.x, z: e.size.z },
                    rotY: e.meta.rotY ?? 0,
                    dist: +Math.hypot(e.pos.x - entity.pos.x, e.pos.z - entity.pos.z).toFixed(2),
                  }))
                  .sort((a, b) => a.dist - b.dist)
                  .slice(0, 2)

                this.debugLog.log('STUCK', `${entity.id} застрял!`, {
                  mission: this.scenarios.activeScenario.value?.id,
                  enemyPos: { x: +entity.pos.x.toFixed(2), z: +entity.pos.z.toFixed(2) },
                  targetPos: { x: +targetX.toFixed(2), z: +targetZ.toFixed(2) },
                  playerPos: { x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2) },
                  movedDist: +movedDist.toFixed(2),
                  nearbyObstacles,
                })
              } else if (movedDist >= expectedMin) {
                entity.meta.stuckLogged = false
              }

              entity.meta.stuckCheckTime = nowSec
              entity.meta.stuckCheckX = entity.pos.x
              entity.meta.stuckCheckZ = entity.pos.z
            }
          }
        }
      }
      // 3. Контактная аура урона (для обычных зомби и генераторов)
      const auraRadius = Number(entity.meta.auraRadius ?? 0)
      if (0 >= auraRadius) continue
      if (auraRadius >= distToPlayer) {
        const cd = (this.auraCooldowns.get(entity.id) ?? 0) - dt
        if (0 >= cd) {
          this.auraCooldowns.set(entity.id, Number(entity.meta.auraInterval ?? 0.65))
          const dmg = Number(entity.meta.auraDamage ?? 25)
          this.world.damage('player', dmg, {
            x: player.pos.x - entity.pos.x,
            z: player.pos.z - entity.pos.z,
          })
          this.sound.playHit(true)
        } else {
          this.auraCooldowns.set(entity.id, cd)
        }
      } else {
        this.auraCooldowns.delete(entity.id)
      }
    }
  }

  public getProjectiles(): readonly Projectile[] {
    return this.projectiles
  }

  private isInitialized = false

  public onInit(): void {
    this.ensureInitialized()
  }

  private readonly _boot = this.ensureInitialized()

  private ensureInitialized(): void {
    if (this.isInitialized) return
    this.isInitialized = true

    // 1. Статистику боя сбрасываем СТРОГО при запуске или полном рестарте миссии
    this.engine.effect(() => {
      const runId = this.scenarios.scenarioRunId.value
      if (runId > 0) {
        this.engine.untrack(() => {
          this.resetMissionStats()
          this.manualHolsterOverride = null
        })
      }
    })
    // Автоматически достаём оружие при появлении живых врагов и убираем в мирной обстановке
     this.engine.effect(() => {
      void this.world.entityIds.value
      const player = this.world.getEntity('player')
      const disabled =
        !player ||
        !player.isAlive.value ||
        !player.isActive.value ||
        Boolean(player.meta.weaponsDisabled) ||
        this.world.flag('weaponsDisabled', false).value

      if (disabled) {
        if (this.isWeaponDrawn.value) {
          this.cancelReload()
          this.isWeaponDrawn.value = false
        }
        return
      }

      let hasAliveEnemies = false
      for (const ent of this.world.getAllEntities()) {
        if (ent.kind === 'enemy' && ent.isAlive.value && ent.isActive.value) {
          hasAliveEnemies = true
          break
        }
      }

      this.hasActiveEnemies.value = hasAliveEnemies

      if (hasAliveEnemies) {
        if (this.manualHolsterOverride === false) {
          this.manualHolsterOverride = null
        }
        if (!this.isWeaponDrawn.value) {
          this.isWeaponDrawn.value = true
        }
      } else if (this.manualHolsterOverride === null && this.isWeaponDrawn.value) {
        this.isWeaponDrawn.value = false
      }
    })

    // 2. Очистка оружия, баффов и активных снарядов при полной очистке мира
    this.engine.effect(() => {
      if (this.world.entityIds.value.length === 0) {
        this.mortarShells.length = 0
        this.hasPlasmaWeapon.value = Boolean(this.scenarios.activeScenario.value?.unlockPlasma)
        this.overdriveRemainingSec.value = 0
        this.currentWeapon.value = 'blaster'
        this.blasterClip.value = 12
        this.blasterReserve.value = 48
        this.plasmaClip.value = 4
        this.plasmaReserve.value = 12
        this.cancelReload()
        this.projectiles.length = 0
        this.playerCooldown = 0
        this.enemyCooldowns.clear()
        this.auraCooldowns.clear()
        this.hasMinigunWeapon.value = Boolean(this.scenarios.activeScenario.value?.unlockMinigun)
        this.minigunClip.value = 60
        this.minigunReserve.value = 120
        this.sound.stopAllProximityLoops()
      }
    })

    this.loop.onFrame((dt) => {
      this.updateProximityAudio()
      if (this.scenarios.isCutscene.value) {
        this.updateScriptedMovement(dt)
        this.updateProjectiles(dt)
        return
      }
      this.updateMortarShells(dt)
      this.updateReload(dt)
      this.updatePickups(dt)
      this.updateAim()
      this.handlePlayerShooting(dt)
      this.updateEnemyAi(dt)
      this.updateHazardAuras(dt)
      this.updateKnockback(dt)
      this.updateProjectiles(dt)
    })
  }

  private updateMortarShells(dt: number): void {
    const player = this.world.getEntity('player')

    for (let i = this.mortarShells.length - 1; i >= 0; i--) {
      const s = this.mortarShells[i]
      s.elapsed += dt
      const t = Math.min(1, s.elapsed / Math.max(0.1, s.duration))

      s.x = s.startX + (s.targetX - s.startX) * t
      s.z = s.startZ + (s.targetZ - s.startZ) * t
      s.y = 1.4 * (1 - t) + 4 * s.peakHeight * t * (1 - t)

      if (t >= 1) {
        const impactY = this.world.getElevationAt(s.targetX, s.targetZ)
        this.sound.playExplosion()
        this.scenarios.lastExplosion.value = {
          id: `${s.id}-${Date.now()}`,
          x: s.targetX,
          y: impactY + 0.25,
          z: s.targetZ,
          color: s.color,
        }

        if (player && player.isAlive.value && !this.scenarios.isCutscene.value) {
          const dist = Math.hypot(player.pos.x - s.targetX, player.pos.z - s.targetZ)
          if (s.blastRadius >= dist) {
            // Урон убывает от центра воронки к краю (от 100% до 45%)
            const falloff = 1 - (dist / s.blastRadius) * 0.55
            const dmg = Math.max(1, Math.round(s.damage * falloff))
            this.world.damage('player', dmg, {
              x: player.pos.x - s.targetX,
              z: player.pos.z - s.targetZ,
            })
            this.sound.playHit(true)
          }
        }

        this.mortarShells.splice(i, 1)
      }
    }
  }

  private updateScriptedMovement(dt: number): void {
    for (const entity of this.world.getAllEntities()) {
      if (!entity.isAlive.value || !entity.isActive.value) continue
      const waypoints = entity.meta.scriptedWaypoints as Array<{ x: number; z: number }> | undefined
      if (!waypoints || waypoints.length === 0) continue

      const target = waypoints[0]
      const dx = target.x - entity.pos.x
      const dz = target.z - entity.pos.z
      const dist = Math.hypot(dx, dz)
      const speed = Number(entity.meta.scriptedSpeed ?? entity.meta.chaseSpeed ?? 2.4)

      if (dist <= 0.12) {
        entity.pos.x = target.x
        entity.pos.z = target.z
        waypoints.shift()
        continue
      }

      const step = Math.min(dist, speed * dt)
      entity.pos.x += (dx / dist) * step
      entity.pos.z += (dz / dist) * step
    }
  }

  private updateAim(): void {
    if (this.input.cameraMode.value === 'fps') {
      this.lastAim = this.input.getLookDirXZ()
      return
    }
    const move = this.input.getMoveAxis()
    if (move.x !== 0 || move.z !== 0) {
      this.lastAim = { x: move.x, z: move.z }
    }
  }

  private handlePlayerShooting(dt: number): void {
    const player = this.world.getEntity('player')
    if (!player || !player.isAlive.value) return
    if (player?.meta.weaponsDisabled || this.world.flag('weaponsDisabled', false).value) {
      if (this.isWeaponDrawn.value) this.isWeaponDrawn.value = false
      return
    }
    if (this.playerCooldown > 0) this.playerCooldown -= dt
    if (this.isReloading.value) return

    const isFps = this.input.cameraMode.value === 'fps'
    const wantsShoot = isFps
      ? this.input.isMouseDown || this.input.isPressed('Space')
      : this.input.isPressed('Space')
    
    if (!wantsShoot || this.playerCooldown > 0) return

    if (!this.isWeaponDrawn.value) {
      this.drawWeapon(true)
      this.playerCooldown = 0.22
      return
    }

    const w = this.currentWeapon.value
    const spec = this.WEAPON_SPECS[w]
    const clipSig =
      w === 'blaster' ? this.blasterClip : w === 'plasma' ? this.plasmaClip : this.minigunClip
    const reserveSig =
      w === 'blaster' ? this.blasterReserve : w === 'plasma' ? this.plasmaReserve : this.minigunReserve

    // Если магазин пуст — запускаем перезарядку или щёлкаем затвором
    if (clipSig.value <= 0) {
      if (reserveSig.value > 0) {
        this.startReload()
      } else {
        this.playerCooldown = 0.35
        this.sound.playEmptyClick()
      }
      return
    }

    const isOverdrive = this.overdriveRemainingSec.value > 0
    clipSig.value -= 1
    this.playerCooldown = isOverdrive ? spec.cooldown * 0.55 : spec.cooldown
    player.meta.lastShotAt = performance.now()
    player.meta.lastShotOverdrive = isOverdrive
    player.meta.lastShotWeapon = w

    if (w === 'blaster') {
      this.shotsFired.value += 1
      this.sound.playShoot()
      this.spawnBullet(
        'player',
        player.pos.x,
        player.pos.z,
        this.lastAim.x,
        this.lastAim.z,
        isOverdrive ? 26 : 20,
        isOverdrive ? 0xfbbf24 : 0x38bdf8,
        2.4
      )
    } else if (w === 'plasma') {
      // Веерный залп из 5 плазменных зарядов
      this.sound.playPlasmaShoot()
      const baseAngle = Math.atan2(this.lastAim.z, this.lastAim.x)
      const spreadAngles = [-0.22, -0.11, 0, 0.11, 0.22]
      this.shotsFired.value += spreadAngles.length

      for (const offset of spreadAngles) {
        const a = baseAngle + offset
        this.spawnBullet(
          'player',
          player.pos.x,
          player.pos.z,
          Math.cos(a),
          Math.sin(a),
          isOverdrive ? 18 : 14,
          isOverdrive ? 0xf59e0b : 0xa855f7,
          0.95
        )
      }
    } else if (w === 'minigun') {
      // Шестиствольный пулемёт: скорострельная очередь с лёгким разбросом
      this.shotsFired.value += 1
      this.sound.playShoot()
      const spread = (Math.random() - 0.5) * 0.16
      const baseAngle = Math.atan2(this.lastAim.z, this.lastAim.x) + spread
      this.spawnBullet(
        'player',
        player.pos.x,
        player.pos.z,
        Math.cos(baseAngle),
        Math.sin(baseAngle),
        isOverdrive ? 17 : 13,
        isOverdrive ? 0xfef08a : 0xf59e0b,
        1.35
      )
    }

    // Автоматическая перезарядка при израсходовании последнего патрона в магазине
    if (clipSig.value === 0 && reserveSig.value > 0) {
      this.startReload()
    }
  }

  private updateEnemyAi(dt: number): void {
    const player = this.world.getEntity('player')
    if (!player || !player.isAlive.value) return

    for (const entity of this.world.getAllEntities()) {
      if (entity.kind !== 'enemy' || !entity.isAlive.value || !entity.isActive.value) continue
      const nowMs = performance.now()
      if (Number(entity.meta.blinkChargeUntil ?? 0) > nowMs || Number(entity.meta.blinkStunUntil ?? 0) > nowMs) {
        continue
      }

      const dx = player.pos.x - entity.pos.x
      const dz = player.pos.z - entity.pos.z
      const dist = Math.hypot(dx, dz)

      const isHydra = entity.prefab === 'hydra-boss'
      const isFireBoss = entity.prefab === 'fire-boss'
      const isEldritch =
        entity.prefab === 'eldritch-horror' ||
        entity.prefab === 'eldritch-horror-v2' ||
        entity.prefab === 'brood-matriarch' ||
        entity.prefab === 'omega-sovereign'
      const isBoss =
        entity.prefab === 'juggernaut' ||
        isHydra ||
        isFireBoss ||
        isEldritch ||
        Boolean(entity.meta.isBoss)
      const isCryoJug = !isBoss && entity.prefab === 'cryo-juggernaut'
      const isBioEnforcer = !isBoss && entity.prefab === 'bio-enforcer'
      const maxRange = isEldritch
        ? 19
        : isHydra
          ? 18
          : isFireBoss
            ? 12.5
            : isBoss
              ? 15
              : isCryoJug || isBioEnforcer
                ? 14.5
                : 11

      const isMortar = entity.prefab === 'mortar' || entity.prefab === 'plasma-mortar-orb'

      if (isMortar) {
        const minRange = Number(entity.meta.minRange ?? 3.5)
        const maxMortarRange = Number(entity.meta.aggroRange ?? 24)
        if (dist >= minRange && maxMortarRange >= dist) {
          const cd = (this.enemyCooldowns.get(entity.id) ?? 1.6) - dt
          if (0 >= cd) {
            const interval = Number(entity.meta.shootInterval ?? 2.8)
            this.enemyCooldowns.set(entity.id, interval)
            entity.meta.lastShotAt = performance.now()
            entity.meta.lastTargetX = player.pos.x
            entity.meta.lastTargetZ = player.pos.z

            // Лёгкое упреждение по скорости игрока, чтобы заставить его менять направление
            const moveAxis = this.input.getMoveAxis()
            const lead = Number(entity.meta.leadFactor ?? 1.6)
            const targetX = player.pos.x + moveAxis.x * lead
            const targetZ = player.pos.z + moveAxis.z * lead

            this.sound.playPlasmaShoot()
            this.mortarShells.push({
              id: `mortar-${++this.mortarSeq}`,
              ownerId: entity.id,
              startX: entity.pos.x,
              startZ: entity.pos.z,
              targetX,
              targetZ,
              x: entity.pos.x,
              y: 1.4,
              z: entity.pos.z,
              elapsed: 0,
              duration: Number(entity.meta.flightSec ?? 1.55),
              peakHeight: Number(entity.meta.peakHeight ?? 9.5),
              blastRadius: Number(entity.meta.blastRadius ?? 2.6),
              damage: Number(entity.meta.projectileDamage ?? 34),
              color: entity.color || 0xf97316,
            })
          } else {
            this.enemyCooldowns.set(entity.id, cd)
          }
        }
        continue
      }

      if (dist <= maxRange && dist > 0.1) {
        if (entity.meta.noShoot) continue

        const isMinigunTurret = Boolean(entity.meta.minigunTurret)
        const cd = (this.enemyCooldowns.get(entity.id) ?? (isMinigunTurret ? 0.65 : 1.2)) - dt
        if (0 >= cd) {
          const baseCooldown = isMinigunTurret
            ? Number(entity.meta.fireCooldown ?? 0.16)
            : isFireBoss
              ? 1.9
              : isHydra
                ? 1.55
                : isBoss
                  ? 1.65
                  : isCryoJug
                    ? 0.92
                    : isBioEnforcer
                      ? 0.98
                      : 1.4

          this.enemyCooldowns.set(entity.id, baseCooldown)
          entity.meta.lastShotAt = performance.now()

          if (isFireBoss) {
            // Периодический выброс огня из пасти (широкий конус ближней/средней дистанции)
            this.sound.playPlasmaShoot()
            const baseAngle = Math.atan2(dz, dx)
            for (const offset of [-0.24, -0.08, 0.08, 0.24]) {
              const a = baseAngle + offset
              this.spawnBullet(entity.id, entity.pos.x, entity.pos.z, Math.cos(a), Math.sin(a), 12, 0xf97316, 0.65)
            }
          } else if (isEldritch) {
            // Кислотный плевок чудовища веером из 5 ядовитых сгустков
            this.sound.playPlasmaShoot()
            const baseAngle = Math.atan2(dz, dx)
            for (const offset of [-0.3, -0.15, 0, 0.15, 0.3]) {
              const a = baseAngle + offset
              this.spawnBullet(entity.id, entity.pos.x, entity.pos.z, Math.cos(a), Math.sin(a), 18, 0x84cc16, 1.35)
            }
          } else if (isHydra) {
            this.sound.playEnemyShoot()
            const baseAngle = Math.atan2(dz, dx)
            for (const offset of [-0.28, -0.14, 0, 0.14, 0.28]) {
              const a = baseAngle + offset
              this.spawnBullet(entity.id, entity.pos.x, entity.pos.z, Math.cos(a), Math.sin(a), 15, 0xa855f7)
            }
          } else if (isBoss) {
            this.sound.playEnemyShoot()
            const baseAngle = Math.atan2(dz, dx)
            for (const offset of [-0.18, 0, 0.18]) {
              const a = baseAngle + offset
              this.spawnBullet(entity.id, entity.pos.x, entity.pos.z, Math.cos(a), Math.sin(a), 14, 0xf59e0b)
            }
          } else if (isCryoJug) {
            // Сферический Крио-Скарб: частый сдвоенный залп из двух стволов каждые 0.92 с
            this.sound.playEnemyShoot()
            const baseAngle = Math.atan2(dz, dx)
            for (const offset of [-0.07, 0.07]) {
              const a = baseAngle + offset
              this.spawnBullet(entity.id, entity.pos.x, entity.pos.z, Math.cos(a), Math.sin(a), 11, 0x38bdf8, 1.45)
            }
          } else if (isBioEnforcer) {
            // Кислотный Сфероид: частые парные кислотные плевки каждые 0.98 с
            this.sound.playEnemyShoot()
            const baseAngle = Math.atan2(dz, dx)
            for (const offset of [-0.08, 0.08]) {
              const a = baseAngle + offset
              this.spawnBullet(entity.id, entity.pos.x, entity.pos.z, Math.cos(a), Math.sin(a), 10, 0xa3e635, 1.4)
            }
          } else if (isMinigunTurret) {
            const proxCfg = entity.meta.proximityAudio as ProximityAudioConfig | undefined
            if (!proxCfg?.onlyWhenFiring || !proxCfg.url) {
              this.sound.playShoot()
            }
            const spread = (Math.random() - 0.5) * 0.16
            const a = Math.atan2(dz, dx) + spread
            const dmg = Number(entity.meta.bulletDamage ?? 5)
            this.spawnBullet(entity.id, entity.pos.x, entity.pos.z, Math.cos(a), Math.sin(a), dmg, 0xf59e0b, 1.35)

          } else {
            this.sound.playEnemyShoot()
            this.spawnBullet(entity.id, entity.pos.x, entity.pos.z, dx / dist, dz / dist, 10, 0xf43f5e)
          }
        } else {
          this.enemyCooldowns.set(entity.id, cd)
        }
      }
    }
  }

  private updateKnockback(dt: number): void {
    const b = this.world.bounds.value
    const zones = b.walkableZones

    for (const entity of this.world.getAllEntities()) {
      if (!entity.isAlive.value || !entity.isActive.value) continue
      if (entity.prefab === 'security-turret' || entity.meta.stationary === true) {
        entity.knockback.x = 0
        entity.knockback.z = 0
        continue
      }
      const kx = entity.knockback.x
      const kz = entity.knockback.z
      if (0.02 >= Math.abs(kx) && 0.02 >= Math.abs(kz)) {
        entity.knockback.x = 0
        entity.knockback.z = 0
        continue
      }

      const isInsideZones = (px: number, pz: number) =>
        !zones ||
        zones.length === 0 ||
        zones.some(
          (z) =>
            z.width * 0.5 >= Math.abs(px - z.x) &&
            z.depth * 0.5 >= Math.abs(pz - z.z)
        )

      const entityRadius = Math.max(0.45, Math.min(entity.size.x || 1, entity.size.z || 1) * 0.45)

      const nextX = entity.pos.x + kx * dt
      if (isInsideZones(nextX, entity.pos.z) && !this.isBlockedByObstacle(nextX, entity.pos.z, entityRadius)) {
        entity.pos.x = nextX
      } else {
        entity.knockback.x = 0
      }

      const nextZ = entity.pos.z + kz * dt
      if (isInsideZones(entity.pos.x, nextZ) && !this.isBlockedByObstacle(entity.pos.x, nextZ, entityRadius)) {
        entity.pos.z = nextZ
      } else {
        entity.knockback.z = 0
      }

      entity.pos.y = this.world.getElevationAt(entity.pos.x, entity.pos.z)

      // Экспоненциальное вязкое затухание импульса (тяжёлое трение о пол)
      const damping = Math.exp(-11 * dt)
      entity.knockback.x *= damping
      entity.knockback.z *= damping
    }
  }

  private spawnBullet(
    ownerId: string,
    startX: number,
    startZ: number,
    dirX: number,
    dirZ: number,
    damage: number,
    color: number,
    ttl = 1.5
  ): void {
    const id = `bullet-${++this.bulletSeq}`
    const speed = 18

    this.projectiles.push({
      id,
      ownerId,
      x: startX + dirX * 0.35,
      z: startZ + dirZ * 0.35,
      vx: dirX * speed,
      vz: dirZ * speed,
      damage,
      color,
      ttl,
    })
  }

  private updateProjectiles(dt: number): void {
    const { width, depth, walkableZones } = this.world.bounds.value
    let minX = -width * 0.5
    let maxX = width * 0.5
    let minZ = -depth * 0.5
    let maxZ = depth * 0.5

    if (walkableZones && walkableZones.length > 0) {
      for (const z of walkableZones) {
        minX = Math.min(minX, z.x - z.width * 0.5 - 2)
        maxX = Math.max(maxX, z.x + z.width * 0.5 + 2)
        minZ = Math.min(minZ, z.z - z.depth * 0.5 - 2)
        maxZ = Math.max(maxZ, z.z + z.depth * 0.5 + 2)
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]
      p.ttl -= dt
      p.x += p.vx * dt
      p.z += p.vz * dt

      const outOfBounds = p.x < minX || p.x > maxX || p.z < minZ || p.z > maxZ
      if (outOfBounds && p.ownerId === 'player' && p.ttl > 1.1) {
        this.debugLog.log('BULLET_OOB', 'Снаряд игрока мгновенно вышел за границы арены', {
          mission: this.scenarios.activeScenario.value?.id,
          bulletPos: { x: +p.x.toFixed(2), z: +p.z.toFixed(2) },
          bounds: { minX, maxX, minZ, maxZ },
        })
      }
      if (0 >= p.ttl || outOfBounds) {
        this.projectiles.splice(i, 1)
        continue
      }

      let hit = false
      for (const target of this.world.getAllEntities()) {
        if (target.id === p.ownerId) continue
        if (target.kind === 'trigger' || !target.isAlive.value || !target.isActive.value) continue
        if (target.kind === 'door' && target.state.value === 'open') continue
        if (target.kind === 'prop' && target.collisionMode.value !== 'solid') continue

        // Прострел перегородок (без учета триггерных зон)
        if (target.kind === 'door' && target.state.value === 'open') continue
        if (target.collisionMode.value !== 'solid' && target.kind !== 'enemy' && target.kind !== 'player') continue
        if (target.meta.bulletPassable) continue

        const minHalf = target.kind === 'enemy' ? 0.65 : 0.25

        const hitScale = target.meta.hidden ? 0.5 : 0.55
        const halfX = Math.max(minHalf, (target.size.x || 1) * hitScale)
        const halfZ = Math.max(minHalf, (target.size.z || 1) * hitScale)

        const offsetX = Math.abs(target.pos.x - p.x)
        const offsetZ = Math.abs(target.pos.z - p.z)

        const isCircleHit =
          target.collisionShape === 'circle' &&
          Math.hypot(target.pos.x - p.x, target.pos.z - p.z) <=
            Math.max(target.size.x || 1, target.size.z || 1) * 0.48

        const isBoxHit =
          target.collisionShape !== 'circle' &&
          halfX >= offsetX &&
          halfZ >= offsetZ

        if (isCircleHit || isBoxHit) {
          // Вылезающий зомби при каждом попадании пули в плесень (с кулдауном от очереди пулемёта)
          if (target.meta.spawnZombieOnHit) {
            const now = performance.now()
            const nextAllowedAt = Number(target.meta.nextZombieSpawnAt ?? 0)
            const spawnCount = Number(target.meta.zombieSpawnCount ?? 0)

            // Считаем, сколько зомби из этого куста сейчас живы, чтобы не перегрузить сцену
            let aliveFromMold = 0
            for (const ent of this.world.getAllEntities()) {
              if (ent.meta.parentMoldId === target.id && ent.isAlive.value) {
                aliveFromMold += 1
              }
            }

            if (now >= nextAllowedAt && aliveFromMold < 3) {
              target.meta.nextZombieSpawnAt = now + 1100
              target.meta.zombieSpawnCount = spawnCount + 1

              const player = this.world.getEntity('player')
              const toPlayerX = player ? player.pos.x - target.pos.x : -target.pos.x
              const toPlayerZ = player ? player.pos.z - target.pos.z : 0
              const len = Math.hypot(toPlayerX, toPlayerZ) || 1
              const dirX = toPlayerX / len
              const dirZ = toPlayerZ / len

              // Лёгкий боковой разброс, чтобы повторные зомби не спавнились строго друг в друге
              const sideJitter = ((spawnCount % 3) - 1) * 0.75
              const perpX = -dirZ
              const perpZ = dirX

              const clearance = Math.max(target.size.x || 1, target.size.z || 1) * 0.5 + 1.15
              let spawnX = target.pos.x + dirX * clearance + perpX * sideJitter
              let spawnZ = target.pos.z + dirZ * clearance + perpZ * sideJitter

              const zones = this.world.bounds.value.walkableZones
              if (zones && zones.length > 0) {
                const inside = zones.some(
                  (z) =>
                    z.width * 0.5 - 0.5 >= Math.abs(spawnX - z.x) &&
                    z.depth * 0.5 - 0.5 >= Math.abs(spawnZ - z.z)
                )
                if (!inside) {
                  spawnX = target.pos.x - Math.sign(target.pos.x || 1) * clearance
                  spawnZ = target.pos.z
                }
              }

              const isCocoon =
                target.meta.propStyle === 'egg-sac' || target.meta.spawnPrefab === 'spore-crawler'
              const spawnPrefab = String(target.meta.spawnPrefab ?? (isCocoon ? 'spore-crawler' : 'zombie'))

              this.world.spawn({
                id: `${target.id}-${isCocoon ? 'spider' : 'zombie'}-${spawnCount + 1}`,
                kind: 'enemy',
                prefab: spawnPrefab,
                position: { x: spawnX, y: target.pos.y, z: spawnZ },
                hp: isCocoon ? 95 : 75,
                size: isCocoon ? { x: 0.95, y: 0.85, z: 1.1 } : { x: 0.9, y: 1.7, z: 0.9 },
                color: isCocoon ? Number(target.color || 0xf97316) : 0x3f6212,
                collisionMode: 'passable',
                meta: {
                  parentMoldId: target.id,
                  noShoot: true,
                  chaseSpeed: isCocoon ? 5.9 : 5.2,
                  aggroRange: 34,
                  auraRadius: isCocoon ? 1.35 : 1.2,
                  auraDamage: isCocoon ? 16 : 14,
                  auraInterval: isCocoon ? 0.65 : 0.75,
                },
              })
              this.sound.playExplosion()

              // После выхода 3 пауков кокон визуально разрывается и перестаёт выпускать новых
              if (isCocoon && spawnCount + 1 >= 3) {
                target.state.value = 'ruptured'
                target.meta.spawnZombieOnHit = false
              }
            }
          }
          if (target.kind !== 'door' && target.kind !== 'prop' && !target.meta.noBulletDamage) {
            const wasAlive = target.isAlive.value
            const isBossTarget =
              target.prefab === 'juggernaut' ||
              target.prefab === 'fire-boss' ||
              target.prefab === 'hydra-boss' ||
              Boolean(target.meta.isBoss)

            // Точное попадание в центральный реактор/пасть босса наносит критический урон x1.35
            // Вычисляем минимальное расстояние от траектории пули до центра босса (ядра/пасти)
            const speedSq = p.vx * p.vx + p.vz * p.vz
            let coreDistSq = offsetX * offsetX + offsetZ * offsetZ
            if (speedSq > 0.001) {
              const relX = target.pos.x - p.x
              const relZ = target.pos.z - p.z
              const proj = (relX * p.vx + relZ * p.vz) / speedSq
              const closestX = p.x + p.vx * proj
              const closestZ = p.z + p.vz * proj
              coreDistSq = (target.pos.x - closestX) ** 2 + (target.pos.z - closestZ) ** 2
            }

            const coreRadius = Math.min(halfX, halfZ) * 0.38
            const isCriticalCoreHit = isBossTarget && coreRadius * coreRadius >= coreDistSq
            let finalDamage = isCriticalCoreHit ? Math.round(p.damage * 1.35) : p.damage

            // Поддержка внешних генераторов щита босса (meta.shieldPylons: string[])
            const shieldPylons = target.meta.shieldPylons as string[] | undefined
            if (shieldPylons && shieldPylons.length > 0) {
              const hasActivePylon = shieldPylons.some((id) => Boolean(this.world.getEntity(id)?.isAlive.value))
              target.meta.shieldActive = hasActivePylon
              if (hasActivePylon) {
                finalDamage = Math.max(1, Math.round(finalDamage * 0.15))
              }
            }

            // Чтоб шальная пуля не задела пользователя во время вставки
            if (target.id === 'player' && this.scenarios.isCutscene.value) continue

            const isStationary =
              target.prefab === 'security-turret' || target.meta.stationary === true
            const knockbackVec = isStationary ? { x: 0, z: 0 } : { x: p.vx, z: p.vz }

            this.world.damage(target.id, finalDamage, knockbackVec)

            if (p.ownerId === 'player' && target.kind === 'enemy') {
              this.shotsHit.value += 1
              this.totalDamageDealt.value += finalDamage
              if (wasAlive && !target.isAlive.value) {
                this.enemiesDefeated.value += 1

                // Если у босса включён флаг killMinionsOnDeath — уничтожаем всех споровых мутантов и отключаем очаги плесени
                if (target.meta.killMinionsOnDeath) {
                  for (const ent of this.world.getAllEntities()) {
                    if (ent.meta.spawnZombieOnHit) {
                      ent.meta.spawnZombieOnHit = false
                    }
                    if (
                      ent.id !== target.id &&
                      ent.kind === 'enemy' &&
                      ent.isAlive.value &&
                      (ent.meta.parentMoldId || ent.prefab === 'zombie' || ent.prefab === 'spore-crawler')
                    ) {
                      this.world.damage(ent.id, 99999, {
                        x: ent.pos.x - target.pos.x,
                        z: ent.pos.z - target.pos.z,
                      })
                    }
                  }
                }
              }
            }

            if (!target.isAlive.value) {
              this.sound.playExplosion()
            } else if (isBossTarget) {
              this.sound.playArmorHit()
            } else {
              this.sound.playHit(target.id === 'player')
            }
          }
          hit = true
          break
        }
      }

      if (hit) {
        this.projectiles.splice(i, 1)
      }
    }
  }

  private overdriveTimeLeft = 0

  private updatePickups(dt: number): void {
    if (this.teleportCooldown > 0) this.teleportCooldown -= dt

    if (this.overdriveRemainingSec.value > 0) {
      this.overdriveRemainingSec.value = Math.max(0, this.overdriveRemainingSec.value - dt)
    }

    const player = this.world.getEntity('player')
    if (!player || !player.isAlive.value) return

    for (const entity of this.world.getAllEntities()) {
      if (entity.kind !== 'trigger' || !entity.isActive.value) continue
      const pickupType = entity.meta.pickupType
      if (!pickupType) continue

      const dist = Math.hypot(player.pos.x - entity.pos.x, player.pos.z - entity.pos.z)
      if (dist <= 1.15) {
        if (pickupType === 'medkit') {
          if (player.hp.value >= player.maxHp) continue
          const heal = Number(entity.meta.healAmount ?? 40)
          player.hp.value = Math.min(player.maxHp, player.hp.value + heal)
          this.sound.playObjectiveUpdate()
          entity.isActive.value = false
          this.world.despawn(entity.id)
        } else if (pickupType === 'key') {
          entity.isAlive.value = false
          entity.isActive.value = false
          this.sound.playKeyPickup()
          this.world.despawn(entity.id)
        } else if (pickupType === 'overdrive') {
          this.overdriveRemainingSec.value = Number(entity.meta.durationSec ?? 10)
          this.sound.playTerminalHack()
          entity.isActive.value = false
          this.world.despawn(entity.id)
        } else if (pickupType === 'ammo-blaster') {
          const maxRes = this.WEAPON_SPECS.blaster.maxReserve
          if (this.blasterReserve.value >= maxRes) continue
          const amount = Number(entity.meta.ammoAmount ?? 24)
          this.blasterReserve.value = Math.min(maxRes, this.blasterReserve.value + amount)
          this.sound.playReloadFinish()
          entity.isActive.value = false
          this.world.despawn(entity.id)
        } else if (pickupType === 'weapon-plasma' || pickupType === 'ammo-plasma') {
          const isFirstPickup = !this.hasPlasmaWeapon.value
          if (isFirstPickup) {
            this.hasPlasmaWeapon.value = true
            this.switchWeapon('plasma')
          } else {
            const maxRes = this.WEAPON_SPECS.plasma.maxReserve
            if (this.plasmaReserve.value >= maxRes) continue
            const amount = Number(entity.meta.ammoAmount ?? 8)
            this.plasmaReserve.value = Math.min(maxRes, this.plasmaReserve.value + amount)
          }
          this.sound.playTerminalHack()
          this.sound.playReloadFinish()
          entity.isActive.value = false
          this.world.despawn(entity.id)
        } else if (pickupType === 'teleporter') {
          if (this.teleportCooldown > 0) continue
          const targetX = Number(entity.meta.targetX ?? 0)
          const targetZ = Number(entity.meta.targetZ ?? 0)
          player.pos.x = targetX
          player.pos.z = targetZ
          this.teleportCooldown = 1.2
          this.sound.playTerminalHack()
        } else if (pickupType === 'weapon-minigun' || pickupType === 'ammo-minigun') {
          const isFirstPickup = !this.hasMinigunWeapon.value
          if (isFirstPickup) {
            this.hasMinigunWeapon.value = true
            this.switchWeapon('minigun')
          } else {
            const maxRes = this.WEAPON_SPECS.minigun.maxReserve
            if (this.minigunReserve.value >= maxRes) continue
            const amount = Number(entity.meta.ammoAmount ?? 60)
            this.minigunReserve.value = Math.min(maxRes, this.minigunReserve.value + amount)
          }
          this.sound.playTerminalHack()
          this.sound.playReloadFinish()
          entity.isActive.value = false
          this.world.despawn(entity.id)
        }
      }
    }
  }

  public readonly WEAPON_SPECS: Record<
    WeaponType,
    { label: string; clipSize: number; maxReserve: number; reloadSec: number; cooldown: number }
  > = {
    blaster: { label: 'Карабин', clipSize: 12, maxReserve: 120, reloadSec: 1.05, cooldown: 0.26 },
    plasma: { label: 'Плазмоган', clipSize: 4, maxReserve: 32, reloadSec: 1.35, cooldown: 0.62 },
    minigun: { label: 'Пулемёт', clipSize: 60, maxReserve: 240, reloadSec: 1.55, cooldown: 0.085 },
  }

  public switchWeapon(next: WeaponType): void {
    if (next === 'plasma' && !this.hasPlasmaWeapon.value) return
    if (next === 'minigun' && !this.hasMinigunWeapon.value) return
    this.drawWeapon(true)
    if (this.currentWeapon.value === next) return
    this.cancelReload()
    this.currentWeapon.value = next
    this.sound.playObjectiveUpdate()
  }

  public toggleWeapon(): void {
    const available: WeaponType[] = ['blaster']
    if (this.hasPlasmaWeapon.value) available.push('plasma')
    if (this.hasMinigunWeapon.value) available.push('minigun')

    if (available.length <= 1) {
      this.drawWeapon(true)
      return
    }
    const idx = available.indexOf(this.currentWeapon.value)
    this.switchWeapon(available[(idx + 1) % available.length])
  }

  public cancelReload(): void {
    this.isReloading.value = false
    this.reloadProgress.value = 0
    this.reloadTimer = 0
  }

  public startReload(): void {
    if (this.isReloading.value) return
    const w = this.currentWeapon.value
    const spec = this.WEAPON_SPECS[w]
        const clipSig =
      w === 'blaster' ? this.blasterClip : w === 'plasma' ? this.plasmaClip : this.minigunClip
    const reserveSig =
      w === 'blaster' ? this.blasterReserve : w === 'plasma' ? this.plasmaReserve : this.minigunReserve

    if (clipSig.value >= spec.clipSize || reserveSig.value <= 0) return

    this.isReloading.value = true
    this.reloadDuration = this.overdriveRemainingSec.value > 0 ? spec.reloadSec * 0.6 : spec.reloadSec
    this.reloadTimer = this.reloadDuration
    this.reloadProgress.value = 0
    this.sound.playReloadStart()
  }

  private updateReload(dt: number): void {
    if (!this.isReloading.value) return

    this.reloadTimer -= dt
    this.reloadProgress.value = Math.min(1, Math.max(0, 1 - this.reloadTimer / this.reloadDuration))

    if (this.reloadTimer <= 0) {
      const w = this.currentWeapon.value
      const spec = this.WEAPON_SPECS[w]
      const clipSig =
        w === 'blaster' ? this.blasterClip : w === 'plasma' ? this.plasmaClip : this.minigunClip
      const reserveSig =
        w === 'blaster' ? this.blasterReserve : w === 'plasma' ? this.plasmaReserve : this.minigunReserve

      const needed = spec.clipSize - clipSig.value
      const loaded = Math.min(needed, reserveSig.value)

      this.engine.batch(() => {
        clipSig.value += loaded
        reserveSig.value -= loaded
        this.isReloading.value = false
        this.reloadProgress.value = 0
      })
      this.sound.playReloadFinish()
    }
  }

  private isBlockedByClosedDoor(x: number, z: number, radius = 0.45): boolean {
    for (const ent of this.world.getAllEntities()) {
      if (ent.kind !== 'door' || !ent.isActive.value || ent.state.value === 'open') continue
      // Терминалы (prefab === 'terminal') не являются сплошными стенами-воротами
      if (ent.prefab === 'terminal') continue

      const halfX = (ent.size.x || 1) * 0.5 + radius
      const halfZ = (ent.size.z || 1) * 0.5 + radius
      if (Math.abs(x - ent.pos.x) <= halfX && Math.abs(z - ent.pos.z) <= halfZ) {
        return true
      }
    }
    return false
  }

  private isBlockedByObstacle(x: number, z: number, radius = 0.45): boolean {
    for (const ent of this.world.getAllEntities()) {
      if (!ent.isActive.value) continue
      if (ent.collisionMode.value !== 'solid') continue
      if (ent.kind === 'door' && ent.state.value === 'open') continue
      if (ent.kind === 'player' || ent.kind === 'enemy') continue

      if (ent.collisionShape === 'circle') {
        const obsRadius = Math.max(ent.size.x || 1, ent.size.z || 1) * 0.46
        if (Math.hypot(x - ent.pos.x, z - ent.pos.z) <= obsRadius + radius) {
          return true
        }
        continue
      }

      const rawHalfX = (ent.size.x || 1) * 0.5
      const rawHalfZ = (ent.size.z || 1) * 0.5
      const rotY = Number(ent.meta.rotY ?? 0)

      const cos = Math.abs(Math.cos(rotY))
      const sin = Math.abs(Math.sin(rotY))
      const halfX = rawHalfX * cos + rawHalfZ * sin + radius
      const halfZ = rawHalfX * sin + rawHalfZ * cos + radius

      if (Math.abs(x - ent.pos.x) <= halfX && Math.abs(z - ent.pos.z) <= halfZ) {
        return true
      }
    }
    return false
  }

  public resetMissionStats(): void {
    this.shotsFired.value = 0
    this.shotsHit.value = 0
    this.enemiesDefeated.value = 0
    this.totalDamageDealt.value = 0
    this.hasMinigunWeapon.value = Boolean(this.scenarios.activeScenario.value?.unlockMinigun)
    this.minigunClip.value = 60
    this.minigunReserve.value = 60
  }
}

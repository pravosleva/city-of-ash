import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { InputService } from './InputService'
import { LoopService } from './LoopService'
import { WorldService } from './WorldService'
import { SoundService } from './SoundService'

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
}

export class CombatService extends BaseREServiceEnhanced {
  private readonly world = this.engine.inject(WorldService)
  private readonly loop = this.engine.inject(LoopService)
  private readonly input = this.engine.inject(InputService)
  private readonly sound = this.engine.inject(SoundService)

  public readonly overdriveRemainingSec = this.engine.signal<number>(0)

  private readonly projectiles: Projectile[] = []
  private lastAim = { x: 0, z: -1 }
  private playerCooldown = 0
  private readonly enemyCooldowns = new Map<string, number>()
  private bulletSeq = 0

  private readonly auraCooldowns = new Map<string, number>()

  // Вызывайте this.updateHazardAuras(dt) внутри loop.onFrame((dt) => { ... }) в onInit()
  private updateHazardAuras(dt: number): void {
    const player = this.world.getEntity('player')
    if (!player || !player.isAlive.value) return

    for (const entity of this.world.getAllEntities()) {
      if (entity.kind !== 'enemy' || !entity.isAlive.value || !entity.isActive.value) continue

      const auraRadius = Number(entity.meta.auraRadius ?? 0)
      if (0 >= auraRadius) continue

      const dist = Math.hypot(player.pos.x - entity.pos.x, player.pos.z - entity.pos.z)
      if (auraRadius >= dist) {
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

    this.engine.effect(() => {
      if (this.world.entityIds.value.length === 0) {
        this.overdriveRemainingSec.value = 0
        this.projectiles.length = 0
        this.playerCooldown = 0
        this.enemyCooldowns.clear()
        this.auraCooldowns.clear()
      }
    })

    this.loop.onFrame((dt) => {
      this.updatePickups(dt)
      this.updateAim()
      this.handlePlayerShooting(dt)
      this.updateEnemyAi(dt)
      this.updateHazardAuras(dt)
      this.updateProjectiles(dt)
    })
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
    if (this.playerCooldown > 0) this.playerCooldown -= dt

    const isFps = this.input.cameraMode.value === 'fps'
    const wantsShoot = isFps
      ? this.input.isMouseDown || this.input.isPressed('Space')
      : this.input.isPressed('Space')

    if (!wantsShoot || this.playerCooldown > 0) return

    const player = this.world.getEntity('player')
    if (!player || !player.isAlive.value) return

    const isOverdrive = this.overdriveRemainingSec.value > 0
    this.playerCooldown = isOverdrive ? 0.14 : 0.28
    player.meta.lastShotAt = performance.now()
    player.meta.lastShotOverdrive = isOverdrive
    this.sound.playShoot()
    this.spawnBullet(
      'player',
      player.pos.x,
      player.pos.z,
      this.lastAim.x,
      this.lastAim.z,
      isOverdrive ? 25 : 20,
      isOverdrive ? 0xfbbf24 : 0x38bdf8
    )
  }

  private updateEnemyAi(dt: number): void {
    const player = this.world.getEntity('player')
    if (!player || !player.isAlive.value) return

    for (const entity of this.world.getAllEntities()) {
      if (entity.kind !== 'enemy' || !entity.isAlive.value || !entity.isActive.value) continue

      const dx = player.pos.x - entity.pos.x
      const dz = player.pos.z - entity.pos.z
      const dist = Math.hypot(dx, dz)

      if (11 >= dist && dist > 0.1) {
        if (entity.meta.noShoot) continue

        const cd = (this.enemyCooldowns.get(entity.id) ?? 1.2) - dt
        if (0 >= cd) {
          this.enemyCooldowns.set(entity.id, 1.4)
          this.sound.playEnemyShoot()
          this.spawnBullet(
            entity.id,
            entity.pos.x,
            entity.pos.z,
            dx / dist,
            dz / dist,
            10,
            0xf43f5e
          )
        } else {
          this.enemyCooldowns.set(entity.id, cd)
        }
      }
    }
  }

  private spawnBullet(
    ownerId: string,
    startX: number,
    startZ: number,
    dirX: number,
    dirZ: number,
    damage: number,
    color: number
  ): void {
    const id = `bullet-${++this.bulletSeq}`
    const speed = 18

    this.projectiles.push({
      id,
      ownerId,
      x: startX + dirX * 0.8,
      z: startZ + dirZ * 0.8,
      vx: dirX * speed,
      vz: dirZ * speed,
      damage,
      color,
      ttl: 1.5,
    })
  }

  private updateProjectiles(dt: number): void {
    const { width, depth } = this.world.bounds.value
    const maxX = width * 0.5
    const maxZ = depth * 0.5

    for (let i = this.projectiles.length - 1; i + 1 > 0; i--) {
      const p = this.projectiles[i]
      p.ttl -= dt
      p.x += p.vx * dt
      p.z += p.vz * dt

      const outOfBounds = Math.abs(p.x) > maxX || Math.abs(p.z) > maxZ
      if (0 >= p.ttl || outOfBounds) {
        this.projectiles.splice(i, 1)
        continue
      }

      let hit = false
      for (const target of this.world.getAllEntities()) {
        if (target.id === p.ownerId) continue
        if (target.kind === 'trigger' || target.kind === 'prop' || !target.isAlive.value) continue
        if (target.kind === 'door' && target.state.value === 'open') continue

        const hitRadius = Math.max(target.size.x, target.size.z) * 0.65
        if (hitRadius >= Math.hypot(target.pos.x - p.x, target.pos.z - p.z)) {
          if (target.kind !== 'door' && !target.meta.noBulletDamage) {
            this.world.damage(target.id, p.damage, { x: p.vx, z: p.vz })
            if (!target.isAlive.value) {
              this.sound.playExplosion()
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
        } else if (pickupType === 'overdrive') {
          this.overdriveRemainingSec.value = Number(entity.meta.durationSec ?? 10)
          this.sound.playTerminalHack()
          entity.isActive.value = false
          this.world.despawn(entity.id)
        }
      }
    }
  }

}

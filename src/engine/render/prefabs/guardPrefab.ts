import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import { clampWallSplatter, type WallBounds } from './bloodWallSplatter'
import type { PrefabBuilder } from './types'

interface DropletState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
}

export const buildGuardPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const armorColor = entity.color || 0xf43f5e
  const uniformMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const darkGearMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const plateMat = new THREE.MeshLambertMaterial({
    color: armorColor,
    emissive: 0xffedd5,
    emissiveIntensity: 0,
  })
  const visorMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const rifleLampMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  })

  const disposables: Array<{ dispose: () => void }> = [
    uniformMat,
    darkGearMat,
    steelMat,
    plateMat,
    visorMat,
    rifleLampMat,
    flashMat,
  ]

  // 1. Ноги в тактических берцах и наколенниках
  const legGeo = new THREE.BoxGeometry(0.19, 0.56, 0.21)
  const bootGeo = new THREE.BoxGeometry(0.21, 0.14, 0.28)
  const kneeGeo = new THREE.BoxGeometry(0.21, 0.13, 0.06)
  disposables.push(legGeo, bootGeo, kneeGeo)

  const leftLegPivot = new THREE.Group()
  leftLegPivot.position.set(-0.16, 0.58, 0)
  const rightLegPivot = new THREE.Group()
  rightLegPivot.position.set(0.16, 0.58, 0)

  const createLeg = () => {
    const g = new THREE.Group()
    const leg = new THREE.Mesh(legGeo, uniformMat)
    leg.position.y = -0.26
    const boot = new THREE.Mesh(bootGeo, darkGearMat)
    boot.position.set(0, -0.51, 0.03)
    const knee = new THREE.Mesh(kneeGeo, steelMat)
    knee.position.set(0, -0.24, 0.11)
    g.add(leg, boot, knee)
    return g
  }

  leftLegPivot.add(createLeg())
  rightLegPivot.add(createLeg())
  bodyGroup.add(leftLegPivot, rightLegPivot)

  // 2. Торс, тактический бронежилет, наплечники и спинной ранец связи
  const torsoGeo = new THREE.BoxGeometry(0.56, 0.64, 0.34)
  const vestFrontGeo = new THREE.BoxGeometry(0.46, 0.46, 0.08)
  const backpackGeo = new THREE.BoxGeometry(0.38, 0.44, 0.16)
  const antennaGeo = new THREE.CylinderGeometry(0.015, 0.02, 0.34, 6)
  const pauldronGeo = new THREE.BoxGeometry(0.2, 0.22, 0.32)
  disposables.push(torsoGeo, vestFrontGeo, backpackGeo, antennaGeo, pauldronGeo)

  const torso = new THREE.Mesh(torsoGeo, uniformMat)
  torso.position.y = 0.92

  const vestFront = new THREE.Mesh(vestFrontGeo, plateMat)
  vestFront.position.set(0, 0.95, 0.18)

  const backpack = new THREE.Mesh(backpackGeo, darkGearMat)
  backpack.position.set(0, 0.96, -0.22)

  const antenna = new THREE.Mesh(antennaGeo, steelMat)
  antenna.position.set(-0.12, 1.32, -0.25)

  const leftPauldron = new THREE.Mesh(pauldronGeo, plateMat)
  leftPauldron.position.set(-0.36, 1.14, 0)
  leftPauldron.rotation.z = 0.18

  const rightPauldron = new THREE.Mesh(pauldronGeo, plateMat)
  rightPauldron.position.set(0.36, 1.14, 0)
  rightPauldron.rotation.z = -0.18

  bodyGroup.add(torso, vestFront, backpack, antenna, leftPauldron, rightPauldron)

  // 3. Тактический шлем со светящимся визором
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.44, 0.02)

  const helmetGeo = new THREE.BoxGeometry(0.36, 0.34, 0.38)
  const visorGeo = new THREE.BoxGeometry(0.3, 0.1, 0.05)
  const earCupGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10)
  earCupGeo.rotateZ(Math.PI / 2)
  const crestGeo = new THREE.BoxGeometry(0.08, 0.07, 0.34)
  disposables.push(helmetGeo, visorGeo, earCupGeo, crestGeo)

  const helmet = new THREE.Mesh(helmetGeo, plateMat)
  const visor = new THREE.Mesh(visorGeo, visorMat)
  visor.position.set(0, 0.01, 0.195)

  const crest = new THREE.Mesh(crestGeo, darkGearMat)
  crest.position.set(0, 0.19, 0)

  const earL = new THREE.Mesh(earCupGeo, darkGearMat)
  earL.position.set(-0.19, 0.01, 0)
  const earR = new THREE.Mesh(earCupGeo, darkGearMat)
  earR.position.set(0.19, 0.01, 0)

  headGroup.add(helmet, visor, crest, earL, earR)
  root.add(headGroup)

  // 4. Руки и тактическая штурмовая винтовка
  const armGeo = new THREE.BoxGeometry(0.15, 0.48, 0.16)
  const rifleBodyGeo = new THREE.BoxGeometry(0.09, 0.14, 0.68)
  const rifleBarrelGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.24, 8)
  rifleBarrelGeo.rotateX(Math.PI / 2)
  const magGeo = new THREE.BoxGeometry(0.06, 0.18, 0.1)
  const sightGeo = new THREE.BoxGeometry(0.06, 0.06, 0.14)
  const flashGeo = new THREE.SphereGeometry(0.14, 8, 8)
  disposables.push(armGeo, rifleBodyGeo, rifleBarrelGeo, magGeo, sightGeo, flashGeo)

  const leftArm = new THREE.Mesh(armGeo, uniformMat)
  leftArm.position.set(-0.34, 0.94, 0.16)
  leftArm.rotation.x = -0.75
  leftArm.rotation.z = -0.25

  const rightArm = new THREE.Mesh(armGeo, uniformMat)
  rightArm.position.set(0.34, 0.94, 0.14)
  rightArm.rotation.x = -0.65

  const rifleGroup = new THREE.Group()
  rifleGroup.position.set(0.24, 0.88, 0.42)

  const rifleBody = new THREE.Mesh(rifleBodyGeo, darkGearMat)
  const rifleBarrel = new THREE.Mesh(rifleBarrelGeo, steelMat)
  rifleBarrel.position.set(0, 0.02, 0.44)

  const mag = new THREE.Mesh(magGeo, steelMat)
  mag.position.set(0, -0.12, 0.06)
  mag.rotation.x = 0.2

  const sight = new THREE.Mesh(sightGeo, rifleLampMat)
  sight.position.set(0, 0.1, -0.02)

  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat)
  muzzleFlash.position.set(0, 0.02, 0.62)
  muzzleFlash.visible = false

  rifleGroup.add(rifleBody, rifleBarrel, mag, sight, muzzleFlash)
  bodyGroup.add(leftArm, rightArm, rifleGroup)

  // 5. Пул брызг, луж и настенных пятен (с polygonOffset против мерцания)
  const DROPLET_POOL_SIZE = 28
  const PUDDLE_POOL_SIZE = 28
  const splashGeo = new THREE.SphereGeometry(0.055, 6, 6)
  const puddleGeo = new THREE.CircleGeometry(0.19, 10)

  const splashMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c })
    const puddleMat = new THREE.MeshBasicMaterial({
    color: 0x7f1d1d,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  })
  disposables.push(splashGeo, puddleGeo, splashMat, puddleMat)

  const droplets: DropletState[] = []
  for (let i = 0; DROPLET_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(splashGeo, splashMat)
    mesh.visible = false
    root.add(mesh)
    droplets.push({ mesh, active: false, vx: 0, vy: 0, vz: 0 })
  }

  const puddles: THREE.Mesh[] = []
  for (let i = 0; PUDDLE_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(puddleGeo, puddleMat)
    mesh.visible = false
    puddles.push(mesh)
  }

  let dropletCursor = 0
  let puddleCursor = 0
    const findWallHit = (
    worldX: number,
    worldY: number,
    worldZ: number,
    pad = 0.05
  ): { x: number; z: number; nx: number; nz: number; wall: WallBounds } | null => {
    for (const ent of world.getAllEntities()) {
      if (ent.kind !== 'prop' || ent.collisionMode.value !== 'solid' || !ent.isActive.value) continue
      if (ent.meta.hidden) continue
      // Пропускаем круглые/низкие объекты (фонтаны, деревья, бочки, ограждения), чтобы пятна не зависали в воздухе по AABB
      if (ent.collisionShape === 'circle' || ent.meta.propStyle === 'park-fountain' || (ent.size.y || 2) < 1.6) continue

      const halfX = (ent.size.x || 1) * 0.5
      const halfZ = (ent.size.z || 1) * 0.5
      const minY = ent.pos.y
      const maxY = ent.pos.y + (ent.size.y || 2)
      if (minY > worldY || worldY > maxY) continue

      const dx = worldX - ent.pos.x
      const dz = worldZ - ent.pos.z
      const penX = halfX + pad - Math.abs(dx)
      const penZ = halfZ + pad - Math.abs(dz)

      if (penX > 0 && penZ > 0) {
        const wall: WallBounds = {
          posX: ent.pos.x,
          posY: ent.pos.y,
          posZ: ent.pos.z,
          sizeX: ent.size.x || 1,
          sizeY: ent.size.y || 2,
          sizeZ: ent.size.z || 1,
        }
        if (penZ >= penX) {
          const nx = dx >= 0 ? 1 : -1
          return { x: ent.pos.x + nx * (halfX + 0.015), z: worldZ, nx, nz: 0, wall }
        } else {
          const nz = dz >= 0 ? 1 : -1
          return { x: worldX, z: ent.pos.z + nz * (halfZ + 0.015), nx: 0, nz, wall }
        }
      }
    }
    return null
  }

  const spawnSplashBurst = (count: number, power: number, spreadWidth = 1.4) => {
    const dirX = entity.lastHitDir.x
    const dirZ = entity.lastHitDir.z
    const host = root.parent ?? root
    const isWorldHost = host !== root

    for (let i = 0; count > i; i++) {
      const slot = droplets[dropletCursor]
      dropletCursor = (dropletCursor + 1) % DROPLET_POOL_SIZE

      if (slot.mesh.parent !== host) {
        host.add(slot.mesh)
      }

      slot.active = true
      slot.mesh.visible = true
      slot.mesh.position.set(
        (isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.25,
        (isWorldHost ? entity.pos.y : 0) + 0.95 + Math.random() * 0.45,
        (isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.25
      )

      const spread = (Math.random() - 0.5) * spreadWidth
      slot.vx = (dirX + -dirZ * spread) * (power * (0.65 + Math.random() * 0.8))
      slot.vz = (dirZ + dirX * spread) * (power * (0.65 + Math.random() * 0.8))
      slot.vy = 2.0 + Math.random() * (power * 0.9)
    }
  }

  const placePuddle = (
    worldX: number,
    worldZ: number,
    scaleX = 1,
    scaleZ = 1,
    yaw = Math.random() * Math.PI * 2,
    wallNormal?: { x: number; z: number },
    worldY?: number,
    wallBounds?: WallBounds
  ) => {
    const puddle = puddles[puddleCursor]
    puddleCursor = (puddleCursor + 1) % PUDDLE_POOL_SIZE

    const host = root.parent ?? root
    if (puddle.parent !== host) {
      host.add(puddle)
    }
    const isWorldHost = host !== root

    if (wallNormal) {
      const rawY = worldY ?? entity.pos.y + 0.8
      const clamped = wallBounds
        ? clampWallSplatter(
            worldX,
            rawY,
            worldZ,
            wallNormal.x,
            wallNormal.z,
            scaleX,
            scaleZ,
            wallBounds
          )
        : { x: worldX, y: rawY, z: worldZ, scaleX, scaleY: scaleZ, visible: true }

      if (!clamped.visible) return

      puddle.visible = true
      puddle.position.set(
        isWorldHost ? clamped.x : clamped.x - entity.pos.x,
        isWorldHost ? clamped.y : clamped.y - entity.pos.y,
        isWorldHost ? clamped.z : clamped.z - entity.pos.z
      )
      puddle.rotation.set(0, Math.atan2(wallNormal.x, wallNormal.z), 0)
      puddle.scale.set(clamped.scaleX, clamped.scaleY, 1)
      return
    }

    const groundY = world.getElevationAt(worldX, worldZ)
    const baseR = 0.19
    let finalX = worldX
    let finalZ = worldZ
    let finalScaleX = scaleX
    let finalScaleZ = scaleZ
    const checkR = baseR * Math.max(scaleX, scaleZ)

    const dropPosX = groundY - 0.1 > world.getElevationAt(finalX + checkR, finalZ)
    const dropNegX = groundY - 0.1 > world.getElevationAt(finalX - checkR, finalZ)
    const dropPosZ = groundY - 0.1 > world.getElevationAt(finalX, finalZ + checkR)
    const dropNegZ = groundY - 0.1 > world.getElevationAt(finalX, finalZ - checkR)

    if (dropPosX && !dropNegX) finalX -= checkR * 0.85
    else if (dropNegX && !dropPosX) finalX += checkR * 0.85

    if (dropPosZ && !dropNegZ) finalZ -= checkR * 0.85
    else if (dropNegZ && !dropPosZ) finalZ += checkR * 0.85

    const stillOverhangs =
      groundY - 0.1 > world.getElevationAt(finalX + checkR, finalZ) ||
      groundY - 0.1 > world.getElevationAt(finalX - checkR, finalZ) ||
      groundY - 0.1 > world.getElevationAt(finalX, finalZ + checkR) ||
      groundY - 0.1 > world.getElevationAt(finalX, finalZ - checkR)

    if (stillOverhangs) {
      finalScaleX *= 0.55
      finalScaleZ *= 0.55
    }

        puddle.visible = true
    puddle.position.set(
      isWorldHost ? finalX : finalX - entity.pos.x,
      (isWorldHost ? groundY : groundY - entity.pos.y) + 0.072 + (puddleCursor % 5) * 0.001,
      isWorldHost ? finalZ : finalZ - entity.pos.z
    )
    puddle.rotation.set(-Math.PI / 2, 0, yaw)
    puddle.scale.set(finalScaleX, finalScaleZ, 1)
  }

  let prevHp = entity.hp.value
  let hasDied = false
  let deathMode: 'none' | 'head-slide' | 'heavy-splatter' = 'none'
  let headSettled = false
  let hitFlashTimer = 0
  let hitTiltX = 0
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let lastSmearX = 0
  let lastSmearZ = 0
  const phaseOffset = (entity.pos.x + entity.pos.z) * 0.6
  const headVel = { x: 0, y: 0, z: 0 }
  const headRotVel = { x: 0, y: 0, z: 0 }

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        const isFatal = 0 >= hp
        hitFlashTimer = 0.085
        hitTiltX = -0.22
        if (!isFatal) {
          spawnSplashBurst(5, 3.1, 1.3)
        } else {
          deathMode = Math.random() < 0.5 ? 'head-slide' : 'heavy-splatter'
          if (deathMode === 'head-slide') {
            spawnSplashBurst(12, 4.6, 0.95)
          } else {
            spawnSplashBurst(24, 5.4, 2.1)
          }
        }
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value
      if (alive && hasDied) {
        hasDied = false
        deathMode = 'none'
        headSettled = false
        visorMat.color.setHex(0xfef08a)
        headGroup.visible = true
        headGroup.position.set(0, 1.44, 0.02)
        headGroup.rotation.set(0, 0, 0)
        for (const d of droplets) {
          d.active = false
          d.mesh.visible = false
        }
        for (const p of puddles) {
          p.visible = false
        }
      }
      if (!alive && !hasDied && active) {
        hasDied = true
        visorMat.color.setHex(0x1e293b)
        if (deathMode === 'head-slide') {
          headGroup.visible = true
          headSettled = false
          const hitLen = Math.hypot(entity.lastHitDir.x, entity.lastHitDir.z) || 1
          const dirX = entity.lastHitDir.x / hitLen
          const dirZ = entity.lastHitDir.z / hitLen
          const jitter = (Math.random() - 0.5) * 0.35
          const launchX = dirX - dirZ * jitter
          const launchZ = dirZ + dirX * jitter
          const speed = 5.4 + Math.random() * 1.8
          headVel.x = launchX * speed
          headVel.y = 4.4 + Math.random() * 1.1
          headVel.z = launchZ * speed
          headRotVel.x = (Math.random() - 0.5) * 14
          headRotVel.z = (Math.random() - 0.5) * 14
          lastSmearX = headGroup.position.x
          lastSmearZ = headGroup.position.z
        } else {
          headGroup.visible = false
        }
      }
      if (!alive) {
        muzzleFlash.visible = false
      }
      bodyGroup.visible = alive
      const hasActiveDrops = droplets.some((d) => d.active)
      const hasVisiblePuddles = puddles.some((p) => p.visible)
      root.visible =
        active && (alive || hasDied || hasActiveDrops || hasVisiblePuddles)
    }),
    () => {
      for (const d of droplets) {
        d.mesh.parent?.remove(d.mesh)
      }
      for (const p of puddles) {
        p.parent?.remove(p)
      }
      for (const item of disposables) {
        item.dispose()
      }
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      for (const drop of droplets) {
        if (!drop.active) continue
        drop.vy -= 15 * dt
        drop.mesh.position.x += drop.vx * dt
        drop.mesh.position.y += drop.vy * dt
        drop.mesh.position.z += drop.vz * dt

        const isWorldDrop = drop.mesh.parent !== root
        const worldX = isWorldDrop ? drop.mesh.position.x : entity.pos.x + drop.mesh.position.x
        const worldY = isWorldDrop ? drop.mesh.position.y : entity.pos.y + drop.mesh.position.y
        const worldZ = isWorldDrop ? drop.mesh.position.z : entity.pos.z + drop.mesh.position.z

        const wallHit = findWallHit(worldX, worldY, worldZ, 0.04)
        if (wallHit) {
          const isHeavy = deathMode === 'heavy-splatter'
          const r = (isHeavy ? 0.9 : 0.6) + Math.random() * 0.65
          placePuddle(
            wallHit.x,
            wallHit.z,
            r,
            r * 1.25,
            0,
            { x: wallHit.nx, z: wallHit.nz },
            worldY,
            wallHit.wall
          )
          drop.active = false
          drop.mesh.visible = false
          continue
        }

        const groundY = world.getElevationAt(worldX, worldZ)
        const targetY = isWorldDrop ? groundY + 0.02 : groundY - entity.pos.y + 0.02
        if (targetY >= drop.mesh.position.y) {
          const isHeavy = deathMode === 'heavy-splatter'
          const r = (isHeavy ? 0.95 : 0.65) + Math.random() * (isHeavy ? 1.35 : 0.85)
          placePuddle(worldX, worldZ, r, r)
drop.active = false
drop.mesh.visible = false
}
}
if (entity.isAlive.value) {
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
plateMat.emissiveIntensity = (hitFlashTimer / 0.085) * 0.72
} else {
plateMat.emissiveIntensity = 0
}
hitTiltX *= Math.exp(-15 * dt)
bodyGroup.rotation.x = hitTiltX
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
if (shotAgeMs >= 0 && 110 > shotAgeMs) {
const k = 1 - shotAgeMs / 110
muzzleFlash.visible = true
muzzleFlash.scale.setScalar(0.65 + k * 0.85)
rifleGroup.position.z = 0.42 - k * 0.12
} else {
muzzleFlash.visible = false
rifleGroup.position.z = 0.42
}
const movedDist = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving = movedDist > 0.004
if (isMoving) {
const stride = Math.sin(elapsed * 12 + phaseOffset) * 0.55
leftLegPivot.rotation.x = stride
rightLegPivot.rotation.x = -stride
bodyGroup.position.y = Math.abs(Math.sin(elapsed * 12 + phaseOffset)) * 0.04
} else {
leftLegPivot.rotation.x = 0
rightLegPivot.rotation.x = 0
bodyGroup.position.y = Math.sin(elapsed * 2.5 + phaseOffset) * 0.015
}
headGroup.position.y = 1.44 + bodyGroup.position.y
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
const dist = Math.hypot(dx, dz)
if (dist > 0.1 && 14 >= dist) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - bodyGroup.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
bodyGroup.rotation.y += diff * Math.min(1, dt * 8)
headGroup.rotation.y = bodyGroup.rotation.y
return
}
}
headGroup.rotation.y = bodyGroup.rotation.y + Math.sin(elapsed * 1.4 + phaseOffset) * 0.45
return
}
if (deathMode === 'head-slide' && !headSettled) {
const localBaseY =
world.getElevationAt(entity.pos.x + headGroup.position.x, entity.pos.z + headGroup.position.z) -
entity.pos.y
const floorY = localBaseY + 0.18
const onGround = floorY + 0.01 >= headGroup.position.y
if (!onGround) {
headVel.y -= 15 * dt
}
headGroup.position.x += headVel.x * dt
headGroup.position.y += headVel.y * dt
headGroup.position.z += headVel.z * dt
headGroup.rotation.x += headRotVel.x * dt
headGroup.rotation.z += headRotVel.z * dt
const worldHeadX = entity.pos.x + headGroup.position.x
const worldHeadY = entity.pos.y + headGroup.position.y
const worldHeadZ = entity.pos.z + headGroup.position.z
const headWallHit = findWallHit(worldHeadX, worldHeadY, worldHeadZ, 0.16)
if (headWallHit) {
placePuddle(
headWallHit.x,
headWallHit.z,
1.15,
1.15,
0,
{ x: headWallHit.nx, z: headWallHit.nz },
worldHeadY,
headWallHit.wall
)
if (headWallHit.nx !== 0) {
headGroup.position.x = headWallHit.x + headWallHit.nx * 0.16 - entity.pos.x
headVel.x = -headVel.x * 0.35
}
if (headWallHit.nz !== 0) {
headGroup.position.z = headWallHit.z + headWallHit.nz * 0.16 - entity.pos.z
headVel.z = -headVel.z * 0.35
}
}
if (floorY >= headGroup.position.y) {
headGroup.position.y = floorY
if (Math.abs(headVel.y) > 1.4) {
headVel.y = -headVel.y * 0.28
} else {
headVel.y = 0
}
const slideFriction = Math.exp(-3.6 * dt)
headVel.x *= slideFriction
headVel.z *= slideFriction
headRotVel.x *= slideFriction
headRotVel.z *= slideFriction
const smearDist = Math.hypot(
headGroup.position.x - lastSmearX,
headGroup.position.z - lastSmearZ
)
const horizSpeed = Math.hypot(headVel.x, headVel.z)
if (smearDist >= 0.16 && horizSpeed > 0.25) {
const smearYaw = Math.atan2(headVel.x, headVel.z)
const streakStretch = Math.min(2.4, 1.15 + horizSpeed * 0.28)
placePuddle(
entity.pos.x + headGroup.position.x,
entity.pos.z + headGroup.position.z,
0.72,
streakStretch,
smearYaw
)
lastSmearX = headGroup.position.x
lastSmearZ = headGroup.position.z
}
if (0.18 >= horizSpeed && headVel.y === 0) {
headVel.x = 0
headVel.z = 0
headSettled = true
}
}
}
},
}
}
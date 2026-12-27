import * as THREE from 'three'
import { WorldService } from '../../engine/core/WorldService'
import { clampWallSplatter, type WallBounds } from '../../engine/render/prefabs/bloodWallSplatter'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

interface DropletState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
}

export const buildZombiePrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const skinMat = new THREE.MeshLambertMaterial({
    color: 0x65a30d,
    emissive: 0xd9f99d,
    emissiveIntensity: 0,
  })
  const coatMat = new THREE.MeshLambertMaterial({
    color: entity.color || 0x334155,
    emissive: 0xffedd5,
    emissiveIntensity: 0,
  })
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const woundMat = new THREE.MeshLambertMaterial({ color: 0x991b1b })
  const darkMouthMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })

  const disposables: Array<{ dispose: () => void }> = [
    skinMat,
    coatMat,
    pantsMat,
    eyeMat,
    woundMat,
    darkMouthMat,
  ]

  // 1. Ноги (шаркающая походка)
  const legGeo = new THREE.BoxGeometry(0.2, 0.56, 0.22)
  disposables.push(legGeo)

  const leftLeg = new THREE.Mesh(legGeo, pantsMat)
  leftLeg.position.set(-0.16, 0.28, 0)
  const rightLeg = new THREE.Mesh(legGeo, pantsMat)
  rightLeg.position.set(0.16, 0.28, 0)
  bodyGroup.add(leftLeg, rightLeg)

  // 2. Сгорбленный торс в порванной куртке со следами крови
  const torsoGeo = new THREE.BoxGeometry(0.58, 0.64, 0.36)
  const stainGeo = new THREE.BoxGeometry(0.26, 0.24, 0.38)
  const collarGeo = new THREE.BoxGeometry(0.46, 0.12, 0.38)
  disposables.push(torsoGeo, stainGeo, collarGeo)

  const torso = new THREE.Mesh(torsoGeo, coatMat)
  torso.position.set(0, 0.88, 0.04)
  torso.rotation.x = 0.18

  const stain = new THREE.Mesh(stainGeo, woundMat)
  stain.position.set(-0.08, 0.92, 0.05)
  stain.rotation.x = 0.18

  const collar = new THREE.Mesh(collarGeo, pantsMat)
  collar.position.set(0, 1.18, 0.08)
  collar.rotation.x = 0.18

  bodyGroup.add(torso, stain, collar)

  // 3. Вытянутые вперёд руки с разорванными рукавами (направлены вдоль +Z)
  const sleeveGeo = new THREE.BoxGeometry(0.18, 0.18, 0.26)
  const forearmGeo = new THREE.BoxGeometry(0.14, 0.14, 0.36)
  disposables.push(sleeveGeo, forearmGeo)

  const leftArmGroup = new THREE.Group()
  leftArmGroup.position.set(-0.36, 1.04, 0.12)
  const leftSleeve = new THREE.Mesh(sleeveGeo, coatMat)
  leftSleeve.position.set(0, 0, 0.1)
  const leftForearm = new THREE.Mesh(forearmGeo, skinMat)
  leftForearm.position.set(0, -0.02, 0.34)
  leftArmGroup.add(leftSleeve, leftForearm)

  const rightArmGroup = new THREE.Group()
  rightArmGroup.position.set(0.36, 1.02, 0.12)
  const rightSleeve = new THREE.Mesh(sleeveGeo, coatMat)
  rightSleeve.position.set(0, 0, 0.1)
  const rightForearm = new THREE.Mesh(forearmGeo, skinMat)
  rightForearm.position.set(0, -0.02, 0.36)
  rightArmGroup.add(rightSleeve, rightForearm)

  bodyGroup.add(leftArmGroup, rightArmGroup)

  // 4. Голова со светящимися глазами и отвисшей челюстью (в root, чтобы отлетала при гибели!)
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.4, 0.12)

  const headGeo = new THREE.BoxGeometry(0.34, 0.28, 0.34)
  const jawGeo = new THREE.BoxGeometry(0.26, 0.1, 0.28)
  const mouthGeo = new THREE.BoxGeometry(0.22, 0.06, 0.06)
  const eyeGeo = new THREE.BoxGeometry(0.065, 0.045, 0.04)
  disposables.push(headGeo, jawGeo, mouthGeo, eyeGeo)

  const head = new THREE.Mesh(headGeo, skinMat)
  head.position.y = 0.03

  const jaw = new THREE.Mesh(jawGeo, skinMat)
  jaw.position.set(0, -0.14, 0.02)
  jaw.rotation.x = 0.22

  const mouth = new THREE.Mesh(mouthGeo, darkMouthMat)
  mouth.position.set(0, -0.1, 0.16)

  const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
  eyeL.position.set(-0.08, 0.06, 0.175)
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat)
  eyeR.position.set(0.08, 0.06, 0.175)

  headGroup.add(head, jaw, mouth, eyeL, eyeR)
  root.add(headGroup)

  // 5. Пул сферических брызг, луж на полу и вертикальных пятен крови на стенах
  const DROPLET_POOL_SIZE = 28
  const PUDDLE_POOL_SIZE = 28
  const splashGeo = new THREE.SphereGeometry(0.055, 6, 6)
  const puddleGeo = new THREE.CircleGeometry(0.19, 10)

  const splashMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c })
  const puddleMat = new THREE.MeshBasicMaterial({
    color: 0x7f1d1d,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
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
    mesh.frustumCulled = false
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
    const spawnSplashBurst = (count: number, power: number, spreadWidth = 1.45) => {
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
        (isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.28,
        (isWorldHost ? entity.pos.y : 0) + 0.95 + Math.random() * 0.45,
        (isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.28
      )

      const spread = (Math.random() - 0.5) * spreadWidth
      slot.vx = (dirX + -dirZ * spread) * (power * (0.65 + Math.random() * 0.8))
      slot.vz = (dirZ + dirX * spread) * (power * (0.65 + Math.random() * 0.8))
      slot.vy = 2.1 + Math.random() * (power * 0.9)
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
      (isWorldHost ? groundY : groundY - entity.pos.y) + 0.085 + (puddleCursor % 5) * 0.001,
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
  let lastSmearX = 0
  let lastSmearZ = 0
  const headVel = { x: 0, y: 0, z: 0 }
  const headRotVel = { x: 0, y: 0, z: 0 }
  const phaseOffset = (entity.pos.x + entity.pos.z) * 0.7
  const aggroRange = Number(entity.meta.aggroRange ?? 22)

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        const isFatal = 0 >= hp
        hitFlashTimer = 0.085
        hitTiltX = -0.24
        if (!isFatal) {
          spawnSplashBurst(5, 3.2, 1.35)
        } else {
          deathMode = Math.random() < 0.5 ? 'head-slide' : 'heavy-splatter'
          if (deathMode === 'head-slide') {
            spawnSplashBurst(12, 4.6, 0.95)
          } else {
            spawnSplashBurst(24, 5.4, 2.15)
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
        eyeMat.color.setHex(0xfef08a)
        headGroup.visible = true
        headGroup.position.set(0, 1.4, 0.12)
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
        eyeMat.color.setHex(0x1e293b)
        if (deathMode === 'head-slide') {
          headGroup.visible = true
          headSettled = false
          const hitLen = Math.hypot(entity.lastHitDir.x, entity.lastHitDir.z) || 1
          const dirX = entity.lastHitDir.x / hitLen
          const dirZ = entity.lastHitDir.z / hitLen
          const jitter = (Math.random() - 0.5) * 0.35
          const launchX = dirX - dirZ * jitter
          const launchZ = dirZ + dirX * jitter
          const speed = 5.2 + Math.random() * 1.8
          headVel.x = launchX * speed
          headVel.y = 4.3 + Math.random() * 1.1
          headVel.z = launchZ * speed
          headRotVel.x = (Math.random() - 0.5) * 14
          headRotVel.z = (Math.random() - 0.5) * 14
          lastSmearX = headGroup.position.x
          lastSmearZ = headGroup.position.z
        } else {
          headGroup.visible = false
        }
      }
      bodyGroup.visible = alive
      const hasActiveDrops = droplets.some((d) => d.active)
      const hasVisiblePuddles = puddles.some((p) => p.visible)
      root.visible = active && (alive || hasDied || hasActiveDrops || hasVisiblePuddles)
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

  root.traverse((child) => {
    child.frustumCulled = false
  })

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
          const r = (isHeavy ? 1.0 : 0.7) + Math.random() * (isHeavy ? 1.4 : 0.9)
          placePuddle(worldX, worldZ, r, r)
          drop.active = false
          drop.mesh.visible = false
        }
      }

      if (entity.isAlive.value) {
        if (hitFlashTimer > 0) {
          hitFlashTimer = Math.max(0, hitFlashTimer - dt)
          const k = hitFlashTimer / 0.085
          skinMat.emissiveIntensity = k * 0.65
          coatMat.emissiveIntensity = k * 0.72
        } else {
          skinMat.emissiveIntensity = 0
          coatMat.emissiveIntensity = 0
        }
        hitTiltX *= Math.exp(-14 * dt)
        bodyGroup.rotation.x = hitTiltX

        const player = world.getEntity('player')
        let isChasing = false
        let isAttacking = false
        if (player && player.isAlive.value) {
          const dx = player.pos.x - entity.pos.x
          const dz = player.pos.z - entity.pos.z
          const dist = Math.hypot(dx, dz)
          if (aggroRange >= dist && dist > 0.1) {
            isChasing = true
            isAttacking = 1.9 >= dist
            const targetYaw = Math.atan2(dx, dz)
            let diff = targetYaw - bodyGroup.rotation.y
            while (diff > Math.PI) diff -= Math.PI * 2
            while (-Math.PI > diff) diff += Math.PI * 2
            bodyGroup.rotation.y += diff * Math.min(1, dt * 9)
          }
        }

        if (isChasing) {
          const t = elapsed * 13 + phaseOffset
          leftLeg.rotation.x = Math.sin(t) * 0.65
          rightLeg.rotation.x = -Math.sin(t) * 0.65
if (isAttacking) {
const swing = Math.sin(elapsed * 16 + phaseOffset) * 0.55
leftArmGroup.rotation.x = -0.35 + swing
rightArmGroup.rotation.x = -0.35 - swing
} else {
leftArmGroup.rotation.x = Math.sin(t) * 0.14
rightArmGroup.rotation.x = -Math.sin(t) * 0.14
}
bodyGroup.rotation.z = Math.sin(t * 0.5) * 0.12
bodyGroup.position.y = Math.abs(Math.sin(t)) * 0.05
} else {
const idle = elapsed * 2.4 + phaseOffset
leftLeg.rotation.x = 0
rightLeg.rotation.x = 0
leftArmGroup.rotation.x = 0.08
rightArmGroup.rotation.x = -0.08
bodyGroup.rotation.z = Math.sin(idle) * 0.06
headGroup.rotation.z = Math.cos(idle) * 0.1
bodyGroup.position.y = 0
}
const yaw = bodyGroup.rotation.y
headGroup.position.set(
Math.sin(yaw) * 0.12,
1.4 + bodyGroup.position.y,
Math.cos(yaw) * 0.12
)
headGroup.rotation.y = yaw
return
}
if (deathMode === 'head-slide' && !headSettled) {
const localBaseY =
world.getElevationAt(entity.pos.x + headGroup.position.x, entity.pos.z + headGroup.position.z) -
entity.pos.y
const floorY = localBaseY + 0.16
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
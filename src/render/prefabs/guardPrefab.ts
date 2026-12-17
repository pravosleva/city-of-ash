import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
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

  // 3. Тактический шлем со светящимся визором (в root, чтобы при гибели мог отлетать отдельно)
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

  // 4. Руки и тактическая штурмовая винтовка (направлена вдоль +Z)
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

  // 5. Пул сферических брызг, круглых луж и вытянутых размазанных следов на полу
  const DROPLET_POOL_SIZE = 28
  const PUDDLE_POOL_SIZE = 26
  const splashGeo = new THREE.SphereGeometry(0.055, 6, 6)
  const puddleGeo = new THREE.CircleGeometry(0.19, 10)
  puddleGeo.rotateX(-Math.PI / 2)

  const splashMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c })
  const puddleMat = new THREE.MeshBasicMaterial({
    color: 0x7f1d1d,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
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
    root.add(mesh)
    puddles.push(mesh)
  }

  let dropletCursor = 0
  let puddleCursor = 0

  const spawnSplashBurst = (count: number, power: number, spreadWidth = 1.4) => {
    const dirX = entity.lastHitDir.x
    const dirZ = entity.lastHitDir.z

    for (let i = 0; count > i; i++) {
      const slot = droplets[dropletCursor]
      dropletCursor = (dropletCursor + 1) % DROPLET_POOL_SIZE

      slot.active = true
      slot.mesh.visible = true
      slot.mesh.position.set(
        (Math.random() - 0.5) * 0.25,
        0.95 + Math.random() * 0.45,
        (Math.random() - 0.5) * 0.25
      )

      const spread = (Math.random() - 0.5) * spreadWidth
      slot.vx = (dirX + -dirZ * spread) * (power * (0.65 + Math.random() * 0.8))
      slot.vz = (dirZ + dirX * spread) * (power * (0.65 + Math.random() * 0.8))
      slot.vy = 2.0 + Math.random() * (power * 0.9)
    }
  }

  const placePuddle = (x: number, z: number, scaleX = 1, scaleZ = 1, yaw = Math.random() * Math.PI * 2) => {
    const puddle = puddles[puddleCursor]
    puddleCursor = (puddleCursor + 1) % PUDDLE_POOL_SIZE

    puddle.visible = true
    puddle.position.set(x, 0.015, z)
    puddle.rotation.y = yaw
    puddle.scale.set(scaleX, 1, scaleZ)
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
          // Рандомно выбираем один из двух сценариев гибели:
          // 1) 'head-slide' — отлёт головы с приземлением и размазанным кровавым следом по вектору пули
          // 2) 'heavy-splatter' — мощный взрывной выброс брызг и крупных луж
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

      // Рестарт миссии: возвращаем шлем, гасим лужи и очищаем капли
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
// В варианте обильных брызг шлем не улетает в сторону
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
for (const item of disposables) {
item.dispose()
}
},
]
return {
root,
disposeBindings,
onFrame: (dt, elapsed) => {
// 1. Симуляция дуги падения капель и образование круглых лужиц на полу
for (const drop of droplets) {
if (!drop.active) continue
drop.vy -= 15 * dt
drop.mesh.position.x += drop.vx * dt
drop.mesh.position.y += drop.vy * dt
drop.mesh.position.z += drop.vz * dt
if (0.02 >= drop.mesh.position.y) {
const isHeavy = deathMode === 'heavy-splatter'
const r = (isHeavy ? 0.95 : 0.65) + Math.random() * (isHeavy ? 1.35 : 0.85)
placePuddle(drop.mesh.position.x, drop.mesh.position.z, r, r)
drop.active = false
drop.mesh.visible = false
}
}
// 2. Анимация живого охранника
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
// 3. Физика отлетающей головы со скольжением и размазанным кровавым следом по вектору пули
if (deathMode === 'head-slide' && !headSettled) {
const floorY = 0.18
const onGround = floorY + 0.01 >= headGroup.position.y
if (!onGround) {
headVel.y -= 15 * dt
}
headGroup.position.x += headVel.x * dt
headGroup.position.y += headVel.y * dt
headGroup.position.z += headVel.z * dt
headGroup.rotation.x += headRotVel.x * dt
headGroup.rotation.z += headRotVel.z * dt
if (floorY >= headGroup.position.y) {
headGroup.position.y = floorY
// При первом касании пола даём небольшой отскок, затем скольжение по инерции
if (Math.abs(headVel.y) > 1.4) {
headVel.y = -headVel.y * 0.28
} else {
headVel.y = 0
}
// Трение скольжения по полу вдоль вектора удара
const slideFriction = Math.exp(-3.6 * dt)
headVel.x *= slideFriction
headVel.z *= slideFriction
headRotVel.x *= slideFriction
headRotVel.z *= slideFriction
// Оставляем размазанный вытянутый след каждые ~0.16 ед. пути скольжения
const smearDist = Math.hypot(
headGroup.position.x - lastSmearX,
headGroup.position.z - lastSmearZ
)
const horizSpeed = Math.hypot(headVel.x, headVel.z)
if (smearDist >= 0.16 && horizSpeed > 0.25) {
const smearYaw = Math.atan2(headVel.x, headVel.z)
const streakStretch = Math.min(2.4, 1.15 + horizSpeed * 0.28)
placePuddle(
headGroup.position.x,
headGroup.position.z,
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
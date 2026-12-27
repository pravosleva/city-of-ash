import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface SparkState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

interface SmokePuffState {
  mesh: THREE.Mesh
  mat: THREE.MeshBasicMaterial
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildLeviathanBossPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const accentColor = entity.color || 0xdc2626
  const hullMat = new THREE.MeshLambertMaterial({
    color: 0x090d16,
    emissive: 0xf97316,
    emissiveIntensity: 0,
  })
  const armorMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    emissive: 0xdc2626,
    emissiveIntensity: 0,
  })
  const trackMat = new THREE.MeshLambertMaterial({ color: 0x111827 })
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
  const reactorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const searchlightMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.9,
  })
  const muzzleMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  })
  const shieldDomeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const shieldArcMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    hullMat,
    armorMat,
    trackMat,
    chromeMat,
    reactorMat,
    eyeMat,
    searchlightMat,
    muzzleMat,
    shieldDomeMat,
    shieldArcMat,
  ]

  // 1. Четыре массивных гусенично-шагающих портала (по углам бронеплатформы)
  const podGeo = new THREE.BoxGeometry(0.58, 0.56, 1.05)
  const rollerGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.62, 10)
  rollerGeo.rotateZ(Math.PI / 2)
  const strutGeo = new THREE.BoxGeometry(0.32, 0.58, 0.36)
  disposables.push(podGeo, rollerGeo, strutGeo)

  const podSpecs = [
    { side: -1, front: 1, phase: 0 },
    { side: 1, front: -1, phase: 0 },
    { side: 1, front: 1, phase: Math.PI },
    { side: -1, front: -1, phase: Math.PI },
  ]

  const pods = podSpecs.map((spec) => {
    const podGroup = new THREE.Group()
    podGroup.position.set(spec.side * 0.98, 0.3, spec.front * 0.88)

    const tread = new THREE.Mesh(podGeo, trackMat)
    const wheelF = new THREE.Mesh(rollerGeo, chromeMat)
    wheelF.position.set(0, -0.06, 0.34)
    const wheelB = new THREE.Mesh(rollerGeo, chromeMat)
    wheelB.position.set(0, -0.06, -0.34)
    const strut = new THREE.Mesh(strutGeo, armorMat)
    strut.position.set(-spec.side * 0.16, 0.36, 0)
    strut.rotation.z = spec.side * 0.25

    podGroup.add(tread, wheelF, wheelB, strut)
    rig.add(podGroup)
    return { podGroup, side: spec.side, front: spec.front, phase: spec.phase }
  })

  // 2. Нижний бронекорпус дредноута с реакторной решёткой и отвалом
  const deckGroup = new THREE.Group()
  deckGroup.position.set(0, 0.92, 0)
  rig.add(deckGroup)

  const mainHullGeo = new THREE.BoxGeometry(1.76, 0.58, 2.25)
  const mainHull = new THREE.Mesh(mainHullGeo, hullMat)

  const glacisGeo = new THREE.BoxGeometry(1.62, 0.42, 0.55)
  const glacis = new THREE.Mesh(glacisGeo, armorMat)
  glacis.position.set(0, 0.04, 1.18)
  glacis.rotation.x = 0.35

  const coreGrillGeo = new THREE.BoxGeometry(0.92, 0.28, 0.12)
  const coreGrill = new THREE.Mesh(coreGrillGeo, reactorMat)
  coreGrill.position.set(0, 0.05, 1.38)

  const sideSkirtGeo = new THREE.BoxGeometry(0.18, 0.44, 1.95)
  const skirtL = new THREE.Mesh(sideSkirtGeo, armorMat)
  skirtL.position.set(-0.92, 0.06, 0)
  const skirtR = new THREE.Mesh(sideSkirtGeo, armorMat)
  skirtR.position.set(0.92, 0.06, 0)

  deckGroup.add(mainHull, glacis, coreGrill, skirtL, skirtR)
  disposables.push(mainHullGeo, glacisGeo, coreGrillGeo, sideSkirtGeo)

  // 3. Поворотная главная башня «Левиафана» (спаренные рельсовые орудия, ракетные блоки, РЛС и прожектор)
  const turretGroup = new THREE.Group()
  turretGroup.position.set(0, 1.38, -0.05)
  rig.add(turretGroup)

  const turretRingGeo = new THREE.CylinderGeometry(0.76, 0.84, 0.22, 16)
  const turretRing = new THREE.Mesh(turretRingGeo, chromeMat)

  const turretHeadGeo = new THREE.BoxGeometry(1.38, 0.64, 1.48)
  const turretHead = new THREE.Mesh(turretHeadGeo, armorMat)
  turretHead.position.set(0, 0.38, 0)

  const visorGeo = new THREE.BoxGeometry(0.74, 0.14, 0.12)
  const visor = new THREE.Mesh(visorGeo, eyeMat)
  visor.position.set(0, 0.44, 0.76)

  // Поисковый прожектор на башне
  const lampHousingGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.26, 12)
  lampHousingGeo.rotateX(Math.PI / 2)
  const lampHousing = new THREE.Mesh(lampHousingGeo, hullMat)
  lampHousing.position.set(-0.46, 0.78, 0.44)

  const lampLensGeo = new THREE.CircleGeometry(0.14, 12)
  const lampLens = new THREE.Mesh(lampLensGeo, searchlightMat)
  lampLens.position.set(-0.46, 0.78, 0.58)

  // Вращающийся радар на крыше башни
  const radarGroup = new THREE.Group()
  radarGroup.position.set(0.42, 0.84, -0.35)
  const radarMastGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.26, 8)
  const radarBarGeo = new THREE.BoxGeometry(0.68, 0.12, 0.08)
  const radarMast = new THREE.Mesh(radarMastGeo, chromeMat)
  const radarBar = new THREE.Mesh(radarBarGeo, eyeMat)
  radarBar.position.y = 0.14
  radarGroup.add(radarMast, radarBar)

  // Спаренные тяжёлые рельсовые пушки по бортам башни
  const gunPodGeo = new THREE.BoxGeometry(0.32, 0.34, 1.35)
  const barrelGeo = new THREE.CylinderGeometry(0.055, 0.065, 1.15, 10)
  barrelGeo.rotateX(Math.PI / 2)
  const flashGeo = new THREE.SphereGeometry(0.24, 8, 8)

  const leftGunGroup = new THREE.Group()
  leftGunGroup.position.set(-0.88, 0.36, 0.22)
  const leftPod = new THREE.Mesh(gunPodGeo, hullMat)
  const leftBarrel = new THREE.Mesh(barrelGeo, chromeMat)
  leftBarrel.position.set(0, 0, 0.82)
  const leftFlash = new THREE.Mesh(flashGeo, muzzleMat)
  leftFlash.position.set(0, 0, 1.48)
  leftFlash.visible = false
  leftGunGroup.add(leftPod, leftBarrel, leftFlash)

  const rightGunGroup = new THREE.Group()
  rightGunGroup.position.set(0.88, 0.36, 0.22)
  const rightPod = new THREE.Mesh(gunPodGeo, hullMat)
  const rightBarrel = new THREE.Mesh(barrelGeo, chromeMat)
  rightBarrel.position.set(0, 0, 0.82)
  const rightFlash = new THREE.Mesh(flashGeo, muzzleMat)
  rightFlash.position.set(0, 0, 1.48)
  rightFlash.visible = false
  rightGunGroup.add(rightPod, rightBarrel, rightFlash)

  turretGroup.add(
    turretRing,
    turretHead,
    visor,
    lampHousing,
    lampLens,
    radarGroup,
    leftGunGroup,
    rightGunGroup
  )
  disposables.push(
    turretRingGeo,
    turretHeadGeo,
    visorGeo,
    lampHousingGeo,
    lampLensGeo,
    radarMastGeo,
    radarBarGeo,
    gunPodGeo,
    barrelGeo,
    flashGeo
  )

  // 4. Усиленный двухфазный энергетический купол (активен, пока работают береговые генераторы щита)
  const shieldGroup = new THREE.Group()
  shieldGroup.position.set(0, 1.15, 0)
  rig.add(shieldGroup)

  const domeGeo = new THREE.SphereGeometry(1.75, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65)
  const dome = new THREE.Mesh(domeGeo, shieldDomeMat)
  shieldGroup.add(dome)

  const arcGeo = new THREE.RingGeometry(1.58, 1.72, 24, 1, -0.55, 1.1)
  arcGeo.rotateX(-Math.PI / 2)
  disposables.push(domeGeo, arcGeo)

  const shieldPlates: THREE.Mesh[] = []
  for (let i = 0; 4 > i; i++) {
    const plate = new THREE.Mesh(arcGeo, shieldArcMat)
    plate.position.y = -0.35 + i * 0.25
    plate.rotation.y = (i * Math.PI) / 2
    shieldGroup.add(plate)
    shieldPlates.push(plate)
  }

  // 5. Мировой пул искр и густого дыма
  const SPARK_POOL_SIZE = 40
  const SMOKE_POOL_SIZE = 24
  const sparkGeo = new THREE.BoxGeometry(0.07, 0.07, 0.18)
  const hotSparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const arcSparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const smokeGeo = new THREE.SphereGeometry(0.22, 8, 8)
  disposables.push(sparkGeo, hotSparkMat, arcSparkMat, smokeGeo)

  const sparks: SparkState[] = []
  for (let i = 0; SPARK_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, i % 3 === 0 ? arcSparkMat : hotSparkMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.5 })
  }

  const smokePuffs: SmokePuffState[] = []
  for (let i = 0; SMOKE_POOL_SIZE > i; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x090d16 : 0x334155,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
    disposables.push(mat)
    const mesh = new THREE.Mesh(smokeGeo, mat)
    mesh.visible = false
    root.add(mesh)
    smokePuffs.push({ mesh, mat, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.1 })
  }

  let sparkCursor = 0
  let smokeCursor = 0
  let smokeTimer = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false

  const spawnSparkBurst = (count: number, power: number, spreadWidth = 2.0) => {
    const dirX = entity.lastHitDir.x
    const dirZ = entity.lastHitDir.z
    const host = root.parent ?? root
    const isWorldHost = host !== root

    for (let i = 0; count > i; i++) {
      const slot = sparks[sparkCursor]
      sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE
      if (slot.mesh.parent !== host) host.add(slot.mesh)

      slot.active = true
      slot.life = 0
      slot.maxLife = 0.35 + Math.random() * 0.3
      slot.mesh.visible = true
      slot.mesh.position.set(
(isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.85,
(isWorldHost ? entity.pos.y : 0) + 1.25 + Math.random() * 0.65,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.85
)
const spread = (Math.random() - 0.5) * spreadWidth
slot.vx = (dirX + -dirZ * spread) * (power * (0.75 + Math.random() * 0.85))
slot.vz = (dirZ + dirX * spread) * (power * (0.75 + Math.random() * 0.85))
slot.vy = 2.6 + Math.random() * (power * 0.95)
}
}
const spawnSmokePuff = () => {
const host = root.parent ?? root
const isWorldHost = host !== root
const slot = smokePuffs[smokeCursor]
smokeCursor = (smokeCursor + 1) % SMOKE_POOL_SIZE
if (slot.mesh.parent !== host) host.add(slot.mesh)
slot.active = true
slot.life = 0
slot.maxLife = 0.9 + Math.random() * 0.45
slot.mesh.visible = true
slot.mesh.scale.setScalar(0.75)
slot.mat.opacity = 0.72
slot.mesh.position.set(
(isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.6,
(isWorldHost ? entity.pos.y : 0) + 1.85,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.6
)
slot.vx = (Math.random() - 0.5) * 0.7
slot.vy = 1.65 + Math.random() * 0.65
slot.vz = (Math.random() - 0.5) * 0.7
}
let prevX = entity.pos.x
let prevZ = entity.pos.z
let stridePhase = 0
let gaitBlend = 0
const disposeBindings = [
engine.effect(() => {
const hp = entity.hp.value
const dmg = prevHp - hp
if (dmg > 0 && entity.isActive.value) {
hitFlashTimer = 0.095
const isFatal = 0 >= hp
const ratio = hp / Math.max(1, entity.maxHp)
const prevRatio = prevHp / Math.max(1, entity.maxHp)
if (isFatal) {
spawnSparkBurst(40, 7.8, 3.0)
} else if (prevRatio > 0.5 && 0.5 >= ratio) {
spawnSparkBurst(24, 6.0, 2.4)
spawnSmokePuff()
} else {
spawnSparkBurst(9, 4.0, 1.6)
}
}
prevHp = hp
}),
engine.effect(() => {
const alive = entity.isAlive.value
const active = entity.isActive.value
const hpRatio = entity.hp.value / Math.max(1, entity.maxHp)
const externalShield = entity.meta.shieldActive !== false
if (alive && hasDied) {
hasDied = false
for (const s of sparks) {
s.active = false
s.mesh.visible = false
}
for (const p of smokePuffs) {
p.active = false
p.mesh.visible = false
}
}
if (!alive && !hasDied && active) {
hasDied = true
}
if (!externalShield || 0.5 >= hpRatio) {
reactorMat.color.setHex(0xf43f5e)
} else {
reactorMat.color.setHex(0x38bdf8)
}
rig.visible = alive
shieldGroup.visible = alive && externalShield && hpRatio > 0.45
const hasActiveFx = sparks.some((s) => s.active) || smokePuffs.some((p) => p.active)
root.visible = active && (alive || hasActiveFx)
}),
() => {
for (const s of sparks) s.mesh.parent?.remove(s.mesh)
for (const p of smokePuffs) p.mesh.parent?.remove(p.mesh)
for (const item of disposables) item.dispose()
},
]
return {
root,
disposeBindings,
onFrame: (dt, elapsed) => {
// 1. Симуляция искр и дыма в мировом пространстве
for (const sp of sparks) {
if (!sp.active) continue
sp.life += dt
if (sp.life >= sp.maxLife) {
sp.active = false
sp.mesh.visible = false
continue
}
sp.vy -= 16 * dt
sp.mesh.position.x += sp.vx * dt
sp.mesh.position.y += sp.vy * dt
sp.mesh.position.z += sp.vz * dt
sp.mesh.rotation.x += dt * 18
sp.mesh.rotation.y += dt * 15
const isWorldSpark = sp.mesh.parent !== root
const worldX = isWorldSpark ? sp.mesh.position.x : entity.pos.x + sp.mesh.position.x
const worldZ = isWorldSpark ? sp.mesh.position.z : entity.pos.z + sp.mesh.position.z
const groundY = world.getElevationAt(worldX, worldZ)
const floorY = isWorldSpark ? groundY + 0.03 : groundY - entity.pos.y + 0.03
if (floorY >= sp.mesh.position.y) {
sp.mesh.position.y = floorY
sp.vy = Math.abs(sp.vy) * 0.42
sp.vx *= 0.68
sp.vz *= 0.68
}
sp.mesh.scale.setScalar(Math.max(0.15, 1 - sp.life / sp.maxLife))
}
for (const sm of smokePuffs) {
if (!sm.active) continue
sm.life += dt
if (sm.life >= sm.maxLife) {
sm.active = false
sm.mesh.visible = false
continue
}
const k = sm.life / sm.maxLife
sm.mesh.position.x += sm.vx * dt
sm.mesh.position.y += sm.vy * dt
sm.mesh.position.z += sm.vz * dt
sm.mesh.scale.setScalar(0.75 + k * 1.85)
sm.mat.opacity = Math.max(0, 0.72 * (1 - k))
}
if (!entity.isAlive.value) return
// 2. Вспышка брони и дым при падении щита / критическом уроне
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
const f = hitFlashTimer / 0.095
hullMat.emissiveIntensity = f * 0.85
armorMat.emissiveIntensity = f * 0.75
} else {
hullMat.emissiveIntensity = 0
armorMat.emissiveIntensity = 0
}
const hpRatio = entity.hp.value / Math.max(1, entity.maxHp)
const shieldDown = entity.meta.shieldActive === false
if ((shieldDown || 0.5 >= hpRatio) && entity.isActive.value) {
smokeTimer -= dt
if (0 >= smokeTimer) {
smokeTimer = 0.11
spawnSmokePuff()
if (Math.random() < 0.45) spawnSparkBurst(3, 3.0, 2.5)
}
}
// 3. Вращение радара, отдача орудий и вспышки выстрелов
radarGroup.rotation.y += dt * (shieldDown ? 7.5 : 3.5)
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
if (shotAgeMs >= 0 && 150 > shotAgeMs) {
const k = 1 - shotAgeMs / 150
leftFlash.visible = true
rightFlash.visible = true
leftFlash.scale.setScalar(0.75 + k * 0.95)
rightFlash.scale.setScalar(0.75 + k * 0.95)
leftGunGroup.position.z = 0.22 - k * 0.18
rightGunGroup.position.z = 0.22 - k * 0.18
} else {
leftFlash.visible = false
rightFlash.visible = false
leftGunGroup.position.z = 0.22
rightGunGroup.position.z = 0.22
}
// 4. Независимое наведение башни и корпуса на игрока
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - rig.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
rig.rotation.y += diff * Math.min(1, dt * 4.5)
}
}
// 5. Тяжёлый шаг 4 гусеничных порталов
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const speed = dt > 0 ? moved / dt : 0
const isMoving = speed > 0.05 || entity.state.value === 'chase'
const targetBlend = isMoving ? 1 : 0
gaitBlend += (targetBlend - gaitBlend) * Math.min(1, dt * 7)
stridePhase += dt * (isMoving ? Math.max(7, Math.min(13, speed * 2.8)) : 2.2)
for (const pod of pods) {
const theta = stridePhase + pod.phase
const lift = Math.max(0, Math.cos(theta)) * 0.14 * gaitBlend
const swingZ = Math.sin(theta) * 0.18 * gaitBlend
pod.podGroup.position.y = 0.3 + lift
pod.podGroup.position.z = pod.front * 0.88 + swingZ
}
const bob = Math.abs(Math.sin(stridePhase)) * 0.05 * gaitBlend
deckGroup.position.y = 0.92 + bob
turretGroup.position.y = 1.38 + bob * 1.15
// 6. Вращение силового купола
if (shieldGroup.visible) {
shieldGroup.rotation.y = elapsed * 2.2
for (let i = 0; shieldPlates.length > i; i++) {
shieldPlates[i].rotation.y += dt * (i % 2 === 0 ? 2.6 : -2.6)
}
}
},
}
}
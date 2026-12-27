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

export const buildCentaurBossPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const accentColor = entity.color || 0xdc2626
  const hullMat = new THREE.MeshLambertMaterial({
    color: 0x0f172a,
    emissive: 0xf97316,
    emissiveIntensity: 0,
  })
  const armorPlateMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    emissive: 0xdc2626,
    emissiveIntensity: 0,
  })
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
  const darkSteelMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const reactorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const muzzleMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  })
  const shieldDomeMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const shieldArcMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    hullMat,
    armorPlateMat,
    chromeMat,
    darkSteelMat,
    reactorMat,
    eyeMat,
    muzzleMat,
    shieldDomeMat,
    shieldArcMat,
  ]

  // 1. Нижняя четвероногая ходовая платформа-кентавр (тазовый блок + 4 массивные гидравлические опоры)
  const chassisGroup = new THREE.Group()
  chassisGroup.position.set(0, 0.88, 0)
  rig.add(chassisGroup)

  const pelvisGeo = new THREE.BoxGeometry(1.15, 0.34, 1.45)
  const pelvis = new THREE.Mesh(pelvisGeo, hullMat)
  const frontBumperGeo = new THREE.BoxGeometry(1.28, 0.24, 0.22)
  const frontBumper = new THREE.Mesh(frontBumperGeo, armorPlateMat)
  frontBumper.position.set(0, -0.02, 0.78)
  chassisGroup.add(pelvis, frontBumper)
  disposables.push(pelvisGeo, frontBumperGeo)

  // 4 тяжёлые сочленённые опоры с гидропоршнями и башмаками
  const hipGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.24, 10)
  hipGeo.rotateZ(Math.PI / 2)
  const thighGeo = new THREE.BoxGeometry(0.18, 0.56, 0.24)
  const pistonGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.52, 8)
  const kneeGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.24, 10)
  kneeGeo.rotateZ(Math.PI / 2)
  const shinGeo = new THREE.BoxGeometry(0.15, 0.58, 0.2)
  const footGeo = new THREE.BoxGeometry(0.32, 0.14, 0.44)
  disposables.push(hipGeo, thighGeo, pistonGeo, kneeGeo, shinGeo, footGeo)

  const legSpecs = [
    { side: -1, front: 1, phase: 0 },
    { side: 1, front: -1, phase: 0 },
    { side: 1, front: 1, phase: Math.PI },
    { side: -1, front: -1, phase: Math.PI },
  ]

  const legs = legSpecs.map((spec) => {
    const hipPivot = new THREE.Group()
    hipPivot.position.set(spec.side * 0.62, 0.82, spec.front * 0.52)

    const hipDrum = new THREE.Mesh(hipGeo, chromeMat)
    const thigh = new THREE.Mesh(thighGeo, armorPlateMat)
    thigh.position.set(spec.side * 0.08, -0.22, spec.front * 0.12)
    thigh.rotation.x = -spec.front * 0.35
    thigh.rotation.z = -spec.side * 0.22

    const piston = new THREE.Mesh(pistonGeo, chromeMat)
    piston.position.set(spec.side * 0.14, -0.18, spec.front * 0.04)
    piston.rotation.x = -spec.front * 0.3

    const kneePivot = new THREE.Group()
    kneePivot.position.set(spec.side * 0.16, -0.44, spec.front * 0.24)

    const kneeDrum = new THREE.Mesh(kneeGeo, eyeMat)
    const shin = new THREE.Mesh(shinGeo, hullMat)
    shin.position.set(0, -0.26, -spec.front * 0.08)
    shin.rotation.x = spec.front * 0.22

    const foot = new THREE.Mesh(footGeo, darkSteelMat)
    foot.position.set(0, -0.52, -spec.front * 0.1)

    kneePivot.add(kneeDrum, shin, foot)
    hipPivot.add(hipDrum, thigh, piston, kneePivot)
    rig.add(hipPivot)

    return { hipPivot, kneePivot, side: spec.side, front: spec.front, phase: spec.phase }
  })

  // 2. Поворотный верхний корпус-торс, голова-сенсор, спинной гирореактор и два манипулятора
  const upperTorsoGroup = new THREE.Group()
  upperTorsoGroup.position.set(0, 1.15, 0.05)
  rig.add(upperTorsoGroup)

  const chestGeo = new THREE.BoxGeometry(1.18, 0.86, 0.88)
  const chest = new THREE.Mesh(chestGeo, armorPlateMat)
  chest.position.set(0, 0.44, 0)

  const coreLensGeo = new THREE.CylinderGeometry(0.2, 0.24, 0.12, 16)
  coreLensGeo.rotateX(Math.PI / 2)
  const coreLens = new THREE.Mesh(coreLensGeo, reactorMat)
  coreLens.position.set(0, 0.44, 0.45)

  // Бронированная сенсорная башня-голова с тройным оптическим визором
  const headGeo = new THREE.BoxGeometry(0.54, 0.32, 0.56)
  const head = new THREE.Mesh(headGeo, hullMat)
  head.position.set(0, 1.02, 0.1)

  const visorGeo = new THREE.BoxGeometry(0.44, 0.09, 0.08)
  const visor = new THREE.Mesh(visorGeo, eyeMat)
  visor.position.set(0, 1.02, 0.39)

  // Наплечные ракетно-сенсорные блоки
  const pauldronGeo = new THREE.BoxGeometry(0.38, 0.42, 0.72)
  const pauldronL = new THREE.Mesh(pauldronGeo, hullMat)
  pauldronL.position.set(-0.78, 0.74, 0)
  pauldronL.rotation.z = 0.2
  const pauldronR = new THREE.Mesh(pauldronGeo, hullMat)
  pauldronR.position.set(0.78, 0.74, 0)
  pauldronR.rotation.z = -0.2

  upperTorsoGroup.add(chest, coreLens, head, visor, pauldronL, pauldronR)
  disposables.push(chestGeo, coreLensGeo, headGeo, visorGeo, pauldronGeo)

  // 3. Спинной гироскопический энергореактор (вращающееся кольцо + 4 лопасти охлаждения)
  const reactorHubGroup = new THREE.Group()
  reactorHubGroup.position.set(0, 0.58, -0.52)
  reactorHubGroup.rotation.x = Math.PI / 2
  upperTorsoGroup.add(reactorHubGroup)

  const ringGeo = new THREE.TorusGeometry(0.36, 0.055, 10, 24)
  const ring = new THREE.Mesh(ringGeo, chromeMat)
  const reactorCoreGeo = new THREE.SphereGeometry(0.18, 12, 12)
  const reactorCore = new THREE.Mesh(reactorCoreGeo, reactorMat)
  const finGeo = new THREE.BoxGeometry(0.08, 0.68, 0.06)
  const fin1 = new THREE.Mesh(finGeo, darkSteelMat)
  const fin2 = new THREE.Mesh(finGeo, darkSteelMat)
  fin2.rotation.z = Math.PI / 2
  reactorHubGroup.add(ring, reactorCore, fin1, fin2)
  disposables.push(ringGeo, reactorCoreGeo, finGeo)

  // 4. Левый манипулятор: 6-ствольный роторный пулемёт Гатлинга
  const leftArmGroup = new THREE.Group()
  leftArmGroup.position.set(-0.84, 0.44, 0.14)
  upperTorsoGroup.add(leftArmGroup)

  const armMountGeo = new THREE.BoxGeometry(0.26, 0.44, 0.34)
  const leftMount = new THREE.Mesh(armMountGeo, darkSteelMat)
  leftMount.position.set(0, -0.14, 0)

  const gatlingRotorGroup = new THREE.Group()
  gatlingRotorGroup.position.set(0, -0.28, 0.48)
  const gatlingBarrelGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.86, 8)
  gatlingBarrelGeo.rotateX(Math.PI / 2)
  const gatlingClampGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12)
  gatlingClampGeo.rotateX(Math.PI / 2)
  disposables.push(armMountGeo, gatlingBarrelGeo, gatlingClampGeo)

  const clamp1 = new THREE.Mesh(gatlingClampGeo, chromeMat)
  clamp1.position.z = 0.1
  const clamp2 = new THREE.Mesh(gatlingClampGeo, chromeMat)
  clamp2.position.z = 0.36
  gatlingRotorGroup.add(clamp1, clamp2)

  for (let b = 0; 6 > b; b++) {
    const ang = (b * Math.PI * 2) / 6
    const barrel = new THREE.Mesh(gatlingBarrelGeo, chromeMat)
    barrel.position.set(Math.cos(ang) * 0.075, Math.sin(ang) * 0.075, 0.18)
    gatlingRotorGroup.add(barrel)
  }

  const leftFlashGeo = new THREE.SphereGeometry(0.18, 8, 8)
  const leftFlash = new THREE.Mesh(leftFlashGeo, muzzleMat)
  leftFlash.position.set(0, -0.28, 1.12)
  leftFlash.visible = false
  leftArmGroup.add(leftMount, gatlingRotorGroup, leftFlash)
  disposables.push(leftFlashGeo)

  // 5. Правый манипулятор: тяжёлый плазменный излучатель со сдвижными магнитными лепестками
  const rightArmGroup = new THREE.Group()
  rightArmGroup.position.set(0.84, 0.44, 0.14)
  upperTorsoGroup.add(rightArmGroup)

  const rightMount = new THREE.Mesh(armMountGeo, darkSteelMat)
  rightMount.position.set(0, -0.14, 0)

  const plasmaBodyGeo = new THREE.BoxGeometry(0.28, 0.28, 0.84)
  const plasmaBody = new THREE.Mesh(plasmaBodyGeo, hullMat)
  plasmaBody.position.set(0, -0.28, 0.44)

  const plasmaCoilGeo = new THREE.BoxGeometry(0.32, 0.08, 0.64)
  const plasmaCoilTop = new THREE.Mesh(plasmaCoilGeo, reactorMat)
  plasmaCoilTop.position.set(0, -0.11, 0.46)
  const plasmaCoilBot = new THREE.Mesh(plasmaCoilGeo, reactorMat)
  plasmaCoilBot.position.set(0, -0.45, 0.46)

  const rightFlash = new THREE.Mesh(leftFlashGeo, muzzleMat)
  rightFlash.position.set(0, -0.28, 0.98)
  rightFlash.visible = false
  rightArmGroup.add(rightMount, plasmaBody, plasmaCoilTop, plasmaCoilBot, rightFlash)
  disposables.push(plasmaBodyGeo, plasmaCoilGeo)

  // 6. Силовой энергощит 3-го уровня (4 вращающихся сегмента)
  const shieldGroup = new THREE.Group()
  shieldGroup.position.set(0, 1.25, 0)
  rig.add(shieldGroup)

  const domeGeo = new THREE.SphereGeometry(1.38, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.65)
  const dome = new THREE.Mesh(domeGeo, shieldDomeMat)
  shieldGroup.add(dome)

  const arcGeo = new THREE.RingGeometry(1.24, 1.35, 20, 1, -0.5, 1.0)
  arcGeo.rotateX(-Math.PI / 2)
  disposables.push(domeGeo, arcGeo)

  const shieldPlates: THREE.Mesh[] = []
  for (let i = 0; 4 > i; i++) {
    const plate = new THREE.Mesh(arcGeo, shieldArcMat)
    plate.position.y = -0.35 + i * 0.22
plate.rotation.y = (i * Math.PI) / 2
shieldGroup.add(plate)
shieldPlates.push(plate)
}
// 7. Пул искр и дыма в мировом пространстве
const SPARK_POOL_SIZE = 36
const SMOKE_POOL_SIZE = 20
const sparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.16)
const hotSparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
const arcSparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
const smokeGeo = new THREE.SphereGeometry(0.18, 8, 8)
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
color: i % 2 === 0 ? 0x0f172a : 0x334155,
transparent: true,
opacity: 0.68,
depthWrite: false,
})
disposables.push(mat)
const mesh = new THREE.Mesh(smokeGeo, mat)
mesh.visible = false
root.add(mesh)
smokePuffs.push({ mesh, mat, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.0 })
}
let sparkCursor = 0
let smokeCursor = 0
let smokeTimer = 0
let hitFlashTimer = 0
let prevHp = entity.hp.value
let hasDied = false
let gatlingSpinSpeed = 2.0
const spawnSparkBurst = (count: number, power: number, spreadWidth = 1.8) => {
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
slot.maxLife = 0.32 + Math.random() * 0.28
slot.mesh.visible = true
slot.mesh.position.set(
(isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.6,
(isWorldHost ? entity.pos.y : 0) + 1.15 + Math.random() * 0.5,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.6
)
const spread = (Math.random() - 0.5) * spreadWidth
slot.vx = (dirX + -dirZ * spread) * (power * (0.75 + Math.random() * 0.85))
slot.vz = (dirZ + dirX * spread) * (power * (0.75 + Math.random() * 0.85))
slot.vy = 2.4 + Math.random() * (power * 0.9)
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
slot.maxLife = 0.85 + Math.random() * 0.4
slot.mesh.visible = true
slot.mesh.scale.setScalar(0.65)
slot.mat.opacity = 0.68
slot.mesh.position.set(
(isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.45,
(isWorldHost ? entity.pos.y : 0) + 1.65,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.45
)
slot.vx = (Math.random() - 0.5) * 0.6
slot.vy = 1.45 + Math.random() * 0.6
slot.vz = (Math.random() - 0.5) * 0.6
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
spawnSparkBurst(34, 7.2, 2.8)
} else if (prevRatio > 0.45 && 0.45 >= ratio) {
spawnSparkBurst(20, 5.6, 2.2)
spawnSmokePuff()
} else {
spawnSparkBurst(8, 3.8, 1.5)
}
}
prevHp = hp
}),
engine.effect(() => {
const alive = entity.isAlive.value
const active = entity.isActive.value
const hpRatio = entity.hp.value / Math.max(1, entity.maxHp)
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
// Перегрев реактора при HP <= 50%
if (0.5 >= hpRatio) {
reactorMat.color.setHex(0xf43f5e)
} else {
reactorMat.color.setHex(0x38bdf8)
}
rig.visible = alive
shieldGroup.visible = alive && hpRatio > 0.45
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
// 1. Симуляция искр и дыма в мировых координатах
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
sm.mesh.scale.setScalar(0.65 + k * 1.65)
sm.mat.opacity = Math.max(0, 0.68 * (1 - k))
}
if (!entity.isAlive.value) return
// 2. Вспышка брони и дым при критическом уроне (<= 45% HP)
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
const f = hitFlashTimer / 0.095
hullMat.emissiveIntensity = f * 0.85
armorPlateMat.emissiveIntensity = f * 0.75
} else {
hullMat.emissiveIntensity = 0
armorPlateMat.emissiveIntensity = 0
}
const hpRatio = entity.hp.value / Math.max(1, entity.maxHp)
if (0.45 >= hpRatio && entity.isActive.value) {
smokeTimer -= dt
if (0 >= smokeTimer) {
smokeTimer = 0.12
spawnSmokePuff()
if (Math.random() < 0.4) spawnSparkBurst(3, 2.8, 2.4)
}
}
// 3. Вращение гирореактора и блока стволов Гатлинга + вспышки выстрелов
const isEnraged = 0.5 >= hpRatio
reactorHubGroup.rotation.z += dt * (isEnraged ? 11.0 : 4.5)
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
if (shotAgeMs >= 0 && 140 > shotAgeMs) {
gatlingSpinSpeed = 24.0
const k = 1 - shotAgeMs / 140
leftFlash.visible = true
rightFlash.visible = true
leftFlash.scale.setScalar(0.7 + k * 0.9)
rightFlash.scale.setScalar(0.7 + k * 0.9)
plasmaCoilTop.position.y = -0.07
plasmaCoilBot.position.y = -0.49
} else {
gatlingSpinSpeed += (2.0 - gatlingSpinSpeed) * Math.min(1, dt * 6)
leftFlash.visible = false
rightFlash.visible = false
plasmaCoilTop.position.y = -0.11
plasmaCoilBot.position.y = -0.45
}
gatlingRotorGroup.rotation.z += dt * gatlingSpinSpeed
// 4. Независимое наведение верхнего торса на игрока
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - rig.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
rig.rotation.y += diff * Math.min(1, dt * 5.5)
}
}
// 5. Тяжёлая 4-опорная походка кентавра
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const speed = dt > 0 ? moved / dt : 0
const isMoving = speed > 0.06 || entity.state.value === 'chase'
const targetBlend = isMoving ? 1 : 0
gaitBlend += (targetBlend - gaitBlend) * Math.min(1, dt * 8)
stridePhase += dt * (isMoving ? Math.max(8, Math.min(14, speed * 3.0)) : 2.5)
for (const leg of legs) {
const theta = stridePhase + leg.phase
const swing = Math.sin(theta)
const lift = Math.max(0, Math.cos(theta)) * gaitBlend
leg.hipPivot.rotation.x = swing * 0.28 * gaitBlend
leg.hipPivot.rotation.z = leg.side * lift * 0.16
leg.kneePivot.rotation.x = -lift * 0.42
}
const bob = Math.abs(Math.sin(stridePhase)) * 0.06 * gaitBlend
chassisGroup.position.y = 0.88 + bob
upperTorsoGroup.position.y = 1.15 + bob * 1.15
upperTorsoGroup.rotation.z = Math.sin(stridePhase) * 0.04 * gaitBlend
// 6. Вращение силового щита Tier 3
shieldGroup.rotation.y = elapsed * 2.1
for (let i = 0; shieldPlates.length > i; i++) {
shieldPlates[i].rotation.y += dt * (i % 2 === 0 ? 2.4 : -2.4)
}
},
}
}
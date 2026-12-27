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

export const buildArchonBossPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const crimsonColor = entity.color || 0xdc2626
  const obsidianMat = new THREE.MeshLambertMaterial({
    color: 0x090d16,
    emissive: 0xdc2626,
    emissiveIntensity: 0,
  })
  const crimsonArmorMat = new THREE.MeshLambertMaterial({
    color: crimsonColor,
    emissive: 0xf59e0b,
    emissiveIntensity: 0,
  })
  const goldTrimMat = new THREE.MeshLambertMaterial({
    color: 0xd97706,
    emissive: 0xfef08a,
    emissiveIntensity: 0.12,
  })
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const visorMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const wingBladeMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.85,
  })
  const muzzleMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  })
  const shieldDomeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const shieldRingMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    obsidianMat,
    crimsonArmorMat,
    goldTrimMat,
    chromeMat,
    coreMat,
    visorMat,
    wingBladeMat,
    muzzleMat,
    shieldDomeMat,
    shieldRingMat,
  ]

  // 1. Тяжёлые бронированные ноги экзоскелета с сервоприводами и позолоченными щитками
  const thighGeo = new THREE.BoxGeometry(0.32, 0.56, 0.34)
  const shinGeo = new THREE.BoxGeometry(0.36, 0.62, 0.4)
  const greaveGeo = new THREE.BoxGeometry(0.38, 0.48, 0.12)
  const footGeo = new THREE.BoxGeometry(0.42, 0.18, 0.56)
  disposables.push(thighGeo, shinGeo, greaveGeo, footGeo)

  const createExoLeg = (side: -1 | 1) => {
    const hip = new THREE.Group()
    hip.position.set(side * 0.36, 1.15, 0)

    const thigh = new THREE.Mesh(thighGeo, obsidianMat)
    thigh.position.y = -0.26

    const shin = new THREE.Mesh(shinGeo, crimsonArmorMat)
    shin.position.set(0, -0.78, -0.02)

    const greave = new THREE.Mesh(greaveGeo, goldTrimMat)
    greave.position.set(0, -0.76, 0.21)

    const foot = new THREE.Mesh(footGeo, obsidianMat)
    foot.position.set(0, -1.06, 0.06)

    hip.add(thigh, shin, greave, foot)
    rig.add(hip)
    return hip
  }

  const leftHip = createExoLeg(-1)
  const rightHip = createExoLeg(1)

  // 2. Мощный нагрудный панцирь «АРХОНТ-01», энергетическое ядро и массивные наплечники
  const torsoGroup = new THREE.Group()
  torsoGroup.position.set(0, 1.56, 0)
  rig.add(torsoGroup)

  const chestGeo = new THREE.BoxGeometry(1.18, 0.92, 0.68)
  const chest = new THREE.Mesh(chestGeo, crimsonArmorMat)

  const collarGeo = new THREE.BoxGeometry(1.26, 0.24, 0.74)
  const collar = new THREE.Mesh(collarGeo, goldTrimMat)
  collar.position.set(0, 0.44, 0)

  const coreHousingGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.16, 16)
  coreHousingGeo.rotateX(Math.PI / 2)
  const coreHousing = new THREE.Mesh(coreHousingGeo, obsidianMat)
  coreHousing.position.set(0, 0.08, 0.34)

  const coreGlowGeo = new THREE.CircleGeometry(0.18, 16)
  const coreGlow = new THREE.Mesh(coreGlowGeo, coreMat)
  coreGlow.position.set(0, 0.08, 0.43)

  // Наплечники с золотыми гребнями
  const pauldronGeo = new THREE.BoxGeometry(0.48, 0.48, 0.64)
  const crestGeo = new THREE.BoxGeometry(0.14, 0.32, 0.68)
  const leftPauldron = new THREE.Mesh(pauldronGeo, crimsonArmorMat)
  leftPauldron.position.set(-0.78, 0.34, 0)
  leftPauldron.rotation.z = 0.24
  const leftCrest = new THREE.Mesh(crestGeo, goldTrimMat)
  leftCrest.position.set(-0.84, 0.54, 0)
  leftCrest.rotation.z = 0.24

  const rightPauldron = new THREE.Mesh(pauldronGeo, crimsonArmorMat)
  rightPauldron.position.set(0.78, 0.34, 0)
  rightPauldron.rotation.z = -0.24
  const rightCrest = new THREE.Mesh(crestGeo, goldTrimMat)
  rightCrest.position.set(0.84, 0.54, 0)
  rightCrest.rotation.z = -0.24

  // Спинной ранец и 4 энергетических крыла-стабилизатора «Архонта»
  const packGeo = new THREE.BoxGeometry(0.82, 0.78, 0.36)
  const pack = new THREE.Mesh(packGeo, obsidianMat)
  pack.position.set(0, 0.08, -0.46)

  const wingFinGeo = new THREE.BoxGeometry(0.08, 0.92, 0.24)
  const wingPositions = [
    { x: -0.52, y: 0.42, rz: 0.42 },
    { x: 0.52, y: 0.42, rz: -0.42 },
    { x: -0.68, y: 0.08, rz: 0.68 },
    { x: 0.68, y: 0.08, rz: -0.68 },
  ]
  const wingMeshes: THREE.Mesh[] = []
  for (const wp of wingPositions) {
    const fin = new THREE.Mesh(wingFinGeo, wingBladeMat)
    fin.position.set(wp.x, wp.y, -0.58)
    fin.rotation.z = wp.rz
    fin.rotation.x = -0.22
    torsoGroup.add(fin)
    wingMeshes.push(fin)
  }

  torsoGroup.add(
    chest,
    collar,
    coreHousing,
    coreGlow,
    leftPauldron,
    leftCrest,
    rightPauldron,
    rightCrest,
    pack
  )
  disposables.push(
    chestGeo,
    collarGeo,
    coreHousingGeo,
    coreGlowGeo,
    pauldronGeo,
    crestGeo,
    packGeo,
    wingFinGeo
  )

  // 3. Командный шлем Артура Вэнса с золотой короной-гребнем и светящимся визором
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 0.68, 0.06)
  torsoGroup.add(headGroup)

  const helmGeo = new THREE.BoxGeometry(0.44, 0.42, 0.46)
  const helm = new THREE.Mesh(helmGeo, obsidianMat)

  const crownGeo = new THREE.BoxGeometry(0.12, 0.16, 0.5)
  const crown = new THREE.Mesh(crownGeo, goldTrimMat)
  crown.position.set(0, 0.24, 0)

  const visorGeo = new THREE.BoxGeometry(0.36, 0.11, 0.06)
  const visor = new THREE.Mesh(visorGeo, visorMat)
  visor.position.set(0, 0.02, 0.24)

  headGroup.add(helm, crown, visor)
  disposables.push(helmGeo, crownGeo, visorGeo)

  // 4. Руки экзоскелета со спаренными рельсовыми плазмопушками
  const armGeo = new THREE.BoxGeometry(0.26, 0.56, 0.28)
  const cannonGeo = new THREE.BoxGeometry(0.24, 0.26, 1.05)
  const barrelGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.45, 10)
  barrelGeo.rotateX(Math.PI / 2)
  const flashGeo = new THREE.SphereGeometry(0.22, 8, 8)
  disposables.push(armGeo, cannonGeo, barrelGeo, flashGeo)

  const leftArmGroup = new THREE.Group()
  leftArmGroup.position.set(-0.82, 0.14, 0.12)
  const leftArm = new THREE.Mesh(armGeo, obsidianMat)
  leftArm.position.y = -0.2
  const leftCannon = new THREE.Mesh(cannonGeo, goldTrimMat)
  leftCannon.position.set(0, -0.34, 0.42)
  const leftBarrel = new THREE.Mesh(barrelGeo, chromeMat)
  leftBarrel.position.set(0, -0.34, 1.05)
  const leftFlash = new THREE.Mesh(flashGeo, muzzleMat)
  leftFlash.position.set(0, -0.34, 1.35)
  leftFlash.visible = false
  leftArmGroup.add(leftArm, leftCannon, leftBarrel, leftFlash)

  const rightArmGroup = new THREE.Group()
  rightArmGroup.position.set(0.82, 0.14, 0.12)
  const rightArm = new THREE.Mesh(armGeo, obsidianMat)
  rightArm.position.y = -0.2
  const rightCannon = new THREE.Mesh(cannonGeo, goldTrimMat)
  rightCannon.position.set(0, -0.34, 0.42)
  const rightBarrel = new THREE.Mesh(barrelGeo, chromeMat)
  rightBarrel.position.set(0, -0.34, 1.05)
  const rightFlash = new THREE.Mesh(flashGeo, muzzleMat)
  rightFlash.position.set(0, -0.34, 1.35)
  rightFlash.visible = false
  rightArmGroup.add(rightArm, rightCannon, rightBarrel, rightFlash)

  torsoGroup.add(leftArmGroup, rightArmGroup)

  // 5. Энергетический купол «Архонта» (активен в Фазе 1, пока целы конденсаторы Цитадели)
  const shieldGroup = new THREE.Group()
  shieldGroup.position.set(0, 1.25, 0)
  rig.add(shieldGroup)

  const domeGeo = new THREE.SphereGeometry(1.55, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.68)
  const dome = new THREE.Mesh(domeGeo, shieldDomeMat)
  shieldGroup.add(dome)

  const ringGeo = new THREE.TorusGeometry(1.42, 0.055, 8, 28)
  ringGeo.rotateX(Math.PI / 2)
  disposables.push(domeGeo, ringGeo)

  const shieldRings: THREE.Mesh[] = []
  for (let i = 0; 3 > i; i++) {
    const rMesh = new THREE.Mesh(ringGeo, shieldRingMat)
    rMesh.position.y = -0.35 + i * 0.35
    shieldGroup.add(rMesh)
    shieldRings.push(rMesh)
  }

  // 6. Мировой пул искр и чёрного дыма при повреждении экзоскелета
  const SPARK_POOL_SIZE = 40
  const SMOKE_POOL_SIZE = 24
  const sparkGeo = new THREE.BoxGeometry(0.065, 0.065, 0.16)
  const hotSparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const arcSparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const smokeGeo = new THREE.SphereGeometry(0.2, 8, 8)
  disposables.push(sparkGeo, hotSparkMat, arcSparkMat, smokeGeo)

  const sparks: SparkState[] = []
  for (let i = 0; SPARK_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, i % 3 === 0 ? arcSparkMat : hotSparkMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.45 })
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
    smokePuffs.push({ mesh, mat, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.0 })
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
slot.maxLife = 0.35 + Math.random() * 0.28
slot.mesh.visible = true
slot.mesh.position.set(
(isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.7,
(isWorldHost ? entity.pos.y : 0) + 1.35 + Math.random() * 0.65,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.7
)
const spread = (Math.random() - 0.5) * spreadWidth
slot.vx = (dirX + -dirZ * spread) * (power * (0.75 + Math.random() * 0.85))
slot.vz = (dirZ + dirX * spread) * (power * (0.75 + Math.random() * 0.85))
slot.vy = 2.5 + Math.random() * (power * 0.95)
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
slot.mesh.scale.setScalar(0.7)
slot.mat.opacity = 0.72
slot.mesh.position.set(
(isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.5,
(isWorldHost ? entity.pos.y : 0) + 1.9,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.5
)
slot.vx = (Math.random() - 0.5) * 0.65
slot.vy = 1.6 + Math.random() * 0.6
slot.vz = (Math.random() - 0.5) * 0.65
}
let prevX = entity.pos.x
let prevZ = entity.pos.z
let stridePhase = 0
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
coreMat.color.setHex(0xf43f5e)
wingBladeMat.color.setHex(0xef4444)
} else {
coreMat.color.setHex(0x38bdf8)
wingBladeMat.color.setHex(0xf59e0b)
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
sm.mesh.scale.setScalar(0.7 + k * 1.8)
sm.mat.opacity = Math.max(0, 0.72 * (1 - k))
}
if (!entity.isAlive.value) return
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
const f = hitFlashTimer / 0.095
obsidianMat.emissiveIntensity = f * 0.85
crimsonArmorMat.emissiveIntensity = f * 0.8
} else {
obsidianMat.emissiveIntensity = 0
crimsonArmorMat.emissiveIntensity = 0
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
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
if (shotAgeMs >= 0 && 140 > shotAgeMs) {
const k = 1 - shotAgeMs / 140
leftFlash.visible = true
rightFlash.visible = true
leftFlash.scale.setScalar(0.7 + k * 0.9)
rightFlash.scale.setScalar(0.7 + k * 0.9)
leftArmGroup.position.z = 0.12 - k * 0.16
rightArmGroup.position.z = 0.12 - k * 0.16
} else {
leftFlash.visible = false
rightFlash.visible = false
leftArmGroup.position.z = 0.12
rightArmGroup.position.z = 0.12
}
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - rig.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
rig.rotation.y += diff * Math.min(1, dt * 6.5)
}
}
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving = moved > 0.004 || entity.state.value === 'chase'
if (isMoving) {
stridePhase += dt * 11
const swing = Math.sin(stridePhase) * 0.52
leftHip.rotation.x = swing
rightHip.rotation.x = -swing
torsoGroup.position.y = 1.56 + Math.abs(Math.sin(stridePhase)) * 0.06
} else {
leftHip.rotation.x = 0
rightHip.rotation.x = 0
torsoGroup.position.y = 1.56 + Math.sin(elapsed * 2.8) * 0.025
}
for (let i = 0; wingMeshes.length > i; i++) {
wingMeshes[i].rotation.y = Math.sin(elapsed * 4.2 + i) * 0.16
}
if (shieldGroup.visible) {
shieldGroup.rotation.y = elapsed * 2.4
for (let i = 0; shieldRings.length > i; i++) {
shieldRings[i].rotation.z = Math.sin(elapsed * 2.0 + i) * 0.25
}
}
},
}
}
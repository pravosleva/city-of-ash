import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface EnforcerDropState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

interface EnforcerLeg {
  hip: THREE.Group
  knee: THREE.Group
  ankle: THREE.Group
  side: -1 | 1
  baseYaw: number
  baseKneeZ: number
  phase: number
  reachScale: number
}

export const buildBioEnforcerPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const scaleFactor = Math.max(0.95, (entity.size.y || 1.95) / 1.95)
  rig.scale.setScalar(scaleFactor)

  const shellMat = new THREE.MeshLambertMaterial({
    color: 0x131c14,
    emissive: 0x365314,
    emissiveIntensity: 0.2,
  })
  const armorPlateMat = new THREE.MeshLambertMaterial({
    color: 0x24331f,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.16,
  })
  const domeMat = new THREE.MeshLambertMaterial({
    color: 0x3f6212,
    emissive: 0x84cc16,
    emissiveIntensity: 0.45,
  })
  const acidMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const fangMat = new THREE.MeshLambertMaterial({ color: 0xecfccb })
  const limbMat = new THREE.MeshLambertMaterial({ color: 0x0d130e })
  const muzzleMat = new THREE.MeshBasicMaterial({
    color: 0xd9f99d,
    transparent: true,
    opacity: 0.94,
  })
  const puddleMat = new THREE.MeshBasicMaterial({
    color: 0x4d7c0f,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })

  const disposables: Array<{ dispose: () => void }> = [
    shellMat,
    armorPlateMat,
    domeMat,
    acidMat,
    eyeMat,
    fangMat,
    limbMat,
    muzzleMat,
    puddleMat,
  ]

  // Токсичная лужа на полу после гибели био-штурмовика
  const deathPuddleGeo = new THREE.CircleGeometry(1.35, 22)
  deathPuddleGeo.rotateX(-Math.PI / 2)
  const deathPuddle = new THREE.Mesh(deathPuddleGeo, puddleMat)
  deathPuddle.position.y = 0.085
  deathPuddle.visible = false
  deathPuddle.frustumCulled = false
  root.add(deathPuddle)
  disposables.push(deathPuddleGeo)

  // 1. Массивный ребристый панцирь арахнида, спинной гребень и кислотный реактор
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.78, 0)
  rig.add(bodyGroup)

  const mainCarapaceGeo = new THREE.DodecahedronGeometry(0.58, 1)
  mainCarapaceGeo.scale(1.16, 0.82, 1.32)
  const mainCarapace = new THREE.Mesh(mainCarapaceGeo, shellMat)

  // Сегментированные хитиновые рёбра поверх панциря
  const ribGeo = new THREE.TorusGeometry(0.52, 0.065, 7, 14, Math.PI * 1.18)
  for (let r = 0; 3 > r; r++) {
    const rib = new THREE.Mesh(ribGeo, armorPlateMat)
    rib.position.set(0, 0.14, 0.16 - r * 0.24)
    rib.rotation.z = -Math.PI * 0.09
    rib.scale.setScalar(1.06 - r * 0.08)
    bodyGroup.add(rib)
  }

  // Пульсирующий кислотный купол-реактор на спине
  const topDomeGeo = new THREE.SphereGeometry(0.38, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)
  const topDome = new THREE.Mesh(topDomeGeo, domeMat)
  topDome.position.set(0, 0.34, -0.14)

  // Спинные костяные шипы вдоль гребня и боков
  const dorsalSpineGeo = new THREE.ConeGeometry(0.065, 0.44, 6)
  for (const [sx, sy, sz, rx, rz] of [
    [-0.28, 0.44, 0.12, -0.28, 0.32],
    [0.28, 0.44, 0.12, -0.28, -0.32],
    [-0.34, 0.46, -0.18, -0.48, 0.38],
    [0.34, 0.46, -0.18, -0.48, -0.38],
    [-0.24, 0.42, -0.48, -0.72, 0.28],
    [0.24, 0.42, -0.48, -0.72, -0.28],
    [0, 0.52, -0.54, -0.82, 0],
  ] as const) {
    const spine = new THREE.Mesh(dorsalSpineGeo, acidMat)
    spine.position.set(sx, sy, sz)
    spine.rotation.set(rx, 0, rz)
    bodyGroup.add(spine)
  }

  // Пульсирующие кислотные капсулы-железы по флангам
  const glandGeo = new THREE.SphereGeometry(0.11, 9, 9)
  const glands: THREE.Mesh[] = []
  for (let i = 0; 6 > i; i++) {
    const ang = (i * Math.PI * 2) / 6 + 0.5
    const gland = new THREE.Mesh(glandGeo, acidMat)
    gland.position.set(Math.sin(ang) * 0.56, 0.16, Math.cos(ang) * 0.62 - 0.08)
    bodyGroup.add(gland)
    glands.push(gland)
  }

  // 7 хищных фасеточных глаз спереди (+Z)
  const eyeGeo = new THREE.SphereGeometry(0.062, 8, 8)
  for (const [ex, ey, ez, sc] of [
    [-0.14, 0.12, 0.68, 1.25],
    [0.14, 0.12, 0.68, 1.25],
    [0, 0.22, 0.68, 1.1],
    [-0.28, 0.08, 0.6, 0.9],
    [0.28, 0.08, 0.6, 0.9],
    [-0.36, 0.02, 0.5, 0.8],
    [0.36, 0.02, 0.5, 0.8],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    eye.scale.setScalar(sc)
    bodyGroup.add(eye)
  }

  // Зазубренные хелицеры-клыки по краям пасти
  const fangGeo = new THREE.ConeGeometry(0.058, 0.44, 6)
  fangGeo.rotateX(Math.PI * 0.52)
  const leftFang = new THREE.Mesh(fangGeo, fangMat)
  leftFang.position.set(-0.32, -0.06, 0.72)
  leftFang.rotation.y = 0.3

  const rightFang = new THREE.Mesh(fangGeo, fangMat)
  rightFang.position.set(0.32, -0.06, 0.72)
  rightFang.rotation.y = -0.3

  // Сдвоенные кислотные био-орудия с ребристыми кожухами и колбами
  const cannonGroup = new THREE.Group()
  cannonGroup.position.set(0, -0.08, 0.64)
  bodyGroup.add(cannonGroup)

  const barrelGeo = new THREE.CylinderGeometry(0.068, 0.095, 0.42, 10)
  barrelGeo.rotateX(Math.PI / 2)
  const barrelRingGeo = new THREE.TorusGeometry(0.088, 0.02, 6, 10)

  for (const sideX of [-0.15, 0.15]) {
    const barrel = new THREE.Mesh(barrelGeo, limbMat)
    barrel.position.set(sideX, 0, 0.14)
    const ring1 = new THREE.Mesh(barrelRingGeo, acidMat)
    ring1.position.set(sideX, 0, 0.1)
    const ring2 = new THREE.Mesh(barrelRingGeo, acidMat)
    ring2.position.set(sideX, 0, 0.26)
    cannonGroup.add(barrel, ring1, ring2)
  }

  const flashGeo = new THREE.SphereGeometry(0.22, 8, 8)
  const flash = new THREE.Mesh(flashGeo, muzzleMat)
  flash.position.set(0, 0, 0.42)
  flash.visible = false
  cannonGroup.add(flash)

  bodyGroup.add(mainCarapace, topDome, leftFang, rightFang)
  disposables.push(
    mainCarapaceGeo,
    ribGeo,
    topDomeGeo,
    dorsalSpineGeo,
    glandGeo,
    eyeGeo,
    fangGeo,
    barrelGeo,
    barrelRingGeo,
    flashGeo
  )

  // 2. Восемь трёхсуставных хитиновых лап с коленными шипами и когтями
  const femurGeo = new THREE.CylinderGeometry(0.052, 0.078, 0.58, 8)
  femurGeo.translate(0, 0.29, 0)
  const tibiaGeo = new THREE.CylinderGeometry(0.032, 0.056, 0.66, 8)
  tibiaGeo.translate(0, -0.33, 0)
  const tarsusGeo = new THREE.ConeGeometry(0.032, 0.3, 6)
  tarsusGeo.rotateX(Math.PI)
  tarsusGeo.translate(0, -0.15, 0)
  const kneeSpikeGeo = new THREE.ConeGeometry(0.055, 0.26, 6)
  disposables.push(femurGeo, tibiaGeo, tarsusGeo, kneeSpikeGeo)

  const legs: EnforcerLeg[] = []
  const legDefs: Array<{ side: -1 | 1; x: number; z: number; yaw: number; phase: number; reach: number }> = [
    { side: -1, x: -0.36, z: 0.38, yaw: 0.56, phase: 0, reach: 1.15 },
    { side: 1, x: 0.36, z: 0.38, yaw: -0.56, phase: Math.PI, reach: 1.15 },
    { side: -1, x: -0.44, z: 0.14, yaw: 0.2, phase: Math.PI, reach: 1.04 },
    { side: 1, x: 0.44, z: 0.14, yaw: -0.2, phase: 0, reach: 1.04 },
    { side: -1, x: -0.44, z: -0.1, yaw: -0.2, phase: 0, reach: 1.02 },
    { side: 1, x: 0.44, z: -0.1, yaw: 0.2, phase: Math.PI, reach: 1.02 },
    { side: -1, x: -0.36, z: -0.34, yaw: -0.54, phase: Math.PI, reach: 1.12 },
    { side: 1, x: 0.36, z: -0.34, yaw: 0.54, phase: 0, reach: 1.12 },
  ]

  for (const def of legDefs) {
    const hip = new THREE.Group()
    hip.position.set(def.x, 0.66, def.z)
    hip.rotation.y = def.yaw
    hip.scale.setScalar(def.reach)

    const femur = new THREE.Mesh(femurGeo, armorPlateMat)
    femur.rotation.z = -def.side * 0.9

    const knee = new THREE.Group()
    knee.position.set(def.side * 0.45, 0.36, 0)
    const baseKneeZ = def.side * 0.32
    knee.rotation.z = baseKneeZ

    const kneeSpike = new THREE.Mesh(kneeSpikeGeo, acidMat)
    kneeSpike.position.set(def.side * 0.04, 0.12, 0)
    kneeSpike.rotation.z = -def.side * 0.35

    const tibia = new THREE.Mesh(tibiaGeo, limbMat)

    const ankle = new THREE.Group()
    ankle.position.set(0, -0.64, 0)
    ankle.rotation.z = -def.side * 0.16
    const tarsus = new THREE.Mesh(tarsusGeo, fangMat)
    ankle.add(tarsus)

    knee.add(kneeSpike, tibia, ankle)
    hip.add(femur, knee)
    rig.add(hip)

    legs.push({
      hip,
      knee,
      ankle,
      side: def.side,
      baseYaw: def.yaw,
      baseKneeZ,
      phase: def.phase,
      reachScale: def.reach,
    })
  }

  // 3. Мировой пул кислотных капель при попаданиях, выстрелах и гибели
  const DROP_POOL_SIZE = 24
  const dropGeo = new THREE.SphereGeometry(0.065, 6, 6)
  disposables.push(dropGeo)

  const drops: EnforcerDropState[] = []
  for (let i = 0; DROP_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(dropGeo, i % 2 === 0 ? acidMat : domeMat)
    mesh.visible = false
    root.add(mesh)
    drops.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55 })
  }

  let dropCursor = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false
  const DEATH_ANIM_SEC = 1.25
  let deathTimer = 0
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let stridePhase = Math.random() * Math.PI * 2

  const spawnBurst = (count: number, power: number) => {
    const dirX = entity.lastHitDir.x
    const dirZ = entity.lastHitDir.z
    const host = root.parent ?? root
    const isWorldHost = host !== root

    for (let i = 0; count > i; i++) {
      const slot = drops[dropCursor]
      dropCursor = (dropCursor + 1) % DROP_POOL_SIZE
      if (slot.mesh.parent !== host) host.add(slot.mesh)

      slot.active = true
      slot.life = 0
      slot.maxLife = 0.35 + Math.random() * 0.28
      slot.mesh.visible = true
slot.mesh.position.set(
(isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.5,
(isWorldHost ? entity.pos.y : 0) + 0.72 + Math.random() * 0.35,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.5
)
const spread = (Math.random() - 0.5) * 2.4
slot.vx = (dirX + -dirZ * spread) * (power * (0.7 + Math.random() * 0.85))
slot.vz = (dirZ + dirX * spread) * (power * (0.7 + Math.random() * 0.85))
slot.vy = 2.2 + Math.random() * (power * 0.95)
}
}
const disposeBindings = [
engine.effect(() => {
const hp = entity.hp.value
if (prevHp > hp && entity.isActive.value) {
hitFlashTimer = 0.09
spawnBurst(0 >= hp ? 24 : 8, 0 >= hp ? 6.2 : 3.8)
}
prevHp = hp
}),
engine.effect(() => {
const alive = entity.isAlive.value
const active = entity.isActive.value
if (alive && hasDied) {
hasDied = false
deathTimer = 0
deathPuddle.visible = false
rig.position.set(0, 0, 0)
rig.rotation.set(0, 0, 0)
for (const d of drops) {
d.active = false
d.mesh.visible = false
}
}
if (!alive && !hasDied && active) {
hasDied = true
deathTimer = DEATH_ANIM_SEC
deathPuddle.visible = true
}
rig.visible = alive || deathTimer > 0
root.visible = active && (alive || deathTimer > 0 || deathPuddle.visible || drops.some((d) => d.active))
}),
() => {
for (const d of drops) d.mesh.parent?.remove(d.mesh)
for (const item of disposables) item.dispose()
},
]
return {
root,
disposeBindings,
onFrame: (dt, elapsed) => {
for (const d of drops) {
if (!d.active) continue
d.life += dt
if (d.life >= d.maxLife) {
d.active = false
d.mesh.visible = false
continue
}
d.vy -= 14 * dt
d.mesh.position.x += d.vx * dt
d.mesh.position.y += d.vy * dt
d.mesh.position.z += d.vz * dt
const isWorldDrop = d.mesh.parent !== root
const wx = isWorldDrop ? d.mesh.position.x : entity.pos.x + d.mesh.position.x
const wz = isWorldDrop ? d.mesh.position.z : entity.pos.z + d.mesh.position.z
const gy = world.getElevationAt(wx, wz)
const fy = isWorldDrop ? gy + 0.03 : gy - entity.pos.y + 0.03
if (fy >= d.mesh.position.y) {
d.mesh.position.y = fy
d.vy = Math.abs(d.vy) * 0.3
d.vx *= 0.6
d.vz *= 0.6
}
d.mesh.scale.setScalar(Math.max(0.2, 1 - d.life / d.maxLife))
}
// Предсмертное переворачивание на спину и конвульсивное сжатие 8 лап
if (!entity.isAlive.value) {
if (deathTimer > 0) {
deathTimer = Math.max(0, deathTimer - dt)
const p = 1 - deathTimer / DEATH_ANIM_SEC
const flipEase = Math.min(1, p * 1.4)
rig.rotation.z = flipEase * Math.PI
rig.position.y = Math.sin(flipEase * Math.PI) * 0.45 + flipEase * 0.85
for (const leg of legs) {
const twitch = Math.sin(elapsed * 26 + leg.phase) * 0.14 * (1 - p)
leg.knee.rotation.z = leg.baseKneeZ - leg.side * flipEase * 0.78 + twitch
}
if (0 >= deathTimer) {
rig.visible = false
}
}
return
}
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
shellMat.emissiveIntensity = 0.2 + (hitFlashTimer / 0.09) * 0.85
} else {
shellMat.emissiveIntensity = 0.2
}
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const isFiring = shotAgeMs >= 0 && 170 > shotAgeMs
flash.visible = isFiring
// Отдача стволов и раскрытие жвал при выстреле
cannonGroup.position.z = isFiring ? 0.52 : 0.64
leftFang.rotation.y = isFiring ? 0.52 : 0.28 + Math.sin(elapsed * 8) * 0.12
rightFang.rotation.y = isFiring ? -0.52 : -0.28 - Math.sin(elapsed * 8) * 0.12
for (let i = 0; glands.length > i; i++) {
glands[i].scale.setScalar(0.92 + Math.sin(elapsed * 5.8 + i) * 0.18)
}
topDome.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.05)
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - rig.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
rig.rotation.y += diff * Math.min(1, dt * 7.5)
}
}
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving = moved > 0.004 || entity.state.value === 'chase'
const recoilDrop = isFiring ? -0.12 : 0
if (isMoving) {
stridePhase += dt * 16.5
for (const leg of legs) {
const theta = stridePhase + leg.phase
const lift = Math.max(0, Math.cos(theta))
leg.hip.rotation.y = leg.baseYaw + Math.sin(theta) * 0.38
leg.hip.position.y = 0.66 + lift * 0.15
leg.knee.rotation.z = leg.baseKneeZ - leg.side * lift * 0.32
}
bodyGroup.position.y = 0.78 + Math.abs(Math.sin(stridePhase * 0.5)) * 0.065 + recoilDrop
bodyGroup.rotation.z = Math.sin(stridePhase * 0.5) * 0.07
bodyGroup.rotation.x = 0.06
} else {
for (const leg of legs) {
leg.hip.rotation.y = leg.baseYaw + Math.sin(elapsed * 2.4 + leg.phase) * 0.04
leg.hip.position.y = 0.66
leg.knee.rotation.z = leg.baseKneeZ
}
bodyGroup.position.y = 0.78 + Math.sin(elapsed * 3.8) * 0.03 + recoilDrop
bodyGroup.rotation.z = 0
bodyGroup.rotation.x = 0
}
},
}
}
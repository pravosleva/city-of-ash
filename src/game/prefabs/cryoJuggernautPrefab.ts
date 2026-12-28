import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface CryoShardState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

interface CryoLeg {
  hip: THREE.Group
  knee: THREE.Group
  ankle: THREE.Group
  side: -1 | 1
  baseYaw: number
  baseKneeZ: number
  phase: number
  reach: number
}

export const buildCryoJuggernautPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const scaleFactor = Math.max(0.95, (entity.size.y || 2.1) / 2.1)
  rig.scale.setScalar(scaleFactor)

  const hullMat = new THREE.MeshLambertMaterial({
    color: 0x0b192c,
    emissive: 0x0284c7,
    emissiveIntensity: 0.2,
  })
  const armorMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.08,
  })
  const iceMat = new THREE.MeshLambertMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.56,
  })
  const coreGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  const fangMat = new THREE.MeshLambertMaterial({ color: 0xbae6fd })
  const muzzleMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.95,
  })
  const frostPuddleMat = new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })

  const disposables: Array<{ dispose: () => void }> = [
    hullMat,
    armorMat,
    iceMat,
    coreGlowMat,
    eyeMat,
    fangMat,
    muzzleMat,
    frostPuddleMat,
  ]

  // Ледяной след инея на полу после гибели джаггернаута
  const frostPuddleGeo = new THREE.CircleGeometry(1.45, 22)
  frostPuddleGeo.rotateX(-Math.PI / 2)
  const frostPuddle = new THREE.Mesh(frostPuddleGeo, frostPuddleMat)
  frostPuddle.position.y = 0.085
  frostPuddle.visible = false
  frostPuddle.frustumCulled = false
  root.add(frostPuddle)
  disposables.push(frostPuddleGeo)

  // 1. Угловатый ребристый крио-панцирь, корона сталагмитов и ледяные жвалы
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.92, 0)
  rig.add(bodyGroup)

  const mainCarapaceGeo = new THREE.DodecahedronGeometry(0.7, 1)
  mainCarapaceGeo.scale(1.18, 0.82, 1.28)
  const mainCarapace = new THREE.Mesh(mainCarapaceGeo, hullMat)

  // Сегментированные бронерёбра поверх корпуса
  const ribGeo = new THREE.TorusGeometry(0.62, 0.075, 7, 14, Math.PI * 1.18)
  for (let r = 0; 3 > r; r++) {
    const rib = new THREE.Mesh(ribGeo, armorMat)
    rib.position.set(0, 0.16, 0.18 - r * 0.28)
    rib.rotation.z = -Math.PI * 0.09
    rib.scale.setScalar(1.06 - r * 0.08)
    bodyGroup.add(rib)
  }

  // Вращающееся крио-ядро с защитным кольцом на вершине
  const ringGeo = new THREE.TorusGeometry(0.42, 0.055, 8, 22)
  ringGeo.rotateX(Math.PI / 2)
  const cryoRing = new THREE.Mesh(ringGeo, coreGlowMat)
  cryoRing.position.set(0, 0.56, -0.08)

  const coreCrystalGeo = new THREE.OctahedronGeometry(0.24, 0)
  const coreCrystal = new THREE.Mesh(coreCrystalGeo, iceMat)
  coreCrystal.position.set(0, 0.62, -0.08)

  // Массивные ледяные кристаллы-шипы на спине и боках
  const crystalGeo = new THREE.ConeGeometry(0.14, 0.72, 5)
  for (const [cx, cy, cz, rx, rz, sc] of [
    [-0.42, 0.56, -0.14, -0.25, 0.42, 1.18],
    [0.42, 0.56, -0.14, -0.25, -0.42, 1.18],
    [-0.5, 0.46, 0.24, 0.22, 0.52, 0.95],
    [0.5, 0.46, 0.24, 0.22, -0.52, 0.95],
    [-0.28, 0.6, -0.48, -0.55, 0.24, 1.2],
    [0.28, 0.6, -0.48, -0.55, -0.24, 1.2],
    [0, 0.68, -0.56, -0.68, 0, 1.35],
  ] as const) {
    const cr = new THREE.Mesh(crystalGeo, iceMat)
    cr.position.set(cx, cy, cz)
    cr.rotation.set(rx, 0, rz)
    cr.scale.setScalar(sc)
    bodyGroup.add(cr)
  }

  // 6 хищных ледяных оптико-фасеточных глаз спереди (+Z)
  const eyeGeo = new THREE.SphereGeometry(0.072, 8, 8)
  for (const [ex, ey, ez, sc] of [
    [-0.18, 0.14, 0.8, 1.2],
    [0.18, 0.14, 0.8, 1.2],
    [0, 0.24, 0.82, 1.1],
    [-0.36, 0.08, 0.7, 0.9],
    [0.36, 0.08, 0.7, 0.9],
    [0, 0.06, 0.84, 0.85],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    eye.scale.setScalar(sc)
    bodyGroup.add(eye)
  }

  // Зазубренные ледяные хелицеры-клыки по краям пасти
  const fangGeo = new THREE.ConeGeometry(0.07, 0.5, 5)
  fangGeo.rotateX(Math.PI * 0.52)
  const leftFang = new THREE.Mesh(fangGeo, fangMat)
  leftFang.position.set(-0.24, -0.1, 0.86)
  leftFang.rotation.y = 0.28

  const rightFang = new THREE.Mesh(fangGeo, fangMat)
  rightFang.position.set(0.24, -0.1, 0.86)
  rightFang.rotation.y = -0.28

  // Сдвоенные тяжёлые крио-излучатели с ребристыми радиаторами
  const gunsGroup = new THREE.Group()
  bodyGroup.add(gunsGroup)

  const cannonPodGeo = new THREE.BoxGeometry(0.24, 0.26, 0.68)
  const barrelGeo = new THREE.CylinderGeometry(0.055, 0.075, 0.44, 10)
  barrelGeo.rotateX(Math.PI / 2)
  const radRingGeo = new THREE.TorusGeometry(0.095, 0.022, 6, 10)
  const flashGeo = new THREE.SphereGeometry(0.24, 8, 8)

  const leftGun = new THREE.Mesh(cannonPodGeo, armorMat)
  leftGun.position.set(-0.44, -0.1, 0.72)
  const leftBarrel = new THREE.Mesh(barrelGeo, coreGlowMat)
  leftBarrel.position.set(-0.44, -0.1, 1.18)
  const leftRad = new THREE.Mesh(radRingGeo, iceMat)
  leftRad.position.set(-0.44, -0.1, 1.12)

  const rightGun = new THREE.Mesh(cannonPodGeo, armorMat)
  rightGun.position.set(0.44, -0.1, 0.72)
  const rightBarrel = new THREE.Mesh(barrelGeo, coreGlowMat)
  rightBarrel.position.set(0.44, -0.1, 1.18)
  const rightRad = new THREE.Mesh(radRingGeo, iceMat)
  rightRad.position.set(0.44, -0.1, 1.12)

  const flashL = new THREE.Mesh(flashGeo, muzzleMat)
  flashL.position.set(-0.44, -0.1, 1.48)
  flashL.visible = false
  const flashR = new THREE.Mesh(flashGeo, muzzleMat)
  flashR.position.set(0.44, -0.1, 1.48)
  flashR.visible = false

  gunsGroup.add(leftGun, leftBarrel, leftRad, rightGun, rightBarrel, rightRad, flashL, flashR)
  bodyGroup.add(mainCarapace, cryoRing, coreCrystal, leftFang, rightFang)

  disposables.push(
    mainCarapaceGeo,
    ribGeo,
    ringGeo,
    coreCrystalGeo,
    crystalGeo,
    eyeGeo,
    fangGeo,
    cannonPodGeo,
    barrelGeo,
    radRingGeo,
    flashGeo
  )

  // 2. Восемь тяжёлых трёхсуставных крио-лап с коленными кристаллами и острыми когтями
  const femurGeo = new THREE.CylinderGeometry(0.072, 0.098, 0.68, 8)
  femurGeo.translate(0, 0.34, 0)
  const tibiaGeo = new THREE.CylinderGeometry(0.045, 0.078, 0.78, 8)
  tibiaGeo.translate(0, -0.39, 0)
  const tarsusGeo = new THREE.ConeGeometry(0.042, 0.34, 6)
  tarsusGeo.rotateX(Math.PI)
  tarsusGeo.translate(0, -0.17, 0)
  const kneeCrystalGeo = new THREE.OctahedronGeometry(0.11, 0)
  disposables.push(femurGeo, tibiaGeo, tarsusGeo, kneeCrystalGeo)

  const legs: CryoLeg[] = []
  const legConfigs: Array<{ side: -1 | 1; x: number; zOff: number; yaw: number; phase: number; reach: number }> = [
    { side: -1, x: -0.5, zOff: 0.46, yaw: 0.62, phase: 0, reach: 1.14 },
    { side: 1, x: 0.5, zOff: 0.46, yaw: -0.62, phase: Math.PI, reach: 1.14 },
    { side: -1, x: -0.58, zOff: 0.16, yaw: 0.22, phase: Math.PI, reach: 1.04 },
    { side: 1, x: 0.58, zOff: 0.16, yaw: -0.22, phase: 0, reach: 1.04 },
    { side: -1, x: -0.58, zOff: -0.16, yaw: -0.22, phase: 0, reach: 1.02 },
    { side: 1, x: 0.58, zOff: -0.16, yaw: 0.22, phase: Math.PI, reach: 1.02 },
    { side: -1, x: -0.5, zOff: -0.46, yaw: -0.62, phase: Math.PI, reach: 1.12 },
    { side: 1, x: 0.5, zOff: -0.46, yaw: 0.62, phase: 0, reach: 1.12 },
  ]

  for (const cfg of legConfigs) {
    const hip = new THREE.Group()
    hip.position.set(cfg.x, 0.8, cfg.zOff)
    hip.rotation.y = cfg.yaw
    hip.scale.setScalar(cfg.reach)

    const femur = new THREE.Mesh(femurGeo, armorMat)
    femur.rotation.z = -cfg.side * 0.88

    const knee = new THREE.Group()
    knee.position.set(cfg.side * 0.52, 0.44, 0)
    const baseKneeZ = cfg.side * 0.3
    knee.rotation.z = baseKneeZ

    const kneeCap = new THREE.Mesh(kneeCrystalGeo, iceMat)
    const tibia = new THREE.Mesh(tibiaGeo, hullMat)

    const ankle = new THREE.Group()
    ankle.position.set(0, -0.76, 0)
    ankle.rotation.z = -cfg.side * 0.16
    const tarsus = new THREE.Mesh(tarsusGeo, fangMat)
    ankle.add(tarsus)

    knee.add(kneeCap, tibia, ankle)
    hip.add(femur, knee)
    rig.add(hip)

    legs.push({
      hip,
      knee,
      ankle,
      side: cfg.side,
      baseYaw: cfg.yaw,
      baseKneeZ,
      phase: cfg.phase,
      reach: cfg.reach,
    })
  }

  // 3. Мировой пул ледяных осколков при попадании и гибели
  const SHARD_POOL_SIZE = 26
  const shardGeo = new THREE.OctahedronGeometry(0.085, 0)
  disposables.push(shardGeo)

  const shards: CryoShardState[] = []
  for (let i = 0; SHARD_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(shardGeo, i % 2 === 0 ? coreGlowMat : iceMat)
    mesh.visible = false
    root.add(mesh)
    shards.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6 })
  }

  let shardCursor = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false
  const DEATH_ANIM_SEC = 1.3
  let deathTimer = 0
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let stridePhase = Math.random() * Math.PI * 2

  const spawnIceBurst = (count: number, power: number) => {
    const dirX = entity.lastHitDir.x
    const dirZ = entity.lastHitDir.z
    const host = root.parent ?? root
    const isWorldHost = host !== root

    for (let i = 0; count > i; i++) {
      const slot = shards[shardCursor]
      shardCursor = (shardCursor + 1) % SHARD_POOL_SIZE
      if (slot.mesh.parent !== host) host.add(slot.mesh)
slot.active = true
slot.life = 0
slot.maxLife = 0.4 + Math.random() * 0.3
slot.mesh.visible = true
slot.mesh.position.set(
(isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.6,
(isWorldHost ? entity.pos.y : 0) + 0.85 + Math.random() * 0.45,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.6
)
const spread = (Math.random() - 0.5) * 2.5
slot.vx = (dirX + -dirZ * spread) * (power * (0.7 + Math.random() * 0.85))
slot.vz = (dirZ + dirX * spread) * (power * (0.7 + Math.random() * 0.85))
slot.vy = 2.4 + Math.random() * (power * 0.95)
}
}
const disposeBindings = [
engine.effect(() => {
const hp = entity.hp.value
if (prevHp > hp && entity.isActive.value) {
hitFlashTimer = 0.09
spawnIceBurst(0 >= hp ? 26 : 8, 0 >= hp ? 6.6 : 4.0)
}
prevHp = hp
}),
engine.effect(() => {
const alive = entity.isAlive.value
const active = entity.isActive.value
if (alive && hasDied) {
hasDied = false
deathTimer = 0
frostPuddle.visible = false
rig.position.set(0, 0, 0)
rig.rotation.set(0, 0, 0)
for (const s of shards) {
s.active = false
s.mesh.visible = false
}
}
if (!alive && !hasDied && active) {
hasDied = true
deathTimer = DEATH_ANIM_SEC
frostPuddle.visible = true
}
rig.visible = alive || deathTimer > 0
root.visible = active && (alive || deathTimer > 0 || frostPuddle.visible || shards.some((s) => s.active))
}),
() => {
for (const s of shards) s.mesh.parent?.remove(s.mesh)
for (const item of disposables) item.dispose()
},
]
return {
root,
disposeBindings,
onFrame: (dt, elapsed) => {
for (const s of shards) {
if (!s.active) continue
s.life += dt
if (s.life >= s.maxLife) {
s.active = false
s.mesh.visible = false
continue
}
s.vy -= 15 * dt
s.mesh.position.x += s.vx * dt
s.mesh.position.y += s.vy * dt
s.mesh.position.z += s.vz * dt
s.mesh.rotation.x += dt * 12
s.mesh.rotation.y += dt * 10
const isWorldShard = s.mesh.parent !== root
const wx = isWorldShard ? s.mesh.position.x : entity.pos.x + s.mesh.position.x
const wz = isWorldShard ? s.mesh.position.z : entity.pos.z + s.mesh.position.z
const gy = world.getElevationAt(wx, wz)
const fy = isWorldShard ? gy + 0.04 : gy - entity.pos.y + 0.04
if (fy >= s.mesh.position.y) {
s.mesh.position.y = fy
s.vy = Math.abs(s.vy) * 0.35
s.vx *= 0.65
s.vz *= 0.65
}
s.mesh.scale.setScalar(Math.max(0.25, 1 - s.life / s.maxLife))
}
// Предсмертное опрокидывание и сжатие лап с рассыпанием ледяных осколков
if (!entity.isAlive.value) {
if (deathTimer > 0) {
deathTimer = Math.max(0, deathTimer - dt)
const p = 1 - deathTimer / DEATH_ANIM_SEC
const flipEase = Math.min(1, p * 1.4)
rig.rotation.z = flipEase * Math.PI
rig.position.y = Math.sin(flipEase * Math.PI) * 0.5 + flipEase * 0.98
for (const leg of legs) {
const twitch = Math.sin(elapsed * 24 + leg.phase) * 0.14 * (1 - p)
leg.knee.rotation.z = leg.baseKneeZ - leg.side * flipEase * 0.8 + twitch
}
if (0 >= deathTimer) {
rig.visible = false
}
}
return
}
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
armorMat.emissiveIntensity = 0.08 + (hitFlashTimer / 0.09) * 0.9
} else {
armorMat.emissiveIntensity = 0.08
}
cryoRing.rotation.y = elapsed * 2.8
coreCrystal.rotation.y = -elapsed * 3.4
coreCrystal.position.y = 0.62 + Math.sin(elapsed * 4.2) * 0.04
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const isFiring = shotAgeMs >= 0 && 160 > shotAgeMs
flashL.visible = isFiring
flashR.visible = isFiring
gunsGroup.position.z = isFiring ? -0.14 : 0
leftFang.rotation.y = isFiring ? 0.5 : 0.28 + Math.sin(elapsed * 7) * 0.1
rightFang.rotation.y = isFiring ? -0.5 : -0.28 - Math.sin(elapsed * 7) * 0.1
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
const recoilDrop = isFiring ? -0.12 : 0
if (isMoving) {
stridePhase += dt * 14.5
for (const leg of legs) {
const theta = stridePhase + leg.phase
const lift = Math.max(0, Math.cos(theta))
leg.hip.rotation.y = leg.baseYaw + Math.sin(theta) * 0.36
leg.hip.position.y = 0.8 + lift * 0.17
leg.knee.rotation.z = leg.side * (0.3 - lift * 0.32)
}
bodyGroup.position.y = 0.92 + Math.abs(Math.sin(stridePhase * 0.5)) * 0.075 + recoilDrop
bodyGroup.rotation.z = Math.sin(stridePhase * 0.5) * 0.065
bodyGroup.rotation.x = 0.05
} else {
for (const leg of legs) {
leg.hip.rotation.y = leg.baseYaw + Math.sin(elapsed * 2.2 + leg.phase) * 0.04
leg.hip.position.y = 0.8
leg.knee.rotation.z = leg.baseKneeZ
}
bodyGroup.position.y = 0.92 + Math.sin(elapsed * 3.0) * 0.035 + recoilDrop
bodyGroup.rotation.z = 0
bodyGroup.rotation.x = 0
}
},
}
}
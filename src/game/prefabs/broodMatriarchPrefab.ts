import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface MatriarchLeg {
  hip: THREE.Group
  knee: THREE.Group
  ankle: THREE.Group
  side: -1 | 1
  baseYaw: number
  phase: number
}

interface AcidDropState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildBroodMatriarchPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const carapaceMat = new THREE.MeshLambertMaterial({
    color: 0x162218,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.16,
  })
  const broodSacMat = new THREE.MeshLambertMaterial({
    color: 0x65a30d,
    emissive: 0x84cc16,
    emissiveIntensity: 0.52,
  })
  const acidGlowMat = new THREE.MeshBasicMaterial({ color: 0xbef264 })
  const amberCoreMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const limbMat = new THREE.MeshLambertMaterial({ color: 0x0c130e })
  const shieldDomeMat = new THREE.MeshBasicMaterial({
    color: 0x84cc16,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const shieldRingMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const auraRingMat = new THREE.MeshBasicMaterial({
    color: 0x84cc16,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    carapaceMat,
    broodSacMat,
    acidGlowMat,
    amberCoreMat,
    eyeMat,
    limbMat,
    shieldDomeMat,
    shieldRingMat,
    auraRingMat,
  ]

  // 1. Кольцо споровой ауры на полу
  const auraRadius = Number(entity.meta.auraRadius ?? 3.8)
  const auraGroup = new THREE.Group()
  auraGroup.position.y = 0.04
  rig.add(auraGroup)

  const auraRingGeo = new THREE.RingGeometry(auraRadius - 0.15, auraRadius, 36)
  auraRingGeo.rotateX(-Math.PI / 2)
  const auraRing = new THREE.Mesh(auraRingGeo, auraRingMat)
  auraGroup.add(auraRing)
  disposables.push(auraRingGeo)

  // 2. Огромное сферическое тело Матриарха с короной споровых мешков и светящимся био-ядром
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 1.18, 0)
  rig.add(bodyGroup)

  const mainSphereGeo = new THREE.SphereGeometry(1.02, 22, 18)
  const mainSphere = new THREE.Mesh(mainSphereGeo, carapaceMat)
  mainSphere.scale.set(1.16, 0.88, 1.26)

  const crownRingGeo = new THREE.TorusGeometry(0.68, 0.08, 10, 24)
  crownRingGeo.rotateX(Math.PI / 2)
  const crownRing = new THREE.Mesh(crownRingGeo, amberCoreMat)
  crownRing.position.set(0, 0.64, -0.08)

  const topCoreGeo = new THREE.OctahedronGeometry(0.36, 1)
  const topCore = new THREE.Mesh(topCoreGeo, acidGlowMat)
  topCore.position.set(0, 0.86, -0.08)

  // Пульсирующие споровые мешки по периметру сферического панциря
  const sacGeo = new THREE.SphereGeometry(0.26, 10, 10)
  const sacs: THREE.Mesh[] = []
  for (let i = 0; 8 > i; i++) {
    const ang = (i * Math.PI * 2) / 8 + 0.2
    const sac = new THREE.Mesh(sacGeo, broodSacMat)
    sac.position.set(Math.sin(ang) * 0.94, 0.34, Math.cos(ang) * 1.02)
    sac.scale.setScalar(0.95 + (i % 2) * 0.22)
    bodyGroup.add(sac)
    sacs.push(sac)
  }

  // Кислотная глотка, мандибулы и 8 фасеточных глаз спереди (+Z)
  const mawGeo = new THREE.CylinderGeometry(0.42, 0.26, 0.38, 12)
  mawGeo.rotateX(Math.PI / 2)
  const maw = new THREE.Mesh(mawGeo, acidGlowMat)
  maw.position.set(0, -0.1, 1.18)

  const eyeGeo = new THREE.SphereGeometry(0.095, 8, 8)
  for (const [ex, ey, ez, sc] of [
    [-0.32, 0.2, 1.12, 1.15],
    [0.32, 0.2, 1.12, 1.15],
    [-0.54, 0.12, 0.98, 0.9],
    [0.54, 0.12, 0.98, 0.9],
    [-0.18, 0.38, 1.08, 0.9],
    [0.18, 0.38, 1.08, 0.9],
    [-0.7, 0.0, 0.8, 0.75],
    [0.7, 0.0, 0.8, 0.75],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    eye.scale.setScalar(sc)
    bodyGroup.add(eye)
  }

  bodyGroup.add(mainSphere, crownRing, topCore, maw)
  disposables.push(mainSphereGeo, crownRingGeo, topCoreGeo, sacGeo, mawGeo, eyeGeo)

  // 3. Десять трёхсуставных паучьих лап с плавной переборкой
  const femurGeo = new THREE.CylinderGeometry(0.085, 0.12, 0.88, 8)
  femurGeo.translate(0, 0.44, 0)
  const tibiaGeo = new THREE.CylinderGeometry(0.055, 0.085, 0.95, 8)
  tibiaGeo.translate(0, -0.475, 0)
  const tarsusGeo = new THREE.CylinderGeometry(0.025, 0.055, 0.56, 7)
  tarsusGeo.translate(0, -0.28, 0)
  const jointGeo = new THREE.SphereGeometry(0.1, 8, 8)
  disposables.push(femurGeo, tibiaGeo, tarsusGeo, jointGeo)

  const legs: MatriarchLeg[] = []
  const legSpecs: Array<{ side: -1 | 1; yaw: number; zOff: number; phase: number }> = [
    { side: -1, yaw: 0.78, zOff: 0.62, phase: 0.0 },
    { side: 1, yaw: -0.78, zOff: 0.62, phase: Math.PI },
    { side: -1, yaw: 0.42, zOff: 0.3, phase: Math.PI },
    { side: 1, yaw: -0.42, zOff: 0.3, phase: 0.0 },
    { side: -1, yaw: 0.0, zOff: 0.0, phase: 0.0 },
    { side: 1, yaw: 0.0, zOff: 0.0, phase: Math.PI },
    { side: -1, yaw: -0.42, zOff: -0.32, phase: Math.PI },
    { side: 1, yaw: 0.42, zOff: -0.32, phase: 0.0 },
    { side: -1, yaw: -0.78, zOff: -0.64, phase: 0.0 },
    { side: 1, yaw: 0.78, zOff: -0.64, phase: Math.PI },
  ]

  for (const spec of legSpecs) {
    const hip = new THREE.Group()
    hip.position.set(spec.side * 0.78, 1.02, spec.zOff)
    hip.rotation.y = spec.yaw

    const femur = new THREE.Mesh(femurGeo, carapaceMat)
    femur.rotation.z = -spec.side * 0.9

    const knee = new THREE.Group()
    knee.position.set(spec.side * 0.68, 0.54, 0)
    knee.rotation.z = spec.side * 0.22

    const kneeCap = new THREE.Mesh(jointGeo, broodSacMat)
    const tibia = new THREE.Mesh(tibiaGeo, limbMat)

    const ankle = new THREE.Group()
    ankle.position.set(0, -0.92, 0)
    ankle.rotation.z = -spec.side * 0.14
    const tarsus = new THREE.Mesh(tarsusGeo, acidGlowMat)
    ankle.add(tarsus)

    knee.add(kneeCap, tibia, ankle)
    hip.add(femur, knee)
    rig.add(hip)

    legs.push({ hip, knee, ankle, side: spec.side, baseYaw: spec.yaw, phase: spec.phase })
  }

  // 4. Энергетический кокон-щит (активен, пока живы питающие био-насосы)
  const shieldGroup = new THREE.Group()
  shieldGroup.position.set(0, 1.25, 0)
  rig.add(shieldGroup)

  const domeGeo = new THREE.SphereGeometry(1.75, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.66)
  const dome = new THREE.Mesh(domeGeo, shieldDomeMat)
  const ringGeo = new THREE.TorusGeometry(1.62, 0.055, 8, 28)
  ringGeo.rotateX(Math.PI / 2)
  const sRing = new THREE.Mesh(ringGeo, shieldRingMat)
  sRing.position.y = -0.15
  shieldGroup.add(dome, sRing)
  disposables.push(domeGeo, ringGeo)

  // 5. Пул кислотных капель
  const DROP_POOL_SIZE = 32
  const dropGeo = new THREE.SphereGeometry(0.085, 6, 6)
  disposables.push(dropGeo)

  const drops: AcidDropState[] = []
  for (let i = 0; DROP_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(dropGeo, i % 2 === 0 ? acidGlowMat : broodSacMat)
    mesh.visible = false
    root.add(mesh)
    drops.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65 })
  }

  let dropCursor = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false
  const DEATH_ANIM_SEC = 1.65
  let deathTimer = 0
  let deathPulseTimer = 0
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let stridePhase = 0

  const spawnAcidBurst = (count: number, power: number, spreadWidth = 2.4) => {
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
      slot.maxLife = 0.45 + Math.random() * 0.35
      slot.mesh.visible = true
      slot.mesh.position.set(
        (isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.9,
        (isWorldHost ? entity.pos.y : 0) + 1.2 + Math.random() * 0.6,
        (isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.9
      )
      const spread = (Math.random() - 0.5) * spreadWidth
      slot.vx = (dirX + -dirZ * spread) * (power * (0.7 + Math.random() * 0.85))
      slot.vz = (dirZ + dirX * spread) * (power * (0.7 + Math.random() * 0.85))
      slot.vy = 2.4 + Math.random() * (power * 0.95)
    }
  }

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        hitFlashTimer = 0.095
        spawnAcidBurst(0 >= hp ? 28 : 9, 0 >= hp ? 6.8 : 4.0)
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value
      const externalShield = entity.meta.shieldActive !== false

      if (alive && hasDied) {
        hasDied = false
        deathTimer = 0
        rig.position.y = 0
        for (const d of drops) {
          d.active = false
          d.mesh.visible = false
        }
      }
      if (!alive && !hasDied && active) {
        hasDied = true
        deathTimer = DEATH_ANIM_SEC
        deathPulseTimer = 0.22
        auraGroup.visible = false
      }

      shieldGroup.visible = alive && externalShield
      rig.visible = alive || deathTimer > 0
      root.visible = active && (alive || deathTimer > 0 || drops.some((d) => d.active))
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
const fy = isWorldDrop ? gy + 0.04 : gy - entity.pos.y + 0.04
if (fy >= d.mesh.position.y) {
d.mesh.position.y = fy
d.vy = Math.abs(d.vy) * 0.35
d.vx *= 0.65
d.vz *= 0.65
}
d.mesh.scale.setScalar(Math.max(0.2, 1 - d.life / d.maxLife))
}
// Предсмертная агония без сжатия в точку
if (!entity.isAlive.value) {
if (deathTimer > 0) {
deathTimer = Math.max(0, deathTimer - dt)
const progress = 1 - deathTimer / DEATH_ANIM_SEC
deathPulseTimer -= dt
if (0 >= deathPulseTimer) {
deathPulseTimer = 0.24
spawnAcidBurst(14, 5.8, 2.8)
}
rig.position.y = -progress * 0.42
bodyGroup.position.x = Math.sin(elapsed * 46) * 0.14 * (1 - progress)
bodyGroup.position.z = Math.cos(elapsed * 40) * 0.14 * (1 - progress)
carapaceMat.emissiveIntensity = 0.45 + Math.sin(elapsed * 30) * 0.4
for (const leg of legs) {
leg.hip.rotation.y = leg.baseYaw + Math.sin(elapsed * 18 + leg.phase) * 0.36
leg.knee.rotation.z = leg.side * (0.22 + Math.cos(elapsed * 16 + leg.phase) * 0.28)
}
if (0 >= deathTimer) {
spawnAcidBurst(28, 7.2, 3.2)
rig.visible = false
}
}
return
}
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
carapaceMat.emissiveIntensity = 0.16 + (hitFlashTimer / 0.095) * 0.85
} else {
carapaceMat.emissiveIntensity = 0.16
}
topCore.rotation.y = elapsed * 2.5
crownRing.rotation.y = -elapsed * 1.8
if (shieldGroup.visible) {
shieldGroup.rotation.y = elapsed * 2.2
}
for (let i = 0; sacs.length > i; i++) {
sacs[i].scale.setScalar(0.95 + Math.sin(elapsed * 5 + i) * 0.16)
}
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const isSpitting = shotAgeMs >= 0 && 260 > shotAgeMs
maw.scale.setScalar(isSpitting ? 1.38 : 1.0 + Math.sin(elapsed * 5.5) * 0.08)
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - rig.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
rig.rotation.y += diff * Math.min(1, dt * 4.8)
}
}
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving = moved > 0.004 || entity.state.value === 'chase'
if (isMoving) {
stridePhase += dt * 13.5
for (const leg of legs) {
const theta = stridePhase + leg.phase
const lift = Math.max(0, Math.cos(theta))
leg.hip.rotation.y = leg.baseYaw + Math.sin(theta) * 0.34
leg.hip.position.y = 1.02 + lift * 0.18
leg.knee.rotation.z = leg.side * (0.22 - lift * 0.28)
}
bodyGroup.position.y = 1.18 + Math.abs(Math.sin(stridePhase)) * 0.07
} else {
for (const leg of legs) {
leg.hip.rotation.y = leg.baseYaw
leg.hip.position.y = 1.02
leg.knee.rotation.z = leg.side * 0.22
}
bodyGroup.position.y = 1.18 + Math.sin(elapsed * 3.0) * 0.04
}
},
}
}
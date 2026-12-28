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

export const buildSpiderDronePrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  // Грейд защиты (tier: 1 — лёгкий разведывательный, 2 — штурмовой, 3 — тяжёлый)
  const tier = Math.max(1, Math.min(3, Number(entity.meta.shieldTier ?? 1)))
  const accentColor = entity.color || 0xdc2626
  const shieldColor = tier === 1 ? 0x38bdf8 : tier === 2 ? 0xf59e0b : 0xf43f5e

  const chassisMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    emissive: 0xf97316,
    emissiveIntensity: 0,
  })
  const armorMat = new THREE.MeshLambertMaterial({
    color: 0x0f172a,
    emissive: 0x38bdf8,
    emissiveIntensity: 0,
  })
  const legMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const pistonMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
  const gunMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const shieldMat = new THREE.MeshBasicMaterial({
    color: shieldColor,
    transparent: true,
    opacity: 0.16 + tier * 0.05,
    wireframe: tier === 1,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const shieldArcMat = new THREE.MeshBasicMaterial({
    color: shieldColor,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    chassisMat,
    armorMat,
    legMat,
    pistonMat,
    gunMat,
    eyeMat,
    shieldMat,
    shieldArcMat,
  ]

  // 1. Низкопрофильный панцирь-брюшко паука
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.56, 0)
  rig.add(bodyGroup)

  const coreGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.28, 8)
  const core = new THREE.Mesh(coreGeo, chassisMat)

  const carapaceGeo = new THREE.BoxGeometry(0.56, 0.16, 0.68)
  const carapace = new THREE.Mesh(carapaceGeo, armorMat)
  carapace.position.set(0, 0.14, -0.04)

  const visorGeo = new THREE.BoxGeometry(0.36, 0.08, 0.08)
  const visor = new THREE.Mesh(visorGeo, eyeMat)
  visor.position.set(0, 0.06, 0.36)

  // Верхняя турельная установка со спаренными стволами
  const turretGroup = new THREE.Group()
  turretGroup.position.set(0, 0.24, -0.02)
  bodyGroup.add(turretGroup)

  const turretBaseGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.14, 10)
  const turretBase = new THREE.Mesh(turretBaseGeo, gunMat)

  const barrelGeo = new THREE.CylinderGeometry(0.028, 0.032, 0.48, 8)
  barrelGeo.rotateX(Math.PI / 2)
  const barrelL = new THREE.Mesh(barrelGeo, gunMat)
  barrelL.position.set(-0.1, 0.03, 0.26)
  const barrelR = new THREE.Mesh(barrelGeo, gunMat)
  barrelR.position.set(0.1, 0.03, 0.26)

    turretGroup.add(turretBase, barrelL, barrelR)
  bodyGroup.add(core, carapace, visor)
  disposables.push(coreGeo, carapaceGeo, visorGeo, turretBaseGeo, barrelGeo)

  // Усиленный устрашающий обвес для больших штурмовых пауков (tier >= 2)
  if (tier >= 2) {
    const heavyBustleGeo = new THREE.SphereGeometry(0.36, 12, 10)
    heavyBustleGeo.scale(1.05, 0.78, 1.38)
    const heavyBustle = new THREE.Mesh(heavyBustleGeo, armorMat)
    heavyBustle.position.set(0, 0.14, -0.46)

    const ribBandGeo = new THREE.TorusGeometry(0.32, 0.04, 6, 12, Math.PI * 1.2)
    for (let r = 0; 3 > r; r++) {
      const rib = new THREE.Mesh(ribBandGeo, chassisMat)
      rib.position.set(0, 0.16, -0.32 - r * 0.18)
      rib.rotation.z = -Math.PI * 0.1
      rib.scale.setScalar(1.02 - r * 0.08)
      bodyGroup.add(rib)
    }

    // Хищные боковые оптические глаза-линзы и передние вибро-жвалы
    const sideEyeGeo = new THREE.SphereGeometry(0.045, 7, 7)
    for (const [ex, ey, ez] of [
      [-0.22, 0.08, 0.34],
      [0.22, 0.08, 0.34],
      [-0.27, 0.03, 0.28],
      [0.27, 0.03, 0.28],
    ] as const) {
      const sEye = new THREE.Mesh(sideEyeGeo, eyeMat)
      sEye.position.set(ex, ey, ez)
      bodyGroup.add(sEye)
    }

    const mechMandibleGeo = new THREE.ConeGeometry(0.045, 0.36, 5)
    mechMandibleGeo.rotateX(Math.PI * 0.52)
    const mandL = new THREE.Mesh(mechMandibleGeo, pistonMat)
    mandL.position.set(-0.18, -0.04, 0.48)
    mandL.rotation.y = 0.24
    const mandR = new THREE.Mesh(mechMandibleGeo, pistonMat)
    mandR.position.set(0.18, -0.04, 0.48)
    mandR.rotation.y = -0.24

    // Боковые ракетные блоки на башне
    const podGeo = new THREE.BoxGeometry(0.14, 0.14, 0.28)
    const podL = new THREE.Mesh(podGeo, chassisMat)
    podL.position.set(-0.24, 0.04, 0.02)
    const podR = new THREE.Mesh(podGeo, chassisMat)
    podR.position.set(0.24, 0.04, 0.02)

    turretGroup.add(podL, podR)
    bodyGroup.add(heavyBustle, mandL, mandR)
    disposables.push(heavyBustleGeo, ribBandGeo, sideEyeGeo, mechMandibleGeo, podGeo)
  }

  // 2. Детализированные 3-суставные паучьи лапы (бедро + гидроцилиндр + колено + голень + коготь)
  const hipSocketGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.12, 8)
  const upperLegGeo = new THREE.BoxGeometry(0.065, 0.075, 0.42)
  const pistonGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.34, 6)
  pistonGeo.rotateX(Math.PI / 2)
  const kneeJointGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.11, 8)
  kneeJointGeo.rotateZ(Math.PI / 2)
  const lowerLegGeo = new THREE.BoxGeometry(0.05, 0.46, 0.06)
  const ankleJointGeo = new THREE.SphereGeometry(0.04, 8, 8)
  const clawGeo = new THREE.ConeGeometry(0.035, 0.18, 6)
  clawGeo.rotateX(Math.PI)

  disposables.push(
    hipSocketGeo,
    upperLegGeo,
    pistonGeo,
    kneeJointGeo,
    lowerLegGeo,
    ankleJointGeo,
    clawGeo
  )

  const legConfigs =
    tier >= 2
      ? [
          // 8 лап для больших штурмовых пауков (tier 2 и 3)
          { name: 'FL1', baseYaw: Math.PI * 0.18, side: 1, frontSign: 1, zPos: 0.28, phase: 0 },
          { name: 'FR1', baseYaw: -Math.PI * 0.18, side: -1, frontSign: 1, zPos: 0.28, phase: Math.PI },
          { name: 'FL2', baseYaw: Math.PI * 0.36, side: 1, frontSign: 1, zPos: 0.1, phase: Math.PI },
          { name: 'FR2', baseYaw: -Math.PI * 0.36, side: -1, frontSign: 1, zPos: 0.1, phase: 0 },
          { name: 'RL1', baseYaw: Math.PI * 0.64, side: 1, frontSign: -1, zPos: -0.08, phase: 0 },
          { name: 'RR1', baseYaw: -Math.PI * 0.64, side: -1, frontSign: -1, zPos: -0.08, phase: Math.PI },
          { name: 'RL2', baseYaw: Math.PI * 0.82, side: 1, frontSign: -1, zPos: -0.26, phase: Math.PI },
          { name: 'RR2', baseYaw: -Math.PI * 0.82, side: -1, frontSign: -1, zPos: -0.26, phase: 0 },
        ]
      : [
          // Классические 4 лапы для лёгких разведывательных дронов (tier 1, станция метро)
          { name: 'FL', baseYaw: Math.PI * 0.26, side: 1, frontSign: 1, zPos: 0.22, phase: 0 },
          { name: 'RR', baseYaw: -Math.PI * 0.74, side: -1, frontSign: -1, zPos: -0.22, phase: 0 },
          { name: 'FR', baseYaw: -Math.PI * 0.26, side: -1, frontSign: 1, zPos: 0.22, phase: Math.PI },
          { name: 'RL', baseYaw: Math.PI * 0.74, side: 1, frontSign: -1, zPos: -0.22, phase: Math.PI },
        ]

  const legs = legConfigs.map((cfg) => {
    const yawPivot = new THREE.Group()
    yawPivot.position.set(cfg.side * 0.24, 0.48, cfg.zPos)
    yawPivot.rotation.y = cfg.baseYaw

    const hipSocket = new THREE.Mesh(hipSocketGeo, armorMat)
    yawPivot.add(hipSocket)

    const hipLiftPivot = new THREE.Group()
    yawPivot.add(hipLiftPivot)

    const upper = new THREE.Mesh(upperLegGeo, legMat)
    upper.position.set(0, 0.08, 0.21)
    upper.rotation.x = -0.34

    const piston = new THREE.Mesh(pistonGeo, pistonMat)
    piston.position.set(0, 0.14, 0.18)
    piston.rotation.x = -0.28

    hipLiftPivot.add(upper, piston)

    const kneePivot = new THREE.Group()
    kneePivot.position.set(0, 0.16, 0.4)
    hipLiftPivot.add(kneePivot)

    const kneeDrum = new THREE.Mesh(kneeJointGeo, eyeMat)
    const lower = new THREE.Mesh(lowerLegGeo, armorMat)
    lower.position.set(0, -0.22, 0.08)
    lower.rotation.x = -0.32

    const anklePivot = new THREE.Group()
    anklePivot.position.set(0, -0.44, 0.16)
    const ankle = new THREE.Mesh(ankleJointGeo, pistonMat)
    const claw = new THREE.Mesh(clawGeo, gunMat)
    claw.position.set(0, -0.09, 0.02)
    claw.rotation.x = -0.15

    anklePivot.add(ankle, claw)
    kneePivot.add(kneeDrum, lower, anklePivot)
    rig.add(yawPivot)

    return {
      yawPivot,
      hipLiftPivot,
      kneePivot,
      anklePivot,
      baseYaw: cfg.baseYaw,
      side: cfg.side,
      frontSign: cfg.frontSign,
      phase: cfg.phase,
    }
  })

  // 3. Энергетический щит защиты
  const shieldGroup = new THREE.Group()
  shieldGroup.position.set(0, 0.62, 0)
  rig.add(shieldGroup)

  const domeGeo = new THREE.SphereGeometry(0.76, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)
  const dome = new THREE.Mesh(domeGeo, shieldMat)
  shieldGroup.add(dome)
  disposables.push(domeGeo)

  const arcGeo = new THREE.RingGeometry(0.68, 0.75, 16, 1, -0.45, 0.9)
  arcGeo.rotateX(-Math.PI / 2)
  disposables.push(arcGeo)

  const shieldPlates: THREE.Mesh[] = []
  const plateCount = tier + 1
  for (let i = 0; plateCount > i; i++) {
    const plate = new THREE.Mesh(arcGeo, shieldArcMat)
    plate.position.y = -0.22 + i * 0.14
    plate.rotation.y = (i * Math.PI * 2) / plateCount
    shieldGroup.add(plate)
    shieldPlates.push(plate)
  }

  // 4. Пул электрических искр при попадании и клубов дыма при критическом уроне (в мировом пространстве)
  const SPARK_POOL_SIZE = 32
  const SMOKE_POOL_SIZE = 18

  const sparkGeo = new THREE.BoxGeometry(0.05, 0.05, 0.14)
  const hotSparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const arcSparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const smokeGeo = new THREE.SphereGeometry(0.14, 7, 7)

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
      color: i % 2 === 0 ? 0x1e293b : 0x334155,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
    disposables.push(mat)
    const mesh = new THREE.Mesh(smokeGeo, mat)
    mesh.visible = false
    root.add(mesh)
    smokePuffs.push({ mesh, mat, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.9 })
  }

  let sparkCursor = 0
  let smokeCursor = 0
  let smokeEmitTimer = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false

  const spawnSparkBurst = (count: number, power: number, spreadWidth = 1.6) => {
    const dirX = entity.lastHitDir.x
    const dirZ = entity.lastHitDir.z
    const host = root.parent ?? root
    const isWorldHost = host !== root

    for (let i = 0; count > i; i++) {
      const slot = sparks[sparkCursor]
      sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE

      if (slot.mesh.parent !== host) {
        host.add(slot.mesh)
      }

      slot.active = true
      slot.life = 0
      slot.maxLife = 0.28 + Math.random() * 0.25
      slot.mesh.visible = true
      slot.mesh.position.set(
        (isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.34,
        (isWorldHost ? entity.pos.y : 0) + 0.58 + Math.random() * 0.28,
        (isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.34
      )

      const spread = (Math.random() - 0.5) * spreadWidth
      slot.vx = (dirX + -dirZ * spread) * (power * (0.7 + Math.random() * 0.85))
      slot.vz = (dirZ + dirX * spread) * (power * (0.7 + Math.random() * 0.85))
      slot.vy = 2.2 + Math.random() * (power * 0.85)
    }
  }

  const spawnSmokePuff = () => {
    const host = root.parent ?? root
    const isWorldHost = host !== root
    const slot = smokePuffs[smokeCursor]
    smokeCursor = (smokeCursor + 1) % SMOKE_POOL_SIZE

    if (slot.mesh.parent !== host) {
      host.add(slot.mesh)
    }

    slot.active = true
    slot.life = 0
    slot.maxLife = 0.75 + Math.random() * 0.35
    slot.mesh.visible = true
    slot.mesh.scale.setScalar(0.55)
    slot.mat.opacity = 0.62
    slot.mesh.position.set(
      (isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.24,
      (isWorldHost ? entity.pos.y : 0) + 0.74,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.24
)
slot.vx = (Math.random() - 0.5) * 0.55
slot.vy = 1.25 + Math.random() * 0.55
slot.vz = (Math.random() - 0.5) * 0.55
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
hitFlashTimer = 0.09
const isFatal = 0 >= hp
const isCriticalHit = dmg >= 26 || (prevHp / Math.max(1, entity.maxHp) > 0.45 && 0.45 >= hp / Math.max(1, entity.maxHp))
if (isFatal) {
spawnSparkBurst(26, 6.2, 2.6)
} else if (isCriticalHit) {
spawnSparkBurst(14, 4.8, 2.0)
spawnSmokePuff()
} else {
spawnSparkBurst(7, 3.6, 1.5)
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
rig.visible = alive
shieldGroup.visible = alive && hpRatio > 0.45
const hasActiveFx = sparks.some((s) => s.active) || smokePuffs.some((p) => p.active)
root.visible = active && (alive || hasActiveFx)
}),
() => {
for (const s of sparks) {
s.mesh.parent?.remove(s.mesh)
}
for (const p of smokePuffs) {
p.mesh.parent?.remove(p.mesh)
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
// 1. Симуляция разлёта искр и подъёма клубов дыма в мировых координатах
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
sp.mesh.rotation.y += dt * 14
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
sm.mesh.scale.setScalar(0.55 + k * 1.45)
sm.mat.opacity = Math.max(0, 0.62 * (1 - k))
}
if (!entity.isAlive.value) return
// 2. Вспышка корпуса при попадании и постоянный дым с микроискрами при критическом HP (<= 42%)
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
const f = hitFlashTimer / 0.09
chassisMat.emissiveIntensity = f * 0.85
armorMat.emissiveIntensity = f * 0.75
} else {
chassisMat.emissiveIntensity = 0
armorMat.emissiveIntensity = 0
}
const hpRatio = entity.hp.value / Math.max(1, entity.maxHp)
if (0.42 >= hpRatio && entity.isActive.value) {
smokeEmitTimer -= dt
if (0 >= smokeEmitTimer) {
smokeEmitTimer = 0.14
spawnSmokePuff()
if (Math.random() < 0.35) {
spawnSparkBurst(2, 2.4, 2.4)
}
}
}
// 3. Наведение корпуса и верхней турели на игрока
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - rig.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
rig.rotation.y += diff * Math.min(1, dt * 8)
}
}
// 4. Трёхсуставная шагающая походка лапками
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const speed = dt > 0 ? moved / dt : 0
const isMoving =
speed > 0.08 ||
entity.state.value === 'chase' ||
entity.state.value === 'run'
const targetBlend = isMoving ? 1 : 0
gaitBlend += (targetBlend - gaitBlend) * Math.min(1, dt * 10)
const stepFreq = isMoving ? Math.max(11, Math.min(20, speed * 3.4)) : 4
stridePhase += dt * stepFreq
for (const leg of legs) {
const theta = stridePhase + leg.phase
const swingSin = Math.sin(theta)
const lift = Math.max(0, Math.cos(theta)) * gaitBlend
const sweepDir = leg.side * leg.frontSign
leg.yawPivot.rotation.y = leg.baseYaw + sweepDir * swingSin * 0.32 * gaitBlend
leg.hipLiftPivot.rotation.x = -lift * 0.42
leg.kneePivot.rotation.x = lift * 0.68
leg.anklePivot.rotation.x = -lift * 0.26
}
const bodyBob = Math.abs(Math.sin(stridePhase)) * 0.045 * gaitBlend
const idleHover = Math.sin(elapsed * 3.5) * 0.015 * (1 - gaitBlend)
bodyGroup.position.y = 0.56 + bodyBob + idleHover
bodyGroup.rotation.z = Math.sin(stridePhase) * 0.045 * gaitBlend
bodyGroup.rotation.x = 0.05 * gaitBlend
// 5. Вращение сегментов энергощита
shieldGroup.rotation.y = elapsed * (1.4 + tier * 0.5)
for (let i = 0; shieldPlates.length > i; i++) {
shieldPlates[i].rotation.y += dt * (i % 2 === 0 ? 1.8 : -1.8)
}
},
}
}
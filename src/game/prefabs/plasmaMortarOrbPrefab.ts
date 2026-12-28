import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface PlasmaSparkState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

interface ArtilleryLeg {
  hip: THREE.Group
  knee: THREE.Group
  ankle: THREE.Group
  side: -1 | 1
  baseYaw: number
  baseKneeZ: number
  phase: number
  reach: number
}

export const buildPlasmaMortarOrbPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const scaleFactor = Math.max(0.95, (entity.size.y || 2.0) / 2.0)
  rig.scale.setScalar(scaleFactor)

  const armorMat = new THREE.MeshLambertMaterial({
    color: 0x1e2538,
    emissive: 0xd97706,
    emissiveIntensity: 0.16,
  })
  const darkChitinMat = new THREE.MeshLambertMaterial({
    color: 0x0f172a,
    emissive: 0x9a3412,
    emissiveIntensity: 0.12,
  })
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const plasmaGlowMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
  const coreRingMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const scorchMat = new THREE.MeshBasicMaterial({
    color: 0x1c1917,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })

  const disposables: Array<{ dispose: () => void }> = [
    armorMat,
    darkChitinMat,
    steelMat,
    plasmaGlowMat,
    coreRingMat,
    eyeMat,
    scorchMat,
  ]

  // Выжженное пятно на полу после взрыва паука-ракетницы
  const scorchGeo = new THREE.CircleGeometry(1.5, 22)
  scorchGeo.rotateX(-Math.PI / 2)
  const scorchMark = new THREE.Mesh(scorchGeo, scorchMat)
  scorchMark.position.y = 0.085
  scorchMark.visible = false
  scorchMark.frustumCulled = false
  root.add(scorchMark)
  disposables.push(scorchGeo)

  // 1. Многогранный осадный бронепанцирь с радиальными рёбрами и ракетно-миномётной башней
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.9, 0)
  rig.add(bodyGroup)

  const hullGeo = new THREE.DodecahedronGeometry(0.66, 1)
  hullGeo.scale(1.18, 0.78, 1.24)
  const hull = new THREE.Mesh(hullGeo, armorMat)

  const beltGeo = new THREE.TorusGeometry(0.72, 0.06, 8, 24)
  beltGeo.rotateX(Math.PI / 2)
  const belt = new THREE.Mesh(beltGeo, coreRingMat)
  belt.position.y = 0.04

  // Радиальные пластины-радиаторы по бокам корпуса
  const finGeo = new THREE.BoxGeometry(0.14, 0.34, 0.56)
  for (const sx of [-1, 1] as const) {
    const fin = new THREE.Mesh(finGeo, darkChitinMat)
    fin.position.set(sx * 0.72, 0.14, -0.06)
    fin.rotation.z = -sx * 0.32
    bodyGroup.add(fin)
  }

  // Поворотная осадная башня с центральной миномётной шахтой и 4 боковыми ракетными трубами
  const turretGroup = new THREE.Group()
  turretGroup.position.y = 0.5
  bodyGroup.add(turretGroup)

  const turretBaseGeo = new THREE.CylinderGeometry(0.4, 0.5, 0.24, 12)
  const turretBase = new THREE.Mesh(turretBaseGeo, darkChitinMat)

  const mortarTubeGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.58, 14, 1, true)
  const mortarTube = new THREE.Mesh(mortarTubeGeo, armorMat)
  mortarTube.position.set(0, 0.28, 0.05)
  mortarTube.rotation.x = 0.24

  const mortarCoreGeo = new THREE.SphereGeometry(0.19, 10, 10)
  const mortarCore = new THREE.Mesh(mortarCoreGeo, plasmaGlowMat)
  mortarCore.position.set(0, 0.38, 0.08)

  // Четыре боковые пусковые трубы реактивных зарядов
  const podTubeGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.5, 10)
  const podCapGeo = new THREE.SphereGeometry(0.075, 8, 8)
  for (const [px, pz] of [
    [-0.36, -0.06],
    [0.36, -0.06],
    [-0.34, 0.16],
    [0.34, 0.16],
  ] as const) {
    const tube = new THREE.Mesh(podTubeGeo, steelMat)
    tube.position.set(px, 0.24, pz)
    tube.rotation.x = 0.26
    const warhead = new THREE.Mesh(podCapGeo, plasmaGlowMat)
    warhead.position.set(px, 0.46, pz + 0.06)
    turretGroup.add(tube, warhead)
  }

  turretGroup.add(turretBase, mortarTube, mortarCore)

  // 6 фасеточных глаз-дальномеров и передние металлические жвалы (+Z)
  const eyeGeo = new THREE.SphereGeometry(0.068, 8, 8)
  for (const [ex, ey, ez, sc] of [
    [-0.2, 0.16, 0.76, 1.2],
    [0.2, 0.16, 0.76, 1.2],
    [0, 0.26, 0.78, 1.1],
    [-0.38, 0.1, 0.66, 0.9],
    [0.38, 0.1, 0.66, 0.9],
    [0, 0.08, 0.8, 0.85],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    eye.scale.setScalar(sc)
    bodyGroup.add(eye)
  }

  const jawGeo = new THREE.ConeGeometry(0.068, 0.46, 5)
  jawGeo.rotateX(Math.PI * 0.52)
  const leftJaw = new THREE.Mesh(jawGeo, steelMat)
  leftJaw.position.set(-0.24, -0.08, 0.82)
  leftJaw.rotation.y = 0.28
  const rightJaw = new THREE.Mesh(jawGeo, steelMat)
  rightJaw.position.set(0.24, -0.08, 0.82)
  rightJaw.rotation.y = -0.28

  bodyGroup.add(hull, belt, leftJaw, rightJaw)
  disposables.push(
    hullGeo,
    beltGeo,
    finGeo,
    turretBaseGeo,
    mortarTubeGeo,
    mortarCoreGeo,
    podTubeGeo,
    podCapGeo,
    eyeGeo,
    jawGeo
  )

  // 2. Восемь мощных опорных лап с гидравлическими стабилизаторами и когтями-анкерами
  const femurGeo = new THREE.CylinderGeometry(0.068, 0.095, 0.64, 8)
  femurGeo.translate(0, 0.32, 0)
  const tibiaGeo = new THREE.CylinderGeometry(0.042, 0.075, 0.76, 8)
  tibiaGeo.translate(0, -0.38, 0)
  const anchorGeo = new THREE.ConeGeometry(0.048, 0.34, 6)
  anchorGeo.rotateX(Math.PI)
  anchorGeo.translate(0, -0.17, 0)
  const jointGeo = new THREE.OctahedronGeometry(0.095, 0)
  disposables.push(femurGeo, tibiaGeo, anchorGeo, jointGeo)

  const legs: ArtilleryLeg[] = []
  const legSpecs: Array<{ side: -1 | 1; x: number; zOff: number; yaw: number; phase: number; reach: number }> = [
    { side: -1, x: -0.48, zOff: 0.44, yaw: 0.64, phase: 0, reach: 1.14 },
    { side: 1, x: 0.48, zOff: 0.44, yaw: -0.64, phase: Math.PI, reach: 1.14 },
    { side: -1, x: -0.56, zOff: 0.15, yaw: 0.22, phase: Math.PI, reach: 1.04 },
    { side: 1, x: 0.56, zOff: 0.15, yaw: -0.22, phase: 0, reach: 1.04 },
    { side: -1, x: -0.56, zOff: -0.15, yaw: -0.22, phase: 0, reach: 1.02 },
    { side: 1, x: 0.56, zOff: -0.15, yaw: 0.22, phase: Math.PI, reach: 1.02 },
    { side: -1, x: -0.48, zOff: -0.44, yaw: -0.64, phase: Math.PI, reach: 1.12 },
    { side: 1, x: 0.48, zOff: -0.44, yaw: 0.64, phase: 0, reach: 1.12 },
  ]

  for (const spec of legSpecs) {
    const hip = new THREE.Group()
    hip.position.set(spec.x, 0.78, spec.zOff)
    hip.rotation.y = spec.yaw
    hip.scale.setScalar(spec.reach)

    const femur = new THREE.Mesh(femurGeo, armorMat)
    femur.rotation.z = -spec.side * 0.88

    const knee = new THREE.Group()
    knee.position.set(spec.side * 0.5, 0.4, 0)
    const baseKneeZ = spec.side * 0.28
    knee.rotation.z = baseKneeZ

    const cap = new THREE.Mesh(jointGeo, plasmaGlowMat)
    const tibia = new THREE.Mesh(tibiaGeo, darkChitinMat)

    const ankle = new THREE.Group()
    ankle.position.set(0, -0.74, 0)
    ankle.rotation.z = -spec.side * 0.16
    const anchor = new THREE.Mesh(anchorGeo, coreRingMat)
    ankle.add(anchor)

    knee.add(cap, tibia, ankle)
    hip.add(femur, knee)
    rig.add(hip)

    legs.push({
      hip,
      knee,
      ankle,
      side: spec.side,
      baseYaw: spec.yaw,
      baseKneeZ,
      phase: spec.phase,
      reach: spec.reach,
    })
  }

  // 3. Мировой пул огненно-плазменных искр при попаданиях, залпах и взрыве
  const SPARK_POOL_SIZE = 28
  const sparkGeo = new THREE.BoxGeometry(0.07, 0.07, 0.16)
  disposables.push(sparkGeo)

  const sparks: PlasmaSparkState[] = []
  for (let i = 0; SPARK_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, i % 2 === 0 ? coreRingMat : plasmaGlowMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55 })
  }

  let sparkCursor = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false
  const DEATH_ANIM_SEC = 1.3
  let deathTimer = 0
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let stridePhase = Math.random() * Math.PI * 2

  const spawnPlasmaBurst = (count: number, power: number) => {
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
        spawnPlasmaBurst(0 >= hp ? 28 : 8, 0 >= hp ? 6.8 : 4.2)
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value

      if (alive && hasDied) {
        hasDied = false
        deathTimer = 0
        scorchMark.visible = false
        rig.position.set(0, 0, 0)
        rig.rotation.set(0, 0, 0)
        for (const s of sparks) {
          s.active = false
          s.mesh.visible = false
}
}
if (!alive && !hasDied && active) {
hasDied = true
deathTimer = DEATH_ANIM_SEC
scorchMark.visible = true
}
rig.visible = alive || deathTimer > 0
root.visible = active && (alive || deathTimer > 0 || scorchMark.visible || sparks.some((s) => s.active))
}),
() => {
for (const s of sparks) s.mesh.parent?.remove(s.mesh)
for (const item of disposables) item.dispose()
},
]
return {
root,
disposeBindings,
onFrame: (dt, elapsed) => {
for (const s of sparks) {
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
s.mesh.rotation.x += dt * 14
s.mesh.rotation.y += dt * 12
const isWorldSpark = s.mesh.parent !== root
const wx = isWorldSpark ? s.mesh.position.x : entity.pos.x + s.mesh.position.x
const wz = isWorldSpark ? s.mesh.position.z : entity.pos.z + s.mesh.position.z
const gy = world.getElevationAt(wx, wz)
const fy = isWorldSpark ? gy + 0.04 : gy - entity.pos.y + 0.04
if (fy >= s.mesh.position.y) {
s.mesh.position.y = fy
s.vy = Math.abs(s.vy) * 0.35
s.vx *= 0.65
s.vz *= 0.65
}
s.mesh.scale.setScalar(Math.max(0.25, 1 - s.life / s.maxLife))
}
// Предсмертное опрокидывание и разлёт искр при взрыве боекомплекта
if (!entity.isAlive.value) {
if (deathTimer > 0) {
deathTimer = Math.max(0, deathTimer - dt)
const p = 1 - deathTimer / DEATH_ANIM_SEC
const flipEase = Math.min(1, p * 1.4)
rig.rotation.z = flipEase * Math.PI
rig.position.y = Math.sin(flipEase * Math.PI) * 0.5 + flipEase * 0.96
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
armorMat.emissiveIntensity = 0.16 + (hitFlashTimer / 0.09) * 0.85
} else {
armorMat.emissiveIntensity = 0.16
}
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const isFiring = shotAgeMs >= 0 && 280 > shotAgeMs
mortarCore.scale.setScalar(isFiring ? 1.65 : 1.0 + Math.sin(elapsed * 5.2) * 0.14)
turretGroup.position.y = isFiring ? 0.38 : 0.5
leftJaw.rotation.y = isFiring ? 0.48 : 0.28 + Math.sin(elapsed * 6) * 0.08
rightJaw.rotation.y = isFiring ? -0.48 : -0.28 - Math.sin(elapsed * 6) * 0.08
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - rig.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
rig.rotation.y += diff * Math.min(1, dt * 5.8)
}
}
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving = moved > 0.004 || entity.state.value === 'chase'
// При залпе осадные опоры широко разводятся и впиваются когтями в пол для гашения отдачи
const braceDrop = isFiring ? -0.2 : 0
if (isMoving && !isFiring) {
stridePhase += dt * 13.5
for (const leg of legs) {
const theta = stridePhase + leg.phase
const lift = Math.max(0, Math.cos(theta))
leg.hip.rotation.y = leg.baseYaw + Math.sin(theta) * 0.34
leg.hip.position.y = 0.78 + lift * 0.16
leg.knee.rotation.z = leg.side * (0.28 - lift * 0.28)
}
bodyGroup.position.y = 0.9 + Math.abs(Math.sin(stridePhase * 0.5)) * 0.065
bodyGroup.rotation.z = Math.sin(stridePhase * 0.5) * 0.055
} else {
for (const leg of legs) {
leg.hip.rotation.y = leg.baseYaw
leg.hip.position.y = 0.78 + braceDrop * 0.55
leg.knee.rotation.z = leg.side * (isFiring ? 0.46 : 0.28)
}
bodyGroup.position.y = 0.9 + braceDrop + Math.sin(elapsed * 3.0) * 0.03
bodyGroup.rotation.z = 0
}
},
}
}
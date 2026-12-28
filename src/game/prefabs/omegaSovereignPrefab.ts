import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface SparkParticle {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

interface OrganicTendril {
  rootPivot: THREE.Group
  baseYaw: number
  joints: Array<{ pivot: THREE.Group; basePitch: number; baseRoll: number }>
  phase: number
  speed: number
  ampScale: number
  isRootLeg: boolean
  pairParity: number
}

export const buildOmegaSovereignPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const scaleFactor = Math.max(0.95, (entity.size.y || 3.1) / 3.1)
  rig.scale.setScalar(scaleFactor)

  const bioChitinMat = new THREE.MeshLambertMaterial({
    color: 0x160d18,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.24,
  })
  const fleshVeinMat = new THREE.MeshLambertMaterial({
    color: 0x450a0a,
    emissive: 0xdc2626,
    emissiveIntensity: 0.38,
  })
  const membraneMat = new THREE.MeshLambertMaterial({
    color: 0x9a3412,
    emissive: 0xf97316,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.72,
  })
  const solarCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const plasmaAmberMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
  const cyanArcMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const shieldDomeMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const shieldRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const auraRingMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.4,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })

  const disposables: Array<{ dispose: () => void }> = [
    bioChitinMat,
    fleshVeinMat,
    membraneMat,
    solarCoreMat,
    plasmaAmberMat,
    cyanArcMat,
    shieldDomeMat,
    shieldRingMat,
    auraRingMat,
  ]

  // 1. Тепловая аура и пульсирующая био-лужа на полу Котла
  const auraRadius = Number(entity.meta.auraRadius ?? 4.2)
  const auraGroup = new THREE.Group()
  auraGroup.position.y = 0.05
  rig.add(auraGroup)

  const auraRingGeo = new THREE.RingGeometry(auraRadius - 0.18, auraRadius, 48)
  auraRingGeo.rotateX(-Math.PI / 2)
  const auraRing = new THREE.Mesh(auraRingGeo, auraRingMat)

  const innerAuraGeo = new THREE.RingGeometry(1.55, 1.72, 40)
  innerAuraGeo.rotateX(-Math.PI / 2)
  const innerAura = new THREE.Mesh(innerAuraGeo, auraRingMat)
  auraGroup.add(auraRing, innerAura)
  disposables.push(auraRingGeo, innerAuraGeo)

  // 1Б. Термоядерный био-кратер и ударная волна после гибели
  const craterDarkMat = new THREE.MeshBasicMaterial({
    color: 0x09070a,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
  const craterLavaMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  })
  const shockWaveMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const deathCalderaGroup = new THREE.Group()
  deathCalderaGroup.position.y = 0.085
  deathCalderaGroup.visible = false
  root.add(deathCalderaGroup)

  const calderaCrustGeo = new THREE.CircleGeometry(3.8, 40)
  calderaCrustGeo.rotateX(-Math.PI / 2)
  const calderaCrust = new THREE.Mesh(calderaCrustGeo, craterDarkMat)

  const calderaMidGeo = new THREE.CircleGeometry(2.2, 32)
  calderaMidGeo.rotateX(-Math.PI / 2)
  const calderaMid = new THREE.Mesh(calderaMidGeo, fleshVeinMat)
  calderaMid.position.y = 0.004

  const calderaCoreGeo = new THREE.CircleGeometry(1.2, 28)
  calderaCoreGeo.rotateX(-Math.PI / 2)
  const calderaCore = new THREE.Mesh(calderaCoreGeo, craterLavaMat)
  calderaCore.position.y = 0.008

  const rayGeo = new THREE.PlaneGeometry(0.22, 3.1)
  rayGeo.rotateX(-Math.PI / 2)
  for (let r = 0; 10 > r; r++) {
    const a = (r * Math.PI * 2) / 10
    const ray = new THREE.Mesh(rayGeo, r % 2 === 0 ? craterLavaMat : solarCoreMat)
    ray.position.set(Math.sin(a) * 1.7, 0.006, Math.cos(a) * 1.7)
    ray.rotation.y = a
    deathCalderaGroup.add(ray)
  }

  deathCalderaGroup.add(calderaCrust, calderaMid, calderaCore)
  deathCalderaGroup.traverse((c) => {
    c.frustumCulled = false
  })

  const shockWaveGeo = new THREE.RingGeometry(0.75, 1.25, 44)
  shockWaveGeo.rotateX(-Math.PI / 2)
  const shockWaveMesh = new THREE.Mesh(shockWaveGeo, shockWaveMat)
  shockWaveMesh.position.y = 0.16
  shockWaveMesh.visible = false
  shockWaveMesh.frustumCulled = false
  root.add(shockWaveMesh)

  // Маяк точки выхода телепортационного рывка (светится на полу за 0.85 сек до переноса босса)
  const blinkBeaconGroup = new THREE.Group()
  blinkBeaconGroup.visible = false
  blinkBeaconGroup.frustumCulled = false
  root.add(blinkBeaconGroup)

  const beaconOuterGeo = new THREE.RingGeometry(1.45, 1.72, 36)
  beaconOuterGeo.rotateX(-Math.PI / 2)
  const beaconInnerGeo = new THREE.CircleGeometry(0.95, 28)
  beaconInnerGeo.rotateX(-Math.PI / 2)

  const beaconOuter = new THREE.Mesh(beaconOuterGeo, cyanArcMat)
  const beaconInner = new THREE.Mesh(beaconInnerGeo, shieldDomeMat)
  blinkBeaconGroup.add(beaconOuter, beaconInner)
  disposables.push(beaconOuterGeo, beaconInnerGeo)

  const coreLight = new THREE.PointLight(0xf97316, 4.5, 22, 1.5)
  coreLight.position.set(0, 2.0, 0)
  root.add(coreLight)

  disposables.push(
    craterDarkMat,
    craterLavaMat,
    shockWaveMat,
    calderaCrustGeo,
    calderaMidGeo,
    calderaCoreGeo,
    rayGeo,
    shockWaveGeo
  )

  // 2. Органическое тело Суверена Ядра (плавный каплевидный био-кокон с живым сердцем и извивающимися щупальцами)
  const coreGroup = new THREE.Group()
  coreGroup.position.set(0, 1.85, 0)
  rig.add(coreGroup)

  // Плавный профиль тела (LatheGeometry) — органическая веретенообразная форма без грубых углов
  const profilePoints = [
    new THREE.Vector2(0.02, -1.55),
    new THREE.Vector2(0.26, -1.2),
    new THREE.Vector2(0.58, -0.7),
    new THREE.Vector2(0.78, -0.15),
    new THREE.Vector2(0.74, 0.42),
    new THREE.Vector2(0.48, 0.95),
    new THREE.Vector2(0.18, 1.42),
    new THREE.Vector2(0.01, 1.68),
  ]
  const organicHullGeo = new THREE.LatheGeometry(profilePoints, 24)
  const organicHull = new THREE.Mesh(organicHullGeo, bioChitinMat)

  // Полупрозрачная пульсирующая биомембрана в грудной полости и бьющееся плазменное сердце внутри
  const chamberGeo = new THREE.SphereGeometry(0.62, 20, 16)
  chamberGeo.scale(1.06, 1.32, 1.06)
  const chamberMesh = new THREE.Mesh(chamberGeo, membraneMat)
  chamberMesh.position.y = 0.05

  const heartGeo = new THREE.SphereGeometry(0.38, 16, 14)
  heartGeo.scale(0.92, 1.38, 0.92)
  const heartMesh = new THREE.Mesh(heartGeo, solarCoreMat)
  heartMesh.position.y = 0.05

  coreGroup.add(organicHull, chamberMesh, heartMesh)
  disposables.push(organicHullGeo, chamberGeo, heartGeo)

  // Плавные спиральные био-жилы/артерии, обвивающие корпус (TubeGeometry)
  for (let v = 0; 4 > v; v++) {
    const startAngle = (v * Math.PI) / 2
    const curvePts: THREE.Vector3[] = []
    for (let step = 0; 12 >= step; step++) {
      const t = step / 12
      const y = -1.35 + t * 2.75
      const r = Math.sin(t * Math.PI) * 0.78 + 0.08
      const ang = startAngle + t * Math.PI * 1.4
      curvePts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r))
    }
    const veinCurve = new THREE.CatmullRomCurve3(curvePts)
    const veinGeo = new THREE.TubeGeometry(veinCurve, 24, 0.048, 7, false)
    const veinMesh = new THREE.Mesh(veinGeo, v % 2 === 0 ? fleshVeinMat : plasmaAmberMat)
    coreGroup.add(veinMesh)
    disposables.push(veinGeo)
  }

  // Пульсирующие био-железы (споровые пузыри) на поверхности корпуса
  const glandGeo = new THREE.SphereGeometry(0.16, 12, 10)
  const glands: THREE.Mesh[] = []
  for (let g = 0; 10 > g; g++) {
    const ang = (g * Math.PI * 2) / 10 + 0.3
    const yOff = -0.45 + (g % 3) * 0.42
    const rad = 0.72 - Math.abs(yOff) * 0.25
    const gland = new THREE.Mesh(glandGeo, g % 2 === 0 ? plasmaAmberMat : fleshVeinMat)
    gland.position.set(Math.cos(ang) * rad, yOff, Math.sin(ang) * rad)
    gland.scale.set(1.1, 1.3, 1.1)
    coreGroup.add(gland)
    glands.push(gland)
  }
  disposables.push(glandGeo)

  // 8 плавно изогнутых био-лепестков короны (раскрываются во 2-й фазе как хищный цветок)
  const petalCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.48, 0.22),
    new THREE.Vector3(0, 0.96, -0.14)
  )
  const petalTubeGeo = new THREE.TubeGeometry(petalCurve, 14, 0.075, 8, false)
  const petalTipGeo = new THREE.SphereGeometry(0.08, 8, 8)
  disposables.push(petalTubeGeo, petalTipGeo)

  const petalPivots: THREE.Group[] = []
  for (let p = 0; 8 > p; p++) {
    const ang = (p * Math.PI * 2) / 8
    const pPivot = new THREE.Group()
    pPivot.position.set(Math.cos(ang) * 0.62, 0.22, Math.sin(ang) * 0.62)
    pPivot.rotation.y = -ang + Math.PI * 0.5
    pPivot.rotation.x = 0.22

    const petal = new THREE.Mesh(petalTubeGeo, p % 2 === 0 ? fleshVeinMat : bioChitinMat)
    const tipOrb = new THREE.Mesh(petalTipGeo, p % 2 === 0 ? solarCoreMat : cyanArcMat)
    tipOrb.position.set(0, 0.96, -0.14)
    pPivot.add(petal, tipOrb)
    coreGroup.add(pPivot)
    petalPivots.push(pPivot)
  }

  // Тонкие плазменные кольца-орбиты вокруг сердца
  const ring1Geo = new THREE.TorusGeometry(1.08, 0.032, 8, 36)
  const ring1 = new THREE.Mesh(ring1Geo, plasmaAmberMat)
  const ring2Geo = new THREE.TorusGeometry(1.32, 0.026, 8, 40)
  const ring2 = new THREE.Mesh(ring2Geo, cyanArcMat)
  coreGroup.add(ring1, ring2)
  disposables.push(ring1Geo, ring2Geo)

  // 3. Гибкие многосуставные щупальца-крылья (6 верхних) и плазменные корневые артерии (6 нижних)
  const tendrilSegGeo = new THREE.CylinderGeometry(0.055, 0.088, 0.48, 8)
  tendrilSegGeo.translate(0, 0.24, 0)
  const tendrilTipGeo = new THREE.ConeGeometry(0.055, 0.46, 7)
  tendrilTipGeo.translate(0, 0.23, 0)
  disposables.push(tendrilSegGeo, tendrilTipGeo)

  const tendrils: OrganicTendril[] = []

  // 6 верхних гибких крыльев-щупалец (по 3 с каждого фланга)
for (const side of [-1, 1] as const) {
for (let tier = 0; 3 > tier; tier++) {
const basePivot = new THREE.Group()
basePivot.position.set(side * 0.58, 0.48 - tier * 0.36, -0.18)
basePivot.rotation.y = side * (Math.PI * 0.5 + (tier - 1) * 0.22)
coreGroup.add(basePivot)
const joints: OrganicTendril['joints'] = []
let parent = basePivot
const segs = 5
for (let s = 0; segs > s; s++) {
const jPivot = new THREE.Group()
if (s > 0) jPivot.position.y = 0.44
const isTip = s === segs - 1
const mesh = new THREE.Mesh(
isTip ? tendrilTipGeo : tendrilSegGeo,
isTip ? plasmaAmberMat : s % 2 === 0 ? bioChitinMat : fleshVeinMat
)
const taper = 1 - s * 0.14
mesh.scale.set(taper, 1, taper)
jPivot.add(mesh)
const basePitch = s === 0 ? 1.15 - tier * 0.22 : -0.16
const baseRoll = side * 0.06
jPivot.rotation.x = basePitch
jPivot.rotation.z = baseRoll
parent.add(jPivot)
joints.push({ pivot: jPivot, basePitch, baseRoll })
parent = jPivot
}
tendrils.push({
        rootPivot: basePivot,
        baseYaw: basePivot.rotation.y,
        joints,
        phase: tier * 1.1 + (side === 1 ? 0 : Math.PI * 0.5),
        speed: 2.8 + tier * 0.35,
        ampScale: 1.0,
        isRootLeg: false,
        pairParity: (tier + (side === 1 ? 1 : 0)) % 2,
      })
}
}
// 6 нижних био-артерий, связывающих левитирующее тело с полом реактора
for (let r = 0; 6 > r; r++) {
const ang = (r * Math.PI * 2) / 6 + 0.2
const rootBase = new THREE.Group()
rootBase.position.set(Math.cos(ang) * 0.92, 0.04, Math.sin(ang) * 0.92)
rootBase.rotation.y = -ang + Math.PI * 0.5
rig.add(rootBase)
const joints: OrganicTendril['joints'] = []
let parent = rootBase
for (let s = 0; 4 > s; s++) {
const jPivot = new THREE.Group()
if (s > 0) jPivot.position.y = 0.42
const mesh = new THREE.Mesh(tendrilSegGeo, s % 2 === 0 ? fleshVeinMat : bioChitinMat)
const taper = 1.1 - s * 0.12
mesh.scale.set(taper, 1, taper)
jPivot.add(mesh)
const basePitch = s === 0 ? -0.35 : 0.22
jPivot.rotation.x = basePitch
parent.add(jPivot)
joints.push({ pivot: jPivot, basePitch, baseRoll: 0 })
parent = jPivot
}
tendrils.push({
        rootPivot: rootBase,
        baseYaw: rootBase.rotation.y,
        joints,
        phase: r * 0.95,
        speed: 2.2,
        ampScale: 0.65,
        isRootLeg: true,
        pairParity: r % 2,
      })
}
// 4. Энергетический купол-барьер первой фазы
const shieldGroup = new THREE.Group()
shieldGroup.position.set(0, 1.75, 0)
rig.add(shieldGroup)
const domeGeo = new THREE.SphereGeometry(2.25, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.72)
const dome = new THREE.Mesh(domeGeo, shieldDomeMat)
const sRingGeo = new THREE.TorusGeometry(2.14, 0.055, 8, 38)
sRingGeo.rotateX(Math.PI / 2)
const sRing = new THREE.Mesh(sRingGeo, shieldRingMat)
sRing.position.y = -0.35
shieldGroup.add(dome, sRing)
disposables.push(domeGeo, sRingGeo)
// 5. Пул плазменных сгустков при попадании и гибели
const SPARK_POOL = 40
const sparkGeo = new THREE.SphereGeometry(0.095, 7, 7)
disposables.push(sparkGeo)
const sparks: SparkParticle[] = []
for (let i = 0; SPARK_POOL > i; i++) {
const mesh = new THREE.Mesh(sparkGeo, i % 2 === 0 ? solarCoreMat : plasmaAmberMat)
mesh.visible = false
root.add(mesh)
sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.75 })
}
let sparkCursor = 0
let hitFlashTimer = 0
let prevHp = entity.hp.value
let hasDied = false
let calderaRevealed = false
let shockWaveProgress = 0
const DEATH_ANIM_SEC = 2.0
let deathTimer = 0

let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let moveBlend = 0
  let gaitPhase = 0
  let smoothPitch = 0
  let smoothRoll = 0
  let trailSparkTimer = 0
  let lastProcessedBlinkAt = 0

let deathPulseTimer = 0
const spawnBlast = (count: number, power: number, spreadWidth = 2.8) => {
const dirX = entity.lastHitDir.x
const dirZ = entity.lastHitDir.z
const host = root.parent ?? root
const isWorldHost = host !== root
for (let i = 0; count > i; i++) {
const slot = sparks[sparkCursor]
sparkCursor = (sparkCursor + 1) % SPARK_POOL
if (slot.mesh.parent !== host) host.add(slot.mesh)
slot.active = true
slot.life = 0
slot.maxLife = 0.45 + Math.random() * 0.45
slot.mesh.visible = true
slot.mesh.position.set(
(isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 1.3,
(isWorldHost ? entity.pos.y : 0) + 1.65 + Math.random() * 1.0,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 1.3
)
const spread = (Math.random() - 0.5) * spreadWidth
slot.vx = (dirX + -dirZ * spread) * (power * (0.7 + Math.random() * 0.9))
slot.vz = (dirZ + dirX * spread) * (power * (0.7 + Math.random() * 0.9))
slot.vy = 2.8 + Math.random() * power
}
}
  const disposeBindings = [
  engine.effect(() => {
    const hp = entity.hp.value
    if (prevHp > hp && entity.isActive.value) {
    hitFlashTimer = 0.095
    spawnBlast(0 >= hp ? 36 : 10, 0 >= hp ? 7.8 : 4.4)
    }
    prevHp = hp
  }),
  engine.effect(() => {
    const alive = entity.isAlive.value
    const active = entity.isActive.value
    const externalShield = entity.meta.shieldActive !== false
    if (alive && hasDied) {
    hasDied = false
    calderaRevealed = false
    shockWaveProgress = 0
    deathTimer = 0
    deathCalderaGroup.visible = false
    shockWaveMesh.visible = false
    coreLight.intensity = 4.5
    coreGroup.position.set(0, 1.85, 0)
    coreGroup.scale.setScalar(1)
    for (const s of sparks) {
    s.active = false
    s.mesh.visible = false
    }
    }
    if (!alive && !hasDied && active) {
    hasDied = true
    deathTimer = DEATH_ANIM_SEC
    deathPulseTimer = 0.2
    auraGroup.visible = false
    coreLight.intensity = 22
    }
    shieldGroup.visible = alive && externalShield
    rig.visible = alive || deathTimer > 0
    root.visible = active && (alive || deathTimer > 0 || calderaRevealed || sparks.some((s) => s.active))
  }),
  () => {
    for (const s of sparks) s.mesh.parent?.remove(s.mesh)
    for (const item of disposables) item.dispose()

    blinkBeaconGroup.parent?.remove(blinkBeaconGroup)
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
s.vy -= 14 * dt
s.mesh.position.x += s.vx * dt
s.mesh.position.y += s.vy * dt
s.mesh.position.z += s.vz * dt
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
s.mesh.scale.setScalar(Math.max(0.2, 1 - s.life / s.maxLife))
}
// Предсмертная агония и детонация био-реактора
if (!entity.isAlive.value) {
if (deathTimer > 0) {
deathTimer = Math.max(0, deathTimer - dt)
const progress = 1 - deathTimer / DEATH_ANIM_SEC
deathPulseTimer -= dt
if (0 >= deathPulseTimer) {
deathPulseTimer = 0.2
spawnBlast(18, 6.6, 3.0)
}
coreGroup.scale.setScalar(1 + progress * 0.14)
coreGroup.position.y = 1.85 - progress * 0.95
coreGroup.position.x = Math.sin(elapsed * 48) * 0.2 * (1 - progress)
coreGroup.position.z = Math.cos(elapsed * 42) * 0.2 * (1 - progress)
coreLight.intensity = 18 + progress * 26
for (const t of tendrils) {
for (let s = 0; t.joints.length > s; s++) {
const j = t.joints[s]
const spasm = elapsed * 18 + t.phase + s * 0.8
j.pivot.rotation.x = j.basePitch + Math.sin(spasm) * 0.36
j.pivot.rotation.z = j.baseRoll + Math.cos(spasm * 1.2) * 0.32
}
}
for (const p of petalPivots) {
p.rotation.x = 0.22 + progress * 0.85
}
if (0 >= deathTimer) {
spawnBlast(40, 8.4, 3.6)
rig.visible = false
calderaRevealed = true
deathCalderaGroup.visible = true
shockWaveMesh.visible = true
shockWaveProgress = 0.01
coreLight.intensity = 44
root.visible = true
}
} else if (calderaRevealed) {
root.visible = true
if (coreLight.intensity > 3.2) {
coreLight.intensity = Math.max(3.2, coreLight.intensity - dt * 32)
} else {
coreLight.intensity = 3.2 + Math.sin(elapsed * 4.5) * 0.85
}
if (shockWaveProgress > 0 && 1 > shockWaveProgress) {
shockWaveProgress = Math.min(1, shockWaveProgress + dt * 1.3)
const waveScale = 0.9 + shockWaveProgress * 8.5
shockWaveMesh.scale.setScalar(waveScale)
shockWaveMat.opacity = (1 - shockWaveProgress) * 0.96
if (shockWaveProgress >= 1) {
shockWaveMesh.visible = false
}
}
craterLavaMat.opacity = 0.76 + Math.sin(elapsed * 4.2) * 0.22
calderaCore.scale.setScalar(0.94 + Math.sin(elapsed * 5.0) * 0.1)
}
return
}

// Визуальный эффект телепортационного рывка (blink-dash)
const nowMs = performance.now()
      const chargeUntil = Number(entity.meta.blinkChargeUntil ?? 0)
      if (chargeUntil > nowMs) {
        const host = root.parent ?? root
        if (blinkBeaconGroup.parent !== host) host.add(blinkBeaconGroup)
        const tx = Number(entity.meta.blinkTargetX ?? entity.pos.x)
        const tz = Number(entity.meta.blinkTargetZ ?? entity.pos.z)
        const ty = world.getElevationAt(tx, tz) + 0.08
        blinkBeaconGroup.visible = true
        blinkBeaconGroup.position.set(tx, ty, tz)
        blinkBeaconGroup.rotation.y = elapsed * 5.0
        const pulse = 0.85 + Math.sin(elapsed * 24) * 0.2
        blinkBeaconGroup.scale.setScalar(pulse)
        coreLight.intensity = 16 + Math.sin(elapsed * 28) * 6
      } else {
        blinkBeaconGroup.visible = false
      }
      
      const blinkAt = Number(entity.meta.blinkAt ?? 0)
      if (blinkAt > 0 && blinkAt !== lastProcessedBlinkAt) {
        lastProcessedBlinkAt = blinkAt
        spawnBlast(28, 7.2, 3.2)
        coreLight.intensity = 26
      }
      const blinkAgeMs = blinkAt > 0 ? performance.now() - blinkAt : Infinity
      if (blinkAgeMs >= 0 && 280 > blinkAgeMs) {
        const t = blinkAgeMs / 280
        const popScale = 0.22 + t * 0.78
        coreGroup.scale.set(popScale, 1.45 - t * 0.45, popScale)
      } else {
        coreGroup.scale.setScalar(1)
      }

const isPhase2 = entity.meta.shieldActive === false
const speedBoost = isPhase2 ? 1.55 : 1.0
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
bioChitinMat.emissiveIntensity = 0.24 + (hitFlashTimer / 0.095) * 0.85
} else {
bioChitinMat.emissiveIntensity = isPhase2 ? 0.45 : 0.24
}
// Живое сердцебиение внутри полупрозрачной мембраны
const heartbeat = 1 + (Math.sin(elapsed * 5.2 * speedBoost) + 0.5 * Math.sin(elapsed * 10.4 * speedBoost)) * 0.09
heartMesh.scale.set(0.92 * heartbeat, 1.38 * heartbeat, 0.92 * heartbeat)
chamberMesh.scale.set(1.06 * (1 + (heartbeat - 1) * 0.45), 1.32, 1.06 * (1 + (heartbeat - 1) * 0.45))
for (let g = 0; glands.length > g; g++) {
const gp = 1 + Math.sin(elapsed * 4.8 + g * 0.9) * 0.16
glands[g].scale.set(1.1 * gp, 1.3 * gp, 1.1 * gp)
}
// Свечение ядра и раскрытие лепестков короны во 2-й фазе
coreLight.color.setHex(isPhase2 ? 0xf97316 : 0x38bdf8)
coreLight.intensity = (isPhase2 ? 6.2 : 4.2) + Math.sin(elapsed * 5.5) * 0.9
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const isFiring = shotAgeMs >= 0 && 280 > shotAgeMs
const targetPetalAngle = (isPhase2 ? 0.72 : 0.22) + (isFiring ? 0.28 : 0)
for (let p = 0; petalPivots.length > p; p++) {
const wave = Math.sin(elapsed * 3.0 + p * 0.8) * 0.06
petalPivots[p].rotation.x += (targetPetalAngle + wave - petalPivots[p].rotation.x) * Math.min(1, dt * 5)
}

      // Расчёт скорости и вектора движения для живой инерции и походки
      const vx = dt > 0 ? (entity.pos.x - prevX) / dt : 0
      const vz = dt > 0 ? (entity.pos.z - prevZ) / dt : 0
      prevX = entity.pos.x
      prevZ = entity.pos.z

      const speed = Math.hypot(vx, vz)
      const isMoving = speed > 0.08 || entity.state.value === 'chase'
      const targetBlend = isMoving ? Math.min(1, Math.max(0.45, speed / 2.6)) : 0
      moveBlend += (targetBlend - moveBlend) * Math.min(1, dt * 6.5)

      gaitPhase += dt * (3.2 + moveBlend * 6.8 * speedBoost)

      // Локальные проекции скорости (вперёд и вбок) для естественного наклона и крена корпуса
      const yaw = rig.rotation.y
      const fwdX = Math.sin(yaw)
      const fwdZ = Math.cos(yaw)
      const rightX = Math.cos(yaw)
      const rightZ = -Math.sin(yaw)

      const localFwd = vx * fwdX + vz * fwdZ
      const localSide = vx * rightX + vz * rightZ

      const targetPitch = Math.max(-0.26, Math.min(0.32, localFwd * 0.095))
      const targetRoll = Math.max(-0.24, Math.min(0.24, -localSide * 0.09))
      smoothPitch += (targetPitch - smoothPitch) * Math.min(1, dt * 6)
      smoothRoll += (targetRoll - smoothRoll) * Math.min(1, dt * 6)

      // Левитация с толчковым импульсом от гребков крыльев и переступания корневых артерий
      const strokeBob = Math.abs(Math.sin(gaitPhase)) * 0.14 * moveBlend
      const idleFloat = Math.sin(elapsed * 2.5) * 0.14 * (1 - moveBlend * 0.5)
      coreGroup.position.y = 1.85 + idleFloat + strokeBob
      coreGroup.rotation.x = smoothPitch + Math.sin(gaitPhase * 2) * 0.035 * moveBlend
      coreGroup.rotation.z = smoothRoll + Math.cos(gaitPhase) * 0.04 * moveBlend

      ring1.rotation.set(elapsed * 1.4 * speedBoost, elapsed * 1.1 * speedBoost, 0)
      ring2.rotation.set(-elapsed * 1.1 * speedBoost, 0, elapsed * 1.5 * speedBoost)

      // Раздельная кинематика: гребки верхних крыльев-щупалец и шагающее переступание нижних био-артерий
      for (const t of tendrils) {
        if (t.isRootLeg) {
          // Нижние 6 артерий поочерёдно переступают по полу (походка трипода)
          const stepAngle = gaitPhase + t.pairParity * Math.PI
          const swing = Math.sin(stepAngle) * 0.34 * moveBlend
          const lift = Math.max(0, Math.cos(stepAngle)) * moveBlend

          t.rootPivot.rotation.y = t.baseYaw + swing
          t.rootPivot.position.y = 0.04 + lift * 0.18

          for (let s = 0; t.joints.length > s; s++) {
            const j = t.joints[s]
            const bend = s === 0 ? -lift * 0.32 : lift * 0.22
            const idleWave = Math.sin(elapsed * t.speed + t.phase - s * 0.5) * 0.05 * (1 - moveBlend * 0.6)
            j.pivot.rotation.x = j.basePitch + bend + idleWave
          }
        } else {
          // Верхние 6 крыльев-щупалец делают мощные волновые гребки при движении
          const stroke = gaitPhase * 1.15 + t.pairParity * 0.85
          const sweepYaw = Math.sin(stroke) * 0.24 * moveBlend
          t.rootPivot.rotation.y = t.baseYaw + sweepYaw

          for (let s = 0; t.joints.length > s; s++) {
            const j = t.joints[s]
            const wPhase = (moveBlend > 0.2 ? stroke : elapsed * t.speed * speedBoost + t.phase) - s * 0.58
            const amp = (0.14 + s * 0.048) * t.ampScale * (1 + moveBlend * 0.45) * (isFiring ? 1.35 : 1)
            j.pivot.rotation.x = j.basePitch + Math.sin(wPhase) * amp
            j.pivot.rotation.z = j.baseRoll + Math.cos(wPhase * 0.85) * (amp * 0.75)
          }
        }
      }

      // При активном движении нижние артерии высекают плазменные искры с пола Котла
      if (moveBlend > 0.35) {
        trailSparkTimer -= dt
        if (0 >= trailSparkTimer) {
          trailSparkTimer = 0.18
          const host = root.parent ?? root
          const isWorldHost = host !== root
          const slot = sparks[sparkCursor]
          sparkCursor = (sparkCursor + 1) % SPARK_POOL
          if (slot.mesh.parent !== host) host.add(slot.mesh)
          const ang = Math.random() * Math.PI * 2
          slot.active = true
          slot.life = 0
          slot.maxLife = 0.45
          slot.mesh.visible = true
          slot.mesh.position.set(
            (isWorldHost ? entity.pos.x : 0) + Math.cos(ang) * 0.95,
            (isWorldHost ? entity.pos.y : 0) + 0.12,
            (isWorldHost ? entity.pos.z : 0) + Math.sin(ang) * 0.95
          )
          slot.vx = Math.cos(ang) * 0.6 - vx * 0.25
          slot.vy = 1.6 + Math.random() * 1.1
          slot.vz = Math.sin(ang) * 0.6 - vz * 0.25
        }
      }


// Плавная левитация и волнообразное движение всех 12 био-щупалец
coreGroup.position.y = 1.85 + Math.sin(elapsed * 2.5) * 0.15
ring1.rotation.set(elapsed * 1.4 * speedBoost, elapsed * 1.1 * speedBoost, 0)
ring2.rotation.set(-elapsed * 1.1 * speedBoost, 0, elapsed * 1.5 * speedBoost)
for (const t of tendrils) {
for (let s = 0; t.joints.length > s; s++) {
const j = t.joints[s]
const wPhase = elapsed * t.speed * speedBoost + t.phase - s * 0.55
const amp = (0.14 + s * 0.045) * t.ampScale * (isFiring ? 1.35 : 1)
j.pivot.rotation.x = j.basePitch + Math.sin(wPhase) * amp
j.pivot.rotation.z = j.baseRoll + Math.cos(wPhase * 0.85) * (amp * 0.75)
}
}
if (shieldGroup.visible) {
shieldGroup.rotation.y = elapsed * 2.0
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
rig.rotation.y += diff * Math.min(1, dt * 4.5)
}
}
},
}
}
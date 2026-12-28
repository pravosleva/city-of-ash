import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface AcidDropState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

interface TentacleJoint {
  pivot: THREE.Group
  basePitch: number
}

interface TentacleV2 {
  rootPivot: THREE.Group
  joints: TentacleJoint[]
  phase: number
  lengthScale: number
}

export const buildEldritchHorrorV2Prefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const fleshMat = new THREE.MeshLambertMaterial({
    color: 0x24311f,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.14,
  })
  const innerFleshMat = new THREE.MeshLambertMaterial({
    color: 0x3b1d2a,
    emissive: 0x881337,
    emissiveIntensity: 0.18,
  })
  const chitinMat = new THREE.MeshLambertMaterial({
    color: 0x0c130e,
    emissive: 0x14532d,
    emissiveIntensity: 0.12,
  })
  const suckerMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 })
  const pustuleMat = new THREE.MeshLambertMaterial({
    color: 0x84cc16,
    emissive: 0x65a30d,
    emissiveIntensity: 0.6,
  })
  const acidCoreMat = new THREE.MeshBasicMaterial({ color: 0xbef264 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const fangMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 })
  const auraRingMat = new THREE.MeshBasicMaterial({
    color: 0x84cc16,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const auraDiscMat = new THREE.MeshBasicMaterial({
    color: 0x365314,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    fleshMat,
    innerFleshMat,
    chitinMat,
    suckerMat,
    pustuleMat,
    acidCoreMat,
    eyeMat,
    fangMat,
    auraRingMat,
    auraDiscMat,
  ]

  // 1. Визуальная зона ядовитой ауры на полу
  const auraRadius = Number(entity.meta.auraRadius ?? 4.4)
  const auraGroup = new THREE.Group()
  auraGroup.position.y = 0.04
  rig.add(auraGroup)

  const auraDiscGeo = new THREE.CircleGeometry(auraRadius, 32)
  auraDiscGeo.rotateX(-Math.PI / 2)
  const auraDisc = new THREE.Mesh(auraDiscGeo, auraDiscMat)

  const auraOuterRingGeo = new THREE.RingGeometry(auraRadius - 0.16, auraRadius, 36)
  auraOuterRingGeo.rotateX(-Math.PI / 2)
  const auraOuterRing = new THREE.Mesh(auraOuterRingGeo, auraRingMat)

  const auraInnerRingGeo = new THREE.RingGeometry(auraRadius * 0.5, auraRadius * 0.56, 28)
  auraInnerRingGeo.rotateX(-Math.PI / 2)
  const auraInnerRing = new THREE.Mesh(auraInnerRingGeo, auraRingMat)

    auraGroup.add(auraDisc, auraOuterRing, auraInnerRing)
  disposables.push(auraDiscGeo, auraOuterRingGeo, auraInnerRingGeo)

  // 1Б. Радиоактивный био-кратер и ударная волна, остающиеся после гибели мутанта
  const craterRimMat = new THREE.MeshBasicMaterial({
    color: 0x1a2e05,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
  const craterGlowMat = new THREE.MeshBasicMaterial({
    color: 0xa3e635,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  })
  const shockRingMat = new THREE.MeshBasicMaterial({
    color: 0xd9f99d,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const deathCraterGroup = new THREE.Group()
  deathCraterGroup.position.y = 0.085
  deathCraterGroup.visible = false
  root.add(deathCraterGroup)

  const craterRimGeo = new THREE.CircleGeometry(3.2, 32)
  craterRimGeo.rotateX(-Math.PI / 2)
  const craterRim = new THREE.Mesh(craterRimGeo, craterRimMat)

  const craterMidGeo = new THREE.CircleGeometry(2.15, 28)
  craterMidGeo.rotateX(-Math.PI / 2)
  const craterMid = new THREE.Mesh(craterMidGeo, pustuleMat)
  craterMid.position.y = 0.004

  const craterCoreGeo = new THREE.CircleGeometry(1.15, 24)
  craterCoreGeo.rotateX(-Math.PI / 2)
  const craterCore = new THREE.Mesh(craterCoreGeo, craterGlowMat)
  craterCore.position.y = 0.008

  const craterRingGeo = new THREE.RingGeometry(2.45, 2.75, 32)
  craterRingGeo.rotateX(-Math.PI / 2)
  const craterRing = new THREE.Mesh(craterRingGeo, craterGlowMat)
  craterRing.position.y = 0.006

  deathCraterGroup.add(craterRim, craterMid, craterCore, craterRing)

  // Вплавленные обугленные обломки хитина и споровые наросты в кратере
  const shardGeo = new THREE.DodecahedronGeometry(0.28, 0)
  for (let i = 0; 10 > i; i++) {
    const ang = (i * Math.PI * 2) / 10 + 0.2
    const dist = 0.7 + (i % 3) * 0.65
    const shard = new THREE.Mesh(shardGeo, i % 2 === 0 ? chitinMat : pustuleMat)
    shard.position.set(Math.cos(ang) * dist, 0.06, Math.sin(ang) * dist)
    shard.scale.set(1.2, 0.35, 1.1)
    shard.rotation.y = ang
    deathCraterGroup.add(shard)
  }

  // Расширяющаяся ударная волна и точечный радиоактивный прожектор в момент взрыва
  const shockRingGeo = new THREE.RingGeometry(0.6, 1.0, 36)
  shockRingGeo.rotateX(-Math.PI / 2)
  const shockRingMesh = new THREE.Mesh(shockRingGeo, shockRingMat)
  shockRingMesh.position.y = 0.14
  shockRingMesh.visible = false
  root.add(shockRingMesh)

  const deathFlashLight = new THREE.PointLight(0xa3e635, 0, 28, 1.4)
  deathFlashLight.position.set(0, 1.8, 0)
  root.add(deathFlashLight)

  deathCraterGroup.traverse((child) => {
    child.frustumCulled = false
  })
  shockRingMesh.frustumCulled = false

  disposables.push(
    craterRimMat,
    craterGlowMat,
    shockRingMat,
    craterRimGeo,
    craterMidGeo,
    craterCoreGeo,
    craterRingGeo,
    shardGeo,
    shockRingGeo
  )

  // 2. Многослойная центральная туша с хитиновыми пластинами хребта и светящимися жабрами
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 1.38, 0)
  rig.add(bodyGroup)

  const coreGeo = new THREE.DodecahedronGeometry(1.14, 2)
  const coreMesh = new THREE.Mesh(coreGeo, fleshMat)
  coreMesh.scale.set(1.12, 0.96, 1.28)

  const carapaceGeo = new THREE.SphereGeometry(1.1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)
  const carapaceMesh = new THREE.Mesh(carapaceGeo, chitinMat)
  carapaceMesh.position.set(0, 0.22, -0.1)

  // Спинные костяные гребни вдоль позвоночника
  const spineGeo = new THREE.ConeGeometry(0.16, 0.52, 6)
  for (let s = 0; 5 > s; s++) {
    const spine = new THREE.Mesh(spineGeo, chitinMat)
    spine.position.set(0, 1.05 - s * 0.08, 0.45 - s * 0.34)
    spine.rotation.x = -0.35 - s * 0.12
    spine.scale.setScalar(1.15 - s * 0.1)
    bodyGroup.add(spine)
  }

  // Пульсирующие споровые мешки и боковые дыхательные жабры
  const sacGeo = new THREE.SphereGeometry(0.26, 10, 10)
  const sacCoords = [
    [-0.58, 0.72, -0.22, 1.15],
    [0.58, 0.72, -0.22, 1.15],
    [-0.72, 0.42, 0.18, 0.95],
    [0.72, 0.42, 0.18, 0.95],
    [-0.44, 0.84, -0.58, 1.05],
    [0.44, 0.84, -0.58, 1.05],
  ] as const
  const sacs: THREE.Mesh[] = []
  for (const [sx, sy, sz, sc] of sacCoords) {
    const sac = new THREE.Mesh(sacGeo, pustuleMat)
    sac.position.set(sx, sy, sz)
    sac.scale.setScalar(sc)
    bodyGroup.add(sac)
    sacs.push(sac)
  }

  // Кислотная пасть с двойным венцом клыков и 8 фасеточными глазами
  const mawOuterGeo = new THREE.TorusGeometry(0.46, 0.14, 10, 18)
  const mawOuter = new THREE.Mesh(mawOuterGeo, innerFleshMat)
  mawOuter.position.set(0, -0.04, 1.24)

  const mawCoreGeo = new THREE.CylinderGeometry(0.38, 0.24, 0.36, 14)
  mawCoreGeo.rotateX(Math.PI / 2)
  const mawCore = new THREE.Mesh(mawCoreGeo, acidCoreMat)
  mawCore.position.set(0, -0.04, 1.16)

  const fangGeo = new THREE.ConeGeometry(0.065, 0.28, 6)
  for (let f = 0; 10 > f; f++) {
    const ang = (f * Math.PI * 2) / 10
    const fang = new THREE.Mesh(fangGeo, fangMat)
    fang.position.set(Math.cos(ang) * 0.4, -0.04 + Math.sin(ang) * 0.4, 1.35)
    fang.rotation.x = Math.PI * 0.52
    fang.rotation.z = ang
    bodyGroup.add(fang)
  }

  const eyeGeo = new THREE.SphereGeometry(0.1, 8, 8)
  const eyeCoords = [
    [-0.34, 0.38, 1.12, 1.15],
    [0.34, 0.38, 1.12, 1.15],
    [-0.56, 0.26, 0.98, 0.9],
    [0.56, 0.26, 0.98, 0.9],
    [-0.22, 0.56, 1.02, 0.85],
    [0.22, 0.56, 1.02, 0.85],
    [-0.7, 0.1, 0.82, 0.75],
    [0.7, 0.1, 0.82, 0.75],
  ] as const
  for (const [ex, ey, ez, esc] of eyeCoords) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    eye.scale.setScalar(esc)
    bodyGroup.add(eye)
  }

  bodyGroup.add(coreMesh, carapaceMesh, mawOuter, mawCore)
  disposables.push(coreGeo, carapaceGeo, spineGeo, sacGeo, mawOuterGeo, mawCoreGeo, fangGeo, eyeGeo)

  // 3. Восемь детализированных 7-суставных щупалец с кольцами-перетяжками и светящимися присосками
  const SEGMENT_COUNT = 7
  const segGeos: THREE.CylinderGeometry[] = []
  const ringGeos: THREE.TorusGeometry[] = []
  const suckerGeo = new THREE.SphereGeometry(0.045, 6, 6)
  const clawGeo = new THREE.ConeGeometry(0.055, 0.34, 6)
  clawGeo.translate(0, 0.17, 0)
  disposables.push(suckerGeo, clawGeo)

  const segLengths = [0.46, 0.44, 0.42, 0.39, 0.36, 0.33, 0.29]
  const segRadii = [0.22, 0.19, 0.16, 0.135, 0.11, 0.085, 0.062, 0.038]

  for (let s = 0; SEGMENT_COUNT > s; s++) {
    const g = new THREE.CylinderGeometry(segRadii[s + 1], segRadii[s], segLengths[s] + 0.06, 9)
    g.translate(0, segLengths[s] * 0.5, 0)
    segGeos.push(g)

    const rg = new THREE.TorusGeometry(segRadii[s] * 0.96, 0.022, 6, 12)
    rg.rotateX(Math.PI / 2)
    ringGeos.push(rg)

    disposables.push(g, rg)
  }

  const tentacles: TentacleV2[] = []
  const tentacleSpecs = [
    { yaw: -2.6, y: 0.95, r: 0.92, len: 1.08, phase: 0.0 },
    { yaw: -1.95, y: 0.88, r: 0.98, len: 1.15, phase: 0.8 },
    { yaw: -1.32, y: 0.82, r: 1.0, len: 1.12, phase: 1.6 },
    { yaw: -0.68, y: 0.78, r: 0.96, len: 1.0, phase: 2.4 },
    { yaw: 0.68, y: 0.78, r: 0.96, len: 1.0, phase: 3.2 },
    { yaw: 1.32, y: 0.82, r: 1.0, len: 1.12, phase: 4.0 },
    { yaw: 1.95, y: 0.88, r: 0.98, len: 1.15, phase: 4.8 },
    { yaw: 2.6, y: 0.95, r: 0.92, len: 1.08, phase: 5.6 },
  ]

  const basePitches = [0.68, 0.28, -0.18, -0.32, -0.36, -0.28, -0.18]

  for (const spec of tentacleSpecs) {
    const rootPivot = new THREE.Group()
    rootPivot.position.set(Math.sin(spec.yaw) * spec.r, spec.y, Math.cos(spec.yaw) * spec.r)
    rootPivot.rotation.y = spec.yaw
    rootPivot.scale.setScalar(spec.len)
    rig.add(rootPivot)

    const joints: TentacleJoint[] = []
    let parentGroup: THREE.Group = rootPivot

    for (let s = 0; SEGMENT_COUNT > s; s++) {
      const jointPivot = new THREE.Group()
      if (s > 0) {
        jointPivot.position.y = segLengths[s - 1]
      }
      jointPivot.rotation.x = basePitches[s]

      const segMesh = new THREE.Mesh(segGeos[s], s % 2 === 0 ? fleshMat : innerFleshMat)
      const bandMesh = new THREE.Mesh(ringGeos[s], chitinMat)
      jointPivot.add(segMesh, bandMesh)

      // Два ряда светящихся кислотных присосок вдоль внутренней поверхности щупальца
      if (5 > s) {
        for (const sideX of [-segRadii[s] * 0.55, segRadii[s] * 0.55]) {
          const sucker = new THREE.Mesh(suckerGeo, suckerMat)
          sucker.position.set(sideX, segLengths[s] * 0.52, -segRadii[s] * 0.78)
          sucker.scale.setScalar(1.0 - s * 0.12)
          jointPivot.add(sucker)
        }
      }

      // Хитиновый светящийся шип на кончике щупальца
      if (s === SEGMENT_COUNT - 1) {
        const claw = new THREE.Mesh(clawGeo, acidCoreMat)
        claw.position.y = segLengths[s]
        jointPivot.add(claw)
      }

      parentGroup.add(jointPivot)
      joints.push({ pivot: jointPivot, basePitch: basePitches[s] })
      parentGroup = jointPivot
    }

    tentacles.push({ rootPivot, joints, phase: spec.phase, lengthScale: spec.len })
  }

  // 4. Четыре коротких ротовых щупальца-усика вокруг пасти
  const oralTendrils: THREE.Group[] = []
  const oralGeo = new THREE.ConeGeometry(0.06, 0.52, 6)
  oralGeo.translate(0, 0.26, 0)
  disposables.push(oralGeo)

  for (let o = 0; 4 > o; o++) {
    const ang = (o * Math.PI) / 2 + Math.PI / 4
    const tendril = new THREE.Group()
    tendril.position.set(Math.cos(ang) * 0.44, -0.04 + Math.sin(ang) * 0.44, 1.24)
    tendril.rotation.z = ang - Math.PI / 2
    tendril.rotation.x = 1.15
    const tMesh = new THREE.Mesh(oralGeo, innerFleshMat)
    tendril.add(tMesh)
    bodyGroup.add(tendril)
    oralTendrils.push(tendril)
  }

  // 5. Мировой пул кислотных капель
  const DROP_POOL_SIZE = 32
  const dropGeo = new THREE.SphereGeometry(0.08, 6, 6)
  disposables.push(dropGeo)

  const drops: AcidDropState[] = []
  for (let i = 0; DROP_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(dropGeo, i % 2 === 0 ? acidCoreMat : pustuleMat)
mesh.visible = false
root.add(mesh)
drops.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65 })
}

let dropCursor = 0
let auraDripTimer = 0
let aftermathDripTimer = 0
let hitFlashTimer = 0
let prevHp = entity.hp.value
let hasDied = false
let craterRevealed = false
let shockWaveProgress = 0
const DEATH_ANIM_SEC = 1.65
  let deathTimer = 0
  let deathPulseTimer = 0

const spawnAcidBurst = (count: number, power: number, spreadWidth = 2.2) => {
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
(isWorldHost ? entity.pos.y : 0) + 1.25 + Math.random() * 0.7,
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
hitFlashTimer = 0.1
const isFatal = 0 >= hp
spawnAcidBurst(isFatal ? 32 : 10, isFatal ? 7.2 : 4.2, isFatal ? 3.1 : 1.7)
}
prevHp = hp
}),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value

      if (alive && hasDied) {
        hasDied = false
        craterRevealed = false
        shockWaveProgress = 0
        deathTimer = 0
        deathCraterGroup.visible = false
        shockRingMesh.visible = false
        deathFlashLight.intensity = 0
        rig.scale.setScalar(1)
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
        deathFlashLight.intensity = 16
      }

      rig.visible = alive || deathTimer > 0
      const hasActiveDrops = drops.some((d) => d.active)
      root.visible = active && (alive || deathTimer > 0 || craterRevealed || hasActiveDrops)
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
    const worldX = isWorldDrop ? d.mesh.position.x : entity.pos.x + d.mesh.position.x
    const worldZ = isWorldDrop ? d.mesh.position.z : entity.pos.z + d.mesh.position.z
    const groundY = world.getElevationAt(worldX, worldZ)
    const floorY = isWorldDrop ? groundY + 0.04 : groundY - entity.pos.y + 0.04
    if (floorY >= d.mesh.position.y) {
    d.mesh.position.y = floorY
    d.vy = Math.abs(d.vy) * 0.35
    d.vx *= 0.65
    d.vz *= 0.65
    }
    d.mesh.scale.setScalar(Math.max(0.2, 1 - d.life / d.maxLife))
  }
      // Предсмертная агония чудовища -> радиоактивная вспышка, ударная волна и светящийся кратер на полу
      if (!entity.isAlive.value) {
        if (deathTimer > 0) {
          deathTimer = Math.max(0, deathTimer - dt)
          const progress = 1 - deathTimer / DEATH_ANIM_SEC // 0 -> 1

          deathPulseTimer -= dt
          if (0 >= deathPulseTimer) {
            deathPulseTimer = 0.22
            spawnAcidBurst(14, 5.8, 2.8)
          }

          // Оседание туши на пол и нарастающий радиоактивный перегрев перед разрывом
          rig.scale.setScalar(1 + progress * 0.08)
          rig.position.y = -progress * 0.45

          bodyGroup.position.x = Math.sin(elapsed * 48) * 0.14 * (1 - progress)
          bodyGroup.position.z = Math.cos(elapsed * 42) * 0.14 * (1 - progress)
          fleshMat.emissiveIntensity = 0.55 + progress * 1.8 + Math.sin(elapsed * 36) * 0.45
          pustuleMat.emissiveIntensity = 1.2 + progress * 2.2
          deathFlashLight.intensity = 14 + progress * 22

          for (const t of tentacles) {
            for (let s = 0; t.joints.length > s; s++) {
              const j = t.joints[s]
              const spasm = elapsed * 18 + t.phase * 1.7 + s * 0.9
              j.pivot.rotation.x = j.basePitch + Math.sin(spasm) * (0.35 + s * 0.08)
              j.pivot.rotation.z = Math.cos(spasm * 1.2) * (0.32 + s * 0.07)
            }
          }
          for (let o = 0; oralTendrils.length > o; o++) {
            oralTendrils[o].rotation.x = 1.45 + Math.sin(elapsed * 22 + o) * 0.45
          }

          if (0 >= deathTimer) {
            spawnAcidBurst(32, 7.6, 3.4)
            rig.visible = false
            craterRevealed = true
            deathCraterGroup.visible = true
            shockRingMesh.visible = true
            shockWaveProgress = 0.01
            deathFlashLight.intensity = 34
            root.visible = true
          }
        } else if (craterRevealed) {
          root.visible = true
          // Затухание радиоактивной вспышки после разрыва
          if (deathFlashLight.intensity > 2.4) {
            deathFlashLight.intensity = Math.max(2.4, deathFlashLight.intensity - dt * 28)
          } else {
            deathFlashLight.intensity = 2.4 + Math.sin(elapsed * 4.2) * 0.65
          }

          // Расширение ударной волны по полу в первую секунду после взрыва
          if (shockWaveProgress > 0 && 1 > shockWaveProgress) {
            shockWaveProgress = Math.min(1, shockWaveProgress + dt * 1.35)
            const waveScale = 0.8 + shockWaveProgress * 7.5
            shockRingMesh.scale.setScalar(waveScale)
            shockRingMat.opacity = (1 - shockWaveProgress) * 0.95
            if (shockWaveProgress >= 1) {
              shockRingMesh.visible = false
            }
          }

          // Пульсация радиоактивного био-кратера и редкие поднимающиеся споры до конца миссии
          const glowPulse = 0.72 + Math.sin(elapsed * 3.6) * 0.22
          craterGlowMat.opacity = glowPulse
          craterCore.scale.setScalar(0.94 + Math.sin(elapsed * 4.5) * 0.08)
          craterRing.rotation.y = elapsed * 0.45

          aftermathDripTimer -= dt
          if (0 >= aftermathDripTimer) {
            aftermathDripTimer = 0.28
            const ang = Math.random() * Math.PI * 2
            const r = Math.random() * 2.1
            const host = root.parent ?? root
            const isWorldHost = host !== root
            const slot = drops[dropCursor]
            dropCursor = (dropCursor + 1) % DROP_POOL_SIZE
            if (slot.mesh.parent !== host) host.add(slot.mesh)
            slot.active = true
            slot.life = 0
            slot.maxLife = 0.75
            slot.mesh.visible = true
            slot.mesh.position.set(
              (isWorldHost ? entity.pos.x : 0) + Math.cos(ang) * r,
              (isWorldHost ? entity.pos.y : 0) + 0.14,
              (isWorldHost ? entity.pos.z : 0) + Math.sin(ang) * r
            )
            slot.vx = Math.cos(ang) * 0.25
            slot.vy = 1.65
            slot.vz = Math.sin(ang) * 0.25
          }
        }
        return
      }

  if (!entity.isAlive.value) return
  if (hitFlashTimer > 0) {
  hitFlashTimer = Math.max(0, hitFlashTimer - dt)
  fleshMat.emissiveIntensity = 0.14 + (hitFlashTimer / 0.1) * 0.85
  } else {
  fleshMat.emissiveIntensity = 0.14 + Math.sin(elapsed * 4.5) * 0.06
  }
  auraDripTimer -= dt
  if (0 >= auraDripTimer) {
  auraDripTimer = 0.18
  const ang = Math.random() * Math.PI * 2
  const r = 0.8 + Math.random() * (auraRadius * 0.75)
  const host = root.parent ?? root
  const isWorldHost = host !== root
  const slot = drops[dropCursor]
  dropCursor = (dropCursor + 1) % DROP_POOL_SIZE
  if (slot.mesh.parent !== host) host.add(slot.mesh)
  slot.active = true
  slot.life = 0
  slot.maxLife = 0.55
  slot.mesh.visible = true
  slot.mesh.position.set(
  (isWorldHost ? entity.pos.x : 0) + Math.cos(ang) * r,
  (isWorldHost ? entity.pos.y : 0) + 0.25,
  (isWorldHost ? entity.pos.z : 0) + Math.sin(ang) * r
  )
  slot.vx = Math.cos(ang) * 0.4
  slot.vy = 1.45
  slot.vz = Math.sin(ang) * 0.4
  }
  auraInnerRing.scale.setScalar(0.85 + Math.sin(elapsed * 3.8) * 0.18)
  auraOuterRing.rotation.y = elapsed * 0.9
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
  const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
  const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
  const isSpitting = shotAgeMs >= 0 && 280 > shotAgeMs
  mawCore.scale.setScalar(isSpitting ? 1.42 : 1.0 + Math.sin(elapsed * 6.0) * 0.08)
  for (let o = 0; oralTendrils.length > o; o++) {
  oralTendrils[o].rotation.x = (isSpitting ? 1.48 : 1.05) + Math.sin(elapsed * 7 + o) * 0.18
  }
  bodyGroup.position.y = 1.38 + Math.sin(elapsed * 3.2) * 0.08
  for (let i = 0; sacs.length > i; i++) {
  const pulse = 1 + Math.sin(elapsed * 5.0 + i * 1.1) * 0.15
  sacs[i].scale.setScalar(sacCoords[i][3] * pulse)
  }
  // Плавная бегущая волна по всем 7 суставам каждого щупальца
  const waveSpeed = isSpitting ? 8.2 : 4.2
  for (const t of tentacles) {
  for (let s = 0; t.joints.length > s; s++) {
  const j = t.joints[s]
  const phase = elapsed * waveSpeed + t.phase - s * 0.62
  const amp = 0.14 + s * 0.038
  j.pivot.rotation.x = j.basePitch + Math.sin(phase) * amp + (isSpitting && 2 > s ? -0.15 : 0)
  j.pivot.rotation.z = Math.cos(phase * 0.85 + s * 0.4) * (amp * 0.85)
  }
  }
},
}
}
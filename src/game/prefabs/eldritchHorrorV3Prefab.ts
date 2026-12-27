import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface V3Tentacle {
  joints: Array<{ pivot: THREE.Group; basePitch: number; baseRoll: number }>
  phase: number
  speed: number
}

interface EmberDropState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildEldritchHorrorV3Prefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const scaleFactor = Math.max(0.9, (entity.size.y || 2.5) / 2.4)
  rig.scale.setScalar(scaleFactor)

  const ashFleshMat = new THREE.MeshLambertMaterial({
    color: 0x1c1215,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.22,
  })
  const crimsonPustuleMat = new THREE.MeshLambertMaterial({
    color: 0xb91c1c,
    emissive: 0xef4444,
    emissiveIntensity: 0.58,
  })
  const magmaCoreMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const hornMat = new THREE.MeshLambertMaterial({ color: 0x0f0a0c })
  const auraRingMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    ashFleshMat,
    crimsonPustuleMat,
    magmaCoreMat,
    eyeGlowMat,
    hornMat,
    auraRingMat,
  ]

  // 1. Багровая аура поражения на асфальте
  const auraRadius = Number(entity.meta.auraRadius ?? 4.0)
  const auraGroup = new THREE.Group()
  auraGroup.position.y = 0.04
  rig.add(auraGroup)

  const auraRingGeo = new THREE.RingGeometry(auraRadius - 0.16, auraRadius, 36)
  auraRingGeo.rotateX(-Math.PI / 2)
  const auraRing = new THREE.Mesh(auraRingGeo, auraRingMat)
  auraGroup.add(auraRing)
  disposables.push(auraRingGeo)

  // 2. Исполинская обугленно-багровая туша с пылающим ядром, короной рогов и 9 глазами
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 1.38, 0)
  rig.add(bodyGroup)

  const torsoGeo = new THREE.DodecahedronGeometry(0.96, 1)
  torsoGeo.scale(1.16, 1.24, 1.06)
  const torso = new THREE.Mesh(torsoGeo, ashFleshMat)

  const heartCoreGeo = new THREE.OctahedronGeometry(0.46, 1)
  const heartCore = new THREE.Mesh(heartCoreGeo, magmaCoreMat)
  heartCore.position.set(0, 0.28, 0.58)

  const mawGeo = new THREE.CylinderGeometry(0.42, 0.24, 0.38, 10)
  mawGeo.rotateX(Math.PI / 2)
  const maw = new THREE.Mesh(mawGeo, magmaCoreMat)
  maw.position.set(0, 0.16, 0.88)

  // Корона из 6 изогнутых костяных рогов на вершине туши
  const hornGeo = new THREE.ConeGeometry(0.16, 1.15, 6)
  for (let h = 0; 6 > h; h++) {
    const ang = (h * Math.PI * 2) / 6 + 0.25
    const horn = new THREE.Mesh(hornGeo, hornMat)
    horn.position.set(Math.sin(ang) * 0.62, 0.96, Math.cos(ang) * 0.62)
    horn.rotation.z = -Math.sin(ang) * 0.42
    horn.rotation.x = Math.cos(ang) * 0.42
    bodyGroup.add(horn)
  }

  // Пульсирующие багровые наросты по спине
  const pustuleGeo = new THREE.SphereGeometry(0.28, 9, 9)
  const pustules: THREE.Mesh[] = []
  for (const [px, py, pz, sc] of [
    [-0.58, 0.62, -0.32, 1.15],
    [0.58, 0.62, -0.32, 1.15],
    [0, 0.86, -0.5, 1.3],
    [-0.78, 0.18, 0.2, 0.95],
    [0.78, 0.18, 0.2, 0.95],
  ] as const) {
    const p = new THREE.Mesh(pustuleGeo, crimsonPustuleMat)
    p.position.set(px, py, pz)
    p.scale.setScalar(sc)
    bodyGroup.add(p)
    pustules.push(p)
  }

  // 9 хищных глаз вокруг пасти
  const eyeGeo = new THREE.SphereGeometry(0.08, 7, 7)
  for (const [ex, ey, ez, sc] of [
    [-0.3, 0.56, 0.84, 1.15],
    [0.3, 0.56, 0.84, 1.15],
    [0, 0.68, 0.86, 1.25],
    [-0.52, 0.44, 0.72, 0.9],
    [0.52, 0.44, 0.72, 0.9],
    [-0.4, 0.76, 0.66, 0.85],
    [0.4, 0.76, 0.66, 0.85],
    [-0.64, 0.24, 0.6, 0.8],
    [0.64, 0.24, 0.6, 0.8],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeGlowMat)
    eye.position.set(ex, ey, ez)
    eye.scale.setScalar(sc)
    bodyGroup.add(eye)
  }

  bodyGroup.add(torso, heartCore, maw)
  disposables.push(torsoGeo, heartCoreGeo, mawGeo, hornGeo, pustuleGeo, eyeGeo)

  // 3. Десять 5-сегментных щупалец с раскалёнными шипами
  const segGeo = new THREE.CylinderGeometry(0.11, 0.15, 0.54, 7)
  segGeo.translate(0, 0.27, 0)
  const tipGeo = new THREE.ConeGeometry(0.1, 0.52, 6)
  tipGeo.translate(0, 0.26, 0)
  disposables.push(segGeo, tipGeo)

  const tentacles: V3Tentacle[] = []
  const TENTACLE_COUNT = 10
  const SEGMENTS = 5

  for (let i = 0; TENTACLE_COUNT > i; i++) {
    const angle = (i / TENTACLE_COUNT) * Math.PI * 2 + 0.16
    const basePivot = new THREE.Group()
    basePivot.position.set(Math.sin(angle) * 0.78, 0.96, Math.cos(angle) * 0.78)
    basePivot.rotation.y = angle
    rig.add(basePivot)

    const joints: V3Tentacle['joints'] = []
    let parentPivot = basePivot

    for (let s = 0; SEGMENTS > s; s++) {
      const jointPivot = new THREE.Group()
      if (s > 0) jointPivot.position.y = 0.5

      const isTip = s === SEGMENTS - 1
      const segMesh = new THREE.Mesh(isTip ? tipGeo : segGeo, isTip ? magmaCoreMat : ashFleshMat)
      const taper = 1 - s * 0.14
      segMesh.scale.set(taper, 1, taper)
      jointPivot.add(segMesh)

      const basePitch = s === 0 ? 1.05 : s === 1 ? 0.34 : -0.26
      const baseRoll = Math.sin(angle) * 0.08
      jointPivot.rotation.x = basePitch
      jointPivot.rotation.z = baseRoll

      parentPivot.add(jointPivot)
      joints.push({ pivot: jointPivot, basePitch, baseRoll })
      parentPivot = jointPivot
    }

    tentacles.push({
      joints,
      phase: i * 0.85,
      speed: 2.3 + (i % 3) * 0.45,
    })
  }

  // 4. Пул раскалённых пепельных сгустков при попадании и гибели
  const DROP_POOL_SIZE = 32
  const dropGeo = new THREE.SphereGeometry(0.085, 6, 6)
  disposables.push(dropGeo)

  const drops: EmberDropState[] = []
  for (let i = 0; DROP_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(dropGeo, i % 2 === 0 ? magmaCoreMat : crimsonPustuleMat)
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

  const spawnEmberBurst = (count: number, power: number, spreadWidth = 2.4) => {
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
        (isWorldHost ? entity.pos.y : 0) + 1.25 + Math.random() * 0.6,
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
        spawnEmberBurst(0 >= hp ? 28 : 9, 0 >= hp ? 6.8 : 4.0)
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value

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
            spawnEmberBurst(14, 5.8, 2.8)
}
rig.position.y = -progress * 0.45
bodyGroup.position.x = Math.sin(elapsed * 48) * 0.14 * (1 - progress)
bodyGroup.position.z = Math.cos(elapsed * 42) * 0.14 * (1 - progress)
ashFleshMat.emissiveIntensity = 0.5 + Math.sin(elapsed * 32) * 0.4
for (const t of tentacles) {
for (let s = 0; t.joints.length > s; s++) {
const j = t.joints[s]
const spasm = elapsed * 18 + t.phase * 1.7 + s * 0.9
j.pivot.rotation.x = j.basePitch + Math.sin(spasm) * (0.35 + s * 0.08)
j.pivot.rotation.z = Math.cos(spasm * 1.2) * (0.32 + s * 0.07)
}
}
if (0 >= deathTimer) {
spawnEmberBurst(28, 7.2, 3.2)
rig.visible = false
}
}
return
}
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
ashFleshMat.emissiveIntensity = 0.22 + (hitFlashTimer / 0.095) * 0.85
} else {
ashFleshMat.emissiveIntensity = 0.22
}
heartCore.rotation.y = elapsed * 2.8
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const isSpitting = shotAgeMs >= 0 && 260 > shotAgeMs
maw.scale.setScalar(isSpitting ? 1.4 : 1.0 + Math.sin(elapsed * 6) * 0.1)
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
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving = moved > 0.004 || entity.state.value === 'chase'
if (isMoving) stridePhase += dt * 10.5
bodyGroup.position.y = 1.38 + (isMoving ? Math.abs(Math.sin(stridePhase)) * 0.08 : Math.sin(elapsed * 3.1) * 0.04)
for (let i = 0; pustules.length > i; i++) {
pustules[i].scale.setScalar(1.0 + Math.sin(elapsed * 5.2 + i * 1.1) * 0.16)
}
for (let i = 0; tentacles.length > i; i++) {
const t = tentacles[i]
const gaitOffset = isMoving ? stridePhase + (i % 2 === 0 ? 0 : Math.PI) : elapsed * t.speed + t.phase
for (let s = 0; t.joints.length > s; s++) {
const j = t.joints[s]
const amp = (isMoving ? 0.18 : 0.12) + s * 0.045
j.pivot.rotation.x = j.basePitch + Math.sin(gaitOffset - s * 0.52) * amp
j.pivot.rotation.z = j.baseRoll + Math.cos(gaitOffset * 0.85 - s * 0.42) * (amp * 0.72)
}
}
},
}
}
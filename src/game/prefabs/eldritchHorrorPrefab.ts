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

export const buildEldritchHorrorPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const fleshMat = new THREE.MeshLambertMaterial({
    color: 0x1f291e,
    emissive: 0x65a30d,
    emissiveIntensity: 0.12,
  })
  const chitinMat = new THREE.MeshLambertMaterial({
    color: 0x0f1712,
    emissive: 0x991b1b,
    emissiveIntensity: 0.08,
  })
  const pustuleMat = new THREE.MeshLambertMaterial({
    color: 0x84cc16,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.55,
  })
  const acidGlowMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const fangMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  const auraRingMat = new THREE.MeshBasicMaterial({
    color: 0x84cc16,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const auraDiscMat = new THREE.MeshBasicMaterial({
    color: 0x4d7c0f,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    fleshMat,
    chitinMat,
    pustuleMat,
    acidGlowMat,
    eyeMat,
    fangMat,
    auraRingMat,
    auraDiscMat,
  ]

  // 1. Визуальная зона ядовитой ауры на полу (предупреждает игрока не подходить близко)
  const auraRadius = Number(entity.meta.auraRadius ?? 4.2)
  const auraGroup = new THREE.Group()
  auraGroup.position.y = 0.04
  rig.add(auraGroup)

  const auraDiscGeo = new THREE.CircleGeometry(auraRadius, 32)
  auraDiscGeo.rotateX(-Math.PI / 2)
  const auraDisc = new THREE.Mesh(auraDiscGeo, auraDiscMat)

  const auraOuterRingGeo = new THREE.RingGeometry(auraRadius - 0.16, auraRadius, 36)
  auraOuterRingGeo.rotateX(-Math.PI / 2)
  const auraOuterRing = new THREE.Mesh(auraOuterRingGeo, auraRingMat)

  const auraInnerRingGeo = new THREE.RingGeometry(auraRadius * 0.52, auraRadius * 0.58, 28)
  auraInnerRingGeo.rotateX(-Math.PI / 2)
  const auraInnerRing = new THREE.Mesh(auraInnerRingGeo, auraRingMat)

  auraGroup.add(auraDisc, auraOuterRing, auraInnerRing)
  disposables.push(auraDiscGeo, auraOuterRingGeo, auraInnerRingGeo)

  // 2. Пульсирующая центральная биомасса, спинной панцирь, ядовитые наросты и кислотная пасть
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 1.35, 0)
  rig.add(bodyGroup)

  const coreGeo = new THREE.DodecahedronGeometry(1.12, 1)
  const coreMesh = new THREE.Mesh(coreGeo, fleshMat)
  coreMesh.scale.set(1.15, 0.92, 1.25)

  const shellGeo = new THREE.SphereGeometry(1.08, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)
  const shellMesh = new THREE.Mesh(shellGeo, chitinMat)
  shellMesh.position.set(0, 0.25, -0.08)

  // Светящиеся ядовитые споровые мешки на спине
  const sacGeo = new THREE.SphereGeometry(0.28, 10, 10)
  const sacOffsets = [
    [-0.55, 0.72, -0.25, 1.15],
    [0.58, 0.68, -0.18, 1.05],
    [0.0, 0.88, -0.45, 1.3],
    [-0.42, 0.58, 0.42, 0.9],
    [0.45, 0.55, 0.38, 0.95],
  ] as const
  const sacs: THREE.Mesh[] = []
  for (const [sx, sy, sz, sc] of sacOffsets) {
    const sac = new THREE.Mesh(sacGeo, pustuleMat)
    sac.position.set(sx, sy, sz)
    sac.scale.setScalar(sc)
    bodyGroup.add(sac)
    sacs.push(sac)
  }

  // Кислотная пасть с клыками и 6 хищных глаз спереди (+Z)
  const mawGeo = new THREE.CylinderGeometry(0.46, 0.32, 0.42, 12)
  mawGeo.rotateX(Math.PI / 2)
  const maw = new THREE.Mesh(mawGeo, acidGlowMat)
  maw.position.set(0, -0.05, 1.18)

  const fangGeo = new THREE.ConeGeometry(0.075, 0.28, 6)
  for (let f = 0; 8 > f; f++) {
    const ang = (f * Math.PI * 2) / 8
    const fang = new THREE.Mesh(fangGeo, fangMat)
    fang.position.set(Math.cos(ang) * 0.36, -0.05 + Math.sin(ang) * 0.36, 1.34)
    fang.rotation.x = Math.PI * 0.5
    fang.rotation.z = ang
    bodyGroup.add(fang)
  }

  const eyeGeo = new THREE.SphereGeometry(0.11, 8, 8)
  const eyeCoords = [
    [-0.36, 0.36, 1.08, 1.1],
    [0.36, 0.36, 1.08, 1.1],
    [-0.58, 0.22, 0.92, 0.85],
    [0.58, 0.22, 0.92, 0.85],
    [-0.22, 0.52, 0.98, 0.8],
    [0.22, 0.52, 0.98, 0.8],
  ] as const
  for (const [ex, ey, ez, esc] of eyeCoords) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    eye.scale.setScalar(esc)
    bodyGroup.add(eye)
  }

  bodyGroup.add(coreMesh, shellMesh, maw)
  disposables.push(coreGeo, shellGeo, sacGeo, mawGeo, fangGeo, eyeGeo)

  // 3. Восемь многосуставных извивающихся щупалец по периметру чудовища
  const seg1Geo = new THREE.CylinderGeometry(0.15, 0.22, 0.85, 8)
  seg1Geo.translate(0, 0.425, 0)
  const seg2Geo = new THREE.CylinderGeometry(0.1, 0.15, 0.8, 8)
  seg2Geo.translate(0, 0.4, 0)
  const seg3Geo = new THREE.CylinderGeometry(0.055, 0.1, 0.72, 8)
  seg3Geo.translate(0, 0.36, 0)
  const tipGeo = new THREE.ConeGeometry(0.06, 0.32, 6)
  tipGeo.translate(0, 0.16, 0)
  disposables.push(seg1Geo, seg2Geo, seg3Geo, tipGeo)

  interface TentacleRig {
    base: THREE.Group
    j1: THREE.Group
    j2: THREE.Group
    j3: THREE.Group
    baseYaw: number
    phase: number
  }

  const tentacles: TentacleRig[] = []
  const tentacleAngles = [-2.55, -1.9, -1.25, -0.62, 0.62, 1.25, 1.9, 2.55]

  for (let i = 0; tentacleAngles.length > i; i++) {
    const yaw = tentacleAngles[i]
    const base = new THREE.Group()
    base.position.set(Math.sin(yaw) * 0.95, 0.85, Math.cos(yaw) * 0.95)
    base.rotation.y = yaw

    const j1 = new THREE.Group()
    j1.rotation.x = 0.78
    const m1 = new THREE.Mesh(seg1Geo, fleshMat)
    const node1 = new THREE.Mesh(sacGeo, pustuleMat)
    node1.scale.setScalar(0.55)
    node1.position.y = 0.82
    j1.add(m1, node1)

    const j2 = new THREE.Group()
    j2.position.y = 0.82
    j2.rotation.x = -0.55
    const m2 = new THREE.Mesh(seg2Geo, chitinMat)
    j2.add(m2)

    const j3 = new THREE.Group()
    j3.position.y = 0.78
    j3.rotation.x = -0.45
    const m3 = new THREE.Mesh(seg3Geo, fleshMat)
    const tip = new THREE.Mesh(tipGeo, acidGlowMat)
    tip.position.y = 0.7
    j3.add(m3, tip)

    j2.add(j3)
    j1.add(j2)
    base.add(j1)
    rig.add(base)

    tentacles.push({ base, j1, j2, j3, baseYaw: yaw, phase: i * 0.85 })
  }

  // 4. Мировой пул кислотных брызг и споровых капель
  const DROP_POOL_SIZE = 32
  const dropGeo = new THREE.SphereGeometry(0.08, 6, 6)
  disposables.push(dropGeo)

  const drops: AcidDropState[] = []
  for (let i = 0; DROP_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(dropGeo, i % 2 === 0 ? acidGlowMat : pustuleMat)
    mesh.visible = false
    root.add(mesh)
    drops.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65 })
  }

  let dropCursor = 0
  let auraDripTimer = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false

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
        (isWorldHost ? entity.pos.y : 0) + 1.2 + Math.random() * 0.7,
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
        for (const d of drops) {
          d.active = false
          d.mesh.visible = false
        }
      }
      if (!alive && !hasDied && active) {
        hasDied = true
      }

      rig.visible = alive
      const hasActiveDrops = drops.some((d) => d.active)
      root.visible = active && (alive || hasActiveDrops)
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
      // 1. Симуляция кислотных брызг в мировом пространстве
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
if (!entity.isAlive.value) return
// 2. Вспышка при попадании и постоянное испарение ядовитой ауры
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
fleshMat.emissiveIntensity = 0.12 + (hitFlashTimer / 0.1) * 0.85
} else {
fleshMat.emissiveIntensity = 0.12 + Math.sin(elapsed * 4.5) * 0.06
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
// 3. Пульсация ядовитой ауры на полу
auraInnerRing.scale.setScalar(0.85 + Math.sin(elapsed * 3.8) * 0.18)
auraOuterRing.rotation.y = elapsed * 0.9
// 4. Поворот туши на игрока
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - rig.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
rig.rotation.y += diff * Math.min(1, dt * 4.2)
}
}
// 5. Анимация плевка кислотой и волнообразного биения 8 щупалец
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const isSpitting = shotAgeMs >= 0 && 260 > shotAgeMs
maw.scale.setScalar(isSpitting ? 1.38 : 1.0 + Math.sin(elapsed * 6.0) * 0.08)
bodyGroup.position.y = 1.35 + Math.sin(elapsed * 3.2) * 0.08
for (let i = 0; sacs.length > i; i++) {
const pulse = 1 + Math.sin(elapsed * 5.0 + i * 1.3) * 0.14
sacs[i].scale.setScalar(sacOffsets[i][3] * pulse)
}
for (const t of tentacles) {
const wave = elapsed * (isSpitting ? 8.5 : 4.2) + t.phase
t.j1.rotation.x = 0.72 + Math.sin(wave) * 0.26
t.j1.rotation.z = Math.cos(wave * 0.8) * 0.22
t.j2.rotation.x = -0.52 + Math.sin(wave + 1.1) * 0.34
t.j3.rotation.x = -0.45 + Math.sin(wave + 2.2) * 0.42
}
},
}
}
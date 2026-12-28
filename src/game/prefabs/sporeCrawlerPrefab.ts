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

interface SpiderLeg {
  hip: THREE.Group
  knee: THREE.Group
  ankle: THREE.Group
  side: -1 | 1
  baseYaw: number
  baseKneeZ: number
  phase: number
  reachScale: number
}

export const buildSporeCrawlerPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const scaleFactor = Math.max(0.95, (entity.size.x || 1.0) / 0.95)
  rig.scale.setScalar(scaleFactor)

  const chitinMat = new THREE.MeshLambertMaterial({
    color: 0x111a14,
    emissive: 0x365314,
    emissiveIntensity: 0.16,
  })
  const plateMat = new THREE.MeshLambertMaterial({
    color: 0x24331f,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.14,
  })
  const sacMat = new THREE.MeshLambertMaterial({
    color: 0x84cc16,
    emissive: 0x65a30d,
    emissiveIntensity: 0.62,
  })
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xbef264 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const fangMat = new THREE.MeshLambertMaterial({ color: 0xecfccb })
  const puddleMat = new THREE.MeshBasicMaterial({
    color: 0x4d7c0f,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })

  const disposables: Array<{ dispose: () => void }> = [
    chitinMat,
    plateMat,
    sacMat,
    glowMat,
    eyeMat,
    fangMat,
    puddleMat,
  ]

  // Кислотная лужа после гибели паука
  const deathPuddleGeo = new THREE.CircleGeometry(1.15, 20)
  deathPuddleGeo.rotateX(-Math.PI / 2)
  const deathPuddle = new THREE.Mesh(deathPuddleGeo, puddleMat)
  deathPuddle.position.y = 0.085
  deathPuddle.visible = false
  deathPuddle.frustumCulled = false
  root.add(deathPuddle)
  disposables.push(deathPuddleGeo)

  // 1. Хищная головогрудь и массивное сегментированное брюшко
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.56, 0)
  rig.add(bodyGroup)

  const thoraxGeo = new THREE.DodecahedronGeometry(0.36, 1)
  thoraxGeo.scale(1.15, 0.72, 1.35)
  const thorax = new THREE.Mesh(thoraxGeo, chitinMat)
  thorax.position.set(0, 0, 0.14)

  const carapaceGeo = new THREE.BoxGeometry(0.56, 0.14, 0.66)
  const carapace = new THREE.Mesh(carapaceGeo, plateMat)
  carapace.position.set(0, 0.2, 0.1)

  // Брюшко с хитиновыми рёбрами и пульсирующими ядовитыми железами
  const abdomenGroup = new THREE.Group()
  abdomenGroup.position.set(0, 0.12, -0.42)
  bodyGroup.add(abdomenGroup)

  const abdomenGeo = new THREE.SphereGeometry(0.44, 14, 12)
  const abdomen = new THREE.Mesh(abdomenGeo, sacMat)
  abdomen.scale.set(1.05, 0.92, 1.42)
  abdomen.position.set(0, 0.04, -0.26)
  abdomenGroup.add(abdomen)

  const ribGeo = new THREE.TorusGeometry(0.36, 0.048, 7, 14, Math.PI * 1.25)
  for (let r = 0; 3 > r; r++) {
    const rib = new THREE.Mesh(ribGeo, chitinMat)
    rib.position.set(0, 0.08, -0.1 - r * 0.22)
    rib.rotation.z = -Math.PI * 0.125
    rib.scale.setScalar(1.05 - r * 0.1)
    abdomenGroup.add(rib)
  }

  // Ядовитые костяные шипы на брюшке и головогруди
  const spineGeo = new THREE.ConeGeometry(0.055, 0.38, 6)
  for (const [sx, sy, sz, rx, rz] of [
    [-0.22, 0.36, -0.18, -0.45, 0.28],
    [0.22, 0.36, -0.18, -0.45, -0.28],
    [-0.26, 0.34, -0.44, -0.65, 0.35],
    [0.26, 0.34, -0.44, -0.65, -0.35],
    [0, 0.42, -0.58, -0.8, 0],
    [-0.18, 0.3, 0.22, -0.2, 0.22],
    [0.18, 0.3, 0.22, -0.2, -0.22],
  ] as const) {
    const spine = new THREE.Mesh(spineGeo, glowMat)
    spine.position.set(sx, sy, sz)
    spine.rotation.set(rx, 0, rz)
    abdomenGroup.add(spine)
  }

  // 8 фасеточных глаз паука (2 крупных центральных + 6 боковых)
  const eyeGeo = new THREE.SphereGeometry(0.055, 8, 8)
  for (const [ex, ey, ez, esc] of [
    [-0.1, 0.06, 0.58, 1.25],
    [0.1, 0.06, 0.58, 1.25],
    [-0.22, 0.04, 0.52, 0.9],
    [0.22, 0.04, 0.52, 0.9],
    [-0.16, 0.14, 0.53, 0.8],
    [0.16, 0.14, 0.53, 0.8],
    [-0.28, -0.02, 0.44, 0.75],
    [0.28, -0.02, 0.44, 0.75],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    eye.scale.setScalar(esc)
    bodyGroup.add(eye)
  }

  // Подвижные хелицеры-клыки и передние педипальпы
  const fangGeo = new THREE.ConeGeometry(0.052, 0.38, 6)
  fangGeo.rotateX(Math.PI * 0.52)
  const leftFang = new THREE.Mesh(fangGeo, fangMat)
  leftFang.position.set(-0.12, -0.08, 0.7)
  leftFang.rotation.y = 0.26

  const rightFang = new THREE.Mesh(fangGeo, fangMat)
  rightFang.position.set(0.12, -0.08, 0.7)
  rightFang.rotation.y = -0.26

  const palpGeo = new THREE.CylinderGeometry(0.028, 0.036, 0.36, 6)
  palpGeo.rotateX(Math.PI * 0.42)
  const leftPalp = new THREE.Mesh(palpGeo, plateMat)
  leftPalp.position.set(-0.26, -0.08, 0.62)
  leftPalp.rotation.y = 0.38

  const rightPalp = new THREE.Mesh(palpGeo, plateMat)
  rightPalp.position.set(0.26, -0.08, 0.62)
  rightPalp.rotation.y = -0.38

  bodyGroup.add(thorax, carapace, leftFang, rightFang, leftPalp, rightPalp)
  disposables.push(thoraxGeo, carapaceGeo, abdomenGeo, ribGeo, spineGeo, eyeGeo, fangGeo, palpGeo)

  // 2. Восемь трёхсуставных паучьих лап с обратным сгибом и острыми когтями
  const femurGeo = new THREE.CylinderGeometry(0.042, 0.054, 0.48, 7)
  femurGeo.translate(0, 0.24, 0)
  const tibiaGeo = new THREE.CylinderGeometry(0.028, 0.042, 0.56, 7)
  tibiaGeo.translate(0, -0.28, 0)
  const tarsusGeo = new THREE.ConeGeometry(0.026, 0.28, 6)
  tarsusGeo.rotateX(Math.PI)
  tarsusGeo.translate(0, -0.14, 0)
  disposables.push(femurGeo, tibiaGeo, tarsusGeo)

  const legs: SpiderLeg[] = []
  const legSpecs: Array<{
    side: -1 | 1
    x: number
    z: number
    yaw: number
    phase: number
    reach: number
  }> = [
    // Передняя пара (длинные охотничьи лапы, вынесены вперёд)
    { side: -1, x: -0.24, z: 0.34, yaw: 0.56, phase: 0, reach: 1.18 },
    { side: 1, x: 0.24, z: 0.34, yaw: -0.56, phase: Math.PI, reach: 1.18 },
    // Вторая пара
    { side: -1, x: -0.28, z: 0.16, yaw: 0.22, phase: Math.PI, reach: 1.05 },
    { side: 1, x: 0.28, z: 0.16, yaw: -0.22, phase: 0, reach: 1.05 },
    // Третья пара
    { side: -1, x: -0.28, z: -0.02, yaw: -0.18, phase: 0, reach: 1.02 },
    { side: 1, x: 0.28, z: -0.02, yaw: 0.18, phase: Math.PI, reach: 1.02 },
    // Задняя опорная пара
    { side: -1, x: -0.24, z: -0.2, yaw: -0.52, phase: Math.PI, reach: 1.12 },
    { side: 1, x: 0.24, z: -0.2, yaw: 0.52, phase: 0, reach: 1.12 },
  ]

  for (const spec of legSpecs) {
    const hip = new THREE.Group()
    hip.position.set(spec.x, 0.52, spec.z)
    hip.rotation.y = spec.yaw
    hip.scale.setScalar(spec.reach)

    const femur = new THREE.Mesh(femurGeo, plateMat)
    femur.rotation.z = -spec.side * 0.92

    const knee = new THREE.Group()
    knee.position.set(spec.side * 0.38, 0.29, 0)
    const baseKneeZ = spec.side * 0.42
    knee.rotation.z = baseKneeZ

    const tibia = new THREE.Mesh(tibiaGeo, chitinMat)

    const ankle = new THREE.Group()
    ankle.position.set(0, -0.54, 0)
    ankle.rotation.z = -spec.side * 0.18
    const tarsus = new THREE.Mesh(tarsusGeo, fangMat)
    ankle.add(tarsus)

    knee.add(tibia, ankle)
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
      reachScale: spec.reach,
    })
  }

  // 3. Мировой пул кислотных брызг при попаданиях и гибели
  const DROP_POOL_SIZE = 24
  const dropGeo = new THREE.SphereGeometry(0.065, 6, 6)
  disposables.push(dropGeo)

  const drops: AcidDropState[] = []
  for (let i = 0; DROP_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(dropGeo, i % 2 === 0 ? glowMat : sacMat)
    mesh.visible = false
    root.add(mesh)
    drops.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55 })
  }

  let dropCursor = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false
  const DEATH_ANIM_SEC = 1.15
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
        (isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.45,
        (isWorldHost ? entity.pos.y : 0) + 0.55 + Math.random() * 0.35,
        (isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.45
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
        spawnBurst(0 >= hp ? 22 : 7, 0 >= hp ? 6.0 : 3.6)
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
// Предсмертное переворачивание паука на спину и поджимание 8 лап
if (!entity.isAlive.value) {
if (deathTimer > 0) {
deathTimer = Math.max(0, deathTimer - dt)
const p = 1 - deathTimer / DEATH_ANIM_SEC
const flipEase = Math.min(1, p * 1.4)
rig.rotation.z = flipEase * Math.PI
rig.position.y = Math.sin(flipEase * Math.PI) * 0.42 + flipEase * 0.68
for (const leg of legs) {
const twitch = Math.sin(elapsed * 28 + leg.phase) * 0.14 * (1 - p)
leg.knee.rotation.z = leg.baseKneeZ - leg.side * flipEase * 0.72 + twitch
}
if (0 >= deathTimer) {
rig.visible = false
}
}
return
}
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
chitinMat.emissiveIntensity = 0.16 + (hitFlashTimer / 0.09) * 0.88
} else {
chitinMat.emissiveIntensity = 0.16
}
// Пульсация ядовитого брюшка и движение жвал
abdomen.scale.set(
1.05 + Math.sin(elapsed * 6.5) * 0.09,
0.92 + Math.cos(elapsed * 6.5) * 0.09,
1.42 + Math.sin(elapsed * 6.5) * 0.11
)
const player = world.getEntity('player')
let distToPlayer = Infinity
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
distToPlayer = Math.hypot(dx, dz)
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - rig.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
rig.rotation.y += diff * Math.min(1, dt * 8.5)
}
}
// Хищный выпад-бросок при сближении с игроком
const lungeFactor = 2.1 >= distToPlayer ? Math.max(0, Math.sin(elapsed * 11)) : 0
leftFang.rotation.y = 0.26 + Math.sin(elapsed * 10) * 0.16 - lungeFactor * 0.24
rightFang.rotation.y = -0.26 - Math.sin(elapsed * 10) * 0.16 + lungeFactor * 0.24
leftPalp.rotation.x = lungeFactor * 0.35
rightPalp.rotation.x = lungeFactor * 0.35
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving = moved > 0.003 || entity.state.value === 'chase'
if (isMoving) {
stridePhase += dt * 21
for (const leg of legs) {
const theta = stridePhase + leg.phase
const lift = Math.max(0, Math.cos(theta))
leg.hip.rotation.y = leg.baseYaw + Math.sin(theta) * 0.44
leg.hip.position.y = 0.52 + lift * 0.15
leg.knee.rotation.z = leg.baseKneeZ - leg.side * lift * 0.34
}
bodyGroup.position.y = 0.56 + Math.abs(Math.sin(stridePhase * 0.5)) * 0.065 - lungeFactor * 0.08
bodyGroup.position.z = lungeFactor * 0.24
bodyGroup.rotation.z = Math.sin(stridePhase * 0.5) * 0.075
abdomenGroup.rotation.x = Math.sin(stridePhase * 0.5) * 0.09
} else {
for (const leg of legs) {
leg.hip.rotation.y = leg.baseYaw + Math.sin(elapsed * 2.5 + leg.phase) * 0.05
leg.hip.position.y = 0.52
leg.knee.rotation.z = leg.baseKneeZ
}
bodyGroup.position.y = 0.56 + Math.sin(elapsed * 4.2) * 0.025
bodyGroup.position.z = 0
bodyGroup.rotation.z = 0
abdomenGroup.rotation.x = Math.sin(elapsed * 3.5) * 0.04
}
},
}
}
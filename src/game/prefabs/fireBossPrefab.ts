import * as THREE from 'three'
import { WorldService } from '../../engine/core/WorldService'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

interface FlameParticle {
  mesh: THREE.Mesh
  mat: THREE.MeshBasicMaterial
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

interface HitSpark {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

interface DropletState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
}

export const buildFireBossPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const skinMat = new THREE.MeshLambertMaterial({
    color: entity.color || 0x991b1b,
    emissive: 0xffedd5,
    emissiveIntensity: 0,
  })
  const armorMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    emissive: 0x38bdf8,
    emissiveIntensity: 0,
  })
  const darkIronMat = new THREE.MeshLambertMaterial({ color: 0x090d16 })
  const magmaMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const fangMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })

  const disposables: Array<{ dispose: () => void }> = [
    skinMat,
    armorMat,
    darkIronMat,
    magmaMat,
    eyeMat,
    fangMat,
  ]

  // 1. Массивные ноги с бронещитками, коленями и когтистыми ступнями
  const thighGeo = new THREE.BoxGeometry(0.46, 0.52, 0.5)
  const shinGeo = new THREE.BoxGeometry(0.42, 0.48, 0.46)
  const kneePlateGeo = new THREE.BoxGeometry(0.36, 0.24, 0.14)
  const footGeo = new THREE.BoxGeometry(0.54, 0.22, 0.72)
  const toeClawGeo = new THREE.ConeGeometry(0.06, 0.22, 5)
  toeClawGeo.rotateX(Math.PI / 2)
  disposables.push(thighGeo, shinGeo, kneePlateGeo, footGeo, toeClawGeo)

  const legPivots: THREE.Group[] = []
  for (const xSide of [-0.48, 0.48]) {
    const legPivot = new THREE.Group()
    legPivot.position.set(xSide, 0.92, 0)

    const thigh = new THREE.Mesh(thighGeo, skinMat)
    thigh.position.y = -0.22

    const shin = new THREE.Mesh(shinGeo, armorMat)
    shin.position.y = -0.66

    const knee = new THREE.Mesh(kneePlateGeo, darkIronMat)
    knee.position.set(0, -0.45, 0.25)

    const foot = new THREE.Mesh(footGeo, darkIronMat)
    foot.position.set(0, -0.81, 0.1)

    legPivot.add(thigh, shin, knee, foot)

    for (const cx of [-0.16, 0, 0.16]) {
      const claw = new THREE.Mesh(toeClawGeo, fangMat)
      claw.position.set(cx, -0.84, 0.52)
      legPivot.add(claw)
    }

    bodyGroup.add(legPivot)
    legPivots.push(legPivot)
  }

  // 2. Мощный торс с лавовыми прожилками, поясом, спинным реактором и шипованными наплечниками
  const beltGeo = new THREE.BoxGeometry(1.32, 0.28, 0.9)
  const buckleGeo = new THREE.BoxGeometry(0.36, 0.24, 0.14)
  const torsoGeo = new THREE.BoxGeometry(1.48, 1.15, 0.98)
  const magmaCoreGeo = new THREE.OctahedronGeometry(0.36, 1)
  const ribVeinGeo = new THREE.BoxGeometry(1.52, 0.08, 0.56)
  const chestPlateGeo = new THREE.BoxGeometry(0.46, 0.72, 0.16)

  const reactorPackGeo = new THREE.BoxGeometry(0.95, 0.88, 0.42)
  const exhaustGeo = new THREE.CylinderGeometry(0.11, 0.15, 0.58, 8)
  const exhaustGlowGeo = new THREE.SphereGeometry(0.11, 8, 8)

  const shoulderGeo = new THREE.BoxGeometry(0.62, 0.58, 0.82)
  const spikeGeo = new THREE.ConeGeometry(0.1, 0.44, 6)
  const upperArmGeo = new THREE.BoxGeometry(0.34, 0.52, 0.36)
  const forearmGeo = new THREE.BoxGeometry(0.38, 0.54, 0.42)
  const handClawGeo = new THREE.ConeGeometry(0.055, 0.28, 5)
  handClawGeo.rotateX(Math.PI * 0.65)

  disposables.push(
    beltGeo,
    buckleGeo,
    torsoGeo,
    magmaCoreGeo,
    ribVeinGeo,
    chestPlateGeo,
    reactorPackGeo,
    exhaustGeo,
    exhaustGlowGeo,
    shoulderGeo,
    spikeGeo,
    upperArmGeo,
    forearmGeo,
    handClawGeo
  )

  const belt = new THREE.Mesh(beltGeo, armorMat)
  belt.position.set(0, 1.0, 0)
  const buckle = new THREE.Mesh(buckleGeo, magmaMat)
  buckle.position.set(0, 1.0, 0.44)

  const torso = new THREE.Mesh(torsoGeo, skinMat)
  torso.position.set(0, 1.56, 0)

  const magmaCore = new THREE.Mesh(magmaCoreGeo, magmaMat)
  magmaCore.position.set(0, 1.58, 0.46)

  bodyGroup.add(belt, buckle, torso, magmaCore)

  for (const ry of [1.36, 1.56, 1.76]) {
    const vein = new THREE.Mesh(ribVeinGeo, magmaMat)
    vein.position.set(0, ry, 0.04)
    bodyGroup.add(vein)
  }

  for (const px of [-0.46, 0.46]) {
    const plate = new THREE.Mesh(chestPlateGeo, armorMat)
    plate.position.set(px, 1.6, 0.46)
    plate.rotation.y = px > 0 ? -0.18 : 0.18
    bodyGroup.add(plate)
  }

  const reactorPack = new THREE.Mesh(reactorPackGeo, darkIronMat)
  reactorPack.position.set(0, 1.62, -0.58)
  bodyGroup.add(reactorPack)

  const exhaustFlames: THREE.Mesh[] = []
  for (const ex of [-0.32, 0.32]) {
    const pipe = new THREE.Mesh(exhaustGeo, armorMat)
    pipe.position.set(ex, 2.08, -0.66)
    pipe.rotation.x = -0.28

    const glow = new THREE.Mesh(exhaustGlowGeo, eyeMat)
    glow.position.set(ex, 2.36, -0.74)
    bodyGroup.add(pipe, glow)
    exhaustFlames.push(glow)
  }

  const armPivots: THREE.Group[] = []
  for (const xSide of [-0.98, 0.98]) {
    const sign = Math.sign(xSide)
    const shoulder = new THREE.Mesh(shoulderGeo, armorMat)
    shoulder.position.set(xSide, 1.92, 0)
    shoulder.rotation.z = -sign * 0.22

    const spike1 = new THREE.Mesh(spikeGeo, darkIronMat)
    spike1.position.set(xSide + sign * 0.14, 2.34, -0.14)
    spike1.rotation.z = -sign * 0.35

    const spike2 = new THREE.Mesh(spikeGeo, darkIronMat)
    spike2.position.set(xSide + sign * 0.14, 2.34, 0.14)
    spike2.rotation.z = -sign * 0.35

    const armPivot = new THREE.Group()
    armPivot.position.set(xSide, 1.68, 0)

    const upperArm = new THREE.Mesh(upperArmGeo, skinMat)
    upperArm.position.set(0, -0.22, 0.04)
    upperArm.rotation.x = -0.25

    const forearm = new THREE.Mesh(forearmGeo, darkIronMat)
    forearm.position.set(0, -0.62, 0.22)
    forearm.rotation.x = -0.55

    armPivot.add(upperArm, forearm)

    for (const fz of [-0.11, 0, 0.11]) {
      const claw = new THREE.Mesh(handClawGeo, fangMat)
      claw.position.set(0, -0.86, 0.42 + fz * 0.4)
      armPivot.add(claw)
    }

    bodyGroup.add(shoulder, spike1, spike2, armPivot)
    armPivots.push(armPivot)
  }

  // 3. Детализированная голова: рогатый череп, пылающие глаза, клыки и раскрывающаяся челюсть
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 2.32, 0.16)

  const craniumGeo = new THREE.BoxGeometry(0.76, 0.48, 0.78)
  const browGeo = new THREE.BoxGeometry(0.82, 0.14, 0.22)
  const snoutGeo = new THREE.BoxGeometry(0.56, 0.24, 0.36)
  const jawGeo = new THREE.BoxGeometry(0.54, 0.2, 0.72)
  const mouthGlowGeo = new THREE.BoxGeometry(0.46, 0.22, 0.56)
  const eyeGeo = new THREE.BoxGeometry(0.16, 0.08, 0.06)
  const fangGeo = new THREE.ConeGeometry(0.045, 0.16, 5)
  const hornBaseGeo = new THREE.ConeGeometry(0.13, 0.46, 6)
  hornBaseGeo.rotateX(Math.PI * 0.28)
  const hornTipGeo = new THREE.ConeGeometry(0.08, 0.42, 6)
  hornTipGeo.rotateX(Math.PI * 0.12)

  disposables.push(
    craniumGeo,
    browGeo,
    snoutGeo,
    jawGeo,
    mouthGlowGeo,
    eyeGeo,
    fangGeo,
    hornBaseGeo,
    hornTipGeo
  )

  const cranium = new THREE.Mesh(craniumGeo, skinMat)
  cranium.position.set(0, 0.14, 0)

  const brow = new THREE.Mesh(browGeo, darkIronMat)
  brow.position.set(0, 0.24, 0.34)

  const snout = new THREE.Mesh(snoutGeo, armorMat)
  snout.position.set(0, 0.08, 0.44)

  const jaw = new THREE.Mesh(jawGeo, darkIronMat)
  jaw.position.set(0, -0.16, 0.14)

  const mouthGlow = new THREE.Mesh(mouthGlowGeo, eyeMat)
  mouthGlow.position.set(0, -0.04, 0.22)

  const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
  eyeL.position.set(-0.22, 0.15, 0.41)
  eyeL.rotation.z = -0.18
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat)
  eyeR.position.set(0.22, 0.15, 0.41)
  eyeR.rotation.z = 0.18

  for (const fx of [-0.18, 0.18]) {
    const fang = new THREE.Mesh(fangGeo, fangMat)
    fang.position.set(fx, 0.12, 0.3)
    jaw.add(fang)
  }

  for (const hx of [-0.36, 0.36]) {
    const sign = Math.sign(hx)
    const hornBase = new THREE.Mesh(hornBaseGeo, darkIronMat)
    hornBase.position.set(hx, 0.44, 0.06)
    hornBase.rotation.z = -sign * 0.35

    const hornTip = new THREE.Mesh(hornTipGeo, magmaMat)
    hornTip.position.set(hx + sign * 0.12, 0.74, 0.22)
    hornTip.rotation.z = -sign * 0.12

    headGroup.add(hornBase, hornTip)
  }

  headGroup.add(cranium, brow, snout, jaw, mouthGlow, eyeL, eyeR)
  bodyGroup.add(headGroup)

  // 4. Напольное кольцо огненной ауры
  const auraRadius = Number(entity.meta.auraRadius ?? 0)
  let auraRing: THREE.Mesh | null = null
  if (auraRadius > 0) {
    const auraGeo = new THREE.RingGeometry(auraRadius - 0.15, auraRadius, 44)
    auraGeo.rotateX(-Math.PI / 2)
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
    disposables.push(auraGeo, auraMat)

    auraRing = new THREE.Mesh(auraGeo, auraMat)
    auraRing.position.y = 0.025
    root.add(auraRing)
  }

  // 5. Пул частиц пламени из пасти
  const FLAME_POOL = 36
  const flameGeo = new THREE.SphereGeometry(0.22, 6, 6)
  disposables.push(flameGeo)

  const flames: FlameParticle[] = []
  for (let i = 0; FLAME_POOL > i; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.9,
    })
    disposables.push(mat)
    const mesh = new THREE.Mesh(flameGeo, mat)
    mesh.visible = false
    root.add(mesh)
    flames.push({ mesh, mat, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55 })
  }

  let flameCursor = 0
  const emitFireBreath = (yaw: number) => {
    const forwardX = Math.sin(yaw)
const forwardZ = Math.cos(yaw)
for (let i = 0; 6 > i; i++) {
const f = flames[flameCursor]
flameCursor = (flameCursor + 1) % FLAME_POOL
const spread = (Math.random() - 0.5) * 0.42
const angle = yaw + spread
const speed = 9.5 + Math.random() * 4.5
f.active = true
f.life = 0
f.maxLife = 0.42 + Math.random() * 0.22
f.mesh.visible = true
f.mesh.position.set(forwardX * 0.72, 2.18, forwardZ * 0.72)
f.vx = Math.sin(angle) * speed
f.vy = -1.8 + (Math.random() - 0.5) * 1.4
f.vz = Math.cos(angle) * speed
f.mat.color.setHex(i % 2 === 0 ? 0xfef08a : 0xf97316)
f.mat.opacity = 0.95
}
}
// 6. Пул рикошетящих искр брони
const SPARK_POOL = 28
const sparkGeo = new THREE.BoxGeometry(0.09, 0.09, 0.22)
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
disposables.push(sparkGeo, sparkMat)
const sparks: HitSpark[] = []
for (let i = 0; SPARK_POOL > i; i++) {
const mesh = new THREE.Mesh(sparkGeo, sparkMat)
mesh.visible = false
root.add(mesh)
sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55 })
}
let sparkCursor = 0
const emitHitSparks = (count: number, isFatal: boolean) => {
const backAngle = Math.atan2(-entity.lastHitDir.z, -entity.lastHitDir.x)
for (let i = 0; count > i; i++) {
const s = sparks[sparkCursor]
sparkCursor = (sparkCursor + 1) % SPARK_POOL
const angle = isFatal
? Math.random() * Math.PI * 2
: backAngle + (Math.random() - 0.5) * 1.9
const speed = (isFatal ? 3.5 : 2.6) + Math.random() * 4.5
s.active = true
s.life = 0
s.maxLife = isFatal ? 0.85 : 0.42 + Math.random() * 0.2
s.mesh.visible = true
s.mesh.position.set(
(Math.random() - 0.5) * 0.8,
1.2 + Math.random() * 0.9,
(Math.random() - 0.5) * 0.8
)
s.vx = Math.cos(angle) * speed
s.vy = 2.2 + Math.random() * 3.8
s.vz = Math.sin(angle) * speed
}
}
// 7. Пул сферических капель и круглых постоянных луж крови босса на полу
const DROPLET_POOL_SIZE = 24
const PUDDLE_POOL_SIZE = 18
const splashGeo = new THREE.SphereGeometry(0.075, 6, 6)
const puddleGeo = new THREE.CircleGeometry(0.28, 12)
puddleGeo.rotateX(-Math.PI / 2)
const splashMat = new THREE.MeshBasicMaterial({ color: 0x991b1b })
const puddleMat = new THREE.MeshBasicMaterial({
color: 0x7f1d1d,
transparent: true,
opacity: 0.85,
depthWrite: false,
})
disposables.push(splashGeo, puddleGeo, splashMat, puddleMat)
const droplets: DropletState[] = []
for (let i = 0; DROPLET_POOL_SIZE > i; i++) {
const mesh = new THREE.Mesh(splashGeo, splashMat)
mesh.visible = false
root.add(mesh)
droplets.push({ mesh, active: false, vx: 0, vy: 0, vz: 0 })
}
const puddles: THREE.Mesh[] = []
for (let i = 0; PUDDLE_POOL_SIZE > i; i++) {
const mesh = new THREE.Mesh(puddleGeo, puddleMat)
mesh.visible = false
root.add(mesh)
puddles.push(mesh)
}
let dropletCursor = 0
let puddleCursor = 0
const spawnBloodBurst = (count: number, power: number) => {
const dirX = entity.lastHitDir.x
const dirZ = entity.lastHitDir.z
for (let i = 0; count > i; i++) {
const slot = droplets[dropletCursor]
dropletCursor = (dropletCursor + 1) % DROPLET_POOL_SIZE
slot.active = true
slot.mesh.visible = true
slot.mesh.position.set(
(Math.random() - 0.5) * 0.65,
1.15 + Math.random() * 0.85,
(Math.random() - 0.5) * 0.65
)
const spread = (Math.random() - 0.5) * 1.65
slot.vx = (dirX + -dirZ * spread) * (power * (0.7 + Math.random() * 0.75))
slot.vz = (dirZ + dirX * spread) * (power * (0.7 + Math.random() * 0.75))
slot.vy = 2.6 + Math.random() * (power * 0.9)
}
}
const placePuddle = (localX: number, localZ: number) => {
  const puddle = puddles[puddleCursor]
  puddleCursor = (puddleCursor + 1) % PUDDLE_POOL_SIZE
  const sceneParent = root.parent
  if (sceneParent && puddle.parent !== sceneParent) {
    sceneParent.add(puddle)
  }
  puddle.visible = true
  puddle.position.set(root.position.x + localX, 0.015, root.position.z + localZ)
  puddle.rotation.y = Math.random() * Math.PI * 2
  puddle.scale.setScalar(0.85 + Math.random() * 1.25)
}

let lastBreathStamp = 0
let spawnTimer = 0
let hitTiltX = 0
let hitTiltZ = 0
let hitFlashTimer = 0
let prevHp = entity.hp.value
let hasDied = false
let prevX = entity.pos.x
let prevZ = entity.pos.z
const disposeBindings = [
engine.effect(() => {
const hp = entity.hp.value
if (prevHp > hp && entity.isActive.value) {
const isFatal = 0 >= hp
hitFlashTimer = 0.095
emitHitSparks(isFatal ? 28 : 8, isFatal)
spawnBloodBurst(isFatal ? 16 : 6, isFatal ? 5.2 : 3.6)
if (isFatal) {
hasDied = true
}
const yaw = bodyGroup.rotation.y
const cosY = Math.cos(yaw)
const sinY = Math.sin(yaw)
const localHitX = entity.lastHitDir.x * cosY - entity.lastHitDir.z * sinY
const localHitZ = entity.lastHitDir.x * sinY + entity.lastHitDir.z * cosY
hitTiltX = Math.max(-0.28, Math.min(0.28, hitTiltX - localHitZ * 0.24))
hitTiltZ = Math.max(-0.28, Math.min(0.28, hitTiltZ + localHitX * 0.24))
}
prevHp = hp
}),
engine.effect(() => {
const alive = entity.isAlive.value
const active = entity.isActive.value
// При перезапуске уровня очищаем лужи и капли крови
if (alive && hasDied) {
hasDied = false
for (const d of droplets) {
d.active = false
d.mesh.visible = false
}
for (const p of puddles) {
p.visible = false
}
}
if (!alive && auraRing) auraRing.visible = false
bodyGroup.visible = alive
const hasActiveDrops = droplets.some((d) => d.active)
const hasVisiblePuddles = puddles.some((p) => p.visible)
root.visible = active && (alive || hasActiveDrops || hasVisiblePuddles)
}),
  () => {
    for (const p of puddles) {
      p.parent?.remove(p)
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
// 1. Симуляция частиц огненного дыхания
for (const f of flames) {
if (!f.active) continue
f.life += dt
if (f.life >= f.maxLife) {
f.active = false
f.mesh.visible = false
continue
}
const k = f.life / f.maxLife
f.mesh.position.x += f.vx * dt
f.mesh.position.y = Math.max(0.2, f.mesh.position.y + f.vy * dt)
f.mesh.position.z += f.vz * dt
f.mesh.scale.setScalar(0.6 + k * 1.9)
f.mat.opacity = (1 - k) * 0.9
if (k > 0.45) f.mat.color.setHex(0xdc2626)
}
// 2. Симуляция рикошетящих искр брони
for (const s of sparks) {
if (!s.active) continue
s.life += dt
if (s.life >= s.maxLife) {
s.active = false
s.mesh.visible = false
continue
}
s.vy -= 16 * dt
s.mesh.position.x += s.vx * dt
s.mesh.position.y = Math.max(0.05, s.mesh.position.y + s.vy * dt)
s.mesh.position.z += s.vz * dt
s.mesh.scale.setScalar(Math.max(0.1, 1 - s.life / s.maxLife))
}
// 3. Симуляция капель крови и образование луж на земле
for (const drop of droplets) {
if (!drop.active) continue
drop.vy -= 15 * dt
drop.mesh.position.x += drop.vx * dt
drop.mesh.position.y += drop.vy * dt
drop.mesh.position.z += drop.vz * dt
if (0.02 >= drop.mesh.position.y) {
placePuddle(drop.mesh.position.x, drop.mesh.position.z)
drop.active = false
drop.mesh.visible = false
}
}
if (!entity.isAlive.value) return
// Упругий возврат корпуса после удара и затухание вспышки перегрузки брони
const springReturn = Math.exp(-14 * dt)
hitTiltX *= springReturn
hitTiltZ *= springReturn
bodyGroup.rotation.x = hitTiltX
bodyGroup.rotation.z = hitTiltZ
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
const flashK = hitFlashTimer / 0.095
skinMat.emissiveIntensity = flashK * 0.72
armorMat.emissiveIntensity = flashK * 0.85
} else {
skinMat.emissiveIntensity = 0
armorMat.emissiveIntensity = 0
}
// Плавный разворот босса к игроку
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
const dist = Math.hypot(dx, dz)
if (dist > 0.1 && 20 >= dist) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - bodyGroup.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
bodyGroup.rotation.y += diff * Math.min(1, dt * 5)
}
}
// Тяжёлая поступь ног и взмахи когтистых рук при ходьбе
const movedDist = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving = movedDist > 0.003
if (isMoving) {
const stride = Math.sin(elapsed * 7.5) * 0.36
legPivots[0].rotation.x = stride
legPivots[1].rotation.x = -stride
armPivots[0].rotation.x = -stride * 0.65
armPivots[1].rotation.x = stride * 0.65
bodyGroup.position.y = Math.abs(Math.sin(elapsed * 7.5)) * 0.06
} else {
legPivots[0].rotation.x = 0
legPivots[1].rotation.x = 0
armPivots[0].rotation.x = Math.sin(elapsed * 2.5) * 0.08
armPivots[1].rotation.x = -Math.sin(elapsed * 2.5) * 0.08
bodyGroup.position.y = Math.abs(Math.sin(elapsed * 3.5)) * 0.035
}
// Активная фаза огненного дыхания (длится 650 мс после залпа из пасти)
const shotAt = Number(entity.meta.lastShotAt ?? 0)
const breathAge = shotAt > 0 ? performance.now() - shotAt : Infinity
const isBreathingFire = breathAge >= 0 && 650 > breathAge
if (isBreathingFire) {
jaw.rotation.x = 0.52
jaw.position.y = -0.25
spawnTimer += dt
if (spawnTimer >= 0.04 || shotAt !== lastBreathStamp) {
spawnTimer = 0
lastBreathStamp = shotAt
emitFireBreath(bodyGroup.rotation.y)
}
} else {
jaw.rotation.x += (0 - jaw.rotation.x) * Math.min(1, dt * 12)
jaw.position.y += (-0.16 - jaw.position.y) * Math.min(1, dt * 12)
}
const pulse = 0.92 + Math.sin(elapsed * 9) * 0.14
magmaCore.scale.setScalar(pulse)
for (const fl of exhaustFlames) {
fl.scale.setScalar(0.85 + Math.sin(elapsed * 18) * 0.25)
}
if (auraRing) {
auraRing.rotation.z -= dt * 0.85
}
},
}
}
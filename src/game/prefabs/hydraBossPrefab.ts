import * as THREE from 'three'
import { WorldService } from '../../engine/core/WorldService'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

interface SparkState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildHydraBossPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const primaryColor = entity.color || 0x7c3aed
  const darkMetal = 0x090d16
  const armorSteel = 0x334155
  const eyeGlow = 0xef4444
  const coreGlow = 0x38bdf8

  const hullMat = new THREE.MeshLambertMaterial({
    color: primaryColor,
    emissive: 0xe9d5ff,
    emissiveIntensity: 0,
  })
  const darkMat = new THREE.MeshLambertMaterial({
    color: darkMetal,
    emissive: 0x38bdf8,
    emissiveIntensity: 0,
  })
  const steelMat = new THREE.MeshLambertMaterial({
    color: armorSteel,
    emissive: 0x38bdf8,
    emissiveIntensity: 0,
  })
  const coreMat = new THREE.MeshBasicMaterial({ color: coreGlow })

  const disposables: Array<{ dispose: () => void }> = [hullMat, darkMat, steelMat, coreMat]

  // 1. Массивное четвероногое шасси титана
  const legGeo = new THREE.BoxGeometry(0.55, 1.0, 0.65)
  const clawGeo = new THREE.BoxGeometry(0.7, 0.25, 0.9)
  disposables.push(legGeo, clawGeo)

  for (const [lx, lz] of [
    [-0.85, 0.55],
    [0.85, 0.55],
    [-0.95, -0.65],
    [0.95, -0.65],
  ]) {
    const leg = new THREE.Mesh(legGeo, darkMat)
    leg.position.set(lx, 0.55, lz)
    const claw = new THREE.Mesh(clawGeo, steelMat)
    claw.position.set(lx, 0.125, lz + 0.12)
    bodyGroup.add(leg, claw)
  }

  // 2. Гигантский торс, грудной реактор и спинные генераторы
  const torsoGeo = new THREE.BoxGeometry(2.1, 1.35, 1.55)
  const chestPlateGeo = new THREE.BoxGeometry(1.75, 1.05, 0.3)
  const reactorGeo = new THREE.OctahedronGeometry(0.42, 1)
  const wingGeo = new THREE.BoxGeometry(0.25, 1.4, 1.1)
  disposables.push(torsoGeo, chestPlateGeo, reactorGeo, wingGeo)

  const torso = new THREE.Mesh(torsoGeo, hullMat)
  torso.position.set(0, 1.55, 0)

  const chestPlate = new THREE.Mesh(chestPlateGeo, darkMat)
  chestPlate.position.set(0, 1.58, 0.78)

  const reactor = new THREE.Mesh(reactorGeo, coreMat)
  reactor.position.set(0, 1.62, 0.88)

  const leftWing = new THREE.Mesh(wingGeo, steelMat)
  leftWing.position.set(-1.35, 1.95, -0.35)
  leftWing.rotation.z = 0.35
  leftWing.rotation.y = -0.25

  const rightWing = new THREE.Mesh(wingGeo, steelMat)
  rightWing.position.set(1.35, 1.95, -0.35)
  rightWing.rotation.z = -0.35
  rightWing.rotation.y = 0.25

  bodyGroup.add(torso, chestPlate, reactor, leftWing, rightWing)

  // 3. Три независимые кибер-головы на шеях (левая, центральная, правая)
  const neckGeo = new THREE.CylinderGeometry(0.2, 0.28, 0.95, 10)
  const skullGeo = new THREE.BoxGeometry(0.62, 0.48, 0.78)
  const jawGeo = new THREE.BoxGeometry(0.48, 0.18, 0.65)
  const visorGeo = new THREE.BoxGeometry(0.56, 0.14, 0.08)
  const hornGeo = new THREE.ConeGeometry(0.08, 0.42, 6)
  hornGeo.rotateX(Math.PI / 3)
  const flashGeo = new THREE.SphereGeometry(0.32, 8, 8)
  disposables.push(neckGeo, skullGeo, jawGeo, visorGeo, hornGeo, flashGeo)

  interface HeadRig {
    pivot: THREE.Group
    visorMat: THREE.MeshBasicMaterial
    flash: THREE.Mesh
    flashMat: THREE.MeshBasicMaterial
    baseYaw: number
    baseX: number
    baseY: number
    hpThresholdRatio: number
  }

  const headConfigs = [
    { x: -0.95, y: 2.35, z: 0.35, yaw: 0.28, scale: 0.92, threshold: 0.66 },
    { x: 0, y: 2.68, z: 0.5, yaw: 0, scale: 1.12, threshold: 0 },
    { x: 0.95, y: 2.35, z: 0.35, yaw: -0.28, scale: 0.92, threshold: 0.33 },
  ]

  const heads: HeadRig[] = []

  for (const cfg of headConfigs) {
    const pivot = new THREE.Group()
    pivot.position.set(cfg.x, cfg.y, cfg.z)
    pivot.scale.setScalar(cfg.scale)

    const visorMat = new THREE.MeshBasicMaterial({ color: eyeGlow })
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
    })
    disposables.push(visorMat, flashMat)

    const neck = new THREE.Mesh(neckGeo, darkMat)
    neck.position.set(0, -0.25, -0.15)
    neck.rotation.x = 0.32

    const skull = new THREE.Mesh(skullGeo, hullMat)
    skull.position.set(0, 0.22, 0.18)

    const jaw = new THREE.Mesh(jawGeo, darkMat)
    jaw.position.set(0, -0.02, 0.22)

    const visor = new THREE.Mesh(visorGeo, visorMat)
    visor.position.set(0, 0.24, 0.58)

    const hornL = new THREE.Mesh(hornGeo, steelMat)
    hornL.position.set(-0.24, 0.5, 0.05)
    const hornR = new THREE.Mesh(hornGeo, steelMat)
    hornR.position.set(0.24, 0.5, 0.05)

    const flash = new THREE.Mesh(flashGeo, flashMat)
    flash.position.set(0, 0.12, 0.72)
    flash.visible = false

    pivot.add(neck, skull, jaw, visor, hornL, hornR, flash)
    bodyGroup.add(pivot)

    heads.push({
      pivot,
      visorMat,
      flash,
      flashMat,
      baseYaw: cfg.yaw,
      baseX: cfg.x,
      baseY: cfg.y,
      hpThresholdRatio: cfg.threshold,
    })
  }

  // 4. Напольная зона плазменного поля вокруг босса (auraRadius)
  const auraRadius = Number(entity.meta.auraRadius ?? 0)
  let auraRing: THREE.Mesh | null = null
  if (auraRadius > 0) {
    const auraGeo = new THREE.RingGeometry(auraRadius - 0.16, auraRadius, 48)
    auraGeo.rotateX(-Math.PI / 2)
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    })
    disposables.push(auraGeo, auraMat)

    auraRing = new THREE.Mesh(auraGeo, auraMat)
    auraRing.position.y = 0.025
    root.add(auraRing)
  }

  // 5. Пул рикошетящих искр при попаданиях и финальном взрыве
  const SPARK_POOL = 36
  const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.28)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  disposables.push(sparkGeo, sparkMat)

  const sparks: SparkState[] = []
  for (let i = 0; SPARK_POOL > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, sparkMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.8 })
  }

  let sparkCursor = 0
  const burstSparks = (count: number, speedMult: number, isFatal: boolean) => {
    const backAngle = Math.atan2(-entity.lastHitDir.z, -entity.lastHitDir.x)

    for (let i = 0; count > i; i++) {
      const s = sparks[sparkCursor]
      sparkCursor = (sparkCursor + 1) % SPARK_POOL

      const theta = isFatal
        ? Math.random() * Math.PI * 2
        : backAngle + (Math.random() - 0.5) * 1.9
      const speed = (3.0 + Math.random() * 5.2) * speedMult

      s.active = true
      s.life = 0
      s.maxLife = 0.5 + Math.random() * 0.4
      s.mesh.visible = true
      s.mesh.position.set(
        (Math.random() - 0.5) * 1.4,
        1.4 + Math.random() * 1.1,
        (Math.random() - 0.5) * 1.2
      )
      s.vx = Math.cos(theta) * speed
      s.vy = 3.0 + Math.random() * 4.8 * speedMult
      s.vz = Math.sin(theta) * speed
    }
  }

  let prevHp = entity.hp.value
  let deathElapsed = 0
  let hitTiltX = 0
  let hitTiltZ = 0
  let hitFlashTimer = 0

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        const isFatal = 0 >= hp
        hitFlashTimer = 0.095
        burstSparks(isFatal ? 36 : 8, isFatal ? 1.7 : 1.0, isFatal)

        const yaw = bodyGroup.rotation.y
        const cosY = Math.cos(yaw)
        const sinY = Math.sin(yaw)
        const localHitX = entity.lastHitDir.x * cosY - entity.lastHitDir.z * sinY
        const localHitZ = entity.lastHitDir.x * sinY + entity.lastHitDir.z * cosY

        hitTiltX = Math.max(-0.24, Math.min(0.24, hitTiltX - localHitZ * 0.2))
        hitTiltZ = Math.max(-0.24, Math.min(0.24, hitTiltZ + localHitX * 0.2))
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value
      if (!alive) {
        for (const h of heads) h.flash.visible = false
        if (auraRing) auraRing.visible = false
      }
      bodyGroup.visible = alive
      root.visible = active && (alive || 2.0 > deathElapsed)
    }),
    () => {
      for (const item of disposables) {
        item.dispose()
      }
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
        s.mesh.scale.setScalar(Math.max(0.1, 1 - s.life / s.maxLife))
      }

      if (!entity.isAlive.value) {
        deathElapsed += dt
        if (deathElapsed >= 2.0) root.visible = false
        return
      }

      // Упругий возврат корпуса после удара и затухание вспышки брони
      const springReturn = Math.exp(-14 * dt)
      hitTiltX *= springReturn
      hitTiltZ *= springReturn
      bodyGroup.rotation.x = hitTiltX
      bodyGroup.rotation.z = hitTiltZ

      if (hitFlashTimer > 0) {
        hitFlashTimer = Math.max(0, hitFlashTimer - dt)
        const flashK = hitFlashTimer / 0.095
        hullMat.emissiveIntensity = flashK * 0.72
        darkMat.emissiveIntensity = flashK * 0.85
        steelMat.emissiveIntensity = flashK * 0.85
      } else {
        hullMat.emissiveIntensity = 0
        darkMat.emissiveIntensity = 0
        steelMat.emissiveIntensity = 0
      }

      // Плавный разворот корпуса титана в сторону игрока
      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
const dist = Math.hypot(dx, dz)
if (dist > 0.1 && 24 >= dist) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - bodyGroup.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
bodyGroup.rotation.y += diff * Math.min(1, dt * 3.8)
}
}
// Пульсация реактора и ауры
const pulse = 0.9 + Math.sin(elapsed * 8) * 0.16
reactor.scale.setScalar(pulse)
reactor.rotation.y += dt * 2.5
bodyGroup.position.y = Math.sin(elapsed * 3.2) * 0.05
if (auraRing) {
auraRing.rotation.z -= dt * 0.8
}
// Независимое движение трёх голов + отключение боковых голов при потере HP
const hpRatio = entity.hp.value / (entity.maxHp || 1)
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const showFlash = shotAgeMs >= 0 && 120 > shotAgeMs
heads.forEach((h, idx) => {
const headDisabled = h.hpThresholdRatio > 0 && h.hpThresholdRatio >= hpRatio
if (headDisabled) {
h.visorMat.color.setHex(0x1e293b)
h.pivot.rotation.x = 0.45
h.pivot.rotation.y = h.baseYaw * 1.4
h.flash.visible = false
return
}
h.visorMat.color.setHex(eyeGlow)
h.pivot.rotation.y = h.baseYaw + Math.sin(elapsed * 2.6 + idx * 2.1) * 0.28
h.pivot.rotation.x = Math.cos(elapsed * 3.1 + idx * 1.7) * 0.12
h.pivot.position.y = h.baseY + Math.sin(elapsed * 4.2 + idx * 1.5) * 0.06
h.flash.visible = showFlash
if (showFlash) {
const k = 1 - shotAgeMs / 120
h.flash.scale.setScalar(0.75 + k * 0.95)
}
})
},
}
}
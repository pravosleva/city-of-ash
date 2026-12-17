import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import type { PrefabBuilder } from './types'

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
  const magmaMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const hornMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })

  const disposables: Array<{ dispose: () => void }> = [
    skinMat,
    armorMat,
    magmaMat,
    eyeMat,
    hornMat,
  ]

  // 1. Массивные ноги
  const legGeo = new THREE.BoxGeometry(0.46, 0.9, 0.52)
  disposables.push(legGeo)
  for (const xSide of [-0.46, 0.46]) {
    const leg = new THREE.Mesh(legGeo, armorMat)
    leg.position.set(xSide, 0.45, 0)
    bodyGroup.add(leg)
  }

  // 2. Мощный торс с раскалёнными трещинами магмы и наплечниками
  const torsoGeo = new THREE.BoxGeometry(1.42, 1.2, 0.95)
  const magmaCoreGeo = new THREE.BoxGeometry(0.75, 0.72, 0.99)
  const shoulderGeo = new THREE.BoxGeometry(0.55, 0.55, 0.75)
  const armGeo = new THREE.BoxGeometry(0.34, 0.9, 0.38)
  disposables.push(torsoGeo, magmaCoreGeo, shoulderGeo, armGeo)

  const torso = new THREE.Mesh(torsoGeo, skinMat)
  torso.position.set(0, 1.42, 0)

  const magmaCore = new THREE.Mesh(magmaCoreGeo, magmaMat)
  magmaCore.position.set(0, 1.44, 0)

  bodyGroup.add(torso, magmaCore)

  for (const xSide of [-0.95, 0.95]) {
    const shoulder = new THREE.Mesh(shoulderGeo, armorMat)
    shoulder.position.set(xSide, 1.82, 0)
    const arm = new THREE.Mesh(armGeo, skinMat)
    arm.position.set(xSide, 1.22, 0.14)
    arm.rotation.x = -0.35
    bodyGroup.add(shoulder, arm)
  }

  // 3. Голова с раскрывающейся огненной пастью и рогами
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 2.22, 0.12)

  const craniumGeo = new THREE.BoxGeometry(0.72, 0.48, 0.72)
  const jawGeo = new THREE.BoxGeometry(0.62, 0.22, 0.66)
  const mouthGlowGeo = new THREE.BoxGeometry(0.5, 0.22, 0.52)
  const eyeGeo = new THREE.BoxGeometry(0.14, 0.08, 0.06)
  const hornGeo = new THREE.ConeGeometry(0.11, 0.55, 6)
  hornGeo.rotateX(Math.PI / 4)
  disposables.push(craniumGeo, jawGeo, mouthGlowGeo, eyeGeo, hornGeo)

  const cranium = new THREE.Mesh(craniumGeo, skinMat)
  cranium.position.set(0, 0.12, 0)

  const jaw = new THREE.Mesh(jawGeo, armorMat)
  jaw.position.set(0, -0.18, 0.04)

  const mouthGlow = new THREE.Mesh(mouthGlowGeo, eyeMat)
  mouthGlow.position.set(0, -0.05, 0.14)

  const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
  eyeL.position.set(-0.2, 0.16, 0.37)
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat)
  eyeR.position.set(0.2, 0.16, 0.37)

  const hornL = new THREE.Mesh(hornGeo, hornMat)
  hornL.position.set(-0.34, 0.45, 0.1)
  const hornR = new THREE.Mesh(hornGeo, hornMat)
  hornR.position.set(0.34, 0.45, 0.1)

  headGroup.add(cranium, jaw, mouthGlow, eyeL, eyeR, hornL, hornR)
  bodyGroup.add(headGroup)

  // 4. Пул частиц пламени из пасти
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
      f.mesh.position.set(forwardX * 0.65, 2.1, forwardZ * 0.65)
      f.vx = Math.sin(angle) * speed
      f.vy = -1.8 + (Math.random() - 0.5) * 1.4
      f.vz = Math.cos(angle) * speed
      f.mat.color.setHex(i % 2 === 0 ? 0xfef08a : 0xf97316)
      f.mat.opacity = 0.95
    }
  }

  // 5. Пул рикошетящих искр при попаданиях по боссу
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
    // Рикошет идёт преимущественно навстречу удару и в стороны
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

  let lastBreathStamp = 0
  let spawnTimer = 0
  let hitTiltX = 0
  let hitTiltZ = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let deathElapsed = 0

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        const isFatal = 0 >= hp
        hitFlashTimer = 0.095
        emitHitSparks(isFatal ? 28 : 8, isFatal)

        // Переводим мировой вектор удара в локальный наклон корпуса босса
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
      bodyGroup.visible = alive
      root.visible = active && (alive || 1.2 > deathElapsed)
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
      // Симуляция частиц огненного дыхания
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

      // Симуляция рикошетящих искр брони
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

      if (!entity.isAlive.value) {
        deathElapsed += dt
        if (deathElapsed >= 1.2) root.visible = false
        return
      }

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
// Проверка активной фазы огненного дыхания (длится 650 мс после залпа из пасти)
const shotAt = Number(entity.meta.lastShotAt ?? 0)
const breathAge = shotAt > 0 ? performance.now() - shotAt : Infinity
const isBreathingFire = breathAge >= 0 && 650 > breathAge
if (isBreathingFire) {
jaw.rotation.x = 0.48
jaw.position.y = -0.26
spawnTimer += dt
if (spawnTimer >= 0.04 || shotAt !== lastBreathStamp) {
spawnTimer = 0
lastBreathStamp = shotAt
emitFireBreath(bodyGroup.rotation.y)
}
} else {
jaw.rotation.x += (0 - jaw.rotation.x) * Math.min(1, dt * 12)
jaw.position.y += (-0.18 - jaw.position.y) * Math.min(1, dt * 12)
}
bodyGroup.position.y = Math.abs(Math.sin(elapsed * 3.5)) * 0.04
const pulse = 0.94 + Math.sin(elapsed * 9) * 0.1
magmaCore.scale.set(pulse, 1, pulse)
},
}
}
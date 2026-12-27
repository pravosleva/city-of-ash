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

export const buildOmegaSovereignPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const obsidianMat = new THREE.MeshLambertMaterial({
    color: 0x0f172a,
    emissive: 0xd97706,
    emissiveIntensity: 0.16,
  })
  const crimsonArmorMat = new THREE.MeshLambertMaterial({
    color: 0x450a0a,
    emissive: 0xdc2626,
    emissiveIntensity: 0.28,
  })
  const solarCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const plasmaAmberMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
  const cyanArcMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const shieldDomeMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.24,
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
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    obsidianMat,
    crimsonArmorMat,
    solarCoreMat,
    plasmaAmberMat,
    cyanArcMat,
    shieldDomeMat,
    shieldRingMat,
    auraRingMat,
  ]

  // 1. Тепловая аура на полу
  const auraRadius = Number(entity.meta.auraRadius ?? 4.2)
  const auraGroup = new THREE.Group()
  auraGroup.position.y = 0.04
  rig.add(auraGroup)

  const auraRingGeo = new THREE.RingGeometry(auraRadius - 0.16, auraRadius, 40)
  auraRingGeo.rotateX(-Math.PI / 2)
  const auraRing = new THREE.Mesh(auraRingGeo, auraRingMat)
  auraGroup.add(auraRing)
  disposables.push(auraRingGeo)

  // 2. Левитирующий монолит-серафим: термоядерное ядро, 3 гироскопа, 6 крыльев-пластин и 4 орбитальных дрона
  const coreGroup = new THREE.Group()
  coreGroup.position.set(0, 1.75, 0)
  rig.add(coreGroup)

  // Центральный термоядерный кристалл-сердце
  const heartGeo = new THREE.OctahedronGeometry(0.68, 1)
  heartGeo.scale(0.95, 1.45, 0.95)
  const heart = new THREE.Mesh(heartGeo, solarCoreMat)

  // Верхний и нижний бронированные шпили-короны
  const crownTopGeo = new THREE.ConeGeometry(0.62, 1.05, 6)
  const crownTop = new THREE.Mesh(crownTopGeo, obsidianMat)
  crownTop.position.y = 1.25

  const crownBotGeo = new THREE.ConeGeometry(0.54, 0.95, 6)
  crownBotGeo.rotateX(Math.PI)
  const crownBot = new THREE.Mesh(crownBotGeo, obsidianMat)
  crownBot.position.y = -1.15

  // Три вращающихся гироскопических кольца вокруг сердца
  const gyro1Geo = new THREE.TorusGeometry(1.02, 0.07, 8, 28)
  const gyro1 = new THREE.Mesh(gyro1Geo, plasmaAmberMat)

  const gyro2Geo = new THREE.TorusGeometry(1.24, 0.06, 8, 30)
  const gyro2 = new THREE.Mesh(gyro2Geo, crimsonArmorMat)

  const gyro3Geo = new THREE.TorusGeometry(1.44, 0.045, 8, 32)
  gyro3Geo.rotateX(Math.PI / 2)
  const gyro3 = new THREE.Mesh(gyro3Geo, cyanArcMat)

  coreGroup.add(heart, crownTop, crownBot, gyro1, gyro2, gyro3)
  disposables.push(heartGeo, crownTopGeo, crownBotGeo, gyro1Geo, gyro2Geo, gyro3Geo)

  // 6 веерных биомеханических крыльев-пластин по бокам (3 слева, 3 справа)
  const wingBladeGeo = new THREE.BoxGeometry(1.55, 0.24, 0.14)
  wingBladeGeo.translate(0.78, 0, 0)
  const wingTipGeo = new THREE.ConeGeometry(0.14, 0.48, 5)
  wingTipGeo.rotateZ(-Math.PI * 0.5)
  wingTipGeo.translate(1.75, 0, 0)
  disposables.push(wingBladeGeo, wingTipGeo)

  interface WingPivot {
    pivot: THREE.Group
    side: -1 | 1
    tier: number
    baseAngleZ: number
  }

  const wings: WingPivot[] = []
  for (const side of [-1, 1] as const) {
    for (let tier = 0; 3 > tier; tier++) {
      const pivot = new THREE.Group()
      pivot.position.set(side * 0.65, 0.45 - tier * 0.42, -0.25)
      if (side === -1) pivot.rotation.y = Math.PI

      const baseAngleZ = 0.42 - tier * 0.34
      pivot.rotation.z = baseAngleZ

      const blade = new THREE.Mesh(wingBladeGeo, tier === 1 ? crimsonArmorMat : obsidianMat)
      const tip = new THREE.Mesh(wingTipGeo, plasmaAmberMat)
      pivot.add(blade, tip)
      coreGroup.add(pivot)

      wings.push({ pivot, side, tier, baseAngleZ })
    }
  }

  // 4 орбитальных плазменных спутника вокруг монолита
  const orbitGroup = new THREE.Group()
  coreGroup.add(orbitGroup)
  const satGeo = new THREE.OctahedronGeometry(0.22, 0)
  disposables.push(satGeo)

  for (let i = 0; 4 > i; i++) {
    const ang = (i * Math.PI) / 2
    const sat = new THREE.Mesh(satGeo, i % 2 === 0 ? solarCoreMat : cyanArcMat)
    sat.position.set(Math.cos(ang) * 1.72, 0.1, Math.sin(ang) * 1.72)
    orbitGroup.add(sat)
  }

  // 3. Энергетический купол-барьер первой фазы
  const shieldGroup = new THREE.Group()
  shieldGroup.position.set(0, 1.65, 0)
  rig.add(shieldGroup)

  const domeGeo = new THREE.SphereGeometry(2.15, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.72)
  const dome = new THREE.Mesh(domeGeo, shieldDomeMat)
  const sRingGeo = new THREE.TorusGeometry(2.05, 0.065, 8, 32)
  sRingGeo.rotateX(Math.PI / 2)
  const sRing = new THREE.Mesh(sRingGeo, shieldRingMat)
  sRing.position.y = -0.35
  shieldGroup.add(dome, sRing)
  disposables.push(domeGeo, sRingGeo)

  // 4. Пул термоядерных искр при попадании и гибели
  const SPARK_POOL = 36
  const sparkGeo = new THREE.SphereGeometry(0.09, 6, 6)
  disposables.push(sparkGeo)

  const sparks: SparkParticle[] = []
  for (let i = 0; SPARK_POOL > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, i % 2 === 0 ? solarCoreMat : plasmaAmberMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.7 })
  }

  let sparkCursor = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false
  const DEATH_ANIM_SEC = 1.85
  let deathTimer = 0
  let deathPulseTimer = 0

  const spawnBlast = (count: number, power: number, spreadWidth = 2.6) => {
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
      slot.maxLife = 0.45 + Math.random() * 0.4
      slot.mesh.visible = true
      slot.mesh.position.set(
        (isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 1.2,
        (isWorldHost ? entity.pos.y : 0) + 1.6 + Math.random() * 0.9,
        (isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 1.2
      )
      const spread = (Math.random() - 0.5) * spreadWidth
      slot.vx = (dirX + -dirZ * spread) * (power * (0.7 + Math.random() * 0.9))
      slot.vz = (dirZ + dirX * spread) * (power * (0.7 + Math.random() * 0.9))
      slot.vy = 2.6 + Math.random() * power
    }
  }

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        hitFlashTimer = 0.095
        spawnBlast(0 >= hp ? 34 : 10, 0 >= hp ? 7.4 : 4.2)
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value
      const externalShield = entity.meta.shieldActive !== false

      if (alive && hasDied) {
        hasDied = false
        deathTimer = 0
        coreGroup.position.set(0, 1.75, 0)
        for (const s of sparks) {
          s.active = false
          s.mesh.visible = false
        }
      }
      if (!alive && !hasDied && active) {
        hasDied = true
        deathTimer = DEATH_ANIM_SEC
        deathPulseTimer = 0.22
        auraGroup.visible = false
      }

      shieldGroup.visible = alive && externalShield
      rig.visible = alive || deathTimer > 0
      root.visible = active && (alive || deathTimer > 0 || sparks.some((s) => s.active))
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

      // Предсмертная агония Суверена Ядра (раскол гироскопов, разлёт крыльев и падение на палубу без сжатия в точку)
      if (!entity.isAlive.value) {
        if (deathTimer > 0) {
          deathTimer = Math.max(0, deathTimer - dt)
          const progress = 1 - deathTimer / DEATH_ANIM_SEC

          deathPulseTimer -= dt
          if (0 >= deathPulseTimer) {
            deathPulseTimer = 0.22
            spawnBlast(16, 6.4, 3.0)
}
coreGroup.position.y = 1.75 - progress * 0.85
coreGroup.position.x = Math.sin(elapsed * 46) * 0.18 * (1 - progress)
coreGroup.position.z = Math.cos(elapsed * 40) * 0.18 * (1 - progress)
gyro1.rotation.x += dt * 14
gyro2.rotation.y -= dt * 16
gyro3.rotation.z += dt * 18
for (const w of wings) {
w.pivot.rotation.z = w.baseAngleZ + Math.sin(elapsed * 22 + w.tier) * 0.45
}
if (0 >= deathTimer) {
spawnBlast(36, 8.0, 3.4)
rig.visible = false
}
}
return
}
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
crimsonArmorMat.emissiveIntensity = 0.28 + (hitFlashTimer / 0.095) * 0.85
} else {
crimsonArmorMat.emissiveIntensity = 0.28
}
// Левитация и вращение гироскопических колец
coreGroup.position.y = 1.75 + Math.sin(elapsed * 2.8) * 0.16
heart.rotation.y = elapsed * 2.4
gyro1.rotation.set(elapsed * 1.9, elapsed * 1.3, 0)
gyro2.rotation.set(-elapsed * 1.4, 0, elapsed * 2.1)
gyro3.rotation.y = -elapsed * 2.8
orbitGroup.rotation.y = elapsed * 2.2
if (shieldGroup.visible) {
shieldGroup.rotation.y = elapsed * 2.4
}
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const isFiring = shotAgeMs >= 0 && 280 > shotAgeMs
for (const w of wings) {
const flap = isFiring ? 0.34 : Math.sin(elapsed * 3.6 + w.tier * 0.7) * 0.14
w.pivot.rotation.z = w.baseAngleZ + flap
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
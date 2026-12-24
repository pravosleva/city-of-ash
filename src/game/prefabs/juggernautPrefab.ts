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

export const buildJuggernautPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const armorPrimary = entity.color || 0xb45309
  const armorDark = 0x111827
  const visorGlow = 0xfef08a
  const coreGlow = 0xf59e0b

  const primaryMat = new THREE.MeshLambertMaterial({
    color: armorPrimary,
    emissive: 0xffedd5,
    emissiveIntensity: 0,
  })
  const darkMat = new THREE.MeshLambertMaterial({
    color: armorDark,
    emissive: 0x38bdf8,
    emissiveIntensity: 0,
  })
  const visorMat = new THREE.MeshBasicMaterial({ color: visorGlow })
  const coreMat = new THREE.MeshBasicMaterial({ color: coreGlow })

  const disposables: Array<{ dispose: () => void }> = [primaryMat, darkMat, visorMat, coreMat]

    // 1. Тяжёлые бронированные ноги с центром вращения в тазобедренном суставе (y = 0.85)
  const legGeo = new THREE.BoxGeometry(0.42, 0.85, 0.48)
  const bootGeo = new THREE.BoxGeometry(0.48, 0.22, 0.62)
  disposables.push(legGeo, bootGeo)

  const leftLegGroup = new THREE.Group()
  leftLegGroup.position.set(-0.36, 0.85, 0)
  const leftLeg = new THREE.Mesh(legGeo, darkMat)
  leftLeg.position.set(0, -0.4, 0)
  const leftBoot = new THREE.Mesh(bootGeo, primaryMat)
  leftBoot.position.set(0, -0.74, 0.06)
  leftLegGroup.add(leftLeg, leftBoot)

  const rightLegGroup = new THREE.Group()
  rightLegGroup.position.set(0.36, 0.85, 0)
  const rightLeg = new THREE.Mesh(legGeo, darkMat)
  rightLeg.position.set(0, -0.4, 0)
  const rightBoot = new THREE.Mesh(bootGeo, primaryMat)
  rightBoot.position.set(0, -0.74, 0.06)
  rightLegGroup.add(rightLeg, rightBoot)

  bodyGroup.add(leftLegGroup, rightLegGroup)

  // 2. Массивный торс, нагрудный реактор и наплечники-щиты
  const torsoGeo = new THREE.BoxGeometry(1.25, 1.15, 0.82)
  const chestPlateGeo = new THREE.BoxGeometry(0.92, 0.75, 0.16)
  const coreGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.1, 16)
  coreGeo.rotateX(Math.PI / 2)
  const pauldronGeo = new THREE.BoxGeometry(0.56, 0.56, 0.76)
  disposables.push(torsoGeo, chestPlateGeo, coreGeo, pauldronGeo)

  const torso = new THREE.Mesh(torsoGeo, primaryMat)
  torso.position.y = 1.42

  const chestPlate = new THREE.Mesh(chestPlateGeo, darkMat)
  chestPlate.position.set(0, 1.45, 0.44)

  const reactorCore = new THREE.Mesh(coreGeo, coreMat)
  reactorCore.position.set(0, 1.48, 0.51)

  const leftPauldron = new THREE.Mesh(pauldronGeo, primaryMat)
  leftPauldron.position.set(-0.88, 1.76, 0)
  leftPauldron.rotation.z = 0.18

  const rightPauldron = new THREE.Mesh(pauldronGeo, primaryMat)
  rightPauldron.position.set(0.88, 1.76, 0)
  rightPauldron.rotation.z = -0.18

  bodyGroup.add(torso, chestPlate, reactorCore, leftPauldron, rightPauldron)

  // 3. Бронированный шлем с ярким визором
  const helmetGeo = new THREE.BoxGeometry(0.56, 0.48, 0.56)
  const visorGeo = new THREE.BoxGeometry(0.46, 0.13, 0.06)
  const crestGeo = new THREE.BoxGeometry(0.14, 0.16, 0.52)
  disposables.push(helmetGeo, visorGeo, crestGeo)

  const helmet = new THREE.Mesh(helmetGeo, darkMat)
  helmet.position.set(0, 2.22, 0.04)

  const visor = new THREE.Mesh(visorGeo, visorMat)
  visor.position.set(0, 2.23, 0.33)

  const crest = new THREE.Mesh(crestGeo, primaryMat)
  crest.position.set(0, 2.5, 0.04)

  bodyGroup.add(helmet, visor, crest)

  // 4. Руки и спаренная тяжёлая плазменная пушка (направлена вдоль +Z)
  const armGeo = new THREE.BoxGeometry(0.32, 0.78, 0.34)
  const cannonBodyGeo = new THREE.BoxGeometry(0.28, 0.3, 1.15)
  const barrelGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8)
  barrelGeo.rotateX(Math.PI / 2)
  const flashGeo = new THREE.SphereGeometry(0.28, 8, 8)
  disposables.push(armGeo, cannonBodyGeo, barrelGeo, flashGeo)

  const leftArm = new THREE.Mesh(armGeo, darkMat)
  leftArm.position.set(-0.86, 1.25, 0.22)
  leftArm.rotation.x = -0.55

  const rightArm = new THREE.Mesh(armGeo, darkMat)
  rightArm.position.set(0.86, 1.25, 0.25)
  rightArm.rotation.x = -0.75

  const cannonGroup = new THREE.Group()
  cannonGroup.position.set(0.86, 1.05, 0.75)

  const cannonBody = new THREE.Mesh(cannonBodyGeo, darkMat)
  const barrelLeft = new THREE.Mesh(barrelGeo, primaryMat)
  barrelLeft.position.set(-0.07, 0.04, 0.68)
  const barrelRight = new THREE.Mesh(barrelGeo, primaryMat)
  barrelRight.position.set(0.07, 0.04, 0.68)

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  })
  disposables.push(flashMat)
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat)
  muzzleFlash.position.set(0, 0.04, 1.02)
  muzzleFlash.visible = false

  cannonGroup.add(cannonBody, barrelLeft, barrelRight, muzzleFlash)
  bodyGroup.add(leftArm, rightArm, cannonGroup)

  // 5. Напольное кольцо ауры (если у босса задан auraRadius)
  const auraRadius = Number(entity.meta.auraRadius ?? 0)
  let auraRing: THREE.Mesh | null = null
  if (auraRadius > 0) {
    const auraGeo = new THREE.RingGeometry(auraRadius - 0.14, auraRadius, 40)
    auraGeo.rotateX(-Math.PI / 2)
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
    disposables.push(auraGeo, auraMat)

    auraRing = new THREE.Mesh(auraGeo, auraMat)
    auraRing.position.y = 0.025
    root.add(auraRing)
  }

  // 6. Пул рикошетящих искр при попадании по броне и при гибели босса
  const SPARK_POOL = 28
  const sparkGeo = new THREE.BoxGeometry(0.1, 0.1, 0.24)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  disposables.push(sparkGeo, sparkMat)

  const sparks: SparkState[] = []
  for (let i = 0; SPARK_POOL > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, sparkMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.7 })
  }

  let sparkCursor = 0
  const burstSparks = (count: number, speedMult: number, isFatal: boolean) => {
    const backAngle = Math.atan2(-entity.lastHitDir.z, -entity.lastHitDir.x)

    for (let i = 0; count > i; i++) {
      const s = sparks[sparkCursor]
      sparkCursor = (sparkCursor + 1) % SPARK_POOL

      const theta = isFatal
        ? Math.random() * Math.PI * 2
        : backAngle + (Math.random() - 0.5) * 1.85
      const speed = (2.6 + Math.random() * 4.5) * speedMult

      s.active = true
      s.life = 0
      s.maxLife = 0.45 + Math.random() * 0.35
      s.mesh.visible = true
      s.mesh.position.set(
        (Math.random() - 0.5) * 0.9,
        1.1 + Math.random() * 0.9,
        (Math.random() - 0.5) * 0.9
      )
      s.vx = Math.cos(theta) * speed
      s.vy = 2.8 + Math.random() * 4.2 * speedMult
      s.vz = Math.sin(theta) * speed
    }
  }

  let prevHp = entity.hp.value
  let deathElapsed = 0
  let hitTiltX = 0
  let hitTiltZ = 0
  let hitFlashTimer = 0
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let walkCycle = 0

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        const isFatal = 0 >= hp
        hitFlashTimer = 0.095
        burstSparks(isFatal ? 28 : 7, isFatal ? 1.5 : 1.0, isFatal)

        const yaw = bodyGroup.rotation.y
        const cosY = Math.cos(yaw)
        const sinY = Math.sin(yaw)
        const localHitX = entity.lastHitDir.x * cosY - entity.lastHitDir.z * sinY
        const localHitZ = entity.lastHitDir.x * sinY + entity.lastHitDir.z * cosY

        hitTiltX = Math.max(-0.26, Math.min(0.26, hitTiltX - localHitZ * 0.22))
        hitTiltZ = Math.max(-0.26, Math.min(0.26, hitTiltZ + localHitX * 0.22))
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value
      if (!alive) {
        muzzleFlash.visible = false
        if (auraRing) auraRing.visible = false
      }
      bodyGroup.visible = alive
      root.visible = active && (alive || 1.6 > deathElapsed)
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
        if (deathElapsed >= 1.6) {
          root.visible = false
        }
        return
      }

      // Упругий возврат корпуса после удара и затухание вспышки перегрузки брони
      const springReturn = Math.exp(-14 * dt)
      hitTiltX *= springReturn
      hitTiltZ *= springReturn
      bodyGroup.rotation.x = hitTiltX
      // bodyGroup.rotation.z = hitTiltZ

      if (hitFlashTimer > 0) {
        hitFlashTimer = Math.max(0, hitFlashTimer - dt)
        const flashK = hitFlashTimer / 0.095
        primaryMat.emissiveIntensity = flashK * 0.72
        darkMat.emissiveIntensity = flashK * 0.85
      } else {
        primaryMat.emissiveIntensity = 0
        darkMat.emissiveIntensity = 0
      }

      // Плавный разворот корпуса босса к игроку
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
          bodyGroup.rotation.y += diff * Math.min(1, dt * 4.5)
        }
      }
      
      // Определяем, шагает ли босс в текущем кадре
      const movedDist = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      const isWalking = movedDist > 0.0015

      if (isWalking) {
        walkCycle += dt * 7.5
        const stride = Math.sin(walkCycle) * 0.42
        leftLegGroup.rotation.x = stride
        rightLegGroup.rotation.x = -stride
        leftArm.rotation.x = -0.55 - stride * 0.35

        // Тяжёлый перекат корпуса с ноги на ногу и приземление на каждый шаг
        bodyGroup.position.y = Math.abs(Math.sin(walkCycle)) * 0.07
        bodyGroup.rotation.z = hitTiltZ + Math.sin(walkCycle) * 0.045
      } else {
        walkCycle = 0
        const settle = Math.min(1, dt * 10)
        leftLegGroup.rotation.x += (0 - leftLegGroup.rotation.x) * settle
        rightLegGroup.rotation.x += (0 - rightLegGroup.rotation.x) * settle
        leftArm.rotation.x += (-0.55 - leftArm.rotation.x) * settle
        bodyGroup.position.y += (0 - bodyGroup.position.y) * settle
        bodyGroup.rotation.z = hitTiltZ
      }

      // Тяжёлая пульсация нагрудного реактора и напольной ауры
      const corePulse = 0.92 + Math.sin(elapsed * 7) * 0.14
      reactorCore.scale.set(corePulse, corePulse, 1)
      if (auraRing) {
        auraRing.rotation.z += dt * 0.75
      }

      // Вспышка и отдача спаренной пушки при залпе
      const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      if (shotAgeMs >= 0 && 110 > shotAgeMs) {
        const k = 1 - shotAgeMs / 110
        muzzleFlash.visible = true
        muzzleFlash.scale.setScalar(0.75 + k * 0.9)
        cannonGroup.position.z = 0.75 - k * 0.16
      } else {
        muzzleFlash.visible = false
        cannonGroup.position.z = 0.75
      }
      
    },
  }
}
// src/game/prefabs/sheriffBossPrefab.ts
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

export const buildSheriffBossPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const coatColor = entity.color || 0x291509
  const coatMat = new THREE.MeshLambertMaterial({
    color: coatColor,
    emissive: 0xffedd5,
    emissiveIntensity: 0,
  })
  const armorVestMat = new THREE.MeshLambertMaterial({
    color: 0x0f172a,
    emissive: 0x38bdf8,
    emissiveIntensity: 0,
  })
  const shirtMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xd69e66 })
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x1c1917 })
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  const gunMetalMat = new THREE.MeshLambertMaterial({ color: 0x18181b })
  const brassReceiverMat = new THREE.MeshLambertMaterial({ color: 0xd97706 })
  const cigarEmberMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })

  const disposables: Array<{ dispose: () => void }> = [
    coatMat,
    armorVestMat,
    shirtMat,
    pantsMat,
    skinMat,
    hairMat,
    goldMat,
    gunMetalMat,
    brassReceiverMat,
    cigarEmberMat,
  ]

  // 1. Широко расставленные мощные ноги в чапсах и тяжёлых сапогах со шпорами
  const legGeo = new THREE.BoxGeometry(0.38, 0.86, 0.4)
  const bootGeo = new THREE.BoxGeometry(0.42, 0.46, 0.54)
  const spurGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.03, 10)
  spurGeo.rotateZ(Math.PI / 2)
  disposables.push(legGeo, bootGeo, spurGeo)

  const leftLegGroup = new THREE.Group()
  leftLegGroup.position.set(-0.34, 0.86, 0)
  const leftLeg = new THREE.Mesh(legGeo, pantsMat)
  leftLeg.position.set(0, -0.4, 0)
  const leftBoot = new THREE.Mesh(bootGeo, coatMat)
  leftBoot.position.set(0, -0.63, 0.06)
  const leftSpur = new THREE.Mesh(spurGeo, goldMat)
  leftSpur.position.set(0, -0.73, -0.24)
  leftLegGroup.add(leftLeg, leftBoot, leftSpur)

  const rightLegGroup = new THREE.Group()
  rightLegGroup.position.set(0.34, 0.86, 0)
  const rightLeg = new THREE.Mesh(legGeo, pantsMat)
  rightLeg.position.set(0, -0.4, 0)
  const rightBoot = new THREE.Mesh(bootGeo, coatMat)
  rightBoot.position.set(0, -0.63, 0.06)
  const rightSpur = new THREE.Mesh(spurGeo, goldMat)
  rightSpur.position.set(0, -0.73, -0.24)
  rightLegGroup.add(rightLeg, rightBoot, rightSpur)

  bodyGroup.add(leftLegGroup, rightLegGroup)

  // 2. Атлетичный V-образный торс, бронежилет маршала, высокий воротник и плащ
  const torsoGeo = new THREE.BoxGeometry(1.16, 1.12, 0.64)
  const chestArmorGeo = new THREE.BoxGeometry(0.98, 0.86, 0.7)
  const shoulderGeo = new THREE.BoxGeometry(0.42, 0.34, 0.68)
  const collarGeo = new THREE.BoxGeometry(0.76, 0.28, 0.58)
  const coatBackGeo = new THREE.BoxGeometry(1.18, 1.44, 0.16)
  const coatSideGeo = new THREE.BoxGeometry(0.16, 1.4, 0.64)
  const beltGeo = new THREE.BoxGeometry(1.18, 0.16, 0.72)
  const buckleGeo = new THREE.BoxGeometry(0.26, 0.2, 0.08)
  const bandolierGeo = new THREE.BoxGeometry(0.18, 1.2, 0.72)
  const bulletGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.14, 6)
  bulletGeo.rotateZ(Math.PI / 2)
  disposables.push(
    torsoGeo,
    chestArmorGeo,
    shoulderGeo,
    collarGeo,
    coatBackGeo,
    coatSideGeo,
    beltGeo,
    buckleGeo,
    bandolierGeo,
    bulletGeo
  )

  const torso = new THREE.Mesh(torsoGeo, shirtMat)
  torso.position.y = 1.42

  const chestArmor = new THREE.Mesh(chestArmorGeo, armorVestMat)
  chestArmor.position.set(0, 1.46, 0.02)

  // Мощные плечи плаща
  const shoulderL = new THREE.Mesh(shoulderGeo, coatMat)
  shoulderL.position.set(-0.62, 1.84, 0)
  shoulderL.rotation.z = 0.14
  const shoulderR = new THREE.Mesh(shoulderGeo, coatMat)
  shoulderR.position.set(0.62, 1.84, 0)
  shoulderR.rotation.z = -0.14

  // Поднятый воротник кожаного плаща
  const collar = new THREE.Mesh(collarGeo, coatMat)
  collar.position.set(0, 2.02, -0.06)

  // Полы плаща с лёгким расклёшением назад
  const coatBack = new THREE.Mesh(coatBackGeo, coatMat)
  coatBack.position.set(0, 1.16, -0.32)
  coatBack.rotation.x = 0.08
  const coatLeft = new THREE.Mesh(coatSideGeo, coatMat)
  coatLeft.position.set(-0.56, 1.18, -0.04)
  const coatRight = new THREE.Mesh(coatSideGeo, coatMat)
  coatRight.position.set(0.56, 1.18, -0.04)

  // Ремень с золотой пряжкой и патронташ
  const belt = new THREE.Mesh(beltGeo, coatMat)
  belt.position.set(0, 0.92, 0.02)
  const buckle = new THREE.Mesh(buckleGeo, goldMat)
  buckle.position.set(0, 0.92, 0.39)

  const bandolier = new THREE.Mesh(bandolierGeo, coatMat)
  bandolier.position.set(0, 1.46, 0.03)
  bandolier.rotation.z = -0.56

  for (let b = -3; 3 >= b; b++) {
    const bullet = new THREE.Mesh(bulletGeo, goldMat)
    bullet.position.set(b * 0.1, 1.46 - b * 0.13, 0.4)
    bullet.rotation.z = -0.56
    bodyGroup.add(bullet)
  }

  // Шестиконечная золотая звезда шерифа на бронежилете
  const badgeGroup = new THREE.Group()
  badgeGroup.position.set(-0.28, 1.68, 0.39)
  const starTriGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.03, 3)
  starTriGeo.rotateX(Math.PI / 2)
  const starCenterGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12)
  starCenterGeo.rotateX(Math.PI / 2)
  disposables.push(starTriGeo, starCenterGeo)

  const triUp = new THREE.Mesh(starTriGeo, goldMat)
  const triDown = new THREE.Mesh(starTriGeo, goldMat)
  triDown.rotation.z = Math.PI
  const starCenter = new THREE.Mesh(starCenterGeo, goldMat)
  badgeGroup.add(triUp, triDown, starCenter)

  bodyGroup.add(
    torso,
    chestArmor,
    shoulderL,
    shoulderR,
    collar,
    coatBack,
    coatLeft,
    coatRight,
    belt,
    buckle,
    bandolier,
    badgeGroup
  )

  // 3. Суровое лицо и строгая ковбойская шляпа (надвинутая на глаза, с приподнятыми боками)
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 2.18, 0.03)

  const headGeo = new THREE.BoxGeometry(0.46, 0.44, 0.46)
  const jawGeo = new THREE.BoxGeometry(0.42, 0.18, 0.44)
  const eyeGeo = new THREE.BoxGeometry(0.075, 0.045, 0.04)
  const browGeo = new THREE.BoxGeometry(0.16, 0.05, 0.05)
  const mustacheGeo = new THREE.BoxGeometry(0.34, 0.09, 0.07)
  const cigarGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.22, 8)
  cigarGeo.rotateX(Math.PI / 2)
  const emberGeo = new THREE.SphereGeometry(0.028, 6, 6)

  // Ковбойская шляпа: прямоугольно-овальная форма с загнутыми вверх боковыми полями
  const hatBrimCenterGeo = new THREE.BoxGeometry(0.76, 0.045, 0.96)
  const hatBrimWingGeo = new THREE.BoxGeometry(0.24, 0.045, 0.88)
  const hatCrownGeo = new THREE.BoxGeometry(0.46, 0.28, 0.54)
  const hatBandGeo = new THREE.BoxGeometry(0.49, 0.06, 0.57)
  disposables.push(
    headGeo,
    jawGeo,
    eyeGeo,
    browGeo,
    mustacheGeo,
    cigarGeo,
    emberGeo,
    hatBrimCenterGeo,
    hatBrimWingGeo,
    hatCrownGeo,
    hatBandGeo
  )

  const head = new THREE.Mesh(headGeo, skinMat)
  const jaw = new THREE.Mesh(jawGeo, skinMat)
  jaw.position.set(0, -0.14, 0.03)

  const eyeL = new THREE.Mesh(eyeGeo, armorVestMat)
  eyeL.position.set(-0.11, 0.03, 0.235)
  const eyeR = new THREE.Mesh(eyeGeo, armorVestMat)
  eyeR.position.set(0.11, 0.03, 0.235)

  const browL = new THREE.Mesh(browGeo, hairMat)
  browL.position.set(-0.11, 0.085, 0.245)
  browL.rotation.z = -0.22
  const browR = new THREE.Mesh(browGeo, hairMat)
  browR.position.set(0.11, 0.085, 0.245)
  browR.rotation.z = 0.22

  const mustache = new THREE.Mesh(mustacheGeo, hairMat)
  mustache.position.set(0, -0.07, 0.25)

  const cigar = new THREE.Mesh(cigarGeo, coatMat)
  cigar.position.set(0.12, -0.13, 0.32)
  cigar.rotation.y = 0.2
  const ember = new THREE.Mesh(emberGeo, cigarEmberMat)
  ember.position.set(0.14, -0.13, 0.43)

  // Шляпа надвинута вперёд и чуть наклонена вниз на брови
  const hatGroup = new THREE.Group()
  hatGroup.position.set(0, 0.21, 0.04)
  hatGroup.rotation.x = 0.08

  const hatBrimCenter = new THREE.Mesh(hatBrimCenterGeo, coatMat)
  const hatWingL = new THREE.Mesh(hatBrimWingGeo, coatMat)
  hatWingL.position.set(-0.46, 0.05, -0.02)
  hatWingL.rotation.z = -0.42
  const hatWingR = new THREE.Mesh(hatBrimWingGeo, coatMat)
  hatWingR.position.set(0.46, 0.05, -0.02)
  hatWingR.rotation.z = 0.42

  const hatCrown = new THREE.Mesh(hatCrownGeo, coatMat)
  hatCrown.position.set(0, 0.15, -0.02)
  const hatBand = new THREE.Mesh(hatBandGeo, goldMat)
  hatBand.position.set(0, 0.04, -0.02)

  hatGroup.add(hatBrimCenter, hatWingL, hatWingR, hatCrown, hatBand)
  headGroup.add(head, jaw, eyeL, eyeR, browL, browR, mustache, cigar, ember, hatGroup)
  bodyGroup.add(headGroup)

  // 4. Двуручный хват тяжёлого латунного винчестера (вместо одиночного пистолета)
  const armGeo = new THREE.BoxGeometry(0.28, 0.76, 0.28)
  const stockGeo = new THREE.BoxGeometry(0.14, 0.2, 0.56)
  const receiverGeo = new THREE.BoxGeometry(0.15, 0.19, 0.36)
  const barrelGeo = new THREE.CylinderGeometry(0.048, 0.052, 0.96, 10)
  barrelGeo.rotateX(Math.PI / 2)
  const magTubeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.88, 8)
  magTubeGeo.rotateX(Math.PI / 2)
  const flashGeo = new THREE.SphereGeometry(0.28, 8, 8)
  disposables.push(armGeo, stockGeo, receiverGeo, barrelGeo, magTubeGeo, flashGeo)

  const leftArm = new THREE.Mesh(armGeo, coatMat)
  leftArm.position.set(-0.62, 1.36, 0.34)
  leftArm.rotation.x = -0.95
  leftArm.rotation.y = -0.45

  const rightArm = new THREE.Mesh(armGeo, coatMat)
  rightArm.position.set(0.62, 1.34, 0.28)
  rightArm.rotation.x = -0.82

    const shotgunGroup = new THREE.Group()
  shotgunGroup.position.set(0.46, 1.2, 0.62)

  const stock = new THREE.Mesh(stockGeo, coatMat)
  stock.position.set(0, -0.03, -0.24)
  const receiver = new THREE.Mesh(receiverGeo, brassReceiverMat)
  receiver.position.set(0, 0.01, 0.14)
  const barrel = new THREE.Mesh(barrelGeo, gunMetalMat)
  barrel.position.set(0, 0.05, 0.68)
  const magTube = new THREE.Mesh(magTubeGeo, gunMetalMat)
  magTube.position.set(0, -0.02, 0.64)

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  })
  disposables.push(flashMat)
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat)
  muzzleFlash.position.set(0, 0.05, 1.22)
  muzzleFlash.visible = false

  shotgunGroup.add(stock, receiver, barrel, magTube, muzzleFlash)
  bodyGroup.add(leftArm, rightArm, shotgunGroup)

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

  // 6. Пул искр при попадании и при гибели шерифа
  const SPARK_POOL = 24
  const sparkGeo = new THREE.BoxGeometry(0.09, 0.09, 0.22)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  disposables.push(sparkGeo, sparkMat)

  const sparks: SparkState[] = []
  for (let i = 0; SPARK_POOL > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, sparkMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65 })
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
      const speed = (2.4 + Math.random() * 4.2) * speedMult

      s.active = true
      s.life = 0
      s.maxLife = 0.4 + Math.random() * 0.35
      s.mesh.visible = true
      s.mesh.position.set(
        (Math.random() - 0.5) * 0.8,
        1.1 + Math.random() * 0.9,
        (Math.random() - 0.5) * 0.8
      )
      s.vx = Math.cos(theta) * speed
      s.vy = 2.6 + Math.random() * 3.8 * speedMult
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
        burstSparks(isFatal ? 24 : 6, isFatal ? 1.45 : 1.0, isFatal)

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

      const springReturn = Math.exp(-14 * dt)
      hitTiltX *= springReturn
      hitTiltZ *= springReturn
      bodyGroup.rotation.x = hitTiltX

      if (hitFlashTimer > 0) {
        hitFlashTimer = Math.max(0, hitFlashTimer - dt)
        const flashK = hitFlashTimer / 0.095
        coatMat.emissiveIntensity = flashK * 0.65
        armorVestMat.emissiveIntensity = flashK * 0.75
      } else {
        coatMat.emissiveIntensity = 0
        armorVestMat.emissiveIntensity = 0
      }

      // Плавный разворот шерифа к игроку
      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        const dist = Math.hypot(dx, dz)
        if (dist > 0.1 && 28 >= dist) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - bodyGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          bodyGroup.rotation.y += diff * Math.min(1, dt * 5.0)
        }
      }

      // Анимация тяжёлого шага, развевания плаща и качания шляпы
      const movedDist = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      const isWalking = movedDist > 0.0015

      if (isWalking) {
        walkCycle += dt * 7.8
        const stride = Math.sin(walkCycle) * 0.44
        leftLegGroup.rotation.x = stride
        rightLegGroup.rotation.x = -stride
        coatBack.rotation.x = 0.14 + Math.abs(Math.sin(walkCycle)) * 0.16
        headGroup.rotation.z = Math.sin(walkCycle) * 0.04

        bodyGroup.position.y = Math.abs(Math.sin(walkCycle)) * 0.06
        bodyGroup.rotation.z = hitTiltZ + Math.sin(walkCycle) * 0.04
      } else {
        walkCycle = 0
        const settle = Math.min(1, dt * 10)
        leftLegGroup.rotation.x += (0 - leftLegGroup.rotation.x) * settle
        rightLegGroup.rotation.x += (0 - rightLegGroup.rotation.x) * settle
        coatBack.rotation.x += (0.08 - coatBack.rotation.x) * settle
        headGroup.rotation.z += (0 - headGroup.rotation.z) * settle
        bodyGroup.position.y += (0 - bodyGroup.position.y) * settle
        bodyGroup.rotation.z = hitTiltZ
      }

      // Тление сигары и вращение ауры
      const emberPulse = 0.8 + Math.sin(elapsed * 9) * 0.25
      ember.scale.setScalar(emberPulse)
      if (auraRing) {
        auraRing.rotation.z += dt * 0.75
      }

      // Вспышка и отдача винчестера при выстреле
      const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      if (shotAgeMs >= 0 && 110 > shotAgeMs) {
        const k = 1 - shotAgeMs / 110
        muzzleFlash.visible = true
        muzzleFlash.scale.setScalar(0.75 + k * 0.9)
        shotgunGroup.position.z = 0.62 - k * 0.16
      } else {
        muzzleFlash.visible = false
        shotgunGroup.position.z = 0.62
      }
    },
  }
}

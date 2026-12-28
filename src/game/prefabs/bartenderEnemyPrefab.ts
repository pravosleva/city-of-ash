import * as THREE from 'three'
import { WorldService } from '~/engine/core/WorldService'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildBartenderEnemyPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const shirtMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  const vestMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const shoeMat = new THREE.MeshLambertMaterial({ color: 0x090d16 })
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x292524 })
  const gunMat = new THREE.MeshLambertMaterial({ color: 0x18181b })
  const muzzleMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })

  const disposables: Array<{ dispose: () => void }> = [
    shirtMat,
    vestMat,
    pantsMat,
    shoeMat,
    brassMat,
    skinMat,
    hairMat,
    gunMat,
    muzzleMat,
  ]

  // 1. Двухсуставные ноги (бедро + колено/голень + ботинок) для реалистичной походки
  const thighGeo = new THREE.BoxGeometry(0.19, 0.3, 0.21)
  const shinGeo = new THREE.BoxGeometry(0.17, 0.28, 0.19)
  const bootGeo = new THREE.BoxGeometry(0.19, 0.09, 0.28)
  disposables.push(thighGeo, shinGeo, bootGeo)

  const createLeg = (sideX: number) => {
    const hip = new THREE.Group()
    hip.position.set(sideX, 0.6, 0)

    const thigh = new THREE.Mesh(thighGeo, pantsMat)
    thigh.position.y = -0.15
    hip.add(thigh)

    const knee = new THREE.Group()
    knee.position.set(0, -0.3, 0)
    const shin = new THREE.Mesh(shinGeo, pantsMat)
    shin.position.y = -0.14
    const boot = new THREE.Mesh(bootGeo, shoeMat)
    boot.position.set(0, -0.26, 0.04)
    knee.add(shin, boot)

    hip.add(knee)
    bodyGroup.add(hip)
    return { hip, knee }
  }

  const leftLeg = createLeg(-0.16)
  const rightLeg = createLeg(0.16)

  // 2. Торс с шарниром наклона (верхняя часть тела), жилетка, галстук-боло и подвижные руки
  const upperBodyGroup = new THREE.Group()
  upperBodyGroup.position.set(0, 0.62, 0)
  bodyGroup.add(upperBodyGroup)

  const torsoGeo = new THREE.BoxGeometry(0.58, 0.66, 0.34)
  const vestGeo = new THREE.BoxGeometry(0.6, 0.5, 0.36)
  const tieGeo = new THREE.BoxGeometry(0.08, 0.26, 0.04)
  const armGeo = new THREE.BoxGeometry(0.15, 0.46, 0.15)
  const gunGeo = new THREE.BoxGeometry(0.085, 0.14, 0.52)
  const flashGeo = new THREE.SphereGeometry(0.14, 7, 7)
  disposables.push(torsoGeo, vestGeo, tieGeo, armGeo, gunGeo, flashGeo)

  const torso = new THREE.Mesh(torsoGeo, shirtMat)
  torso.position.y = 0.32
  const vest = new THREE.Mesh(vestGeo, vestMat)
  vest.position.y = 0.35
  const tie = new THREE.Mesh(tieGeo, brassMat)
  tie.position.set(0, 0.48, 0.19)

  // Левая рука (балансирующая при ходьбе)
  const leftArmPivot = new THREE.Group()
  leftArmPivot.position.set(-0.38, 0.54, 0)
  const leftArm = new THREE.Mesh(armGeo, shirtMat)
  leftArm.position.set(0, -0.2, 0.04)
  leftArmPivot.rotation.x = -0.28
  leftArmPivot.add(leftArm)

  // Правая рука с револьвером (прицеливание + отдача при выстреле)
  const rightArmPivot = new THREE.Group()
  rightArmPivot.position.set(0.38, 0.54, 0)
  const rightArm = new THREE.Mesh(armGeo, shirtMat)
  rightArm.position.set(0, -0.2, 0.06)
  const gun = new THREE.Mesh(gunGeo, gunMat)
  gun.position.set(0, -0.34, 0.34)
  gun.rotation.x = Math.PI * 0.48
  const muzzleFlash = new THREE.Mesh(flashGeo, muzzleMat)
  muzzleFlash.position.set(0, -0.34, 0.64)
  muzzleFlash.visible = false
  rightArmPivot.rotation.x = -1.35
  rightArmPivot.add(rightArm, gun, muzzleFlash)

  upperBodyGroup.add(torso, vest, tie, leftArmPivot, rightArmPivot)

  // 3. Голова с опережающим поворотом на игрока, причёской и усами
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 0.84, 0)

  const headGeo = new THREE.BoxGeometry(0.34, 0.34, 0.34)
  const hairGeo = new THREE.BoxGeometry(0.36, 0.1, 0.36)
  const mustacheGeo = new THREE.BoxGeometry(0.24, 0.055, 0.05)
  const eyeGeo = new THREE.BoxGeometry(0.055, 0.045, 0.04)
  disposables.push(headGeo, hairGeo, mustacheGeo, eyeGeo)

  const head = new THREE.Mesh(headGeo, skinMat)
  const hair = new THREE.Mesh(hairGeo, hairMat)
  hair.position.set(0, 0.17, -0.02)
  const mustache = new THREE.Mesh(mustacheGeo, hairMat)
  mustache.position.set(0, -0.06, 0.18)
  const eyeL = new THREE.Mesh(eyeGeo, pantsMat)
  eyeL.position.set(-0.08, 0.03, 0.175)
  const eyeR = new THREE.Mesh(eyeGeo, pantsMat)
  eyeR.position.set(0.08, 0.03, 0.175)

  headGroup.add(head, hair, mustache, eyeL, eyeR)
  upperBodyGroup.add(headGroup)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let walkCycle = 0

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      if (!entity.isAlive.value) return

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (Math.hypot(dx, dz) > 0.1) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - bodyGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2

          // Голова поворачивается быстрее корпуса, затем корпус доворачивается за ней
          headGroup.rotation.y = Math.max(-0.65, Math.min(0.65, diff * 0.85))
          bodyGroup.rotation.y += diff * Math.min(1, dt * 8.5)
        }
      }

      // Отдача револьвера при выстреле
      const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      const isFiring = shotAgeMs >= 0 && 160 > shotAgeMs
      muzzleFlash.visible = isFiring
      rightArmPivot.rotation.x = isFiring ? -1.68 : -1.35 + Math.sin(elapsed * 3.5) * 0.04

      const vx = dt > 0 ? (entity.pos.x - prevX) / dt : 0
      const vz = dt > 0 ? (entity.pos.z - prevZ) / dt : 0
      prevX = entity.pos.x
      prevZ = entity.pos.z

      const speed = Math.hypot(vx, vz)
      const isWalking = speed > 0.12

      if (isWalking) {
        walkCycle += dt * (8.5 + Math.min(4.5, speed))
        const sinW = Math.sin(walkCycle)
        const cosW = Math.cos(walkCycle)

        // Двухсуставной шаг бедра и сгибание колена при подъёме ноги
        leftLeg.hip.rotation.x = sinW * 0.56
        leftLeg.knee.rotation.x = Math.max(0, -cosW) * 0.68

        rightLeg.hip.rotation.x = -sinW * 0.56
        rightLeg.knee.rotation.x = Math.max(0, cosW) * 0.68

        leftArmPivot.rotation.x = -0.28 - sinW * 0.48
        bodyGroup.position.y = Math.abs(sinW) * 0.05
        upperBodyGroup.rotation.x = 0.08 + (isFiring ? -0.09 : 0)
        upperBodyGroup.rotation.z = sinW * 0.045
        upperBodyGroup.rotation.y = -sinW * 0.07
      } else {
        walkCycle = 0
        const settle = Math.min(1, dt * 12)
        leftLeg.hip.rotation.x += (0 - leftLeg.hip.rotation.x) * settle
        leftLeg.knee.rotation.x += (0 - leftLeg.knee.rotation.x) * settle
        rightLeg.hip.rotation.x += (0 - rightLeg.hip.rotation.x) * settle
        rightLeg.knee.rotation.x += (0 - rightLeg.knee.rotation.x) * settle
        leftArmPivot.rotation.x += (-0.28 - leftArmPivot.rotation.x) * settle

        bodyGroup.position.y = Math.sin(elapsed * 3) * 0.015
        upperBodyGroup.rotation.x += ((isFiring ? -0.1 : 0.02) - upperBodyGroup.rotation.x) * settle
        upperBodyGroup.rotation.z += (0 - upperBodyGroup.rotation.z) * settle
        upperBodyGroup.rotation.y += (0 - upperBodyGroup.rotation.y) * settle
      }
    },
  }
}

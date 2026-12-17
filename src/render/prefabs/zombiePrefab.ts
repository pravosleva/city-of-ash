import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import type { PrefabBuilder } from './types'

export const buildZombiePrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const skinMat = new THREE.MeshLambertMaterial({ color: 0x65a30d }) // Болотно-зеленоватая кожа
  const coatMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x334155 })
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const bloodMat = new THREE.MeshLambertMaterial({ color: 0x991b1b })

  const disposables: Array<{ dispose: () => void }> = [
    skinMat,
    coatMat,
    pantsMat,
    eyeMat,
    bloodMat,
  ]

  // 1. Ноги (шаркающая походка)
  const legGeo = new THREE.BoxGeometry(0.2, 0.56, 0.22)
  disposables.push(legGeo)

  const leftLeg = new THREE.Mesh(legGeo, pantsMat)
  leftLeg.position.set(-0.16, 0.28, 0)
  const rightLeg = new THREE.Mesh(legGeo, pantsMat)
  rightLeg.position.set(0.16, 0.28, 0)
  bodyGroup.add(leftLeg, rightLeg)

  // 2. Сгорбленный торс в порванной куртке
  const torsoGeo = new THREE.BoxGeometry(0.58, 0.64, 0.36)
  const stainGeo = new THREE.BoxGeometry(0.24, 0.22, 0.38)
  disposables.push(torsoGeo, stainGeo)

  const torso = new THREE.Mesh(torsoGeo, coatMat)
  torso.position.set(0, 0.88, 0.04)
  torso.rotation.x = 0.18 // Сутулость

  const stain = new THREE.Mesh(stainGeo, bloodMat)
  stain.position.set(-0.1, 0.94, 0.05)
  stain.rotation.x = 0.18

  bodyGroup.add(torso, stain)

  // 3. Вытянутые вперёд руки зомби (направлены вдоль +Z)
  const armGeo = new THREE.BoxGeometry(0.15, 0.15, 0.58)
  disposables.push(armGeo)

  const leftArm = new THREE.Mesh(armGeo, skinMat)
  leftArm.position.set(-0.36, 1.04, 0.28)
  leftArm.rotation.x = 0.12

  const rightArm = new THREE.Mesh(armGeo, skinMat)
  rightArm.position.set(0.36, 1.02, 0.32)
  rightArm.rotation.x = -0.08

  bodyGroup.add(leftArm, rightArm)

  // 4. Голова со светящимися глазами
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.4, 0.12)

  const headGeo = new THREE.BoxGeometry(0.34, 0.34, 0.34)
  const eyeGeo = new THREE.BoxGeometry(0.06, 0.045, 0.04)
  disposables.push(headGeo, eyeGeo)

  const head = new THREE.Mesh(headGeo, skinMat)
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
  eyeL.position.set(-0.08, 0.04, 0.175)
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat)
  eyeR.position.set(0.08, 0.04, 0.175)

  headGroup.add(head, eyeL, eyeR)
  bodyGroup.add(headGroup)

  const phaseOffset = (entity.pos.x + entity.pos.z) * 0.7
  const aggroRange = Number(entity.meta.aggroRange ?? 22)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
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
      if (!entity.isAlive.value) return

      const player = world.getEntity('player')
      let isChasing = false

      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        const dist = Math.hypot(dx, dz)

        if (aggroRange >= dist && dist > 0.1) {
          isChasing = true
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - bodyGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          bodyGroup.rotation.y += diff * Math.min(1, dt * 9)
        }
      }

      if (isChasing) {
        // Агрессивный бег с раскачиванием корпуса и взмахами рук
        const t = elapsed * 13 + phaseOffset
        leftLeg.rotation.x = Math.sin(t) * 0.65
        rightLeg.rotation.x = -Math.sin(t) * 0.65
        leftArm.position.y = 1.04 + Math.sin(t) * 0.05
        rightArm.position.y = 1.02 - Math.sin(t) * 0.05
        bodyGroup.rotation.z = Math.sin(t * 0.5) * 0.12
        bodyGroup.position.y = Math.abs(Math.sin(t)) * 0.05
      } else {
        // В покое зомби слегка покачивается на месте
        const idle = elapsed * 2.4 + phaseOffset
        leftLeg.rotation.x = 0
        rightLeg.rotation.x = 0
        bodyGroup.rotation.z = Math.sin(idle) * 0.06
        headGroup.rotation.z = Math.cos(idle) * 0.1
        bodyGroup.position.y = 0
      }
    },
  }
}

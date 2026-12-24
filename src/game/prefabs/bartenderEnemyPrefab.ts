// src/game/prefabs/bartenderEnemyPrefab.ts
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
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x292524 })
  const gunMat = new THREE.MeshLambertMaterial({ color: 0x18181b })

  const disposables: Array<{ dispose: () => void }> = [
    shirtMat,
    vestMat,
    pantsMat,
    brassMat,
    skinMat,
    hairMat,
    gunMat,
  ]

  // 1. Ноги в тёмных брюках с шарниром в бедре (y = 0.58)
  const legGeo = new THREE.BoxGeometry(0.2, 0.58, 0.22)
  disposables.push(legGeo)

  const leftLegGroup = new THREE.Group()
  leftLegGroup.position.set(-0.16, 0.58, 0)
  const leftLeg = new THREE.Mesh(legGeo, pantsMat)
  leftLeg.position.set(0, -0.29, 0)
  leftLegGroup.add(leftLeg)

  const rightLegGroup = new THREE.Group()
  rightLegGroup.position.set(0.16, 0.58, 0)
  const rightLeg = new THREE.Mesh(legGeo, pantsMat)
  rightLeg.position.set(0, -0.29, 0)
  rightLegGroup.add(rightLeg)

  bodyGroup.add(leftLegGroup, rightLegGroup)

  // 2. Белая рубашка, тёмная жилетка, галстук-боло и руки с револьвером
  const torsoGeo = new THREE.BoxGeometry(0.58, 0.66, 0.34)
  const vestGeo = new THREE.BoxGeometry(0.6, 0.5, 0.36)
  const tieGeo = new THREE.BoxGeometry(0.08, 0.26, 0.04)
  const armGeo = new THREE.BoxGeometry(0.16, 0.46, 0.16)
  const gunGeo = new THREE.BoxGeometry(0.09, 0.14, 0.54)
  disposables.push(torsoGeo, vestGeo, tieGeo, armGeo, gunGeo)

  const torso = new THREE.Mesh(torsoGeo, shirtMat)
  torso.position.y = 0.92
  const vest = new THREE.Mesh(vestGeo, vestMat)
  vest.position.y = 0.95
  const tie = new THREE.Mesh(tieGeo, brassMat)
  tie.position.set(0, 1.08, 0.19)

  const leftArm = new THREE.Mesh(armGeo, shirtMat)
  leftArm.position.set(-0.38, 0.88, 0.08)
  leftArm.rotation.x = -0.35

  const rightArm = new THREE.Mesh(armGeo, shirtMat)
  rightArm.position.set(0.38, 0.9, 0.18)
  rightArm.rotation.x = -0.85

  const gun = new THREE.Mesh(gunGeo, gunMat)
  gun.position.set(0.38, 0.94, 0.48)

  bodyGroup.add(torso, vest, tie, leftArm, rightArm, gun)

  // 3. Голова с причёской и фирменными усами
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.46, 0)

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
  bodyGroup.add(headGroup)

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
          bodyGroup.rotation.y += diff * Math.min(1, dt * 8)
        }
      }

      const movedDist = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      const isWalking = movedDist > 0.0015

      if (isWalking) {
        walkCycle += dt * 10.5
        const stride = Math.sin(walkCycle) * 0.52
        leftLegGroup.rotation.x = stride
        rightLegGroup.rotation.x = -stride
        leftArm.rotation.x = -0.35 - stride * 0.45
        bodyGroup.position.y = Math.abs(Math.sin(walkCycle)) * 0.045
        bodyGroup.rotation.z = Math.sin(walkCycle) * 0.035
      } else {
        walkCycle = 0
        const settle = Math.min(1, dt * 12)
        leftLegGroup.rotation.x += (0 - leftLegGroup.rotation.x) * settle
        rightLegGroup.rotation.x += (0 - rightLegGroup.rotation.x) * settle
        leftArm.rotation.x += (-0.35 - leftArm.rotation.x) * settle
        bodyGroup.position.y = Math.sin(elapsed * 3) * 0.015
        bodyGroup.rotation.z += (0 - bodyGroup.rotation.z) * settle
      }
    },
  }
}

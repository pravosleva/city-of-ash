import * as THREE from 'three'
import { WorldService } from '~/engine/core/WorldService'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildRedCapPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const jacketMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const jeansMat = new THREE.MeshLambertMaterial({ color: 0x1e3a8a })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const capRedMat = new THREE.MeshLambertMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.35,
  })
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })

  const disposables: Array<{ dispose: () => void }> = [
    jacketMat,
    jeansMat,
    skinMat,
    capRedMat,
    darkMat,
  ]

  // 1. Ноги в синих джинсах
  const legGeo = new THREE.BoxGeometry(0.22, 0.58, 0.24)
  disposables.push(legGeo)
  const leftLeg = new THREE.Mesh(legGeo, jeansMat)
  leftLeg.position.set(-0.17, 0.29, 0)
  const rightLeg = new THREE.Mesh(legGeo, jeansMat)
  rightLeg.position.set(0.17, 0.29, 0)
  bodyGroup.add(leftLeg, rightLeg)

  // 2. Торс в тёмной куртке и руки с револьвером
  const torsoGeo = new THREE.BoxGeometry(0.62, 0.66, 0.38)
  const armGeo = new THREE.BoxGeometry(0.18, 0.48, 0.2)
  const gunGeo = new THREE.BoxGeometry(0.1, 0.14, 0.56)
  disposables.push(torsoGeo, armGeo, gunGeo)

  const torso = new THREE.Mesh(torsoGeo, jacketMat)
  torso.position.y = 0.92

  const leftArm = new THREE.Mesh(armGeo, jacketMat)
  leftArm.position.set(-0.43, 0.86, 0.06)
  leftArm.rotation.x = -0.3

  const rightArm = new THREE.Mesh(armGeo, jacketMat)
  rightArm.position.set(0.43, 0.88, 0.16)
  rightArm.rotation.x = -0.8

  const gun = new THREE.Mesh(gunGeo, darkMat)
  gun.position.set(0.43, 0.92, 0.48)

  bodyGroup.add(torso, leftArm, rightArm, gun)

  // 3. Голова и яркая красная кепка с козырьком вперёд (+Z)
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.48, 0)

  const headGeo = new THREE.BoxGeometry(0.36, 0.36, 0.36)
  const eyeGeo = new THREE.BoxGeometry(0.06, 0.05, 0.04)
  const capCrownGeo = new THREE.BoxGeometry(0.4, 0.16, 0.4)
  const capVisorGeo = new THREE.BoxGeometry(0.38, 0.045, 0.24)
  const capButtonGeo = new THREE.SphereGeometry(0.04, 8, 8)
  disposables.push(headGeo, eyeGeo, capCrownGeo, capVisorGeo, capButtonGeo)

  const head = new THREE.Mesh(headGeo, skinMat)
  const eyeL = new THREE.Mesh(eyeGeo, darkMat)
  eyeL.position.set(-0.09, 0.03, 0.185)
  const eyeR = new THREE.Mesh(eyeGeo, darkMat)
  eyeR.position.set(0.09, 0.03, 0.185)

  const capCrown = new THREE.Mesh(capCrownGeo, capRedMat)
  capCrown.position.set(0, 0.18, 0)

  const capVisor = new THREE.Mesh(capVisorGeo, capRedMat)
  capVisor.position.set(0, 0.12, 0.26)

  const capButton = new THREE.Mesh(capButtonGeo, capRedMat)
  capButton.position.set(0, 0.27, 0)

  headGroup.add(head, eyeL, eyeR, capCrown, capVisor, capButton)
  bodyGroup.add(headGroup)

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
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (Math.hypot(dx, dz) > 0.1 && 14 >= Math.hypot(dx, dz)) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - bodyGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          bodyGroup.rotation.y += diff * Math.min(1, dt * 8)
        }
      }

      bodyGroup.position.y = Math.sin(elapsed * 5) * 0.025
    },
  }
}

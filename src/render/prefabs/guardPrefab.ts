import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import type { PrefabBuilder } from './types'

export const buildGuardPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const armorColor = entity.color || 0xf43f5e
  const darkMetal = 0x1e293b
  const visorColor = 0x38bdf8

  const armorMat = new THREE.MeshLambertMaterial({ color: armorColor })
  const darkMat = new THREE.MeshLambertMaterial({ color: darkMetal })
  const visorMat = new THREE.MeshLambertMaterial({
    color: visorColor,
    emissive: visorColor,
    emissiveIntensity: 0.75,
  })

  // 1. Ноги
  const legGeo = new THREE.BoxGeometry(0.22, 0.58, 0.24)
  const leftLeg = new THREE.Mesh(legGeo, darkMat)
  leftLeg.position.set(-0.18, 0.29, 0)
  const rightLeg = new THREE.Mesh(legGeo, darkMat)
  rightLeg.position.set(0.18, 0.29, 0)
  bodyGroup.add(leftLeg, rightLeg)

  // 2. Торс и нагрудный бронежилет
  const torsoGeo = new THREE.BoxGeometry(0.66, 0.68, 0.42)
  const torso = new THREE.Mesh(torsoGeo, armorMat)
  torso.position.y = 0.92
  bodyGroup.add(torso)

  const chestPlateGeo = new THREE.BoxGeometry(0.54, 0.44, 0.48)
  const chestPlate = new THREE.Mesh(chestPlateGeo, darkMat)
  chestPlate.position.set(0, 0.96, 0.02)
  bodyGroup.add(chestPlate)

  const coreGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.5, 10)
  coreGeo.rotateX(Math.PI / 2)
  const coreMesh = new THREE.Mesh(coreGeo, visorMat)
  coreMesh.position.set(0, 0.98, 0.03)
  bodyGroup.add(coreMesh)

  const packGeo = new THREE.BoxGeometry(0.42, 0.5, 0.22)
  const backpack = new THREE.Mesh(packGeo, darkMat)
  backpack.position.set(0, 0.96, -0.28)
  bodyGroup.add(backpack)

  // 3. Наплечники и руки
  const shoulderGeo = new THREE.BoxGeometry(0.26, 0.24, 0.34)
  const leftShoulder = new THREE.Mesh(shoulderGeo, armorMat)
  leftShoulder.position.set(-0.46, 1.16, 0)
  const rightShoulder = new THREE.Mesh(shoulderGeo, armorMat)
  rightShoulder.position.set(0.46, 1.16, 0)
  bodyGroup.add(leftShoulder, rightShoulder)

  const armGeo = new THREE.BoxGeometry(0.18, 0.48, 0.2)
  const leftArm = new THREE.Mesh(armGeo, darkMat)
  leftArm.position.set(-0.46, 0.84, 0.08)
  leftArm.rotation.x = -0.35

  const rightArm = new THREE.Mesh(armGeo, darkMat)
  rightArm.position.set(0.46, 0.84, 0.14)
  rightArm.rotation.x = -0.65
  bodyGroup.add(leftArm, rightArm)

  // 4. Плазменная винтовка (направлена вдоль локальной оси +Z)
  const gunBodyGeo = new THREE.BoxGeometry(0.12, 0.16, 0.72)
  const gunBody = new THREE.Mesh(gunBodyGeo, darkMat)
  gunBody.position.set(0.36, 0.86, 0.42)
  bodyGroup.add(gunBody)

  const barrelGeo = new THREE.BoxGeometry(0.07, 0.07, 0.28)
  const barrelTip = new THREE.Mesh(barrelGeo, visorMat)
  barrelTip.position.set(0.36, 0.88, 0.82)
  bodyGroup.add(barrelTip)

  // 5. Голова в шлеме (отлетает при гибели)
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.48, 0)

  const helmetGeo = new THREE.BoxGeometry(0.38, 0.36, 0.4)
  const helmet = new THREE.Mesh(helmetGeo, armorMat)
  headGroup.add(helmet)

  const visorGeo = new THREE.BoxGeometry(0.34, 0.12, 0.06)
  const visor = new THREE.Mesh(visorGeo, visorMat)
  visor.position.set(0, 0.02, 0.19)
  headGroup.add(visor)

  const crestGeo = new THREE.BoxGeometry(0.08, 0.08, 0.36)
  const crest = new THREE.Mesh(crestGeo, darkMat)
  crest.position.set(0, 0.2, 0)
  headGroup.add(crest)

  bodyGroup.add(headGroup)

  let headDetached = false
  const headVel = { x: 0, y: 0, z: 0 }
  const headRotVel = { x: 0, y: 0, z: 0 }

  const disposeBindings = [
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value

      if (!alive && !headDetached && active) {
        headDetached = true
        headVel.x = entity.lastHitDir.x * 4.5 + (Math.random() - 0.5) * 2
        headVel.y = 5.2
        headVel.z = entity.lastHitDir.z * 4.5 + (Math.random() - 0.5) * 2
        headRotVel.x = (Math.random() - 0.5) * 12
        headRotVel.z = (Math.random() - 0.5) * 12
      }

      torso.visible = alive
      chestPlate.visible = alive
      coreMesh.visible = alive
      backpack.visible = alive
      leftLeg.visible = alive
      rightLeg.visible = alive
      leftShoulder.visible = alive
      rightShoulder.visible = alive
      leftArm.visible = alive
      rightArm.visible = alive
      gunBody.visible = alive
      barrelTip.visible = alive

      root.visible = active && (alive || headGroup.position.y > -0.2)
    }),
    () => {
      legGeo.dispose()
      torsoGeo.dispose()
      chestPlateGeo.dispose()
      coreGeo.dispose()
      packGeo.dispose()
      shoulderGeo.dispose()
      armGeo.dispose()
      gunBodyGeo.dispose()
      barrelGeo.dispose()
      helmetGeo.dispose()
      visorGeo.dispose()
      crestGeo.dispose()
      armorMat.dispose()
      darkMat.dispose()
      visorMat.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      if (entity.isAlive.value) {
        // Плавный разворот корпуса и винтовки к игроку
        const player = world.getEntity('player')
        if (player && player.isAlive.value) {
          const dx = player.pos.x - entity.pos.x
          const dz = player.pos.z - entity.pos.z
          const dist = Math.hypot(dx, dz)

          if (dist > 0.1 && dist <= 14) {
            const targetYaw = Math.atan2(dx, dz)
            let diff = targetYaw - bodyGroup.rotation.y
            while (diff > Math.PI) diff -= Math.PI * 2
            while (diff < -Math.PI) diff += Math.PI * 2
            bodyGroup.rotation.y += diff * Math.min(1, dt * 8)
          }
        }

        const bob = Math.sin(elapsed * 6) * 0.03
        torso.position.y = 0.92 + bob
        chestPlate.position.y = 0.96 + bob
        headGroup.position.y = 1.48 + bob
        
        return
      }

      if (headDetached && headGroup.position.y > 0.18) {
        headVel.y -= 14 * dt
        headGroup.position.x += headVel.x * dt
        headGroup.position.y += headVel.y * dt
        headGroup.position.z += headVel.z * dt
        headGroup.rotation.x += headRotVel.x * dt
        headGroup.rotation.z += headRotVel.z * dt

        if (headGroup.position.y <= 0.18) {
          headGroup.position.y = 0.18
        }
      }
    },
  }
}

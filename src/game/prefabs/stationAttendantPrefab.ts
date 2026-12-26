import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

export const buildStationAttendantPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const uniformMat = new THREE.MeshLambertMaterial({ color: 0x1e3a8a })
  const trousersMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const bootMat = new THREE.MeshLambertMaterial({ color: 0x09090b })
  const vestMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const capRedMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  const batonWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  const batonBlackMat = new THREE.MeshLambertMaterial({ color: 0x18181b })

  const thighGeo = new THREE.BoxGeometry(0.21, 0.42, 0.23)
  const shinGeo = new THREE.BoxGeometry(0.19, 0.38, 0.21)
  const bootGeo = new THREE.BoxGeometry(0.21, 0.12, 0.3)
  const torsoGeo = new THREE.BoxGeometry(0.56, 0.72, 0.34)
  const vestStripeGeo = new THREE.BoxGeometry(0.59, 0.1, 0.37)
  const armGeo = new THREE.BoxGeometry(0.18, 0.62, 0.18)
  const headGeo = new THREE.BoxGeometry(0.36, 0.36, 0.36)
  const capCrownGeo = new THREE.CylinderGeometry(0.24, 0.2, 0.12, 12)
  const capBandGeo = new THREE.CylinderGeometry(0.205, 0.205, 0.06, 12)
  const visorGeo = new THREE.BoxGeometry(0.26, 0.03, 0.16)
  const batonHandleGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8)
  const batonTipGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.28, 8)

  // Шарнирная сборка ноги (тазобедренный сустав y = 0.78 -> коленный сустав y = -0.38)
  const buildLeg = (offsetX: number) => {
    const hipPivot = new THREE.Group()
    hipPivot.position.set(offsetX, 0.78, 0)

    const thigh = new THREE.Mesh(thighGeo, trousersMat)
    thigh.position.set(0, -0.19, 0)
    hipPivot.add(thigh)

    const kneePivot = new THREE.Group()
    kneePivot.position.set(0, -0.38, 0)
    hipPivot.add(kneePivot)

    const shin = new THREE.Mesh(shinGeo, trousersMat)
    shin.position.set(0, -0.18, 0)
    const boot = new THREE.Mesh(bootGeo, bootMat)
    boot.position.set(0, -0.34, 0.04)
    kneePivot.add(shin, boot)

    rig.add(hipPivot)
    return { hipPivot, kneePivot }
  }

  const leftLeg = buildLeg(-0.15)
  const rightLeg = buildLeg(0.15)

  const torso = new THREE.Mesh(torsoGeo, uniformMat)
  torso.position.set(0, 1.14, 0)

  const vestBand1 = new THREE.Mesh(vestStripeGeo, vestMat)
  vestBand1.position.set(0, 1.02, 0)
  const vestBand2 = new THREE.Mesh(vestStripeGeo, vestMat)
  vestBand2.position.set(0, 1.24, 0)

  // Шарнирные плечевые суставы (y = 1.44)
  const leftShoulder = new THREE.Group()
  leftShoulder.position.set(-0.38, 1.44, 0)
  const leftArm = new THREE.Mesh(armGeo, uniformMat)
  leftArm.position.set(0, -0.28, 0)
  leftShoulder.add(leftArm)

  const rightShoulder = new THREE.Group()
  rightShoulder.position.set(0.38, 1.44, 0)
  rightShoulder.rotation.x = -0.45
  const rightArm = new THREE.Mesh(armGeo, uniformMat)
  rightArm.position.set(0, -0.28, 0)

  const batonHandle = new THREE.Mesh(batonHandleGeo, batonBlackMat)
  batonHandle.position.set(0, -0.56, 0.14)
  batonHandle.rotation.x = Math.PI / 3
  const batonTip = new THREE.Mesh(batonTipGeo, batonWhiteMat)
  batonTip.position.set(0, -0.48, 0.3)
  batonTip.rotation.x = Math.PI / 3
  rightShoulder.add(rightArm, batonHandle, batonTip)

  const head = new THREE.Mesh(headGeo, skinMat)
  head.position.set(0, 1.68, 0)

  const capBand = new THREE.Mesh(capBandGeo, trousersMat)
  capBand.position.set(0, 1.87, 0)
  const capCrown = new THREE.Mesh(capCrownGeo, capRedMat)
  capCrown.position.set(0, 1.94, 0)
  const visor = new THREE.Mesh(visorGeo, bootMat)
  visor.position.set(0, 1.85, 0.18)

  rig.add(torso, vestBand1, vestBand2, leftShoulder, rightShoulder, head, capBand, capCrown, visor)

  const disposables = [
    uniformMat,
    trousersMat,
    bootMat,
    vestMat,
    skinMat,
    capRedMat,
    batonWhiteMat,
    batonBlackMat,
    thighGeo,
    shinGeo,
    bootGeo,
    torsoGeo,
    vestStripeGeo,
    armGeo,
    headGeo,
    capCrownGeo,
    capBandGeo,
    visorGeo,
    batonHandleGeo,
    batonTipGeo,
  ]

  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let stridePhase = 0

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
      // Поворот дежурного по станции лицом в сторону игрока
      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (dx * dx + dz * dz > 0.01) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - root.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          root.rotation.y += diff * Math.min(1, dt * 10)
        }
      }
      const movedDist = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      const speed = dt > 0 ? movedDist / dt : 0
      const isMoving = speed > 0.15 || entity.state.value === 'run' || entity.state.value === 'chase'

      if (isMoving) {
        stridePhase += dt * 11.5
        const swingL = Math.sin(stridePhase)
        const swingR = Math.sin(stridePhase + Math.PI)

        // Мах бедра + естественное сгибание колена при выносе ноги
        leftLeg.hipPivot.rotation.x = swingL * 0.65
        leftLeg.kneePivot.rotation.x = Math.max(0, -swingL) * 0.75

        rightLeg.hipPivot.rotation.x = swingR * 0.65
        rightLeg.kneePivot.rotation.x = Math.max(0, -swingR) * 0.75

        leftShoulder.rotation.x = swingR * 0.55
        rightShoulder.rotation.x = -0.45 + swingL * 0.35
        rig.position.y = Math.abs(Math.cos(stridePhase)) * 0.05
      } else {
        leftLeg.hipPivot.rotation.x = 0
        leftLeg.kneePivot.rotation.x = 0
        rightLeg.hipPivot.rotation.x = 0
        rightLeg.kneePivot.rotation.x = 0
        leftShoulder.rotation.x = Math.sin(elapsed * 2) * 0.05
        rightShoulder.rotation.x = -0.45 + Math.cos(elapsed * 2) * 0.08
        rig.position.y = 0
      }
    },
  }
}

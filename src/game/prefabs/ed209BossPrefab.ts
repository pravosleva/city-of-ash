import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

export const buildEd209BossPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const hullMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const darkArmorMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const jointMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const gunMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const visorMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  const muzzleMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })

  const disposables: Array<{ dispose: () => void }> = [
    hullMat,
    darkArmorMat,
    jointMat,
    gunMat,
    visorMat,
    muzzleMat,
  ]

  // 1. Массивный куполообразный корпус-голова ED-209
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 1.55, 0)
  rig.add(bodyGroup)

  const domeGeo = new THREE.BoxGeometry(1.18, 0.72, 1.28)
  const dome = new THREE.Mesh(domeGeo, hullMat)
  dome.position.set(0, 0.14, 0)

  const hoodGeo = new THREE.BoxGeometry(1.04, 0.22, 1.12)
  const hood = new THREE.Mesh(hoodGeo, hullMat)
  hood.position.set(0, 0.56, -0.04)

  // Широкий красный сенсорный визор и радиаторная решётка в стиле ED-209
  const visorFrameGeo = new THREE.BoxGeometry(0.86, 0.2, 0.1)
  const visorFrame = new THREE.Mesh(visorFrameGeo, darkArmorMat)
  visorFrame.position.set(0, 0.22, 0.63)

  const visorGeo = new THREE.BoxGeometry(0.76, 0.12, 0.06)
  const visor = new THREE.Mesh(visorGeo, visorMat)
  visor.position.set(0, 0.22, 0.67)

  const grillGeo = new THREE.BoxGeometry(0.74, 0.22, 0.08)
  const grill = new THREE.Mesh(grillGeo, darkArmorMat)
  grill.position.set(0, -0.05, 0.63)

  // Нижний тазовый шарнирный блок
  const pelvisGeo = new THREE.BoxGeometry(0.76, 0.26, 0.72)
  const pelvis = new THREE.Mesh(pelvisGeo, darkArmorMat)
  pelvis.position.set(0, -0.32, 0)

  bodyGroup.add(dome, hood, visorFrame, visor, grill, pelvis)
  disposables.push(domeGeo, hoodGeo, visorFrameGeo, visorGeo, grillGeo, pelvisGeo)

  // 2. Боковые орудийные гондолы (спаренные пулемёты и ракетные блоки)
  const podGeo = new THREE.BoxGeometry(0.36, 0.44, 0.88)
  const barrelGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.75, 10)
  barrelGeo.rotateX(Math.PI / 2)
  const tipGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10)
  tipGeo.rotateX(Math.PI / 2)
  const rocketPodGeo = new THREE.BoxGeometry(0.3, 0.22, 0.42)
  disposables.push(podGeo, barrelGeo, tipGeo, rocketPodGeo)

  const buildWeaponArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group()
    armGroup.position.set(side * 0.78, 0.04, 0.08)

    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10), jointMat)
    shoulder.rotation.z = Math.PI / 2
    shoulder.position.set(-side * 0.16, 0, 0)

    const pod = new THREE.Mesh(podGeo, gunMat)
    pod.position.set(0, -0.04, 0.1)

    const rocketPod = new THREE.Mesh(rocketPodGeo, darkArmorMat)
    rocketPod.position.set(0, 0.26, -0.02)

    const barrelIn = new THREE.Mesh(barrelGeo, jointMat)
    barrelIn.position.set(-0.08, -0.06, 0.72)
    const barrelOut = new THREE.Mesh(barrelGeo, jointMat)
    barrelOut.position.set(0.08, -0.06, 0.72)

    const tipIn = new THREE.Mesh(tipGeo, muzzleMat)
    tipIn.position.set(-0.08, -0.06, 1.1)
    const tipOut = new THREE.Mesh(tipGeo, muzzleMat)
    tipOut.position.set(0.08, -0.06, 1.1)

    armGroup.add(shoulder, pod, rocketPod, barrelIn, barrelOut, tipIn, tipOut)
    bodyGroup.add(armGroup)
    return armGroup
  }

  const leftArm = buildWeaponArm(-1)
  const rightArm = buildWeaponArm(1)

  // 3. Двуногие гидравлические опоры с обратным сгибом колена (как у ED-209)
  const upperLegGeo = new THREE.BoxGeometry(0.24, 0.62, 0.28)
  const kneeJointGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.28, 10)
  kneeJointGeo.rotateZ(Math.PI / 2)
  const lowerLegGeo = new THREE.BoxGeometry(0.22, 0.68, 0.26)
  const footGeo = new THREE.BoxGeometry(0.44, 0.16, 0.68)
  const toeGeo = new THREE.BoxGeometry(0.16, 0.14, 0.24)
  disposables.push(upperLegGeo, kneeJointGeo, lowerLegGeo, footGeo, toeGeo)

  const buildMechLeg = (offsetX: number) => {
    const hipPivot = new THREE.Group()
    hipPivot.position.set(offsetX, 1.16, 0)

    // Бедро наклонено назад
    const upperLeg = new THREE.Mesh(upperLegGeo, hullMat)
    upperLeg.position.set(0, -0.26, -0.14)
    upperLeg.rotation.x = 0.42
    hipPivot.add(upperLeg)

    // Обратный коленный шарнир
    const kneePivot = new THREE.Group()
    kneePivot.position.set(0, -0.52, -0.28)
    hipPivot.add(kneePivot)

    const kneeDrum = new THREE.Mesh(kneeJointGeo, jointMat)
    const lowerLeg = new THREE.Mesh(lowerLegGeo, darkArmorMat)
    lowerLeg.position.set(0, -0.3, 0.16)
    lowerLeg.rotation.x = -0.38

    // Широкая трёхпалая стопа
    const foot = new THREE.Mesh(footGeo, hullMat)
    foot.position.set(0, -0.56, 0.34)
    const toeL = new THREE.Mesh(toeGeo, darkArmorMat)
    toeL.position.set(-0.14, -0.57, 0.68)
    const toeR = new THREE.Mesh(toeGeo, darkArmorMat)
    toeR.position.set(0.14, -0.57, 0.68)

    kneePivot.add(kneeDrum, lowerLeg, foot, toeL, toeR)
    rig.add(hipPivot)
    return { hipPivot, kneePivot }
  }

  const leftLeg = buildMechLeg(-0.46)
  const rightLeg = buildMechLeg(0.46)

  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let walkPhase = 0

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
      const waypoints = entity.meta.scriptedWaypoints as Array<{ x: number; z: number }> | undefined
      const hasScriptedMove = Array.isArray(waypoints) && waypoints.length > 0

      // Плавный разворот корпуса ED-209: во время кат-сцены — по направлению шага, в бою — на игрока
      const player = world.getEntity('player')
      const lookTarget = hasScriptedMove ? waypoints[0] : player && player.isAlive.value ? player.pos : null
      if (lookTarget) {
        const dx = lookTarget.x - entity.pos.x
        const dz = lookTarget.z - entity.pos.z
        if (dx * dx + dz * dz > 0.01) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - root.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          root.rotation.y += diff * Math.min(1, dt * 6)
        }
      }

      const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      const isMoving =
        hasScriptedMove ||
        (dt > 0 && moved / dt > 0.12) ||
        entity.state.value === 'chase' ||
        entity.state.value === 'run'

      if (isMoving) {
        walkPhase += dt * 7.5
        const sL = Math.sin(walkPhase)
        const sR = Math.sin(walkPhase + Math.PI)

        leftLeg.hipPivot.rotation.x = sL * 0.36
        leftLeg.kneePivot.rotation.x = Math.max(0, -sL) * 0.35
        rightLeg.hipPivot.rotation.x = sR * 0.36
        rightLeg.kneePivot.rotation.x = Math.max(0, -sR) * 0.35

        // Тяжёлая поступь и покачивание купола ED-209
        bodyGroup.position.y = 1.55 + Math.abs(Math.cos(walkPhase)) * 0.08
        bodyGroup.rotation.z = sL * 0.06
        leftArm.rotation.x = sR * 0.12
        rightArm.rotation.x = sL * 0.12
      } else {
        leftLeg.hipPivot.rotation.x = 0
        leftLeg.kneePivot.rotation.x = 0
        rightLeg.hipPivot.rotation.x = 0
        rightLeg.kneePivot.rotation.x = 0
        bodyGroup.position.y = 1.55 + Math.sin(elapsed * 2.5) * 0.025
        bodyGroup.rotation.z = 0
        leftArm.rotation.x = Math.sin(elapsed * 3) * 0.04
        rightArm.rotation.x = -Math.sin(elapsed * 3) * 0.04
      }

      // Тревожное мерцание красного визора ED-209
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 10)
      visorMat.color.setHex(0xdc2626).multiplyScalar(pulse)
    },
  }
}

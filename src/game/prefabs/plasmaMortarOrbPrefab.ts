import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface ArtilleryLeg {
  hip: THREE.Group
  knee: THREE.Group
  side: -1 | 1
  baseYaw: number
  phase: number
}

export const buildPlasmaMortarOrbPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const armorMat = new THREE.MeshLambertMaterial({
    color: 0x1e2538,
    emissive: 0xd97706,
    emissiveIntensity: 0.14,
  })
  const darkChitinMat = new THREE.MeshLambertMaterial({
    color: 0x0f172a,
    emissive: 0x9a3412,
    emissiveIntensity: 0.1,
  })
  const plasmaGlowMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
  const coreRingMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })

  const disposables: Array<{ dispose: () => void }> = [
    armorMat,
    darkChitinMat,
    plasmaGlowMat,
    coreRingMat,
    eyeMat,
  ]

  // 1. Массивный сферический корпус с верхней плазменной мортирой и радиальными рёбрами
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.86, 0)
  rig.add(bodyGroup)

  const orbGeo = new THREE.SphereGeometry(0.68, 20, 16)
  const orb = new THREE.Mesh(orbGeo, armorMat)
  orb.scale.set(1.16, 0.82, 1.16)

  const beltGeo = new THREE.TorusGeometry(0.74, 0.065, 8, 24)
  beltGeo.rotateX(Math.PI / 2)
  const belt = new THREE.Mesh(beltGeo, coreRingMat)
  belt.position.y = 0.04

  // Верхняя плазменная мортира на вершине купола
  const turretBaseGeo = new THREE.CylinderGeometry(0.36, 0.46, 0.24, 14)
  const turretBase = new THREE.Mesh(turretBaseGeo, darkChitinMat)
  turretBase.position.y = 0.54

  const mortarTubeGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.56, 14, 1, true)
  const mortarTube = new THREE.Mesh(mortarTubeGeo, armorMat)
  mortarTube.position.set(0, 0.78, 0.06)
  mortarTube.rotation.x = 0.24

  const mortarCoreGeo = new THREE.SphereGeometry(0.19, 10, 10)
  const mortarCore = new THREE.Mesh(mortarCoreGeo, plasmaGlowMat)
  mortarCore.position.set(0, 0.88, 0.09)

  // 6 фасеточных глаз-дальномеров спереди (+Z)
  const eyeGeo = new THREE.SphereGeometry(0.065, 8, 8)
  for (const [ex, ey, ez] of [
    [-0.22, 0.14, 0.74],
    [0.22, 0.14, 0.74],
    [-0.4, 0.08, 0.64],
    [0.4, 0.08, 0.64],
    [-0.1, 0.24, 0.76],
    [0.1, 0.24, 0.76],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    bodyGroup.add(eye)
  }

  bodyGroup.add(orb, belt, turretBase, mortarTube, mortarCore)
  disposables.push(orbGeo, beltGeo, turretBaseGeo, mortarTubeGeo, mortarCoreGeo, eyeGeo)

  // 2. Восемь мощных опорных лап с коленными стабилизаторами
  const femurGeo = new THREE.CylinderGeometry(0.065, 0.09, 0.62, 8)
  femurGeo.translate(0, 0.31, 0)
  const tibiaGeo = new THREE.CylinderGeometry(0.035, 0.07, 0.76, 8)
  tibiaGeo.translate(0, -0.38, 0)
  const jointGeo = new THREE.SphereGeometry(0.085, 8, 8)
  disposables.push(femurGeo, tibiaGeo, jointGeo)

  const legs: ArtilleryLeg[] = []
  const legSpecs: Array<{ side: -1 | 1; yaw: number; zOff: number; phase: number }> = [
    { side: -1, yaw: 0.68, zOff: 0.42, phase: 0 },
    { side: 1, yaw: -0.68, zOff: 0.42, phase: Math.PI },
    { side: -1, yaw: 0.24, zOff: 0.14, phase: Math.PI },
    { side: 1, yaw: -0.24, zOff: 0.14, phase: 0 },
    { side: -1, yaw: -0.24, zOff: -0.14, phase: 0 },
    { side: 1, yaw: 0.24, zOff: -0.14, phase: Math.PI },
    { side: -1, yaw: -0.68, zOff: -0.42, phase: Math.PI },
    { side: 1, yaw: 0.68, zOff: -0.42, phase: 0 },
  ]

  for (const spec of legSpecs) {
    const hip = new THREE.Group()
    hip.position.set(spec.side * 0.52, 0.74, spec.zOff)
    hip.rotation.y = spec.yaw

    const femur = new THREE.Mesh(femurGeo, armorMat)
    femur.rotation.z = -spec.side * 0.88

    const knee = new THREE.Group()
    knee.position.set(spec.side * 0.48, 0.38, 0)
    knee.rotation.z = spec.side * 0.22

    const cap = new THREE.Mesh(jointGeo, plasmaGlowMat)
    const tibia = new THREE.Mesh(tibiaGeo, darkChitinMat)
    knee.add(cap, tibia)

    hip.add(femur, knee)
    rig.add(hip)
    legs.push({ hip, knee, side: spec.side, baseYaw: spec.yaw, phase: spec.phase })
  }

  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let stridePhase = 0

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        hitFlashTimer = 0.09
      }
      prevHp = hp
    }),
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      if (!entity.isAlive.value) return

      if (hitFlashTimer > 0) {
        hitFlashTimer = Math.max(0, hitFlashTimer - dt)
        armorMat.emissiveIntensity = 0.14 + (hitFlashTimer / 0.09) * 0.85
      } else {
        armorMat.emissiveIntensity = 0.14
      }

      const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      const isFiring = shotAgeMs >= 0 && 260 > shotAgeMs
      mortarCore.scale.setScalar(isFiring ? 1.55 : 1.0 + Math.sin(elapsed * 5.2) * 0.12)

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (dx * dx + dz * dz > 0.01) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - rig.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          rig.rotation.y += diff * Math.min(1, dt * 5.5)
        }
      }

      const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      const isMoving = moved > 0.004 || entity.state.value === 'chase'

      // При выстреле корпус приседает, а лапы широко упираются в пол для гашения отдачи мортиры
      const braceDrop = isFiring ? -0.18 : 0
      if (isMoving && !isFiring) {
        stridePhase += dt * 13
        for (const leg of legs) {
          const theta = stridePhase + leg.phase
          const lift = Math.max(0, Math.cos(theta))
          leg.hip.rotation.y = leg.baseYaw + Math.sin(theta) * 0.32
          leg.hip.position.y = 0.74 + lift * 0.15
          leg.knee.rotation.z = leg.side * (0.22 - lift * 0.26)
        }
        bodyGroup.position.y = 0.86 + Math.abs(Math.sin(stridePhase)) * 0.06
      } else {
        for (const leg of legs) {
          leg.hip.rotation.y = leg.baseYaw
          leg.hip.position.y = 0.74 + braceDrop * 0.6
          leg.knee.rotation.z = leg.side * (isFiring ? 0.42 : 0.22)
        }
        bodyGroup.position.y = 0.86 + braceDrop + Math.sin(elapsed * 3.0) * 0.03
      }
    },
  }
}

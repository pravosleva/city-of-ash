import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface OrbLeg {
  hip: THREE.Group
  knee: THREE.Group
  side: -1 | 1
  phase: number
}

export const buildBioEnforcerPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const shellMat = new THREE.MeshLambertMaterial({
    color: 0x1e291b,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.16,
  })
  const domeMat = new THREE.MeshLambertMaterial({
    color: 0x365314,
    emissive: 0x84cc16,
    emissiveIntensity: 0.35,
  })
  const acidMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const limbMat = new THREE.MeshLambertMaterial({ color: 0x111812 })
  const muzzleMat = new THREE.MeshBasicMaterial({
    color: 0xbef264,
    transparent: true,
    opacity: 0.92,
  })

  const disposables: Array<{ dispose: () => void }> = [
    shellMat,
    domeMat,
    acidMat,
    eyeMat,
    limbMat,
    muzzleMat,
  ]

  // 1. Округлый сферический корпус-панцирь со светящимся кислотным куполом
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.72, 0)
  rig.add(bodyGroup)

  const mainSphereGeo = new THREE.SphereGeometry(0.56, 18, 14)
  const mainSphere = new THREE.Mesh(mainSphereGeo, shellMat)
  mainSphere.scale.set(1.12, 0.86, 1.18)

  const topDomeGeo = new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)
  const topDome = new THREE.Mesh(topDomeGeo, domeMat)
  topDome.position.set(0, 0.24, -0.06)

  // Пульсирующие кислотные железы по кругу панциря
  const glandGeo = new THREE.SphereGeometry(0.12, 10, 10)
  const glands: THREE.Mesh[] = []
  for (let i = 0; 6 > i; i++) {
    const ang = (i * Math.PI * 2) / 6 + 0.4
    const gland = new THREE.Mesh(glandGeo, acidMat)
    gland.position.set(Math.sin(ang) * 0.52, 0.14, Math.cos(ang) * 0.54)
    bodyGroup.add(gland)
    glands.push(gland)
  }

  // Кластер из 5 фасеточных глаз и сдвоенное кислотное сопло спереди (+Z)
  const eyeGeo = new THREE.SphereGeometry(0.065, 8, 8)
  for (const [ex, ey, ez, sc] of [
    [-0.18, 0.08, 0.6, 1.1],
    [0.18, 0.08, 0.6, 1.1],
    [-0.32, 0.02, 0.52, 0.85],
    [0.32, 0.02, 0.52, 0.85],
    [0, 0.16, 0.62, 0.9],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    eye.scale.setScalar(sc)
    bodyGroup.add(eye)
  }

  const nozzleGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.28, 10)
  nozzleGeo.rotateX(Math.PI / 2)
  const nozzleL = new THREE.Mesh(nozzleGeo, limbMat)
  nozzleL.position.set(-0.14, -0.1, 0.66)
  const nozzleR = new THREE.Mesh(nozzleGeo, limbMat)
  nozzleR.position.set(0.14, -0.1, 0.66)

  const flashGeo = new THREE.SphereGeometry(0.18, 8, 8)
  const flash = new THREE.Mesh(flashGeo, muzzleMat)
  flash.position.set(0, -0.1, 0.88)
  flash.visible = false

  bodyGroup.add(mainSphere, topDome, nozzleL, nozzleR, flash)
  disposables.push(mainSphereGeo, topDomeGeo, glandGeo, eyeGeo, nozzleGeo, flashGeo)

  // 2. Шесть суставчатых паучьих лап (бедро вверх-вбок + голень вниз с острым когтем)
  const femurGeo = new THREE.CylinderGeometry(0.05, 0.075, 0.56, 8)
  femurGeo.translate(0, 0.28, 0)
  const tibiaGeo = new THREE.CylinderGeometry(0.025, 0.055, 0.68, 8)
  tibiaGeo.translate(0, -0.34, 0)
  const jointGeo = new THREE.SphereGeometry(0.065, 8, 8)
  disposables.push(femurGeo, tibiaGeo, jointGeo)

  const legs: OrbLeg[] = []
  const legDefs: Array<{ side: -1 | 1; yaw: number; phase: number }> = [
    { side: -1, yaw: 0.55, phase: 0 },
    { side: 1, yaw: -0.55, phase: Math.PI },
    { side: -1, yaw: 0.0, phase: Math.PI },
    { side: 1, yaw: 0.0, phase: 0 },
    { side: -1, yaw: -0.55, phase: 0 },
    { side: 1, yaw: 0.55, phase: Math.PI },
  ]

  for (const def of legDefs) {
    const hip = new THREE.Group()
    hip.position.set(def.side * 0.42, 0.62, Math.sin(def.yaw) * 0.42)
    hip.rotation.y = def.yaw

    const femur = new THREE.Mesh(femurGeo, shellMat)
    femur.rotation.z = -def.side * 0.88

    const knee = new THREE.Group()
    knee.position.set(def.side * 0.43, 0.35, 0)
    knee.rotation.z = def.side * 0.24

    const kneeCap = new THREE.Mesh(jointGeo, acidMat)
    const tibia = new THREE.Mesh(tibiaGeo, limbMat)
    knee.add(kneeCap, tibia)

    hip.add(femur, knee)
    rig.add(hip)
    legs.push({ hip, knee, side: def.side, phase: def.phase })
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
        shellMat.emissiveIntensity = 0.16 + (hitFlashTimer / 0.09) * 0.85
      } else {
        shellMat.emissiveIntensity = 0.16
      }

      const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      const isFiring = shotAgeMs >= 0 && 140 > shotAgeMs
      flash.visible = isFiring

      for (let i = 0; glands.length > i; i++) {
        glands[i].scale.setScalar(0.9 + Math.sin(elapsed * 5.5 + i) * 0.16)
      }

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (dx * dx + dz * dz > 0.01) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - rig.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          rig.rotation.y += diff * Math.min(1, dt * 7.5)
        }
      }

      const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      const isMoving = moved > 0.004 || entity.state.value === 'chase'

      const recoilDrop = isFiring ? -0.1 : 0
      if (isMoving) {
        stridePhase += dt * 15
        for (const leg of legs) {
          const theta = stridePhase + leg.phase
          const lift = Math.max(0, Math.cos(theta))
          leg.hip.rotation.y += (Math.sin(theta) * 0.34 - (leg.hip.rotation.y - (leg.hip.userData.baseYaw ?? leg.hip.rotation.y))) * 0.5
          leg.hip.position.y = 0.62 + lift * 0.14
          leg.knee.rotation.z = leg.side * (0.24 - lift * 0.28)
        }
        bodyGroup.position.y = 0.72 + Math.abs(Math.sin(stridePhase)) * 0.06 + recoilDrop
        bodyGroup.rotation.z = Math.sin(stridePhase) * 0.06
      } else {
        for (const leg of legs) {
          leg.hip.position.y = 0.62
          leg.knee.rotation.z = leg.side * 0.24
        }
        bodyGroup.position.y = 0.72 + Math.sin(elapsed * 3.8) * 0.03 + recoilDrop
        bodyGroup.rotation.z = 0
      }
    },
  }
}


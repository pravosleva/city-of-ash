import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface CryoLeg {
  hip: THREE.Group
  knee: THREE.Group
  side: -1 | 1
  baseYaw: number
  phase: number
}

export const buildCryoJuggernautPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const hullMat = new THREE.MeshLambertMaterial({
    color: 0x0f253d,
    emissive: 0x0284c7,
    emissiveIntensity: 0.16,
  })
  const armorMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    emissive: 0x38bdf8,
    emissiveIntensity: 0,
  })
  const iceMat = new THREE.MeshLambertMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.48,
  })
  const coreGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  const muzzleMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.94,
  })

  const disposables: Array<{ dispose: () => void }> = [
    hullMat,
    armorMat,
    iceMat,
    coreGlowMat,
    eyeMat,
    muzzleMat,
  ]

  // 1. Массивное сферическое тело с ледяными кристаллами, крио-турбинами и спаренным крио-излучателем
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.88, 0)
  rig.add(bodyGroup)

  const mainOrbGeo = new THREE.SphereGeometry(0.72, 20, 16)
  const mainOrb = new THREE.Mesh(mainOrbGeo, hullMat)
  mainOrb.scale.set(1.15, 0.84, 1.24)

  const shellCapGeo = new THREE.SphereGeometry(0.68, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)
  const shellCap = new THREE.Mesh(shellCapGeo, armorMat)
  shellCap.position.set(0, 0.14, -0.05)

  // Вращающееся светящееся крио-ядро на вершине купола
  const ringGeo = new THREE.TorusGeometry(0.42, 0.05, 8, 22)
  ringGeo.rotateX(Math.PI / 2)
  const cryoRing = new THREE.Mesh(ringGeo, coreGlowMat)
  cryoRing.position.set(0, 0.56, -0.05)

  // Ледяные кристаллы-шипы на спине сфероида
  const crystalGeo = new THREE.ConeGeometry(0.14, 0.62, 5)
  for (const [cx, cy, cz, rx, rz, sc] of [
    [-0.36, 0.54, -0.18, -0.25, 0.38, 1.1],
    [0.36, 0.54, -0.18, -0.25, -0.38, 1.1],
    [-0.44, 0.44, 0.22, 0.2, 0.48, 0.9],
    [0.44, 0.44, 0.22, 0.2, -0.48, 0.9],
    [0, 0.62, -0.46, -0.55, 0, 1.25],
  ] as const) {
    const cr = new THREE.Mesh(crystalGeo, iceMat)
    cr.position.set(cx, cy, cz)
    cr.rotation.set(rx, 0, rz)
    cr.scale.setScalar(sc)
    bodyGroup.add(cr)
  }

  // Светящиеся крио-глаза и спаренная крио-пушка спереди (+Z)
  const eyeGeo = new THREE.SphereGeometry(0.08, 8, 8)
  for (const [ex, ey, ez] of [
    [-0.24, 0.08, 0.78],
    [0.24, 0.08, 0.78],
    [0, 0.16, 0.8],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    bodyGroup.add(eye)
  }

  const cannonPodGeo = new THREE.BoxGeometry(0.22, 0.22, 0.65)
  const barrelGeo = new THREE.CylinderGeometry(0.05, 0.065, 0.36, 10)
  barrelGeo.rotateX(Math.PI / 2)
  const flashGeo = new THREE.SphereGeometry(0.22, 8, 8)

  const leftGun = new THREE.Mesh(cannonPodGeo, armorMat)
  leftGun.position.set(-0.34, -0.12, 0.74)
  const leftBarrel = new THREE.Mesh(barrelGeo, coreGlowMat)
  leftBarrel.position.set(-0.34, -0.12, 1.15)

  const rightGun = new THREE.Mesh(cannonPodGeo, armorMat)
  rightGun.position.set(0.34, -0.12, 0.74)
  const rightBarrel = new THREE.Mesh(barrelGeo, coreGlowMat)
  rightBarrel.position.set(0.34, -0.12, 1.15)

  const flashL = new THREE.Mesh(flashGeo, muzzleMat)
  flashL.position.set(-0.34, -0.12, 1.42)
  flashL.visible = false
  const flashR = new THREE.Mesh(flashGeo, muzzleMat)
  flashR.position.set(0.34, -0.12, 1.42)
  flashR.visible = false

  bodyGroup.add(
    mainOrb,
    shellCap,
    cryoRing,
    leftGun,
    leftBarrel,
    rightGun,
    rightBarrel,
    flashL,
    flashR
  )
  disposables.push(
    mainOrbGeo,
    shellCapGeo,
    ringGeo,
    crystalGeo,
    eyeGeo,
    cannonPodGeo,
    barrelGeo,
    flashGeo
  )

  // 2. Восемь тяжёлых многосуставных крио-лап по периметру сферического корпуса
  const femurGeo = new THREE.CylinderGeometry(0.075, 0.1, 0.66, 8)
  femurGeo.translate(0, 0.33, 0)
  const tibiaGeo = new THREE.CylinderGeometry(0.04, 0.08, 0.82, 8)
  tibiaGeo.translate(0, -0.41, 0)
  const kneeCrystalGeo = new THREE.OctahedronGeometry(0.095, 0)
  disposables.push(femurGeo, tibiaGeo, kneeCrystalGeo)

  const legs: CryoLeg[] = []
  const legConfigs: Array<{ side: -1 | 1; yaw: number; zOff: number; phase: number }> = [
    { side: -1, yaw: 0.65, zOff: 0.44, phase: 0 },
    { side: 1, yaw: -0.65, zOff: 0.44, phase: Math.PI },
    { side: -1, yaw: 0.22, zOff: 0.15, phase: Math.PI },
    { side: 1, yaw: -0.22, zOff: 0.15, phase: 0 },
    { side: -1, yaw: -0.22, zOff: -0.15, phase: 0 },
    { side: 1, yaw: 0.22, zOff: -0.15, phase: Math.PI },
    { side: -1, yaw: -0.65, zOff: -0.44, phase: Math.PI },
    { side: 1, yaw: 0.65, zOff: -0.44, phase: 0 },
  ]

  for (const cfg of legConfigs) {
    const hip = new THREE.Group()
    hip.position.set(cfg.side * 0.56, 0.76, cfg.zOff)
    hip.rotation.y = cfg.yaw

    const femur = new THREE.Mesh(femurGeo, armorMat)
    femur.rotation.z = -cfg.side * 0.86

    const knee = new THREE.Group()
    knee.position.set(cfg.side * 0.5, 0.42, 0)
    knee.rotation.z = cfg.side * 0.22

    const kneeCap = new THREE.Mesh(kneeCrystalGeo, iceMat)
    const tibia = new THREE.Mesh(tibiaGeo, hullMat)
    knee.add(kneeCap, tibia)

    hip.add(femur, knee)
    rig.add(hip)
    legs.push({ hip, knee, side: cfg.side, baseYaw: cfg.yaw, phase: cfg.phase })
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
        armorMat.emissiveIntensity = (hitFlashTimer / 0.09) * 0.9
      } else {
        armorMat.emissiveIntensity = 0
      }

      cryoRing.rotation.y = elapsed * 2.6

      const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      const isFiring = shotAgeMs >= 0 && 140 > shotAgeMs
      flashL.visible = isFiring
      flashR.visible = isFiring

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (dx * dx + dz * dz > 0.01) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - rig.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          rig.rotation.y += diff * Math.min(1, dt * 6)
        }
      }

      const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      const isMoving = moved > 0.004 || entity.state.value === 'chase'

      const recoilDrop = isFiring ? -0.11 : 0
      if (isMoving) {
        stridePhase += dt * 13
        for (const leg of legs) {
          const theta = stridePhase + leg.phase
          const lift = Math.max(0, Math.cos(theta))
          leg.hip.rotation.y = leg.baseYaw + Math.sin(theta) * 0.32
          leg.hip.position.y = 0.76 + lift * 0.16
          leg.knee.rotation.z = leg.side * (0.22 - lift * 0.26)
        }
        bodyGroup.position.y = 0.88 + Math.abs(Math.sin(stridePhase)) * 0.07 + recoilDrop
        bodyGroup.rotation.x = Math.sin(stridePhase * 2) * 0.04
      } else {
        for (const leg of legs) {
          leg.hip.rotation.y = leg.baseYaw
          leg.hip.position.y = 0.76
          leg.knee.rotation.z = leg.side * 0.22
        }
        bodyGroup.position.y = 0.88 + Math.sin(elapsed * 2.8) * 0.035 + recoilDrop
        bodyGroup.rotation.x = 0
      }
    },
  }
}


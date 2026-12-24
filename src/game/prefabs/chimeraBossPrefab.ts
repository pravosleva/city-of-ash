import * as THREE from 'three'
import { WorldService } from '~/engine/core/WorldService'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

interface FlameParticle {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildChimeraBossPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const chitinMat = new THREE.MeshLambertMaterial({
    color: entity.color || 0x4c1d95,
    emissive: 0xef4444,
    emissiveIntensity: 0,
  })
  const fleshMat = new THREE.MeshLambertMaterial({ color: 0x881337 })
  const tankGlassMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.36,
  })
  const coreFireMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const clawMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })

  const disposables: Array<{ dispose: () => void }> = [
    chitinMat,
    fleshMat,
    tankGlassMat,
    coreFireMat,
    eyeMat,
    clawMat,
  ]

  // 1. Четыре мощные паучьи хитиновые лапы
  const upperLegGeo = new THREE.BoxGeometry(0.32, 1.35, 0.34)
  const lowerLegGeo = new THREE.BoxGeometry(0.24, 1.45, 0.26)
  disposables.push(upperLegGeo, lowerLegGeo)

  const legPivots: THREE.Group[] = []
  const legAngles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.25, -Math.PI * 0.75]
  for (let i = 0; 4 > i; i++) {
    const pivot = new THREE.Group()
    pivot.position.set(Math.cos(legAngles[i]) * 0.9, 1.3, Math.sin(legAngles[i]) * 0.9)
    pivot.rotation.y = -legAngles[i]

    const upper = new THREE.Mesh(upperLegGeo, chitinMat)
    upper.position.set(0.45, 0.15, 0)
    upper.rotation.z = -0.65

    const lower = new THREE.Mesh(lowerLegGeo, clawMat)
    lower.position.set(0.95, -0.62, 0)
    lower.rotation.z = 0.22

    pivot.add(upper, lower)
    bodyGroup.add(pivot)
    legPivots.push(pivot)
  }

  // 2. Огромный биомеханический торс с прозрачным термоядерным инкубатором в груди
  const abdomenGeo = new THREE.DodecahedronGeometry(1.15, 1)
  const chestGeo = new THREE.BoxGeometry(1.85, 1.55, 1.35)
  const tankGeo = new THREE.CylinderGeometry(0.58, 0.58, 1.25, 16)
  const coreGeo = new THREE.OctahedronGeometry(0.42, 1)
  disposables.push(abdomenGeo, chestGeo, tankGeo, coreGeo)

  const abdomen = new THREE.Mesh(abdomenGeo, fleshMat)
  abdomen.position.set(0, 1.65, -0.55)

  const chest = new THREE.Mesh(chestGeo, chitinMat)
  chest.position.set(0, 2.25, 0.15)

  const reactorTank = new THREE.Mesh(tankGeo, tankGlassMat)
  reactorTank.position.set(0, 2.25, 0.68)

  const fireCore = new THREE.Mesh(coreGeo, coreFireMat)
  fireCore.position.set(0, 2.25, 0.68)

  bodyGroup.add(abdomen, chest, reactorTank, fireCore)

  // 3. Хитиновая голова с тремя светящимися глазами и роговыми гребнями
  const headGeo = new THREE.BoxGeometry(1.05, 0.72, 0.95)
  const hornGeo = new THREE.ConeGeometry(0.18, 0.85, 6)
  hornGeo.rotateX(0.45)
  const eyeGeo = new THREE.SphereGeometry(0.11, 8, 8)
  disposables.push(headGeo, hornGeo, eyeGeo)

  const head = new THREE.Mesh(headGeo, chitinMat)
  head.position.set(0, 3.22, 0.42)

  const hornL = new THREE.Mesh(hornGeo, fleshMat)
  hornL.position.set(-0.42, 3.68, 0.25)
  const hornR = new THREE.Mesh(hornGeo, fleshMat)
  hornR.position.set(0.42, 3.68, 0.25)

  for (const [ex, ey] of [
    [-0.26, 3.26],
    [0, 3.36],
    [0.26, 3.26],
  ]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, 0.9)
    bodyGroup.add(eye)
  }
  bodyGroup.add(head, hornL, hornR)

  // 4. Две массивные руки-огнемёты с соплами (вдоль +Z)
  const armGeo = new THREE.BoxGeometry(0.46, 1.25, 0.48)
  const nozzleGeo = new THREE.CylinderGeometry(0.24, 0.3, 1.15, 12)
  nozzleGeo.rotateX(Math.PI / 2)
  disposables.push(armGeo, nozzleGeo)

  const leftArmGroup = new THREE.Group()
  leftArmGroup.position.set(-1.25, 2.35, 0.25)
  const leftArm = new THREE.Mesh(armGeo, fleshMat)
  leftArm.position.y = -0.45
  const leftNozzle = new THREE.Mesh(nozzleGeo, clawMat)
  leftNozzle.position.set(0, -0.85, 0.55)
  leftArmGroup.add(leftArm, leftNozzle)

  const rightArmGroup = new THREE.Group()
  rightArmGroup.position.set(1.25, 2.35, 0.25)
  const rightArm = new THREE.Mesh(armGeo, fleshMat)
  rightArm.position.y = -0.45
  const rightNozzle = new THREE.Mesh(nozzleGeo, clawMat)
  rightNozzle.position.set(0, -0.85, 0.55)
  rightArmGroup.add(rightArm, rightNozzle)

  bodyGroup.add(leftArmGroup, rightArmGroup)

  // 5. Пылающая огненная аура вокруг босса и пул языков пламени
  const auraRadius = Number(entity.meta.auraRadius ?? 4.6)
  const auraGeo = new THREE.RingGeometry(auraRadius - 0.22, auraRadius, 48)
  auraGeo.rotateX(-Math.PI / 2)
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  })
  const innerFlameGeo = new THREE.RingGeometry(0.85, 1.0, 40)
  innerFlameGeo.rotateX(-Math.PI / 2)
  const innerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  })
  disposables.push(auraGeo, auraMat, innerFlameGeo, innerFlameMat)

  const auraRing = new THREE.Mesh(auraGeo, auraMat)
  auraRing.position.y = 0.03
  const pulseRing = new THREE.Mesh(innerFlameGeo, innerFlameMat)
  pulseRing.position.y = 0.035
  root.add(auraRing, pulseRing)

  const FLAME_POOL = 28
  const flameGeo = new THREE.DodecahedronGeometry(0.24, 0)
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
  disposables.push(flameGeo, flameMat)

  const flames: FlameParticle[] = []
  for (let i = 0; FLAME_POOL > i; i++) {
    const mesh = new THREE.Mesh(flameGeo, flameMat)
    mesh.visible = false
    root.add(mesh)
    flames.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65 })
  }

  let flameCursor = 0
  let flameEmitTimer = 0
  let prevHp = entity.hp.value
  let hitFlashTimer = 0
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let walkCycle = 0

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        hitFlashTimer = 0.09
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value
      root.visible = active && alive
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      for (const f of flames) {
        if (!f.active) continue
        f.life += dt
        if (f.life >= f.maxLife) {
          f.active = false
          f.mesh.visible = false
          continue
        }
        f.mesh.position.x += f.vx * dt
        f.mesh.position.y += f.vy * dt
        f.mesh.position.z += f.vz * dt
        f.mesh.scale.setScalar(Math.max(0.1, 1 - f.life / f.maxLife))
      }

      if (!entity.isAlive.value) return

      if (hitFlashTimer > 0) {
        hitFlashTimer = Math.max(0, hitFlashTimer - dt)
        chitinMat.emissiveIntensity = (hitFlashTimer / 0.09) * 0.85
      } else {
        chitinMat.emissiveIntensity = 0
      }

      // Вращение термоядерного ядра в груди и пульсация огненной ауры
      fireCore.rotation.y += dt * 3.5
      fireCore.rotation.x += dt * 2.1
      const pulsePhase = (elapsed % 0.85) / 0.85
      pulseRing.scale.setScalar(Math.max(0.4, pulsePhase * auraRadius))
      innerFlameMat.opacity = (1 - pulsePhase) * 0.65

      // Постоянные языки огня из огнемётов и огненного кольца
      flameEmitTimer += dt
      if (flameEmitTimer >= 0.045) {
        flameEmitTimer = 0
        const f = flames[flameCursor]
        flameCursor = (flameCursor + 1) % FLAME_POOL
        const ang = Math.random() * Math.PI * 2
        const r = Math.random() * auraRadius * 0.85
        f.active = true
        f.life = 0
        f.maxLife = 0.55
        f.mesh.visible = true
        f.mesh.position.set(Math.cos(ang) * r, 0.25, Math.sin(ang) * r)
        f.vx = Math.cos(ang) * 0.8
        f.vy = 2.4 + Math.random() * 1.8
        f.vz = Math.sin(ang) * 0.8
      }

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        const dist = Math.hypot(dx, dz)
        if (dist > 0.1 && 35 >= dist) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - bodyGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          bodyGroup.rotation.y += diff * Math.min(1, dt * 4.5)
        }
      }

      // Поступь четырёх паучьих лап при движении
      const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      if (moved > 0.0015) {
        walkCycle += dt * 9
        for (let i = 0; 4 > i; i++) {
          const sign = i % 2 === 0 ? 1 : -1
          legPivots[i].rotation.z = Math.sin(walkCycle) * 0.25 * sign
        }
        bodyGroup.position.y = Math.abs(Math.sin(walkCycle)) * 0.08
      } else {
        bodyGroup.position.y = Math.sin(elapsed * 3) * 0.03
      }
    },
  }
}

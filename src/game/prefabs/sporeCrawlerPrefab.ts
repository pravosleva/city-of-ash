import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface AcidDropState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildSporeCrawlerPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const chitinMat = new THREE.MeshLambertMaterial({
    color: 0x162419,
    emissive: 0x365314,
    emissiveIntensity: 0.14,
  })
  const plateMat = new THREE.MeshLambertMaterial({
    color: 0x293824,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.1,
  })
  const sacMat = new THREE.MeshLambertMaterial({
    color: 0x84cc16,
    emissive: 0x65a30d,
    emissiveIntensity: 0.55,
  })
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xbef264 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const clawMat = new THREE.MeshLambertMaterial({ color: 0xd9f99d })

  const disposables: Array<{ dispose: () => void }> = [
    chitinMat,
    plateMat,
    sacMat,
    glowMat,
    eyeMat,
    clawMat,
  ]

  // 1. Сегментированный хитиновый корпус, кислотное брюшко и жвалы-клешни
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.52, 0)
  rig.add(bodyGroup)

  const thoraxGeo = new THREE.BoxGeometry(0.62, 0.34, 0.78)
  const thorax = new THREE.Mesh(thoraxGeo, chitinMat)

  const dorsalPlateGeo = new THREE.BoxGeometry(0.54, 0.14, 0.68)
  const dorsalPlate = new THREE.Mesh(dorsalPlateGeo, plateMat)
  dorsalPlate.position.set(0, 0.21, -0.02)

  // Пульсирующее споровое брюшко сзади (-Z)
  const abdomenGeo = new THREE.SphereGeometry(0.36, 12, 10)
  const abdomen = new THREE.Mesh(abdomenGeo, sacMat)
  abdomen.scale.set(0.95, 0.85, 1.35)
  abdomen.position.set(0, 0.08, -0.62)

  // Светящиеся споровые иглы на спине
  const spineGeo = new THREE.ConeGeometry(0.055, 0.32, 6)
  for (const [sx, sy, sz, rx] of [
    [-0.18, 0.36, 0.12, -0.25],
    [0.18, 0.36, 0.12, -0.25],
    [-0.2, 0.38, -0.22, -0.45],
    [0.2, 0.38, -0.22, -0.45],
    [0, 0.42, -0.52, -0.65],
  ] as const) {
    const spine = new THREE.Mesh(spineGeo, glowMat)
    spine.position.set(sx, sy, sz)
    spine.rotation.x = rx
    bodyGroup.add(spine)
  }

  // Голова с 4 фасеточными глазами и передними жвалами-клешнями (+Z)
  const headGeo = new THREE.BoxGeometry(0.44, 0.26, 0.34)
  const head = new THREE.Mesh(headGeo, chitinMat)
  head.position.set(0, -0.02, 0.48)

  const eyeGeo = new THREE.SphereGeometry(0.055, 8, 8)
  for (const [ex, ey, ez] of [
    [-0.13, 0.04, 0.64],
    [0.13, 0.04, 0.64],
    [-0.2, -0.02, 0.56],
    [0.2, -0.02, 0.56],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(ex, ey, ez)
    bodyGroup.add(eye)
  }

  const mandibleGeo = new THREE.ConeGeometry(0.05, 0.34, 6)
  mandibleGeo.rotateX(Math.PI * 0.5)
  const leftMandible = new THREE.Mesh(mandibleGeo, clawMat)
  leftMandible.position.set(-0.14, -0.08, 0.74)
  leftMandible.rotation.y = 0.28

  const rightMandible = new THREE.Mesh(mandibleGeo, clawMat)
  rightMandible.position.set(0.14, -0.08, 0.74)
  rightMandible.rotation.y = -0.28

  bodyGroup.add(thorax, dorsalPlate, abdomen, head, leftMandible, rightMandible)
  disposables.push(thoraxGeo, dorsalPlateGeo, abdomenGeo, spineGeo, headGeo, eyeGeo, mandibleGeo)

  // 2. Шесть двусуставных инсектоидных лап с быстрой переборкой
  const upperLegGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.44, 7)
  upperLegGeo.translate(0, 0.22, 0)
  const lowerLegGeo = new THREE.CylinderGeometry(0.025, 0.045, 0.52, 7)
  lowerLegGeo.translate(0, -0.26, 0)
  disposables.push(upperLegGeo, lowerLegGeo)

  interface CrawlerLeg {
    hip: THREE.Group
    knee: THREE.Group
    side: -1 | 1
    zOffset: number
    phase: number
  }

  const legs: CrawlerLeg[] = []
  const legSpecs: Array<{ side: -1 | 1; z: number; phase: number }> = [
    { side: -1, z: 0.26, phase: 0 },
    { side: 1, z: 0.26, phase: Math.PI },
    { side: -1, z: 0.0, phase: Math.PI },
    { side: 1, z: 0.0, phase: 0 },
    { side: -1, z: -0.26, phase: 0 },
    { side: 1, z: -0.26, phase: Math.PI },
  ]

  for (const spec of legSpecs) {
    const hip = new THREE.Group()
    hip.position.set(spec.side * 0.28, 0.46, spec.z)

    const upper = new THREE.Mesh(upperLegGeo, plateMat)
    upper.rotation.z = -spec.side * 0.85

    const knee = new THREE.Group()
    knee.position.set(spec.side * 0.34, 0.28, 0)
    knee.rotation.z = spec.side * 0.32

    const lower = new THREE.Mesh(lowerLegGeo, chitinMat)
    knee.add(lower)
    hip.add(upper, knee)
    rig.add(hip)

    legs.push({ hip, knee, side: spec.side, zOffset: spec.z, phase: spec.phase })
  }

  // 3. Мировой пул кислотных капель при попадании и гибели
  const DROP_POOL_SIZE = 20
  const dropGeo = new THREE.SphereGeometry(0.06, 6, 6)
  disposables.push(dropGeo)

  const drops: AcidDropState[] = []
  for (let i = 0; DROP_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(dropGeo, i % 2 === 0 ? glowMat : sacMat)
    mesh.visible = false
    root.add(mesh)
    drops.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55 })
  }

  let dropCursor = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let stridePhase = 0

  const spawnBurst = (count: number, power: number) => {
    const dirX = entity.lastHitDir.x
    const dirZ = entity.lastHitDir.z
    const host = root.parent ?? root
    const isWorldHost = host !== root

    for (let i = 0; count > i; i++) {
      const slot = drops[dropCursor]
      dropCursor = (dropCursor + 1) % DROP_POOL_SIZE
      if (slot.mesh.parent !== host) host.add(slot.mesh)

      slot.active = true
      slot.life = 0
      slot.maxLife = 0.35 + Math.random() * 0.25
      slot.mesh.visible = true
      slot.mesh.position.set(
        (isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.4,
        (isWorldHost ? entity.pos.y : 0) + 0.5 + Math.random() * 0.3,
        (isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.4
      )
      const spread = (Math.random() - 0.5) * 2.2
      slot.vx = (dirX + -dirZ * spread) * (power * (0.7 + Math.random() * 0.8))
      slot.vz = (dirZ + dirX * spread) * (power * (0.7 + Math.random() * 0.8))
      slot.vy = 2.0 + Math.random() * (power * 0.9)
    }
  }

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        hitFlashTimer = 0.09
        spawnBurst(0 >= hp ? 18 : 6, 0 >= hp ? 5.6 : 3.4)
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value
      if (alive && hasDied) {
        hasDied = false
        rig.position.y = 0 // exp
        for (const d of drops) {
          d.active = false
          d.mesh.visible = false
        }
      }
      if (!alive && !hasDied && active) hasDied = true
      rig.visible = alive
      root.visible = active && (alive || drops.some((d) => d.active))
    }),
    () => {
      for (const d of drops) d.mesh.parent?.remove(d.mesh)
      for (const item of disposables) item.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      for (const d of drops) {
        if (!d.active) continue
        d.life += dt
        if (d.life >= d.maxLife) {
          d.active = false
          d.mesh.visible = false
          continue
        }
        d.vy -= 14 * dt
        d.mesh.position.x += d.vx * dt
        d.mesh.position.y += d.vy * dt
        d.mesh.position.z += d.vz * dt

        const isWorldDrop = d.mesh.parent !== root
        const wx = isWorldDrop ? d.mesh.position.x : entity.pos.x + d.mesh.position.x
        const wz = isWorldDrop ? d.mesh.position.z : entity.pos.z + d.mesh.position.z
        const gy = world.getElevationAt(wx, wz)
        const fy = isWorldDrop ? gy + 0.03 : gy - entity.pos.y + 0.03
        if (fy >= d.mesh.position.y) {
          d.mesh.position.y = fy
          d.vy = Math.abs(d.vy) * 0.3
          d.vx *= 0.6
          d.vz *= 0.6
        }
        d.mesh.scale.setScalar(Math.max(0.2, 1 - d.life / d.maxLife))
      }

      if (!entity.isAlive.value) return

      if (hitFlashTimer > 0) {
        hitFlashTimer = Math.max(0, hitFlashTimer - dt)
        chitinMat.emissiveIntensity = 0.14 + (hitFlashTimer / 0.09) * 0.85
      } else {
        chitinMat.emissiveIntensity = 0.14
      }

      abdomen.scale.set(
        0.95 + Math.sin(elapsed * 6) * 0.08,
        0.85 + Math.cos(elapsed * 6) * 0.08,
        1.35 + Math.sin(elapsed * 6) * 0.1
      )
      leftMandible.rotation.y = 0.24 + Math.sin(elapsed * 9) * 0.16
      rightMandible.rotation.y = -0.24 - Math.sin(elapsed * 9) * 0.16

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (dx * dx + dz * dz > 0.01) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - rig.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          rig.rotation.y += diff * Math.min(1, dt * 8)
        }
      }

      const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      const isMoving = moved > 0.004 || entity.state.value === 'chase'

      if (isMoving) {
        stridePhase += dt * 19
        for (const leg of legs) {
          const theta = stridePhase + leg.phase
          leg.hip.rotation.y = Math.sin(theta) * 0.42
          leg.hip.position.y = 0.46 + Math.max(0, Math.cos(theta)) * 0.12
          leg.knee.rotation.z = leg.side * (0.32 - Math.max(0, Math.cos(theta)) * 0.25)
}
bodyGroup.position.y = 0.52 + Math.abs(Math.sin(stridePhase)) * 0.05
} else {
for (const leg of legs) {
leg.hip.rotation.y = 0
leg.hip.position.y = 0.46
}
bodyGroup.position.y = 0.52 + Math.sin(elapsed * 4) * 0.02
}
},
}
}
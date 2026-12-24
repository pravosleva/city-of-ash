import * as THREE from 'three'
import { WorldService } from '../../engine/core/WorldService'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

interface SparkState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildPyramidWardenPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const rustMat = new THREE.MeshLambertMaterial({
    color: entity.color || 0x7c2d12,
    emissive: 0xffedd5,
    emissiveIntensity: 0,
  })
  const apronMat = new THREE.MeshLambertMaterial({ color: 0x1c1917 })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0x78716c })
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
  const bloodEdgeMat = new THREE.MeshBasicMaterial({ color: 0x991b1b })

  const disposables: Array<{ dispose: () => void }> = [
    rustMat,
    apronMat,
    skinMat,
    bladeMat,
    bloodEdgeMat,
  ]

  // 1. Тяжёлые ноги
  const legGeo = new THREE.BoxGeometry(0.32, 0.85, 0.34)
  disposables.push(legGeo)
  const leftLeg = new THREE.Mesh(legGeo, apronMat)
  leftLeg.position.set(-0.28, 0.425, 0)
  const rightLeg = new THREE.Mesh(legGeo, apronMat)
  rightLeg.position.set(0.28, 0.425, 0)
  bodyGroup.add(leftLeg, rightLeg)

  // 2. Мощный торс в длинном тёмном фартуке палача
  const torsoGeo = new THREE.BoxGeometry(0.95, 1.15, 0.58)
  const apronSkirtGeo = new THREE.BoxGeometry(0.92, 0.72, 0.54)
  disposables.push(torsoGeo, apronSkirtGeo)

  const torso = new THREE.Mesh(torsoGeo, skinMat)
  torso.position.y = 1.4
  const apron = new THREE.Mesh(apronSkirtGeo, apronMat)
  apron.position.set(0, 0.96, 0.04)
  bodyGroup.add(torso, apron)

  // 3. Огромный ржавый шлем-пирамида (4-гранный конус, наклонённый вперёд)
  const pyramidGeo = new THREE.ConeGeometry(0.66, 1.18, 4)
  pyramidGeo.rotateY(Math.PI / 4)
  pyramidGeo.rotateX(0.38)
  disposables.push(pyramidGeo)

  const pyramidHelm = new THREE.Mesh(pyramidGeo, rustMat)
  pyramidHelm.position.set(0, 2.26, 0.14)
  bodyGroup.add(pyramidHelm)

  // 4. Руки и гигантский тесак, волочащийся за спиной с искрами
  const armGeo = new THREE.BoxGeometry(0.24, 0.78, 0.24)
  const bladeGeo = new THREE.BoxGeometry(0.08, 0.34, 2.15)
  const edgeGeo = new THREE.BoxGeometry(0.09, 0.08, 2.15)
  disposables.push(armGeo, bladeGeo, edgeGeo)

  const leftArm = new THREE.Mesh(armGeo, skinMat)
  leftArm.position.set(-0.62, 1.38, 0)

  const swordPivot = new THREE.Group()
  swordPivot.position.set(0.62, 1.55, 0)

  const rightArm = new THREE.Mesh(armGeo, skinMat)
  rightArm.position.set(0, -0.35, 0)

  const blade = new THREE.Mesh(bladeGeo, bladeMat)
  blade.position.set(0, -0.95, -0.75)
  blade.rotation.x = 0.42

  const bloodEdge = new THREE.Mesh(edgeGeo, bloodEdgeMat)
  bloodEdge.position.set(0, -1.08, -0.75)
  bloodEdge.rotation.x = 0.42

  swordPivot.add(rightArm, blade, bloodEdge)
  bodyGroup.add(leftArm, swordPivot)

  // 5. Напольная аура ужаса и пул искр от волочащегося по асфальту тесака
  const auraRadius = Number(entity.meta.auraRadius ?? 2.4)
  const auraGeo = new THREE.RingGeometry(auraRadius - 0.12, auraRadius, 36)
  auraGeo.rotateX(-Math.PI / 2)
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x991b1b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  })
  disposables.push(auraGeo, auraMat)
  const auraRing = new THREE.Mesh(auraGeo, auraMat)
  auraRing.position.y = 0.02
  root.add(auraRing)

  const SPARK_POOL = 20
  const sparkGeo = new THREE.BoxGeometry(0.07, 0.07, 0.16)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  disposables.push(sparkGeo, sparkMat)

  const sparks: SparkState[] = []
  for (let i = 0; SPARK_POOL > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, sparkMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4 })
  }

  let sparkCursor = 0
  let sparkTimer = 0
  let prevHp = entity.hp.value
  let hitFlashTimer = 0
  let prevX = entity.pos.x
  let prevZ = entity.pos.z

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
      for (const s of sparks) {
        if (!s.active) continue
        s.life += dt
        if (s.life >= s.maxLife) {
          s.active = false
          s.mesh.visible = false
          continue
        }
        s.vy -= 12 * dt
        s.mesh.position.x += s.vx * dt
        s.mesh.position.y = Math.max(0.03, s.mesh.position.y + s.vy * dt)
        s.mesh.position.z += s.vz * dt
      }

      if (!entity.isAlive.value) return

      if (hitFlashTimer > 0) {
        hitFlashTimer = Math.max(0, hitFlashTimer - dt)
        rustMat.emissiveIntensity = (hitFlashTimer / 0.09) * 0.7
      } else {
        rustMat.emissiveIntensity = 0
      }

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        const dist = Math.hypot(dx, dz)
        if (dist > 0.1 && 26 >= dist) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - bodyGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          bodyGroup.rotation.y += diff * Math.min(1, dt * 4.2)
        }

        // Тяжёлый удар тесаком вблизи
        swordPivot.rotation.x = 2.6 >= dist ? -1.4 + Math.sin(elapsed * 8) * 1.1 : 0
      }

      const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z

      if (moved > 0.002) {
        const stride = Math.sin(elapsed * 6) * 0.35
        leftLeg.rotation.x = stride
        rightLeg.rotation.x = -stride

        // Искры из-под волочащегося тесака при ходьбе
        sparkTimer += dt
        if (sparkTimer >= 0.06) {
          sparkTimer = 0
          const s = sparks[sparkCursor]
          sparkCursor = (sparkCursor + 1) % SPARK_POOL
          const yaw = bodyGroup.rotation.y
          s.active = true
          s.life = 0
          s.maxLife = 0.35
          s.mesh.visible = true
          s.mesh.position.set(-Math.sin(yaw) * 1.3, 0.08, -Math.cos(yaw) * 1.3)
          s.vx = (Math.random() - 0.5) * 2.5
          s.vy = 1.5 + Math.random() * 2.0
          s.vz = (Math.random() - 0.5) * 2.5
        }
      }
    },
  }
}

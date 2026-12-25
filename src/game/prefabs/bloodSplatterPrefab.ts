// src/game/prefabs/bloodSplatterPrefab.ts
import * as THREE from 'three'
import { WorldService } from '~/engine/core/WorldService'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

interface BloodDrop {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  size: number
  settled: boolean
  isFountain: boolean
}

export const buildBloodSplatterPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()

  const victimId = typeof entity.meta.victimId === 'string' ? entity.meta.victimId : ''
  const victim = victimId ? world.getEntity(victimId) : undefined

  if (victim) {
    entity.pos.x = victim.pos.x
    entity.pos.y = victim.pos.y
    entity.pos.z = victim.pos.z
    root.position.set(victim.pos.x, victim.pos.y, victim.pos.z)
  }

  // Направление последнего попадания
  let dirX = victim?.lastHitDir.x ?? 0.7
  let dirZ = victim?.lastHitDir.z ?? -0.7
  const dirLen = Math.hypot(dirX, dirZ)
  if (dirLen > 0.05) {
    dirX /= dirLen
    dirZ /= dirLen
  } else {
    dirX = 0.7
    dirZ = -0.7
  }
  const perpX = -dirZ
  const perpZ = dirX

  const intensity = Number(entity.meta.intensity ?? 1)
  const hitHeight = Number(entity.meta.hitHeight ?? 1.25)

  const darkBloodMat = new THREE.MeshBasicMaterial({
    color: 0x881337,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  })
  const brightBloodMat = new THREE.MeshBasicMaterial({
    color: 0xdc2626,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })

  // 1. Главная растекающаяся лужа под телом и по ходу выходного веера
  const puddleGeo = new THREE.CircleGeometry(1.05 * intensity, 22)
  puddleGeo.rotateX(-Math.PI / 2)
  const mainPuddle = new THREE.Mesh(puddleGeo, darkBloodMat)
  mainPuddle.position.set(dirX * 0.4, 0.026, dirZ * 0.4)
  mainPuddle.scale.set(0.28, 1, 0.28)
  root.add(mainPuddle)

  // 2. Направленный веер выстрела (32 капли) + артериальный фонтан (22 капли)
  const exitCount = 32
  const fountainCount = 22
  const totalDrops = exitCount + fountainCount

  const dropGeo = new THREE.SphereGeometry(0.06 * Math.min(1.4, intensity), 6, 6)
  const dropsMesh = new THREE.InstancedMesh(dropGeo, brightBloodMat, totalDrops)
  dropsMesh.frustumCulled = false
  root.add(dropsMesh)

  const particles: BloodDrop[] = []
  const dummy = new THREE.Object3D()

  for (let i = 0; exitCount > i; i++) {
    const spread = ((i / (exitCount - 1)) - 0.5) * 1.25 + Math.sin(i * 4.3) * 0.2
    const speed = (3.4 + (i % 5) * 1.05) * Math.sqrt(intensity)
    particles.push({
      x: dirX * 0.22,
      y: hitHeight + ((i % 3) - 1) * 0.12,
      z: dirZ * 0.22,
      vx: (dirX + perpX * spread) * speed,
      vy: 1.2 + (i % 4) * 0.75,
      vz: (dirZ + perpZ * spread) * speed,
      size: (0.7 + (i % 4) * 0.3) * Math.sqrt(intensity),
      settled: false,
      isFountain: false,
    })
  }

  for (let i = 0; fountainCount > i; i++) {
    const angle = (i / fountainCount) * Math.PI * 2
    const radialSpeed = (0.55 + (i % 4) * 0.35) * Math.sqrt(intensity)
    particles.push({
      x: 0,
      y: hitHeight * 0.85,
      z: 0,
      vx: Math.cos(angle) * radialSpeed + dirX * 0.4,
      vy: (3.8 + (i % 5) * 0.7) * Math.sqrt(intensity),
      vz: Math.sin(angle) * radialSpeed + dirZ * 0.4,
      size: (0.6 + (i % 3) * 0.28) * Math.sqrt(intensity),
      settled: false,
      isFountain: true,
    })
  }

  const disposables = [darkBloodMat, brightBloodMat, puddleGeo, dropGeo, dropsMesh]
  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  let elapsedLocal = 0

  return {
    root,
    disposeBindings,
    onFrame: (dt) => {
      elapsedLocal += dt

      // Растекание основной лужи
      const growth = Math.min(1.45, 0.28 + elapsedLocal * 0.65)
      mainPuddle.scale.set(growth, 1, growth * 1.28)

      for (let i = 0; totalDrops > i; i++) {
        const p = particles[i]
        if (!p.settled) {
          const delay = p.isFountain ? 0.05 : 0
          if (elapsedLocal >= delay) {
            p.x += p.vx * dt
            p.y += p.vy * dt
            p.z += p.vz * dt
            p.vy -= 15.2 * dt

            if (p.y <= 0.036) {
              p.y = 0.036
              p.settled = true
            }
          }
        }

        dummy.position.set(p.x, p.y, p.z)
        if (!p.settled) {
          const speed = Math.hypot(p.vx, p.vy, p.vz)
          const stretch = Math.min(2.5, 1 + speed * 0.24)
          dummy.rotation.set(0, Math.atan2(p.vx, p.vz), 0)
          dummy.scale.set(p.size * 0.75, p.size * 0.75, p.size * stretch)
        } else {
          dummy.rotation.set(0, i * 1.15, 0)
          dummy.scale.set(p.size * 2.0, 0.08, p.size * 1.6)
        }
        dummy.updateMatrix()
        dropsMesh.setMatrixAt(i, dummy.matrix)
      }
      dropsMesh.instanceMatrix.needsUpdate = true
    },
  }
}

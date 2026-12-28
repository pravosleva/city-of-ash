import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

export const buildCryoWormPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const shellMat = new THREE.MeshLambertMaterial({
    color: 0x0f172a,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
  })
  const icePlateMat = new THREE.MeshLambertMaterial({
    color: entity.color || 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.4,
  })
  const fangMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc })

  const disposables: Array<{ dispose: () => void }> = [shellMat, icePlateMat, fangMat, coreMat]

  // Строим 6 сегментов тела червя (от головы к хвосту)
  const segments: THREE.Group[] = []
  const segCount = 6

  for (let i = 0; segCount > i; i++) {
    const t = i / (segCount - 1)
    const radius = 0.38 * (1 - t * 0.55)
    const length = 0.42 * (1 - t * 0.35)

    const segGroup = new THREE.Group()
    segGroup.position.set(0, radius + 0.04, -i * 0.34)

    const bodyGeo = new THREE.SphereGeometry(radius, 10, 8)
    bodyGeo.scale(1.05, 0.88, length / radius)
    const body = new THREE.Mesh(bodyGeo, i % 2 === 0 ? shellMat : icePlateMat)
    segGroup.add(body)
    disposables.push(bodyGeo)

    // Спинные ледяные шипы на первых 4 сегментах
    if (4 > i) {
      const spikeGeo = new THREE.ConeGeometry(radius * 0.32, radius * 0.95, 5)
      const spike = new THREE.Mesh(spikeGeo, fangMat)
      spike.position.set(0, radius * 0.85, 0)
      spike.rotation.x = -0.35
      segGroup.add(spike)
      disposables.push(spikeGeo)
    }

    // Голова с 4 светящимися жвалами и ядром пасти на первом сегменте
    if (i === 0) {
      const mawGeo = new THREE.SphereGeometry(radius * 0.55, 8, 8)
      const maw = new THREE.Mesh(mawGeo, coreMat)
      maw.position.set(0, -0.02, radius * 0.75)
      segGroup.add(maw)
      disposables.push(mawGeo)

      const fangGeo = new THREE.ConeGeometry(0.055, 0.34, 5)
      disposables.push(fangGeo)

      for (let f = 0; 4 > f; f++) {
        const ang = (f * Math.PI) / 2 + Math.PI / 4
        const fang = new THREE.Mesh(fangGeo, fangMat)
        fang.position.set(Math.cos(ang) * radius * 0.65, Math.sin(ang) * radius * 0.65, radius * 0.95)
        fang.rotation.x = Math.PI * 0.48
        fang.rotation.z = ang
        segGroup.add(fang)
      }
    }

    rig.add(segGroup)
    segments.push(segGroup)
  }

  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let slitherPhase = Math.random() * Math.PI * 2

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
        shellMat.emissiveIntensity = 0.25 + (hitFlashTimer / 0.09) * 0.9
      } else {
        shellMat.emissiveIntensity = 0.25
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
      const isMoving = moved > 0.003 || entity.state.value === 'chase'

      slitherPhase += dt * (isMoving ? 14 : 4.5)
      for (let i = 0; segments.length > i; i++) {
        const seg = segments[i]
        const wave = Math.sin(slitherPhase - i * 0.85)
        seg.position.x = wave * (isMoving ? 0.16 + i * 0.025 : 0.04)
        seg.rotation.y = wave * 0.28
        if (i === 0) {
          seg.position.y = 0.42 + Math.abs(Math.cos(elapsed * 6)) * 0.06
        }
      }
    },
  }
}

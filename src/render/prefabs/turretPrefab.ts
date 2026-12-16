import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import type { PrefabBuilder } from './types'

export const buildTurretPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()

  // 1. Тяжёлое основание
  const baseGeo = new THREE.CylinderGeometry(0.65, 0.8, 0.5, 12)
  const baseMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const base = new THREE.Mesh(baseGeo, baseMat)
  base.position.y = 0.25
  root.add(base)

  // 2. Поворотная голова со стволом (ствол направлен вдоль +Z)
  const head = new THREE.Group()
  head.position.y = 0.75

  const bodyGeo = new THREE.BoxGeometry(0.8, 0.5, 0.9)
  const bodyMat = new THREE.MeshLambertMaterial({ color: entity.color })
  const body = new THREE.Mesh(bodyGeo, bodyMat)

  const barrelGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8)
  const barrelMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  const barrel = new THREE.Mesh(barrelGeo, barrelMat)
  barrel.rotation.x = Math.PI / 2
  barrel.position.z = 0.65

  // 3. Светящийся маячок статуса
  const beaconGeo = new THREE.SphereGeometry(0.14, 8, 8)
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
  const beacon = new THREE.Mesh(beaconGeo, beaconMat)
  beacon.position.y = 0.35

  head.add(body, barrel, beacon)
  root.add(head)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    engine.effect(() => {
      beaconMat.color.setHex(entity.hp.value > 25 ? 0xef4444 : 0xf59e0b)
    }),
    () => {
      baseGeo.dispose()
      baseMat.dispose()
      bodyGeo.dispose()
      bodyMat.dispose()
      barrelGeo.dispose()
      barrelMat.dispose()
      beaconGeo.dispose()
      beaconMat.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      const player = world.getEntity('player')
      if (player && player.isAlive.value && entity.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        const dist = Math.hypot(dx, dz)

        if (dist > 0.1 && dist <= 12) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - head.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (diff < -Math.PI) diff += Math.PI * 2
          head.rotation.y += diff * Math.min(1, dt * 6)
          return
        }
      }

      // В режиме ожидания башня плавно сканирует сектор
      head.rotation.y = Math.sin(elapsed * 1.1) * 0.85
    },
  }
}

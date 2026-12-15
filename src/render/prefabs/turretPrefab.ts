import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildTurretPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()

  // 1. Тяжёлое основание
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.8, 0.5, 12),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  )
  base.position.y = 0.25
  root.add(base)

  // 2. Поворотная голова со стволом
  const head = new THREE.Group()
  head.position.y = 0.75

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.5, 0.9),
    new THREE.MeshLambertMaterial({ color: entity.color })
  )
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  )
  barrel.rotation.x = Math.PI / 2
  barrel.position.z = 0.65

  // 3. Светящийся маячок статуса (меняет цвет от hp/state без пересоздания меша)
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), beaconMat)
  beacon.position.y = 0.35

  head.add(body, barrel, beacon)
  root.add(head)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    engine.effect(() => {
      // Маячок тускнеет при низком HP
      beaconMat.color.setHex(entity.hp.value > 25 ? 0xef4444 : 0xf59e0b)
    }),
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt) => {
      head.rotation.y += dt * 1.4
    },
  }
}

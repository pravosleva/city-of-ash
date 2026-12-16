import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildPickupPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const isMedkit = entity.meta.pickupType === 'medkit'
  const color = entity.color || (isMedkit ? 0x10b981 : 0xfbbf24)

  const mat = new THREE.MeshLambertMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.55,
  })

  const coreGeo = isMedkit
    ? new THREE.BoxGeometry(0.55, 0.55, 0.55)
    : new THREE.OctahedronGeometry(0.42, 0)

  const core = new THREE.Mesh(coreGeo, mat)
  core.position.y = 0.65
  root.add(core)

  const ringGeo = new THREE.RingGeometry(0.55, 0.72, 24)
  const ringMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
  })
  const ring = new THREE.Mesh(ringGeo, ringMat)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.04
  root.add(ring)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      coreGeo.dispose()
      ringGeo.dispose()
      mat.dispose()
      ringMat.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      core.rotation.y += dt * 2.4
      core.position.y = 0.65 + Math.sin(elapsed * 4) * 0.12
      ring.scale.setScalar(0.95 + Math.sin(elapsed * 4) * 0.08)
    },
  }
}

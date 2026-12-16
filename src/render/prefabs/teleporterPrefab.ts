import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildTeleporterPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const portalColor = entity.color || 0x06b6d4

  const padMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const ringMat = new THREE.MeshBasicMaterial({
    color: portalColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  })
  const beamMat = new THREE.MeshBasicMaterial({
    color: portalColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  })

  // 1. Металлическая платформа-основание
  const padGeo = new THREE.CylinderGeometry(1.15, 1.3, 0.14, 24)
  const pad = new THREE.Mesh(padGeo, padMat)
  pad.position.y = 0.07
  root.add(pad)

  // 2. Внешний светящийся контур на полу
  const floorRingGeo = new THREE.RingGeometry(0.92, 1.12, 32)
  floorRingGeo.rotateX(-Math.PI / 2)
  const floorRing = new THREE.Mesh(floorRingGeo, ringMat)
  floorRing.position.y = 0.15
  root.add(floorRing)

  // 3. Два парящих и вращающихся энергетических кольца
  const haloGeo = new THREE.TorusGeometry(0.88, 0.045, 8, 28)
  haloGeo.rotateX(Math.PI / 2)

  const lowerHalo = new THREE.Mesh(haloGeo, ringMat)
  lowerHalo.position.y = 0.55

  const upperHalo = new THREE.Mesh(haloGeo, ringMat)
  upperHalo.position.y = 1.25
  upperHalo.scale.setScalar(0.82)

  // 4. Вертикальный цилиндр телепортационного поля
  const beamGeo = new THREE.CylinderGeometry(0.85, 0.95, 2.2, 20, 1, true)
  const beam = new THREE.Mesh(beamGeo, beamMat)
  beam.position.y = 1.15

  root.add(lowerHalo, upperHalo, beam)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      padGeo.dispose()
      floorRingGeo.dispose()
      haloGeo.dispose()
      beamGeo.dispose()
      padMat.dispose()
      ringMat.dispose()
      beamMat.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      lowerHalo.rotation.z += dt * 2.4
      upperHalo.rotation.z -= dt * 3.1

      lowerHalo.position.y = 0.45 + Math.sin(elapsed * 3.2) * 0.18
      upperHalo.position.y = 1.35 - Math.sin(elapsed * 3.2) * 0.18

      const pulse = 0.94 + Math.sin(elapsed * 5) * 0.08
      floorRing.scale.setScalar(pulse)
      beamMat.opacity = 0.14 + Math.sin(elapsed * 4.5) * 0.06
    },
  }
}

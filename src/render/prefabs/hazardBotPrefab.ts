import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildHazardBotPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const auraRadius = Number(entity.meta.auraRadius ?? 3.8)

  // 1. Ядро врага (высокий кристалло-реактор)
  const coreMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.65, 1.8, 8),
    new THREE.MeshLambertMaterial({ color: entity.color })
  )
  coreMesh.position.y = 0.9
  root.add(coreMesh)

  // 2. Светящаяся сфера сверху
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 })
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), orbMat)
  orb.position.y = 2.05
  root.add(orb)

  // 3. Пульсирующая красная зона поражения на полу
  const zoneGeo = new THREE.CylinderGeometry(auraRadius, auraRadius, 0.06, 32)
  const zoneMat = new THREE.MeshBasicMaterial({
    color: 0xdc2626,
    transparent: true,
    opacity: 0.28,
  })
  const zoneDisk = new THREE.Mesh(zoneGeo, zoneMat)
  zoneDisk.position.y = 0.03
  root.add(zoneDisk)

  // 4. Яркий внешний контур опасной зоны
  const ringGeo = new THREE.RingGeometry(auraRadius - 0.14, auraRadius, 40)
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf87171,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
  })
  const ringMesh = new THREE.Mesh(ringGeo, ringMat)
  ringMesh.rotation.x = -Math.PI / 2
  ringMesh.position.y = 0.05
  root.add(ringMesh)

  const disposeEffect = engine.effect(() => {
    const alive = entity.isAlive.value
    root.visible = entity.isActive.value
    zoneDisk.visible = alive
    ringMesh.visible = alive
    orb.visible = alive
  })

  return {
    root,
    disposeBindings: [
      disposeEffect,
      () => {
        zoneGeo.dispose()
        zoneMat.dispose()
        ringGeo.dispose()
        ringMat.dispose()
        orbMat.dispose()
      },
    ],
    onFrame: (dt, elapsed) => {
      if (!entity.isAlive.value) return
      coreMesh.rotation.y -= dt * 1.8

      // Пульсация красной зоны и орба
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.5)
      zoneMat.opacity = 0.18 + pulse * 0.22
      ringMat.opacity = 0.5 + pulse * 0.45
      const scale = 0.96 + pulse * 0.05
      ringMesh.scale.set(scale, scale, 1)
      orb.position.y = 2.05 + Math.sin(elapsed * 4) * 0.12
    },
  }
}

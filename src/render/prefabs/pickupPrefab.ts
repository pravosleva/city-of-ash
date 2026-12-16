import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildPickupPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const pickupType = String(entity.meta.pickupType ?? 'medkit')

  const defaultColors: Record<string, number> = {
    medkit: 0x10b981,
    overdrive: 0xfbbf24,
    'ammo-blaster': 0x38bdf8,
    'ammo-plasma': 0xa855f7,
  }
  const color = entity.color || defaultColors[pickupType] || 0x10b981

  const mat = new THREE.MeshLambertMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.55,
  })
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })

  const itemGroup = new THREE.Group()
  itemGroup.position.y = 0.62
  root.add(itemGroup)

  const disposables: Array<{ dispose: () => void }> = [mat, darkMat]

  if (pickupType === 'medkit') {
    const barHGeo = new THREE.BoxGeometry(0.62, 0.2, 0.2)
    const barVGeo = new THREE.BoxGeometry(0.2, 0.62, 0.2)
    disposables.push(barHGeo, barVGeo)

    itemGroup.add(new THREE.Mesh(barHGeo, mat))
    itemGroup.add(new THREE.Mesh(barVGeo, mat))
  } else if (pickupType === 'ammo-blaster') {
    // Тактический кейс с двумя светящимися обоймами для карабина
    const boxGeo = new THREE.BoxGeometry(0.56, 0.34, 0.42)
    const clipGeo = new THREE.BoxGeometry(0.14, 0.24, 0.26)
    disposables.push(boxGeo, clipGeo)

    itemGroup.add(new THREE.Mesh(boxGeo, darkMat))

    const clipL = new THREE.Mesh(clipGeo, mat)
    clipL.position.set(-0.14, 0.16, 0)
    const clipR = new THREE.Mesh(clipGeo, mat)
    clipR.position.set(0.14, 0.16, 0)
    itemGroup.add(clipL, clipR)
  } else if (pickupType === 'ammo-plasma') {
    // Плазменный контейнер с двумя цилиндрическими энергокапсулами
    const baseGeo = new THREE.BoxGeometry(0.58, 0.24, 0.46)
    const cellGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.44, 10)
    cellGeo.rotateZ(Math.PI / 2)
    disposables.push(baseGeo, cellGeo)

    itemGroup.add(new THREE.Mesh(baseGeo, darkMat))

    const cellFront = new THREE.Mesh(cellGeo, mat)
    cellFront.position.set(0, 0.16, 0.11)
    const cellBack = new THREE.Mesh(cellGeo, mat)
    cellBack.position.set(0, 0.16, -0.11)
    itemGroup.add(cellFront, cellBack)
  } else {
    // Энергокристалл перегрузки оружия (overdrive)
    const crystalGeo = new THREE.OctahedronGeometry(0.42, 0)
    disposables.push(crystalGeo)
    itemGroup.add(new THREE.Mesh(crystalGeo, mat))
  }

  // Световой контур на полу под предметом
  const ringGeo = new THREE.RingGeometry(0.55, 0.72, 24)
  const ringMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
  })
  disposables.push(ringGeo, ringMat)

  const ring = new THREE.Mesh(ringGeo, ringMat)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.04
  root.add(ring)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) {
        item.dispose()
      }
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      itemGroup.rotation.y += dt * 2.2
      itemGroup.position.y = 0.62 + Math.sin(elapsed * 4) * 0.1
      ring.scale.setScalar(0.95 + Math.sin(elapsed * 4) * 0.08)
    },
  }
}

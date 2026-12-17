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

  const glowMat = new THREE.MeshLambertMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.7,
  })
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const whiteMat = new THREE.MeshLambertMaterial({
    color: 0xf8fafc,
    emissive: 0xffffff,
    emissiveIntensity: 0.15,
  })

  const disposables: Array<{ dispose: () => void }> = [glowMat, darkMetalMat, whiteMat]

  // 1. Напольный голографический подиум (внешнее + внутреннее кольцо)
  const outerRingGeo = new THREE.RingGeometry(0.58, 0.74, 28)
  const innerRingGeo = new THREE.RingGeometry(0.32, 0.42, 28)
  const ringMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  })
  disposables.push(outerRingGeo, innerRingGeo, ringMat)

  const outerRing = new THREE.Mesh(outerRingGeo, ringMat)
  outerRing.rotation.x = -Math.PI / 2
  outerRing.position.y = 0.03

  const innerRing = new THREE.Mesh(innerRingGeo, ringMat)
  innerRing.rotation.x = -Math.PI / 2
  innerRing.position.y = 0.035

  root.add(outerRing, innerRing)

  // 2. Вертикальный полупрозрачный световой маяк (чтобы предмет был виден издали)
  const beamGeo = new THREE.CylinderGeometry(0.38, 0.56, 1.45, 16, 1, true)
  const beamMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  })
  disposables.push(beamGeo, beamMat)

  const beam = new THREE.Mesh(beamGeo, beamMat)
  beam.position.y = 0.74
  root.add(beam)

  // 3. Парящий 3D-объект бонуса
  const itemGroup = new THREE.Group()
  itemGroup.position.y = 0.68
  root.add(itemGroup)

  let gyroRing: THREE.Mesh | null = null

  if (pickupType === 'medkit') {
    // Белый медицинский контейнер со светящимся изумрудным крестом с обеих сторон
    const caseGeo = new THREE.BoxGeometry(0.54, 0.48, 0.24)
    const handleGeo = new THREE.BoxGeometry(0.24, 0.08, 0.1)
    const crossHGeo = new THREE.BoxGeometry(0.34, 0.11, 0.27)
    const crossVGeo = new THREE.BoxGeometry(0.11, 0.34, 0.27)
    disposables.push(caseGeo, handleGeo, crossHGeo, crossVGeo)

    const medCase = new THREE.Mesh(caseGeo, whiteMat)
    const handle = new THREE.Mesh(handleGeo, darkMetalMat)
    handle.position.y = 0.28

    const crossH = new THREE.Mesh(crossHGeo, glowMat)
    const crossV = new THREE.Mesh(crossVGeo, glowMat)
    itemGroup.add(medCase, handle, crossH, crossV)
  } else if (pickupType === 'ammo-blaster') {
    // Тактический боекомплект карабина с тремя светящимися магазинами
    const baseBoxGeo = new THREE.BoxGeometry(0.6, 0.28, 0.42)
    const clipGeo = new THREE.BoxGeometry(0.11, 0.28, 0.26)
    disposables.push(baseBoxGeo, clipGeo)

    const baseBox = new THREE.Mesh(baseBoxGeo, darkMetalMat)
    baseBox.position.y = -0.06
    itemGroup.add(baseBox)

    for (const xOffset of [-0.18, 0, 0.18]) {
      const clip = new THREE.Mesh(clipGeo, glowMat)
      clip.position.set(xOffset, 0.14, 0)
      clip.rotation.z = -0.12
      itemGroup.add(clip)
    }
  } else if (pickupType === 'ammo-plasma') {
    // Плазменный аккумулятор с двумя светящимися энергоколбами и торцевыми крышками
    const frameGeo = new THREE.BoxGeometry(0.62, 0.22, 0.48)
    const cellGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.46, 12)
    cellGeo.rotateZ(Math.PI / 2)
    const capGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12)
    capGeo.rotateZ(Math.PI / 2)
    disposables.push(frameGeo, cellGeo, capGeo)

    const frame = new THREE.Mesh(frameGeo, darkMetalMat)
    frame.position.y = -0.06
    itemGroup.add(frame)

    for (const zOffset of [-0.12, 0.12]) {
      const cell = new THREE.Mesh(cellGeo, glowMat)
      cell.position.set(0, 0.12, zOffset)

      const capL = new THREE.Mesh(capGeo, darkMetalMat)
      capL.position.set(-0.24, 0.12, zOffset)
      const capR = new THREE.Mesh(capGeo, darkMetalMat)
      capR.position.set(0.24, 0.12, zOffset)

      itemGroup.add(cell, capL, capR)
    }
  } else if (pickupType === 'key') {
    const keyMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 16), keyMat)
    bow.position.y = 1.15
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), keyMat)
    shaft.position.y = 0.72
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.08), keyMat)
    tooth1.position.set(0.11, 0.52, 0)
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.08), keyMat)
    tooth2.position.set(0.09, 0.66, 0)
    
    itemGroup.add(bow, shaft, tooth1, tooth2)
    disposables.push(keyMat, bow.geometry, shaft.geometry, tooth1.geometry, tooth2.geometry)
  } else {
    // Модуль OVERDRIVE: золотой энергокристалл внутри вращающегося гироскопа
    const crystalGeo = new THREE.OctahedronGeometry(0.34, 0)
    const gyroGeo = new THREE.TorusGeometry(0.46, 0.035, 8, 24)
    disposables.push(crystalGeo, gyroGeo)

    const crystal = new THREE.Mesh(crystalGeo, glowMat)
    gyroRing = new THREE.Mesh(gyroGeo, whiteMat)
    gyroRing.rotation.x = Math.PI / 3
    itemGroup.add(crystal, gyroRing)
  }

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
      itemGroup.rotation.y += dt * 2.1
      itemGroup.position.y = 0.68 + Math.sin(elapsed * 3.8) * 0.1

      if (gyroRing) {
        gyroRing.rotation.x += dt * 3.2
        gyroRing.rotation.y -= dt * 2.4
      }

      const pulse = 0.94 + Math.sin(elapsed * 4.2) * 0.09
      outerRing.scale.setScalar(pulse)
      innerRing.scale.setScalar(1.06 - Math.sin(elapsed * 4.2) * 0.08)
      beamMat.opacity = 0.11 + Math.sin(elapsed * 4.2) * 0.05
    },
  }
}

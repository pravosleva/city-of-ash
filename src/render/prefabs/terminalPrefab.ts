import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildTerminalPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()

  const baseColor = entity.color || 0x06b6d4
  const hackedColor = 0x10b981

  // 1. Нижний постамент
  const pedestalGeo = new THREE.BoxGeometry(1.1, 0.25, 1.1)
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const pedestal = new THREE.Mesh(pedestalGeo, bodyMat)
  pedestal.position.y = 0.125
  root.add(pedestal)

  // 2. Основная стойка терминала
  const towerGeo = new THREE.BoxGeometry(0.8, 1.05, 0.65)
  const tower = new THREE.Mesh(towerGeo, bodyMat)
  tower.position.y = 0.775
  root.add(tower)

  // 3. Светящийся наклонный экран
  const screenGeo = new THREE.BoxGeometry(0.66, 0.48, 0.08)
  const screenMat = new THREE.MeshLambertMaterial({
    color: baseColor,
    emissive: baseColor,
    emissiveIntensity: 0.6,
  })
  const screen = new THREE.Mesh(screenGeo, screenMat)
  screen.position.set(0, 1.15, 0.34)
  screen.rotation.x = -0.35
  root.add(screen)

  // 4. Антенна и верхний индикатор состояния (маячок)
  const antennaGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8)
  const antenna = new THREE.Mesh(antennaGeo, bodyMat)
  antenna.position.set(0.28, 1.5, -0.15)
  root.add(antenna)

  const beaconGeo = new THREE.SphereGeometry(0.11, 12, 12)
  const beaconMat = new THREE.MeshBasicMaterial({ color: baseColor })
  const beacon = new THREE.Mesh(beaconGeo, beaconMat)
  beacon.position.set(0.28, 1.75, -0.15)
  root.add(beacon)

  // Реактивная смена цвета при взломе (state === 'hacked')
  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    engine.effect(() => {
      const isHacked = entity.state.value === 'hacked'
      const activeColor = isHacked ? hackedColor : baseColor

      screenMat.color.setHex(activeColor)
      screenMat.emissive.setHex(activeColor)
      screenMat.emissiveIntensity = isHacked ? 0.85 : 0.55
      beaconMat.color.setHex(activeColor)
    }),
    () => {
      pedestalGeo.dispose()
      towerGeo.dispose()
      screenGeo.dispose()
      antennaGeo.dispose()
      beaconGeo.dispose()
      bodyMat.dispose()
      screenMat.dispose()
      beaconMat.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (_dt, elapsed) => {
      const isHacked = entity.state.value === 'hacked'
      // До взлома маячок пульсирует, после взлома горит ровно и ярко
      const pulse = isHacked ? 1.15 : 0.85 + Math.sin(elapsed * 5) * 0.25
      beacon.scale.setScalar(pulse)
    },
  }
}

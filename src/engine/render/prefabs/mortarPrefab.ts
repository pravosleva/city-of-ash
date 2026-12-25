import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import type { PrefabBuilder } from './types'

export const buildMortarPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()

  const baseMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const armorMat = new THREE.MeshLambertMaterial({ color: entity.color || 0xf97316 })
  const barrelMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  })

  // 1. Тяжёлая опорная плита и 3 лапы треноги
  const plateGeo = new THREE.CylinderGeometry(0.68, 0.78, 0.16, 12)
  const plate = new THREE.Mesh(plateGeo, baseMat)
  plate.position.y = 0.08
  root.add(plate)

  const legGeo = new THREE.BoxGeometry(0.14, 0.72, 0.14)
  for (let i = 0; 3 > i; i++) {
    const a = (i / 3) * Math.PI * 2
    const leg = new THREE.Mesh(legGeo, baseMat)
    leg.position.set(Math.cos(a) * 0.42, 0.34, Math.sin(a) * 0.42)
    leg.rotation.z = -Math.cos(a) * 0.45
    leg.rotation.x = Math.sin(a) * 0.45
    root.add(leg)
  }

  // 2. Поворотная турель и ствол миномёта под углом 62 градуса
  const turretGroup = new THREE.Group()
  turretGroup.position.y = 0.52
  root.add(turretGroup)

  const cradleGeo = new THREE.BoxGeometry(0.56, 0.36, 0.56)
  const cradle = new THREE.Mesh(cradleGeo, armorMat)
  turretGroup.add(cradle)

  const barrelPivot = new THREE.Group()
  barrelPivot.position.set(0, 0.1, 0.05)
  barrelPivot.rotation.x = -0.48 // Наклон ствола вверх для навесной стрельбы
  turretGroup.add(barrelPivot)

  const tubeGeo = new THREE.CylinderGeometry(0.16, 0.19, 1.15, 14)
  const tube = new THREE.Mesh(tubeGeo, barrelMat)
  tube.position.y = 0.48

  const muzzleRingGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14)
  const muzzleRing = new THREE.Mesh(muzzleRingGeo, armorMat)
  muzzleRing.position.y = 1.02

  const beaconGeo = new THREE.SphereGeometry(0.08, 8, 8)
  const beacon = new THREE.Mesh(beaconGeo, glowMat)
  beacon.position.set(0, 0.28, -0.26)

  const flashGeo = new THREE.SphereGeometry(0.34, 8, 8)
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat)
  muzzleFlash.position.y = 1.18
  muzzleFlash.visible = false

  barrelPivot.add(tube, muzzleRing, muzzleFlash)
  turretGroup.add(beacon)

  const disposables = [
    baseMat,
    armorMat,
    barrelMat,
    glowMat,
    flashMat,
    plateGeo,
    legGeo,
    cradleGeo,
    tubeGeo,
    muzzleRingGeo,
    beaconGeo,
    flashGeo,
  ]

  const disposeBindings = [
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

      // Разворот турели в сторону игрока
      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (Math.hypot(dx, dz) > 0.2) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - turretGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          turretGroup.rotation.y += diff * Math.min(1, dt * 3.5)
        }
      }

      // Пульсация маячка готовности
      beacon.scale.setScalar(0.85 + Math.sin(elapsed * 8) * 0.25)

      // Отдача ствола и вспышка залпа
      const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      if (shotAgeMs >= 0 && 180 > shotAgeMs) {
        const k = 1 - shotAgeMs / 180
        muzzleFlash.visible = true
        muzzleFlash.scale.setScalar(0.7 + k * 0.9)
        tube.position.y = 0.48 - k * 0.16
      } else {
        muzzleFlash.visible = false
        tube.position.y = 0.48
      }
    },
  }
}

import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import type { PrefabBuilder } from './types'

export const buildTurretPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()

  const accentColor = entity.color || 0xdc2626
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  const hullMat = new THREE.MeshLambertMaterial({
    color: accentColor,
    emissive: 0xffedd5,
    emissiveIntensity: 0,
  })
  const ringGlowMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
  const laserMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.45,
  })
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  })

  const disposables: Array<{ dispose: () => void }> = [
    darkMetalMat,
    steelMat,
    chromeMat,
    hullMat,
    ringGlowMat,
    beaconMat,
    laserMat,
    flashMat,
  ]

  // 1. Тяжёлая опорная платформа, 3 выносные опоры-стабилизатора и поворотное кольцо
  const basePlateGeo = new THREE.CylinderGeometry(0.58, 0.78, 0.24, 16)
  const strutGeo = new THREE.BoxGeometry(0.24, 0.22, 0.55)
  const ringGeo = new THREE.TorusGeometry(0.56, 0.045, 8, 24)
  ringGeo.rotateX(Math.PI / 2)
  const neckGeo = new THREE.CylinderGeometry(0.36, 0.46, 0.32, 14)
  disposables.push(basePlateGeo, strutGeo, ringGeo, neckGeo)

  const basePlate = new THREE.Mesh(basePlateGeo, steelMat)
  basePlate.position.y = 0.12

  const ringGlow = new THREE.Mesh(ringGeo, ringGlowMat)
  ringGlow.position.y = 0.25

  const neck = new THREE.Mesh(neckGeo, darkMetalMat)
  neck.position.y = 0.38

  root.add(basePlate, ringGlow, neck)

  for (let i = 0; 3 > i; i++) {
    const angle = (i * Math.PI * 2) / 3
    const strut = new THREE.Mesh(strutGeo, darkMetalMat)
    strut.position.set(Math.sin(angle) * 0.62, 0.11, Math.cos(angle) * 0.62)
    strut.rotation.y = angle
    root.add(strut)
  }

  // 2. Поворотная боевая башня (направлена вдоль +Z)
  const head = new THREE.Group()
  head.position.y = 0.82
  root.add(head)

  const coreHullGeo = new THREE.BoxGeometry(0.76, 0.46, 0.86)
  const sidePodGeo = new THREE.BoxGeometry(0.18, 0.34, 0.68)
  const shieldGeo = new THREE.BoxGeometry(0.88, 0.32, 0.08)
  const sensorBoxGeo = new THREE.BoxGeometry(0.26, 0.18, 0.28)
  const lensGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.08, 12)
  lensGeo.rotateX(Math.PI / 2)
  const beaconGeo = new THREE.SphereGeometry(0.09, 10, 10)
  disposables.push(coreHullGeo, sidePodGeo, shieldGeo, sensorBoxGeo, lensGeo, beaconGeo)

  const coreHull = new THREE.Mesh(coreHullGeo, hullMat)
  const leftPod = new THREE.Mesh(sidePodGeo, steelMat)
  leftPod.position.set(-0.46, -0.02, -0.04)
  const rightPod = new THREE.Mesh(sidePodGeo, steelMat)
  rightPod.position.set(0.46, -0.02, -0.04)

  // Наклонный фронтальный бронещиток
  const frontShield = new THREE.Mesh(shieldGeo, darkMetalMat)
  frontShield.position.set(0, 0.02, 0.44)
  frontShield.rotation.x = -0.22

  // Оптический прицельный модуль сверху башни
  const sensorBox = new THREE.Mesh(sensorBoxGeo, darkMetalMat)
  sensorBox.position.set(0, 0.32, 0.12)

  const sensorLens = new THREE.Mesh(lensGeo, beaconMat)
  sensorLens.position.set(0, 0.32, 0.27)

  const beacon = new THREE.Mesh(beaconGeo, beaconMat)
  beacon.position.set(0, 0.46, -0.18)

  head.add(coreHull, leftPod, rightPod, frontShield, sensorBox, sensorLens, beacon)

  // 3. Спаренные стволы с дульными тормозами и вспышками выстрела
  const barrelGroup = new THREE.Group()
  barrelGroup.position.set(0, -0.02, 0.46)
  head.add(barrelGroup)

  const barrelTubeGeo = new THREE.CylinderGeometry(0.06, 0.075, 0.78, 10)
  barrelTubeGeo.rotateX(Math.PI / 2)
  const muzzleBrakeGeo = new THREE.BoxGeometry(0.15, 0.15, 0.18)
  const flashGeo = new THREE.SphereGeometry(0.17, 8, 8)
  disposables.push(barrelTubeGeo, muzzleBrakeGeo, flashGeo)

  const flashes: THREE.Mesh[] = []
  for (const xSide of [-0.18, 0.18]) {
    const tube = new THREE.Mesh(barrelTubeGeo, chromeMat)
    tube.position.set(xSide, 0, 0.38)

    const brake = new THREE.Mesh(muzzleBrakeGeo, darkMetalMat)
    brake.position.set(xSide, 0, 0.78)

    const flash = new THREE.Mesh(flashGeo, flashMat)
    flash.position.set(xSide, 0, 0.96)
    flash.visible = false
    flashes.push(flash)

    barrelGroup.add(tube, brake, flash)
  }

  // 4. Лазерный луч целеуказателя (появляется при захвате цели)
  const laserGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 6)
  laserGeo.rotateX(Math.PI / 2)
  laserGeo.translate(0, 0, 0.5)
  disposables.push(laserGeo)

  const laserBeam = new THREE.Mesh(laserGeo, laserMat)
  laserBeam.position.set(0, 0.32, 0.3)
  laserBeam.visible = false
  head.add(laserBeam)

  let prevHp = entity.hp.value
  let hitFlashTimer = 0

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        hitFlashTimer = 0.085
      }
      prevHp = hp
      beaconMat.color.setHex(hp > entity.maxHp * 0.35 ? 0xef4444 : 0xf59e0b)
    }),
    engine.effect(() => {
      const visible = entity.isAlive.value && entity.isActive.value
      root.visible = visible
      if (!visible) {
        laserBeam.visible = false
        for (const f of flashes) f.visible = false
      }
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
      if (!entity.isAlive.value) return

      // Короткая вспышка корпуса при получении урона
      if (hitFlashTimer > 0) {
        hitFlashTimer = Math.max(0, hitFlashTimer - dt)
        hullMat.emissiveIntensity = (hitFlashTimer / 0.085) * 0.7
      } else {
        hullMat.emissiveIntensity = 0
      }

      // Анимация отдачи спаренных стволов и дульного пламени при выстреле
      const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      if (shotAgeMs >= 0 && 120 > shotAgeMs) {
        const k = 1 - shotAgeMs / 120
        barrelGroup.position.z = 0.46 - k * 0.16
        for (const f of flashes) {
          f.visible = true
          f.scale.setScalar(0.7 + k * 0.85)
        }
      } else {
        barrelGroup.position.z = 0.46
        for (const f of flashes) f.visible = false
      }

      // Тревожное мигание маячка при критическом уроне
      const isDamaged = entity.maxHp * 0.35 >= entity.hp.value
      beacon.visible = !isDamaged || Math.sin(elapsed * 16) > 0

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        const dist = Math.hypot(dx, dz)

        if (dist > 0.1 && 12 >= dist) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - head.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          head.rotation.y += diff * Math.min(1, dt * 6.5)

          // Наводим лазерный целеуказатель на игрока
          laserBeam.visible = true
          laserBeam.scale.set(1, 1, Math.max(0.5, dist - 0.35))
          return
        }
      }

      // В режиме ожидания скрываем боевой лазер и плавно сканируем сектор
      laserBeam.visible = false
      head.rotation.y = Math.sin(elapsed * 1.1) * 0.85
    },
  }
}

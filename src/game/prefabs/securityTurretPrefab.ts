import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

export const buildSecurityTurretPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const mount = String(entity.meta.turretMount ?? 'floor') // 'floor' | 'ceiling'
  const ceilingHeight = Number(entity.meta.ceilingHeight ?? 4.2)
  const accentColor = entity.color || 0xdc2626

  const armorMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x09090b })
  const barrelMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const laserMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const muzzleMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })

  const disposables: Array<{ dispose: () => void }> = [
    armorMat,
    darkMetalMat,
    barrelMat,
    laserMat,
    muzzleMat,
  ]

  // 1. Стационарный люк-шахта (в полу или в потолке)
  const hatchGeo = new THREE.CylinderGeometry(0.75, 0.85, 0.14, 16)
  const rimGeo = new THREE.TorusGeometry(0.76, 0.05, 8, 16)
  rimGeo.rotateX(Math.PI / 2)
  const hatch = new THREE.Mesh(hatchGeo, darkMetalMat)
  const rim = new THREE.Mesh(rimGeo, laserMat)
  disposables.push(hatchGeo, rimGeo)

  if (mount === 'ceiling') {
    hatch.position.y = ceilingHeight - 0.07
    rim.position.y = ceilingHeight - 0.14
  } else {
    hatch.position.y = 0.07
    rim.position.y = 0.14
  }
  root.add(hatch, rim)

  // 2. Выдвижная телескопическая стойка и вращающаяся орудийная голова
  const elevatorGroup = new THREE.Group()
  root.add(elevatorGroup)

  const columnGeo = new THREE.CylinderGeometry(0.24, 0.28, 1.5, 12)
  const column = new THREE.Mesh(columnGeo, armorMat)
  disposables.push(columnGeo)

  const headGroup = new THREE.Group()
  elevatorGroup.add(column, headGroup)

  const housingGeo = new THREE.BoxGeometry(0.68, 0.44, 0.78)
  const housing = new THREE.Mesh(housingGeo, armorMat)

  const sensorGeo = new THREE.BoxGeometry(0.46, 0.12, 0.06)
  const sensor = new THREE.Mesh(sensorGeo, laserMat)
  sensor.position.set(0, 0.08, 0.4)

  // Спаренные стволы крупнокалиберного пулемёта / турели
  const barrelGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.85, 10)
  barrelGeo.rotateX(Math.PI / 2)
  const barrelL = new THREE.Mesh(barrelGeo, barrelMat)
  barrelL.position.set(-0.16, -0.04, 0.56)
  const barrelR = new THREE.Mesh(barrelGeo, barrelMat)
  barrelR.position.set(0.16, -0.04, 0.56)

  const tipGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10)
  tipGeo.rotateX(Math.PI / 2)
  const tipL = new THREE.Mesh(tipGeo, muzzleMat)
  tipL.position.set(-0.16, -0.04, 0.98)
  const tipR = new THREE.Mesh(tipGeo, muzzleMat)
  tipR.position.set(0.16, -0.04, 0.98)

  headGroup.add(housing, sensor, barrelL, barrelR, tipL, tipR)
  disposables.push(housingGeo, sensorGeo, barrelGeo, tipGeo)

  // Начальная утопленная позиция (выезжает плавно при появлении)
  let deployProgress = 0
  const deployedHeadY = mount === 'ceiling' ? ceilingHeight - 1.35 : 1.05
  const retractedHeadY = mount === 'ceiling' ? ceilingHeight + 0.45 : -0.65

  column.position.y = mount === 'ceiling' ? ceilingHeight - 0.65 : 0.55
  headGroup.position.y = retractedHeadY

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
      // Плавное выдвижение из пола или потолка за 0.65 секунды
      if (1 > deployProgress) {
        deployProgress = Math.min(1, deployProgress + dt * 1.55)
        const ease = 1 - Math.pow(1 - deployProgress, 3)
        headGroup.position.y = retractedHeadY + (deployedHeadY - retractedHeadY) * ease
        column.scale.y = Math.max(0.05, ease)
      }

      // Наведение турели на игрока
      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        headGroup.rotation.y = Math.atan2(dx, dz)
      } else {
        headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.9
      }

      // Пульсация лазерного визора
      const pulse = 0.6 + 0.4 * Math.sin(elapsed * 8)
      laserMat.color.setHex(accentColor).multiplyScalar(pulse)
    },
  }
}

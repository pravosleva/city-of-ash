import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

export const buildSecurityTurretPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const mount = String(entity.meta.turretMount ?? 'floor') // 'floor' | 'ceiling' | 'ground'
  const ceilingHeight = Number(entity.meta.ceilingHeight ?? 4.2)
  const isMinigun = Boolean(entity.meta.minigunTurret)
  const accentColor = entity.color || 0xdc2626

  const armorMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x09090b })
  const barrelMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
  const ammoDrumMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const laserMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const muzzleMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })

  const disposables: Array<{ dispose: () => void }> = [
    armorMat,
    darkMetalMat,
    barrelMat,
    ammoDrumMat,
    laserMat,
    muzzleMat,
  ]

  // 1. Стационарный люк-шахта (в полу, асфальте или в потолке)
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

  const housingGeo = new THREE.BoxGeometry(isMinigun ? 0.78 : 0.68, 0.44, 0.82)
  const housing = new THREE.Mesh(housingGeo, armorMat)

  const sensorGeo = new THREE.BoxGeometry(0.46, 0.12, 0.06)
  const sensor = new THREE.Mesh(sensorGeo, laserMat)
  sensor.position.set(0, 0.1, 0.42)

  headGroup.add(housing, sensor)
  disposables.push(housingGeo, sensorGeo)

  const rotaryClusters: THREE.Group[] = []
  let flashL: THREE.Mesh | null = null
  let flashR: THREE.Mesh | null = null

  if (isMinigun) {
    // Два шестиствольных роторных блока пулемёта + боковые короба боепитания
    const drumGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.34, 12)
    drumGeo.rotateZ(Math.PI / 2)
    const drumL = new THREE.Mesh(drumGeo, ammoDrumMat)
    drumL.position.set(-0.48, -0.02, -0.05)
    const drumR = new THREE.Mesh(drumGeo, ammoDrumMat)
    drumR.position.set(0.48, -0.02, -0.05)
    headGroup.add(drumL, drumR)

    const miniBarrelGeo = new THREE.CylinderGeometry(0.018, 0.02, 0.92, 6)
    miniBarrelGeo.rotateX(Math.PI / 2)
    const clampRingGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12)
    clampRingGeo.rotateX(Math.PI / 2)
    const muzzleFlashGeo = new THREE.SphereGeometry(0.16, 8, 8)
    disposables.push(drumGeo, miniBarrelGeo, clampRingGeo, muzzleFlashGeo)

    for (const sideX of [-0.24, 0.24]) {
      const cluster = new THREE.Group()
      cluster.position.set(sideX, -0.05, 0.42)

      // 6 стволов по кругу внутри роторного блока
      for (let b = 0; 6 > b; b++) {
        const ang = (b * Math.PI * 2) / 6
        const barrel = new THREE.Mesh(miniBarrelGeo, barrelMat)
        barrel.position.set(Math.cos(ang) * 0.075, Math.sin(ang) * 0.075, 0.44)
        cluster.add(barrel)
      }

      // Передняя и средняя муфты крепления стволов
      const ringMid = new THREE.Mesh(clampRingGeo, darkMetalMat)
      ringMid.position.z = 0.42
      const ringTip = new THREE.Mesh(clampRingGeo, darkMetalMat)
      ringTip.position.z = 0.82
      cluster.add(ringMid, ringTip)

      headGroup.add(cluster)
      rotaryClusters.push(cluster)
    }

    flashL = new THREE.Mesh(muzzleFlashGeo, muzzleMat)
    flashL.position.set(-0.24, -0.05, 1.38)
    flashL.visible = false

    flashR = new THREE.Mesh(muzzleFlashGeo, muzzleMat)
    flashR.position.set(0.24, -0.05, 1.38)
    flashR.visible = false

    headGroup.add(flashL, flashR)
  } else {
    // Классические спаренные стволы обычной турели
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

    headGroup.add(barrelL, barrelR, tipL, tipR)
    disposables.push(barrelGeo, tipGeo)
  }

  // Начальная утопленная позиция (выезжает плавно при появлении)
  let deployProgress = 0
  const deployedHeadY = mount === 'ceiling' ? ceilingHeight - 1.35 : 1.05
  const retractedHeadY = mount === 'ceiling' ? ceilingHeight + 0.45 : -0.65

  column.position.y = mount === 'ceiling' ? ceilingHeight - 0.65 : 0.55
  headGroup.position.y = retractedHeadY

  let rotarySpinSpeed = 0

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
      // Плавное выдвижение из пола/асфальта или потолка за 0.65 секунды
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

      // Вращение шестиствольных роторов и чередование дульных вспышек при очереди
      const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      const isFiring = shotAgeMs >= 0 && 140 > shotAgeMs

      if (rotaryClusters.length > 0) {
        const targetSpin = isFiring ? 28 : 2.2
        rotarySpinSpeed += (targetSpin - rotarySpinSpeed) * Math.min(1, dt * 10)
        rotaryClusters[0].rotation.z += dt * rotarySpinSpeed
        rotaryClusters[1].rotation.z -= dt * rotarySpinSpeed
      }

      if (flashL && flashR) {
        if (isFiring) {
          const alt = Math.floor(elapsed * 30) % 2 === 0
          flashL.visible = alt
          flashR.visible = !alt
        } else {
          flashL.visible = false
          flashR.visible = false
        }
      }

      // Пульсация лазерного визора
      const pulse = 0.6 + 0.4 * Math.sin(elapsed * 8)
      laserMat.color.setHex(accentColor).multiplyScalar(pulse)
    },
  }
}

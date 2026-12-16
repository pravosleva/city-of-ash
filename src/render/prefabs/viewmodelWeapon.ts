import * as THREE from 'three'
import type { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../../core/WorldService'
import { CombatService } from '../../core/CombatService'

export interface ViewmodelWeaponHandle {
  root: THREE.Group
  onFrame: (dt: number, elapsed: number) => void
  dispose: () => void
}

export function createViewmodelWeapon(engine: ReactiveEngine): ViewmodelWeaponHandle {
  const world = engine.inject(WorldService)
  const combat = engine.inject(CombatService)

  const root = new THREE.Group()
  // Базовая позиция оружия в правом нижнем секторе обзора камеры (локальные координаты камеры)
  const basePos = { x: 0.28, y: -0.24, z: -0.46 }
  root.position.set(basePos.x, basePos.y, basePos.z)

  const weaponGroup = new THREE.Group()
  root.add(weaponGroup)

  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const energyMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })

  // 1. Основной ресивер / корпус бластера
  const receiverGeo = new THREE.BoxGeometry(0.11, 0.14, 0.56)
  const receiver = new THREE.Mesh(receiverGeo, bodyMat)
  weaponGroup.add(receiver)

  // 2. Верхний кожух ствола и прицельная планка
  const shroudGeo = new THREE.BoxGeometry(0.085, 0.06, 0.44)
  const shroud = new THREE.Mesh(shroudGeo, trimMat)
  shroud.position.set(0, 0.085, -0.06)
  weaponGroup.add(shroud)

  // Коллиматорный прицел сверху
  const sightFrameGeo = new THREE.BoxGeometry(0.065, 0.045, 0.08)
  const sightFrame = new THREE.Mesh(sightFrameGeo, bodyMat)
  sightFrame.position.set(0, 0.135, 0.06)
  weaponGroup.add(sightFrame)

  // 3. Светящиеся энергетические вставки (меняют цвет с голубого на золотой при OVERDRIVE)
  const coreStripGeo = new THREE.BoxGeometry(0.116, 0.025, 0.36)
  const coreStrip = new THREE.Mesh(coreStripGeo, energyMat)
  coreStrip.position.set(0, 0.02, -0.04)
  weaponGroup.add(coreStrip)

  // 4. Дульный срез ствола (направлен строго от игрока вдоль -Z)
  const barrelGeo = new THREE.CylinderGeometry(0.026, 0.032, 0.22, 10)
  barrelGeo.rotateX(Math.PI / 2)
  const barrel = new THREE.Mesh(barrelGeo, trimMat)
  barrel.position.set(0, 0.035, -0.36)
  weaponGroup.add(barrel)

  // 5. Многолучевая дульная вспышка при выстреле
  const muzzleGroup = new THREE.Group()
  muzzleGroup.position.set(0, 0.035, -0.5)
  muzzleGroup.visible = false

  const flashCoreGeo = new THREE.SphereGeometry(0.055, 8, 8)
  const flashCoreMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.95,
  })
  const flashCore = new THREE.Mesh(flashCoreGeo, flashCoreMat)
  muzzleGroup.add(flashCore)

  const finGeo = new THREE.PlaneGeometry(0.26, 0.055)
  const finMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  })
  const finH = new THREE.Mesh(finGeo, finMat)
  const finV = new THREE.Mesh(finGeo, finMat)
  finV.rotation.z = Math.PI / 2
  muzzleGroup.add(finH, finV)

  weaponGroup.add(muzzleGroup)

  let bobPhase = 0

  return {
    root,
    onFrame: (dt, elapsed) => {
      const player = world.getEntity('player')
      const isOverdrive = combat.overdriveRemainingSec.value > 0

      // Цвет энергоячеек оружия синхронизирован с режимом OVERDRIVE
      energyMat.color.setHex(isOverdrive ? 0xfbbf24 : 0x38bdf8)

      // 1. Покачивание оружия при беге (state === 'run') и лёгкое дыхание в покое
      const isRunning = player?.state.value === 'run'
      if (isRunning) {
        bobPhase += dt * 11
      } else {
        bobPhase += dt * 2.2
      }
      const bobAmpX = isRunning ? 0.016 : 0.003
      const bobAmpY = isRunning ? 0.014 : 0.004

      const targetX = basePos.x + Math.cos(bobPhase * 0.5) * bobAmpX
      const targetY = basePos.y + Math.abs(Math.sin(bobPhase * 0.5)) * -bobAmpY

      root.position.x += (targetX - root.position.x) * Math.min(1, dt * 14)
      root.position.y += (targetY - root.position.y) * Math.min(1, dt * 14)

      // 2. Дульная вспышка и отдача при выстреле
      const lastShotAt = Number(player?.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      const shotOverdrive = Boolean(player?.meta.lastShotOverdrive)

      if (shotAgeMs >= 0 && shotAgeMs < 90) {
        const k = 1 - shotAgeMs / 90
        muzzleGroup.visible = true
        muzzleGroup.rotation.z = ((lastShotAt + elapsed * 100) % 360) * 0.05
        muzzleGroup.scale.setScalar(0.6 + k * 0.95)

        flashCoreMat.color.setHex(shotOverdrive ? 0xfef08a : 0xe0f2fe)
        finMat.color.setHex(shotOverdrive ? 0xf59e0b : 0x38bdf8)
        flashCoreMat.opacity = k
        finMat.opacity = k * 0.9

        // Резкий откат назад и небольшой подброс ствола вверх при отдаче
        weaponGroup.position.z = k * 0.075
        weaponGroup.rotation.x = k * 0.08
      } else {
        muzzleGroup.visible = false
        weaponGroup.position.z += (0 - weaponGroup.position.z) * Math.min(1, dt * 18)
        weaponGroup.rotation.x += (0 - weaponGroup.rotation.x) * Math.min(1, dt * 18)
      }
    },
    dispose: () => {
      receiverGeo.dispose()
      shroudGeo.dispose()
      sightFrameGeo.dispose()
      coreStripGeo.dispose()
      barrelGeo.dispose()
      flashCoreGeo.dispose()
      finGeo.dispose()
      bodyMat.dispose()
      trimMat.dispose()
      energyMat.dispose()
      flashCoreMat.dispose()
      finMat.dispose()
    },
  }
}

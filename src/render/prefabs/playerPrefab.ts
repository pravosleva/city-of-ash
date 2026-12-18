import * as THREE from 'three'
import { InputService } from '../../core/InputService'
import { CombatService } from '../../core/CombatService'
import type { PrefabBuilder } from './types'

export const buildPlayerPrefab: PrefabBuilder = (entity, engine) => {
  const input = engine.inject(InputService)
  const combat = engine.inject(CombatService)

  const root = new THREE.Group()
  // Внутренняя группа тела вращается отдельно от root, чтобы полоска HP над головой не крутилась
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  // Фирменная палитра костюма HEV Mark IV
  const hevOrange = 0xf97316
  const darkUnderArmor = 0x1e293b
  const slateTrim = 0x334155
  const skinColor = 0xf1c27d
  const hairBeardColor = 0x451a03
  const visorGlow = 0x38bdf8

  const orangeMat = new THREE.MeshLambertMaterial({ color: hevOrange })
  const darkMat = new THREE.MeshLambertMaterial({ color: darkUnderArmor })
  const trimMat = new THREE.MeshLambertMaterial({ color: slateTrim })
  const skinMat = new THREE.MeshLambertMaterial({ color: skinColor })
  const hairMat = new THREE.MeshLambertMaterial({ color: hairBeardColor })
  const glowMat = new THREE.MeshBasicMaterial({ color: visorGlow })
  const crowbarMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 })

  const disposables: Array<{ dispose: () => void }> = [
    orangeMat,
    darkMat,
    trimMat,
    skinMat,
    hairMat,
    glowMat,
    crowbarMat,
  ]

  // 1. Ноги в оранжевых поножах HEV и тёмных ботинках
  const legGeo = new THREE.BoxGeometry(0.22, 0.58, 0.24)
  const bootGeo = new THREE.BoxGeometry(0.24, 0.14, 0.3)
  disposables.push(legGeo, bootGeo)

  const leftLegGroup = new THREE.Group()
  leftLegGroup.position.set(-0.17, 0.58, 0)
  const leftLegMesh = new THREE.Mesh(legGeo, orangeMat)
  leftLegMesh.position.y = -0.29
  const leftBoot = new THREE.Mesh(bootGeo, darkMat)
  leftBoot.position.set(0, -0.51, 0.03)
  leftLegGroup.add(leftLegMesh, leftBoot)

  const rightLegGroup = new THREE.Group()
  rightLegGroup.position.set(0.17, 0.58, 0)
  const rightLegMesh = new THREE.Mesh(legGeo, orangeMat)
  rightLegMesh.position.y = -0.29
  const rightBoot = new THREE.Mesh(bootGeo, darkMat)
  rightBoot.position.set(0, -0.51, 0.03)
  rightLegGroup.add(rightLegMesh, rightBoot)

  bodyGroup.add(leftLegGroup, rightLegGroup)

  // 2. Торс и нагрудный панцирь HEV с энергоядром
  const torsoGeo = new THREE.BoxGeometry(0.62, 0.66, 0.38)
  const chestPlateGeo = new THREE.BoxGeometry(0.56, 0.42, 0.44)
  const beltGeo = new THREE.BoxGeometry(0.64, 0.12, 0.4)
  const coreGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.46, 12)
  coreGeo.rotateX(Math.PI / 2)
  const backpackGeo = new THREE.BoxGeometry(0.44, 0.52, 0.22)
  disposables.push(torsoGeo, chestPlateGeo, beltGeo, coreGeo, backpackGeo)

  const torso = new THREE.Mesh(torsoGeo, darkMat)
  torso.position.y = 0.92

  const chestPlate = new THREE.Mesh(chestPlateGeo, orangeMat)
  chestPlate.position.set(0, 0.98, 0.01)

  const belt = new THREE.Mesh(beltGeo, trimMat)
  belt.position.set(0, 0.63, 0)

  const chestCore = new THREE.Mesh(coreGeo, glowMat)
  chestCore.position.set(0, 1.0, 0.02)

  // Аккумуляторный модуль HEV на спине
  const backpack = new THREE.Mesh(backpackGeo, orangeMat)
  backpack.position.set(0, 0.96, -0.26)

  bodyGroup.add(torso, chestPlate, belt, chestCore, backpack)

  // 3. Наплечники HEV и руки
  const shoulderGeo = new THREE.BoxGeometry(0.26, 0.24, 0.32)
  const armGeo = new THREE.BoxGeometry(0.18, 0.46, 0.2)
  disposables.push(shoulderGeo, armGeo)

  const leftArmGroup = new THREE.Group()
  leftArmGroup.position.set(-0.44, 1.18, 0)
  const leftShoulder = new THREE.Mesh(shoulderGeo, orangeMat)
  const leftArmMesh = new THREE.Mesh(armGeo, darkMat)
  leftArmMesh.position.set(0, -0.28, 0.06)
  leftArmMesh.rotation.x = -0.35
  leftArmGroup.add(leftShoulder, leftArmMesh)

  const rightArmGroup = new THREE.Group()
  rightArmGroup.position.set(0.44, 1.18, 0)
  const rightShoulder = new THREE.Mesh(shoulderGeo, orangeMat)
  const rightArmMesh = new THREE.Mesh(armGeo, darkMat)
  rightArmMesh.position.set(0, -0.26, 0.14)
  rightArmMesh.rotation.x = -0.75
  rightArmGroup.add(rightShoulder, rightArmMesh)

  bodyGroup.add(leftArmGroup, rightArmGroup)

  // 4. Оружие в правой руке (карабин / плазмоган) + красная монтировка на поясе слева
  const gunGeo = new THREE.BoxGeometry(0.11, 0.15, 0.68)
  const gunBarrelGeo = new THREE.BoxGeometry(0.06, 0.06, 0.24)
  disposables.push(gunGeo, gunBarrelGeo)

  const gunMesh = new THREE.Mesh(gunGeo, trimMat)
  gunMesh.position.set(0.38, 0.88, 0.42)

  const gunTip = new THREE.Mesh(gunBarrelGeo, glowMat)
  gunTip.position.set(0.38, 0.9, 0.8)

  // Фирменная красная монтировка на левом бедре
  const crowbarShaftGeo = new THREE.BoxGeometry(0.05, 0.56, 0.05)
  const crowbarHookGeo = new THREE.BoxGeometry(0.05, 0.05, 0.16)
  disposables.push(crowbarShaftGeo, crowbarHookGeo)

  const crowbarGroup = new THREE.Group()
  crowbarGroup.position.set(-0.36, 0.68, -0.05)
  crowbarGroup.rotation.x = 0.35
  crowbarGroup.rotation.z = 0.15

  const crowbarShaft = new THREE.Mesh(crowbarShaftGeo, crowbarMat)
  const crowbarHook = new THREE.Mesh(crowbarHookGeo, crowbarMat)
  crowbarHook.position.set(0, 0.27, 0.07)
  crowbarGroup.add(crowbarShaft, crowbarHook)

  bodyGroup.add(gunMesh, gunTip, crowbarGroup)

  // 5. Голова Гордона Фримена: каштановые волосы, очки в тёмной оправе и бородка-эспаньолка
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.48, 0)

  const headGeo = new THREE.BoxGeometry(0.36, 0.38, 0.36)
  const hairTopGeo = new THREE.BoxGeometry(0.39, 0.11, 0.39)
  const hairBackGeo = new THREE.BoxGeometry(0.38, 0.26, 0.12)
  const glassesFrameGeo = new THREE.BoxGeometry(0.38, 0.09, 0.05)
  const lensGeo = new THREE.BoxGeometry(0.13, 0.065, 0.06)
  const goateeGeo = new THREE.BoxGeometry(0.18, 0.12, 0.05)
  const mustacheGeo = new THREE.BoxGeometry(0.2, 0.045, 0.055)
  disposables.push(
    headGeo,
    hairTopGeo,
    hairBackGeo,
    glassesFrameGeo,
    lensGeo,
    goateeGeo,
    mustacheGeo
  )

  const headMesh = new THREE.Mesh(headGeo, skinMat)

  const hairTop = new THREE.Mesh(hairTopGeo, hairMat)
  hairTop.position.set(0, 0.17, -0.01)

  const hairBack = new THREE.Mesh(hairBackGeo, hairMat)
  hairBack.position.set(0, 0.05, -0.15)

  // Оправа и две светящиеся линзы очков
  const glassesFrame = new THREE.Mesh(glassesFrameGeo, darkMat)
  glassesFrame.position.set(0, 0.04, 0.18)

  const leftLens = new THREE.Mesh(lensGeo, glowMat)
  leftLens.position.set(-0.09, 0.04, 0.185)
  const rightLens = new THREE.Mesh(lensGeo, glowMat)
  rightLens.position.set(0.09, 0.04, 0.185)

  // Усы и бородка-эспаньолка
  const mustache = new THREE.Mesh(mustacheGeo, hairMat)
  mustache.position.set(0, -0.055, 0.182)

  const goatee = new THREE.Mesh(goateeGeo, hairMat)
  goatee.position.set(0, -0.13, 0.18)

  headGroup.add(headMesh, hairTop, hairBack, glassesFrame, leftLens, rightLens, mustache, goatee)
  bodyGroup.add(headGroup)

  let facingYaw = Math.PI // По умолчанию смотрит вперёд вдоль -Z (в three.js модель собрана лицом к +Z)
  let walkCycle = 0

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
      if (!entity.isAlive.value) return

      // Цвет энергоядра HEV и дула оружия подстраивается под активный режим/оружие
      const isOverdrive = combat.overdriveRemainingSec.value > 0
      const weapon = combat.currentWeapon.value
      glowMat.color.setHex(
        isOverdrive ? 0xfbbf24 : weapon === 'plasma' ? 0xa855f7 : 0x38bdf8
      )

      // 1. Поворот модели в сторону движения (в top-down режиме)
      const move = input.getMoveAxis()
      if (move.x !== 0 || move.z !== 0) {
        facingYaw = Math.atan2(move.x, move.z)
      }

      let diff = facingYaw - bodyGroup.rotation.y
      while (diff > Math.PI) diff -= Math.PI * 2
      while (-Math.PI > diff) diff += Math.PI * 2
      bodyGroup.rotation.y += diff * Math.min(1, dt * 14)

      const drawn = combat.isWeaponDrawn.value
      gunMesh.visible = drawn
      gunTip.visible = drawn

      // 2. Анимация бега (шаг ног, покачивание корпуса и положение правой руки)
      const isRunning = entity.state.value === 'run'
      if (isRunning) {
        walkCycle += dt * 12
        const swing = Math.sin(walkCycle) * 0.55
        leftLegGroup.rotation.x = swing
        rightLegGroup.rotation.x = -swing
        leftArmGroup.rotation.x = -swing * 0.45
        rightArmMesh.rotation.x = drawn ? -0.75 : swing * 0.45
        bodyGroup.position.y = Math.abs(Math.sin(walkCycle)) * 0.05
      } else {
        walkCycle = 0
        leftLegGroup.rotation.x += (0 - leftLegGroup.rotation.x) * Math.min(1, dt * 12)
        rightLegGroup.rotation.x += (0 - rightLegGroup.rotation.x) * Math.min(1, dt * 12)
        leftArmGroup.rotation.x += (0 - leftArmGroup.rotation.x) * Math.min(1, dt * 12)
        const targetRightArmX = drawn ? -0.75 : -0.15
        rightArmMesh.rotation.x += (targetRightArmX - rightArmMesh.rotation.x) * Math.min(1, dt * 12)
        bodyGroup.position.y = Math.sin(elapsed * 2.5) * 0.015
      }
    },
  }
}

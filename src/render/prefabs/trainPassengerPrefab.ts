import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import type { PrefabBuilder } from './types'

export const buildTrainPassengerPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const style = String(entity.meta.characterStyle ?? 'conductor')
  const accentColor = entity.color || 0x1e293b

  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a })
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  const accentMat = new THREE.MeshLambertMaterial({ color: accentColor })
  const hairMat = new THREE.MeshLambertMaterial({
    color: style === 'woman' ? 0x7c2d12 : 0x292524,
  })

  const disposables: Array<{ dispose: () => void }> = [
    skinMat,
    eyeMat,
    darkMat,
    whiteMat,
    goldMat,
    accentMat,
    hairMat,
  ]

  if (style === 'woman') {
    // 1. Женщина (Графиня Морозова): приталенное платье в пол, локоны и шляпка
    const skirtGeo = new THREE.CylinderGeometry(0.24, 0.38, 0.92, 12)
    const bodiceGeo = new THREE.BoxGeometry(0.44, 0.52, 0.28)
    const armGeo = new THREE.BoxGeometry(0.11, 0.44, 0.11)
    const headGeo = new THREE.BoxGeometry(0.3, 0.32, 0.3)
    const hairBackGeo = new THREE.BoxGeometry(0.34, 0.38, 0.18)
    const hatBrimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16)
    const hatCrownGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.11, 14)
    const featherGeo = new THREE.BoxGeometry(0.04, 0.18, 0.14)
    disposables.push(
      skirtGeo,
      bodiceGeo,
      armGeo,
      headGeo,
      hairBackGeo,
      hatBrimGeo,
      hatCrownGeo,
      featherGeo
    )

    const skirt = new THREE.Mesh(skirtGeo, accentMat)
    skirt.position.y = 0.46

    const bodice = new THREE.Mesh(bodiceGeo, accentMat)
    bodice.position.y = 1.14

    const leftArm = new THREE.Mesh(armGeo, skinMat)
    leftArm.position.set(-0.29, 1.1, 0.06)
    leftArm.rotation.x = -0.35

    const rightArm = new THREE.Mesh(armGeo, skinMat)
    rightArm.position.set(0.29, 1.1, 0.06)
    rightArm.rotation.x = -0.35

    const head = new THREE.Mesh(headGeo, skinMat)
    head.position.y = 1.56

    const hairBack = new THREE.Mesh(hairBackGeo, hairMat)
    hairBack.position.set(0, 1.5, -0.11)

    const hatBrim = new THREE.Mesh(hatBrimGeo, darkMat)
    hatBrim.position.set(0, 1.72, 0.02)
    hatBrim.rotation.z = 0.14

    const hatCrown = new THREE.Mesh(hatCrownGeo, accentMat)
    hatCrown.position.set(-0.01, 1.78, 0.02)
    hatCrown.rotation.z = 0.14

    const feather = new THREE.Mesh(featherGeo, whiteMat)
    feather.position.set(-0.16, 1.84, -0.02)

    bodyGroup.add(skirt, bodice, leftArm, rightArm, head, hairBack, hatBrim, hatCrown, feather)
  } else if (style === 'top-hat') {
    // 2. Человек в цилиндре (Доктор Штерн): тёмный сюртук, белая манишка и высокий цилиндр
    const legGeo = new THREE.BoxGeometry(0.19, 0.62, 0.21)
    const coatGeo = new THREE.BoxGeometry(0.56, 0.74, 0.34)
    const shirtFrontGeo = new THREE.BoxGeometry(0.2, 0.46, 0.36)
    const tieGeo = new THREE.BoxGeometry(0.12, 0.06, 0.38)
    const armGeo = new THREE.BoxGeometry(0.15, 0.5, 0.15)
    const headGeo = new THREE.BoxGeometry(0.32, 0.34, 0.32)
    const brimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16)
    const cylinderGeo = new THREE.CylinderGeometry(0.17, 0.16, 0.34, 16)
    const ribbonGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.05, 16)
    disposables.push(
      legGeo,
      coatGeo,
      shirtFrontGeo,
      tieGeo,
      armGeo,
      headGeo,
      brimGeo,
      cylinderGeo,
      ribbonGeo
    )

    const leftLeg = new THREE.Mesh(legGeo, darkMat)
    leftLeg.position.set(-0.15, 0.31, 0)
    const rightLeg = new THREE.Mesh(legGeo, darkMat)
    rightLeg.position.set(0.15, 0.31, 0)

    const coat = new THREE.Mesh(coatGeo, accentMat)
    coat.position.y = 0.96

    const shirtFront = new THREE.Mesh(shirtFrontGeo, whiteMat)
    shirtFront.position.y = 1.08

    const bowTie = new THREE.Mesh(tieGeo, darkMat)
    bowTie.position.y = 1.28

    const leftArm = new THREE.Mesh(armGeo, accentMat)
    leftArm.position.set(-0.36, 1.0, 0.05)
    leftArm.rotation.x = -0.25

    const rightArm = new THREE.Mesh(armGeo, accentMat)
    rightArm.position.set(0.36, 1.0, 0.05)
    rightArm.rotation.x = -0.25

    const head = new THREE.Mesh(headGeo, skinMat)
    head.position.y = 1.52

    const brim = new THREE.Mesh(brimGeo, darkMat)
    brim.position.y = 1.7

    const cylinder = new THREE.Mesh(cylinderGeo, darkMat)
    cylinder.position.y = 1.88

    const ribbon = new THREE.Mesh(ribbonGeo, goldMat)
    ribbon.position.y = 1.74

    bodyGroup.add(
      leftLeg,
      rightLeg,
      coat,
      shirtFront,
      bowTie,
      leftArm,
      rightArm,
      head,
      brim,
      cylinder,
      ribbon
    )
  } else if (style === 'scientist') {
    // 3. Учёный комплекса «Чёрная Скала»: белый халат, галстук, очки и седые виски
    const legGeo = new THREE.BoxGeometry(0.18, 0.6, 0.2)
    const coatGeo = new THREE.BoxGeometry(0.56, 0.92, 0.34)
    const shirtGeo = new THREE.BoxGeometry(0.18, 0.42, 0.36)
    const tieGeo = new THREE.BoxGeometry(0.07, 0.32, 0.04)
    const armGeo = new THREE.BoxGeometry(0.14, 0.5, 0.14)
    const headGeo = new THREE.BoxGeometry(0.32, 0.34, 0.32)
    const sideHairGeo = new THREE.BoxGeometry(0.38, 0.16, 0.26)
    const glassesGeo = new THREE.BoxGeometry(0.28, 0.07, 0.04)
    const silverHairMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
    disposables.push(
      legGeo,
      coatGeo,
      shirtGeo,
      tieGeo,
      armGeo,
      headGeo,
      sideHairGeo,
      glassesGeo,
      silverHairMat
    )

    const leftLeg = new THREE.Mesh(legGeo, darkMat)
    leftLeg.position.set(-0.14, 0.3, 0)
    const rightLeg = new THREE.Mesh(legGeo, darkMat)
    rightLeg.position.set(0.14, 0.3, 0)

    const coat = new THREE.Mesh(coatGeo, whiteMat)
    coat.position.y = 0.88

    const shirt = new THREE.Mesh(shirtGeo, accentMat)
    shirt.position.y = 1.12

    const tie = new THREE.Mesh(tieGeo, darkMat)
    tie.position.set(0, 1.08, 0.18)

    const leftArm = new THREE.Mesh(armGeo, whiteMat)
    leftArm.position.set(-0.35, 1.0, 0.08)
    leftArm.rotation.x = -0.35

    const rightArm = new THREE.Mesh(armGeo, whiteMat)
    rightArm.position.set(0.35, 1.0, 0.08)
    rightArm.rotation.x = -0.35

    const head = new THREE.Mesh(headGeo, skinMat)
    head.position.y = 1.52

    const sideHair = new THREE.Mesh(sideHairGeo, silverHairMat)
    sideHair.position.set(0, 1.54, -0.04)

    const glasses = new THREE.Mesh(glassesGeo, darkMat)
    glasses.position.set(0, 1.54, 0.17)

    bodyGroup.add(leftLeg, rightLeg, coat, shirt, tie, leftArm, rightArm, head, sideHair, glasses)
  } else {
    // 3. Человек в белой рубашке и жилетке (Начальник поезда)
    const legGeo = new THREE.BoxGeometry(0.19, 0.62, 0.21)
    const shirtTorsoGeo = new THREE.BoxGeometry(0.54, 0.68, 0.32)
    const vestGeo = new THREE.BoxGeometry(0.56, 0.54, 0.34)
    const tieGeo = new THREE.BoxGeometry(0.08, 0.28, 0.04)
    const armGeo = new THREE.BoxGeometry(0.15, 0.48, 0.15)
    const headGeo = new THREE.BoxGeometry(0.32, 0.34, 0.32)
    const capTopGeo = new THREE.CylinderGeometry(0.2, 0.17, 0.12, 14)
    const visorGeo = new THREE.BoxGeometry(0.24, 0.03, 0.14)
    const badgeGeo = new THREE.BoxGeometry(0.08, 0.06, 0.04)
    disposables.push(
      legGeo,
      shirtTorsoGeo,
      vestGeo,
      tieGeo,
      armGeo,
      headGeo,
      capTopGeo,
      visorGeo,
      badgeGeo
    )

    const leftLeg = new THREE.Mesh(legGeo, darkMat)
    leftLeg.position.set(-0.15, 0.31, 0)
    const rightLeg = new THREE.Mesh(legGeo, darkMat)
    rightLeg.position.set(0.15, 0.31, 0)

    const shirtTorso = new THREE.Mesh(shirtTorsoGeo, whiteMat)
    shirtTorso.position.y = 0.96

    const vest = new THREE.Mesh(vestGeo, accentMat)
    vest.position.y = 0.98

    const tie = new THREE.Mesh(tieGeo, darkMat)
    tie.position.set(0, 1.1, 0.18)

    const leftArm = new THREE.Mesh(armGeo, whiteMat)
    leftArm.position.set(-0.35, 1.0, 0.06)
    leftArm.rotation.x = -0.3

    const rightArm = new THREE.Mesh(armGeo, whiteMat)
    rightArm.position.set(0.35, 1.0, 0.16)
    rightArm.rotation.x = -0.95 // Рука согнута, словно держит сигарету

    const head = new THREE.Mesh(headGeo, skinMat)
    head.position.y = 1.52

    const capTop = new THREE.Mesh(capTopGeo, accentMat)
    capTop.position.y = 1.74

    const visor = new THREE.Mesh(visorGeo, darkMat)
    visor.position.set(0, 1.68, 0.16)

    const badge = new THREE.Mesh(badgeGeo, goldMat)
    badge.position.set(0, 1.74, 0.19)

    bodyGroup.add(
      leftLeg,
      rightLeg,
      shirtTorso,
      vest,
      tie,
      leftArm,
      rightArm,
      head,
      capTop,
      visor,
      badge
    )
  }

  // Глаза для всех персонажей
  const eyeGeo = new THREE.BoxGeometry(0.05, 0.05, 0.04)
  disposables.push(eyeGeo)
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
  eyeL.position.set(-0.075, 1.54, 0.16)
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat)
  eyeR.position.set(0.075, 1.54, 0.16)
  bodyGroup.add(eyeL, eyeR)

  const phaseOffset = (entity.pos.x + entity.pos.z) * 0.7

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
      bodyGroup.position.y = Math.sin(elapsed * 2.4 + phaseOffset) * 0.015

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (8 > Math.hypot(dx, dz)) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - bodyGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          bodyGroup.rotation.y += diff * Math.min(1, dt * 6)
        }
      }
    },
  }
}

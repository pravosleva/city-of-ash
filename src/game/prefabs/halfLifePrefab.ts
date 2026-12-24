import * as THREE from 'three'
import { WorldService } from '~/engine/core/WorldService'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildHalfLifePrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  const headGroup = new THREE.Group()
  root.add(bodyGroup)

  const style = String(entity.meta.characterStyle ?? 'security-guard')
  const accentColor = entity.color || 0x1d4ed8

  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a })
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  const accentMat = new THREE.MeshLambertMaterial({ color: accentColor })

  const disposables: Array<{ dispose: () => void }> = [
    skinMat,
    eyeMat,
    darkMat,
    whiteMat,
    goldMat,
    accentMat,
  ]

  let hasCustomFace = false

  if (style === 'scientist') {
    // 1. Учёный комплекса «Чёрная Скала» (Доктор Кляйнер): белый халат, галстук, седые виски и очки
    const legGeo = new THREE.BoxGeometry(0.18, 0.62, 0.2)
    const shoeGeo = new THREE.BoxGeometry(0.19, 0.09, 0.25)
    const coatGeo = new THREE.BoxGeometry(0.56, 0.9, 0.34)
    const shirtGeo = new THREE.BoxGeometry(0.2, 0.44, 0.36)
    const tieGeo = new THREE.BoxGeometry(0.07, 0.32, 0.04)
    const armGeo = new THREE.BoxGeometry(0.14, 0.5, 0.14)
    const tabletGeo = new THREE.BoxGeometry(0.24, 0.03, 0.18)
    const headGeo = new THREE.BoxGeometry(0.32, 0.34, 0.32)
    const sideHairGeo = new THREE.BoxGeometry(0.38, 0.16, 0.26)
    const glassesGeo = new THREE.BoxGeometry(0.28, 0.07, 0.04)

    const silverHairMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    disposables.push(
      legGeo,
      shoeGeo,
      coatGeo,
      shirtGeo,
      tieGeo,
      armGeo,
      tabletGeo,
      headGeo,
      sideHairGeo,
      glassesGeo,
      silverHairMat,
      screenMat
    )

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, darkMat)
      leg.position.set(side * 0.14, 0.31, 0)
      const shoe = new THREE.Mesh(shoeGeo, darkMat)
      shoe.position.set(side * 0.14, 0.045, 0.03)
      bodyGroup.add(leg, shoe)
    }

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
    rightArm.position.set(0.35, 1.02, 0.16)
    rightArm.rotation.x = -0.75

    const tablet = new THREE.Mesh(tabletGeo, darkMat)
    tablet.position.set(0.35, 1.08, 0.34)
    tablet.rotation.x = 0.35
    const tabletScreen = new THREE.Mesh(tabletGeo, screenMat)
    tabletScreen.scale.set(0.82, 0.5, 0.8)
    tabletScreen.position.set(0.35, 1.095, 0.34)
    tabletScreen.rotation.x = 0.35

    bodyGroup.add(coat, shirt, tie, leftArm, rightArm, tablet, tabletScreen)

    headGroup.position.y = 1.52
    const head = new THREE.Mesh(headGeo, skinMat)
    const sideHair = new THREE.Mesh(sideHairGeo, silverHairMat)
    sideHair.position.set(0, 0.02, -0.04)
    const glasses = new THREE.Mesh(glassesGeo, darkMat)
    glasses.position.set(0, 0.02, 0.17)

    headGroup.add(head, sideHair, glasses)
    bodyGroup.add(headGroup)
  } else if (style === 'hecu-marine') {
    // 2. Боец спецподразделения HECU: оливковый камуфляж, тяжёлый бронежилет, каска с очками и противогаз
    hasCustomFace = true
    const legGeo = new THREE.BoxGeometry(0.2, 0.62, 0.22)
    const bootGeo = new THREE.BoxGeometry(0.21, 0.15, 0.27)
    const torsoGeo = new THREE.BoxGeometry(0.56, 0.68, 0.34)
    const vestGeo = new THREE.BoxGeometry(0.6, 0.58, 0.39)
    const beltGeo = new THREE.BoxGeometry(0.61, 0.09, 0.4)
    const armGeo = new THREE.BoxGeometry(0.16, 0.5, 0.16)
    const headGeo = new THREE.BoxGeometry(0.32, 0.34, 0.32)
    const helmetGeo = new THREE.SphereGeometry(0.23, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6)
    const gogglesGeo = new THREE.BoxGeometry(0.28, 0.09, 0.05)
    const filterGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.11, 10)
    filterGeo.rotateX(Math.PI / 2)

    const camoMat = new THREE.MeshLambertMaterial({ color: 0x3f6212 })
    const armorMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
    const lensMat = new THREE.MeshBasicMaterial({ color: 0x22c55e })
    disposables.push(
      legGeo,
      bootGeo,
      torsoGeo,
      vestGeo,
      beltGeo,
      armGeo,
      headGeo,
      helmetGeo,
      gogglesGeo,
      filterGeo,
      camoMat,
      armorMat,
      lensMat
    )

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, camoMat)
      leg.position.set(side * 0.15, 0.31, 0)
      const boot = new THREE.Mesh(bootGeo, darkMat)
      boot.position.set(side * 0.15, 0.075, 0.025)
      const arm = new THREE.Mesh(armGeo, camoMat)
      arm.position.set(side * 0.36, 1.0, 0.06)
      arm.rotation.x = -0.35
      bodyGroup.add(leg, boot, arm)
    }

    const torso = new THREE.Mesh(torsoGeo, camoMat)
    torso.position.y = 0.96
    const vest = new THREE.Mesh(vestGeo, armorMat)
    vest.position.y = 1.02
    const belt = new THREE.Mesh(beltGeo, darkMat)
    belt.position.y = 0.68
    bodyGroup.add(torso, vest, belt)

    headGroup.position.y = 1.52
    const head = new THREE.Mesh(headGeo, darkMat)
    const helmet = new THREE.Mesh(helmetGeo, camoMat)
    helmet.position.set(0, 0.11, -0.01)
    const goggles = new THREE.Mesh(gogglesGeo, lensMat)
    goggles.position.set(0, 0.04, 0.17)
    const filterL = new THREE.Mesh(filterGeo, armorMat)
    filterL.position.set(-0.08, -0.08, 0.18)
    const filterR = new THREE.Mesh(filterGeo, armorMat)
    filterR.position.set(0.08, -0.08, 0.18)

    headGroup.add(head, helmet, goggles, filterL, filterR)
    bodyGroup.add(headGroup)
  } else {
    // 3. Охранник в стиле Half-Life (Барни): синяя форма, кевларовый бронежилет, пояс с кобурой, рация и каска с визором
    const legGeo = new THREE.BoxGeometry(0.19, 0.62, 0.21)
    const bootGeo = new THREE.BoxGeometry(0.2, 0.14, 0.26)
    const shirtGeo = new THREE.BoxGeometry(0.54, 0.68, 0.32)
    const vestGeo = new THREE.BoxGeometry(0.58, 0.56, 0.37)
    const vestPocketGeo = new THREE.BoxGeometry(0.16, 0.14, 0.04)
    const beltGeo = new THREE.BoxGeometry(0.59, 0.08, 0.38)
    const holsterGeo = new THREE.BoxGeometry(0.08, 0.22, 0.14)
    const radioGeo = new THREE.BoxGeometry(0.07, 0.16, 0.06)
    const antennaGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6)
    const armGeo = new THREE.BoxGeometry(0.15, 0.48, 0.15)
    const patchGeo = new THREE.BoxGeometry(0.03, 0.09, 0.08)
    const headGeo = new THREE.BoxGeometry(0.32, 0.34, 0.32)
    const helmetDomeGeo = new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)
    const helmetRimGeo = new THREE.CylinderGeometry(0.215, 0.225, 0.05, 16)
    const visorGeo = new THREE.BoxGeometry(0.28, 0.08, 0.03)
    const stripeGeo = new THREE.BoxGeometry(0.05, 0.16, 0.36)

    const guardBlueMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 })
    const vestMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
    const helmetMat = new THREE.MeshLambertMaterial({ color: 0x1e3a8a })
    const visorMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
    })
    disposables.push(
      legGeo,
      bootGeo,
      shirtGeo,
      vestGeo,
      vestPocketGeo,
      beltGeo,
      holsterGeo,
      radioGeo,
      antennaGeo,
      armGeo,
      patchGeo,
      headGeo,
      helmetDomeGeo,
      helmetRimGeo,
      visorGeo,
      stripeGeo,
      guardBlueMat,
      vestMat,
      helmetMat,
      visorMat
    )

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, guardBlueMat)
      leg.position.set(side * 0.15, 0.31, 0)
      const boot = new THREE.Mesh(bootGeo, darkMat)
      boot.position.set(side * 0.15, 0.07, 0.025)
      bodyGroup.add(leg, boot)
    }

    const shirt = new THREE.Mesh(shirtGeo, guardBlueMat)
    shirt.position.y = 0.96

    const vest = new THREE.Mesh(vestGeo, vestMat)
    vest.position.y = 1.02

    const belt = new THREE.Mesh(beltGeo, darkMat)
    belt.position.y = 0.68

    const buckle = new THREE.Mesh(vestPocketGeo, goldMat)
    buckle.scale.set(0.65, 0.55, 1)
    buckle.position.set(0, 0.68, 0.19)

    const holster = new THREE.Mesh(holsterGeo, darkMat)
    holster.position.set(-0.31, 0.56, 0.02)

    const radio = new THREE.Mesh(radioGeo, darkMat)
    radio.position.set(0.2, 1.24, 0.19)
    const antenna = new THREE.Mesh(antennaGeo, goldMat)
    antenna.position.set(0.22, 1.36, 0.19)

    for (const side of [-1, 1]) {
      const pocket = new THREE.Mesh(vestPocketGeo, guardBlueMat)
      pocket.position.set(side * 0.15, 0.92, 0.19)
      const arm = new THREE.Mesh(armGeo, guardBlueMat)
      arm.position.set(side * 0.35, 1.0, 0.04)
      arm.rotation.x = -0.22
      const patch = new THREE.Mesh(patchGeo, whiteMat)
      patch.position.set(side * 0.42, 1.14, 0.03)
      bodyGroup.add(pocket, arm, patch)
    }

    bodyGroup.add(shirt, vest, belt, buckle, holster, radio, antenna)

    headGroup.position.y = 1.52
    const head = new THREE.Mesh(headGeo, skinMat)

    const helmetDome = new THREE.Mesh(helmetDomeGeo, helmetMat)
    helmetDome.position.set(0, 0.11, -0.01)

    const helmetRim = new THREE.Mesh(helmetRimGeo, helmetMat)
    helmetRim.position.set(0, 0.12, -0.01)

    const helmetStripe = new THREE.Mesh(stripeGeo, whiteMat)
helmetStripe.position.set(0, 0.22, -0.01)
const visor = new THREE.Mesh(visorGeo, visorMat)
visor.position.set(0, 0.06, 0.175)
headGroup.add(head, helmetDome, helmetRim, helmetStripe, visor)
bodyGroup.add(headGroup)
}
if (!hasCustomFace) {
const eyeGeo = new THREE.BoxGeometry(0.048, 0.048, 0.04)
disposables.push(eyeGeo)
const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
eyeL.position.set(-0.075, 0.02, 0.155)
const eyeR = new THREE.Mesh(eyeGeo, eyeMat)
eyeR.position.set(0.075, 0.02, 0.155)
headGroup.add(eyeL, eyeR)
}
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
const dist = Math.hypot(dx, dz)
if (8.5 > dist && dist > 0.1) {
const targetYaw = Math.atan2(dx, dz)
let headDiff = targetYaw - (bodyGroup.rotation.y + headGroup.rotation.y)
while (headDiff > Math.PI) headDiff -= Math.PI * 2
while (-Math.PI > headDiff) headDiff += Math.PI * 2
headGroup.rotation.y = Math.max(
-0.85,
Math.min(0.85, headGroup.rotation.y + headDiff * Math.min(1, dt * 8))
)
let bodyDiff = targetYaw - bodyGroup.rotation.y
while (bodyDiff > Math.PI) bodyDiff -= Math.PI * 2
while (-Math.PI > bodyDiff) bodyDiff += Math.PI * 2
bodyGroup.rotation.y += bodyDiff * Math.min(1, dt * 3.5)
} else {
headGroup.rotation.y += (0 - headGroup.rotation.y) * Math.min(1, dt * 3)
}
}
},
}
}
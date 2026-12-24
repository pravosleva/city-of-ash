import * as THREE from 'three'
import { WorldService } from '../../engine/core/WorldService'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

export const buildTrainPassengerPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  const headGroup = new THREE.Group()
  root.add(bodyGroup)

  const style = String(entity.meta.characterStyle ?? 'conductor')
  const accentColor = entity.color || 0x1e293b

  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a })
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  const crimsonMat = new THREE.MeshLambertMaterial({ color: 0x991b1b })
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
    crimsonMat,
    accentMat,
    hairMat,
  ]

  let cigaretteTipMat: THREE.MeshBasicMaterial | null = null
  let headBaseY = 1.52

  if (style === 'woman') {
    // 1. Графиня Морозова: многоярусное вечернее платье с корсетом, кружевной воротник, веер/клатч и шляпка с вуалью
    const skirtLowerGeo = new THREE.CylinderGeometry(0.28, 0.42, 0.56, 16)
    const skirtUpperGeo = new THREE.CylinderGeometry(0.2, 0.29, 0.42, 16)
    const beltGeo = new THREE.CylinderGeometry(0.205, 0.205, 0.06, 16)
    const bodiceGeo = new THREE.BoxGeometry(0.42, 0.46, 0.26)
    const collarGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.05, 14)
    const sleeveGeo = new THREE.SphereGeometry(0.11, 10, 10)
    const armGeo = new THREE.BoxGeometry(0.095, 0.38, 0.095)
    const clutchGeo = new THREE.BoxGeometry(0.18, 0.11, 0.04)
    const headGeo = new THREE.BoxGeometry(0.29, 0.31, 0.29)
    const bunGeo = new THREE.SphereGeometry(0.12, 10, 10)
    const hairSideGeo = new THREE.BoxGeometry(0.33, 0.26, 0.22)
    const hatBrimGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.025, 18)
    const hatCrownGeo = new THREE.CylinderGeometry(0.15, 0.18, 0.11, 16)
    const featherGeo = new THREE.BoxGeometry(0.035, 0.22, 0.15)
    disposables.push(
      skirtLowerGeo,
      skirtUpperGeo,
      beltGeo,
      bodiceGeo,
      collarGeo,
      sleeveGeo,
      armGeo,
      clutchGeo,
      headGeo,
      bunGeo,
      hairSideGeo,
      hatBrimGeo,
      hatCrownGeo,
      featherGeo
    )

    const skirtLower = new THREE.Mesh(skirtLowerGeo, accentMat)
    skirtLower.position.y = 0.28
    const skirtUpper = new THREE.Mesh(skirtUpperGeo, accentMat)
    skirtUpper.position.y = 0.75
    const belt = new THREE.Mesh(beltGeo, goldMat)
    belt.position.y = 0.96

    const bodice = new THREE.Mesh(bodiceGeo, accentMat)
    bodice.position.y = 1.18
    const collar = new THREE.Mesh(collarGeo, whiteMat)
    collar.position.y = 1.4

    for (const side of [-1, 1]) {
      const puff = new THREE.Mesh(sleeveGeo, accentMat)
      puff.position.set(side * 0.25, 1.32, 0.02)
      const arm = new THREE.Mesh(armGeo, skinMat)
      arm.position.set(side * 0.27, 1.08, 0.08)
      arm.rotation.x = -0.45
      bodyGroup.add(puff, arm)
    }

    // Золотистый клатч в правой руке
    const clutch = new THREE.Mesh(clutchGeo, goldMat)
    clutch.position.set(0.22, 0.92, 0.2)
    clutch.rotation.y = -0.3
    bodyGroup.add(skirtLower, skirtUpper, belt, bodice, collar, clutch)

    headBaseY = 1.56
    headGroup.position.y = headBaseY
    const head = new THREE.Mesh(headGeo, skinMat)
    const hairSide = new THREE.Mesh(hairSideGeo, hairMat)
    hairSide.position.set(0, -0.02, -0.06)
    const bun = new THREE.Mesh(bunGeo, hairMat)
    bun.position.set(0, 0.02, -0.2)

    const hatBrim = new THREE.Mesh(hatBrimGeo, darkMat)
    hatBrim.position.set(0, 0.16, 0.02)
    hatBrim.rotation.z = 0.14
    const hatCrown = new THREE.Mesh(hatCrownGeo, accentMat)
    hatCrown.position.set(-0.01, 0.22, 0.02)
    hatCrown.rotation.z = 0.14
    const feather = new THREE.Mesh(featherGeo, whiteMat)
    feather.position.set(-0.17, 0.28, -0.02)
    feather.rotation.z = 0.28

    headGroup.add(head, hairSide, bun, hatBrim, hatCrown, feather)
    bodyGroup.add(headGroup)
  } else if (style === 'top-hat') {
    // 2. Доктор Штерн: фрак с фалдами, золотая цепочка часов, монокль, трость с золотым набалдашником и высокий цилиндр
    const legGeo = new THREE.BoxGeometry(0.18, 0.62, 0.2)
    const shoeGeo = new THREE.BoxGeometry(0.19, 0.09, 0.26)
    const coatGeo = new THREE.BoxGeometry(0.56, 0.72, 0.34)
    const tailGeo = new THREE.BoxGeometry(0.52, 0.32, 0.08)
    const shirtFrontGeo = new THREE.BoxGeometry(0.2, 0.46, 0.36)
    const chainGeo = new THREE.BoxGeometry(0.22, 0.025, 0.03)
    const tieGeo = new THREE.BoxGeometry(0.13, 0.06, 0.38)
    const armGeo = new THREE.BoxGeometry(0.15, 0.5, 0.15)
    const caneShaftGeo = new THREE.CylinderGeometry(0.022, 0.018, 0.92, 8)
    const caneKnobGeo = new THREE.SphereGeometry(0.055, 10, 10)
    const headGeo = new THREE.BoxGeometry(0.32, 0.34, 0.32)
    const mustacheGeo = new THREE.BoxGeometry(0.18, 0.04, 0.04)
    const monocleGeo = new THREE.RingGeometry(0.035, 0.052, 14)
    const brimGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.03, 18)
    const cylinderGeo = new THREE.CylinderGeometry(0.175, 0.16, 0.35, 18)
    const ribbonGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.055, 18)
    disposables.push(
      legGeo,
      shoeGeo,
      coatGeo,
      tailGeo,
      shirtFrontGeo,
      chainGeo,
      tieGeo,
      armGeo,
      caneShaftGeo,
      caneKnobGeo,
      headGeo,
      mustacheGeo,
      monocleGeo,
      brimGeo,
      cylinderGeo,
      ribbonGeo
    )

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, darkMat)
      leg.position.set(side * 0.15, 0.31, 0)
      const shoe = new THREE.Mesh(shoeGeo, darkMat)
      shoe.position.set(side * 0.15, 0.045, 0.04)
      bodyGroup.add(leg, shoe)
    }

    const coat = new THREE.Mesh(coatGeo, accentMat)
    coat.position.y = 0.96
    const coatTails = new THREE.Mesh(tailGeo, accentMat)
    coatTails.position.set(0, 0.54, -0.15)
    coatTails.rotation.x = 0.14

    const shirtFront = new THREE.Mesh(shirtFrontGeo, whiteMat)
    shirtFront.position.y = 1.08

    const watchChain = new THREE.Mesh(chainGeo, goldMat)
    watchChain.position.set(0.05, 0.86, 0.185)
    watchChain.rotation.z = -0.18

    const bowTie = new THREE.Mesh(tieGeo, crimsonMat)
    bowTie.position.y = 1.28

    const leftArm = new THREE.Mesh(armGeo, accentMat)
    leftArm.position.set(-0.36, 1.0, 0.05)
    leftArm.rotation.x = -0.25

    const rightArm = new THREE.Mesh(armGeo, accentMat)
    rightArm.position.set(0.36, 1.02, 0.14)
    rightArm.rotation.x = -0.55

    // Трость с золотым набалдашником в правой руке
    const caneShaft = new THREE.Mesh(caneShaftGeo, darkMat)
    caneShaft.position.set(0.36, 0.46, 0.28)
    const caneKnob = new THREE.Mesh(caneKnobGeo, goldMat)
    caneKnob.position.set(0.36, 0.93, 0.28)

    bodyGroup.add(coat, coatTails, shirtFront, watchChain, bowTie, leftArm, rightArm, caneShaft, caneKnob)

    headBaseY = 1.52
    headGroup.position.y = headBaseY
    const head = new THREE.Mesh(headGeo, skinMat)
    const mustache = new THREE.Mesh(mustacheGeo, hairMat)
    mustache.position.set(0, -0.055, 0.17)
    const monocle = new THREE.Mesh(monocleGeo, goldMat)
    monocle.position.set(0.075, 0.02, 0.168)

    const brim = new THREE.Mesh(brimGeo, darkMat)
    brim.position.y = 0.18
    const cylinder = new THREE.Mesh(cylinderGeo, darkMat)
    cylinder.position.y = 0.36
    const ribbon = new THREE.Mesh(ribbonGeo, goldMat)
    ribbon.position.y = 0.22

    headGroup.add(head, mustache, monocle, brim, cylinder, ribbon)
    bodyGroup.add(headGroup)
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

    bodyGroup.add(leftLeg, rightLeg, coat, shirt, tie, leftArm, rightArm)

    headBaseY = 1.52
    headGroup.position.y = headBaseY
    const head = new THREE.Mesh(headGeo, skinMat)
    const sideHair = new THREE.Mesh(sideHairGeo, silverHairMat)
    sideHair.position.set(0, 0.02, -0.04)
    const glasses = new THREE.Mesh(glassesGeo, darkMat)
    glasses.position.set(0, 0.02, 0.17)
    headGroup.add(head, sideHair, glasses)
bodyGroup.add(headGroup)
} else {
// 4. Начальник поезда (проводник): китель с двумя рядами золотых пуговиц, эполеты, фуражка и тлеющая сигарета
const legGeo = new THREE.BoxGeometry(0.19, 0.62, 0.21)
const stripeGeo = new THREE.BoxGeometry(0.03, 0.6, 0.22)
const shirtTorsoGeo = new THREE.BoxGeometry(0.54, 0.68, 0.32)
const vestGeo = new THREE.BoxGeometry(0.57, 0.58, 0.35)
const epauletteGeo = new THREE.BoxGeometry(0.16, 0.04, 0.12)
const btnGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.02, 8)
btnGeo.rotateX(Math.PI / 2)
const tieGeo = new THREE.BoxGeometry(0.08, 0.28, 0.04)
const armGeo = new THREE.BoxGeometry(0.15, 0.48, 0.15)
const cigGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.14, 6)
cigGeo.rotateX(Math.PI / 2)
const cigTipGeo = new THREE.SphereGeometry(0.017, 6, 6)
const headGeo = new THREE.BoxGeometry(0.32, 0.34, 0.32)
const capTopGeo = new THREE.CylinderGeometry(0.22, 0.17, 0.12, 16)
const capBandGeo = new THREE.CylinderGeometry(0.178, 0.178, 0.05, 16)
const visorGeo = new THREE.BoxGeometry(0.26, 0.03, 0.15)
const badgeGeo = new THREE.BoxGeometry(0.08, 0.06, 0.04)
cigaretteTipMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
disposables.push(
legGeo,
stripeGeo,
shirtTorsoGeo,
vestGeo,
epauletteGeo,
btnGeo,
tieGeo,
armGeo,
cigGeo,
cigTipGeo,
headGeo,
capTopGeo,
capBandGeo,
visorGeo,
badgeGeo,
cigaretteTipMat
)
for (const side of [-1, 1]) {
const leg = new THREE.Mesh(legGeo, darkMat)
leg.position.set(side * 0.15, 0.31, 0)
const stripe = new THREE.Mesh(stripeGeo, goldMat)
stripe.position.set(side * 0.24, 0.31, 0)
bodyGroup.add(leg, stripe)
}
const shirtTorso = new THREE.Mesh(shirtTorsoGeo, whiteMat)
shirtTorso.position.y = 0.96
const vest = new THREE.Mesh(vestGeo, accentMat)
vest.position.y = 0.98
// Эполеты и два ряда золотых пуговиц
for (const side of [-1, 1]) {
const ep = new THREE.Mesh(epauletteGeo, goldMat)
ep.position.set(side * 0.24, 1.29, 0)
bodyGroup.add(ep)
for (let b = 0; 3 > b; b++) {
const btn = new THREE.Mesh(btnGeo, goldMat)
btn.position.set(side * 0.11, 1.14 - b * 0.13, 0.18)
bodyGroup.add(btn)
}
}
const tie = new THREE.Mesh(tieGeo, darkMat)
tie.position.set(0, 1.12, 0.18)
const leftArm = new THREE.Mesh(armGeo, accentMat)
leftArm.position.set(-0.35, 1.0, 0.06)
leftArm.rotation.x = -0.3
const rightArm = new THREE.Mesh(armGeo, accentMat)
rightArm.position.set(0.35, 1.02, 0.18)
rightArm.rotation.x = -1.05
// Сигарета с тлеющим огоньком в правой руке
const cig = new THREE.Mesh(cigGeo, whiteMat)
cig.position.set(0.35, 1.15, 0.38)
const cigTip = new THREE.Mesh(cigTipGeo, cigaretteTipMat)
cigTip.position.set(0.35, 1.15, 0.455)
bodyGroup.add(shirtTorso, vest, tie, leftArm, rightArm, cig, cigTip)
headBaseY = 1.52
headGroup.position.y = headBaseY
const head = new THREE.Mesh(headGeo, skinMat)
const capTop = new THREE.Mesh(capTopGeo, accentMat)
capTop.position.y = 0.22
const capBand = new THREE.Mesh(capBandGeo, darkMat)
capBand.position.y = 0.15
const visor = new THREE.Mesh(visorGeo, darkMat)
visor.position.set(0, 0.15, 0.16)
const badge = new THREE.Mesh(badgeGeo, goldMat)
badge.position.set(0, 0.22, 0.2)
headGroup.add(head, capTop, capBand, visor, badge)
bodyGroup.add(headGroup)
}
// Глаза закрепляем на голове (поворачиваются вместе с headGroup)
const eyeGeo = new THREE.BoxGeometry(0.048, 0.048, 0.04)
disposables.push(eyeGeo)
const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
eyeL.position.set(-0.075, 0.02, 0.155)
const eyeR = new THREE.Mesh(eyeGeo, eyeMat)
eyeR.position.set(0.075, 0.02, 0.155)
headGroup.add(eyeL, eyeR)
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
if (cigaretteTipMat) {
const glow = 0.65 + Math.sin(elapsed * 5.2 + phaseOffset) * 0.35
cigaretteTipMat.color.setRGB(1, 0.35 * glow, 0.05)
}
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
const dist = Math.hypot(dx, dz)
if (8 > dist && dist > 0.1) {
const targetYaw = Math.atan2(dx, dz)
// Голова быстро поворачивается прямо на игрока
let headDiff = targetYaw - (bodyGroup.rotation.y + headGroup.rotation.y)
while (headDiff > Math.PI) headDiff -= Math.PI * 2
while (-Math.PI > headDiff) headDiff += Math.PI * 2
headGroup.rotation.y = Math.max(
-0.85,
Math.min(0.85, headGroup.rotation.y + headDiff * Math.min(1, dt * 8))
)
// Корпус плавно доворачивается следом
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
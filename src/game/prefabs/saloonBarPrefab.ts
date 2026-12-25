import * as THREE from 'three'
import { WorldService } from '../../engine/core/WorldService'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

export const buildSaloonBarPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()

  const woodDarkMat = new THREE.MeshLambertMaterial({ color: 0x3b1706 })
  const woodRichMat = new THREE.MeshLambertMaterial({ color: 0x78350f })
  const woodTrimMat = new THREE.MeshLambertMaterial({ color: 0x92400e })
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b })
  const mirrorMat = new THREE.MeshLambertMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.28,
  })
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const shirtMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  const vestMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x292524 })
  const bottleGreenMat = new THREE.MeshBasicMaterial({ color: 0x10b981 })
  const bottleAmberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  const bottleRubyMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e })

  const disposables: Array<{ dispose: () => void }> = [
    woodDarkMat,
    woodRichMat,
    woodTrimMat,
    brassMat,
    mirrorMat,
    lanternGlowMat,
    shirtMat,
    vestMat,
    skinMat,
    hairMat,
    bottleGreenMat,
    bottleAmberMat,
    bottleRubyMat,
  ]

  const w = entity.size.x || 6.4
  const d = entity.size.z || 1.2

  // 1. Массивная филёнчатая барная стойка с резными пилястрами и латунной подножкой
  const baseGeo = new THREE.BoxGeometry(w, 1.06, d)
  const panelGeo = new THREE.BoxGeometry(w * 0.26, 0.72, 0.08)
  const topGeo = new THREE.BoxGeometry(w + 0.3, 0.14, d + 0.34)
  const railGeo = new THREE.CylinderGeometry(0.04, 0.04, w + 0.16, 10)
  railGeo.rotateZ(Math.PI / 2)
  const bracketGeo = new THREE.BoxGeometry(0.06, 0.22, 0.24)
  disposables.push(baseGeo, panelGeo, topGeo, railGeo, bracketGeo)

  const baseMesh = new THREE.Mesh(baseGeo, woodDarkMat)
  baseMesh.position.y = 0.53

  const topMesh = new THREE.Mesh(topGeo, woodRichMat)
  topMesh.position.y = 1.13

  const brassRail = new THREE.Mesh(railGeo, brassMat)
  brassRail.position.set(0, 0.22, d * 0.5 + 0.22)

  root.add(baseMesh, topMesh, brassRail)

  for (const px of [-w * 0.32, 0, w * 0.32]) {
    const panel = new THREE.Mesh(panelGeo, woodTrimMat)
    panel.position.set(px, 0.54, d * 0.5 + 0.02)
    const bracket = new THREE.Mesh(bracketGeo, brassMat)
    bracket.position.set(px, 0.18, d * 0.5 + 0.1)
    root.add(panel, bracket)
  }

  // 2. Буфетный стеллаж за спиной бармена с зеркалом, полками и вывеской SALOON
  const backZ = -d * 0.5 - 1.35
  const credenzaGeo = new THREE.BoxGeometry(w * 0.96, 1.05, 0.58)
  const backWallGeo = new THREE.BoxGeometry(w * 0.96, 2.35, 0.16)
  const mirrorGeo = new THREE.BoxGeometry(w * 0.76, 1.25, 0.06)
  const shelfGeo = new THREE.BoxGeometry(w * 0.86, 0.07, 0.26)
  const crownGeo = new THREE.BoxGeometry(w * 1.02, 0.24, 0.36)
  const signBoardGeo = new THREE.BoxGeometry(2.6, 0.54, 0.14)
  disposables.push(credenzaGeo, backWallGeo, mirrorGeo, shelfGeo, crownGeo, signBoardGeo)

  const credenza = new THREE.Mesh(credenzaGeo, woodDarkMat)
  credenza.position.set(0, 0.525, backZ)

  const backWall = new THREE.Mesh(backWallGeo, woodRichMat)
  backWall.position.set(0, 2.15, backZ - 0.18)

  const mirror = new THREE.Mesh(mirrorGeo, mirrorMat)
  mirror.position.set(0, 2.05, backZ - 0.08)

  const crown = new THREE.Mesh(crownGeo, woodDarkMat)
  crown.position.set(0, 3.38, backZ - 0.12)

  // Вывеска SALOON на верхнем карнизе буфета
  const signCanvas = document.createElement('canvas')
  signCanvas.width = 512
  signCanvas.height = 112
  const sCtx = signCanvas.getContext('2d')!
  sCtx.fillStyle = '#291205'
  sCtx.fillRect(0, 0, 512, 112)
  sCtx.strokeStyle = '#f59e0b'
  sCtx.lineWidth = 8
  sCtx.strokeRect(8, 8, 496, 96)
  sCtx.font = 'bold 54px serif'
  sCtx.textAlign = 'center'
  sCtx.textBaseline = 'middle'
  sCtx.fillStyle = '#fef08a'
  const barTitle = typeof entity.meta.signText === 'string' ? entity.meta.signText : '★ SALOON ★'
  sCtx.fillStyle = '#fef08a'
  sCtx.fillText(barTitle, 256, 58)
  // sCtx.fillText('★ SALOON ★', 256, 58)

  const signTex = new THREE.CanvasTexture(signCanvas)
  signTex.colorSpace = THREE.SRGBColorSpace
  const signMat = new THREE.MeshBasicMaterial({ map: signTex })
  disposables.push(signTex, signMat)

  const signBoard = new THREE.Mesh(signBoardGeo, [
    woodDarkMat,
    woodDarkMat,
    woodDarkMat,
    woodDarkMat,
    signMat,
    signMat, // Отображаем надпись с обеих сторон вывески!
  ])
  signBoard.position.set(0, 3.68, backZ - 0.06)
  if (entity.meta.signFlip) {
    signBoard.rotation.y = Math.PI
  }

  root.add(credenza, backWall, mirror, crown, signBoard)

  // Две полки с коллекционными бутылками и настенные лампы-бра
  const bottleGeo = new THREE.CylinderGeometry(0.055, 0.075, 0.34, 8)
  const neckGeo = new THREE.CylinderGeometry(0.024, 0.038, 0.14, 8)
  const sconceGeo = new THREE.CylinderGeometry(0.09, 0.06, 0.24, 8)

  // Деревянный навес-балдахин над головой бармена на резных стойках с двумя подвесными лампами
  const canopyRoofGeo = new THREE.BoxGeometry(w * 1.04, 0.16, d + 1.65)
  const canopyTrimGeo = new THREE.BoxGeometry(w * 1.06, 0.22, 0.12)
  const canopyPostGeo = new THREE.CylinderGeometry(0.065, 0.075, 2.25, 8)
  const pendantCordGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6)
  disposables.push(canopyRoofGeo, canopyTrimGeo, canopyPostGeo, pendantCordGeo)

  const canopyRoof = new THREE.Mesh(canopyRoofGeo, woodDarkMat)
  canopyRoof.position.set(0, 3.32, backZ + (d + 1.65) * 0.5 - 0.18)
  canopyRoof.rotation.x = 0.06

  const canopyFrontTrim = new THREE.Mesh(canopyTrimGeo, woodTrimMat)
  canopyFrontTrim.position.set(0, 3.18, d * 0.5 + 0.06)

  root.add(canopyRoof, canopyFrontTrim)

  for (const px of [-w * 0.46, w * 0.46]) {
    const frontPost = new THREE.Mesh(canopyPostGeo, woodDarkMat)
    frontPost.position.set(px, 2.22, d * 0.5 + 0.04)
    const backPost = new THREE.Mesh(canopyPostGeo, woodDarkMat)
    backPost.position.set(px, 2.22, backZ - 0.08)
    root.add(frontPost, backPost)
  }

  for (const lx of [-w * 0.24, w * 0.24]) {
    const cord = new THREE.Mesh(pendantCordGeo, brassMat)
    cord.position.set(lx, 2.98, -d * 0.2)
    const shade = new THREE.Mesh(sconceGeo, lanternGlowMat)
    shade.position.set(lx, 2.72, -d * 0.2)
    root.add(cord, shade)
  }

  disposables.push(bottleGeo, neckGeo, sconceGeo)

  const bottleMats = [bottleGreenMat, bottleAmberMat, bottleRubyMat]
  for (const [shelfIdx, sy] of [1.45, 2.15].entries()) {
    const shelf = new THREE.Mesh(shelfGeo, woodTrimMat)
    shelf.position.set(0, sy, backZ - 0.04)
    root.add(shelf)

    for (let b = -4; 4 >= b; b++) {
      if (b === 0) continue
      const bx = b * (w * 0.09)
      const mat = bottleMats[Math.abs(b + shelfIdx) % bottleMats.length]
      const bBody = new THREE.Mesh(bottleGeo, mat)
      bBody.position.set(bx, sy + 0.2, backZ - 0.02)
      const bNeck = new THREE.Mesh(neckGeo, mat)
      bNeck.position.set(bx, sy + 0.42, backZ - 0.02)
      root.add(bBody, bNeck)
    }
  }

  for (const lx of [-w * 0.42, w * 0.42]) {
    const lantern = new THREE.Mesh(sconceGeo, lanternGlowMat)
    lantern.position.set(lx, 2.55, backZ - 0.02)
    root.add(lantern)
  }

  // 3. Латунный кассовый аппарат, керосиновая лампа и бутылки на самой стойке
  const registerGeo = new THREE.BoxGeometry(0.46, 0.38, 0.38)
  const regTopGeo = new THREE.BoxGeometry(0.38, 0.16, 0.26)
  disposables.push(registerGeo, regTopGeo)

  const cashRegister = new THREE.Mesh(registerGeo, brassMat)
  cashRegister.position.set(-w * 0.36, 1.38, 0)
  const regTop = new THREE.Mesh(regTopGeo, woodDarkMat)
  regTop.position.set(-w * 0.36, 1.62, 0)

  const counterLantern = new THREE.Mesh(sconceGeo, lanternGlowMat)
  counterLantern.position.set(w * 0.38, 1.32, 0.1)

  root.add(cashRegister, regTop, counterLantern)

  const counterBottleOffsets = [-w * 0.16, w * 0.16, w * 0.25]
  counterBottleOffsets.forEach((bx, idx) => {
    const mat = bottleMats[idx % bottleMats.length]
    const bBody = new THREE.Mesh(bottleGeo, mat)
    bBody.position.set(bx, 1.36, 0.15)
    const bNeck = new THREE.Mesh(neckGeo, mat)
    bNeck.position.set(bx, 1.58, 0.15)
    root.add(bBody, bNeck)
  })

  // 4. Бармен за стойкой (в белой рубашке, тёмной жилетке, галстуке-боло и с усами)
  const bartenderGroup = new THREE.Group()
  bartenderGroup.position.set(0, 0, -d * 0.5 - 0.58)
  root.add(bartenderGroup)

  const torsoGeo = new THREE.BoxGeometry(0.58, 0.68, 0.34)
  const vestGeo = new THREE.BoxGeometry(0.6, 0.52, 0.36)
  const tieGeo = new THREE.BoxGeometry(0.08, 0.26, 0.04)
  const headGeo = new THREE.BoxGeometry(0.34, 0.34, 0.34)
  const hairGeo = new THREE.BoxGeometry(0.36, 0.1, 0.36)
  const mustacheGeo = new THREE.BoxGeometry(0.24, 0.05, 0.05)
  const armGeo = new THREE.BoxGeometry(0.16, 0.44, 0.16)
  disposables.push(torsoGeo, vestGeo, tieGeo, headGeo, hairGeo, mustacheGeo, armGeo)

  const torso = new THREE.Mesh(torsoGeo, shirtMat)
  torso.position.y = 0.95
  const vest = new THREE.Mesh(vestGeo, vestMat)
  vest.position.y = 0.98
  const tie = new THREE.Mesh(tieGeo, brassMat)
  tie.position.set(0, 1.1, 0.19)

  const head = new THREE.Mesh(headGeo, skinMat)
  head.position.y = 1.48
  const hair = new THREE.Mesh(hairGeo, hairMat)
  hair.position.set(0, 1.65, -0.02)
  const mustache = new THREE.Mesh(mustacheGeo, hairMat)
  mustache.position.set(0, 1.41, 0.18)

  const leftArm = new THREE.Mesh(armGeo, shirtMat)
  leftArm.position.set(-0.38, 0.95, 0.12)
  leftArm.rotation.x = -0.5

  const rightArm = new THREE.Mesh(armGeo, shirtMat)
  rightArm.position.set(0.38, 0.95, 0.18)
  rightArm.rotation.x = -0.85

  bartenderGroup.add(torso, vest, tie, head, hair, mustache, leftArm, rightArm)

  const isRobotBartender = Boolean(entity.meta.robotBartender)
  let robotRailSlide: THREE.Group | null = null

  if (isRobotBartender) {
    // Скрываем стандартного бармена
    bartenderGroup.visible = false

    // Верхний потолочный монорельс на уровне карниза буфета (y = 3.25)
    const trackGeo = new THREE.BoxGeometry(w * 0.94, 0.08, 0.14)
    const trackMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
    const carriageGeo = new THREE.BoxGeometry(0.42, 0.16, 0.24)
    const strutGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8)
    const robotBodyGeo = new THREE.CylinderGeometry(0.24, 0.2, 0.62, 12)
    const robotHeadGeo = new THREE.BoxGeometry(0.32, 0.22, 0.26)
    const visorGeo = new THREE.BoxGeometry(0.26, 0.06, 0.04)
    const visorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    const clawArmGeo = new THREE.BoxGeometry(0.08, 0.42, 0.08)

    disposables.push(
      trackGeo,
      trackMat,
      carriageGeo,
      strutGeo,
      robotBodyGeo,
      robotHeadGeo,
      visorGeo,
      visorMat,
      clawArmGeo
    )

    const railTrack = new THREE.Mesh(trackGeo, trackMat)
    railTrack.position.set(0, 3.22, -d * 0.5 - 0.55)
    root.add(railTrack)

    robotRailSlide = new THREE.Group()
    robotRailSlide.position.set(0, 3.22, -d * 0.5 - 0.55)
    root.add(robotRailSlide)

    const carriage = new THREE.Mesh(carriageGeo, brassMat)
    const strut = new THREE.Mesh(strutGeo, trackMat)
    strut.position.y = -0.45

    const robotBody = new THREE.Mesh(robotBodyGeo, trackMat)
    robotBody.position.y = -1.05

    const robotHead = new THREE.Mesh(robotHeadGeo, woodDarkMat)
    robotHead.position.y = -0.62

    const visor = new THREE.Mesh(visorGeo, visorMat)
    visor.position.set(0, -0.62, 0.14)

    const armL = new THREE.Mesh(clawArmGeo, brassMat)
    armL.position.set(-0.28, -1.02, 0.12)
    armL.rotation.x = -0.45

    const armR = new THREE.Mesh(clawArmGeo, brassMat)
    armR.position.set(0.28, -1.02, 0.12)
    armR.rotation.x = -0.45

    robotRailSlide.add(carriage, strut, robotBody, robotHead, visor, armL, armR)
  }

  // 5. Дубовые бочки по краям стойки и 3 барных табурета перед ней
  const barrelGeo = new THREE.CylinderGeometry(0.38, 0.36, 0.88, 12)
  const hoopGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.06, 12)
  const stoolSeatGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12)
  const stoolLegGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.7, 8)
  disposables.push(barrelGeo, hoopGeo, stoolSeatGeo, stoolLegGeo)

  if (!entity.meta.hideBarrels) {
    for (const bx of [-w * 0.5 - 0.6, w * 0.5 + 0.6]) {
      const barrel = new THREE.Mesh(barrelGeo, woodRichMat)
      barrel.position.set(bx, 0.44, -0.2)
      const hoop1 = new THREE.Mesh(hoopGeo, brassMat)
      hoop1.position.set(bx, 0.24, -0.2)
      const hoop2 = new THREE.Mesh(hoopGeo, brassMat)
      hoop2.position.set(bx, 0.68, -0.2)
      root.add(barrel, hoop1, hoop2)
    }
  }

  for (const sx of [-w * 0.32, 0, w * 0.32]) {
    const seat = new THREE.Mesh(stoolSeatGeo, woodRichMat)
    seat.position.set(sx, 0.72, d * 0.5 + 0.68)
    const leg = new THREE.Mesh(stoolLegGeo, woodDarkMat)
    leg.position.set(sx, 0.35, d * 0.5 + 0.68)
    root.add(seat, leg)
  }

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    engine.effect(() => {
      const isHostile = Boolean(world.flag('bartenderHostile', false).value)
      bartenderGroup.visible = !isRobotBartender && !isHostile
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
      rightArm.rotation.z = Math.sin(elapsed * 4.5) * 0.25
      bartenderGroup.position.y = Math.sin(elapsed * 2.5) * 0.02

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
const dx = player.pos.x - (entity.pos.x + bartenderGroup.position.x)
const dz = player.pos.z - (entity.pos.z + bartenderGroup.position.z)
if (9 > Math.hypot(dx, dz)) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - bartenderGroup.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
bartenderGroup.rotation.y += diff * Math.min(1, dt * 6)
}
}
},
}
}
import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { InputService } from '~/engine/core/InputService'

export const buildNightclubPrefab: PrefabBuilder = (entity, engine) => {
  const input = engine.inject(InputService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const accentColor = entity.color || 0xe11d48
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x090d16 })
  const facadeStoneMat = new THREE.MeshLambertMaterial({ color: 0x111827 })
  const interiorFloorMat = new THREE.MeshLambertMaterial({ color: 0x18181b })
  const velvetMat = new THREE.MeshLambertMaterial({ color: 0x881337 })
  const carpetMat = new THREE.MeshLambertMaterial({ color: 0x9f1239 })
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xfbbf24 })
  const neonPinkMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const neonWarmMat = new THREE.MeshBasicMaterial({ color: 0xfde047 })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 })
  const vipWindowMat = new THREE.MeshLambertMaterial({
    color: 0x881337,
    emissive: 0xbe123c,
    emissiveIntensity: 0.55,
  })
  const stageMat = new THREE.MeshLambertMaterial({
    color: 0x1e1b4b,
    emissive: 0x4c0519,
    emissiveIntensity: 0.45,
  })

  const disposables: Array<{ dispose: () => void }> = [
    wallMat,
    facadeStoneMat,
    interiorFloorMat,
    velvetMat,
    carpetMat,
    darkMetalMat,
    goldMat,
    neonPinkMat,
    neonWarmMat,
    skinMat,
    vipWindowMat,
    stageMat,
  ]

  // Габариты клуба: ширина 16м, глубина 16м, высота 1-го этажа 4.6м + 2-й VIP-этаж до 7.6м
  const W = 16
  const D = 16
  const H = 4.6

  // 1. Пол зала и красная ковровая дорожка на входе
  const floorGeo = new THREE.BoxGeometry(W, 0.08, D)
  const floor = new THREE.Mesh(floorGeo, interiorFloorMat)
  floor.position.y = 0.04

  const carpetGeo = new THREE.BoxGeometry(2.8, 0.09, 5.2)
  const carpet = new THREE.Mesh(carpetGeo, carpetMat)
  carpet.position.set(0, 0.048, D / 2 + 1.2)
  rig.add(floor, carpet)
  disposables.push(floorGeo, carpetGeo)

  // 2. Периметр стен 1-го этажа с парадным порталом и опциональным проёмом чёрного хода
  const hasBackdoor = Boolean(entity.meta.hasBackdoor)
  const backZ = -D / 2 + 0.22

  if (hasBackdoor) {
    const backWingGeo = new THREE.BoxGeometry(5.8, H, 0.45)
    const backLeft = new THREE.Mesh(backWingGeo, wallMat)
    backLeft.position.set(-5.1, H / 2, backZ)
    const backRight = new THREE.Mesh(backWingGeo, wallMat)
    backRight.position.set(5.1, H / 2, backZ)

    const backHeaderGeo = new THREE.BoxGeometry(4.4, H - 3.1, 0.45)
    const backHeader = new THREE.Mesh(backHeaderGeo, wallMat)
    backHeader.position.set(0, 3.1 + (H - 3.1) / 2, backZ)

    rig.add(backLeft, backRight, backHeader)
    disposables.push(backWingGeo, backHeaderGeo)
  } else {
    const backWallGeo = new THREE.BoxGeometry(W, H, 0.45)
    const backWall = new THREE.Mesh(backWallGeo, wallMat)
    backWall.position.set(0, H / 2, backZ)
    rig.add(backWall)
    disposables.push(backWallGeo)
  }

  const sideWallGeo = new THREE.BoxGeometry(0.45, H, D)
  const leftWall = new THREE.Mesh(sideWallGeo, wallMat)
  leftWall.position.set(-W / 2 + 0.22, H / 2, 0)
  const rightWall = new THREE.Mesh(sideWallGeo, wallMat)
  rightWall.position.set(W / 2 - 0.22, H / 2, 0)

  const frontSegmentGeo = new THREE.BoxGeometry(5.8, H, 0.5)
  const frontLeft = new THREE.Mesh(frontSegmentGeo, facadeStoneMat)
  frontLeft.position.set(-5.1, H / 2, D / 2 - 0.22)
  const frontRight = new THREE.Mesh(frontSegmentGeo, facadeStoneMat)
  frontRight.position.set(5.1, H / 2, D / 2 - 0.22)

  const headerGeo = new THREE.BoxGeometry(4.4, 1.4, 0.5)
  const frontHeader = new THREE.Mesh(headerGeo, facadeStoneMat)
  frontHeader.position.set(0, H - 0.7, D / 2 - 0.22)

  rig.add(leftWall, rightWall, frontLeft, frontRight, frontHeader)
  disposables.push(sideWallGeo, frontSegmentGeo, headerGeo)

  // 3. Солидный архитектурный декор фасада: 4 пилястры, карнизы и 2-й VIP-этаж с витражами
  const pilasterGeo = new THREE.BoxGeometry(0.55, 7.5, 0.65)
  const goldTrimGeo = new THREE.BoxGeometry(0.62, 0.18, 0.72)
  disposables.push(pilasterGeo, goldTrimGeo)

  for (const px of [-7.5, -2.4, 2.4, 7.5]) {
    const pilaster = new THREE.Mesh(pilasterGeo, wallMat)
    pilaster.position.set(px, 3.75, D / 2 + 0.05)
    const capTop = new THREE.Mesh(goldTrimGeo, goldMat)
    capTop.position.set(px, 7.45, D / 2 + 0.06)
    const capMid = new THREE.Mesh(goldTrimGeo, goldMat)
    capMid.position.set(px, 4.6, D / 2 + 0.06)
    rig.add(pilaster, capTop, capMid)
  }

  // Надстройка 2-го этажа (VIP-ложи) над входной группой
  const upperFacadeGeo = new THREE.BoxGeometry(W + 0.3, 2.9, 3.6)
  const upperFacade = new THREE.Mesh(upperFacadeGeo, facadeStoneMat)
  upperFacade.position.set(0, 6.05, D / 2 - 1.7)

  const corniceGeo = new THREE.BoxGeometry(W + 0.8, 0.26, 4.1)
  const cornice = new THREE.Mesh(corniceGeo, goldMat)
  cornice.position.set(0, 7.55, D / 2 - 1.65)

  const vipWinGeo = new THREE.BoxGeometry(2.6, 1.35, 0.16)
  disposables.push(upperFacadeGeo, corniceGeo, vipWinGeo)
  rig.add(upperFacade, cornice)

  for (const wx of [-4.9, 0, 4.9]) {
    const win = new THREE.Mesh(vipWinGeo, vipWindowMat)
    win.position.set(wx, 6.1, D / 2 + 0.12)
    rig.add(win)
  }

  // Вертикальные неоновые пилоны по бокам от входа
  const neonStripGeo = new THREE.BoxGeometry(0.12, 3.6, 0.14)
  disposables.push(neonStripGeo)
  for (const sx of [-2.4, 2.4]) {
    const strip = new THREE.Mesh(neonStripGeo, neonPinkMat)
    strip.position.set(sx, 2.2, D / 2 + 0.4)
    rig.add(strip)
  }

  // Парадный козырёк с золотой окантовкой и бархатные стойки
  const awningGeo = new THREE.BoxGeometry(4.8, 0.26, 2.2)
  const awningTrimGeo = new THREE.BoxGeometry(4.92, 0.08, 2.3)
  const awning = new THREE.Mesh(awningGeo, velvetMat)
  awning.position.set(0, 3.25, D / 2 + 1.05)
  const awningTrim = new THREE.Mesh(awningTrimGeo, goldMat)
  awningTrim.position.set(0, 3.12, D / 2 + 1.05)
  rig.add(awning, awningTrim)
  disposables.push(awningGeo, awningTrimGeo)

  const postGeo = new THREE.CylinderGeometry(0.055, 0.07, 0.98, 10)
  const ropeGeo = new THREE.BoxGeometry(2.2, 0.06, 0.06)
  disposables.push(postGeo, ropeGeo)
  for (const side of [-1, 1]) {
    const p1 = new THREE.Mesh(postGeo, goldMat)
    p1.position.set(side * 1.65, 0.49, D / 2 + 0.6)
    const p2 = new THREE.Mesh(postGeo, goldMat)
    p2.position.set(side * 1.65, 0.49, D / 2 + 2.6)
    const rope = new THREE.Mesh(ropeGeo, velvetMat)
    rope.position.set(side * 1.65, 0.84, D / 2 + 1.6)
    rope.rotation.y = Math.PI / 2
    rig.add(p1, p2, rope)
  }

  // Крупная неоновая вывеска «RED VELVET»
  let neonSignMat: THREE.MeshBasicMaterial | null = null
  if (typeof document !== 'undefined') {
    const signText = String(entity.meta.signText ?? 'RED VELVET')
    const signCanvas = document.createElement('canvas')
    signCanvas.width = 768
    signCanvas.height = 160
    const sCtx = signCanvas.getContext('2d')
    if (sCtx) {
      sCtx.fillStyle = '#05070c'
      sCtx.fillRect(0, 0, 768, 160)
      sCtx.strokeStyle = '#fbbf24'
      sCtx.lineWidth = 6
      sCtx.strokeRect(6, 6, 756, 148)
      sCtx.strokeStyle = '#e11d48'
      sCtx.lineWidth = 5
      sCtx.strokeRect(14, 14, 740, 132)

      sCtx.font = 'bold 64px sans-serif'
      sCtx.textAlign = 'center'
      sCtx.textBaseline = 'middle'
      sCtx.shadowColor = '#f43f5e'
      sCtx.shadowBlur = 22
      sCtx.fillStyle = '#fb7185'
      sCtx.fillText(signText, 384, 82)

      const signTex = new THREE.CanvasTexture(signCanvas)
      signTex.colorSpace = THREE.SRGBColorSpace
      neonSignMat = new THREE.MeshBasicMaterial({ map: signTex })
      const signGeo = new THREE.BoxGeometry(7.2, 1.35, 0.28)
      disposables.push(signTex, neonSignMat, signGeo)

      const signBoard = new THREE.Mesh(signGeo, [
        goldMat,
        goldMat,
        goldMat,
        goldMat,
        neonSignMat,
        darkMetalMat,
      ])
      signBoard.position.set(0, 4.35, D / 2 + 0.24)
      rig.add(signBoard)
    }
  }

  // 4. Интерьер — Барная стойка с неоновой подсветкой (слева в зале)
  const barBaseGeo = new THREE.BoxGeometry(1.4, 1.15, 6.2)
  const barTopGeo = new THREE.BoxGeometry(1.65, 0.12, 6.4)
  const barNeonGeo = new THREE.BoxGeometry(0.08, 0.12, 6.25)
  const shelfGeo = new THREE.BoxGeometry(0.45, 2.4, 5.6)
  disposables.push(barBaseGeo, barTopGeo, barNeonGeo, shelfGeo)

  const barBase = new THREE.Mesh(barBaseGeo, darkMetalMat)
  barBase.position.set(-4.6, 0.58, -1.2)
  const barTop = new THREE.Mesh(barTopGeo, velvetMat)
  barTop.position.set(-4.6, 1.2, -1.2)
  const barNeon = new THREE.Mesh(barNeonGeo, neonPinkMat)
  barNeon.position.set(-3.82, 0.95, -1.2)
  const barShelf = new THREE.Mesh(shelfGeo, darkMetalMat)
  barShelf.position.set(-7.1, 1.35, -1.2)
  rig.add(barBase, barTop, barNeon, barShelf)

  // 5. Интерьер — Подиум стриптиз-сцены с пилоном и танцовщицами
  const stageGeo = new THREE.CylinderGeometry(2.7, 2.9, 0.36, 24)
  const stageRimGeo = new THREE.TorusGeometry(2.75, 0.07, 8, 28)
  stageRimGeo.rotateX(Math.PI / 2)
  const poleGeo = new THREE.CylinderGeometry(0.045, 0.045, 3.8, 10)
  disposables.push(stageGeo, stageRimGeo, poleGeo)

  const stage = new THREE.Mesh(stageGeo, stageMat)
  stage.position.set(2.4, 0.18, -4.0)
  const stageRim = new THREE.Mesh(stageRimGeo, neonPinkMat)
  stageRim.position.set(2.4, 0.36, -4.0)
  const pole = new THREE.Mesh(poleGeo, goldMat)
  pole.position.set(2.4, 2.1, -4.0)
  rig.add(stage, stageRim, pole)

  const dancersGroup = new THREE.Group()
  dancersGroup.position.set(2.4, 0.36, -4.0)
  rig.add(dancersGroup)

  const torsoGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.68, 10)
  const headGeo = new THREE.SphereGeometry(0.14, 10, 10)
  const legGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.78, 8)
  disposables.push(torsoGeo, headGeo, legGeo)

  for (let i = 0; 2 > i; i++) {
    const dancer = new THREE.Group()
    const ang = i * Math.PI
    dancer.position.set(Math.cos(ang) * 0.85, 0, Math.sin(ang) * 0.85)
    dancer.rotation.y = -ang

    const legL = new THREE.Mesh(legGeo, skinMat)
    legL.position.set(-0.09, 0.39, 0)
    const legR = new THREE.Mesh(legGeo, skinMat)
    legR.position.set(0.09, 0.39, 0)
    const torso = new THREE.Mesh(torsoGeo, i === 0 ? neonPinkMat : velvetMat)
    torso.position.set(0, 1.08, 0)
    const head = new THREE.Mesh(headGeo, skinMat)
    head.position.set(0, 1.58, 0)

    dancer.add(legL, legR, torso, head)
    dancersGroup.add(dancer)
  }

  // 6. Столики с золотыми ножками и светильниками
const tableGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.08, 14)
const tableLegGeo = new THREE.CylinderGeometry(0.06, 0.25, 0.75, 8)
const lampGeo = new THREE.SphereGeometry(0.12, 8, 8)
disposables.push(tableGeo, tableLegGeo, lampGeo)
for (const tz of [-0.5, 2.8]) {
const tTop = new THREE.Mesh(tableGeo, darkMetalMat)
tTop.position.set(5.4, 0.78, tz)
const tLeg = new THREE.Mesh(tableLegGeo, goldMat)
tLeg.position.set(5.4, 0.38, tz)
const tLamp = new THREE.Mesh(lampGeo, neonWarmMat)
tLamp.position.set(5.4, 0.9, tz)
rig.add(tTop, tLeg, tLamp)
}
const phaseOffset = (entity.pos.x + entity.pos.z) * 0.4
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

// 7. Крыша клуба (потолок зала, парапет по периметру, вентблоки и внутренний свет)
  const roofGroup = new THREE.Group()
  rig.add(roofGroup)

  // Основное перекрытие крыши над залом (высота H = 4.6м)
  const mainRoofGeo = new THREE.BoxGeometry(W + 0.4, 0.32, D + 0.4)
  const mainRoof = new THREE.Mesh(mainRoofGeo, wallMat)
  mainRoof.position.set(0, H + 0.16, 0)

  // Тёмный акустический потолок внутри зала
  const ceilingGeo = new THREE.PlaneGeometry(W - 0.5, D - 0.5)
  ceilingGeo.rotateX(Math.PI / 2)
  const ceiling = new THREE.Mesh(ceilingGeo, darkMetalMat)
  ceiling.position.set(0, H - 0.02, 0)

  // Вентиляционные блоки (HVAC) на задней части крыши
  const hvacGeo = new THREE.BoxGeometry(2.4, 0.85, 1.8)
  const hvac1 = new THREE.Mesh(hvacGeo, facadeStoneMat)
  hvac1.position.set(-3.6, H + 0.72, -3.2)
  const hvac2 = new THREE.Mesh(hvacGeo, facadeStoneMat)
  hvac2.position.set(3.6, H + 0.72, -3.2)

  roofGroup.add(mainRoof, ceiling, hvac1, hvac2)
  disposables.push(mainRoofGeo, ceilingGeo, hvacGeo)

  // Парапет с золотым карнизом по боковым и заднему краям крыши (виден всегда, задаёт контур здания)
  const sideParapetGeo = new THREE.BoxGeometry(0.45, 0.65, D + 0.4)
  const sideTrimGeo = new THREE.BoxGeometry(0.52, 0.14, D + 0.48)
  const backParapetGeo = new THREE.BoxGeometry(W + 0.4, 0.65, 0.45)
  const backTrimGeo = new THREE.BoxGeometry(W + 0.48, 0.14, 0.52)
  disposables.push(sideParapetGeo, sideTrimGeo, backParapetGeo, backTrimGeo)

  for (const sx of [-W * 0.5, W * 0.5]) {
    const p = new THREE.Mesh(sideParapetGeo, facadeStoneMat)
    p.position.set(sx, H + 0.45, 0)
    const t = new THREE.Mesh(sideTrimGeo, goldMat)
    t.position.set(sx, H + 0.82, 0)
    rig.add(p, t)
  }
  const backParapet = new THREE.Mesh(backParapetGeo, facadeStoneMat)
  backParapet.position.set(0, H + 0.45, -D * 0.5)
  const backTrim = new THREE.Mesh(backTrimGeo, goldMat)
  backTrim.position.set(0, H + 0.82, -D * 0.5)
  rig.add(backParapet, backTrim)

  // Атмосферная неоновая подсветка внутри зала (подсвечивает сцену, бар и Маркуса под крышей)
  const clubPointLight = new THREE.PointLight(accentColor, 3.2, 16, 1.4)
  clubPointLight.position.set(0, H - 0.6, -1.5)
  rig.add(clubPointLight)
  disposables.push(clubPointLight)

return {
root,
disposeBindings,
onFrame: (_dt, elapsed) => {
      roofGroup.visible = input.cameraMode.value === 'fps'
      dancersGroup.rotation.y = elapsed * 0.85
      stageRim.scale.setScalar(1 + Math.sin(elapsed * 4.0) * 0.015)

      if (neonSignMat) {
        const cycle = (elapsed + phaseOffset) % 3.8
        const isFlicker =
          (cycle > 3.1 && 3.18 > cycle) || (cycle > 3.26 && 3.34 > cycle)
        neonSignMat.color.setHex(isFlicker ? 0x334155 : 0xffffff)
      }
    },
}
}
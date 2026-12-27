import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildSupermarketInteriorPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const w = entity.size.x || 15.5
  const h = entity.size.y || 5.4
  const d = entity.size.z || 8.5

  const brandColorHex = entity.color || 0x16a34a
  const brandName = String(entity.meta.brandName ?? 'Пятёрочка')
  const brandNumber = String(entity.meta.brandNumber ?? '5')

  const greenWallMat = new THREE.MeshLambertMaterial({ color: brandColorHex })
  const beigePanelMat = new THREE.MeshLambertMaterial({ color: 0xd6d3d1 })
  const woodSlatMat = new THREE.MeshLambertMaterial({ color: 0xb45309 })
  const darkFrameMat = new THREE.MeshLambertMaterial({ color: 0x18181b })
  const plinthMat = new THREE.MeshLambertMaterial({ color: 0x27272a })
  const floorTileMat = new THREE.MeshLambertMaterial({ color: 0x3f3f46 })
  const shelfSteelMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const counterRedMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c })
  const beltMat = new THREE.MeshLambertMaterial({ color: 0x09090b })
  const screenGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const ledStripMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  const bikeMetalMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const bikeTireMat = new THREE.MeshLambertMaterial({ color: 0x09090b })

  const goodsMats = [
    new THREE.MeshLambertMaterial({ color: 0xdc2626 }),
    new THREE.MeshLambertMaterial({ color: 0xf59e0b }),
    new THREE.MeshLambertMaterial({ color: 0x2563eb }),
    new THREE.MeshLambertMaterial({ color: 0x16a34a }),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }),
  ]

  const disposables: Array<{ dispose: () => void }> = [
    greenWallMat,
    beigePanelMat,
    woodSlatMat,
    darkFrameMat,
    plinthMat,
    floorTileMat,
    shelfSteelMat,
    counterRedMat,
    beltMat,
    screenGlowMat,
    ledStripMat,
    bikeMetalMat,
    bikeTireMat,
    ...goodsMats,
  ]

  // 1. Процедурная плитка наружных стен как в оригинальном магазине
  let tiledWallMat: THREE.Material = greenWallMat
  if (typeof document !== 'undefined') {
    const tileCanvas = document.createElement('canvas')
    tileCanvas.width = 256
    tileCanvas.height = 128
    const tCtx = tileCanvas.getContext('2d')
    if (tCtx) {
      const baseColorStr = '#' + brandColorHex.toString(16).padStart(6, '0')
      tCtx.fillStyle = baseColorStr
      tCtx.fillRect(0, 0, 256, 128)

      const cols = 8
      const rows = 4
      const cw = 256 / cols
      const ch = 128 / rows
      for (let r = 0; rows > r; r++) {
        for (let c = 0; cols > c; c++) {
          const isDarkAccent = (r + c * 3) % 5 === 1 || (r === 2 && c % 3 === 0)
          tCtx.fillStyle = isDarkAccent ? '#3f3f46' : baseColorStr
          tCtx.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2)
        }
      }
      const tileTex = new THREE.CanvasTexture(tileCanvas)
      tileTex.colorSpace = THREE.SRGBColorSpace
      tiledWallMat = new THREE.MeshLambertMaterial({ map: tileTex })
      disposables.push(tileTex, tiledWallMat)
    }
  }

  // 2. Полый периметр стен магазина (БЕЗ крыши над центром, чтобы сверху был виден весь торговый зал!)
  const wallThick = 0.42
  const frontZ = d * 0.5
  const backZ = -d * 0.5
  const lowerH = Math.min(3.35, h * 0.64)

  // Пол торгового зала
  const floorGeo = new THREE.BoxGeometry(w - 0.2, 0.08, d - 0.2)
  const floorMesh = new THREE.Mesh(floorGeo, floorTileMat)
  floorMesh.position.set(0, 0.04, 0)

  // Задняя и боковые стены
  const backWallGeo = new THREE.BoxGeometry(w, h, wallThick)
  const backWall = new THREE.Mesh(backWallGeo, tiledWallMat)
  backWall.position.set(0, h * 0.5, backZ + wallThick * 0.5)

  const sideWallGeo = new THREE.BoxGeometry(wallThick, h, d)
  const leftWall = new THREE.Mesh(sideWallGeo, tiledWallMat)
  leftWall.position.set(-w * 0.5 + wallThick * 0.5, h * 0.5, 0)
  const rightWall = new THREE.Mesh(sideWallGeo, tiledWallMat)
  rightWall.position.set(w * 0.5 - wallThick * 0.5, h * 0.5, 0)

  // Верхний фриз переднего фасада над входными порталами (высота от lowerH до h — проход снизу открыт!)
  const upperFrontH = h - lowerH
  const upperFrontGeo = new THREE.BoxGeometry(w, upperFrontH, wallThick)
  const upperFront = new THREE.Mesh(upperFrontGeo, tiledWallMat)
  upperFront.position.set(0, lowerH + upperFrontH * 0.5, frontZ - wallThick * 0.5)

  // Простенки переднего фасада по краям и между двумя входными порталами (оставляем два широких прохода по 2.4 м)
  const pierSideGeo = new THREE.BoxGeometry(2.1, lowerH, wallThick)
  const pierLeft = new THREE.Mesh(pierSideGeo, beigePanelMat)
  pierLeft.position.set(-w * 0.5 + 1.05, lowerH * 0.5, frontZ - wallThick * 0.5)

  const pierRight = new THREE.Mesh(pierSideGeo, woodSlatMat)
  pierRight.position.set(w * 0.5 - 1.05, lowerH * 0.5, frontZ - wallThick * 0.5)

  const pierCenterGeo = new THREE.BoxGeometry(4.4, lowerH, wallThick)
  const pierCenter = new THREE.Mesh(pierCenterGeo, beigePanelMat)
  pierCenter.position.set(0, lowerH * 0.5, frontZ - wallThick * 0.5)

  rig.add(floorMesh, backWall, leftWall, rightWall, upperFront, pierLeft, pierRight, pierCenter)
  disposables.push(floorGeo, backWallGeo, sideWallGeo, upperFrontGeo, pierSideGeo, pierCenterGeo)

  // 3. Два фирменных Г-образных входных портала со светодиодной подсветкой (с открытым проходом внутрь!)
  const buildEntryPortal = (centerX: number, portalW: number) => {
    const pH = lowerH + 0.18
    const pDepth = 1.25
    const postGeo = new THREE.BoxGeometry(0.28, pH, pDepth)
    const roofGeo = new THREE.BoxGeometry(portalW, 0.28, pDepth)
    const woodCeilingGeo = new THREE.BoxGeometry(portalW - 0.32, 0.08, pDepth - 0.16)
    const ledVertGeo = new THREE.BoxGeometry(0.08, pH - 0.1, 0.08)
    const ledHorizGeo = new THREE.BoxGeometry(portalW - 0.1, 0.08, 0.08)
    disposables.push(postGeo, roofGeo, woodCeilingGeo, ledVertGeo, ledHorizGeo)

    const leftPost = new THREE.Mesh(postGeo, darkFrameMat)
    leftPost.position.set(centerX - portalW * 0.5 + 0.14, pH * 0.5, frontZ + pDepth * 0.5)

    const canopy = new THREE.Mesh(roofGeo, darkFrameMat)
    canopy.position.set(centerX, pH - 0.14, frontZ + pDepth * 0.5)

    const woodCeiling = new THREE.Mesh(woodCeilingGeo, woodSlatMat)
    woodCeiling.position.set(centerX, pH - 0.3, frontZ + pDepth * 0.5)

    const ledVert = new THREE.Mesh(ledVertGeo, ledStripMat)
    ledVert.position.set(centerX - portalW * 0.5 + 0.04, pH * 0.5, frontZ + pDepth + 0.02)

    const ledHoriz = new THREE.Mesh(ledHorizGeo, ledStripMat)
    ledHoriz.position.set(centerX, pH - 0.14, frontZ + pDepth + 0.02)

    rig.add(leftPost, canopy, woodCeiling, ledVert, ledHoriz)
  }

  buildEntryPortal(-3.9, 3.4)
  buildEntryPortal(3.9, 3.4)

  // 4. Внутреннее устройство магазина «Пятёрочка»:
  // 4А. Прилавки-холодильники вдоль задней стены (-Z)
  const fridgeBodyGeo = new THREE.BoxGeometry(w - 2.2, 1.55, 0.9)
  const fridgeBody = new THREE.Mesh(fridgeBodyGeo, shelfSteelMat)
  fridgeBody.position.set(0, 0.78, backZ + 0.95)

  const fridgeGlassGeo = new THREE.BoxGeometry(w - 2.4, 0.75, 0.08)
  const fridgeGlass = new THREE.Mesh(fridgeGlassGeo, screenGlowMat)
  fridgeGlass.position.set(0, 1.05, backZ + 1.42)
  rig.add(fridgeBody, fridgeGlass)
  disposables.push(fridgeBodyGeo, fridgeGlassGeo)

  // 4Б. Три двусторонних торговых стеллажа с коробками товаров на 3 полках
  const rackBaseGeo = new THREE.BoxGeometry(0.95, 1.85, 2.8)
  const shelfPlateGeo = new THREE.BoxGeometry(1.06, 0.06, 2.84)
  const boxItemGeo = new THREE.BoxGeometry(0.26, 0.24, 0.32)
  disposables.push(rackBaseGeo, shelfPlateGeo, boxItemGeo)

  for (const rx of [-4.6, 0, 4.6]) {
    const rackGroup = new THREE.Group()
    rackGroup.position.set(rx, 0, -1.35)
    rig.add(rackGroup)

    const core = new THREE.Mesh(rackBaseGeo, shelfSteelMat)
    core.position.y = 0.925
    rackGroup.add(core)

    for (let level = 0; 3 > level; level++) {
      const py = 0.48 + level * 0.52
      const plate = new THREE.Mesh(shelfPlateGeo, beigePanelMat)
      plate.position.y = py
      rackGroup.add(plate)

      // Выкладка товаров с обеих сторон стеллажа
      for (let slot = 0; 6 > slot; slot++) {
        const iz = -1.1 + slot * 0.44
        const matA = goodsMats[(slot + level) % goodsMats.length]
        const matB = goodsMats[(slot + level + 2) % goodsMats.length]

        const itemL = new THREE.Mesh(boxItemGeo, matA)
        itemL.position.set(-0.36, py + 0.15, iz)
        const itemR = new THREE.Mesh(boxItemGeo, matB)
        itemR.position.set(0.36, py + 0.15, iz)
        rackGroup.add(itemL, itemR)
      }
    }
  }

  // 4В. Две обычные кассы с транспортёрной лентой и разделителем в правой части зала
  const cashDeskGeo = new THREE.BoxGeometry(1.05, 0.92, 2.1)
  const beltGeo = new THREE.BoxGeometry(0.56, 0.05, 1.55)
  const cashRegGeo = new THREE.BoxGeometry(0.38, 0.34, 0.36)
  disposables.push(cashDeskGeo, beltGeo, cashRegGeo)

  for (const cx of [2.5, 5.2]) {
    const deskGroup = new THREE.Group()
    deskGroup.position.set(cx, 0, 1.85)
    rig.add(deskGroup)

    const desk = new THREE.Mesh(cashDeskGeo, counterRedMat)
    desk.position.y = 0.46

    const belt = new THREE.Mesh(beltGeo, beltMat)
    belt.position.set(-0.14, 0.94, 0.18)

    const register = new THREE.Mesh(cashRegGeo, darkFrameMat)
    register.position.set(0.22, 1.09, -0.58)

    const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.05), screenGlowMat)
    monitor.position.set(0.22, 1.34, -0.58)

    deskGroup.add(desk, belt, register, monitor)
  }

  // 4Г. Две кассы самообслуживания (КСО) в левой части зала
  const ksoPedestalGeo = new THREE.BoxGeometry(0.75, 1.05, 0.72)
  const ksoScreenGeo = new THREE.BoxGeometry(0.46, 0.42, 0.08)
  const ksoBagShelfGeo = new THREE.BoxGeometry(0.55, 0.08, 0.58)
disposables.push(ksoPedestalGeo, ksoScreenGeo, ksoBagShelfGeo)
for (const kx of [-5.2, -2.6]) {
const ksoGroup = new THREE.Group()
ksoGroup.position.set(kx, 0, 1.95)
rig.add(ksoGroup)
const pedestal = new THREE.Mesh(ksoPedestalGeo, darkFrameMat)
pedestal.position.y = 0.525
const screen = new THREE.Mesh(ksoScreenGeo, screenGlowMat)
screen.position.set(0, 1.32, 0.12)
screen.rotation.x = -0.32
const bagShelf = new THREE.Mesh(ksoBagShelfGeo, shelfSteelMat)
bagShelf.position.set(0.62, 0.78, 0)
ksoGroup.add(pedestal, screen, bagShelf)
}
// 5. Фирменная вывеска «Пятёрочка» и боковой логотип-лайтбокс
if (typeof document !== 'undefined') {
const signCanvas = document.createElement('canvas')
signCanvas.width = 1024
signCanvas.height = 256
const ctx = signCanvas.getContext('2d')
if (ctx) {
ctx.clearRect(0, 0, 1024, 256)
const cx = 156
const cy = 132
const r = 88
ctx.beginPath()
ctx.arc(cx, cy, r + 8, 0, Math.PI * 2)
ctx.fillStyle = '#ffffff'
ctx.fill()
ctx.beginPath()
ctx.arc(cx, cy, r, 0, Math.PI * 2)
ctx.fillStyle = '#dc2626'
ctx.fill()
ctx.save()
ctx.translate(cx + 12, cy - r + 8)
ctx.rotate(-0.35)
ctx.beginPath()
ctx.ellipse(0, 0, 34, 15, 0, 0, Math.PI * 2)
ctx.fillStyle = '#22c55e'
ctx.fill()
ctx.lineWidth = 4
ctx.strokeStyle = '#ffffff'
ctx.stroke()
ctx.restore()
ctx.fillStyle = '#ffffff'
ctx.font = 'bold 124px sans-serif'
ctx.textAlign = 'center'
ctx.textBaseline = 'middle'
ctx.fillText(brandNumber, cx, cy + 8)
ctx.textAlign = 'left'
ctx.font = 'bold 104px sans-serif'
ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
ctx.shadowBlur = 12
ctx.shadowOffsetY = 5
ctx.fillStyle = '#ffffff'
ctx.fillText(brandName, 276, 138)
const signTex = new THREE.CanvasTexture(signCanvas)
signTex.colorSpace = THREE.SRGBColorSpace
const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true })
const signGeo = new THREE.PlaneGeometry(Math.min(w * 0.72, 11.2), 2.1)
disposables.push(signTex, signMat, signGeo)
const frontSign = new THREE.Mesh(signGeo, signMat)
frontSign.position.set(0.2, lowerH + (h - lowerH) * 0.52, frontZ + 0.08)
rig.add(frontSign)
}
const badgeCanvas = document.createElement('canvas')
badgeCanvas.width = 256
badgeCanvas.height = 256
const bCtx = badgeCanvas.getContext('2d')
if (bCtx) {
bCtx.beginPath()
bCtx.arc(128, 132, 108, 0, Math.PI * 2)
bCtx.fillStyle = '#ffffff'
bCtx.fill()
bCtx.beginPath()
bCtx.arc(128, 132, 98, 0, Math.PI * 2)
bCtx.fillStyle = '#dc2626'
bCtx.fill()
bCtx.fillStyle = '#22c55e'
bCtx.beginPath()
bCtx.ellipse(142, 34, 38, 16, -0.35, 0, Math.PI * 2)
bCtx.fill()
bCtx.fillStyle = '#ffffff'
bCtx.font = 'bold 142px sans-serif'
bCtx.textAlign = 'center'
bCtx.textBaseline = 'middle'
bCtx.fillText(brandNumber, 128, 140)
const badgeTex = new THREE.CanvasTexture(badgeCanvas)
badgeTex.colorSpace = THREE.SRGBColorSpace
const badgeMat = new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true })
const badgeGeo = new THREE.PlaneGeometry(1.55, 1.55)
disposables.push(badgeTex, badgeMat, badgeGeo)
const sideBadge = new THREE.Mesh(badgeGeo, badgeMat)
sideBadge.position.set(-w * 0.5 - 0.08, lowerH + (h - lowerH) * 0.5, d * 0.25)
sideBadge.rotation.y = -Math.PI / 2
rig.add(sideBadge)
}
}
// 6. Велопарковка у левого угла фасада
const wheelGeo = new THREE.TorusGeometry(0.32, 0.04, 6, 14)
const frameBarGeo = new THREE.BoxGeometry(0.75, 0.045, 0.045)
const forkGeo = new THREE.BoxGeometry(0.045, 0.55, 0.045)
disposables.push(wheelGeo, frameBarGeo, forkGeo)
for (let b = 0; 3 > b; b++) {
const bike = new THREE.Group()
bike.position.set(-w * 0.5 - 0.55 + b * 0.36, 0, frontZ + 0.55 + b * 0.14)
bike.rotation.y = 0.25
const wFront = new THREE.Mesh(wheelGeo, bikeTireMat)
wFront.position.set(0.38, 0.36, 0)
const wBack = new THREE.Mesh(wheelGeo, bikeTireMat)
wBack.position.set(-0.38, 0.36, 0)
const topBar = new THREE.Mesh(frameBarGeo, bikeMetalMat)
topBar.position.set(0, 0.62, 0)
const fork = new THREE.Mesh(forkGeo, bikeMetalMat)
fork.position.set(0.32, 0.55, 0)
fork.rotation.z = 0.22
bike.add(wFront, wBack, topBar, fork)
rig.add(bike)
}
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
}
}
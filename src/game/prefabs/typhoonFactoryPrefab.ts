import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

function createTyphoonSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  // Синие дуги-волны слева и справа как на логотипе «ТАЙФУН»
  ctx.strokeStyle = '#1d4ed8'
  ctx.lineWidth = 6
  for (let i = 0; 3 > i; i++) {
    ctx.beginPath()
    ctx.arc(92, 64, 26 + i * 11, Math.PI * 0.65, Math.PI * 1.35)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(420, 64, 26 + i * 11, -Math.PI * 0.35, Math.PI * 0.35)
    ctx.stroke()
  }

  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 58px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ТАЙФУН', 256, 66)

  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

export const buildTyphoonFactoryPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  // Габариты главного корпуса завода «Тайфун» (вдоль X — длина фасада, вдоль Z — глубина)
  const w = entity.size.x || 44
  const h = entity.size.y || 9.2
  const d = entity.size.z || 22

  const wallLightMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
  const wallSideMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  const brandBlueMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 })
  const darkRoofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.36,
  })
  const signTex = createTyphoonSignTexture()
  const signMat = new THREE.MeshBasicMaterial({
    map: signTex,
    transparent: true,
    side: THREE.DoubleSide,
  })

  const disposables: Array<{ dispose: () => void }> = [
    wallLightMat,
    wallSideMat,
    brandBlueMat,
    darkRoofMat,
    glassMat,
    signMat,
    signTex,
  ]

  // 1. Полый периметр 4-этажного главного корпуса (БЕЗ крыши над центром, чтобы сверху и изнутри был полный обзор!)
  const wallThick = 0.65
  const doorGap = 7.4 // центральный проём ворот в передней стене (+Z)

  // Задняя стена (-Z)
  const backGeo = new THREE.BoxGeometry(w, h, wallThick)
  const backWall = new THREE.Mesh(backGeo, wallSideMat)
  backWall.position.set(0, h * 0.5, -d * 0.5 + wallThick * 0.5)

  // Боковые стены (-X и +X)
  const sideGeo = new THREE.BoxGeometry(wallThick, h, d)
  const leftWall = new THREE.Mesh(sideGeo, wallSideMat)
  leftWall.position.set(-w * 0.5 + wallThick * 0.5, h * 0.5, 0)
  const rightWall = new THREE.Mesh(sideGeo, wallSideMat)
  rightWall.position.set(w * 0.5 - wallThick * 0.5, h * 0.5, 0)

  // Передняя фасадная стена (+Z) из двух крыльев и надвратной перемычки
  const wingW = (w - doorGap) * 0.5
  const frontWingGeo = new THREE.BoxGeometry(wingW, h, wallThick)
  const frontL = new THREE.Mesh(frontWingGeo, wallLightMat)
  frontL.position.set(-(doorGap * 0.5 + wingW * 0.5), h * 0.5, d * 0.5 - wallThick * 0.5)
  const frontR = new THREE.Mesh(frontWingGeo, wallLightMat)
  frontR.position.set(doorGap * 0.5 + wingW * 0.5, h * 0.5, d * 0.5 - wallThick * 0.5)

  const lintelH = h - 4.1
  const lintelGeo = new THREE.BoxGeometry(doorGap, lintelH, wallThick)
  const lintel = new THREE.Mesh(lintelGeo, brandBlueMat)
  lintel.position.set(0, 4.1 + lintelH * 0.5, d * 0.5 - wallThick * 0.5)

  // Декоративный карниз по верхнему краю периметра (не закрывает внутренний зал!)
  const corniceXGeo = new THREE.BoxGeometry(w + 0.5, 0.45, 0.9)
  const corniceZGeo = new THREE.BoxGeometry(0.9, 0.45, d + 0.5)
  const cN = new THREE.Mesh(corniceXGeo, darkRoofMat)
  cN.position.set(0, h + 0.1, -d * 0.5)
  const cS = new THREE.Mesh(corniceXGeo, darkRoofMat)
  cS.position.set(0, h + 0.1, d * 0.5)
  const cW = new THREE.Mesh(corniceZGeo, darkRoofMat)
  cW.position.set(-w * 0.5, h + 0.1, 0)
  const cE = new THREE.Mesh(corniceZGeo, darkRoofMat)
  cE.position.set(w * 0.5, h + 0.1, 0)

  // 2. Вертикальные синие пилоны как на фото завода «Тайфун» (слева, по центру и на правом углу)
  const pylonGeo = new THREE.BoxGeometry(2.4, h + 0.8, 0.95)
  for (const px of [-w * 0.46, -w * 0.14, w * 0.46]) {
    const pylon = new THREE.Mesh(pylonGeo, brandBlueMat)
    pylon.position.set(px, (h + 0.8) * 0.5, d * 0.5 + 0.15)
    rig.add(pylon)
  }

  // 3. Ленточное остекление 3 ярусов на переднем фасаде
  const winStripGeo = new THREE.BoxGeometry(wingW - 2.6, 0.95, 0.12)
  for (const wy of [2.4, 4.9, 7.3]) {
    const wL = new THREE.Mesh(winStripGeo, glassMat)
    wL.position.set(-(doorGap * 0.5 + wingW * 0.5), wy, d * 0.5 + 0.05)
    const wR = new THREE.Mesh(winStripGeo, glassMat)
    wR.position.set(doorGap * 0.5 + wingW * 0.5, wy, d * 0.5 + 0.05)
    rig.add(wL, wR)
  }

  // 4. Выступающая 2-этажная сине-белая проходная слева с крышной вывеской «ТАЙФУН» (как на фото)
  const gatehouseW = 9.4
  const gatehouseH = 5.4
  const gatehouseD = 5.2
  const ghGroup = new THREE.Group()
  ghGroup.position.set(-w * 0.34, 0, d * 0.5 + gatehouseD * 0.5 - 0.2)
  rig.add(ghGroup)

  const ghBodyGeo = new THREE.BoxGeometry(gatehouseW, gatehouseH, gatehouseD)
  const ghBody = new THREE.Mesh(ghBodyGeo, wallLightMat)
  ghBody.position.y = gatehouseH * 0.5

  const ghCenterStripeGeo = new THREE.BoxGeometry(3.4, gatehouseH + 0.1, gatehouseD + 0.18)
  const ghStripe = new THREE.Mesh(ghCenterStripeGeo, brandBlueMat)
  ghStripe.position.y = gatehouseH * 0.5

  const signBoardGeo = new THREE.PlaneGeometry(7.6, 1.9)
  const signBoard = new THREE.Mesh(signBoardGeo, signMat)
  signBoard.position.set(0, gatehouseH + 1.05, gatehouseD * 0.35)

  ghGroup.add(ghBody, ghStripe, signBoard)

  // 5. Памятная стела-обелиск перед фасадом завода (как на площади перед заводом «Тайфун» на фото)
  const steleGroup = new THREE.Group()
  steleGroup.position.set(w * 0.18, 0, d * 0.5 + 3.6)
  rig.add(steleGroup)

  const steleBaseGeo = new THREE.BoxGeometry(2.2, 0.7, 2.2)
  const steleBase = new THREE.Mesh(steleBaseGeo, darkRoofMat)
  steleBase.position.y = 0.35

  const steleShaftGeo = new THREE.CylinderGeometry(0.24, 0.46, 4.6, 4)
  const steleShaft = new THREE.Mesh(steleShaftGeo, darkRoofMat)
  steleShaft.position.y = 2.9

  steleGroup.add(steleBase, steleShaft)

  disposables.push(
    backGeo,
    sideGeo,
    frontWingGeo,
    lintelGeo,
    corniceXGeo,
    corniceZGeo,
    pylonGeo,
    winStripGeo,
    ghBodyGeo,
    ghCenterStripeGeo,
    signBoardGeo,
    steleBaseGeo,
    steleShaftGeo
  )

  rig.add(backWall, leftWall, rightWall, frontL, frontR, lintel, cN, cS, cW, cE)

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
  }
}

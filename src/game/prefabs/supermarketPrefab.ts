import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildSupermarketPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const w = entity.size.x || 16
  const h = entity.size.y || 5.4
  const d = entity.size.z || 10

  const brandColorHex = entity.color || 0x16a34a
  const brandName = String(entity.meta.brandName ?? 'Пятёрочка')
  const brandNumber = String(entity.meta.brandNumber ?? '5')

  const greenWallMat = new THREE.MeshLambertMaterial({ color: brandColorHex })
  const beigePanelMat = new THREE.MeshLambertMaterial({ color: 0xd6d3d1 })
  const woodSlatMat = new THREE.MeshLambertMaterial({ color: 0xb45309 })
  const darkFrameMat = new THREE.MeshLambertMaterial({ color: 0x18181b })
  const plinthMat = new THREE.MeshLambertMaterial({ color: 0x27272a })
  const glassMat = new THREE.MeshLambertMaterial({
    color: 0x0f172a,
    emissive: 0x1e293b,
    emissiveIntensity: 0.45,
  })
  const ledStripMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  const bikeMetalMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const bikeTireMat = new THREE.MeshLambertMaterial({ color: 0x09090b })

  const disposables: Array<{ dispose: () => void }> = [
    greenWallMat,
    beigePanelMat,
    woodSlatMat,
    darkFrameMat,
    plinthMat,
    glassMat,
    ledStripMat,
    bikeMetalMat,
    bikeTireMat,
  ]

  // 1. Основной корпус магазина с процедурной плиткой (зелёные и графитовые квадраты как на фото)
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

  const bodyGeo = new THREE.BoxGeometry(w, h, d)
  const body = new THREE.Mesh(bodyGeo, [
    tiledWallMat,
    tiledWallMat,
    darkFrameMat,
    plinthMat,
    tiledWallMat,
    tiledWallMat,
  ])
  body.position.y = h * 0.5
  rig.add(body)
  disposables.push(bodyGeo)

  // 2. Светло-бежевая фасадная зона входа и деревянная обшивка витрин (нижние 3.3м фасада)
  const lowerH = Math.min(3.35, h * 0.64)
  const frontZ = d * 0.5
  const leftZoneW = w * 0.42
  const rightZoneW = w * 0.52

  const leftFacadeGeo = new THREE.BoxGeometry(leftZoneW, lowerH, 0.16)
  const leftFacade = new THREE.Mesh(leftFacadeGeo, beigePanelMat)
  leftFacade.position.set(-w * 0.5 + leftZoneW * 0.5 + 0.35, lowerH * 0.5, frontZ + 0.06)

  const rightWoodGeo = new THREE.BoxGeometry(rightZoneW, lowerH, 0.16)
  const rightWood = new THREE.Mesh(rightWoodGeo, woodSlatMat)
  rightWood.position.set(w * 0.5 - rightZoneW * 0.5 - 0.35, lowerH * 0.5, frontZ + 0.06)

  rig.add(leftFacade, rightWood)
  disposables.push(leftFacadeGeo, rightWoodGeo)

  // 3. Два Г-образных входных портала со светодиодной белой подсветкой и стеклянной группой
  const buildEntryPortal = (centerX: number, portalW: number) => {
    const pH = lowerH + 0.18
    const pDepth = 1.25
    const postGeo = new THREE.BoxGeometry(0.28, pH, pDepth)
    const roofGeo = new THREE.BoxGeometry(portalW, 0.28, pDepth)
    const woodCeilingGeo = new THREE.BoxGeometry(portalW - 0.32, 0.08, pDepth - 0.16)
    const ledVertGeo = new THREE.BoxGeometry(0.08, pH - 0.1, 0.08)
    const ledHorizGeo = new THREE.BoxGeometry(portalW - 0.1, 0.08, 0.08)
    const doorGeo = new THREE.BoxGeometry(portalW * 0.56, pH * 0.78, 0.14)
    const podiumGeo = new THREE.BoxGeometry(portalW + 0.4, 0.24, 1.8)
    disposables.push(
      postGeo,
      roofGeo,
      woodCeilingGeo,
      ledVertGeo,
      ledHorizGeo,
      doorGeo,
      podiumGeo
    )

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

    const glassDoor = new THREE.Mesh(doorGeo, glassMat)
    glassDoor.position.set(centerX + 0.15, pH * 0.39 + 0.12, frontZ + 0.14)

    const podium = new THREE.Mesh(podiumGeo, plinthMat)
    podium.position.set(centerX, 0.12, frontZ + 0.9)

    rig.add(leftPost, canopy, woodCeiling, ledVert, ledHoriz, glassDoor, podium)
  }

  buildEntryPortal(-w * 0.24, w * 0.38)
  buildEntryPortal(w * 0.26, w * 0.36)

  // 4. Оригинальная вывеска с круглым красным логотипом «5» с зелёным листком и надписью «Пятёрочка»
  if (typeof document !== 'undefined') {
    const signCanvas = document.createElement('canvas')
    signCanvas.width = 1024
    signCanvas.height = 256
    const ctx = signCanvas.getContext('2d')
    if (ctx) {
      ctx.clearRect(0, 0, 1024, 256)

      // Круглый красный медальон логотипа с белой обводкой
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

      // Зелёный листок сверху логотипа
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

      // Белая цифра «5» внутри круга
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 124px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(brandNumber, cx, cy + 8)

      // Белая объёмная надпись «Пятёрочка» справа от логотипа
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
      frontSign.position.set(0.2, lowerH + (h - lowerH) * 0.52, frontZ + 0.14)
      rig.add(frontSign)
    }

    // Круглый боковой логотип-лайтбокс на левом фасаде (как на фото)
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

  // 5. Велопарковка с 3 велосипедами у левого угла фасада (как на референсе)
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
import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildPanelHousePrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const w = entity.size.x || 24
  const h = entity.size.y || 22
  const d = entity.size.z || 7.5
  const floors = Math.max(5, Math.min(16, Number(entity.meta.floors ?? 12)))
  const sections = Math.max(2, Math.min(6, Number(entity.meta.sections ?? 4)))
  const isUnfinished = Boolean(entity.meta.unfinished)
  const baseWallColor = entity.color || (isUnfinished ? 0x94a3b8 : 0xcbd5e1)

  const wallMat = new THREE.MeshLambertMaterial({ color: baseWallColor })
  const concreteSlabMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const darkTrimMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const rebarMat = new THREE.MeshLambertMaterial({ color: 0x7c2d12 })
  const scaffoldMat = new THREE.MeshLambertMaterial({ color: 0xd97706 })
  const palletMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c })
  const shopBaseMat = new THREE.MeshLambertMaterial({ color: 0x7f1d1d })
  const shopSignMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })

  const disposables: Array<{ dispose: () => void }> = [
    wallMat,
    concreteSlabMat,
    roofMat,
    darkTrimMat,
    rebarMat,
    scaffoldMat,
    palletMat,
    shopBaseMat,
    shopSignMat,
  ]

  // Для недостроенного дома нижние ~65% — коробка с пустыми проёмами, верхние ~35% — голые плиты, колонны и арматура
  const openFloorsCount = isUnfinished ? Math.max(2, Math.round(floors * 0.35)) : 0
  const builtFloorsCount = Math.max(3, floors - openFloorsCount)
  const builtH = isUnfinished ? h * (builtFloorsCount / floors) : h

  // 1. Основной панельный корпус
  const bodyGeo = new THREE.BoxGeometry(w, builtH, d)
  let bodyMat: THREE.Material | THREE.Material[] = wallMat

  if (typeof document !== 'undefined') {
    const texW = 512
    const texH = 512
    const canvas = document.createElement('canvas')
    canvas.width = texW
    canvas.height = texH
    const ctx = canvas.getContext('2d')

    if (ctx) {
      ctx.fillStyle = isUnfinished ? '#94a3b8' : '#cbd5e1'
      ctx.fillRect(0, 0, texW, texH)

      const colsPerSection = 3
      const totalCols = sections * colsPerSection
      const cellW = texW / totalCols
      const cellH = texH / builtFloorsCount

      ctx.strokeStyle = '#475569'
      ctx.lineWidth = 2
      for (let f = 0; builtFloorsCount >= f; f++) {
        const y = Math.round(f * cellH)
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(texW, y)
        ctx.stroke()
      }
      for (let c = 0; totalCols >= c; c++) {
        const x = Math.round(c * cellW)
        ctx.lineWidth = c % colsPerSection === 0 ? 3 : 1.5
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, texH)
        ctx.stroke()
      }

      const seedBase = Math.abs(Math.round(entity.pos.x * 17 + entity.pos.z * 31))
      const rowLimit = isUnfinished ? builtFloorsCount : builtFloorsCount - 1
      for (let f = 0; rowLimit > f; f++) {
        const yTop = f * cellH
        for (let c = 0; totalCols > c; c++) {
          const xLeft = c * cellW
          const colInSec = c % colsPerSection
          const isLoggia = colInSec === 1

          const hash = (seedBase + f * 37 + c * 13) % 19
          const isLit = !isUnfinished && (hash === 2 || hash === 7 || hash === 14)

          if (isLoggia) {
            ctx.fillStyle = isUnfinished ? '#64748b' : '#94a3b8'
            ctx.fillRect(xLeft + 2, yTop + cellH * 0.45, cellW - 4, cellH * 0.5)
            ctx.fillStyle = isUnfinished ? '#090d16' : isLit ? '#fde68a' : '#1e293b'
            ctx.fillRect(xLeft + 4, yTop + 4, cellW - 8, cellH * 0.44)
          } else {
            const winW = cellW * 0.56
            const winH = cellH * 0.54
            const wx = xLeft + (cellW - winW) * 0.5
            const wy = yTop + (cellH - winH) * 0.42
            ctx.fillStyle = isUnfinished ? '#05080f' : isLit ? '#fef08a' : '#0f172a'
            ctx.fillRect(wx, wy, winW, winH)
            if (!isUnfinished) {
              ctx.strokeStyle = '#cbd5e1'
              ctx.lineWidth = 1.5
              ctx.beginPath()
              ctx.moveTo(wx + winW * 0.5, wy)
              ctx.lineTo(wx + winW * 0.5, wy + winH)
              ctx.stroke()
            }
          }
        }
      }

      const facadeTex = new THREE.CanvasTexture(canvas)
      facadeTex.colorSpace = THREE.SRGBColorSpace
      const facadeMat = new THREE.MeshLambertMaterial({ map: facadeTex })
      disposables.push(facadeTex, facadeMat)

      bodyMat = [wallMat, wallMat, roofMat, darkTrimMat, facadeMat, facadeMat]
    }
  }

  const body = new THREE.Mesh(bodyGeo, bodyMat)
  body.position.y = builtH * 0.5
  rig.add(body)
  disposables.push(bodyGeo)

  if (isUnfinished) {
    // 2A. Недостроенные верхние этажи: голые бетонные перекрытия, колонны, арматура и леса
    const openTotalH = h - builtH
    const floorStepH = openTotalH / openFloorsCount
    const slabGeo = new THREE.BoxGeometry(w + 0.24, 0.24, d + 0.24)
    const colGeo = new THREE.BoxGeometry(0.42, floorStepH, 0.42)
    const rebarGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.35, 6)
    const palletGeo = new THREE.BoxGeometry(1.3, 0.85, 1.1)
    disposables.push(slabGeo, colGeo, rebarGeo, palletGeo)

    const colCols = Math.max(3, sections * 2 + 1)
    const colStepX = (w - 0.7) / (colCols - 1)
    const colStartX = -w * 0.5 + 0.35

    for (let ofIdx = 0; openFloorsCount > ofIdx; ofIdx++) {
      const floorBaseY = builtH + ofIdx * floorStepH

      // Бетонная плита перекрытия
      const slab = new THREE.Mesh(slabGeo, concreteSlabMat)
      slab.position.y = floorBaseY + 0.12
      rig.add(slab)

      // На самом верхнем уровне последний пролёт делаем частично перекрытым (ступенчатый недострой)
      const isTopOpenLevel = ofIdx === openFloorsCount - 1
      const activeCols = isTopOpenLevel ? Math.max(2, colCols - 2) : colCols

      for (let ci = 0; activeCols > ci; ci++) {
        const cx = colStartX + ci * colStepX
        for (const cz of [-d * 0.5 + 0.35, 0, d * 0.5 - 0.35]) {
          if (!isTopOpenLevel) {
            const col = new THREE.Mesh(colGeo, concreteSlabMat)
            col.position.set(cx, floorBaseY + floorStepH * 0.5, cz)
            rig.add(col)
          } else {
            // На самом верху торчат пучки стальной арматуры из колонн
            for (const [rxOff, rzOff] of [
              [-0.1, -0.1],
              [0.1, -0.1],
              [-0.1, 0.1],
              [0.1, 0.1],
            ]) {
              const rebar = new THREE.Mesh(rebarGeo, rebarMat)
              rebar.position.set(cx + rxOff, floorBaseY + 0.75, cz + rzOff)
              rig.add(rebar)
            }
          }
        }
      }

      // Паллеты с кирпичом на перекрытии
      if (ofIdx === 0) {
        const pallet1 = new THREE.Mesh(palletGeo, palletMat)
        pallet1.position.set(-w * 0.25, floorBaseY + 0.65, d * 0.2)
        const pallet2 = new THREE.Mesh(palletGeo, palletMat)
        pallet2.position.set(w * 0.15, floorBaseY + 0.65, -d * 0.18)
        rig.add(pallet1, pallet2)
      }
    }

    // Выступающее монолитное ядро лифтовой шахты (выше верхнего перекрытия)
    const coreShaftGeo = new THREE.BoxGeometry(2.6, openTotalH + 1.8, 2.8)
    const coreShaft = new THREE.Mesh(coreShaftGeo, concreteSlabMat)
    coreShaft.position.set(0, builtH + (openTotalH + 1.8) * 0.5, 0)
    rig.add(coreShaft)
    disposables.push(coreShaftGeo)

    // Строительные леса вдоль переднего фасада
    const scafVertGeo = new THREE.CylinderGeometry(0.045, 0.045, builtH + floorStepH, 6)
    const scafHorizGeo = new THREE.BoxGeometry(w + 0.4, 0.08, 0.75)
    disposables.push(scafVertGeo, scafHorizGeo)

    const scafZ = d * 0.5 + 0.45
    const postsCount = Math.max(4, sections * 2 + 1)
    const postStep = w / (postsCount - 1)
    for (let pi = 0; postsCount > pi; pi++) {
      const px = -w * 0.5 + pi * postStep
      const v1 = new THREE.Mesh(scafVertGeo, scaffoldMat)
      v1.position.set(px, (builtH + floorStepH) * 0.5, scafZ - 0.3)
      const v2 = new THREE.Mesh(scafVertGeo, scaffoldMat)
      v2.position.set(px, (builtH + floorStepH) * 0.5, scafZ + 0.3)
      rig.add(v1, v2)
    }

    for (let levelY = 3.2; builtH + floorStepH >= levelY; levelY += 3.2) {
      const plank = new THREE.Mesh(scafHorizGeo, scaffoldMat)
      plank.position.set(0, levelY, scafZ)
      rig.add(plank)
    }
  } else {
    // 2B. Обычный жилой дом: парапет крыши и лифтовые надстройки
    const parapetGeo = new THREE.BoxGeometry(w + 0.3, 0.55, d + 0.3)
    const parapet = new THREE.Mesh(parapetGeo, roofMat)
    parapet.position.y = h + 0.25
    rig.add(parapet)
    disposables.push(parapetGeo)

    const shaftGeo = new THREE.BoxGeometry(2.1, 1.35, 2.2)
    const shaftCapGeo = new THREE.BoxGeometry(2.7, 0.16, 2.8)
    disposables.push(shaftGeo, shaftCapGeo)

    const stepX = w / sections
    const startX = -w * 0.5 + stepX * 0.5
    for (let s = 0; sections > s; s++) {
      const sx = startX + s * stepX
      const shaft = new THREE.Mesh(shaftGeo, wallMat)
      shaft.position.set(sx, h + 0.85, 0)
      const cap = new THREE.Mesh(shaftCapGeo, darkTrimMat)
      cap.position.set(sx, h + 1.58, 0)
      rig.add(shaft, cap)
    }

    // 3. Пристройка магазина «24» на первом этаже с левого края фасада
    if (entity.meta.withShop !== false) {
      const shopW = Math.min(w * 0.34, 7.2)
      const shopGeo = new THREE.BoxGeometry(shopW, 2.8, 1.3)
      const shop = new THREE.Mesh(shopGeo, shopBaseMat)
      shop.position.set(-w * 0.5 + shopW * 0.5 + 0.4, 1.4, d * 0.5 + 0.55)

      const signGeo = new THREE.BoxGeometry(1.5, 0.55, 0.12)
      const sign = new THREE.Mesh(signGeo, shopSignMat)
      sign.position.set(-w * 0.5 + 1.8, 2.35, d * 0.5 + 1.22)
rig.add(shop, sign)
disposables.push(shopGeo, signGeo)
}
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

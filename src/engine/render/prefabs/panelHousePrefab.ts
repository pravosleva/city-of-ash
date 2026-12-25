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
  const baseWallColor = entity.color || 0xcbd5e1

  const wallMat = new THREE.MeshLambertMaterial({ color: baseWallColor })
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const darkTrimMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const shopBaseMat = new THREE.MeshLambertMaterial({ color: 0x7f1d1d })
  const shopSignMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })

  const disposables: Array<{ dispose: () => void }> = [
    wallMat,
    roofMat,
    darkTrimMat,
    shopBaseMat,
    shopSignMat,
  ]

  // 1. Основной корпус панельного дома
  const bodyGeo = new THREE.BoxGeometry(w, h, d)
  let bodyMat: THREE.Material | THREE.Material[] = wallMat

  // Процедурная текстура фасада (панельные швы, окна, застеклённые лоджии, тёплый свет в окнах)
  if (typeof document !== 'undefined') {
    const texW = 512
    const texH = 512
    const canvas = document.createElement('canvas')
    canvas.width = texW
    canvas.height = texH
    const ctx = canvas.getContext('2d')

    if (ctx) {
      // Базовый бетонный цвет панелей
      ctx.fillStyle = '#cbd5e1'
      ctx.fillRect(0, 0, texW, texH)

      const colsPerSection = 3
      const totalCols = sections * colsPerSection
      const cellW = texW / totalCols
      const cellH = texH / floors

      // Межпанельные горизонтальные и вертикальные швы
      ctx.strokeStyle = '#64748b'
      ctx.lineWidth = 2
      for (let f = 0; floors >= f; f++) {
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

      // Окна и лоджии по этажам (сверху вниз; нижний этаж — цоколь/коммерция)
      const seedBase = Math.abs(Math.round(entity.pos.x * 17 + entity.pos.z * 31))
      for (let f = 0; floors - 1 > f; f++) {
        const yTop = f * cellH
        for (let c = 0; totalCols > c; c++) {
          const xLeft = c * cellW
          const colInSec = c % colsPerSection
          const isLoggia = colInSec === 1 // Центральная колонка секции — застеклённая лоджия

          const hash = (seedBase + f * 37 + c * 13) % 19
          const isLit = hash === 2 || hash === 7 || hash === 14

          if (isLoggia) {
            // Выступающая панель лоджии
            ctx.fillStyle = '#94a3b8'
            ctx.fillRect(xLeft + 2, yTop + cellH * 0.45, cellW - 4, cellH * 0.5)
            ctx.fillStyle = isLit ? '#fde68a' : '#1e293b'
            ctx.fillRect(xLeft + 4, yTop + 4, cellW - 8, cellH * 0.44)
          } else {
            // Стандартное двухстворчатое окно
            const winW = cellW * 0.56
            const winH = cellH * 0.54
            const wx = xLeft + (cellW - winW) * 0.5
            const wy = yTop + (cellH - winH) * 0.42
            ctx.fillStyle = isLit ? '#fef08a' : '#0f172a'
            ctx.fillRect(wx, wy, winW, winH)
            // Переплёт рамы
            ctx.strokeStyle = '#cbd5e1'
            ctx.lineWidth = 1.5
            ctx.beginPath()
            ctx.moveTo(wx + winW * 0.5, wy)
            ctx.lineTo(wx + winW * 0.5, wy + winH)
            ctx.stroke()
          }
        }
      }

      const facadeTex = new THREE.CanvasTexture(canvas)
      facadeTex.colorSpace = THREE.SRGBColorSpace
      const facadeMat = new THREE.MeshLambertMaterial({ map: facadeTex })
      disposables.push(facadeTex, facadeMat)

      // На передней и задней гранях — фасад с окнами, по бокам — глухие торцевые панели
      bodyMat = [wallMat, wallMat, roofMat, darkTrimMat, facadeMat, facadeMat]
    }
  }

  const body = new THREE.Mesh(bodyGeo, bodyMat)
  body.position.y = h * 0.5
  rig.add(body)
  disposables.push(bodyGeo)

  // 2. Парапет крыши и надстройки лифтовых шахт с козырьками (как на референсе)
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

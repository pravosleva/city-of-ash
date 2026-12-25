import * as THREE from 'three'
import type { PrefabBuilder } from './types'
import { InputService } from '~/engine/core/InputService'

export const buildSkyscraperPrefab: PrefabBuilder = (entity, engine) => {
  const input = engine.inject(InputService)
  const root = new THREE.Group()

  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const w = entity.size.x || 10
  const h = entity.size.y || 22
  const d = entity.size.z || 10
  const neonColor = entity.color || 0x38bdf8
  const isGloomy = Boolean(entity.meta.gloomy)
  const isWide = w >= 15 || entity.meta.variant === 'wide-plaza'

  // Высокий первый этаж (вестибюль ~3.8 м) + верхние этажи с шагом ~3.2 м на этаж
  const lobbyH = Math.min(4.0, h * 0.22)
  const upperH = Math.max(3.2, h - lobbyH)
  const floorHeightMeters = 3.2
  const bayWidthMeters = 2.45

  const rows = Math.max(2, Math.round(upperH / floorHeightMeters))
  const colsFront = Math.max(2, Number(entity.meta.windowCols ?? Math.round(w / bayWidthMeters)))
  const colsSide = Math.max(2, Math.round(d / bayWidthMeters))

  let seed = Math.abs(Math.round(entity.pos.x * 31 + entity.pos.z * 17)) + 11
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }

  // Генератор реалистичной фасадной текстуры (1 ячейка = 1 реальное окно с рамой и простенком)
  const buildFacadeTexture = (cols: number, rowCount: number): THREE.CanvasTexture => {
    const cellPxW = 64
    const cellPxH = 80
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(128, cols * cellPxW)
    canvas.height = Math.max(128, rowCount * cellPxH)
    const ctx = canvas.getContext('2d')!

    // Облицовка фасада (простенки и межэтажные пояса)
    ctx.fillStyle = isGloomy ? '#18202c' : '#273449'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Горизонтальные межэтажные перекрытия (бетон / композитные панели)
    const slabH = Math.round(cellPxH * 0.26)
    ctx.fillStyle = isGloomy ? '#0f172a' : '#334155'
    for (let r = 0; rowCount > r; r++) {
      const ySlab = r * cellPxH + (cellPxH - slabH)
      ctx.fillRect(0, ySlab, canvas.width, slabH)
      // Тонкий архитектурный карниз под перекрытием
      ctx.fillStyle = isGloomy ? '#334155' : '#475569'
      ctx.fillRect(0, ySlab, canvas.width, 3)
      ctx.fillStyle = isGloomy ? '#0f172a' : '#334155'
    }

    // Вертикальные межоконные пилоны
    const pierW = Math.round(cellPxW * 0.28)
    ctx.fillStyle = isGloomy ? '#1e293b' : '#3b4a63'
    for (let c = 0; cols >= c; c++) {
      const xPier = c * cellPxW - Math.round(pierW * 0.5)
      ctx.fillRect(xPier, 0, pierW, canvas.height)
    }

    // Окна в реальном масштабе (~1.75м ширина × ~2.1м высота окна на этаж 3.2м)
    const winMarginX = Math.round(pierW * 0.5) + 3
    const winW = cellPxW - winMarginX * 2
    const winTop = 6
    const winH = cellPxH - slabH - winTop - 3

    const litThreshold = isGloomy ? 0.84 : 0.52

    for (let r = 0; rowCount > r; r++) {
      for (let c = 0; cols > c; c++) {
        const x = c * cellPxW + winMarginX
        const y = r * cellPxH + winTop
        const rnd = nextRand()

        // Тёмная оконная рама
        ctx.fillStyle = '#090d16'
        ctx.fillRect(x - 2, y - 2, winW + 4, winH + 4)

        // Стеклопакет
        if (rnd > litThreshold) {
          if (isGloomy) {
            ctx.fillStyle = rnd > 0.94 ? '#cbd5e1' : '#64748b'
          } else {
            ctx.fillStyle = rnd > 0.86 ? '#fef08a' : rnd > 0.7 ? '#fde68a' : '#bae6fd'
          }
        } else {
          // Неосвещённое окно с лёгким отражением неба
          ctx.fillStyle = isGloomy ? '#0f172a' : '#172554'
        }
        ctx.fillRect(x, y, winW, winH)

        // Лёгкий диагональный блик на стекле
        ctx.fillStyle = isGloomy ? 'rgba(148, 163, 184, 0.08)' : 'rgba(186, 230, 253, 0.16)'
        ctx.fillRect(x + 3, y + 3, Math.round(winW * 0.35), winH - 6)

        // Оконный переплёт (центральная стойка и верхняя фрамуга)
        ctx.fillStyle = isGloomy ? '#1e293b' : '#475569'
        ctx.fillRect(x + Math.round(winW * 0.5) - 1, y, 2, winH)
        ctx.fillRect(x, y + Math.round(winH * 0.28), winW, 2)
      }
    }

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }

  const frontTex = buildFacadeTexture(colsFront, rows)
  const sideTex = colsSide === colsFront ? frontTex : buildFacadeTexture(colsSide, rows)

  const frontFacadeMat = new THREE.MeshLambertMaterial({ map: frontTex })
  const sideFacadeMat =
    sideTex === frontTex ? frontFacadeMat : new THREE.MeshLambertMaterial({ map: sideTex })

  const concreteMat = new THREE.MeshLambertMaterial({ color: isGloomy ? 0x263142 : 0x475569 })
  const darkStoneMat = new THREE.MeshLambertMaterial({ color: isGloomy ? 0x131b29 : 0x1e293b })
  const lobbyGlassMat = new THREE.MeshLambertMaterial({
    color: isGloomy ? 0x1e293b : 0x0ea5e9,
    emissive: isGloomy ? 0x0f172a : 0x0369a1,
    emissiveIntensity: isGloomy ? 0.12 : 0.38,
  })
  const doorGlassMat = new THREE.MeshBasicMaterial({ color: isGloomy ? 0x64748b : 0xe0f2fe })
  const sconceFlickerMat = new THREE.MeshBasicMaterial({
    color: isGloomy ? 0x94a3b8 : 0xe0f2fe,
  })
  const neonMat = new THREE.MeshBasicMaterial({ color: neonColor })
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })

  const disposables: Array<{ dispose: () => void }> = [
    frontTex,
    frontFacadeMat,
    concreteMat,
    darkStoneMat,
    lobbyGlassMat,
    doorGlassMat,
    sconceFlickerMat,
    neonMat,
    beaconMat,
  ]
  if (sideTex !== frontTex) {
    disposables.push(sideTex, sideFacadeMat)
  }

  // 2. Бетонная отмостка вокруг основания здания
  const apronGeo = new THREE.BoxGeometry(w + 1.4, 0.14, d + 1.4)
  const apron = new THREE.Mesh(apronGeo, concreteMat)
  apron.position.y = 0.07
  rig.add(apron)
  disposables.push(apronGeo)

  // 3. Первый этаж (вестибюль с витринным остеклением и угловыми колоннами)
  const lobbyGroup = new THREE.Group()
  rig.add(lobbyGroup)

  const lobbyCoreGeo = new THREE.BoxGeometry(w - 0.24, lobbyH - 0.24, d - 0.24)
  const lobbyCore = new THREE.Mesh(lobbyCoreGeo, lobbyGlassMat)
  lobbyCore.position.y = 0.14 + (lobbyH - 0.24) * 0.5

  const beltGeo = new THREE.BoxGeometry(w + 0.22, 0.28, d + 0.22)
  const lobbyBelt = new THREE.Mesh(beltGeo, darkStoneMat)
  lobbyBelt.position.y = lobbyH + 0.02

  const neonBeltGeo = new THREE.BoxGeometry(w + 0.28, 0.08, d + 0.28)
  const lobbyNeonBelt = new THREE.Mesh(neonBeltGeo, neonMat)
  lobbyNeonBelt.position.y = lobbyH + 0.18

  lobbyGroup.add(lobbyCore, lobbyBelt, lobbyNeonBelt)
  disposables.push(lobbyCoreGeo, beltGeo, neonBeltGeo)

  // Несущие колонны вестибюля по периметру
  const pilasterGeo = new THREE.BoxGeometry(0.52, lobbyH, 0.52)
  disposables.push(pilasterGeo)
  for (const [px, pz] of [
    [-w * 0.5 + 0.2, -d * 0.5 + 0.2],
    [w * 0.5 - 0.2, -d * 0.5 + 0.2],
    [-w * 0.5 + 0.2, d * 0.5 - 0.2],
    [w * 0.5 - 0.2, d * 0.5 - 0.2],
  ]) {
    const pilaster = new THREE.Mesh(pilasterGeo, darkStoneMat)
    pilaster.position.set(px, 0.14 + lobbyH * 0.5, pz)
    lobbyGroup.add(pilaster)
  }

    // 4. Парадный подъезд (для широких небоскрёбов — расширенный двойной портал)
  const entranceZ = d * 0.5
  const porchW = isWide ? Math.min(5.6, w * 0.36) : Math.min(3.4, w * 0.48)

  const landingGeo = new THREE.BoxGeometry(porchW, 0.36, 0.95)
  const step1Geo = new THREE.BoxGeometry(porchW + 0.22, 0.24, 0.38)
  const step2Geo = new THREE.BoxGeometry(porchW + 0.4, 0.12, 0.36)
  const doorFrameGeo = new THREE.BoxGeometry(porchW * 0.78, lobbyH * 0.76, 0.16)
  const doorGlassGeo = new THREE.BoxGeometry(porchW * 0.68, lobbyH * 0.68, 0.18)
  const canopyGeo = new THREE.BoxGeometry(porchW + 0.7, 0.18, 1.45)
  const canopyStripGeo = new THREE.BoxGeometry(porchW + 0.75, 0.06, 1.49)
  const sconceGeo = new THREE.BoxGeometry(0.14, 0.44, 0.14)

  disposables.push(
    landingGeo,
    step1Geo,
    step2Geo,
    doorFrameGeo,
    doorGlassGeo,
    canopyGeo,
    canopyStripGeo,
    sconceGeo
  )

  const landing = new THREE.Mesh(landingGeo, concreteMat)
  landing.position.set(0, 0.18, entranceZ + 0.38)

  const step1 = new THREE.Mesh(step1Geo, concreteMat)
  step1.position.set(0, 0.12, entranceZ + 0.95)

  const step2 = new THREE.Mesh(step2Geo, concreteMat)
  step2.position.set(0, 0.06, entranceZ + 1.28)

  const doorFrame = new THREE.Mesh(doorFrameGeo, darkStoneMat)
  doorFrame.position.set(0, 0.36 + lobbyH * 0.76 * 0.5, entranceZ + 0.02)

  const doorGlass = new THREE.Mesh(doorGlassGeo, doorGlassMat)
  doorGlass.position.set(0, 0.36 + lobbyH * 0.68 * 0.5, entranceZ + 0.04)

  const canopy = new THREE.Mesh(canopyGeo, darkStoneMat)
  canopy.position.set(0, 0.36 + lobbyH * 0.78, entranceZ + 0.65)

  const canopyStrip = new THREE.Mesh(canopyStripGeo, neonMat)
  canopyStrip.position.set(0, 0.36 + lobbyH * 0.78, entranceZ + 0.65)

  const sconceL = new THREE.Mesh(sconceGeo, doorGlassMat)
  sconceL.position.set(-porchW * 0.45, 0.36 + lobbyH * 0.5, entranceZ + 0.08)
  const sconceR = new THREE.Mesh(sconceGeo, sconceFlickerMat)
  sconceR.position.set(porchW * 0.45, 0.36 + lobbyH * 0.5, entranceZ + 0.08)

  lobbyGroup.add(
    landing,
    step1,
    step2,
    doorFrame,
    doorGlass,
    canopy,
    canopyStrip,
    sconceL,
    sconceR
  )

  // Промежуточные колонны вестибюля для широких фасадов
  if (isWide) {
    const midColGeo = new THREE.BoxGeometry(0.44, lobbyH, 0.44)
    disposables.push(midColGeo)
    for (const mx of [-w * 0.25, w * 0.25]) {
      const colF = new THREE.Mesh(midColGeo, darkStoneMat)
      colF.position.set(mx, 0.14 + lobbyH * 0.5, d * 0.5 - 0.16)
      const colB = new THREE.Mesh(midColGeo, darkStoneMat)
      colB.position.set(mx, 0.14 + lobbyH * 0.5, -d * 0.5 + 0.16)
      lobbyGroup.add(colF, colB)
    }
  }

  const isStepped = entity.meta.variant === 'stepped'

  // 5. Верхняя башня (классическая, wide-plaza или ступенчатая stepped)
  const upperTowerGroup = new THREE.Group()
  upperTowerGroup.position.y = lobbyH + 0.14
  rig.add(upperTowerGroup)

  if (isStepped) {
    // Ступенчатый вариант: нижний широкий ярус (56% высоты) + верхний суженный ярус (44% высоты)
    const lowerTierH = upperH * 0.56
    const topTierH = upperH - lowerTierH
    const topW = w * 0.68
    const topD = d * 0.72

    const lowerRows = Math.max(2, Math.round(lowerTierH / floorHeightMeters))
    const topRows = Math.max(2, Math.round(topTierH / floorHeightMeters))
    const topColsF = Math.max(2, Math.round(topW / bayWidthMeters))
    const topColsS = Math.max(2, Math.round(topD / bayWidthMeters))

    const lowerFrontTex = buildFacadeTexture(colsFront, lowerRows)
    const lowerSideTex =
      colsSide === colsFront ? lowerFrontTex : buildFacadeTexture(colsSide, lowerRows)
    const topFrontTex = buildFacadeTexture(topColsF, topRows)
    const topSideTex =
      topColsS === topColsF ? topFrontTex : buildFacadeTexture(topColsS, topRows)

    const lowerFrontMat = new THREE.MeshLambertMaterial({ map: lowerFrontTex })
    const lowerSideMat =
      lowerSideTex === lowerFrontTex
        ? lowerFrontMat
        : new THREE.MeshLambertMaterial({ map: lowerSideTex })
    const topFrontMat = new THREE.MeshLambertMaterial({ map: topFrontTex })
    const topSideMat =
      topSideTex === topFrontTex
        ? topFrontMat
        : new THREE.MeshLambertMaterial({ map: topSideTex })

    disposables.push(lowerFrontTex, lowerFrontMat, topFrontTex, topFrontMat)
    if (lowerSideTex !== lowerFrontTex) disposables.push(lowerSideTex, lowerSideMat)
    if (topSideTex !== topFrontTex) disposables.push(topSideTex, topSideMat)

    // Нижний ярус
    const lowerGeo = new THREE.BoxGeometry(w, lowerTierH, d)
    const lowerMesh = new THREE.Mesh(lowerGeo, [
      lowerSideMat,
      lowerSideMat,
      darkStoneMat,
      darkStoneMat,
      lowerFrontMat,
      lowerFrontMat,
    ])
    lowerMesh.position.y = lowerTierH * 0.5

    // Бетонный карниз и парапет на ступени-уступе
    const ledgeGeo = new THREE.BoxGeometry(w + 0.34, 0.34, d + 0.34)
    const ledge = new THREE.Mesh(ledgeGeo, concreteMat)
    ledge.position.y = lowerTierH + 0.1

    const ledgeTrimGeo = new THREE.BoxGeometry(w + 0.38, 0.09, d + 0.38)
    const ledgeTrim = new THREE.Mesh(ledgeTrimGeo, neonMat)
    ledgeTrim.position.y = lowerTierH + 0.28

    // Верхний суженный ярус башни
    const topGeo = new THREE.BoxGeometry(topW, topTierH, topD)
    const topMesh = new THREE.Mesh(topGeo, [
      topSideMat,
      topSideMat,
      darkStoneMat,
      darkStoneMat,
      topFrontMat,
      topFrontMat,
    ])
    topMesh.position.y = lowerTierH + topTierH * 0.5

    // Угловые контрфорсы верхнего яруса
    const buttressGeo = new THREE.BoxGeometry(0.42, topTierH, 0.42)
    disposables.push(lowerGeo, ledgeGeo, ledgeTrimGeo, topGeo, buttressGeo)

    for (const [bx, bz] of [
      [-topW * 0.5, -topD * 0.5],
      [topW * 0.5, -topD * 0.5],
      [-topW * 0.5, topD * 0.5],
      [topW * 0.5, topD * 0.5],
    ]) {
      const buttress = new THREE.Mesh(buttressGeo, concreteMat)
      buttress.position.set(bx, lowerTierH + topTierH * 0.5, bz)
      upperTowerGroup.add(buttress)
    }

    const topParapetGeo = new THREE.BoxGeometry(topW + 0.24, 0.35, topD + 0.24)
    const topParapet = new THREE.Mesh(topParapetGeo, darkStoneMat)
    topParapet.position.y = upperH + 0.14

    const topTrimGeo = new THREE.BoxGeometry(topW + 0.28, 0.1, topD + 0.28)
    const topTrim = new THREE.Mesh(topTrimGeo, neonMat)
    topTrim.position.y = upperH - 0.05

    const penthouseGeo = new THREE.BoxGeometry(topW * 0.52, 1.1, topD * 0.52)
    const penthouse = new THREE.Mesh(penthouseGeo, darkStoneMat)
    penthouse.position.y = upperH + 0.62

    upperTowerGroup.add(
      lowerMesh,
      ledge,
      ledgeTrim,
      topMesh,
      topParapet,
      topTrim,
      penthouse
    )
    disposables.push(topParapetGeo, topTrimGeo, penthouseGeo)
  } else {
    // Классический или широкий бизнес-центр (wide-plaza)
    const towerGeo = new THREE.BoxGeometry(w, upperH, d)
    const materials = [
      sideFacadeMat,
      sideFacadeMat,
      darkStoneMat,
      darkStoneMat,
      frontFacadeMat,
      frontFacadeMat,
    ]
    const tower = new THREE.Mesh(towerGeo, materials)
    tower.position.y = upperH * 0.5
    upperTowerGroup.add(tower)
    disposables.push(towerGeo)

    if (isWide) {
      const ribGeo = new THREE.BoxGeometry(0.36, upperH, d + 0.22)
      disposables.push(ribGeo)
      for (const rx of [-w * 0.18, w * 0.18]) {
        const rib = new THREE.Mesh(ribGeo, concreteMat)
        rib.position.set(rx, upperH * 0.5, 0)
        upperTowerGroup.add(rib)
      }
    }

    const parapetGeo = new THREE.BoxGeometry(w + 0.26, 0.38, d + 0.26)
    const parapet = new THREE.Mesh(parapetGeo, darkStoneMat)
    parapet.position.y = upperH + 0.15
    upperTowerGroup.add(parapet)
    disposables.push(parapetGeo)

    const trimGeo = new THREE.BoxGeometry(w + 0.3, 0.12, d + 0.3)
    const trim = new THREE.Mesh(trimGeo, neonMat)
    trim.position.y = upperH - 0.06
    upperTowerGroup.add(trim)
    disposables.push(trimGeo)

    if (isWide) {
      const twinPentGeo = new THREE.BoxGeometry(w * 0.28, 1.2, d * 0.52)
      const hvacGeo = new THREE.BoxGeometry(1.6, 0.75, 1.4)
      disposables.push(twinPentGeo, hvacGeo)

      for (const px of [-w * 0.24, w * 0.24]) {
        const pent = new THREE.Mesh(twinPentGeo, darkStoneMat)
        pent.position.set(px, upperH + 0.65, 0)
        upperTowerGroup.add(pent)
      }
      const hvac = new THREE.Mesh(hvacGeo, concreteMat)
      hvac.position.set(0, upperH + 0.45, 0)
      upperTowerGroup.add(hvac)
    } else {
      const penthouseGeo = new THREE.BoxGeometry(w * 0.5, 1.15, d * 0.5)
      const penthouse = new THREE.Mesh(penthouseGeo, darkStoneMat)
      penthouse.position.y = upperH + 0.65
      upperTowerGroup.add(penthouse)
      disposables.push(penthouseGeo)
    }
  }

  const spireGeo = new THREE.CylinderGeometry(0.04, 0.09, 2.8, 8)
  const spire = new THREE.Mesh(spireGeo, darkStoneMat)
  spire.position.set(isWide && !isStepped ? -w * 0.24 : 0, upperH + 2.45, 0)
  upperTowerGroup.add(spire)
  disposables.push(spireGeo)

  const beaconGeo = new THREE.SphereGeometry(0.16, 8, 8)
  const beacon = new THREE.Mesh(beaconGeo, beaconMat)
  beacon.position.set(isWide && !isStepped ? -w * 0.24 : 0, upperH + 3.9, 0)
  upperTowerGroup.add(beacon)
  disposables.push(beaconGeo)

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
return {
root,
disposeBindings,
onFrame: (dt, elapsed) => {
const blink = Math.sin(elapsed * 3.5 + phaseOffset) > 0
beacon.visible = blink
if (isGloomy) {
const cycle = (elapsed * 1.3 + phaseOffset) % 6.0
const isFlickering = cycle > 5.4 && Math.sin(elapsed * 42) > 0
sconceR.visible = !isFlickering
}
const isTopDown = input.cameraMode.value === 'top-down'
const targetUpperScaleY = isTopDown ? Math.min(1, 1.4 / upperH) : 1
upperTowerGroup.scale.y += (targetUpperScaleY - upperTowerGroup.scale.y) * Math.min(1, dt * 10)
},
}
}
import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { InputService } from '~/engine/core/InputService'

export const buildSubwayPrefab: PrefabBuilder = (entity, engine) => {
  const input = engine.inject(InputService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)
  rig.rotation.y = Number(entity.meta.rotY ?? 0)

  const style = String(entity.meta.propStyle ?? 'station-pillar')
  const accentColor = entity.color || 0xdc2626

  const steelMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const lightTrimMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
  const marbleMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x78350f })
  const rustIronMat = new THREE.MeshLambertMaterial({ color: 0x292524 })
  const seatLeatherMat = new THREE.MeshLambertMaterial({ color: 0x7f1d1d })
  const glassMat = new THREE.MeshLambertMaterial({
    color: 0x0f172a,
    emissive: 0x1e293b,
    emissiveIntensity: 0.45,
  })
  const accentNeonMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const blueSignMat = new THREE.MeshBasicMaterial({ color: 0x0284c7 })
  const screenGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  const warningLineMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })

  const disposables: Array<{ dispose: () => void }> = [
    steelMat,
    darkMetalMat,
    lightTrimMat,
    marbleMat,
    woodMat,
    rustIronMat,
    seatLeatherMat,
    glassMat,
    accentNeonMat,
    blueSignMat,
    screenGlowMat,
    headlightMat,
    warningLineMat,
  ]

  let blinkLedMat: THREE.MeshBasicMaterial | null = null
  let ceilingGroup: THREE.Group | null = null
  let turnstileFlaps: Array<{ mesh: THREE.Mesh; closedZ: number; dir: number }> | null = null

  if (style === 'subway-car') {
    // Пол салона вагона находится строго на y = 0.02 (вровень с перроном),
    // а рама и колёсные тележки опущены вниз на рельсы (y = -0.68..0.0)
    const len = entity.size.x || 16.0
    const bodyH = 2.55
    const w = entity.size.z || 2.7
    const openDoors = Boolean(entity.meta.openDoors)

    // 1. Подвагонная рама и колёсные пары на утопленных путях
    const chassisGeo = new THREE.BoxGeometry(len - 0.3, 0.44, w - 0.2)
    const chassis = new THREE.Mesh(chassisGeo, darkMetalMat)
    chassis.position.y = -0.22
    rig.add(chassis)
    disposables.push(chassisGeo)

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, w + 0.06, 12)
    wheelGeo.rotateX(Math.PI / 2)
    disposables.push(wheelGeo)

    for (const bogieX of [-len * 0.32, len * 0.32]) {
      for (const axleOff of [-0.95, 0.95]) {
        const wheelPair = new THREE.Mesh(wheelGeo, darkMetalMat)
        wheelPair.position.set(bogieX + axleOff, -0.36, 0)
        rig.add(wheelPair)
      }
    }

    // 2. Пол салона (вровень с платформой y = 0.02), торцевые стенки и крыша
    const floorGeo = new THREE.BoxGeometry(len, 0.08, w)
    const floor = new THREE.Mesh(floorGeo, darkMetalMat)
    floor.position.y = 0.01

    const roofGeo = new THREE.BoxGeometry(len + 0.1, 0.26, w + 0.08)
    const roof = new THREE.Mesh(roofGeo, steelMat)
    roof.position.y = bodyH - 0.13

    const endWallGeo = new THREE.BoxGeometry(0.24, bodyH - 0.1, w)
    const frontWall = new THREE.Mesh(endWallGeo, steelMat)
    frontWall.position.set(len * 0.5 - 0.12, bodyH * 0.5, 0)
    const backWall = new THREE.Mesh(endWallGeo, steelMat)
    backWall.position.set(-len * 0.5 + 0.12, bodyH * 0.5, 0)

    rig.add(floor, roof, frontWall, backWall)
    disposables.push(floorGeo, roofGeo, endWallGeo)

    const ventGeo = new THREE.BoxGeometry(0.75, 0.16, 0.55)
    disposables.push(ventGeo)
    for (let vx = -len * 0.38; len * 0.38 >= vx; vx += 2.4) {
      const vent = new THREE.Mesh(ventGeo, darkMetalMat)
      vent.position.set(vx, bodyH + 0.06, 0)
      rig.add(vent)
    }

    // 3. Борта вагона с окнами и 4 дверными проёмами
    const wallH = bodyH - 0.24
    const wallY = 0.04 + wallH * 0.5
    const sectionW = len / 5
    const pillarGeo = new THREE.BoxGeometry(sectionW * 0.58, wallH, 0.14)
    const stripeGeo = new THREE.BoxGeometry(sectionW * 0.6, 0.18, 0.17)
    const winGeo = new THREE.BoxGeometry(sectionW * 0.42, wallH * 0.46, 0.16)
    const doorGeo = new THREE.BoxGeometry(sectionW * 0.42, wallH * 0.88, 0.12)
    disposables.push(pillarGeo, stripeGeo, winGeo, doorGeo)

    for (const sideZ of [-w * 0.5 + 0.07, w * 0.5 - 0.07]) {
      for (let s = 0; 5 > s; s++) {
        const sx = -len * 0.5 + sectionW * (s + 0.5)
        const pillar = new THREE.Mesh(pillarGeo, steelMat)
        pillar.position.set(sx, wallY, sideZ)

        const stripe = new THREE.Mesh(stripeGeo, lightTrimMat)
        stripe.position.set(sx, 0.65, sideZ)

        const win = new THREE.Mesh(winGeo, glassMat)
        win.position.set(sx, wallY + 0.22, sideZ)
        rig.add(pillar, stripe, win)

        if (4 > s && !openDoors) {
          const doorX = sx + sectionW * 0.5
          const door = new THREE.Mesh(doorGeo, accentNeonMat)
          door.position.set(doorX, 0.04 + wallH * 0.44, sideZ)
          rig.add(door)
        }
      }
    }

    // Интерьер открытого вагона: диваны в простенках и верхние поручни
    if (openDoors) {
      const seatGeo = new THREE.BoxGeometry(sectionW * 0.52, 0.42, 0.48)
      const backGeo = new THREE.BoxGeometry(sectionW * 0.52, 0.48, 0.1)
      const railGeo = new THREE.CylinderGeometry(0.025, 0.025, len - 1.2, 8)
      railGeo.rotateZ(Math.PI / 2)
      disposables.push(seatGeo, backGeo, railGeo)

      for (const sideSign of [-1, 1]) {
        const seatZ = sideSign * (w * 0.5 - 0.38)
        const backZ = sideSign * (w * 0.5 - 0.18)
        for (let s = 0; 5 > s; s++) {
          const sx = -len * 0.5 + sectionW * (s + 0.5)
          const seat = new THREE.Mesh(seatGeo, seatLeatherMat)
          seat.position.set(sx, 0.25, seatZ)
          const back = new THREE.Mesh(backGeo, seatLeatherMat)
          back.position.set(sx, 0.62, backZ)
          rig.add(seat, back)
        }
        const handrail = new THREE.Mesh(railGeo, lightTrimMat)
        handrail.position.set(0, bodyH - 0.48, sideSign * (w * 0.26))
        rig.add(handrail)
      }

      const interiorLight = new THREE.PointLight(0xfef08a, 1.8, 9, 1.5)
      interiorLight.position.set(0, bodyH - 0.42, 0)
      rig.add(interiorLight)
      disposables.push(interiorLight)
    }

    // 4. Лобовая маска кабины, фары и маршрутное табло
    const cabWinGeo = new THREE.BoxGeometry(0.16, 0.85, w * 0.34)
    const headGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.14, 10)
    headGeo.rotateZ(Math.PI / 2)
    const routeSignGeo = new THREE.BoxGeometry(0.16, 0.28, w * 0.46)
    disposables.push(cabWinGeo, headGeo, routeSignGeo)

    for (const wz of [-w * 0.24, w * 0.24]) {
      const cw = new THREE.Mesh(cabWinGeo, glassMat)
      cw.position.set(len * 0.5 + 0.01, bodyH - 0.85, wz)
      const hl = new THREE.Mesh(headGeo, headlightMat)
      hl.position.set(len * 0.5 + 0.03, 0.48, wz * 1.15)
      rig.add(cw, hl)
    }

    const routeSign = new THREE.Mesh(routeSignGeo, accentNeonMat)
    routeSign.position.set(len * 0.5 + 0.02, bodyH - 0.34, 0)
    rig.add(routeSign)
  } else if (style === 'tunnel-arch') {
    const len = entity.size.x || 24
    const h = entity.size.y || 4.8
    const w = entity.size.z || 5.4
    const radius = w * 0.5
    const wallBaseY = -0.85
    const springY = h - radius

    // 1. Вертикальные нижние стенки путевого ложа от балласта (-0.85м) до пяты свода
    const sideWallH = Math.max(0.4, springY - wallBaseY)
    const wallGeo = new THREE.BoxGeometry(len, sideWallH, 0.22)
    const wallN = new THREE.Mesh(wallGeo, darkMetalMat)
    wallN.position.set(0, wallBaseY + sideWallH * 0.5, -radius + 0.11)
    const wallS = new THREE.Mesh(wallGeo, darkMetalMat)
    wallS.position.set(0, wallBaseY + sideWallH * 0.5, radius - 0.11)
    rig.add(wallN, wallS)
    disposables.push(wallGeo)

    // 2. Чугунный полукруглый свод тоннеля (строго сверху: от стены -Z через верх +Y до стены +Z)
    const archGeo = new THREE.CylinderGeometry(
      radius,
      radius,
      len,
      24,
      1,
      true,
      0,
      Math.PI
    )
    archGeo.rotateZ(Math.PI / 2)
    const archMat = new THREE.MeshLambertMaterial({ color: 0x0b1120, side: THREE.DoubleSide })
    const arch = new THREE.Mesh(archGeo, archMat)
    arch.position.set(0, springY, 0)
    rig.add(arch)
    disposables.push(archGeo, archMat)

    // 3. Поперечные чугунные рёбра тюбингов и продольные кессонные перемычки (как на фото метро)
    const ribGeo = new THREE.TorusGeometry(radius - 0.08, 0.09, 8, 24, Math.PI)
    ribGeo.rotateY(Math.PI / 2)
    const stringerGeo = new THREE.BoxGeometry(len, 0.08, 0.08)
    disposables.push(ribGeo, stringerGeo)

    const ribStep = 2.0
    const ribCount = Math.max(2, Math.floor(len / ribStep))
    const startX = -((ribCount - 1) * ribStep) * 0.5
    for (let i = 0; ribCount > i; i++) {
      const rib = new THREE.Mesh(ribGeo, rustIronMat)
      rib.position.set(startX + i * ribStep, springY, 0)
      rig.add(rib)
    }

    // Продольные рёбра кессонов вдоль свода
    for (const ang of [0.35, 0.85, 1.35, 1.79, 2.29, 2.79]) {
      const sy = springY + Math.sin(ang) * (radius - 0.09)
      const sz = Math.cos(ang) * (radius - 0.09)
      const stringer = new THREE.Mesh(stringerGeo, rustIronMat)
      stringer.position.set(0, sy, sz)
      rig.add(stringer)
    }

    // 4. Силовые кабели на кронштейнах по стенам + магистральная труба у основания стены
    const cableGeo = new THREE.CylinderGeometry(0.032, 0.032, len, 6)
    cableGeo.rotateZ(Math.PI / 2)
    const pipeGeo = new THREE.CylinderGeometry(0.11, 0.11, len, 10)
    pipeGeo.rotateZ(Math.PI / 2)
    const bracketGeo = new THREE.BoxGeometry(0.08, 0.42, 0.24)
    disposables.push(cableGeo, pipeGeo, bracketGeo)

    for (const sideSign of [-1, 1]) {
      const wallInnerZ = sideSign * (radius - 0.26)
      // Три яруса силовых кабелей
      for (const cy of [0.35, 0.55, 0.75]) {
        const cable = new THREE.Mesh(cableGeo, darkMetalMat)
        cable.position.set(0, cy, wallInnerZ)
        rig.add(cable)
      }
      // Магистральная труба вдоль путевого ложа
      const pipe = new THREE.Mesh(pipeGeo, steelMat)
      pipe.position.set(0, -0.45, sideSign * (radius - 0.34))
      rig.add(pipe)

      // Кронштейны кабелей каждые 4 метра
      const brStep = 4.0
      const brCount = Math.max(2, Math.floor(len / brStep))
      const brStartX = -((brCount - 1) * brStep) * 0.5
      for (let b = 0; brCount > b; b++) {
        const br = new THREE.Mesh(bracketGeo, rustIronMat)
        br.position.set(brStartX + b * brStep, 0.55, sideSign * (radius - 0.22))
        rig.add(br)
      }
    }

    // 5. Портальная облицовка (только для внешних входов, где не задан noPortals: true)
    if (!entity.meta.noPortals) {
      const isServicePortal = Boolean(entity.meta.servicePortal)
      const portalFrameMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
      const portalTrimMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
      const clockBoxMat = new THREE.MeshLambertMaterial({ color: 0x09090b })
      const deadLedMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d })
      const mirrorGlassMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
      const signWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })

      const headerGeo = new THREE.BoxGeometry(0.32, 1.15, w + 0.8)
      const corniceGeo = new THREE.BoxGeometry(0.42, 0.14, w + 1.0)
      const pilasterGeo = new THREE.BoxGeometry(0.36, 5.15, 0.48)

      disposables.push(
        portalFrameMat,
        portalTrimMat,
        clockBoxMat,
        deadLedMat,
        mirrorGlassMat,
        signWhiteMat,
        headerGeo,
        corniceGeo,
        pilasterGeo
      )

      if (!isServicePortal) {
        const clockCaseGeo = new THREE.BoxGeometry(0.18, 0.42, 1.38)
        const intervalCaseGeo = new THREE.BoxGeometry(0.18, 0.42, 0.86)
        const dashGeo = new THREE.BoxGeometry(0.03, 0.045, 0.13)
        const stopPostGeo = new THREE.BoxGeometry(0.08, 1.1, 0.22)
        const stripeGeo = new THREE.BoxGeometry(0.09, 0.16, 0.23)
        const mirrorStandGeo = new THREE.CylinderGeometry(0.035, 0.035, 2.2, 8)
        const mirrorFrameGeo = new THREE.BoxGeometry(0.1, 0.85, 0.68)
        const mirrorFaceGeo = new THREE.BoxGeometry(0.11, 0.75, 0.58)

        disposables.push(
          clockCaseGeo,
          intervalCaseGeo,
          dashGeo,
          stopPostGeo,
          stripeGeo,
          mirrorStandGeo,
          mirrorFrameGeo,
          mirrorFaceGeo
        )

        const clockY = 3.55
        const platformSide = String(entity.meta.platformSide ?? 'south')
        // Для Северного пути (Z = -9.1) платформа находится в +Z (+1), для Южного (Z = +9.1) — в -Z (-1)
        const platSign = platformSide === 'north' ? -1 : 1
        const edgeZ = platSign * (radius - 0.85)

        const portalSide = String(entity.meta.portalSide ?? 'both')
        const dirs = portalSide === 'west' ? [-1] : portalSide === 'east' ? [1] : [-1, 1]
        for (const dir of dirs) {
          const portalX = dir * (len * 0.5 - 0.16)
          const outSign = dir

          const header = new THREE.Mesh(headerGeo, portalFrameMat)
          header.position.set(portalX, 3.72, 0)

          const cornice = new THREE.Mesh(corniceGeo, portalTrimMat)
          cornice.position.set(portalX, 4.28, 0)

          const pilasterN = new THREE.Mesh(pilasterGeo, portalFrameMat)
          pilasterN.position.set(portalX, 1.72, -radius - 0.12)
          const pilasterS = new THREE.Mesh(pilasterGeo, portalFrameMat)
          pilasterS.position.set(portalX, 1.72, radius + 0.12)

          const clockCase = new THREE.Mesh(clockCaseGeo, clockBoxMat)
          clockCase.position.set(portalX + outSign * 0.18, clockY, -0.58)

          const intervalCase = new THREE.Mesh(intervalCaseGeo, clockBoxMat)
          intervalCase.position.set(portalX + outSign * 0.18, clockY, 0.72)

          for (const dz of [-0.98, -0.8, -0.58, -0.4, -0.18, 0.0, 0.54, 0.72, 0.92]) {
            const dash = new THREE.Mesh(dashGeo, deadLedMat)
            dash.position.set(portalX + outSign * 0.27, clockY, dz)
            rig.add(dash)
          }

          // Черно-белая рейка остановки первого вагона на пилястре со стороны платформы
          const stopPost = new THREE.Mesh(stopPostGeo, signWhiteMat)
          stopPost.position.set(portalX + outSign * 0.14, 1.35, platSign * (radius + 0.12))

          for (let s = 0; 3 > s; s++) {
            const stripe = new THREE.Mesh(stripeGeo, clockBoxMat)
            stripe.position.set(portalX + outSign * 0.14, 1.02 + s * 0.32, platSign * (radius + 0.12))
            rig.add(stripe)
          }

          // Зеркало обзора состава на стойке строго на краю пассажирской платформы (выдвинуто перед торцевой стеной)
          const mirrorX = portalX + outSign * 0.95
          const mirrorStand = new THREE.Mesh(mirrorStandGeo, portalTrimMat)
          mirrorStand.position.set(mirrorX, 1.1, edgeZ)

          const mirrorFrame = new THREE.Mesh(mirrorFrameGeo, signWhiteMat)
          mirrorFrame.position.set(mirrorX, 2.25, edgeZ)
          mirrorFrame.rotation.y = outSign * platSign * 0.25

          const mirrorFace = new THREE.Mesh(mirrorFaceGeo, mirrorGlassMat)
          mirrorFace.position.set(mirrorX, 2.25, edgeZ)
          mirrorFace.rotation.y = outSign * platSign * 0.25

          rig.add(header, cornice, pilasterN, pilasterS, clockCase, intervalCase, stopPost, mirrorStand, mirrorFrame, mirrorFace)
        }
      }
    }
  
  } else if (style === 'service-adit') {
    // Технологическая сбойка (боковой вырез-вход в тоннель с распахнутой гермодверью и аварийным плафоном)
    const aditW = entity.size.x || 4.4
    const h = entity.size.y || 4.8
    const tunnelW = entity.size.z || 5.4
    const radius = tunnelW * 0.5
    const wallBaseY = -0.85
    const springY = h - radius

    // 1. Верхний свод тоннеля над сбойкой (соединяет два участка тоннеля без дыры в потолке)
    const archGeo = new THREE.CylinderGeometry(radius, radius, aditW, 24, 1, true, 0, Math.PI)
    archGeo.rotateZ(Math.PI / 2)
    const archMat = new THREE.MeshLambertMaterial({ color: 0x0b1120, side: THREE.DoubleSide })
    const arch = new THREE.Mesh(archGeo, archMat)
    arch.position.set(0, springY, 0)

    // 2. Южная глухая стена тоннеля напротив выреза
    const southWallGeo = new THREE.BoxGeometry(aditW, h - wallBaseY, 0.28)
    const southWall = new THREE.Mesh(southWallGeo, darkMetalMat)
    southWall.position.set(0, wallBaseY + (h - wallBaseY) * 0.5, radius - 0.14)

    // 3. Бетонная рама технологического выреза в северной стене (-Z)
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
    const hazardMat = new THREE.MeshBasicMaterial({ color: 0xeab308 })
    const jamGeo = new THREE.BoxGeometry(0.45, 3.3, 0.7)
    const lintelGeo = new THREE.BoxGeometry(aditW, 1.85, 0.75)
    const hazardStripGeo = new THREE.BoxGeometry(aditW - 0.5, 0.16, 0.78)

    const jamW = new THREE.Mesh(jamGeo, frameMat)
    jamW.position.set(-aditW * 0.5 + 0.22, 0.8, -radius)
    const jamE = new THREE.Mesh(jamGeo, frameMat)
    jamE.position.set(aditW * 0.5 - 0.22, 0.8, -radius)
    const lintel = new THREE.Mesh(lintelGeo, frameMat)
    lintel.position.set(0, 3.25, -radius)
    const hazardStrip = new THREE.Mesh(hazardStripGeo, hazardMat)
    hazardStrip.position.set(0, 2.38, -radius)

    // 4. Распахнутая тяжёлая гермодверь (МД) на петлях у западного косяка
    const doorLeafGeo = new THREE.BoxGeometry(0.18, 2.95, 1.85)
    const doorRibGeo = new THREE.BoxGeometry(0.24, 0.12, 1.75)
    const doorPivot = new THREE.Group()
    doorPivot.position.set(-aditW * 0.5 + 0.45, -0.8, -radius - 0.25)
    doorPivot.rotation.y = 0.35

    const doorLeaf = new THREE.Mesh(doorLeafGeo, steelMat)
    doorLeaf.position.set(0, 1.48, -0.92)
    doorPivot.add(doorLeaf)

    for (const ry of [0.55, 1.48, 2.4]) {
      const rib = new THREE.Mesh(doorRibGeo, darkMetalMat)
      rib.position.set(0, ry, -0.92)
      doorPivot.add(rib)
    }

    // 5. Аварийный красный плафон над входом в тоннель
    blinkLedMat = new THREE.MeshBasicMaterial({ color: accentColor })
    const lampCaseGeo = new THREE.BoxGeometry(0.55, 0.22, 0.22)
    const lampCase = new THREE.Mesh(lampCaseGeo, darkMetalMat)
    lampCase.position.set(0, 2.15, -radius - 0.36)
    const lampLensGeo = new THREE.BoxGeometry(0.45, 0.14, 0.06)
    const lampLens = new THREE.Mesh(lampLensGeo, blinkLedMat)
    lampLens.position.set(0, 2.15, -radius - 0.46)

    const aditLight = new THREE.PointLight(accentColor, 1.8, 10, 1.5)
    aditLight.position.set(0, 1.9, -radius - 0.8)

    rig.add(arch, southWall, jamW, jamE, lintel, hazardStrip, doorPivot, lampCase, lampLens, aditLight)
    disposables.push(
      archGeo,
      archMat,
      southWallGeo,
      frameMat,
      hazardMat,
      jamGeo,
      lintelGeo,
      hazardStripGeo,
      doorLeafGeo,
      doorRibGeo,
      blinkLedMat,
      lampCaseGeo,
      lampLensGeo,
      aditLight
    )

} else if (style === 'subway-tracks') {
// Пути утоплены ниже уровня перрона (балласт на y = -0.82, головка рельса на y = -0.68)
const len = entity.size.x || 56
const trackW = entity.size.z || 4.8
const bedGeo = new THREE.BoxGeometry(len, 0.08, trackW)
const bed = new THREE.Mesh(bedGeo, darkMetalMat)
bed.position.y = -0.82
rig.add(bed)
disposables.push(bedGeo)
const tieGeo = new THREE.BoxGeometry(0.28, 0.12, 2.35)
const railGeo = new THREE.BoxGeometry(len, 0.14, 0.09)
const thirdRailGeo = new THREE.BoxGeometry(len, 0.24, 0.18)
disposables.push(tieGeo, railGeo, thirdRailGeo)
const tieStep = 0.85
const tieCount = Math.floor(len / tieStep)
const startX = -((tieCount - 1) * tieStep) * 0.5
for (let i = 0; tieCount > i; i++) {
const tie = new THREE.Mesh(tieGeo, woodMat)
tie.position.set(startX + i * tieStep, -0.76, 0)
rig.add(tie)
}
for (const rz of [-0.76, 0.76]) {
const rail = new THREE.Mesh(railGeo, lightTrimMat)
rail.position.set(0, -0.68, rz)
rig.add(rail)
}
const thirdRail = new THREE.Mesh(thirdRailGeo, accentNeonMat)
thirdRail.position.set(0, -0.58, -1.45)
rig.add(thirdRail)
} else if (style === 'subway-platform') {
// Платформа с верхней поверхностью на y = 0.02 и вертикальным цоколем вниз до путевого ложа (y = -0.82)
const len = entity.size.x || 56
const w = entity.size.z || 15
const deckGeo = new THREE.BoxGeometry(len, 0.84, w)
const deck = new THREE.Mesh(deckGeo, marbleMat)
deck.position.y = -0.4
const edgeStripGeo = new THREE.BoxGeometry(len, 0.04, 0.24)
const stripNorth = new THREE.Mesh(edgeStripGeo, warningLineMat)
stripNorth.position.set(0, 0.025, -w * 0.5 + 0.35)
const stripSouth = new THREE.Mesh(edgeStripGeo, warningLineMat)
stripSouth.position.set(0, 0.025, w * 0.5 - 0.35)
rig.add(deck, stripNorth, stripSouth)
disposables.push(deckGeo, edgeStripGeo)
} else if (style === 'station-ceiling') {
const len = entity.size.x || 60
const h = entity.size.y || 4.4
const w = entity.size.z || 32
ceilingGroup = new THREE.Group()
rig.add(ceilingGroup)
const roofSlabGeo = new THREE.BoxGeometry(len, 0.25, w)
const roofSlab = new THREE.Mesh(roofSlabGeo, darkMetalMat)
roofSlab.position.y = h + 0.12
ceilingGroup.add(roofSlab)
disposables.push(roofSlabGeo)
const archBeamGeo = new THREE.BoxGeometry(0.45, 0.35, w - 0.4)
const lightTubeGeo = new THREE.BoxGeometry(0.22, 0.08, 4.8)
disposables.push(archBeamGeo, lightTubeGeo)
for (let bx = -len * 0.45; len * 0.45 >= bx; bx += 6.5) {
const beam = new THREE.Mesh(archBeamGeo, steelMat)
beam.position.set(bx, h - 0.12, 0)
ceilingGroup.add(beam)
for (const lz of [-8.5, 0, 8.5]) {
const tube = new THREE.Mesh(lightTubeGeo, headlightMat)
tube.position.set(bx + 3.2, h - 0.04, lz)
ceilingGroup.add(tube)
}
}
  } else if (style === 'sos-pillar') {
    const h = entity.size.y || 3.3

    const chromeMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
    const bluePanelMat = new THREE.MeshLambertMaterial({ color: 0x1e3a8a })
    const redPanelMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 })
    const screenFrameMat = new THREE.MeshLambertMaterial({ color: 0x09090b })
    const screenGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    const whiteTextMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    const redBadgeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })

    disposables.push(
      chromeMat,
      bluePanelMat,
      redPanelMat,
      screenFrameMat,
      screenGlowMat,
      whiteTextMat,
      redBadgeMat
    )

    // 1. Хромированная трубчатая рама по бокам и перекладины снизу (как на фото метро)
    const postGeo = new THREE.CylinderGeometry(0.032, 0.032, h, 10)
    const crossBarGeo = new THREE.CylinderGeometry(0.024, 0.024, 1.06, 8)
    crossBarGeo.rotateZ(Math.PI / 2)
    disposables.push(postGeo, crossBarGeo)

    for (const px of [-0.52, 0.52]) {
      for (const pz of [-0.14, 0.14]) {
        const post = new THREE.Mesh(postGeo, chromeMat)
        post.position.set(px, h * 0.5, pz)
        rig.add(post)
      }
    }
    for (const by of [0.16, 0.34, 2.38]) {
      const barF = new THREE.Mesh(crossBarGeo, chromeMat)
      barF.position.set(0, by, 0.14)
      const barB = new THREE.Mesh(crossBarGeo, chromeMat)
      barB.position.set(0, by, -0.14)
      rig.add(barF, barB)
    }

    // 2. Двухцветный вертикальный корпус: левая половина синяя (ИНФО), правая — красная (SOS)
    const panelH = 2.15
    const halfPanelGeo = new THREE.BoxGeometry(0.45, panelH, 0.22)
    const blueHalf = new THREE.Mesh(halfPanelGeo, bluePanelMat)
    blueHalf.position.set(-0.225, 0.22 + panelH * 0.5, 0)
    const redHalf = new THREE.Mesh(halfPanelGeo, redPanelMat)
    redHalf.position.set(0.225, 0.22 + panelH * 0.5, 0)
    rig.add(blueHalf, redHalf)
    disposables.push(halfPanelGeo)

    // 3. Двусторонние кнопки i (ИНФО), колокольчик (SOS) и белый круг с красной буквой «М»
    const iconCircleGeo = new THREE.CircleGeometry(0.075, 16)
    const mBadgeGeo = new THREE.CircleGeometry(0.095, 18)
    const btnGeo = new THREE.BoxGeometry(0.09, 0.09, 0.04)
    disposables.push(iconCircleGeo, mBadgeGeo, btnGeo)

    for (const faceSign of [-1, 1]) {
      const fz = faceSign * 0.115
      const rotY = faceSign === 1 ? 0 : Math.PI

      // Значки i и SOS в верхней части панели
      const infoIcon = new THREE.Mesh(iconCircleGeo, whiteTextMat)
      infoIcon.position.set(-0.22, 2.16, fz)
      infoIcon.rotation.y = rotY

      const sosIcon = new THREE.Mesh(iconCircleGeo, whiteTextMat)
      sosIcon.position.set(0.22, 2.16, fz)
      sosIcon.rotation.y = rotY

      // Белый логотип «М» по центру стыка синей и красной половин
      const mCircle = new THREE.Mesh(mBadgeGeo, whiteTextMat)
      mCircle.position.set(0, 1.86, fz + faceSign * 0.002)
      mCircle.rotation.y = rotY

      const mCore = new THREE.Mesh(iconCircleGeo, redBadgeMat)
      mCore.scale.set(0.65, 0.65, 1)
      mCore.position.set(0, 1.86, fz + faceSign * 0.004)
      mCore.rotation.y = rotY

      // Кнопки вызова
      const btnInfo = new THREE.Mesh(btnGeo, whiteTextMat)
      btnInfo.position.set(-0.22, 1.32, fz)
      const btnSos = new THREE.Mesh(btnGeo, whiteTextMat)
      btnSos.position.set(0.22, 1.32, fz)

      rig.add(infoIcon, sosIcon, mCircle, mCore, btnInfo, btnSos)
    }

    // 4. Широкий верхний двусторонний медиаэкран (табло времени, маршрутов и трансляции)
    const monitorFrameGeo = new THREE.BoxGeometry(1.36, 0.78, 0.28)
    const monitorFrame = new THREE.Mesh(monitorFrameGeo, screenFrameMat)
    monitorFrame.position.set(0, 2.86, 0)

    const screenGeo = new THREE.PlaneGeometry(1.24, 0.66)
    const screenF = new THREE.Mesh(screenGeo, screenGlowMat)
    screenF.position.set(0, 2.86, 0.145)
    const screenB = new THREE.Mesh(screenGeo, screenGlowMat)
    screenB.position.set(0, 2.86, -0.145)
    screenB.rotation.y = Math.PI

    rig.add(monitorFrame, screenF, screenB)
    disposables.push(monitorFrameGeo, screenGeo)

} else if (style === 'turnstile-row') {
const count = Math.max(3, Number(entity.meta.count ?? 5))
const stepZ = 1.45
const bodyGeo = new THREE.BoxGeometry(1.5, 1.05, 0.28)
const topGeo = new THREE.BoxGeometry(1.56, 0.08, 0.32)
const flapGeo = new THREE.BoxGeometry(0.06, 0.68, 0.52)
disposables.push(bodyGeo, topGeo, flapGeo)
turnstileFlaps = []
const startZ = -((count - 1) * stepZ) * 0.5
for (let i = 0; count >= i; i++) {
const tz = startZ + i * stepZ
const post = new THREE.Mesh(bodyGeo, steelMat)
post.position.set(0, 0.525, tz)
const cap = new THREE.Mesh(topGeo, accentNeonMat)
cap.position.set(0, 1.08, tz)
rig.add(post, cap)
if (count > i) {
const leftClosedZ = tz + 0.34
const rightClosedZ = tz + stepZ - 0.34
const flapLeft = new THREE.Mesh(flapGeo, accentNeonMat)
flapLeft.position.set(0, 0.55, leftClosedZ)
const flapRight = new THREE.Mesh(flapGeo, accentNeonMat)
flapRight.position.set(0, 0.55, rightClosedZ)
rig.add(flapLeft, flapRight)
turnstileFlaps.push(
{ mesh: flapLeft, closedZ: leftClosedZ, dir: -1 },
{ mesh: flapRight, closedZ: rightClosedZ, dir: 1 }
)
}
}
} else if (style === 'office-desk') {
const deskGeo = new THREE.BoxGeometry(1.6, 0.08, 0.85)
const legGeo = new THREE.BoxGeometry(0.08, 0.74, 0.78)
const monStandGeo = new THREE.BoxGeometry(0.14, 0.22, 0.14)
const monBodyGeo = new THREE.BoxGeometry(0.62, 0.38, 0.06)
const monScreenGeo = new THREE.BoxGeometry(0.56, 0.32, 0.02)
const chairSeatGeo = new THREE.BoxGeometry(0.5, 0.08, 0.48)
const chairBackGeo = new THREE.BoxGeometry(0.48, 0.52, 0.08)
const chairLegGeo = new THREE.CylinderGeometry(0.05, 0.22, 0.44, 8)
disposables.push(
deskGeo,
legGeo,
monStandGeo,
monBodyGeo,
monScreenGeo,
chairSeatGeo,
chairBackGeo,
chairLegGeo
)
const deskTop = new THREE.Mesh(deskGeo, woodMat)
deskTop.position.set(0, 0.75, 0)
const legL = new THREE.Mesh(legGeo, darkMetalMat)
legL.position.set(-0.72, 0.37, 0)
const legR = new THREE.Mesh(legGeo, darkMetalMat)
legR.position.set(0.72, 0.37, 0)
for (const mx of [-0.36, 0.36]) {
const stand = new THREE.Mesh(monStandGeo, darkMetalMat)
stand.position.set(mx, 0.88, -0.18)
const frame = new THREE.Mesh(monBodyGeo, darkMetalMat)
frame.position.set(mx, 1.12, -0.18)
const screen = new THREE.Mesh(monScreenGeo, screenGlowMat)
screen.position.set(mx, 1.12, -0.14)
rig.add(stand, frame, screen)
}
const chairBase = new THREE.Mesh(chairLegGeo, darkMetalMat)
chairBase.position.set(0, 0.22, 0.58)
const chairSeat = new THREE.Mesh(chairSeatGeo, steelMat)
chairSeat.position.set(0, 0.46, 0.58)
const chairBack = new THREE.Mesh(chairBackGeo, steelMat)
chairBack.position.set(0, 0.74, 0.8)
rig.add(deskTop, legL, legR, chairBase, chairSeat, chairBack)
    } else if (style === 'wiretap-server') {
    const w = entity.size.x || 1.4
    const h = entity.size.y || 2.3
    const d = entity.size.z || 1.0

    // 1. Внешний 19-дюймовый металлический каркас шкафа
    const cabinetGeo = new THREE.BoxGeometry(w, h, d)
    const cabinet = new THREE.Mesh(cabinetGeo, darkMetalMat)
    cabinet.position.set(0, h * 0.5, 0)

    // 2. Утопленная передняя серверная ниша и боковые направляющие
    const bayGeo = new THREE.BoxGeometry(w * 0.84, h * 0.88, 0.06)
    const bayMat = new THREE.MeshLambertMaterial({ color: 0x050811 })
    const bay = new THREE.Mesh(bayGeo, bayMat)
    bay.position.set(0, h * 0.5, d * 0.5 - 0.01)

    // 3. Верхний кабель-рост (труба-короб проводов к потолку)
    const ductGeo = new THREE.BoxGeometry(w * 0.45, 1.9, d * 0.45)
    const duct = new THREE.Mesh(ductGeo, steelMat)
    duct.position.set(0, h + 0.95, 0)

    rig.add(cabinet, bay, duct)
    disposables.push(cabinetGeo, bayGeo, bayMat, ductGeo)

    // 4. Блейд-серверы (8 ярусов 2U) со светодиодными индикаторами
    const bladeGeo = new THREE.BoxGeometry(w * 0.78, h * 0.075, 0.05)
    const ledGeo = new THREE.BoxGeometry(0.05, 0.035, 0.03)
    const okLedMat = new THREE.MeshBasicMaterial({ color: 0x10b981 })
    const netLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    blinkLedMat = new THREE.MeshBasicMaterial({ color: accentColor })
    disposables.push(bladeGeo, ledGeo, okLedMat, netLedMat, blinkLedMat)

    const levels = 8
    for (let i = 0; levels > i; i++) {
      const ly = h * 0.14 + i * (h * 0.095)
      const blade = new THREE.Mesh(bladeGeo, steelMat)
      blade.position.set(0, ly, d * 0.5 + 0.02)
      rig.add(blade)

      // Индикаторы активности на каждом блейде
      const led1 = new THREE.Mesh(ledGeo, okLedMat)
      led1.position.set(-w * 0.3, ly, d * 0.5 + 0.045)
      const led2 = new THREE.Mesh(ledGeo, i % 2 === 0 ? netLedMat : blinkLedMat)
      led2.position.set(-w * 0.22, ly, d * 0.5 + 0.045)
      const led3 = new THREE.Mesh(ledGeo, blinkLedMat)
      led3.position.set(w * 0.28, ly, d * 0.5 + 0.045)
      rig.add(led1, led2, led3)
    }

  } else if (style === 'escalator') {
    // Эскалатор метрополитена (спуск сверху слева +3.2м вправо вниз 0.0м)
    const len = entity.size.x || 10.6
    const dropH = entity.size.y || 3.2
    const w = entity.size.z || 3.6
    const slopeLen = Math.hypot(len, dropH)
    const slopeAngle = Math.atan2(-dropH, len)

    const rampGroup = new THREE.Group()
    rampGroup.position.set(0, dropH * 0.5, 0)
    rampGroup.rotation.z = slopeAngle
    rig.add(rampGroup)

    // Несущий короб эскалатора
    const trussGeo = new THREE.BoxGeometry(slopeLen, 0.55, w)
    const truss = new THREE.Mesh(trussGeo, darkMetalMat)
    truss.position.y = -0.28
    rampGroup.add(truss)
    disposables.push(trussGeo)

    // Ступени полотна эскалатора
    const stepGeo = new THREE.BoxGeometry(0.42, 0.14, w - 0.55)
    disposables.push(stepGeo)
    const stepCount = Math.floor(slopeLen / 0.46)
    const startS = -((stepCount - 1) * 0.46) * 0.5
    for (let i = 0; stepCount > i; i++) {
      const st = new THREE.Mesh(stepGeo, steelMat)
      st.position.set(startS + i * 0.46, 0.05, 0)
      rampGroup.add(st)
    }

    // 3 балюстрады (по краям и разделительная по центру) с чёрными поручнями и неоновой подсветкой
    const balGeo = new THREE.BoxGeometry(slopeLen + 0.4, 0.88, 0.18)
    const railGeo = new THREE.BoxGeometry(slopeLen + 0.6, 0.1, 0.24)
    const stripGeo = new THREE.BoxGeometry(slopeLen, 0.06, 0.04)
    disposables.push(balGeo, railGeo, stripGeo)

    for (const bz of [-w * 0.5 + 0.12, 0, w * 0.5 - 0.12]) {
      const bal = new THREE.Mesh(balGeo, lightTrimMat)
      bal.position.set(0, 0.44, bz)
      const rail = new THREE.Mesh(railGeo, darkMetalMat)
      rail.position.set(0, 0.9, bz)
      rampGroup.add(bal, rail)
    }

    for (const sz of [-w * 0.5 + 0.24, w * 0.5 - 0.24]) {
      const strip = new THREE.Mesh(stripGeo, accentNeonMat)
      strip.position.set(0, 0.12, sz)
      rampGroup.add(strip)
    }
} else {
const w = entity.size.x || 1.2
const h = entity.size.y || 4.4
const d = entity.size.z || 1.2
const plinthGeo = new THREE.BoxGeometry(w + 0.28, 0.45, d + 0.28)
const shaftGeo = new THREE.BoxGeometry(w, h - 0.85, d)
const capitalGeo = new THREE.BoxGeometry(w + 0.34, 0.38, d + 0.34)
const neonBandGeo = new THREE.BoxGeometry(w + 0.38, 0.1, d + 0.38)
const plinth = new THREE.Mesh(plinthGeo, darkMetalMat)
plinth.position.y = 0.225
const shaft = new THREE.Mesh(shaftGeo, marbleMat)
shaft.position.y = 0.45 + (h - 0.85) * 0.5
const capital = new THREE.Mesh(capitalGeo, darkMetalMat)
capital.position.y = h - 0.2
const neonBand = new THREE.Mesh(neonBandGeo, accentNeonMat)
neonBand.position.y = h - 0.42
rig.add(plinth, shaft, capital, neonBand)
disposables.push(plinthGeo, shaftGeo, capitalGeo, neonBandGeo)
}
const phaseOffset = (entity.pos.x + entity.pos.z) * 0.35
let flapOpenProgress = entity.state.value === 'open' ? 1 : 0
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
onFrame:
blinkLedMat || ceilingGroup || turnstileFlaps
? (dt, elapsed) => {
if (ceilingGroup) {
ceilingGroup.visible = input.cameraMode.value === 'fps'
}
if (blinkLedMat) {
const pulse = 0.55 + 0.45 * Math.sin(elapsed * 5.0 + phaseOffset)
blinkLedMat.color.setHex(accentColor).multiplyScalar(pulse)
}
if (turnstileFlaps) {
const target = entity.state.value === 'open' ? 1 : 0
if (Math.abs(flapOpenProgress - target) > 0.001) {
flapOpenProgress +=
Math.sign(target - flapOpenProgress) *
Math.min(Math.abs(target - flapOpenProgress), dt * 3.2)
for (const f of turnstileFlaps) {
f.mesh.position.z = f.closedZ + f.dir * 0.32 * flapOpenProgress
f.mesh.scale.z = Math.max(0.05, 1 - flapOpenProgress * 0.92)
}
}
}
}
: undefined,
}
}
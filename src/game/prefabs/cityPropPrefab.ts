import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildCityPropPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const style = String(entity.meta.propStyle ?? 'barricade')
  const accentColor = entity.color || 0x38bdf8

  const concreteMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  const neonMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })

  // Ссылки для анимации водных струй фонтана
  const fountainJets: THREE.Mesh[] = []

  const disposables: Array<{ dispose: () => void }> = [
    concreteMat,
    darkMetalMat,
    stripeMat,
    neonMat,
    tailMat,
  ]

  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  let beaconMesh: THREE.Mesh | null = null
  let neonSignMat: THREE.MeshBasicMaterial | null = null
  let neonSignTex: THREE.CanvasTexture | null = null
  let carSmokeUpdate: ((dt: number, elapsed: number) => void) | undefined

  if (style === 'wrecked-car') {
    const isSmoking = Boolean(entity.meta.smoking)
    const bodyPaintMat = new THREE.MeshLambertMaterial({ color: accentColor || 0x334155 })
    const glassMat = new THREE.MeshLambertMaterial({
      color: 0x0f172a,
      emissive: 0x1e293b,
      emissiveIntensity: 0.25,
    })
    const rimMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
    const lightGeo = new THREE.BoxGeometry(0.36, 0.1, 0.08)
    disposables.push(bodyPaintMat, glassMat, rimMat, lightGeo)

    // 1. Основной кузов, бамперы и радиаторная решётка
    const chassisGeo = new THREE.BoxGeometry(1.72, 0.52, 3.45)
    const bumperGeo = new THREE.BoxGeometry(1.78, 0.2, 0.22)
    const grilleGeo = new THREE.BoxGeometry(0.95, 0.22, 0.06)
    const cabinGeo = new THREE.BoxGeometry(1.42, 0.46, 1.65)
    const windshieldGeo = new THREE.BoxGeometry(1.32, 0.36, 0.08)
    const sideWindowGeo = new THREE.BoxGeometry(1.46, 0.3, 1.35)
    disposables.push(chassisGeo, bumperGeo, grilleGeo, cabinGeo, windshieldGeo, sideWindowGeo)

    const chassis = new THREE.Mesh(chassisGeo, bodyPaintMat)
    chassis.position.y = 0.48

    const frontBumper = new THREE.Mesh(bumperGeo, darkMetalMat)
    frontBumper.position.set(0, 0.36, 1.72)

    const rearBumper = new THREE.Mesh(bumperGeo, darkMetalMat)
    rearBumper.position.set(0, 0.36, -1.72)

    const grille = new THREE.Mesh(grilleGeo, darkMetalMat)
    grille.position.set(0, 0.52, 1.73)

    const cabin = new THREE.Mesh(cabinGeo, bodyPaintMat)
    cabin.position.set(0, 0.94, -0.22)

    const windshieldFront = new THREE.Mesh(windshieldGeo, glassMat)
    windshieldFront.position.set(0, 0.93, 0.62)
    windshieldFront.rotation.x = -0.32

    const windshieldRear = new THREE.Mesh(windshieldGeo, glassMat)
    windshieldRear.position.set(0, 0.93, -1.06)
    windshieldRear.rotation.x = 0.32

    const sideWindows = new THREE.Mesh(sideWindowGeo, glassMat)
    sideWindows.position.set(0, 0.95, -0.22)

    rig.add(
      chassis,
      frontBumper,
      rearBumper,
      grille,
      cabin,
      windshieldFront,
      windshieldRear,
      sideWindows
    )

    // 2. Колёса с металлическими дисками
    const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14)
    wheelGeo.rotateZ(Math.PI / 2)
    const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.26, 10)
    rimGeo.rotateZ(Math.PI / 2)
    disposables.push(wheelGeo, rimGeo)

    for (const [wx, wz] of [
      [-0.86, 1.06],
      [0.86, 1.06],
      [-0.86, -1.06],
      [0.86, -1.06],
    ]) {
      const wheel = new THREE.Mesh(wheelGeo, darkMetalMat)
      wheel.position.set(wx, 0.33, wz)
      const rim = new THREE.Mesh(rimGeo, rimMat)
      rim.position.set(wx, 0.33, wz)
      rig.add(wheel, rim)
    }

    // 3. Фары и стоп-сигналы
    const headL = new THREE.Mesh(lightGeo, neonMat)
    headL.position.set(-0.62, 0.54, 1.73)
    const headR = new THREE.Mesh(lightGeo, neonMat)
    headR.position.set(0.62, 0.54, 1.73)
    const tailL = new THREE.Mesh(lightGeo, tailMat)
    tailL.position.set(-0.62, 0.56, -1.73)
    const tailR = new THREE.Mesh(lightGeo, tailMat)
    tailR.position.set(0.62, 0.56, -1.73)
    rig.add(headL, headR, tailL, tailR)

    // 4. Вариант с дымящимся приоткрытым капотом (meta.smoking: true)
    if (isSmoking) {
      const engineBayGeo = new THREE.BoxGeometry(1.25, 0.25, 0.95)
      const emberMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
      const hoodGeo = new THREE.BoxGeometry(1.52, 0.07, 1.08)
      disposables.push(engineBayGeo, emberMat, hoodGeo)

      const engineBay = new THREE.Mesh(engineBayGeo, emberMat)
      engineBay.position.set(0, 0.66, 1.15)

      const hoodPivot = new THREE.Group()
      hoodPivot.position.set(0, 0.74, 0.64)
      hoodPivot.rotation.x = -0.34

      const hood = new THREE.Mesh(hoodGeo, bodyPaintMat)
      hood.position.set(0, 0.02, 0.54)
      hoodPivot.add(hood)

      rig.add(engineBay, hoodPivot)

      const SMOKE_COUNT = 16
      const smokeGeo = new THREE.SphereGeometry(0.24, 7, 7)
      disposables.push(smokeGeo)

      interface SmokePuff {
        mesh: THREE.Mesh
        mat: THREE.MeshBasicMaterial
        phase: number
        driftX: number
        driftZ: number
      }

      const puffs: SmokePuff[] = []
      for (let i = 0; SMOKE_COUNT > i; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x475569 : 0x1e293b,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        })
        disposables.push(mat)
        const mesh = new THREE.Mesh(smokeGeo, mat)
        rig.add(mesh)
        puffs.push({
          mesh,
          mat,
          phase: i / SMOKE_COUNT,
          driftX: (Math.random() - 0.5) * 0.55,
          driftZ: (Math.random() - 0.5) * 0.45,
        })
      }

      carSmokeUpdate = (_dt, elapsed) => {
        emberMat.color.setHex(Math.sin(elapsed * 14) > 0 ? 0xf97316 : 0xdc2626)

        for (const p of puffs) {
          const t = (elapsed * 0.42 + p.phase) % 1
          p.mesh.position.set(
            p.driftX * t * 1.4,
            0.82 + t * 2.5,
            1.2 + p.driftZ * t * 1.4
          )
          const scale = 0.45 + t * 1.65
          p.mesh.scale.setScalar(scale)
          p.mat.opacity = (1 - t) * 0.48
        }
      }
    }
  } else if (style === 'kiosk') {
    const baseGeo = new THREE.BoxGeometry(1.1, 0.35, 0.7)
    const pillarGeo = new THREE.BoxGeometry(0.95, 2.3, 0.32)
    const screenGeo = new THREE.PlaneGeometry(0.76, 1.45)
    const capGeo = new THREE.BoxGeometry(1.05, 0.16, 0.42)
    disposables.push(baseGeo, pillarGeo, screenGeo, capGeo)

    const base = new THREE.Mesh(baseGeo, darkMetalMat)
    base.position.y = 0.175
    const pillar = new THREE.Mesh(pillarGeo, concreteMat)
    pillar.position.y = 1.45
    const cap = new THREE.Mesh(capGeo, neonMat)
    cap.position.y = 2.66

    const screenFront = new THREE.Mesh(screenGeo, neonMat)
    screenFront.position.set(0, 1.55, 0.165)
    const screenBack = new THREE.Mesh(screenGeo, neonMat)
    screenBack.position.set(0, 1.55, -0.165)
    screenBack.rotation.y = Math.PI

    rig.add(base, pillar, cap, screenFront, screenBack)
  } else if (style === 'bus-stop') {
    const roofGeo = new THREE.BoxGeometry(3.4, 0.14, 1.4)
    const backGlassGeo = new THREE.BoxGeometry(3.2, 2.1, 0.08)
    const postGeo = new THREE.BoxGeometry(0.1, 2.25, 0.1)
    const benchGeo = new THREE.BoxGeometry(2.4, 0.12, 0.45)
    const signGeo = new THREE.BoxGeometry(0.85, 0.36, 0.14)
    disposables.push(roofGeo, backGlassGeo, postGeo, benchGeo, signGeo)

    const glassMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.22,
    })
    disposables.push(glassMat)

    const roof = new THREE.Mesh(roofGeo, darkMetalMat)
    roof.position.set(0, 2.28, 0)

    const backWall = new THREE.Mesh(backGlassGeo, glassMat)
    backWall.position.set(0, 1.15, -0.55)

    const bench = new THREE.Mesh(benchGeo, concreteMat)
    bench.position.set(0, 0.48, -0.25)

    const sign = new THREE.Mesh(signGeo, neonMat)
    sign.position.set(1.45, 2.52, 0.35)

    for (const px of [-1.55, 1.55]) {
      const postF = new THREE.Mesh(postGeo, concreteMat)
      postF.position.set(px, 1.12, 0.52)
      const postB = new THREE.Mesh(postGeo, concreteMat)
      postB.position.set(px, 1.12, -0.55)
      rig.add(postF, postB)
    }

    rig.add(roof, backWall, bench, sign)
  } else if (style === 'subway-entrance') {
    const wallGeo = new THREE.BoxGeometry(0.28, 1.15, 3.2)
    const archPillarGeo = new THREE.BoxGeometry(0.24, 2.5, 0.24)
    const archTopGeo = new THREE.BoxGeometry(2.7, 0.38, 0.32)
    const stepGeo = new THREE.BoxGeometry(2.1, 0.16, 0.45)
    const pitGeo = new THREE.PlaneGeometry(2.1, 2.9)
    pitGeo.rotateX(-Math.PI / 2)
    disposables.push(wallGeo, archPillarGeo, archTopGeo, stepGeo, pitGeo)

    const wallL = new THREE.Mesh(wallGeo, concreteMat)
    wallL.position.set(-1.2, 0.58, 0)
    const wallR = new THREE.Mesh(wallGeo, concreteMat)
    wallR.position.set(1.2, 0.58, 0)

    const pillarL = new THREE.Mesh(archPillarGeo, darkMetalMat)
    pillarL.position.set(-1.2, 1.25, 1.45)
    const pillarR = new THREE.Mesh(archPillarGeo, darkMetalMat)
    pillarR.position.set(1.2, 1.25, 1.45)

    const archSign = new THREE.Mesh(archTopGeo, neonMat)
    archSign.position.set(0, 2.55, 1.45)

    const pit = new THREE.Mesh(pitGeo, darkMetalMat)
    pit.position.set(0, 0.02, -0.05)

    for (let s = 0; 4 > s; s++) {
      const step = new THREE.Mesh(stepGeo, concreteMat)
      step.position.set(0, 0.08 - s * 0.02, 1.1 - s * 0.55)
      rig.add(step)
    }

    rig.add(wallL, wallR, pillarL, pillarR, archSign, pit)
  } else if (style === 'soviet-nii') {
    const travertineMat = new THREE.MeshLambertMaterial({ color: 0xc9c2b6 }) // Светло-бежевый травертин
    const darkConcreteMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
    const friezeMat = new THREE.MeshLambertMaterial({ color: 0x3b2d24 }) // Тёмно-коричневый фриз портика
    const soffitMat = new THREE.MeshLambertMaterial({ color: 0x292524 }) // Подшивка козырька
    const yellowFrameMat = new THREE.MeshLambertMaterial({ color: 0xd97706 }) // Охристо-жёлтые оконные рамы
    const darkGlassMat = new THREE.MeshLambertMaterial({
      color: 0x1e293b,
      emissive: 0x0f172a,
      emissiveIntensity: 0.45,
    })
    const towerWindowMat = new THREE.MeshLambertMaterial({
      color: 0x334155,
      emissive: 0x1e293b,
      emissiveIntensity: 0.35,
    })
    const graniteMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
    const railMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }) // Хромированные перила
    const bronzeDoorMat = new THREE.MeshLambertMaterial({ color: 0x451a03 })
    const spotLightMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 })

    disposables.push(
      travertineMat,
      darkConcreteMat,
      friezeMat,
      soffitMat,
      yellowFrameMat,
      darkGlassMat,
      towerWindowMat,
      graniteMat,
      railMat,
      bronzeDoorMat,
      spotLightMat
    )

    // 1. Нижний двухэтажный стилобат (ширина 18м, высота 6.6м, глубина 5.4м)
    const stylobateGeo = new THREE.BoxGeometry(18, 6.6, 5.4)
    const stylobate = new THREE.Mesh(stylobateGeo, travertineMat)
    stylobate.position.set(0, 3.3, 0)
    root.add(stylobate)
    disposables.push(stylobateGeo)

    // Межэтажный пояс из травертина и ленточное остекление 2-го этажа с жёлтыми рамами
    const winBandGeo = new THREE.BoxGeometry(17.6, 1.35, 0.22)
    const winBand = new THREE.Mesh(winBandGeo, darkGlassMat)
    winBand.position.set(0, 5.15, 2.66)
    root.add(winBand)
    disposables.push(winBandGeo)

    const hFrameGeo = new THREE.BoxGeometry(17.7, 0.12, 0.28)
    const vFrameGeo = new THREE.BoxGeometry(0.11, 1.42, 0.28)
    disposables.push(hFrameGeo, vFrameGeo)

    for (const fy of [4.48, 5.82]) {
      const hBar = new THREE.Mesh(hFrameGeo, yellowFrameMat)
      hBar.position.set(0, fy, 2.68)
      root.add(hBar)
    }
    for (let fx = -8.4; 8.5 >= fx; fx += 1.4) {
      const vBar = new THREE.Mesh(vFrameGeo, yellowFrameMat)
      vBar.position.set(fx, 5.15, 2.68)
      root.add(vBar)
    }

    // Витражи 1-го этажа по бокам от центрального входа
    const sideGlassGeo = new THREE.BoxGeometry(4.4, 3.1, 0.2)
    const sideMullionGeo = new THREE.BoxGeometry(0.1, 3.2, 0.25)
    disposables.push(sideGlassGeo, sideMullionGeo)

    for (const side of [-1, 1]) {
      const glass = new THREE.Mesh(sideGlassGeo, darkGlassMat)
      glass.position.set(side * 6.2, 1.85, 2.65)
      root.add(glass)

      for (const mOff of [-1.5, 0, 1.5]) {
        const mullion = new THREE.Mesh(sideMullionGeo, friezeMat)
        mullion.position.set(side * 6.2 + mOff, 1.85, 2.68)
        root.add(mullion)
      }
    }

    // 2. Высотный 12-этажный главный корпус сзади (ступенькой вверх, как на фото Склифосовского)
    const towerGeo = new THREE.BoxGeometry(16.8, 13.5, 4.2)
    const tower = new THREE.Mesh(towerGeo, travertineMat)
    tower.position.set(0, 13.35, -0.9)
    root.add(tower)
    disposables.push(towerGeo)

    // Ритмичная сетка квадратных окон в ячеистом фасаде высотного корпуса
    const cellWinGeo = new THREE.BoxGeometry(0.95, 0.95, 0.16)
    disposables.push(cellWinGeo)
    for (let row = 0; 7 > row; row++) {
      const wy = 7.7 + row * 1.65
      for (let col = 0; 11 > col; col++) {
        const wx = -7.2 + col * 1.44
        const wMesh = new THREE.Mesh(cellWinGeo, towerWindowMat)
        wMesh.position.set(wx, wy, 1.18)
        root.add(wMesh)
      }
    }

    // 3. Выступающий тёмно-коричневый входной портик (козырёк-фриз + 2 опоры + светильники)
    const porticoCeilingGeo = new THREE.BoxGeometry(7.8, 0.35, 3.2)
    const porticoCeiling = new THREE.Mesh(porticoCeilingGeo, soffitMat)
    porticoCeiling.position.set(0, 3.55, 4.1)
    root.add(porticoCeiling)

    const friezeFrontGeo = new THREE.BoxGeometry(7.9, 1.65, 0.26)
    const friezeFront = new THREE.Mesh(friezeFrontGeo, friezeMat)
    friezeFront.position.set(0, 4.35, 5.62)
    root.add(friezeFront)

    const friezeSideGeo = new THREE.BoxGeometry(0.24, 1.65, 3.25)
    const friezeLeft = new THREE.Mesh(friezeSideGeo, friezeMat)
    friezeLeft.position.set(-3.83, 4.35, 4.1)
    const friezeRight = new THREE.Mesh(friezeSideGeo, friezeMat)
    friezeRight.position.set(3.83, 4.35, 4.1)
    root.add(friezeLeft, friezeRight)
    disposables.push(porticoCeilingGeo, friezeFrontGeo, friezeSideGeo)

    // Две коричневые металлические опоры козырька
    const postGeo = new THREE.BoxGeometry(0.24, 3.4, 0.24)
    disposables.push(postGeo)
    for (const px of [-2.45, 2.45]) {
      const post = new THREE.Mesh(postGeo, friezeMat)
      post.position.set(px, 1.85, 5.1)
      root.add(post)
    }

    // Точечные светильники под козырьком
    const spotGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10)
    disposables.push(spotGeo)
    for (const sx of [-2.6, -1.3, 0, 1.3, 2.6]) {
      for (const sz of [3.5, 4.7]) {
        const spot = new THREE.Mesh(spotGeo, spotLightMat)
        spot.position.set(sx, 3.36, sz)
        root.add(spot)
      }
    }

    // Входная группа (4 стеклянные двери в коричневых рамах)
    const entryFrameGeo = new THREE.BoxGeometry(5.6, 3.2, 0.28)
    const entryFrame = new THREE.Mesh(entryFrameGeo, bronzeDoorMat)
    entryFrame.position.set(0, 1.8, 2.72)
    root.add(entryFrame)
    disposables.push(entryFrameGeo)

    // 4. Широкая гранитная лестница (4 ступени) + хромированные поручни по бокам
    const stepHeights = [0.12, 0.24, 0.36, 0.48]
    for (let s = 0; 4 > s; s++) {
      const sGeo = new THREE.BoxGeometry(8.2, 0.13, 3.6 - s * 0.55)
      const sMesh = new THREE.Mesh(sGeo, graniteMat)
      sMesh.position.set(0, stepHeights[s] - 0.06, 4.4 - s * 0.28)
      root.add(sMesh)
      disposables.push(sGeo)
    }

    const railPostGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8)
    const railBarGeo = new THREE.BoxGeometry(0.05, 0.05, 2.5)
    disposables.push(railPostGeo, railBarGeo)
    for (const rx of [-3.85, -2.55, 2.55, 3.85]) {
      const pFront = new THREE.Mesh(railPostGeo, railMat)
      pFront.position.set(rx, 0.5, 5.95)
      const pBack = new THREE.Mesh(railPostGeo, railMat)
      pBack.position.set(rx, 0.85, 3.7)
      const bar = new THREE.Mesh(railBarGeo, railMat)
      bar.position.set(rx, 0.98, 4.82)
      bar.rotation.x = 0.18
      root.add(pFront, pBack, bar)
    }

    // 5. Тёмно-коричневая вывеска на фризе с двумя орденами и объёмными буквами (как на фото)
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas')
      canvas.width = 768
      canvas.height = 160
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.fillStyle = '#3b2d24'
        ctx.fillRect(0, 0, 768, 160)

        // Два советских ордена слева от текста (красно-золотые медальоны)
        const medalXList = [58, 114]
        for (const ox of medalXList) {
          ctx.beginPath()
          ctx.arc(ox, 80, 21, 0, Math.PI * 2)
          ctx.fillStyle = '#b91c1c'
          ctx.fill()
          ctx.lineWidth = 4
          ctx.strokeStyle = '#fbbf24'
          ctx.stroke()

          ctx.beginPath()
          ctx.arc(ox, 80, 8, 0, Math.PI * 2)
          ctx.fillStyle = '#fef08a'
          ctx.fill()
        }

        // Светлые объёмные буквы с тенью
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)'
        ctx.font = 'bold 31px sans-serif'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.fillText('НИИ СКОРОЙ ПОМОЩИ И НИИ-7', 182, 62)
        ctx.font = 'bold 26px sans-serif'
        ctx.fillText('им. Н. В. СКЛИФОСОВСКОГО • ТИТАН', 182, 106)

        ctx.fillStyle = '#e7e5e4'
        ctx.font = 'bold 31px sans-serif'
        ctx.fillText('НИИ СКОРОЙ ПОМОЩИ И НИИ-7', 180, 60)
        ctx.font = 'bold 26px sans-serif'
        ctx.fillText('им. Н. В. СКЛИФОСОВСКОГО • ТИТАН', 180, 104)

        const tex = new THREE.CanvasTexture(canvas)
        const signMat = new THREE.MeshBasicMaterial({ map: tex })
        const signGeo = new THREE.PlaneGeometry(7.5, 1.48)
        const signMesh = new THREE.Mesh(signGeo, signMat)
        signMesh.position.set(0, 4.35, 5.76)
        root.add(signMesh)
        disposables.push(tex, signMat, signGeo)
      }
    }

    root.rotation.y = Number(entity.meta.rotY ?? 0)
  } else if (style === 'park-fountain') {
    const basinStoneMat = new THREE.MeshLambertMaterial({ color: 0x78716c })
    const redGraniteMat = new THREE.MeshLambertMaterial({ color: 0x9a5b4a }) // Терракотово-розовый гранит постамента
    const waterMat = new THREE.MeshLambertMaterial({
      color: 0x0d9488,
      emissive: 0x115e59,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.86,
    })
    const bronzeMat = new THREE.MeshLambertMaterial({ color: 0x292524 })
    const jetMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
    })

    disposables.push(basinStoneMat, redGraniteMat, waterMat, bronzeMat, jetMat)

    // 1. Внешний парапет бассейна и водная гладь (7.2 × 7.2 м)
    const waterGeo = new THREE.CylinderGeometry(3.4, 3.4, 0.14, 28)
    const waterMesh = new THREE.Mesh(waterGeo, waterMat)
    waterMesh.position.y = 0.16
    root.add(waterMesh)
    disposables.push(waterGeo)

    const rimGeo = new THREE.TorusGeometry(3.5, 0.24, 10, 32)
    rimGeo.rotateX(Math.PI / 2)
    const rimMesh = new THREE.Mesh(rimGeo, basinStoneMat)
    rimMesh.position.y = 0.24
    root.add(rimMesh)
    disposables.push(rimGeo)

    // 2. Многоступенчатый терракотово-гранитный постамент (как на фото)
    const tierRadii = [2.25, 1.85, 1.45, 1.1]
    for (let i = 0; tierRadii.length > i; i++) {
      const tGeo = new THREE.CylinderGeometry(tierRadii[i] * 0.94, tierRadii[i], 0.26, 24)
      const tMesh = new THREE.Mesh(tGeo, redGraniteMat)
      tMesh.position.y = 0.32 + i * 0.24
      root.add(tMesh)
      disposables.push(tGeo)
    }

    // 3. Четыре бронзовые черепахи по краям гранитного уступа
    const shellGeo = new THREE.SphereGeometry(0.22, 10, 8)
    shellGeo.scale(1.15, 0.55, 1.35)
    const turtleHeadGeo = new THREE.SphereGeometry(0.08, 8, 8)
    disposables.push(shellGeo, turtleHeadGeo)

    for (let i = 0; 4 > i; i++) {
      const ang = (Math.PI / 4) + (i * Math.PI) / 2
      const tx = Math.cos(ang) * 1.65
      const tz = Math.sin(ang) * 1.65

      const turtle = new THREE.Group()
      turtle.position.set(tx, 0.86, tz)
      turtle.rotation.y = -ang + Math.PI / 2

      const shell = new THREE.Mesh(shellGeo, bronzeMat)
      const head = new THREE.Mesh(turtleHeadGeo, bronzeMat)
      head.position.set(0, 0.04, 0.28)
      turtle.add(shell, head)
      root.add(turtle)
    }

    // 4. Скульптурная группа из 4 фигур, поддерживающих верхнюю чашу
    const figureGeo = new THREE.CylinderGeometry(0.14, 0.18, 1.35, 10)
    const armGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.65, 8)
    disposables.push(figureGeo, armGeo)

    for (let i = 0; 4 > i; i++) {
      const ang = (i * Math.PI) / 2
      const fx = Math.cos(ang) * 0.42
      const fz = Math.sin(ang) * 0.42

      const fig = new THREE.Mesh(figureGeo, bronzeMat)
      fig.position.set(fx, 1.75, fz)
      root.add(fig)

      const arm = new THREE.Mesh(armGeo, bronzeMat)
      arm.position.set(fx * 1.15, 2.48, fz * 1.15)
      root.add(arm)
    }

    // Широкая основная чаша и малая верхняя чаша-навершие
    const mainBowlGeo = new THREE.CylinderGeometry(1.35, 0.45, 0.42, 24)
    const mainBowl = new THREE.Mesh(mainBowlGeo, bronzeMat)
    mainBowl.position.y = 2.82
    root.add(mainBowl)

    const topStemGeo = new THREE.CylinderGeometry(0.16, 0.24, 0.65, 12)
    const topStem = new THREE.Mesh(topStemGeo, bronzeMat)
    topStem.position.y = 3.25
    root.add(topStem)

    const topBowlGeo = new THREE.CylinderGeometry(0.58, 0.22, 0.22, 20)
    const topBowl = new THREE.Mesh(topBowlGeo, bronzeMat)
    topBowl.position.y = 3.62
    root.add(topBowl)
    disposables.push(mainBowlGeo, topStemGeo, topBowlGeo)

    // 5. Кольцо водяных струй по периметру бассейна + верхний плюмаж
    const jetGeo = new THREE.CylinderGeometry(0.03, 0.05, 1.0, 6)
    jetGeo.translate(0, 0.5, 0) // Опорная точка у поверхности воды
    disposables.push(jetGeo)

    const jetCount = 16
    for (let i = 0; jetCount > i; i++) {
      const ang = (i / jetCount) * Math.PI * 2
      const jet = new THREE.Mesh(jetGeo, jetMat)
      jet.position.set(Math.cos(ang) * 2.85, 0.22, Math.sin(ang) * 2.85)
      jet.rotation.z = -Math.cos(ang) * 0.14
      jet.rotation.x = Math.sin(ang) * 0.14
      root.add(jet)
      fountainJets.push(jet)
    }

    const crownJet = new THREE.Mesh(jetGeo, jetMat)
    crownJet.position.set(0, 3.7, 0)
    crownJet.scale.set(1.8, 0.75, 1.8)
    root.add(crownJet)
    fountainJets.push(crownJet)

    root.rotation.y = Number(entity.meta.rotY ?? 0)
    } else if (style === 'nightclub-facade') {
    const bodyGeo = new THREE.BoxGeometry(6.4, 3.8, 3.8)
    const doorRecessGeo = new THREE.BoxGeometry(2.2, 2.5, 0.2)
    const awningGeo = new THREE.BoxGeometry(4.2, 0.2, 1.5)
    const signBoardGeo = new THREE.BoxGeometry(4.6, 0.95, 0.22)
    const postGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.95, 10)
    const ropeGeo = new THREE.BoxGeometry(1.5, 0.05, 0.05)
    disposables.push(bodyGeo, doorRecessGeo, awningGeo, signBoardGeo, postGeo, ropeGeo)

    const clubWallMat = new THREE.MeshLambertMaterial({ color: 0x090d16 })
    const velvetMat = new THREE.MeshLambertMaterial({ color: 0x881337 })
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xfbbf24 })
    disposables.push(clubWallMat, velvetMat, goldMat)

    const clubBody = new THREE.Mesh(bodyGeo, clubWallMat)
    clubBody.position.y = 1.9

    const doorFrame = new THREE.Mesh(doorRecessGeo, darkMetalMat)
    doorFrame.position.set(0, 1.25, 1.85)

    const awning = new THREE.Mesh(awningGeo, velvetMat)
    awning.position.set(0, 2.65, 2.55)
    awning.rotation.x = 0.18

    // Бархатные ограждения у входа в VIP-клуб
    for (const side of [-1, 1]) {
      const p1 = new THREE.Mesh(postGeo, goldMat)
      p1.position.set(side * 1.45, 0.48, 2.2)
      const p2 = new THREE.Mesh(postGeo, goldMat)
      p2.position.set(side * 1.45, 0.48, 3.5)
      const rope = new THREE.Mesh(ropeGeo, velvetMat)
      rope.position.set(side * 1.45, 0.82, 2.85)
      rope.rotation.y = Math.PI / 2
      rig.add(p1, p2, rope)
    }

    // Неоновая вывеска «RED VELVET»
    if (typeof document !== 'undefined') {
      const signText = String(entity.meta.signText ?? 'RED VELVET')
      const signCanvas = document.createElement('canvas')
      signCanvas.width = 512
      signCanvas.height = 128
      const sCtx = signCanvas.getContext('2d')
      if (sCtx) {
        sCtx.fillStyle = '#05070c'
        sCtx.fillRect(0, 0, 512, 128)
        sCtx.strokeStyle = '#e11d48'
        sCtx.lineWidth = 8
        sCtx.strokeRect(8, 8, 496, 112)

        sCtx.font = 'bold 52px sans-serif'
        sCtx.textAlign = 'center'
        sCtx.textBaseline = 'middle'
        sCtx.shadowColor = '#f43f5e'
        sCtx.shadowBlur = 16
        sCtx.fillStyle = '#fb7185'
        sCtx.fillText(signText, 256, 66)

        neonSignTex = new THREE.CanvasTexture(signCanvas)
        neonSignTex.colorSpace = THREE.SRGBColorSpace
        neonSignMat = new THREE.MeshBasicMaterial({ map: neonSignTex })
        disposables.push(neonSignTex, neonSignMat)

        const signBoard = new THREE.Mesh(signBoardGeo, [
          darkMetalMat,
          darkMetalMat,
          darkMetalMat,
          darkMetalMat,
          neonSignMat,
          darkMetalMat,
        ])
        signBoard.position.set(0, 3.45, 2.02)
        rig.add(signBoard)
      }
    }

    rig.add(clubBody, doorFrame, awning)
  } else if (style === 'crime-body') {
    const coatMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
    const bloodPoolMat = new THREE.MeshBasicMaterial({
      color: 0xb91c1c,
      transparent: true,
      opacity: 0.88,
    })
    const dictaphoneMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    disposables.push(coatMat, skinMat, bloodPoolMat, dictaphoneMat)

    // Кровавый акцент на мокром асфальте (стилистика Sin City)
    const poolGeo = new THREE.CircleGeometry(0.95, 18)
    poolGeo.rotateX(-Math.PI / 2)
    const pool = new THREE.Mesh(poolGeo, bloodPoolMat)
    pool.scale.set(1.3, 1, 0.85)
    pool.position.set(0.1, 0.02, 0.08)

    // Торс в тёмном плаще
    const torsoGeo = new THREE.BoxGeometry(0.55, 0.24, 0.92)
    const torso = new THREE.Mesh(torsoGeo, coatMat)
    torso.position.set(0, 0.14, 0)
    torso.rotation.y = 0.15

    // Голова и волосы
    const headGeo = new THREE.SphereGeometry(0.17, 12, 10)
    const head = new THREE.Mesh(headGeo, skinMat)
    head.position.set(-0.08, 0.16, -0.56)

    // Руки и ноги
    const legGeo = new THREE.BoxGeometry(0.18, 0.16, 0.78)
    const legL = new THREE.Mesh(legGeo, darkMetalMat)
    legL.position.set(-0.16, 0.1, 0.76)
    legL.rotation.y = -0.18
    const legR = new THREE.Mesh(legGeo, darkMetalMat)
    legR.position.set(0.18, 0.1, 0.74)
    legR.rotation.y = 0.25

    const armGeo = new THREE.BoxGeometry(0.14, 0.14, 0.62)
    const armL = new THREE.Mesh(armGeo, coatMat)
    armL.position.set(-0.38, 0.11, -0.15)
    armL.rotation.y = 0.55
    const armR = new THREE.Mesh(armGeo, coatMat)
    armR.position.set(0.42, 0.11, -0.12)
    armR.rotation.y = -0.65

    // Диктофон с маячком возле вытянутой правой руки
    const deviceGeo = new THREE.BoxGeometry(0.14, 0.05, 0.22)
    const device = new THREE.Mesh(deviceGeo, dictaphoneMat)
    device.position.set(0.68, 0.04, -0.28)
    device.rotation.y = 0.4

    const ledGeo = new THREE.SphereGeometry(0.045, 8, 8)
    beaconMesh = new THREE.Mesh(ledGeo, tailMat)
    beaconMesh.position.set(0.68, 0.09, -0.28)

    disposables.push(poolGeo, torsoGeo, headGeo, legGeo, armGeo, deviceGeo, ledGeo)
    rig.add(pool, torso, head, legL, legR, armL, armR, device, beaconMesh)
    
  } else if (style === 'park-stairs') {
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
    const parapetMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
    const hedgeMat = new THREE.MeshLambertMaterial({ color: 0x15803d })
    disposables.push(stoneMat, parapetMat, hedgeMat)

    const w = entity.size.x || 12
    const stepGeo = new THREE.BoxGeometry(w, 0.18, 0.55)
    disposables.push(stepGeo)

    for (let s = 0; 6 > s; s++) {
      const step = new THREE.Mesh(stepGeo, stoneMat)
      step.position.set(0, 0.09 + s * 0.16, -s * 0.48)
      root.add(step)
    }

    // Боковые каменные тумбы и зелёные кусты перед лестницей (как на фото)
    const curbGeo = new THREE.BoxGeometry(0.65, 1.15, 3.2)
    const hedgeGeo = new THREE.BoxGeometry(3.2, 0.55, 0.9)
    disposables.push(curbGeo, hedgeGeo)

    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(curbGeo, parapetMat)
      curb.position.set(side * (w * 0.5 + 0.32), 0.57, -1.2)
      root.add(curb)

      const hedge = new THREE.Mesh(hedgeGeo, hedgeMat)
      hedge.position.set(side * (w * 0.28), 0.28, 0.65)
      root.add(hedge)
    }

    root.rotation.y = Number(entity.meta.rotY ?? 0)
  } else if (style === 'road-segment') {
    const w = entity.size.x || 8
    const d = entity.size.z || 24
    const asphaltMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
    const curbMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
    const zebraMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    disposables.push(asphaltMat, curbMat, zebraMat)

    // Асфальтовое полотно
    const roadGeo = new THREE.BoxGeometry(w, 0.03, d)
    const roadMesh = new THREE.Mesh(roadGeo, asphaltMat)
    roadMesh.position.y = 0.015
    root.add(roadMesh)
    disposables.push(roadGeo)

    // Бордюры по краям дороги
    const curbGeo = new THREE.BoxGeometry(0.22, 0.09, d)
    const curbL = new THREE.Mesh(curbGeo, curbMat)
    curbL.position.set(-w * 0.5 + 0.11, 0.045, 0)
    const curbR = new THREE.Mesh(curbGeo, curbMat)
    curbR.position.set(w * 0.5 - 0.11, 0.045, 0)
    root.add(curbL, curbR)
    disposables.push(curbGeo)

    // Пешеходный переход («зебра» поперёк проезжей части)
    const stripeCount = Math.max(4, Math.floor((w - 0.8) / 0.85))
    const stripeGeo = new THREE.BoxGeometry(0.45, 0.035, 2.2)
    disposables.push(stripeGeo)
    const totalSpan = (stripeCount - 1) * 0.85
    const crosswalkZ = Number(entity.meta.crosswalkZ ?? 0)

    for (let i = 0; stripeCount > i; i++) {
      const xOff = -totalSpan * 0.5 + i * 0.85
      const stripe = new THREE.Mesh(stripeGeo, zebraMat)
      stripe.position.set(xOff, 0.02, crosswalkZ)
      root.add(stripe)
    }

    root.rotation.y = Number(entity.meta.rotY ?? 0)
  } else if (style === 'tree') {
    const planterGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.24, 14)
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.5, 8)
const crownGeo = new THREE.DodecahedronGeometry(1.0, 1)
const trunkMat = new THREE.MeshLambertMaterial({ color: 0x451a03 })
const foliageMat = new THREE.MeshLambertMaterial({ color: 0xffffff })
disposables.push(planterGeo, trunkGeo, crownGeo, trunkMat, foliageMat)
const planter = new THREE.Mesh(planterGeo, concreteMat)
planter.position.y = 0.12
const trunk = new THREE.Mesh(trunkGeo, trunkMat)
trunk.position.y = 0.85
const crownInstanced = new THREE.InstancedMesh(crownGeo, foliageMat, 3)
const dummy = new THREE.Object3D()
const baseShade = new THREE.Color(accentColor || 0x15803d)
const lightShade = new THREE.Color(0x22c55e)
const tiers = [
{ pos: [0, 2.05, 0], scale: 1.15, color: baseShade },
{ pos: [0.18, 2.75, -0.12], scale: 0.92, color: lightShade },
{ pos: [-0.1, 3.3, 0.1], scale: 0.65, color: baseShade },
] as const
tiers.forEach((t, idx) => {
dummy.position.set(t.pos[0], t.pos[1], t.pos[2])
dummy.scale.setScalar(t.scale)
dummy.updateMatrix()
crownInstanced.setMatrixAt(idx, dummy.matrix)
crownInstanced.setColorAt(idx, t.color)
})
crownInstanced.instanceMatrix.needsUpdate = true
if (crownInstanced.instanceColor) {
crownInstanced.instanceColor.needsUpdate = true
}
rig.add(planter, trunk, crownInstanced)
disposables.push(crownInstanced)
} else if (style === 'closed-cafe') {
const bodyGeo = new THREE.BoxGeometry(5.6, 3.4, 3.6)
const shutterGeo = new THREE.BoxGeometry(2.1, 1.85, 0.12)
const awningGeo = new THREE.BoxGeometry(5.9, 0.18, 1.3)
const signBoardGeo = new THREE.BoxGeometry(3.4, 0.85, 0.18)
disposables.push(bodyGeo, shutterGeo, awningGeo, signBoardGeo)
const cafeWallMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
const awningMat = new THREE.MeshLambertMaterial({ color: 0x7f1d1d })
disposables.push(cafeWallMat, awningMat)
const cafeBody = new THREE.Mesh(bodyGeo, cafeWallMat)
cafeBody.position.y = 1.7
const awning = new THREE.Mesh(awningGeo, awningMat)
awning.position.set(0, 2.45, 2.25)
awning.rotation.x = 0.22
for (const wx of [-1.45, 1.45]) {
const shutter = new THREE.Mesh(shutterGeo, darkMetalMat)
shutter.position.set(wx, 1.25, 1.82)
rig.add(shutter)
}
const signCanvas = document.createElement('canvas')
signCanvas.width = 512
signCanvas.height = 128
const sCtx = signCanvas.getContext('2d')!
sCtx.fillStyle = '#090d16'
sCtx.fillRect(0, 0, 512, 128)
sCtx.strokeStyle = '#f43f5e'
sCtx.lineWidth = 8
sCtx.strokeRect(8, 8, 496, 112)
sCtx.font = 'bold 46px sans-serif'
sCtx.textAlign = 'center'
sCtx.textBaseline = 'middle'
sCtx.fillStyle = '#38bdf8'
sCtx.fillText('NEON CAFE', 165, 66)
sCtx.fillStyle = '#f43f5e'
sCtx.fillText('CLOSED', 395, 66)
neonSignTex = new THREE.CanvasTexture(signCanvas)
neonSignTex.colorSpace = THREE.SRGBColorSpace
neonSignMat = new THREE.MeshBasicMaterial({ map: neonSignTex })
disposables.push(neonSignTex, neonSignMat)
const signBoard = new THREE.Mesh(signBoardGeo, [
darkMetalMat,
darkMetalMat,
darkMetalMat,
darkMetalMat,
neonSignMat,
darkMetalMat,
])
signBoard.position.set(0, 3.15, 1.92)
rig.add(cafeBody, awning, signBoard)
} else if (style === 'construction-site') {
const slabGeo = new THREE.BoxGeometry(6.4, 0.28, 5.4)
const pillarGeo = new THREE.BoxGeometry(0.36, 3.8, 0.36)
const beamGeo = new THREE.BoxGeometry(6.2, 0.28, 0.36)
const stackGeo = new THREE.BoxGeometry(2.4, 0.95, 1.4)
disposables.push(slabGeo, pillarGeo, beamGeo, stackGeo)
const slab = new THREE.Mesh(slabGeo, concreteMat)
slab.position.y = 0.14
rig.add(slab)
for (const [px, pz] of [
[-2.8, -2.3],
[2.8, -2.3],
[-2.8, 2.3],
[2.8, 2.3],
]) {
const pillar = new THREE.Mesh(pillarGeo, concreteMat)
pillar.position.set(px, 2.0, pz)
rig.add(pillar)
}
for (const bz of [-2.3, 2.3]) {
const topBeam = new THREE.Mesh(beamGeo, stripeMat)
topBeam.position.set(0, 3.9, bz)
rig.add(topBeam)
}
const materialStack = new THREE.Mesh(stackGeo, stripeMat)
materialStack.position.set(-1.2, 0.72, 0.4)
rig.add(materialStack)
} else if (style === 'shawarma-stall') {
const boothGeo = new THREE.BoxGeometry(3.2, 2.5, 2.2)
const counterGeo = new THREE.BoxGeometry(3.35, 0.14, 0.65)
const roofGeo = new THREE.BoxGeometry(3.5, 0.22, 2.5)
const spitGeo = new THREE.CylinderGeometry(0.22, 0.18, 0.85, 12)
const signGeo = new THREE.BoxGeometry(2.9, 0.56, 0.14)
disposables.push(boothGeo, counterGeo, roofGeo, spitGeo, signGeo)
const boothMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
const stripeRoofMat = new THREE.MeshLambertMaterial({ color: 0xd97706 })
const meatMat = new THREE.MeshLambertMaterial({ color: 0x92400e })
const heaterMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
disposables.push(boothMat, stripeRoofMat, meatMat, heaterMat)
const booth = new THREE.Mesh(boothGeo, boothMat)
booth.position.y = 1.25
const counter = new THREE.Mesh(counterGeo, darkMetalMat)
counter.position.set(0, 1.05, 1.18)
const roof = new THREE.Mesh(roofGeo, stripeRoofMat)
roof.position.y = 2.58
const spit = new THREE.Mesh(spitGeo, meatMat)
spit.position.set(-0.65, 1.62, 0.92)
const heater = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 0.26), heaterMat)
heater.position.set(-0.98, 1.62, 0.92)
disposables.push(heater.geometry as THREE.BufferGeometry)
const signCanvas = document.createElement('canvas')
signCanvas.width = 512
signCanvas.height = 112
const sCtx = signCanvas.getContext('2d')!
sCtx.fillStyle = '#1c1917'
sCtx.fillRect(0, 0, 512, 112)
sCtx.strokeStyle = '#f59e0b'
sCtx.lineWidth = 8
sCtx.strokeRect(6, 6, 500, 100)
sCtx.font = 'bold 50px sans-serif'
sCtx.textAlign = 'center'
sCtx.textBaseline = 'middle'
sCtx.fillStyle = '#fbbf24'
sCtx.fillText('ШАУРМА 24/7', 256, 58)
const signTex = new THREE.CanvasTexture(signCanvas)
signTex.colorSpace = THREE.SRGBColorSpace
const signMat = new THREE.MeshBasicMaterial({ map: signTex })
disposables.push(signTex, signMat)
const signBoard = new THREE.Mesh(signGeo, [
darkMetalMat,
darkMetalMat,
darkMetalMat,
darkMetalMat,
signMat,
darkMetalMat,
])
signBoard.position.set(0, 2.95, 1.15)
rig.add(booth, counter, roof, spit, heater, signBoard)
  } else if (style === 'road-sign') {
    const signType = String(entity.meta.signType ?? 'crosswalk')
    const poleGeo = new THREE.CylinderGeometry(0.04, 0.045, 2.6, 8)
    const boardGeo = new THREE.BoxGeometry(0.68, 0.68, 0.05)
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
    disposables.push(poleGeo, boardGeo, poleMat)

    const pole = new THREE.Mesh(poleGeo, poleMat)
    pole.position.y = 1.3
    rig.add(pole)

    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas')
      canvas.width = 128
      canvas.height = 128
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.fillStyle = '#0284c7'
        ctx.fillRect(0, 0, 128, 128)
        ctx.strokeStyle = '#f8fafc'
        ctx.lineWidth = 8
        ctx.strokeRect(6, 6, 116, 116)

        ctx.fillStyle = '#f8fafc'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        if (signType === 'parking') {
          ctx.font = 'bold 84px sans-serif'
          ctx.fillText('P', 64, 68)
        } else if (signType === 'dead-end') {
          ctx.fillRect(56, 36, 16, 72)
          ctx.fillStyle = '#ef4444'
          ctx.fillRect(34, 24, 60, 18)
        } else if (signType === 'bus-stop') {
          ctx.fillStyle = '#f8fafc'
          ctx.fillRect(28, 28, 72, 72)
          ctx.fillStyle = '#0284c7'
          ctx.font = 'bold 46px sans-serif'
          ctx.fillText('BUS', 64, 66)
        } else {
          ctx.beginPath()
          ctx.moveTo(64, 18)
          ctx.lineTo(108, 104)
          ctx.lineTo(20, 104)
          ctx.closePath()
          ctx.fill()

          ctx.fillStyle = '#0f172a'
          const stripeOffsets = [34, 48, 62, 76, 90]
          for (const sx of stripeOffsets) {
            ctx.fillRect(sx, 86, 6, 14)
          }
          ctx.beginPath()
          ctx.arc(64, 48, 6, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillRect(60, 56, 8, 22)
        }

        const tex = new THREE.CanvasTexture(canvas)
        tex.colorSpace = THREE.SRGBColorSpace
        const frontMat = new THREE.MeshBasicMaterial({ map: tex })
        disposables.push(tex, frontMat)

        const signMesh = new THREE.Mesh(boardGeo, [
          poleMat,
          poleMat,
          poleMat,
          poleMat,
          frontMat,
          poleMat,
        ])
        signMesh.position.set(0, 2.35, 0.03)
        rig.add(signMesh)
      }
    }
  } else if (style === 'parking-lot') {
    const w = entity.size.x || 14
    const d = entity.size.z || 22
    const asphaltMat = new THREE.MeshLambertMaterial({ color: 0x161e2e })
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    const curbMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
    disposables.push(asphaltMat, lineMat, curbMat)

    const padGeo = new THREE.BoxGeometry(w, 0.04, d)
    const pad = new THREE.Mesh(padGeo, asphaltMat)
    pad.position.y = 0.02
    rig.add(pad)
    disposables.push(padGeo)

    // Бордюр вдоль дальнего (правого) края парковки
    const backCurbGeo = new THREE.BoxGeometry(0.28, 0.14, d)
    const backCurb = new THREE.Mesh(backCurbGeo, curbMat)
    backCurb.position.set(w * 0.5 - 0.14, 0.07, 0)
    rig.add(backCurb)
    disposables.push(backCurbGeo)

    // Сплошная продольная разметка вдоль правого бордюра
    const spineLineGeo = new THREE.BoxGeometry(0.14, 0.046, d - 1.6)
    const spineLine = new THREE.Mesh(spineLineGeo, lineMat)
    spineLine.position.set(w * 0.5 - 0.85, 0.024, 0)
    rig.add(spineLine)
    disposables.push(spineLineGeo)

    // Разделительные линии мест с Т-образными перекладинами (как на фото)
    const slotStep = 4.4
    const slots = Math.max(3, Math.floor((d - 2.0) / slotStep))
    const stallDepth = Math.min(5.2, w * 0.44)
    const lineGeo = new THREE.BoxGeometry(stallDepth, 0.046, 0.14)
    const tCapGeo = new THREE.BoxGeometry(0.14, 0.046, 0.72)
    disposables.push(lineGeo, tCapGeo)

    const startZ = -((slots - 1) * slotStep) * 0.5
    const stallCenterX = w * 0.5 - 0.85 - stallDepth * 0.5
    const tCapX = w * 0.5 - 0.85 - stallDepth

    for (let i = 0; slots >= i; i++) {
      const zOff = startZ + i * slotStep
      const line = new THREE.Mesh(lineGeo, lineMat)
      line.position.set(stallCenterX, 0.024, zOff)
      const tCap = new THREE.Mesh(tCapGeo, lineMat)
      tCap.position.set(tCapX, 0.024, zOff)
      rig.add(line, tCap)
    }
  } else if (style === 'sidewalk') {
    const w = entity.size.x || 4
    const d = entity.size.z || 24
    const withCurb = Boolean(entity.meta.withCurb)
    const curbSide = Number(entity.meta.curbSide ?? 1)
    const tileMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
    const curbMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
    disposables.push(tileMat, curbMat)

    const walkGeo = new THREE.BoxGeometry(w, 0.07, d)
    const walk = new THREE.Mesh(walkGeo, tileMat)
    walk.position.y = 0.035
    rig.add(walk)
    disposables.push(walkGeo)

    if (withCurb) {
      const curbGeo = new THREE.BoxGeometry(0.24, 0.12, d)
      const curb = new THREE.Mesh(curbGeo, curbMat)
      curb.position.set(curbSide * (w * 0.5 - 0.12), 0.06, 0)
      rig.add(curb)
      disposables.push(curbGeo)
    }
    } else if (style === 'park-bench') {
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x92400e })
    const ironMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
    const binMat = new THREE.MeshLambertMaterial({ color: 0x78350f })
    disposables.push(woodMat, ironMat, binMat)

    const seatGeo = new THREE.BoxGeometry(2.1, 0.09, 0.55)
    const backGeo = new THREE.BoxGeometry(2.1, 0.48, 0.08)
    const legGeo = new THREE.BoxGeometry(0.08, 0.44, 0.5)
    const binGeo = new THREE.CylinderGeometry(0.22, 0.19, 0.62, 10)
    disposables.push(seatGeo, backGeo, legGeo, binGeo)

    const seat = new THREE.Mesh(seatGeo, woodMat)
    seat.position.set(0, 0.44, 0)
    const back = new THREE.Mesh(backGeo, woodMat)
    back.position.set(0, 0.72, -0.24)
    back.rotation.x = -0.16

    for (const lx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(legGeo, ironMat)
      leg.position.set(lx, 0.22, 0)
      rig.add(leg)
    }

    rig.add(seat, back)

    if (entity.meta.withBin !== false) {
      const bin = new THREE.Mesh(binGeo, binMat)
      bin.position.set(1.42, 0.31, -0.05)
      rig.add(bin)
    }
  } else if (style === 'hedge') {
    const w = entity.size.x || 6.0
    const h = entity.size.y || 0.78
    const d = entity.size.z || 0.85
    const hedgeMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x166534 })
    const trimMat = new THREE.MeshLambertMaterial({ color: 0x15803d })
    disposables.push(hedgeMat, trimMat)

    const baseGeo = new THREE.BoxGeometry(w, h, d)
    const crownGeo = new THREE.BoxGeometry(w - 0.12, 0.16, d - 0.12)
    const base = new THREE.Mesh(baseGeo, hedgeMat)
    base.position.y = h * 0.5
    const crown = new THREE.Mesh(crownGeo, trimMat)
    crown.position.y = h + 0.06
    rig.add(base, crown)
    disposables.push(baseGeo, crownGeo)
} else {
const w = entity.size.x || 2.4
const blockGeo = new THREE.BoxGeometry(w, 0.85, 0.65)
const stripeGeo = new THREE.BoxGeometry(w * 0.88, 0.14, 0.68)
const beaconGeo = new THREE.SphereGeometry(0.11, 8, 8)
disposables.push(blockGeo, stripeGeo, beaconGeo)
const block = new THREE.Mesh(blockGeo, concreteMat)
block.position.y = 0.425
const stripe = new THREE.Mesh(stripeGeo, stripeMat)
stripe.position.y = 0.62
beaconMesh = new THREE.Mesh(beaconGeo, tailMat)
beaconMesh.position.set(0, 0.94, 0)
rig.add(block, stripe, beaconMesh)
}
const phaseOffset = (entity.pos.x + entity.pos.z) * 0.5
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
carSmokeUpdate?.(dt, elapsed)
if (beaconMesh) {
beaconMesh.visible = Math.sin(elapsed * 5 + phaseOffset) > 0
}
if (neonSignMat && neonSignTex) {
const cycle = (elapsed + phaseOffset) % 3.6
const isFlicker =
(cycle > 2.9 && 2.98 > cycle) ||
(cycle > 3.06 && 3.14 > cycle)
neonSignMat.color.setHex(isFlicker ? 0x334155 : 0xffffff)
}
if (fountainJets.length > 0) {
        for (let i = 0; fountainJets.length - 1 > i; i++) {
          const wave = 1.05 + Math.sin(elapsed * 4.5 + i * 0.7) * 0.22
          fountainJets[i].scale.y = wave
        }
        const crown = fountainJets[fountainJets.length - 1]
        if (crown) {
          crown.scale.y = 0.7 + Math.sin(elapsed * 6.0) * 0.15
        }
      }
},
}
}
import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildCityPropPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const style = String(entity.meta.propStyle ?? 'barricade')
  const accentColor = entity.color || 0x38bdf8

  const concreteMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  const neonMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })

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

  if (style === 'wrecked-car') {
    // Брошенный городской автомобиль на проезжей части
    const chassisGeo = new THREE.BoxGeometry(1.7, 0.55, 3.4)
    const cabinGeo = new THREE.BoxGeometry(1.36, 0.42, 1.7)
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12)
    wheelGeo.rotateZ(Math.PI / 2)
    const lightGeo = new THREE.BoxGeometry(0.36, 0.1, 0.08)
    disposables.push(chassisGeo, cabinGeo, wheelGeo, lightGeo)

    const chassis = new THREE.Mesh(chassisGeo, darkMetalMat)
    chassis.position.y = 0.48
    const cabin = new THREE.Mesh(cabinGeo, concreteMat)
    cabin.position.set(0, 0.92, -0.15)
    rig.add(chassis, cabin)

    for (const [wx, wz] of [
      [-0.86, 1.05],
      [0.86, 1.05],
      [-0.86, -1.05],
      [0.86, -1.05],
    ]) {
      const wheel = new THREE.Mesh(wheelGeo, darkMetalMat)
      wheel.position.set(wx, 0.32, wz)
      rig.add(wheel)
    }

    const headL = new THREE.Mesh(lightGeo, neonMat)
    headL.position.set(-0.55, 0.52, 1.71)
    const headR = new THREE.Mesh(lightGeo, neonMat)
    headR.position.set(0.55, 0.52, 1.71)
    const tailL = new THREE.Mesh(lightGeo, tailMat)
    tailL.position.set(-0.55, 0.54, -1.71)
    const tailR = new THREE.Mesh(lightGeo, tailMat)
    tailR.position.set(0.55, 0.54, -1.71)
    rig.add(headL, headR, tailL, tailR)
  } else if (style === 'kiosk') {
    // Уличный неоновый инфо-терминал / рекламный пилон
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
    // Автобусная остановка: навес, заднее стекло, скамейка и табло маршрута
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
    // Павильон входа в подземный переход со ступенями и неоновой аркой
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

    // Тёмный спуск и ступени лестницы
    const pit = new THREE.Mesh(pitGeo, darkMetalMat)
    pit.position.set(0, 0.02, -0.05)

    for (let s = 0; 4 > s; s++) {
      const step = new THREE.Mesh(stepGeo, concreteMat)
      step.position.set(0, 0.08 - s * 0.02, 1.1 - s * 0.55)
      rig.add(step)
    }

    rig.add(wallL, wallR, pillarL, pillarR, archSign, pit)
  } else if (style === 'tree') {
    // Парковое дерево: круглая клумба, ствол и 3 яруса кроны за 1 Draw Call (InstancedMesh)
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
    // Закрытое ночное кафе с тёмными витринами и мигающей неоновой вывеской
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

    // Закрытые рольставни на двух больших окнах
    for (const wx of [-1.45, 1.45]) {
      const shutter = new THREE.Mesh(shutterGeo, darkMetalMat)
      shutter.position.set(wx, 1.25, 1.82)
      rig.add(shutter)
    }

    // Неоновая вывеска с надписью "CAFE • CLOSED"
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
    // Строительная площадка: бетонная плита, колонны каркаса и штабель стройматериалов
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
    // Ночная палатка с шаурмой: корпус, прилавок, вертикальный вертел и яркая вывеска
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

    // Вертел с мясом и оранжевый гриль-нагреватель за стеклом
    const spit = new THREE.Mesh(spitGeo, meatMat)
    spit.position.set(-0.65, 1.62, 0.92)

    const heater = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 0.26), heaterMat)
    heater.position.set(-0.98, 1.62, 0.92)
    disposables.push(heater.geometry as THREE.BufferGeometry)

    // Неоновая вывеска «ШАУРМА 24/7»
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
   } else {
    // Бетонный дорожный блок-баррикада с сигнальным маячком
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
    onFrame: (_dt, elapsed) => {
      if (beaconMesh) {
        beaconMesh.visible = Math.sin(elapsed * 5 + phaseOffset) > 0
      }
      if (neonSignMat && neonSignTex) {
        // Плавное горение с короткими неоновыми «подмигиваниями» каждые ~3.5 секунды
        const cycle = (elapsed + phaseOffset) % 3.6
        const isFlicker =
          (cycle > 2.9 && 2.98 > cycle) ||
          (cycle > 3.06 && 3.14 > cycle)
        neonSignMat.color.setHex(isFlicker ? 0x334155 : 0xffffff)
      }
    },
  }
}

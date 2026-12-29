import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildSecretLabExperimentPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const style = String(entity.meta.propStyle ?? 'human-specimen-pod')
  const rotY = Number(entity.meta.rotY ?? 0)
  const accent = entity.color || 0x38bdf8
  const phase = (entity.pos.x + entity.pos.z) * 0.65

  const rig = new THREE.Group()
  rig.rotation.y = rotY
  root.add(rig)

  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const whiteLabMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  const glassMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.24,
  })
  const subjectMat = new THREE.MeshLambertMaterial({
    color: 0x94a3b8,
    emissive: accent,
    emissiveIntensity: 0.22,
  })
  const glowMat = new THREE.MeshBasicMaterial({ color: accent })

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })

  const disposables: Array<{ dispose: () => void }> = [
    darkMetalMat,
    steelMat,
    whiteLabMat,
    glassMat,
    subjectMat,
    glowMat,
    eyeMat,
  ]
  const disposeBindings: Array<() => void> = []

  let floatingSubject: THREE.Group | null = null
  const tentaclePivots: Array<{ upper: THREE.Group; lower: THREE.Group; phase: number; baseZ: number }> = []

  let scannerRing: THREE.Mesh | null = null
  let beaconLampMat: THREE.MeshBasicMaterial | null = null
  let beaconRingMat: THREE.MeshBasicMaterial | null = null

  if (style === 'human-specimen-pod') {
    // 1. Капсула с человеческим образцом в био-растворе
    const baseGeo = new THREE.CylinderGeometry(0.82, 0.92, 0.36, 18)
    const capGeo = new THREE.CylinderGeometry(0.92, 0.82, 0.38, 18)
    const pillarGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.75, 8)
    const glassGeo = new THREE.CylinderGeometry(0.72, 0.72, 2.55, 18, 1, true)
    const ringGeo = new THREE.TorusGeometry(0.76, 0.03, 8, 20)
    ringGeo.rotateX(Math.PI / 2)

    const base = new THREE.Mesh(baseGeo, darkMetalMat)
    base.position.y = 0.18
    const cap = new THREE.Mesh(capGeo, darkMetalMat)
    cap.position.y = 3.05

    const ringBot = new THREE.Mesh(ringGeo, glowMat)
    ringBot.position.y = 0.38
    const ringTop = new THREE.Mesh(ringGeo, glowMat)
    ringTop.position.y = 2.86

    const glass = new THREE.Mesh(glassGeo, glassMat)
    glass.position.y = 1.62

    rig.add(base, cap, ringBot, ringTop, glass)

    for (let i = 0; 4 > i; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      const pillar = new THREE.Mesh(pillarGeo, steelMat)
      pillar.position.set(Math.cos(a) * 0.78, 1.62, Math.sin(a) * 0.78)
      rig.add(pillar)
    }

        // Мутировавшее чудовище с щупальцами, парящее в растворе внутри капсулы
    floatingSubject = new THREE.Group()
    floatingSubject.position.y = 1.72
    rig.add(floatingSubject)

    const bodyCoreGeo = new THREE.DodecahedronGeometry(0.32, 1)
    bodyCoreGeo.scale(1.05, 1.35, 0.95)
    const cranialSacGeo = new THREE.SphereGeometry(0.24, 12, 10)
    cranialSacGeo.scale(1.1, 0.95, 1.15)
    const mEyeGeo = new THREE.SphereGeometry(0.038, 7, 7)
    const spineGeo = new THREE.ConeGeometry(0.045, 0.24, 5)
    const tentacleUpperGeo = new THREE.CylinderGeometry(0.055, 0.038, 0.44, 7)
    tentacleUpperGeo.translate(0, -0.22, 0)
    const tentacleLowerGeo = new THREE.ConeGeometry(0.038, 0.48, 7)
    tentacleLowerGeo.rotateX(Math.PI)
    tentacleLowerGeo.translate(0, -0.24, 0)
    const hoseGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.85, 6)

    const bodyCore = new THREE.Mesh(bodyCoreGeo, subjectMat)
    bodyCore.position.set(0, 0.08, 0)

    const cranialSac = new THREE.Mesh(cranialSacGeo, subjectMat)
    cranialSac.position.set(0, 0.42, 0.06)

    // Кластер светящихся глаз на голове чудовища
    for (const [ex, ey, ez, sc] of [
      [-0.09, 0.44, 0.28, 1.2],
      [0.09, 0.44, 0.28, 1.2],
      [0, 0.51, 0.27, 1.0],
      [-0.17, 0.39, 0.22, 0.85],
      [0.17, 0.39, 0.22, 0.85],
    ] as const) {
      const mEye = new THREE.Mesh(mEyeGeo, eyeMat)
      mEye.position.set(ex, ey, ez)
      mEye.scale.setScalar(sc)
      floatingSubject.add(mEye)
    }

    // Био-наросты и спинные шипы
    for (const [sx, sy, sz, rx, rz] of [
      [-0.22, 0.36, -0.12, -0.4, 0.45],
      [0.22, 0.36, -0.12, -0.4, -0.45],
      [0, 0.56, -0.1, -0.55, 0],
    ] as const) {
      const sp = new THREE.Mesh(spineGeo, glowMat)
      sp.position.set(sx, sy, sz)
      sp.rotation.set(rx, 0, rz)
      floatingSubject.add(sp)
    }

    // 6 двухсуставных щупалец, свисающих из нижней части организма
    for (let t = 0; 6 > t; t++) {
      const ang = (t * Math.PI * 2) / 6 + 0.3
      const tPivot = new THREE.Group()
      tPivot.position.set(Math.cos(ang) * 0.2, -0.22, Math.sin(ang) * 0.2)
      tPivot.rotation.y = -ang
      const baseZ = 0.22 + (t % 2) * 0.1
      tPivot.rotation.z = baseZ

      const upperMesh = new THREE.Mesh(tentacleUpperGeo, subjectMat)
      const lowerPivot = new THREE.Group()
      lowerPivot.position.set(0, -0.42, 0)
      lowerPivot.rotation.z = -0.32

      const lowerMesh = new THREE.Mesh(tentacleLowerGeo, glowMat)
      lowerPivot.add(lowerMesh)
      tPivot.add(upperMesh, lowerPivot)
      floatingSubject.add(tPivot)

      tentaclePivots.push({
        upper: tPivot,
        lower: lowerPivot,
        phase: phase + t * 1.15,
        baseZ,
      })
    }

    // Питательные шланги к верхней крышке капсулы
    const hose1 = new THREE.Mesh(hoseGeo, glowMat)
    hose1.position.set(-0.14, 0.8, -0.06)
    const hose2 = new THREE.Mesh(hoseGeo, glowMat)
    hose2.position.set(0.14, 0.8, -0.06)

    floatingSubject.add(bodyCore, cranialSac, hose1, hose2)
    disposables.push(
      baseGeo,
      capGeo,
      pillarGeo,
      glassGeo,
      ringGeo,
      bodyCoreGeo,
      cranialSacGeo,
      mEyeGeo,
      spineGeo,
      tentacleUpperGeo,
      tentacleLowerGeo,
      hoseGeo
    )

  } else if (style === 'mri-scanner') {
    // 2. МРТ-томограф для сканирования мозга испытуемых
    const baseGeo = new THREE.BoxGeometry(1.6, 0.55, 2.8)
    const gantryGeo = new THREE.TorusGeometry(0.76, 0.26, 12, 24)
    const innerRingGeo = new THREE.TorusGeometry(0.54, 0.035, 8, 24)
    const bedGeo = new THREE.BoxGeometry(0.76, 0.14, 2.5)
    const bodyGeo = new THREE.BoxGeometry(0.46, 0.22, 1.55)
    const headGeo = new THREE.SphereGeometry(0.15, 10, 10)

    const base = new THREE.Mesh(baseGeo, darkMetalMat)
    base.position.set(0, 0.275, 0)

    const gantry = new THREE.Mesh(gantryGeo, whiteLabMat)
    gantry.position.set(0, 1.18, -0.45)

    scannerRing = new THREE.Mesh(innerRingGeo, glowMat)
    scannerRing.position.set(0, 1.18, -0.45)

    const bed = new THREE.Mesh(bedGeo, steelMat)
    bed.position.set(0, 0.72, 0.22)

    const patientBody = new THREE.Mesh(bodyGeo, subjectMat)
    patientBody.position.set(0, 0.88, 0.25)
    const patientHead = new THREE.Mesh(headGeo, subjectMat)
    patientHead.position.set(0, 0.9, -0.62)

    rig.add(base, gantry, scannerRing, bed, patientBody, patientHead)
    disposables.push(baseGeo, gantryGeo, innerRingGeo, bedGeo, bodyGeo, headGeo)
  } else if (style === 'cryo-sarcophagus') {
    // 3. Горизонтальный крио-саркофаг с прозрачным куполом
    const hullGeo = new THREE.BoxGeometry(1.35, 0.68, 2.45)
    const lidGeo = new THREE.CylinderGeometry(0.62, 0.62, 2.25, 16, 1, false, 0, Math.PI)
    lidGeo.rotateZ(Math.PI / 2)
    lidGeo.rotateY(Math.PI / 2)
    const pipeGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.35, 8)
    pipeGeo.rotateX(Math.PI / 2)

    const hull = new THREE.Mesh(hullGeo, darkMetalMat)
    hull.position.y = 0.34

    const lid = new THREE.Mesh(lidGeo, glassMat)
    lid.position.y = 0.68

    const pipeL = new THREE.Mesh(pipeGeo, glowMat)
    pipeL.position.set(-0.66, 0.66, 0)
    const pipeR = new THREE.Mesh(pipeGeo, glowMat)
    pipeR.position.set(0.66, 0.66, 0)

    rig.add(hull, lid, pipeL, pipeR)
    disposables.push(hullGeo, lidGeo, pipeGeo)
  } else if (style === 'microscope-bench') {
    // 4. Лабораторный стол с микроскопом, центрифугой и монитором анализа ДНК
    const tableTopGeo = new THREE.BoxGeometry(2.6, 0.1, 1.15)
    const legGeo = new THREE.BoxGeometry(0.1, 0.85, 0.1)
    const scopeBaseGeo = new THREE.BoxGeometry(0.24, 0.08, 0.32)
    const scopeArmGeo = new THREE.BoxGeometry(0.08, 0.34, 0.08)
    const scopeTubeGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.24, 8)
    const centrifugeGeo = new THREE.CylinderGeometry(0.2, 0.24, 0.26, 12)
    const monitorGeo = new THREE.BoxGeometry(0.56, 0.36, 0.05)
    const screenGeo = new THREE.BoxGeometry(0.48, 0.28, 0.02)
    const vialGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6)

    const tableTop = new THREE.Mesh(tableTopGeo, whiteLabMat)
    tableTop.position.y = 0.85
    rig.add(tableTop)

    for (const lx of [-1.18, 1.18]) {
      for (const lz of [-0.48, 0.48]) {
        const leg = new THREE.Mesh(legGeo, steelMat)
        leg.position.set(lx, 0.425, lz)
        rig.add(leg)
      }
    }

    // Бинокулярный микроскоп слева
    const scopeBase = new THREE.Mesh(scopeBaseGeo, darkMetalMat)
    scopeBase.position.set(-0.75, 0.94, 0.05)
    const scopeArm = new THREE.Mesh(scopeArmGeo, steelMat)
    scopeArm.position.set(-0.75, 1.12, -0.05)
    const scopeTube = new THREE.Mesh(scopeTubeGeo, darkMetalMat)
    scopeTube.position.set(-0.75, 1.24, 0.05)
    scopeTube.rotation.x = 0.45

    // Центрифуга справа
    const centrifuge = new THREE.Mesh(centrifugeGeo, whiteLabMat)
    centrifuge.position.set(0.75, 1.03, 0.05)

    // Монитор с результатами сканирования по центру
    const monitorFrame = new THREE.Mesh(monitorGeo, darkMetalMat)
    monitorFrame.position.set(0, 1.14, -0.25)
    const monitorScreen = new THREE.Mesh(screenGeo, glowMat)
    monitorScreen.position.set(0, 1.14, -0.22)

    // Штатив с пробирками
    for (let v = 0; 4 > v; v++) {
      const vial = new THREE.Mesh(vialGeo, glowMat)
      vial.position.set(-0.2 + v * 0.1, 0.97, 0.22)
      rig.add(vial)
    }

    rig.add(scopeBase, scopeArm, scopeTube, centrifuge, monitorFrame, monitorScreen)
    disposables.push(
      tableTopGeo,
      legGeo,
      scopeBaseGeo,
      scopeArmGeo,
      scopeTubeGeo,
      centrifugeGeo,
      monitorGeo,
      screenGeo,
      vialGeo
    )
  } else if (style === 'status-beacon') {
    // 5. Индикаторная колонна состояния узла реактора (КРАСНЫЙ -> ЗЕЛЁНЫЙ при активации)
    beaconLampMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
    beaconRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })

    const pedestalGeo = new THREE.CylinderGeometry(0.42, 0.52, 0.4, 12)
    const mastGeo = new THREE.CylinderGeometry(0.14, 0.18, 2.2, 12)
    const lampGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.55, 14)
    const haloRingGeo = new THREE.RingGeometry(0.55, 0.72, 24)
    haloRingGeo.rotateX(-Math.PI / 2)

    const pedestal = new THREE.Mesh(pedestalGeo, darkMetalMat)
    pedestal.position.y = 0.2
    const mast = new THREE.Mesh(mastGeo, steelMat)
    mast.position.y = 1.4
    const lamp = new THREE.Mesh(lampGeo, beaconLampMat)
    lamp.position.y = 2.75
    const haloRing = new THREE.Mesh(haloRingGeo, beaconRingMat)
    haloRing.position.y = 0.04

    rig.add(pedestal, mast, lamp, haloRing)
    disposables.push(beaconLampMat, beaconRingMat, pedestalGeo, mastGeo, lampGeo, haloRingGeo)
  }

  disposeBindings.push(
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
      if (beaconLampMat && beaconRingMat) {
        const isReady = entity.state.value === 'hacked'
        const hex = isReady ? 0x10b981 : 0xef4444
beaconLampMat.color.setHex(hex)
beaconRingMat.color.setHex(hex)
}
}),
() => {
for (const item of disposables) item.dispose()
}
)
return {
root,
disposeBindings,
onFrame: (dt, elapsed) => {
        if (floatingSubject) {
        floatingSubject.position.y = 1.72 + Math.sin(elapsed * 1.6 + phase) * 0.08
        floatingSubject.rotation.y = Math.sin(elapsed * 0.7 + phase) * 0.22
        for (const tp of tentaclePivots) {
          tp.upper.rotation.z = tp.baseZ + Math.sin(elapsed * 2.4 + tp.phase) * 0.18
          tp.upper.rotation.x = Math.cos(elapsed * 1.9 + tp.phase) * 0.14
          tp.lower.rotation.z = -0.32 + Math.sin(elapsed * 3.1 + tp.phase + 0.8) * 0.28
        }
      }

if (scannerRing) {
scannerRing.rotation.z += dt * 1.5
}
},
}
}
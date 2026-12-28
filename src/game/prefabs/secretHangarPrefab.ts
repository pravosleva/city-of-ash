import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildSecretHangarPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const style = String(entity.meta.propStyle ?? 'secret-rig')
  const accentColor = entity.color || 0xf59e0b

  const darkSteelMat = new THREE.MeshLambertMaterial({ color: 0x0b111a })
  const gunmetalMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const hazardMat = new THREE.MeshLambertMaterial({ color: 0xd97706 })
  const accentGlowMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const bioFluidMat = new THREE.MeshBasicMaterial({
    color: 0x84cc16,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const holoMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    darkSteelMat,
    gunmetalMat,
    hazardMat,
    accentGlowMat,
    bioFluidMat,
    holoMat,
  ]

  let scannerRing: THREE.Mesh | null = null
  let liftPlatformGroup: THREE.Group | null = null
  let conveyorWorkpieces: THREE.Group[] | null = null
  let conveyorArms: Array<{ armPivot: THREE.Group; forearmPivot: THREE.Group; spark: THREE.Mesh }> | null = null
  let conveyorLen = 13

  if (style === 'hangar-roof') {
    // Высокий ангарный купол с мостовыми кран-балками, прожекторами и световыми люками
    const len = entity.size.x || 76
    const h = entity.size.y || 10.5
    const w = entity.size.z || 46

    const roofGeo = new THREE.BoxGeometry(len, 0.35, w)
    const roof = new THREE.Mesh(roofGeo, darkSteelMat)
    roof.position.set(0, h, 0)
    rig.add(roof)

    const archBeamGeo = new THREE.BoxGeometry(0.48, 0.85, w)
    const craneRailGeo = new THREE.BoxGeometry(len - 2, 0.45, 0.55)
    const spotlightGeo = new THREE.BoxGeometry(1.8, 0.22, 0.65)
    disposables.push(roofGeo, archBeamGeo, craneRailGeo, spotlightGeo)

    const step = 8.5
    const count = Math.max(2, Math.floor(len / step))
    const startX = -((count - 1) * step) * 0.5

    for (let i = 0; count > i; i++) {
      const bx = startX + i * step
      const beam = new THREE.Mesh(archBeamGeo, gunmetalMat)
      beam.position.set(bx, h - 0.55, 0)
      rig.add(beam)

      for (const lz of [-w * 0.26, 0, w * 0.26]) {
        const lamp = new THREE.Mesh(spotlightGeo, accentGlowMat)
        lamp.position.set(bx + step * 0.3, h - 0.92, lz)
        rig.add(lamp)
      }
    }

    // Рельсы мостового крана вдоль всего ангара
    for (const rz of [-w * 0.38, w * 0.38]) {
      const rail = new THREE.Mesh(craneRailGeo, hazardMat)
      rail.position.set(0, h - 1.15, rz)
      rig.add(rail)
    }
    } else if (style === 'robotic-conveyor') {
    const w = entity.size.x || 2.4
    const len = entity.size.z || 13.0
    conveyorLen = len

    const frameMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
    const beltMat = new THREE.MeshLambertMaterial({ color: 0x090d16 })
    const rollerMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
    const armOrangeMat = new THREE.MeshLambertMaterial({ color: entity.color || 0xf59e0b })
    const partHullMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
    const goldAccentMat = new THREE.MeshLambertMaterial({ color: 0xfbbf24 })
    const weldSparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })

    disposables.push(frameMat, beltMat, rollerMat, armOrangeMat, partHullMat, goldAccentMat, weldSparkMat)

    // 1. Несущая станина конвейера на опорах и тёмная лента транспортёра
    const bedH = 0.78
    const railGeo = new THREE.BoxGeometry(0.18, 0.24, len)
    const legGeo = new THREE.BoxGeometry(0.22, bedH, 0.22)
    const beltGeo = new THREE.BoxGeometry(w - 0.56, 0.08, len - 0.2)
    const rollerGeo = new THREE.CylinderGeometry(0.06, 0.06, w - 0.44, 8)
    rollerGeo.rotateZ(Math.PI / 2)
    disposables.push(railGeo, legGeo, beltGeo, rollerGeo)

    for (const sx of [-1, 1] as const) {
      const rail = new THREE.Mesh(railGeo, frameMat)
      rail.position.set(sx * (w * 0.5 - 0.22), bedH, 0)
      rig.add(rail)

      const legStep = 3.2
      const legCount = Math.max(2, Math.floor(len / legStep))
      const startZ = -((legCount - 1) * legStep) * 0.5
      for (let i = 0; legCount > i; i++) {
        const leg = new THREE.Mesh(legGeo, frameMat)
        leg.position.set(sx * (w * 0.5 - 0.22), bedH * 0.5, startZ + i * legStep)
        rig.add(leg)
      }
    }

    const belt = new THREE.Mesh(beltGeo, beltMat)
    belt.position.set(0, bedH + 0.04, 0)
    rig.add(belt)

    const rollerStep = 0.65
    const rollerCount = Math.floor((len - 0.4) / rollerStep)
    const rStartZ = -((rollerCount - 1) * rollerStep) * 0.5
    for (let i = 0; rollerCount > i; i++) {
      const roller = new THREE.Mesh(rollerGeo, rollerMat)
      roller.position.set(0, bedH + 0.06, rStartZ + i * rollerStep)
      rig.add(roller)
    }

    // 2. Заготовки узлов шагохода «Архонт», движущиеся по конвейерной ленте
    conveyorWorkpieces = []
    const palletGeo = new THREE.BoxGeometry(w - 0.78, 0.08, 1.35)
    const podCoreGeo = new THREE.BoxGeometry(0.95, 0.62, 0.88)
    const limbCoreGeo = new THREE.BoxGeometry(0.42, 0.48, 0.96)
    const drumCoreGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.76, 10)
    drumCoreGeo.rotateX(Math.PI / 2)
    disposables.push(palletGeo, podCoreGeo, limbCoreGeo, drumCoreGeo)

    const itemCount = Math.max(2, Math.floor(len / 3.8))
    for (let i = 0; itemCount > i; i++) {
      const wpGroup = new THREE.Group()
      wpGroup.position.set(0, bedH + 0.12, -len * 0.42 + (i * (len * 0.84)) / itemCount)

      const pallet = new THREE.Mesh(palletGeo, rollerMat)
      pallet.position.y = 0.04
      wpGroup.add(pallet)

      if (i % 3 === 0) {
        const pod = new THREE.Mesh(podCoreGeo, partHullMat)
        pod.position.y = 0.38
        const trim = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.92), goldAccentMat)
        trim.position.y = 0.68
        wpGroup.add(pod, trim)
      } else if (i % 3 === 1) {
        const limbL = new THREE.Mesh(limbCoreGeo, partHullMat)
        limbL.position.set(-0.28, 0.32, 0)
        const limbR = new THREE.Mesh(limbCoreGeo, partHullMat)
        limbR.position.set(0.28, 0.32, 0)
        wpGroup.add(limbL, limbR)
      } else {
        const gunL = new THREE.Mesh(drumCoreGeo, partHullMat)
        gunL.position.set(-0.32, 0.32, 0)
        const gunR = new THREE.Mesh(drumCoreGeo, goldAccentMat)
        gunR.position.set(0.32, 0.32, 0)
        wpGroup.add(gunL, gunR)
      }

      rig.add(wpGroup)
      conveyorWorkpieces.push(wpGroup)
    }

    // 3. Два промышленных робота-манипулятора на тумбах со сварочными головками
    conveyorArms = []
    const basePedGeo = new THREE.CylinderGeometry(0.34, 0.42, 0.85, 10)
    const upperArmGeo = new THREE.BoxGeometry(0.18, 0.95, 0.18)
    const forearmGeo = new THREE.BoxGeometry(0.14, 0.85, 0.14)
    const torchGeo = new THREE.ConeGeometry(0.08, 0.24, 8)
    torchGeo.rotateX(Math.PI)
    const sparkGeo = new THREE.SphereGeometry(0.11, 8, 8)
    disposables.push(basePedGeo, upperArmGeo, forearmGeo, torchGeo, sparkGeo)

    const armConfigs: Array<[number, number]> = [
      [-w * 0.5 - 0.25, -len * 0.24],
      [w * 0.5 + 0.25, len * 0.24],
    ]

    for (const [ax, az] of armConfigs) {
      const sideSign = ax < 0 ? 1 : -1
      const ped = new THREE.Mesh(basePedGeo, frameMat)
      ped.position.set(ax, 0.425, az)
      rig.add(ped)

      const armPivot = new THREE.Group()
      armPivot.position.set(ax, 0.88, az)
      armPivot.rotation.z = -sideSign * 0.42
      rig.add(armPivot)

      const upperArm = new THREE.Mesh(upperArmGeo, armOrangeMat)
      upperArm.position.y = 0.44
      armPivot.add(upperArm)

      const forearmPivot = new THREE.Group()
      forearmPivot.position.set(0, 0.88, 0)
      forearmPivot.rotation.z = -sideSign * 0.78
      armPivot.add(forearmPivot)

      const forearm = new THREE.Mesh(forearmGeo, rollerMat)
      forearm.position.y = 0.38

      const torch = new THREE.Mesh(torchGeo, goldAccentMat)
      torch.position.y = 0.88

      const spark = new THREE.Mesh(sparkGeo, weldSparkMat)
      spark.position.y = 1.04

      forearmPivot.add(forearm, torch, spark)
      conveyorArms.push({ armPivot, forearmPivot, spark })
    }

  } else if (style === 'secret-rig') {
    // Секретный исследовательский стапель с голографическим проектором и био-капсулой
    const w = entity.size.x || 3.4
    const h = entity.size.y || 3.2
    const d = entity.size.z || 2.2

    const baseGeo = new THREE.BoxGeometry(w, 0.45, d)
    const base = new THREE.Mesh(baseGeo, darkSteelMat)
    base.position.y = 0.225

    const frameGeo = new THREE.BoxGeometry(0.24, h - 0.45, d * 0.88)
    const frameL = new THREE.Mesh(frameGeo, gunmetalMat)
    frameL.position.set(-w * 0.44, h * 0.5 + 0.1, 0)
    const frameR = new THREE.Mesh(frameGeo, gunmetalMat)
    frameR.position.set(w * 0.44, h * 0.5 + 0.1, 0)

    const topBarGeo = new THREE.BoxGeometry(w * 0.96, 0.35, d * 0.88)
    const topBar = new THREE.Mesh(topBarGeo, hazardMat)
    topBar.position.set(0, h - 0.18, 0)

    const tankGeo = new THREE.CylinderGeometry(0.58, 0.58, h - 1.0, 14)
    const tank = new THREE.Mesh(tankGeo, bioFluidMat)
    tank.position.set(-w * 0.18, h * 0.5, 0)

    const holoScreenGeo = new THREE.PlaneGeometry(w * 0.36, h * 0.48)
    const holoScreen = new THREE.Mesh(holoScreenGeo, holoMat)
    holoScreen.position.set(w * 0.2, h * 0.55, 0)

    const ringGeo = new THREE.TorusGeometry(0.64, 0.04, 8, 20)
    ringGeo.rotateX(Math.PI / 2)
    scannerRing = new THREE.Mesh(ringGeo, accentGlowMat)
    scannerRing.position.set(-w * 0.18, h * 0.5, 0)

    disposables.push(baseGeo, frameGeo, topBarGeo, tankGeo, holoScreenGeo, ringGeo)
    rig.add(base, frameL, frameR, topBar, tank, holoScreen, scannerRing)
    } else if (style === 'tesla-coil') {
    // Лабораторная катушка/антенна Тесла: массивный постамент, медная обмотка, 3 изолятора и верхний тороид с дугами
    const h = entity.size.y || 3.8

    const baseGeo = new THREE.BoxGeometry(1.9, 0.5, 1.9)
    const base = new THREE.Mesh(baseGeo, darkSteelMat)
    base.position.y = 0.25

    const copperMat = new THREE.MeshLambertMaterial({
      color: 0xd97706,
      emissive: 0xb45309,
      emissiveIntensity: 0.28,
    })
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    disposables.push(copperMat, sparkMat, baseGeo)

    const coilGeo = new THREE.CylinderGeometry(0.42, 0.48, h - 1.3, 14)
    const coil = new THREE.Mesh(coilGeo, copperMat)
    coil.position.y = (h - 1.3) * 0.5 + 0.5

    const discGeo = new THREE.TorusGeometry(0.62, 0.06, 8, 20)
    discGeo.rotateX(Math.PI / 2)

    const toroidGeo = new THREE.TorusGeometry(0.76, 0.18, 12, 24)
    toroidGeo.rotateX(Math.PI / 2)
    const toroid = new THREE.Mesh(toroidGeo, gunmetalMat)
    toroid.position.y = h - 0.35

    const coreSphereGeo = new THREE.SphereGeometry(0.28, 12, 12)
    const coreSphere = new THREE.Mesh(coreSphereGeo, sparkMat)
    coreSphere.position.y = h - 0.35

    disposables.push(coilGeo, discGeo, toroidGeo, coreSphereGeo)

    for (const dy of [1.1, 1.75, 2.4]) {
      const disc = new THREE.Mesh(discGeo, gunmetalMat)
      disc.position.y = dy
      rig.add(disc)
    }

    // Вращающееся кольцо электрических разрядов вокруг тороида
    scannerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.035, 6, 24),
      sparkMat
    )
    scannerRing.rotation.x = Math.PI / 2
    scannerRing.position.y = h - 0.35
    disposables.push(scannerRing.geometry)

    rig.add(base, coil, toroid, coreSphere, scannerRing)
  } else if (style === 'bunker-vault') {
    // Замкнутое помещение убежища: прямые вертикальные стены до пола (90°),
    // плоский потолок и скруглённые только верхние углы (радиус скругления cornerR)
    const len = entity.size.x || 56
    const h = entity.size.y || 9.2
    const w = entity.size.z || 42

    const vaultShellMat = new THREE.MeshLambertMaterial({
      color: 0x111927,
      side: THREE.BackSide, // рендерим строго внутреннюю поверхность замкнутого контура
    })
    const ribMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
    const conduitMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
    const lightStripMat = new THREE.MeshBasicMaterial({ color: accentColor })
    disposables.push(vaultShellMat, ribMat, conduitMat, lightStripMat)

    const halfW = w * 0.5
    const cornerR = Math.min(3.4, halfW * 0.28, h * 0.36)

    // 1. Открытый профиль помещения без торцевых крышек (только левая стена 90°, скруглённые верхние углы, потолок и правая стена 90°)
    const profilePts: Array<[number, number]> = []
    profilePts.push([-halfW, 0])
    profilePts.push([-halfW, h - cornerR])

    const arcSegs = 10
    for (let s = 1; arcSegs >= s; s++) {
      const a = Math.PI - (s / arcSegs) * (Math.PI * 0.5)
      profilePts.push([-halfW + cornerR + Math.cos(a) * cornerR, h - cornerR + Math.sin(a) * cornerR])
    }
    for (let s = 0; arcSegs >= s; s++) {
      const a = Math.PI * 0.5 - (s / arcSegs) * (Math.PI * 0.5)
      profilePts.push([halfW - cornerR + Math.cos(a) * cornerR, h - cornerR + Math.sin(a) * cornerR])
    }
    profilePts.push([halfW, 0])

    // Строим геометрию тоннельного свода вдоль локальной оси X (-len/2 .. +len/2) без торцов
    const positions: number[] = []
    const indices: number[] = []
    const halfLen = len * 0.5

    for (let i = 0; profilePts.length > i; i++) {
      const [pz, py] = profilePts[i]
      positions.push(-halfLen, py, pz)
      positions.push(halfLen, py, pz)
    }

    for (let i = 0; profilePts.length - 1 > i; i++) {
      const a = i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      indices.push(a, c, b)
      indices.push(b, c, d)
    }

    const shellGeo = new THREE.BufferGeometry()
    shellGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    shellGeo.setIndex(indices)
    shellGeo.computeVertexNormals()

    const shellMesh = new THREE.Mesh(shellGeo, vaultShellMat)
    rig.add(shellMesh)
    disposables.push(shellGeo)

    // 2. Поперечные силовые шпангоуты-рамы по тому же контуру (прямые стойки + скруглённые верхние углы)
    const buildFramePoints = (inset: number): THREE.Vector3[] => {
      const hw = halfW - inset
      const topY = h - inset
      const r = Math.max(0.4, cornerR - inset)
      const pts: THREE.Vector3[] = []
      pts.push(new THREE.Vector3(0, 0, -hw))
      pts.push(new THREE.Vector3(0, topY - r, -hw))
      const segs = 10
      for (let s = 1; segs >= s; s++) {
        const a = Math.PI - (s / segs) * (Math.PI * 0.5)
        pts.push(new THREE.Vector3(0, topY - r + Math.sin(a) * r, -hw + r + Math.cos(a) * r))
      }
      for (let s = 0; segs >= s; s++) {
        const a = Math.PI * 0.5 - (s / segs) * (Math.PI * 0.5)
        pts.push(new THREE.Vector3(0, topY - r + Math.sin(a) * r, hw - r + Math.cos(a) * r))
      }
      pts.push(new THREE.Vector3(0, 0, hw))
      return pts
    }

    const frameCurve = new THREE.CatmullRomCurve3(buildFramePoints(0.14), false, 'centripetal', 0.1)
    const ribGeo = new THREE.TubeGeometry(frameCurve, 44, 0.18, 6, false)
    disposables.push(ribGeo)

    const ribStep = 7.4
    const ribCount = Math.max(2, Math.floor(len / ribStep))
    const startX = -((ribCount - 1) * ribStep) * 0.5

    for (let i = 0; ribCount > i; i++) {
      const bx = startX + i * ribStep
      const rib = new THREE.Mesh(ribGeo, ribMat)
      rib.position.set(bx, 0, 0)
      rig.add(rib)
    }

    // 3. Продольные кабель-каналы на вертикальных стенах и световые линии в верхних скруглениях
    const conduitGeo = new THREE.CylinderGeometry(0.12, 0.12, len - 0.4, 8)
    conduitGeo.rotateZ(Math.PI / 2)
    const stripGeo = new THREE.BoxGeometry(len - 0.8, 0.14, 0.28)
    disposables.push(conduitGeo, stripGeo)

    for (const side of [-1, 1] as const) {
      // Кабель-канал вдоль прямой вертикальной стены на высоте 3.2 м
      const wallConduit = new THREE.Mesh(conduitGeo, conduitMat)
      wallConduit.position.set(0, 3.2, side * (halfW - 0.16))
      rig.add(wallConduit)

      // Световая полоса под 45° в верхнем скруглённом углу
      const diag = cornerR * 0.68
      const lightStrip = new THREE.Mesh(stripGeo, lightStripMat)
      lightStrip.position.set(
        0,
        h - cornerR + diag,
        side * (halfW - cornerR + diag)
      )
      lightStrip.rotation.x = side * (Math.PI / 4)
      rig.add(lightStrip)
    }
      } else if (style === 'receiver-tank') {
    // Гигантский вертикальный промышленный ресивер сжатого газа/мутагена с обвязкой труб, манометрами и лесенкой
    const h = entity.size.y || 6.4
    const r = Math.min(entity.size.x || 2.8, entity.size.z || 2.8) * 0.5

    const legsBaseGeo = new THREE.CylinderGeometry(r * 1.08, r * 1.18, 0.7, 14)
    const legsBase = new THREE.Mesh(legsBaseGeo, darkSteelMat)
    legsBase.position.y = 0.35

    const bodyGeo = new THREE.CylinderGeometry(r * 0.96, r * 0.96, h - 1.5, 18)
    const body = new THREE.Mesh(bodyGeo, gunmetalMat)
    body.position.y = h * 0.5

    const domeGeo = new THREE.SphereGeometry(r * 0.96, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)
    const topDome = new THREE.Mesh(domeGeo, hazardMat)
    topDome.position.y = h - 0.75

    const bandGeo = new THREE.TorusGeometry(r * 1.01, 0.08, 8, 22)
    bandGeo.rotateX(Math.PI / 2)

    const pipeGeo = new THREE.CylinderGeometry(0.14, 0.14, h - 0.6, 8)
    const valveGlowGeo = new THREE.SphereGeometry(0.22, 8, 8)
    disposables.push(legsBaseGeo, bodyGeo, domeGeo, bandGeo, pipeGeo, valveGlowGeo)

    for (const by of [1.2, h * 0.5, h - 1.2]) {
      const band = new THREE.Mesh(bandGeo, hazardMat)
      band.position.y = by
      rig.add(band)
    }

    for (let p = 0; 3 > p; p++) {
      const ang = (p * Math.PI * 2) / 3 + 0.3
      const pipe = new THREE.Mesh(pipeGeo, darkSteelMat)
      pipe.position.set(Math.cos(ang) * (r * 1.06), h * 0.5, Math.sin(ang) * (r * 1.06))
      rig.add(pipe)
    }

    const indicator = new THREE.Mesh(valveGlowGeo, accentGlowMat)
    indicator.position.set(0, h + 0.25, 0)

    rig.add(legsBase, body, topDome, indicator)
  } else if (style === 'horizontal-cistern') {
    // Огромный горизонтальный промышленный бак-цистерна на бетонных опорах с арматурными хомутами
    const len = entity.size.x || 7.6
    const h = entity.size.y || 3.4
    const d = entity.size.z || 3.2
    const r = Math.min(h, d) * 0.48

    const cradleGeo = new THREE.BoxGeometry(0.65, r * 0.95, d * 0.96)
    for (const cx of [-len * 0.32, 0, len * 0.32]) {
      const cradle = new THREE.Mesh(cradleGeo, darkSteelMat)
      cradle.position.set(cx, r * 0.48, 0)
      rig.add(cradle)
    }

    const cylGeo = new THREE.CylinderGeometry(r, r, len - r * 1.4, 18)
    cylGeo.rotateZ(Math.PI / 2)
    const cyl = new THREE.Mesh(cylGeo, gunmetalMat)
    cyl.position.y = r + 0.22

    const capGeo = new THREE.SphereGeometry(r, 16, 12)
    const capL = new THREE.Mesh(capGeo, hazardMat)
    capL.position.set(-(len - r * 1.4) * 0.5, r + 0.22, 0)
    const capR = new THREE.Mesh(capGeo, hazardMat)
    capR.position.set((len - r * 1.4) * 0.5, r + 0.22, 0)

    const strapGeo = new THREE.TorusGeometry(r * 1.03, 0.075, 8, 22)
    strapGeo.rotateY(Math.PI / 2)
    const topCatwalkGeo = new THREE.BoxGeometry(len - 1.2, 0.14, 0.85)
    disposables.push(cradleGeo, cylGeo, capGeo, strapGeo, topCatwalkGeo)

    for (const sx of [-len * 0.25, 0, len * 0.25]) {
      const strap = new THREE.Mesh(strapGeo, accentGlowMat)
      strap.position.set(sx, r + 0.22, 0)
      rig.add(strap)
    }

    const catwalk = new THREE.Mesh(topCatwalkGeo, darkSteelMat)
    catwalk.position.set(0, r * 2 + 0.28, 0)

    rig.add(cyl, capL, capR, catwalk)
  } else if (style === 'foundry-gantry') {
    // Стальная арматурная ферма металлозавода с опорными колоннами и подвесными трубами
    const span = entity.size.x || 14.0
    const h = entity.size.y || 7.2

    const colGeo = new THREE.BoxGeometry(0.65, h, 0.65)
    const colL = new THREE.Mesh(colGeo, darkSteelMat)
    colL.position.set(-span * 0.5 + 0.35, h * 0.5, 0)
    const colR = new THREE.Mesh(colGeo, darkSteelMat)
    colR.position.set(span * 0.5 - 0.35, h * 0.5, 0)

    const beamTopGeo = new THREE.BoxGeometry(span, 0.55, 0.75)
    const beamTop = new THREE.Mesh(beamTopGeo, hazardMat)
    beamTop.position.set(0, h - 0.28, 0)

    const beamLowGeo = new THREE.BoxGeometry(span - 0.8, 0.35, 0.55)
    const beamLow = new THREE.Mesh(beamLowGeo, gunmetalMat)
    beamLow.position.set(0, h - 1.15, 0)

    const pipeRunGeo = new THREE.CylinderGeometry(0.18, 0.18, span - 0.6, 10)
    pipeRunGeo.rotateZ(Math.PI / 2)
    const pipeRun = new THREE.Mesh(pipeRunGeo, accentGlowMat)
    pipeRun.position.set(0, h - 0.72, 0)

    disposables.push(colGeo, beamTopGeo, beamLowGeo, pipeRunGeo)
    rig.add(colL, colR, beamTop, beamLow, pipeRun)

  } else if (style === 'cargo-lift-platform') {
    // Массивная гидравлическая грузовая платформа ангара с 4 угловыми лебёдками и сигнальными огнями
    const w = entity.size.x || 11.0
    const d = entity.size.z || 11.0

    liftPlatformGroup = new THREE.Group()
    rig.add(liftPlatformGroup)

    const deckGeo = new THREE.BoxGeometry(w, 0.35, d)
    const deck = new THREE.Mesh(deckGeo, gunmetalMat)
    deck.position.y = 0.18

    const borderXGeo = new THREE.BoxGeometry(w + 0.3, 0.42, 0.36)
    const borderZGeo = new THREE.BoxGeometry(0.36, 0.42, d + 0.3)
    const bN = new THREE.Mesh(borderXGeo, hazardMat)
    bN.position.set(0, 0.22, -d * 0.5)
    const bS = new THREE.Mesh(borderXGeo, hazardMat)
    bS.position.set(0, 0.22, d * 0.5)
    const bW = new THREE.Mesh(borderZGeo, hazardMat)
    bW.position.set(-w * 0.5, 0.22, 0)
    const bE = new THREE.Mesh(borderZGeo, hazardMat)
    bE.position.set(w * 0.5, 0.22, 0)

    // Угловые гидравлические стойки-лебёдки с маячками
    const pylonGeo = new THREE.CylinderGeometry(0.36, 0.44, 2.8, 10)
    const beaconGeo = new THREE.SphereGeometry(0.24, 10, 10)
    disposables.push(deckGeo, borderXGeo, borderZGeo, pylonGeo, beaconGeo)

    for (const [px, pz] of [
      [-w * 0.46, -d * 0.46],
      [w * 0.46, -d * 0.46],
      [-w * 0.46, d * 0.46],
      [w * 0.46, d * 0.46],
    ] as const) {
      const pylon = new THREE.Mesh(pylonGeo, darkSteelMat)
      pylon.position.set(px, 1.4, pz)
      const beacon = new THREE.Mesh(beaconGeo, accentGlowMat)
      beacon.position.set(px, 2.95, pz)
      liftPlatformGroup.add(pylon, beacon)
    }

    liftPlatformGroup.add(deck, bN, bS, bW, bE)
  }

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
    onFrame:
      scannerRing || liftPlatformGroup || conveyorWorkpieces || conveyorArms
        ? (dt, elapsed) => {
            if (scannerRing) {
              scannerRing.position.y = (entity.size.y || 3.2) * 0.5 + Math.sin(elapsed * 2.6) * 0.75
            }
            if (liftPlatformGroup && entity.state.value === 'descending') {
              liftPlatformGroup.position.y -= dt * 2.2
            }
            if (conveyorWorkpieces && conveyorWorkpieces.length > 0) {
              const halfSpan = conveyorLen * 0.44
              for (const wp of conveyorWorkpieces) {
                wp.position.z += dt * 1.15
                if (wp.position.z > halfSpan) {
                  wp.position.z = -halfSpan
                }
              }
            }
            if (conveyorArms && conveyorArms.length > 0) {
              for (let i = 0; conveyorArms.length > i; i++) {
                const item = conveyorArms[i]
                const phase = elapsed * 3.2 + i * Math.PI
                item.forearmPivot.rotation.x = Math.sin(phase) * 0.24
                item.spark.visible = Math.sin(elapsed * 38 + i * 5) > 0.35
              }
            }
          }
        : undefined,
  }

}

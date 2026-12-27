import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildPortPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const style = String(entity.meta.propStyle ?? 'water-basin')
  const accentColor = entity.color || 0x38bdf8

  const darkSteelMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const slateSteelMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const rustSteelMat = new THREE.MeshLambertMaterial({ color: 0x451a03 })
  const concreteMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const timberMat = new THREE.MeshLambertMaterial({ color: 0x78350f })
  const hazardMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  const accentNeonMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const beaconRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
  const cabinGlassMat = new THREE.MeshLambertMaterial({
    color: 0x0284c7,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
  })

  const disposables: Array<{ dispose: () => void }> = [
    darkSteelMat,
    slateSteelMat,
    rustSteelMat,
    concreteMat,
    timberMat,
    hazardMat,
    accentNeonMat,
    beaconRedMat,
    cabinGlassMat,
  ]

  let waterMesh: THREE.Mesh | null = null
  let drawbridgeLeaf: THREE.Group | null = null
  let pylonRings: THREE.Mesh[] | null = null
  let boatGroup: THREE.Group | null = null
  let heliGroup: THREE.Group | null = null
  let mainRotor: THREE.Group | null = null
  let tailRotor: THREE.Group | null = null

  if (style === 'water-basin') {
    // Тёмная ночная вода портового дока со сваями-отбойниками и световыми бликами
    const w = entity.size.x || 20
    const d = entity.size.z || 40

    const waterMat = new THREE.MeshLambertMaterial({
      color: 0x061626,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.92,
    })
    const seaBedMat = new THREE.MeshLambertMaterial({ color: 0x030712 })
    disposables.push(waterMat, seaBedMat)

    const bedGeo = new THREE.BoxGeometry(w, 0.2, d)
    const bed = new THREE.Mesh(bedGeo, seaBedMat)
    bed.position.y = -0.35

    const surfaceGeo = new THREE.PlaneGeometry(w, d, 8, 8)
    surfaceGeo.rotateX(-Math.PI / 2)
    waterMesh = new THREE.Mesh(surfaceGeo, waterMat)
    waterMesh.position.y = 0.02

    rig.add(bed, waterMesh)
    disposables.push(bedGeo, surfaceGeo)

    // Деревянные причальные сваи-отбойники по периметру бассейна
    const pilingGeo = new THREE.CylinderGeometry(0.18, 0.2, 2.6, 8)
    const capGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.12, 8)
    disposables.push(pilingGeo, capGeo)

    const stepZ = 6.5
    const countZ = Math.max(2, Math.floor(d / stepZ))
    const startZ = -((countZ - 1) * stepZ) * 0.5
    for (let i = 0; countZ > i; i++) {
      const pz = startZ + i * stepZ
      for (const sideX of [-w * 0.5 + 0.35, w * 0.5 - 0.35]) {
        const post = new THREE.Mesh(pilingGeo, timberMat)
        post.position.set(sideX, 0.95, pz)
        const cap = new THREE.Mesh(capGeo, hazardMat)
        cap.position.set(sideX, 2.28, pz)
        rig.add(post, cap)
      }
    }
    } else if (style === 'evac-helicopter') {
    // Эвакуационный вертолёт Миры с вращающимся несущим и рулевым винтами, посадочными лыжами и прожектором
    const len = entity.size.z || 9.8

    heliGroup = new THREE.Group()
    rig.add(heliGroup)

    // 1. Бронированный фюзеляж, кабина пилотов, боковые спонсоны и посадочные полозья
    const fuselageGeo = new THREE.BoxGeometry(2.2, 1.65, len * 0.52)
    const fuselage = new THREE.Mesh(fuselageGeo, slateSteelMat)
    fuselage.position.set(0, 1.35, 0.35)

    const noseGeo = new THREE.BoxGeometry(1.9, 1.3, 1.45)
    const nose = new THREE.Mesh(noseGeo, darkSteelMat)
    nose.position.set(0, 1.22, 3.25)

    const canopyGeo = new THREE.BoxGeometry(1.78, 0.78, 1.25)
    const canopy = new THREE.Mesh(canopyGeo, cabinGlassMat)
    canopy.position.set(0, 1.48, 3.35)

    const sponsonGeo = new THREE.BoxGeometry(0.55, 0.55, 2.4)
    const sponsonL = new THREE.Mesh(sponsonGeo, darkSteelMat)
    sponsonL.position.set(-1.32, 0.95, 0.2)
    const sponsonR = new THREE.Mesh(sponsonGeo, darkSteelMat)
    sponsonR.position.set(1.32, 0.95, 0.2)

    const skidGeo = new THREE.BoxGeometry(0.14, 0.12, 4.4)
    const strutGeo = new THREE.BoxGeometry(0.12, 0.65, 0.14)
    for (const sx of [-1.05, 1.05]) {
      const skid = new THREE.Mesh(skidGeo, slateSteelMat)
      skid.position.set(sx, 0.08, 0.4)
      const strutF = new THREE.Mesh(strutGeo, darkSteelMat)
      strutF.position.set(sx, 0.4, 1.6)
      const strutB = new THREE.Mesh(strutGeo, darkSteelMat)
      strutB.position.set(sx, 0.4, -0.8)
      heliGroup.add(skid, strutF, strutB)
    }

    // 2. Хвостовая балка, киль и рулевой винт
    const tailBoomGeo = new THREE.BoxGeometry(0.58, 0.62, 4.2)
    const tailBoom = new THREE.Mesh(tailBoomGeo, slateSteelMat)
    tailBoom.position.set(0, 1.52, -3.65)

    const finGeo = new THREE.BoxGeometry(0.16, 1.45, 0.85)
    const fin = new THREE.Mesh(finGeo, hazardMat)
    fin.position.set(0, 2.15, -5.45)

    tailRotor = new THREE.Group()
    tailRotor.position.set(0.22, 2.25, -5.45)
    const tailBladeGeo = new THREE.BoxGeometry(0.06, 1.25, 0.14)
    const tb1 = new THREE.Mesh(tailBladeGeo, accentNeonMat)
    const tb2 = new THREE.Mesh(tailBladeGeo, accentNeonMat)
    tb2.rotation.x = Math.PI / 2
    tailRotor.add(tb1, tb2)

    // 3. Втулка и 4-лопастной несущий винт
    const mastGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.55, 10)
    const mast = new THREE.Mesh(mastGeo, darkSteelMat)
    mast.position.set(0, 2.42, 0.35)

    mainRotor = new THREE.Group()
    mainRotor.position.set(0, 2.72, 0.35)
    const bladeGeo = new THREE.BoxGeometry(8.8, 0.06, 0.28)
    const blade1 = new THREE.Mesh(bladeGeo, darkSteelMat)
    const blade2 = new THREE.Mesh(bladeGeo, darkSteelMat)
    blade2.rotation.y = Math.PI / 2
    const tipGeo = new THREE.BoxGeometry(0.45, 0.07, 0.3)
    for (const [tx, tz] of [
      [-4.2, 0],
      [4.2, 0],
      [0, -4.2],
      [0, 4.2],
    ] as const) {
      const tip = new THREE.Mesh(tipGeo, hazardMat)
      tip.position.set(tx, 0, tz)
      mainRotor.add(tip)
    }
    mainRotor.add(blade1, blade2)

    // Сигнальные огни на борту и носовой прожектор
    const navLightGeo = new THREE.SphereGeometry(0.14, 8, 8)
    const navL = new THREE.Mesh(navLightGeo, beaconRedMat)
    navL.position.set(-1.55, 1.15, 0.2)
    const navR = new THREE.Mesh(navLightGeo, accentNeonMat)
    navR.position.set(1.55, 1.15, 0.2)

    heliGroup.add(
      fuselage,
      nose,
      canopy,
      sponsonL,
      sponsonR,
      tailBoom,
      fin,
      tailRotor,
      mast,
      mainRotor,
      navL,
      navR
    )
    disposables.push(
      fuselageGeo,
      noseGeo,
      canopyGeo,
      sponsonGeo,
      skidGeo,
      strutGeo,
      tailBoomGeo,
      finGeo,
      tailBladeGeo,
      mastGeo,
      bladeGeo,
      tipGeo,
      navLightGeo
    )

  } else if (style === 'port-crane') {
    // Высокий портовый козловой кран на рельсовых тележках со стрелой и кабиной оператора
    const span = entity.size.x || 9.0
    const h = entity.size.y || 11.5
    const depth = entity.size.z || 7.5

    // 1. 4 рельсовые ходовые тележки и портальные опоры
    const bogieGeo = new THREE.BoxGeometry(0.9, 0.55, 2.4)
    const legGeo = new THREE.BoxGeometry(0.55, h * 0.68, 0.55)
    const crossBeamGeo = new THREE.BoxGeometry(span + 0.8, 0.75, 0.75)
    const sideTieGeo = new THREE.BoxGeometry(0.45, 0.55, depth)
    disposables.push(bogieGeo, legGeo, crossBeamGeo, sideTieGeo)

    for (const sx of [-span * 0.5, span * 0.5]) {
      for (const sz of [-depth * 0.42, depth * 0.42]) {
        const bogie = new THREE.Mesh(bogieGeo, darkSteelMat)
        bogie.position.set(sx, 0.28, sz)
        const leg = new THREE.Mesh(legGeo, slateSteelMat)
        leg.position.set(sx, 0.55 + h * 0.34, sz)
        rig.add(bogie, leg)
      }
      const tie = new THREE.Mesh(sideTieGeo, rustSteelMat)
      tie.position.set(sx, h * 0.68, 0)
      rig.add(tie)
    }

    for (const sz of [-depth * 0.42, depth * 0.42]) {
      const beam = new THREE.Mesh(crossBeamGeo, accentNeonMat)
      beam.position.set(0, h * 0.68, sz)
      rig.add(beam)
    }

    // 2. Поворотная башня, кабина крановщика и вылетная стрела с крюком
    const houseGeo = new THREE.BoxGeometry(3.2, 2.1, 3.6)
    const house = new THREE.Mesh(houseGeo, slateSteelMat)
    house.position.set(0, h * 0.68 + 1.35, 0)

    const cabGeo = new THREE.BoxGeometry(1.4, 1.5, 1.6)
    const cab = new THREE.Mesh(cabGeo, cabinGlassMat)
    cab.position.set(0, h * 0.68 + 1.1, 2.1)

    const boomLen = depth * 1.65
    const boomGeo = new THREE.BoxGeometry(0.65, 0.65, boomLen)
    const boom = new THREE.Mesh(boomGeo, hazardMat)
    boom.position.set(0, h * 0.68 + 2.5, boomLen * 0.25)
    boom.rotation.x = -0.16

    const mastGeo = new THREE.BoxGeometry(0.5, 2.6, 0.5)
    const mast = new THREE.Mesh(mastGeo, darkSteelMat)
    mast.position.set(0, h * 0.68 + 3.2, -0.6)

    const beaconGeo = new THREE.SphereGeometry(0.22, 8, 8)
    const beacon = new THREE.Mesh(beaconGeo, beaconRedMat)
    beacon.position.set(0, h * 0.68 + 4.6, -0.6)

    rig.add(house, cab, boom, mast, beacon)
    disposables.push(houseGeo, cabGeo, boomGeo, mastGeo, beaconGeo)
  } else if (style === 'drawbridge-leaf') {
    // Анимированный пролёт разводного портового моста:
    // state === 'open' -> горизонтальный мост (rotX = 0), state !== 'open' -> поднят вертикально (rotX = -1.25 рад)
    const w = entity.size.x || 7.6
    const len = entity.size.z || 7.2

    const hingeBaseGeo = new THREE.BoxGeometry(w + 0.6, 0.9, 1.1)
    const hingeBase = new THREE.Mesh(hingeBaseGeo, concreteMat)
    hingeBase.position.set(0, 0.35, -len * 0.5)
    rig.add(hingeBase)
    disposables.push(hingeBaseGeo)

    drawbridgeLeaf = new THREE.Group()
    drawbridgeLeaf.position.set(0, 0.15, -len * 0.5)
    drawbridgeLeaf.rotation.x = entity.state.value === 'open' ? 0 : -1.24
    rig.add(drawbridgeLeaf)

    const deckGeo = new THREE.BoxGeometry(w, 0.32, len)
    const deck = new THREE.Mesh(deckGeo, slateSteelMat)
    deck.position.set(0, 0, len * 0.5)

    const girderGeo = new THREE.BoxGeometry(0.32, 0.85, len)
    const girderL = new THREE.Mesh(girderGeo, darkSteelMat)
    girderL.position.set(-w * 0.5 + 0.16, 0.42, len * 0.5)
    const girderR = new THREE.Mesh(girderGeo, darkSteelMat)
    girderR.position.set(w * 0.5 - 0.16, 0.42, len * 0.5)

    const stripeGeo = new THREE.BoxGeometry(w - 0.5, 0.05, 0.35)
    const stripeFront = new THREE.Mesh(stripeGeo, hazardMat)
    stripeFront.position.set(0, 0.18, len - 0.25)
    const stripeBack = new THREE.Mesh(stripeGeo, accentNeonMat)
    stripeBack.position.set(0, 0.18, 0.35)

    drawbridgeLeaf.add(deck, girderL, girderR, stripeFront, stripeBack)
    disposables.push(deckGeo, girderGeo, stripeGeo)
    } else if (style === 'cargo-ship') {
    // Крупный портовый сухогруз с трюмными люками, контейнерами на палубе и кормовой надстройкой
    const w = entity.size.x || 8.4
    const len = entity.size.z || 42.0

    boatGroup = new THREE.Group()
    rig.add(boatGroup)

    // 1. Основной стальной корпус и носовой форштевень
    const hullGeo = new THREE.BoxGeometry(w, 3.2, len * 0.8)
    const hull = new THREE.Mesh(hullGeo, rustSteelMat)
    hull.position.set(0, 1.2, -len * 0.08)

    const waterlineGeo = new THREE.BoxGeometry(w + 0.16, 0.55, len * 0.81)
    const waterline = new THREE.Mesh(waterlineGeo, darkSteelMat)
    waterline.position.set(0, 0.1, -len * 0.08)

    const bowGeo = new THREE.ConeGeometry(w * 0.68, len * 0.24, 4)
    bowGeo.rotateX(Math.PI / 2)
    bowGeo.rotateZ(Math.PI / 4)
    const bow = new THREE.Mesh(bowGeo, rustSteelMat)
    bow.scale.set(1, 0.72, 1)
    bow.position.set(0, 1.35, len * 0.42)

    const deckGeo = new THREE.BoxGeometry(w - 0.5, 0.2, len * 0.78)
    const deck = new THREE.Mesh(deckGeo, slateSteelMat)
    deck.position.set(0, 2.85, -len * 0.08)

    // 2. Кормовая жилая надстройка, ходовой мостик и дымовая труба
    const bridgeBaseGeo = new THREE.BoxGeometry(w * 0.78, 3.2, len * 0.16)
    const bridgeBase = new THREE.Mesh(bridgeBaseGeo, slateSteelMat)
    bridgeBase.position.set(0, 4.4, -len * 0.34)

    const wheelhouseGeo = new THREE.BoxGeometry(w * 0.92, 1.3, len * 0.11)
    const wheelhouse = new THREE.Mesh(wheelhouseGeo, darkSteelMat)
    wheelhouse.position.set(0, 6.4, -len * 0.33)

    const bridgeGlassGeo = new THREE.BoxGeometry(w * 0.86, 0.55, 0.14)
    const bridgeGlass = new THREE.Mesh(bridgeGlassGeo, cabinGlassMat)
    bridgeGlass.position.set(0, 6.5, -len * 0.27)

    const funnelGeo = new THREE.CylinderGeometry(0.65, 0.85, 2.4, 10)
    const funnel = new THREE.Mesh(funnelGeo, accentNeonMat)
    funnel.position.set(0, 6.8, -len * 0.41)

    // 3. Палубные грузы и трюмные крышки вдоль грузовой палубы
    const hatchGeo = new THREE.BoxGeometry(w * 0.66, 0.65, 4.8)
    const deckCargoGeo = new THREE.BoxGeometry(2.4, 2.4, 5.8)
    disposables.push(
      hullGeo,
      waterlineGeo,
      bowGeo,
      deckGeo,
      bridgeBaseGeo,
      wheelhouseGeo,
      bridgeGlassGeo,
      funnelGeo,
      hatchGeo,
      deckCargoGeo
    )

    for (const cz of [-len * 0.14, len * 0.04, len * 0.2]) {
      const hatch = new THREE.Mesh(hatchGeo, darkSteelMat)
      hatch.position.set(0, 3.15, cz)
      const crate = new THREE.Mesh(deckCargoGeo, hazardMat)
      crate.position.set(-w * 0.16, 4.5, cz)
      boatGroup.add(hatch, crate)
    }

    boatGroup.add(hull, waterline, bow, deck, bridgeBase, wheelhouse, bridgeGlass, funnel)

  } else if (style === 'shield-pylon') {
    // Разрушаемый силовой пилон-генератор щита босса «Левиафан»
    const h = entity.size.y || 3.4

    const baseGeo = new THREE.CylinderGeometry(0.95, 1.15, 0.55, 8)
    const base = new THREE.Mesh(baseGeo, darkSteelMat)
    base.position.y = 0.275

    const coreGeo = new THREE.CylinderGeometry(0.28, 0.34, h - 0.7, 12)
    const core = new THREE.Mesh(coreGeo, accentNeonMat)
    core.position.y = 0.55 + (h - 0.7) * 0.5

    const capGeo = new THREE.CylinderGeometry(0.75, 0.85, 0.35, 8)
    const cap = new THREE.Mesh(capGeo, slateSteelMat)
    cap.position.y = h - 0.15

    const finGeo = new THREE.BoxGeometry(0.14, h - 0.5, 0.38)
    disposables.push(baseGeo, coreGeo, capGeo, finGeo)

    for (let i = 0; 4 > i; i++) {
      const ang = (i * Math.PI) / 2
      const fin = new THREE.Mesh(finGeo, rustSteelMat)
      fin.position.set(Math.cos(ang) * 0.65, h * 0.5, Math.sin(ang) * 0.65)
      fin.rotation.y = -ang
      rig.add(fin)
    }

    const ringGeo = new THREE.TorusGeometry(0.68, 0.055, 8, 20)
    ringGeo.rotateX(Math.PI / 2)
    disposables.push(ringGeo)

    pylonRings = []
    for (let r = 0; 3 > r; r++) {
      const ring = new THREE.Mesh(ringGeo, hazardMat)
      ring.position.y = 0.9 + r * 0.85
      rig.add(ring)
      pylonRings.push(ring)
    }

    rig.add(base, core, cap)
  } else if (style === 'patrol-boat') {
    // Бронированный эвакуационный катер Миры у дальнего причала
    const w = entity.size.x || 3.6
    const len = entity.size.z || 9.6

    boatGroup = new THREE.Group()
    rig.add(boatGroup)

    const hullGeo = new THREE.BoxGeometry(w, 1.15, len * 0.78)
    const hull = new THREE.Mesh(hullGeo, darkSteelMat)
    hull.position.set(0, 0.35, -len * 0.08)

    const bowGeo = new THREE.ConeGeometry(w * 0.68, len * 0.28, 4)
    bowGeo.rotateX(Math.PI / 2)
    bowGeo.rotateZ(Math.PI / 4)
    const bow = new THREE.Mesh(bowGeo, slateSteelMat)
    bow.scale.set(1, 0.62, 1)
    bow.position.set(0, 0.42, len * 0.42)

    const deckGeo = new THREE.BoxGeometry(w - 0.35, 0.12, len * 0.76)
    const deck = new THREE.Mesh(deckGeo, rustSteelMat)
    deck.position.set(0, 0.96, -len * 0.08)

    const cabinGeo = new THREE.BoxGeometry(w * 0.68, 1.25, len * 0.34)
    const cabin = new THREE.Mesh(cabinGeo, slateSteelMat)
    cabin.position.set(0, 1.62, -len * 0.02)

    const windshieldGeo = new THREE.BoxGeometry(w * 0.62, 0.55, 0.12)
    const windshield = new THREE.Mesh(windshieldGeo, cabinGlassMat)
    windshield.position.set(0, 1.78, len * 0.15)

    const navLightGeo = new THREE.SphereGeometry(0.14, 8, 8)
    const navLight = new THREE.Mesh(navLightGeo, accentNeonMat)
    navLight.position.set(0, 2.42, -len * 0.02)

    boatGroup.add(hull, bow, deck, cabin, windshield, navLight)
    disposables.push(hullGeo, bowGeo, deckGeo, cabinGeo, windshieldGeo, navLightGeo)
}
let currentBridgeAngle = entity.state.value === 'open' ? 0 : -1.24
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
  waterMesh || drawbridgeLeaf || pylonRings || boatGroup || mainRotor || tailRotor || heliGroup
  ? (dt, elapsed) => {
    if (waterMesh) {
      waterMesh.position.y = 0.02 + Math.sin(elapsed * 1.8) * 0.03
    }
    if (drawbridgeLeaf) {
      const targetAngle = entity.state.value === 'open' ? 0 : -1.24
      if (Math.abs(currentBridgeAngle - targetAngle) > 0.002) {
      currentBridgeAngle +=
      Math.sign(targetAngle - currentBridgeAngle) *
      Math.min(Math.abs(targetAngle - currentBridgeAngle), dt * 1.15)
      drawbridgeLeaf.rotation.x = currentBridgeAngle
      }
    }
    if (pylonRings) {
      for (let i = 0; pylonRings.length > i; i++) {
        pylonRings[i].rotation.z = elapsed * (i % 2 === 0 ? 2.4 : -2.4)
        pylonRings[i].position.y = 0.9 + i * 0.85 + Math.sin(elapsed * 3.5 + i) * 0.08
      }
    }
    if (boatGroup) {
      boatGroup.position.y = Math.sin(elapsed * 2.1) * 0.06
      boatGroup.rotation.z = Math.sin(elapsed * 1.6) * 0.025
    }
    if (mainRotor) {
              mainRotor.rotation.y += dt * (entity.state.value === 'takeoff' ? 28.0 : 16.0)
            }
            if (tailRotor) {
              tailRotor.rotation.x += dt * 32.0
            }
            if (heliGroup) {
              if (entity.state.value === 'takeoff') {
                heliGroup.position.y += dt * Math.min(4.8, 1.4 + heliGroup.position.y * 0.9)
                heliGroup.rotation.x = Math.min(0.14, heliGroup.rotation.x + dt * 0.12)
              } else {
                heliGroup.position.y = Math.sin(elapsed * 3.0) * 0.03
              }
            }
  }
: undefined,
}
}
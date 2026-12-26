import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { InputService } from '~/engine/core/InputService'

export const buildSubwayPrefab: PrefabBuilder = (entity, engine) => {
  const input = engine.inject(InputService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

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
    const len = entity.size.x || 16.0
    const h = entity.size.y || 4.8
    const w = entity.size.z || 5.4
    const radius = w * 0.5

    const shellGeo = new THREE.CylinderGeometry(radius, radius, len, 18, 1, true, 0, Math.PI)
    shellGeo.rotateZ(Math.PI / 2)
    shellGeo.rotateX(Math.PI / 2)
    const shellMat = new THREE.MeshLambertMaterial({ color: 0x1c1917, side: THREE.BackSide })
    const shell = new THREE.Mesh(shellGeo, shellMat)
    shell.position.y = h - radius
    rig.add(shell)
    disposables.push(shellGeo, shellMat)

    const sideWallH = Math.max(0.8, h - radius)
    const sideWallGeo = new THREE.BoxGeometry(len, sideWallH + 0.8, 0.22)
    const wallN = new THREE.Mesh(sideWallGeo, rustIronMat)
    wallN.position.set(0, sideWallH * 0.5 - 0.4, -radius)
    const wallS = new THREE.Mesh(sideWallGeo, rustIronMat)
    wallS.position.set(0, sideWallH * 0.5 - 0.4, radius)
    rig.add(wallN, wallS)
    disposables.push(sideWallGeo)

    const ribGeo = new THREE.TorusGeometry(radius - 0.06, 0.08, 6, 18, Math.PI)
    ribGeo.rotateY(Math.PI / 2)
    disposables.push(ribGeo)

    const ribStep = 1.6
    const ribCount = Math.floor(len / ribStep)
    const startX = -((ribCount - 1) * ribStep) * 0.5
    for (let i = 0; ribCount > i; i++) {
      const rib = new THREE.Mesh(ribGeo, steelMat)
      rib.position.set(startX + i * ribStep, sideWallH, 0)
      rig.add(rib)
    }

    const pipeGeo = new THREE.CylinderGeometry(0.11, 0.11, len, 8)
    pipeGeo.rotateZ(Math.PI / 2)
    const cableGeo = new THREE.BoxGeometry(len, 0.16, 0.12)
    const blastDoorLeafGeo = new THREE.BoxGeometry(1.6, h * 0.78, 0.28)
    const lampGeo = new THREE.SphereGeometry(0.16, 8, 8)
    disposables.push(pipeGeo, cableGeo, blastDoorLeafGeo, lampGeo)

    const pipeS = new THREE.Mesh(pipeGeo, woodMat)
    pipeS.position.set(0, 0.55, radius - 0.18)
    const cableN = new THREE.Mesh(cableGeo, darkMetalMat)
    cableN.position.set(0, 1.65, -radius + 0.14)
    const cableS = new THREE.Mesh(cableGeo, darkMetalMat)
    cableS.position.set(0, 1.85, radius - 0.14)
    rig.add(pipeS, cableN, cableS)

    const blastDoorOpen = new THREE.Mesh(blastDoorLeafGeo, steelMat)
    blastDoorOpen.position.set(-len * 0.5 + 0.9, (h * 0.78) * 0.5 - 0.2, -radius + 0.35)
    rig.add(blastDoorOpen)

    for (let lx = -len * 0.38; len * 0.38 >= lx; lx += 3.8) {
      const lamp = new THREE.Mesh(lampGeo, headlightMat)
      lamp.position.set(lx, sideWallH + 0.45, radius - 0.24)
      rig.add(lamp)
}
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
const d = entity.size.z || 1.2
const w = entity.size.x || 0.7
const plinthGeo = new THREE.BoxGeometry(w + 0.14, 0.28, d + 0.14)
const plinth = new THREE.Mesh(plinthGeo, darkMetalMat)
plinth.position.y = 0.14
const halfD = d * 0.5 - 0.02
const colGeo = new THREE.BoxGeometry(w, h - 0.45, halfD)
const redHalf = new THREE.Mesh(colGeo, accentNeonMat)
redHalf.position.set(0, 0.28 + (h - 0.45) * 0.5, -halfD * 0.5)
const blueHalf = new THREE.Mesh(colGeo, blueSignMat)
blueHalf.position.set(0, 0.28 + (h - 0.45) * 0.5, halfD * 0.5)
const capGeo = new THREE.BoxGeometry(w + 0.18, 0.22, d + 0.18)
const cap = new THREE.Mesh(capGeo, darkMetalMat)
cap.position.y = h - 0.08
const panelGeo = new THREE.BoxGeometry(w + 0.06, 0.9, 0.42)
const panel = new THREE.Mesh(panelGeo, steelMat)
panel.position.set(0, 1.35, -halfD * 0.5)
blinkLedMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
const btnGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10)
btnGeo.rotateZ(Math.PI / 2)
const sosBtn = new THREE.Mesh(btnGeo, blinkLedMat)
sosBtn.position.set(-w * 0.5 - 0.03, 1.25, -halfD * 0.5)
rig.add(plinth, redHalf, blueHalf, cap, panel, sosBtn)
disposables.push(plinthGeo, colGeo, capGeo, panelGeo, btnGeo, blinkLedMat)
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
const w = entity.size.x || 1.2
const h = entity.size.y || 2.3
const d = entity.size.z || 0.9
const rackGeo = new THREE.BoxGeometry(w, h, d)
const rack = new THREE.Mesh(rackGeo, darkMetalMat)
rack.position.y = h * 0.5
const frameGeo = new THREE.BoxGeometry(w + 0.08, h + 0.06, d - 0.06)
const frame = new THREE.Mesh(frameGeo, steelMat)
frame.position.y = h * 0.5
blinkLedMat = new THREE.MeshBasicMaterial({ color: accentColor })
const ledStripGeo = new THREE.BoxGeometry(w * 0.72, 0.14, 0.04)
const reelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14)
reelGeo.rotateX(Math.PI / 2)
disposables.push(rackGeo, frameGeo, blinkLedMat, ledStripGeo, reelGeo)
rig.add(frame, rack)
for (const ly of [0.7, 1.15, 1.95]) {
const led = new THREE.Mesh(ledStripGeo, blinkLedMat)
led.position.set(0, ly, d * 0.5 + 0.02)
rig.add(led)
}
for (const rx of [-0.26, 0.26]) {
const reel = new THREE.Mesh(reelGeo, lightTrimMat)
reel.position.set(rx, 1.56, d * 0.5 + 0.03)
rig.add(reel)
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
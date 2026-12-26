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

  const steelMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const lightTrimMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  const marbleMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  const ceilingMat = new THREE.MeshLambertMaterial({ color: 0xdbeafe, side: THREE.DoubleSide })
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x78350f })
  const officeDeskMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const glassMat = new THREE.MeshLambertMaterial({
    color: 0x0f172a,
    emissive: 0x1e293b,
    emissiveIntensity: 0.45,
  })
  const accentNeonMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  const warningLineMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })

  const disposables: Array<{ dispose: () => void }> = [
    steelMat,
    chromeMat,
    darkMetalMat,
    lightTrimMat,
    marbleMat,
    ceilingMat,
    woodMat,
    officeDeskMat,
    glassMat,
    accentNeonMat,
    headlightMat,
    warningLineMat,
  ]

  let blinkLedMat: THREE.MeshBasicMaterial | null = null
  let customOnFrame: ((dt: number, elapsed: number) => void) | undefined

  if (style === 'subway-car') {
    const len = entity.size.x || 16.0
    const h = entity.size.y || 3.3
    const w = entity.size.z || 2.7
    const openDoors = Boolean(entity.meta.openDoors)

    const chassisGeo = new THREE.BoxGeometry(len - 0.3, 0.45, w - 0.15)
    const chassis = new THREE.Mesh(chassisGeo, darkMetalMat)
    chassis.position.y = 0.52
    rig.add(chassis)
    disposables.push(chassisGeo)

    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, w + 0.08, 12)
    wheelGeo.rotateX(Math.PI / 2)
    disposables.push(wheelGeo)

    for (const bogieX of [-len * 0.32, len * 0.32]) {
      for (const axleOff of [-0.95, 0.95]) {
        const wheelPair = new THREE.Mesh(wheelGeo, darkMetalMat)
        wheelPair.position.set(bogieX + axleOff, 0.36, 0)
        rig.add(wheelPair)
      }
    }

    const floorGeo = new THREE.BoxGeometry(len, 0.12, w)
    const floor = new THREE.Mesh(floorGeo, darkMetalMat)
    floor.position.y = 0.78

    const roofGeo = new THREE.BoxGeometry(len + 0.1, 0.28, w + 0.08)
    const roof = new THREE.Mesh(roofGeo, steelMat)
    roof.position.y = h - 0.14

    const endWallGeo = new THREE.BoxGeometry(0.24, h - 0.85, w)
    const frontWall = new THREE.Mesh(endWallGeo, steelMat)
    frontWall.position.set(len * 0.5 - 0.12, 0.8 + (h - 0.85) * 0.5, 0)
    const backWall = new THREE.Mesh(endWallGeo, steelMat)
    backWall.position.set(-len * 0.5 + 0.12, 0.8 + (h - 0.85) * 0.5, 0)

    rig.add(floor, roof, frontWall, backWall)
    disposables.push(floorGeo, roofGeo, endWallGeo)

    const ventGeo = new THREE.BoxGeometry(0.75, 0.18, 0.55)
    disposables.push(ventGeo)
    for (let vx = -len * 0.38; len * 0.38 >= vx; vx += 2.4) {
      const vent = new THREE.Mesh(ventGeo, darkMetalMat)
      vent.position.set(vx, h + 0.06, 0)
      rig.add(vent)
    }

    const wallH = h - 0.92
    const wallY = 0.82 + wallH * 0.5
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
        stripe.position.set(sx, 1.35, sideZ)

        const win = new THREE.Mesh(winGeo, glassMat)
        win.position.set(sx, wallY + 0.25, sideZ)
        rig.add(pillar, stripe, win)

        if (4 > s && !openDoors) {
          const doorX = sx + sectionW * 0.5
          const door = new THREE.Mesh(doorGeo, accentNeonMat)
          door.position.set(doorX, 0.82 + wallH * 0.44, sideZ)
          rig.add(door)
        }
      }
    }

    const cabWinGeo = new THREE.BoxGeometry(0.16, 0.85, w * 0.34)
    const headGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.14, 10)
    headGeo.rotateZ(Math.PI / 2)
    const routeSignGeo = new THREE.BoxGeometry(0.16, 0.28, w * 0.46)
    disposables.push(cabWinGeo, headGeo, routeSignGeo)

    for (const wz of [-w * 0.24, w * 0.24]) {
      const cw = new THREE.Mesh(cabWinGeo, glassMat)
      cw.position.set(len * 0.5 + 0.01, h - 0.95, wz)
      const hl = new THREE.Mesh(headGeo, headlightMat)
      hl.position.set(len * 0.5 + 0.03, 1.15, wz * 1.15)
      rig.add(cw, hl)
    }

    const routeSign = new THREE.Mesh(routeSignGeo, accentNeonMat)
    routeSign.position.set(len * 0.5 + 0.02, h - 0.38, 0)
    rig.add(routeSign)

    if (openDoors) {
      const interiorLight = new THREE.PointLight(0xfef08a, 1.8, 9, 1.5)
      interiorLight.position.set(0, h - 0.45, 0)
      rig.add(interiorLight)
      disposables.push(interiorLight)
    }
  } else if (style === 'subway-tracks') {
    const len = entity.size.x || 56
    const trackW = entity.size.z || 4.8

    const bedGeo = new THREE.BoxGeometry(len, 0.08, trackW)
    const bed = new THREE.Mesh(bedGeo, darkMetalMat)
    bed.position.y = 0.04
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
      tie.position.set(startX + i * tieStep, 0.1, 0)
      rig.add(tie)
    }

    for (const rz of [-0.76, 0.76]) {
      const rail = new THREE.Mesh(railGeo, lightTrimMat)
      rail.position.set(0, 0.21, rz)
      rig.add(rail)
    }

    const thirdRail = new THREE.Mesh(thirdRailGeo, accentNeonMat)
    thirdRail.position.set(0, 0.28, -1.45)
    rig.add(thirdRail)
  } else if (style === 'subway-platform') {
    const len = entity.size.x || 56
    const w = entity.size.z || 14

    const deckGeo = new THREE.BoxGeometry(len, 0.22, w)
    const deck = new THREE.Mesh(deckGeo, marbleMat)
    deck.position.y = 0.11

    const edgeStripGeo = new THREE.BoxGeometry(len, 0.23, 0.24)
    const stripNorth = new THREE.Mesh(edgeStripGeo, warningLineMat)
    stripNorth.position.set(0, 0.115, -w * 0.5 + 0.35)
    const stripSouth = new THREE.Mesh(edgeStripGeo, warningLineMat)
    stripSouth.position.set(0, 0.115, w * 0.5 - 0.35)

    rig.add(deck, stripNorth, stripSouth)
    disposables.push(deckGeo, edgeStripGeo)
  } else if (style === 'station-ceiling') {
    // Сводчатый потолок станции (по фото 1: светлый цилиндрический свод со световыми карнизами; виден в FPS)
    const len = entity.size.x || 60
    const w = entity.size.z || 28
    const baseH = entity.size.y || 4.4

    const ceilingGroup = new THREE.Group()
    rig.add(ceilingGroup)

    // Центральный свод над перроном
    const archRadius = w * 0.24
    const archGeo = new THREE.CylinderGeometry(
      archRadius,
      archRadius,
      len,
      20,
      1,
      true,
      0,
      Math.PI
    )
    archGeo.rotateZ(Math.PI / 2)
    archGeo.rotateY(Math.PI / 2)
    archGeo.scale(1, 0.42, 1)
    const arch = new THREE.Mesh(archGeo, ceilingMat)
    arch.position.set(0, baseH, 0)

    // Боковые перекрытия над путями
    const wingW = w * 0.3
    const wingGeo = new THREE.BoxGeometry(len, 0.24, wingW)
    const wingN = new THREE.Mesh(wingGeo, marbleMat)
    wingN.position.set(0, baseH + 0.12, -w * 0.35)
    const wingS = new THREE.Mesh(wingGeo, marbleMat)
    wingS.position.set(0, baseH + 0.12, w * 0.35)

    // Световые карнизы вдоль линий колонн (как на первом фото)
    const lightStripGeo = new THREE.BoxGeometry(len - 1, 0.12, 0.35)
    const stripN = new THREE.Mesh(lightStripGeo, headlightMat)
    stripN.position.set(0, baseH - 0.04, -4.6)
    const stripS = new THREE.Mesh(lightStripGeo, headlightMat)
    stripS.position.set(0, baseH - 0.04, 4.6)

    ceilingGroup.add(arch, wingN, wingS, stripN, stripS)
    disposables.push(archGeo, wingGeo, lightStripGeo)

    customOnFrame = () => {
      ceilingGroup.visible = input.cameraMode.value === 'fps'
    }
  } else if (style === 'turnstile-row') {
    // Современные стеклянные распашные турникеты с логотипом метро (по фото 2)
    const passages = Math.max(2, Number(entity.meta.count ?? 4))
    const laneW = 1.15
    const postGeo = new THREE.BoxGeometry(1.55, 1.02, 0.26)
    const capGeo = new THREE.BoxGeometry(1.58, 0.06, 0.28)
    const validatorGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14)
    const ledBandMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
    const ledBandGeo = new THREE.BoxGeometry(1.58, 0.05, 0.29)
    const glassFlapMat = new THREE.MeshLambertMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.42,
    })
    const redStripeMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    const flapGeo = new THREE.BoxGeometry(0.04, 0.78, laneW * 0.46)
const stripeGeo = new THREE.BoxGeometry(0.05, 0.28, laneW * 0.44)
disposables.push(
postGeo,
capGeo,
validatorGeo,
ledBandMat,
ledBandGeo,
glassFlapMat,
redStripeMat,
flapGeo,
stripeGeo
)
const flaps: Array<{ pivot: THREE.Group; dir: number }> = []
const totalPosts = passages + 1
const startZ = -((totalPosts - 1) * laneW) * 0.5
for (let i = 0; totalPosts > i; i++) {
const pz = startZ + i * laneW
const post = new THREE.Mesh(postGeo, chromeMat)
post.position.set(0, 0.51, pz)
const cap = new THREE.Mesh(capGeo, steelMat)
cap.position.set(0, 1.04, pz)
const ledBand = new THREE.Mesh(ledBandGeo, ledBandMat)
ledBand.position.set(0, 0.88, pz)
const valFront = new THREE.Mesh(validatorGeo, warningLineMat)
valFront.position.set(-0.55, 1.08, pz)
rig.add(post, cap, ledBand, valFront)
// Стеклянные створки в каждом проходе (по 2 встречных створки на проход)
if (passages > i) {
const leftPivot = new THREE.Group()
leftPivot.position.set(0, 0.56, pz + 0.13)
const leftFlap = new THREE.Mesh(flapGeo, glassFlapMat)
leftFlap.position.set(0, 0, laneW * 0.23)
const leftRed = new THREE.Mesh(stripeGeo, redStripeMat)
leftRed.position.set(0, -0.1, laneW * 0.23)
leftPivot.add(leftFlap, leftRed)
rig.add(leftPivot)
flaps.push({ pivot: leftPivot, dir: 1 })
const rightPivot = new THREE.Group()
rightPivot.position.set(0, 0.56, pz + laneW - 0.13)
const rightFlap = new THREE.Mesh(flapGeo, glassFlapMat)
rightFlap.position.set(0, 0, -laneW * 0.23)
const rightRed = new THREE.Mesh(stripeGeo, redStripeMat)
rightRed.position.set(0, -0.1, -laneW * 0.23)
rightPivot.add(rightFlap, rightRed)
rig.add(rightPivot)
flaps.push({ pivot: rightPivot, dir: -1 })
}
}
let openAngle = entity.state.value === 'open' ? Math.PI * 0.48 : 0
customOnFrame = (dt) => {
const isOpen = entity.state.value === 'open'
ledBandMat.color.setHex(isOpen ? 0x10b981 : 0xef4444)
const targetAngle = isOpen ? Math.PI * 0.48 : 0
if (Math.abs(openAngle - targetAngle) > 0.005) {
openAngle += Math.sign(targetAngle - openAngle) * Math.min(Math.abs(targetAngle - openAngle), dt * 3.8)
for (const f of flaps) {
f.pivot.rotation.y = openAngle * f.dir
}
}
}
} else if (style === 'sos-pillar') {
// Красно-синяя колонна экстренной связи «ИНФО / SOS» с верхним монитором (по первому фото)
const pipeGeo = new THREE.CylinderGeometry(0.035, 0.035, 3.3, 8)
const bodyGeo = new THREE.BoxGeometry(0.32, 2.25, 0.88)
const screenFrameGeo = new THREE.BoxGeometry(0.24, 0.68, 1.05)
const screenFaceGeo = new THREE.PlaneGeometry(0.96, 0.6)
disposables.push(pipeGeo, bodyGeo, screenFrameGeo, screenFaceGeo)
// Хромированный трубчатый каркас
for (const [px, pz] of [
[-0.18, -0.46],
[0.18, -0.46],
[-0.18, 0.46],
[0.18, 0.46],
]) {
const pipe = new THREE.Mesh(pipeGeo, chromeMat)
pipe.position.set(px, 1.65, pz)
rig.add(pipe)
}
// Красно-синяя лицевая панель с надписями ИНФО / SOS и логотипом М
let pillarMat: THREE.Material = accentNeonMat
if (typeof document !== 'undefined') {
const c = document.createElement('canvas')
c.width = 256
c.height = 512
const ctx = c.getContext('2d')
if (ctx) {
ctx.fillStyle = '#1e3a8a'
ctx.fillRect(0, 0, 128, 512)
ctx.fillStyle = '#dc2626'
ctx.fillRect(128, 0, 128, 512)
ctx.fillStyle = '#ffffff'
ctx.font = 'bold 28px sans-serif'
ctx.textAlign = 'center'
ctx.fillText('ИНФО', 64, 58)
ctx.fillText('SOS', 192, 58)
// Круглый белый знак «М»
ctx.beginPath()
ctx.arc(128, 115, 28, 0, Math.PI * 2)
ctx.fill()
ctx.fillStyle = '#dc2626'
ctx.font = 'bold 34px sans-serif'
ctx.fillText('М', 128, 127)
const tex = new THREE.CanvasTexture(c)
tex.colorSpace = THREE.SRGBColorSpace
pillarMat = new THREE.MeshLambertMaterial({ map: tex })
disposables.push(tex, pillarMat)
}
}
const body = new THREE.Mesh(bodyGeo, [
pillarMat,
pillarMat,
darkMetalMat,
darkMetalMat,
chromeMat,
chromeMat,
])
body.position.y = 1.25
rig.add(body)
// Верхний информационный дисплей
const screenFrame = new THREE.Mesh(screenFrameGeo, darkMetalMat)
screenFrame.position.y = 2.85
const screenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
const screenFaceL = new THREE.Mesh(screenFaceGeo, screenMat)
screenFaceL.position.set(-0.125, 2.85, 0)
screenFaceL.rotation.y = -Math.PI / 2
const screenFaceR = new THREE.Mesh(screenFaceGeo, screenMat)
screenFaceR.position.set(0.125, 2.85, 0)
screenFaceR.rotation.y = Math.PI / 2
rig.add(screenFrame, screenFaceL, screenFaceR)
disposables.push(screenMat)
} else if (style === 'office-desk') {
// Офисное рабочее место операторов прослушки: стол, монитор, клавиатура и кресло
const topGeo = new THREE.BoxGeometry(1.7, 0.08, 0.85)
const legGeo = new THREE.BoxGeometry(0.07, 0.74, 0.78)
const monStandGeo = new THREE.BoxGeometry(0.14, 0.22, 0.12)
const monFrameGeo = new THREE.BoxGeometry(0.76, 0.46, 0.06)
const monScreenGeo = new THREE.PlaneGeometry(0.7, 0.4)
const kbGeo = new THREE.BoxGeometry(0.46, 0.03, 0.16)
const screenMat = new THREE.MeshBasicMaterial({ color: accentColor })
disposables.push(topGeo, legGeo, monStandGeo, monFrameGeo, monScreenGeo, kbGeo, screenMat)
const deskTop = new THREE.Mesh(topGeo, officeDeskMat)
deskTop.position.y = 0.74
rig.add(deskTop)
for (const lx of [-0.76, 0.76]) {
const leg = new THREE.Mesh(legGeo, darkMetalMat)
leg.position.set(lx, 0.37, 0)
rig.add(leg)
}
const stand = new THREE.Mesh(monStandGeo, darkMetalMat)
stand.position.set(0, 0.88, -0.2)
const monFrame = new THREE.Mesh(monFrameGeo, darkMetalMat)
monFrame.position.set(0, 1.15, -0.2)
const monScreen = new THREE.Mesh(monScreenGeo, screenMat)
monScreen.position.set(0, 1.15, -0.168)
const kb = new THREE.Mesh(kbGeo, chromeMat)
kb.position.set(0, 0.79, 0.12)
rig.add(stand, monFrame, monScreen, kb)
// Офисное кресло на крестовине перед столом
const chairSeatGeo = new THREE.BoxGeometry(0.5, 0.08, 0.48)
const chairBackGeo = new THREE.BoxGeometry(0.48, 0.54, 0.07)
const chairStemGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.44, 8)
const chairBaseGeo = new THREE.BoxGeometry(0.56, 0.05, 0.56)
disposables.push(chairSeatGeo, chairBackGeo, chairStemGeo, chairBaseGeo)
const seat = new THREE.Mesh(chairSeatGeo, darkMetalMat)
seat.position.set(0.08, 0.46, 0.62)
const back = new THREE.Mesh(chairBackGeo, darkMetalMat)
back.position.set(0.08, 0.76, 0.84)
back.rotation.x = 0.12
const stem = new THREE.Mesh(chairStemGeo, chromeMat)
stem.position.set(0.08, 0.23, 0.62)
const base = new THREE.Mesh(chairBaseGeo, chromeMat)
base.position.set(0.08, 0.03, 0.62)
rig.add(seat, back, stem, base)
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
// Облицованная мрамором колонна станции метро (по фото 1)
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
customOnFrame?.(dt, elapsed)
if (blinkLedMat) {
const pulse = 0.55 + 0.45 * Math.sin(elapsed * 5.0 + phaseOffset)
blinkLedMat.color.setHex(accentColor).multiplyScalar(pulse)
}
},
}
}
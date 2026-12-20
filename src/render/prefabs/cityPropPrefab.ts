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
    const concreteMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
    const darkConcreteMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
    const graniteMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
    const doorMat = new THREE.MeshLambertMaterial({ color: 0x7f1d1d })
    const glassMat = new THREE.MeshLambertMaterial({
      color: 0x1e293b,
      emissive: 0x0f172a,
      emissiveIntensity: 0.4,
    })
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })

    disposables.push(concreteMat, darkConcreteMat, graniteMat, doorMat, glassMat, beaconMat)

    // 1. Основной бетонный корпус НИИ с рифлёными панелями
    const bodyGeo = new THREE.BoxGeometry(14, 7.2, 4.4)
    const bodyMesh = new THREE.Mesh(bodyGeo, concreteMat)
    bodyMesh.position.set(0, 3.6, 0)
    root.add(bodyMesh)
    disposables.push(bodyGeo)

    // Вертикальные бетонные пилоны-рёбра на фасаде
    const ribGeo = new THREE.BoxGeometry(0.45, 6.8, 0.35)
    disposables.push(ribGeo)
    for (const rx of [-5.8, -3.8, 3.8, 5.8]) {
      const rib = new THREE.Mesh(ribGeo, darkConcreteMat)
      rib.position.set(rx, 3.5, 2.25)
      root.add(rib)
    }

    // 2. Монументальный входной портик (козырёк + 4 колонны + гранитные ступени)
    const canopyGeo = new THREE.BoxGeometry(7.6, 0.65, 2.6)
    const canopy = new THREE.Mesh(canopyGeo, darkConcreteMat)
    canopy.position.set(0, 3.6, 3.1)
    root.add(canopy)
    disposables.push(canopyGeo)

    const colGeo = new THREE.BoxGeometry(0.55, 3.3, 0.55)
    disposables.push(colGeo)
    for (const cx of [-3.2, -1.6, 1.6, 3.2]) {
      const col = new THREE.Mesh(colGeo, concreteMat)
      col.position.set(cx, 1.85, 4.0)
      root.add(col)
    }

    // Гранитные ступени
    const step1Geo = new THREE.BoxGeometry(6.8, 0.16, 2.2)
    const step2Geo = new THREE.BoxGeometry(6.2, 0.16, 1.5)
    const step1 = new THREE.Mesh(step1Geo, graniteMat)
    step1.position.set(0, 0.08, 3.2)
    const step2 = new THREE.Mesh(step2Geo, graniteMat)
    step2.position.set(0, 0.24, 2.85)
    root.add(step1, step2)
    disposables.push(step1Geo, step2Geo)

    // 3. Гермодвери шлюза НИИ и тревожный маячок над входом
    const doorGeo = new THREE.BoxGeometry(2.8, 2.6, 0.3)
    const doorMesh = new THREE.Mesh(doorGeo, doorMat)
    doorMesh.position.set(0, 1.55, 2.22)
    root.add(doorMesh)
    disposables.push(doorGeo)

    const beaconGeo = new THREE.SphereGeometry(0.2, 10, 10)
    const beacon = new THREE.Mesh(beaconGeo, beaconMat)
    beacon.position.set(0, 3.1, 2.45)
    root.add(beacon)
    disposables.push(beaconGeo)

    // 4. Вывеска в советском стиле на козырьке («НИИ "ТИТАН-7"»)
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas')
      canvas.width = 512
      canvas.height = 96
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.fillStyle = '#7f1d1d'
        ctx.fillRect(0, 0, 512, 96)
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 6
        ctx.strokeRect(4, 4, 504, 88)
        ctx.fillStyle = '#fef3c7'
        ctx.font = 'bold 34px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('НИИ «ТИТАН-7» • СЕКТОР Б', 256, 49)

        const tex = new THREE.CanvasTexture(canvas)
        const signMat = new THREE.MeshBasicMaterial({ map: tex })
        const signGeo = new THREE.PlaneGeometry(5.6, 0.95)
        const signMesh = new THREE.Mesh(signGeo, signMat)
        signMesh.position.set(0, 4.45, 2.35)
        root.add(signMesh)
        disposables.push(tex, signMat, signGeo)
      }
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
},
}
}
import * as THREE from 'three'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

export const buildFarmPropPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const style = String(entity.meta.propStyle ?? 'hay-bale')

  const redWoodMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x991b1b })
  const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x451a03 })
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const hayMat = new THREE.MeshLambertMaterial({ color: 0xd97706 })
  const stalkMat = new THREE.MeshLambertMaterial({ color: 0x65a30d })
  const cobMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })

  const disposables: Array<{ dispose: () => void }> = [
    redWoodMat,
    darkWoodMat,
    roofMat,
    hayMat,
    stalkMat,
    cobMat,
    trimMat,
  ]

  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const w = entity.size.x || 2
  const h = entity.size.y || 3
  const d = entity.size.z || 2

  if (style === 'barn') {
    const wallH = 3.2
    const bodyGeo = new THREE.BoxGeometry(w, wallH, d)
    const body = new THREE.Mesh(bodyGeo, redWoodMat)
    body.position.y = wallH * 0.5

    const roofPitchGeo = new THREE.BoxGeometry(w * 0.62, 0.22, d + 0.5)
    const roofL = new THREE.Mesh(roofPitchGeo, roofMat)
    roofL.position.set(-w * 0.26, wallH + 0.65, 0)
    roofL.rotation.z = 0.45

    const roofR = new THREE.Mesh(roofPitchGeo, roofMat)
    roofR.position.set(w * 0.26, wallH + 0.65, 0)
    roofR.rotation.z = -0.45

    const doorGeo = new THREE.BoxGeometry(w * 0.42, 2.3, 0.14)
    const door = new THREE.Mesh(doorGeo, darkWoodMat)
    door.position.set(0, 1.15, d * 0.5 + 0.04)

    const crossBarGeo = new THREE.BoxGeometry(w * 0.44, 0.14, 0.18)
    const bar1 = new THREE.Mesh(crossBarGeo, trimMat)
    bar1.position.set(0, 1.15, d * 0.5 + 0.06)
    bar1.rotation.z = 0.65

    const bar2 = new THREE.Mesh(crossBarGeo, trimMat)
    bar2.position.set(0, 1.15, d * 0.5 + 0.06)
    bar2.rotation.z = -0.65

    rig.add(body, roofL, roofR, door, bar1, bar2)
    disposables.push(bodyGeo, roofPitchGeo, doorGeo, crossBarGeo)
  } else if (style === 'western-building') {
    // Здание в стиле Дикого Запада с высоким ступенчатым фальшфасадом, верандой и вывеской
    const wallH = Math.max(3.2, h * 0.78)
    const wallMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x78350f })
    const windowMat = new THREE.MeshLambertMaterial({
      color: 0xfef08a,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
    })
    disposables.push(wallMat, windowMat)

    const bodyGeo = new THREE.BoxGeometry(w, wallH, d)
    const body = new THREE.Mesh(bodyGeo, wallMat)
    body.position.y = wallH * 0.5

    // Высокий фронтальный фальшфасад вестерна
    const parapetGeo = new THREE.BoxGeometry(w + 0.16, h * 0.34, 0.28)
    const parapet = new THREE.Mesh(parapetGeo, darkWoodMat)
    parapet.position.set(0, wallH + h * 0.14, d * 0.5 - 0.1)

    const crownGeo = new THREE.BoxGeometry(w * 0.65, 0.34, 0.34)
    const crown = new THREE.Mesh(crownGeo, wallMat)
    crown.position.set(0, wallH + h * 0.33, d * 0.5 - 0.1)

    // Деревянный настил веранды, козырёк и 4 опорных столба
    const deckGeo = new THREE.BoxGeometry(w + 0.4, 0.18, 1.35)
    const deck = new THREE.Mesh(deckGeo, darkWoodMat)
    deck.position.set(0, 0.09, d * 0.5 + 0.65)

    const porchRoofGeo = new THREE.BoxGeometry(w + 0.44, 0.14, 1.45)
    const porchRoof = new THREE.Mesh(porchRoofGeo, darkWoodMat)
    porchRoof.position.set(0, 2.75, d * 0.5 + 0.68)
    porchRoof.rotation.x = 0.14

    const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 2.7, 8)
    for (const px of [-w * 0.44, -w * 0.16, w * 0.16, w * 0.44]) {
      const post = new THREE.Mesh(postGeo, darkWoodMat)
      post.position.set(px, 1.38, d * 0.5 + 1.24)
      rig.add(post)
    }

    // Двустворчатая дверь и два окна
    const doorGeo = new THREE.BoxGeometry(1.3, 2.2, 0.14)
    const door = new THREE.Mesh(doorGeo, darkWoodMat)
    door.position.set(0, 1.22, d * 0.5 + 0.03)

    const winGeo = new THREE.BoxGeometry(1.05, 1.15, 0.12)
    const winL = new THREE.Mesh(winGeo, windowMat)
    winL.position.set(-w * 0.3, 1.55, d * 0.5 + 0.03)
    const winR = new THREE.Mesh(winGeo, windowMat)
    winR.position.set(w * 0.3, 1.55, d * 0.5 + 0.03)

    // Вывеска на фальшфасаде (из entity.meta.signText)
    const label = String(entity.meta.signText ?? 'GENERAL STORE')
    const signCanvas = document.createElement('canvas')
    signCanvas.width = 512
    signCanvas.height = 96
    const sCtx = signCanvas.getContext('2d')!
    sCtx.fillStyle = '#291205'
    sCtx.fillRect(0, 0, 512, 96)
    sCtx.strokeStyle = '#d97706'
    sCtx.lineWidth = 6
    sCtx.strokeRect(6, 6, 500, 84)
    sCtx.font = 'bold 42px serif'
    sCtx.textAlign = 'center'
    sCtx.textBaseline = 'middle'
    sCtx.fillStyle = '#fef08a'
    sCtx.fillText(label, 256, 50)

    const signTex = new THREE.CanvasTexture(signCanvas)
    signTex.colorSpace = THREE.SRGBColorSpace
    const signMat = new THREE.MeshBasicMaterial({ map: signTex })
    const signGeo = new THREE.BoxGeometry(Math.min(w * 0.86, 4.2), 0.68, 0.14)
    const signBoard = new THREE.Mesh(signGeo, [
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      signMat,
      darkWoodMat,
    ])
    signBoard.position.set(0, wallH + h * 0.14, d * 0.5 + 0.08)

    rig.add(body, parapet, crown, deck, porchRoof, door, winL, winR, signBoard)
    disposables.push(
      bodyGeo,
      parapetGeo,
      crownGeo,
      deckGeo,
      porchRoofGeo,
      postGeo,
      doorGeo,
      winGeo,
      signTex,
      signMat,
      signGeo
    )
  } else if (style === 'mesa-rock') {
    // Слоистая красная скала каньона (меса) из 3 террасных уступов
    const rockBaseMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x9a3412 })
    const rockMidMat = new THREE.MeshLambertMaterial({ color: 0xb45309 })
    const rockTopMat = new THREE.MeshLambertMaterial({ color: 0xd97706 })
    disposables.push(rockBaseMat, rockMidMat, rockTopMat)

    const tier1Geo = new THREE.CylinderGeometry(w * 0.42, w * 0.52, h * 0.45, 7)
    const tier2Geo = new THREE.CylinderGeometry(w * 0.3, w * 0.4, h * 0.35, 7)
    const tier3Geo = new THREE.CylinderGeometry(w * 0.18, w * 0.28, h * 0.25, 6)
    disposables.push(tier1Geo, tier2Geo, tier3Geo)

    const t1 = new THREE.Mesh(tier1Geo, rockBaseMat)
    t1.position.y = h * 0.225
    const t2 = new THREE.Mesh(tier2Geo, rockMidMat)
    t2.position.set(w * 0.05, h * 0.6, -d * 0.04)
    const t3 = new THREE.Mesh(tier3Geo, rockTopMat)
    t3.position.set(-w * 0.04, h * 0.88, d * 0.03)

    rig.add(t1, t2, t3)
  } else if (style === 'cactus') {
    // Кактус сагуаро с двумя боковыми отростками
    const cactusMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x15803d })
    disposables.push(cactusMat)

    const stemGeo = new THREE.CylinderGeometry(0.18, 0.22, 2.3, 8)
    const armHGeo = new THREE.CylinderGeometry(0.12, 0.13, 0.55, 7)
    armHGeo.rotateZ(Math.PI / 2)
    const armVGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.75, 7)
    disposables.push(stemGeo, armHGeo, armVGeo)

    const stem = new THREE.Mesh(stemGeo, cactusMat)
    stem.position.y = 1.15

    const armL1 = new THREE.Mesh(armHGeo, cactusMat)
    armL1.position.set(-0.34, 1.25, 0)
    const armL2 = new THREE.Mesh(armVGeo, cactusMat)
    armL2.position.set(-0.56, 1.56, 0)

    const armR1 = new THREE.Mesh(armHGeo, cactusMat)
    armR1.position.set(0.32, 1.05, 0)
    const armR2 = new THREE.Mesh(armVGeo, cactusMat)
    armR2.position.set(0.54, 1.36, 0)

    rig.add(stem, armL1, armL2, armR1, armR2)
  } else if (style === 'corn-patch') {
    const stalkGeo = new THREE.CylinderGeometry(0.045, 0.085, 2.25, 6)
    const leafGeo = new THREE.BoxGeometry(0.52, 0.05, 0.14)
    const cobGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.3, 6)
    disposables.push(stalkGeo, leafGeo, cobGeo)

    let seed = Math.abs(Math.round(entity.pos.x * 73 + entity.pos.z * 139 + w * 17)) + 19
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    const area = w * d
    const stalkCount = Math.max(8, Math.round(area * 1.15))

    const stalkInstanced = new THREE.InstancedMesh(stalkGeo, stalkMat, stalkCount)
    const leafInstanced = new THREE.InstancedMesh(leafGeo, stalkMat, stalkCount * 2)
    const cobInstanced = new THREE.InstancedMesh(cobGeo, cobMat, stalkCount)

    const dummy = new THREE.Object3D()
    let leafIdx = 0
    let cobIdx = 0

    for (let i = 0; stalkCount > i; i++) {
      const px = (nextRand() - 0.5) * (w - 0.5)
      const pz = (nextRand() - 0.5) * (d - 0.5)
      const hScale = 0.72 + nextRand() * 0.55
      const tiltX = (nextRand() - 0.5) * 0.24
      const tiltZ = (nextRand() - 0.5) * 0.24
      const xzScale = 0.85 + nextRand() * 0.35

      dummy.position.set(px, 1.08 * hScale, pz)
      dummy.rotation.set(tiltX, nextRand() * Math.PI * 2, tiltZ)
      dummy.scale.set(xzScale, hScale, xzScale)
      dummy.updateMatrix()
      stalkInstanced.setMatrixAt(i, dummy.matrix)

      dummy.position.set(px, 1.15 * hScale, pz)
      dummy.rotation.set(tiltX, nextRand() * Math.PI * 2, 0.25)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      leafInstanced.setMatrixAt(leafIdx++, dummy.matrix)

      dummy.position.set(px, 1.62 * hScale, pz)
      dummy.rotation.set(-tiltX, nextRand() * Math.PI * 2, -0.28)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      leafInstanced.setMatrixAt(leafIdx++, dummy.matrix)

      if (nextRand() > 0.35) {
        const cobAngle = nextRand() * Math.PI * 2
        dummy.position.set(
          px + Math.cos(cobAngle) * 0.12,
          1.32 * hScale,
          pz + Math.sin(cobAngle) * 0.12
        )
        dummy.rotation.set(0.3, cobAngle, -0.35)
        dummy.scale.set(1, 1, 1)
dummy.updateMatrix()
cobInstanced.setMatrixAt(cobIdx++, dummy.matrix)
}
}
stalkInstanced.count = stalkCount
leafInstanced.count = leafIdx
cobInstanced.count = cobIdx
stalkInstanced.instanceMatrix.needsUpdate = true
leafInstanced.instanceMatrix.needsUpdate = true
cobInstanced.instanceMatrix.needsUpdate = true
rig.add(stalkInstanced, leafInstanced, cobInstanced)
disposables.push(stalkInstanced, leafInstanced, cobInstanced)
} else if (style === 'gas-pump') {
const islandGeo = new THREE.BoxGeometry(1.4, 0.16, 1.1)
const bodyGeo = new THREE.BoxGeometry(0.76, 1.85, 0.56)
const topSignGeo = new THREE.BoxGeometry(0.84, 0.34, 0.62)
const screenGeo = new THREE.BoxGeometry(0.54, 0.42, 0.06)
const hoseGeo = new THREE.BoxGeometry(0.08, 0.95, 0.08)
disposables.push(islandGeo, bodyGeo, topSignGeo, screenGeo, hoseGeo)
const screenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
const signMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })
disposables.push(screenMat, signMat)
const island = new THREE.Mesh(islandGeo, roofMat)
island.position.y = 0.08
const pumpBody = new THREE.Mesh(bodyGeo, redWoodMat)
pumpBody.position.y = 1.08
const topSign = new THREE.Mesh(topSignGeo, signMat)
topSign.position.y = 2.15
const screenFront = new THREE.Mesh(screenGeo, screenMat)
screenFront.position.set(0, 1.48, 0.29)
const screenBack = new THREE.Mesh(screenGeo, screenMat)
screenBack.position.set(0, 1.48, -0.29)
const hose = new THREE.Mesh(hoseGeo, darkWoodMat)
hose.position.set(0.42, 1.15, 0)
rig.add(island, pumpBody, topSign, screenFront, screenBack, hose)
} else if (style === 'gas-canopy') {
const roofGeo = new THREE.BoxGeometry(w, 0.42, d)
const neonTrimGeo = new THREE.BoxGeometry(w + 0.16, 0.14, d + 0.16)
const pillarGeo = new THREE.BoxGeometry(0.32, 3.8, 0.32)
disposables.push(roofGeo, neonTrimGeo, pillarGeo)
const canopyNeonMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })
disposables.push(canopyNeonMat)
const roof = new THREE.Mesh(roofGeo, trimMat)
roof.position.y = 3.95
const neonTrim = new THREE.Mesh(neonTrimGeo, canopyNeonMat)
neonTrim.position.y = 3.74
rig.add(roof, neonTrim)
for (const [px, pz] of [
[-w * 0.38, -d * 0.35],
[w * 0.38, -d * 0.35],
[-w * 0.38, d * 0.35],
[w * 0.38, d * 0.35],
]) {
const pillar = new THREE.Mesh(pillarGeo, roofMat)
pillar.position.set(px, 1.9, pz)
rig.add(pillar)
}
} else {
const baleGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.35, 14)
baleGeo.rotateZ(Math.PI / 2)
disposables.push(baleGeo)
const bale1 = new THREE.Mesh(baleGeo, hayMat)
bale1.position.set(-0.4, 0.68, 0)
const bale2 = new THREE.Mesh(baleGeo, hayMat)
bale2.position.set(0.95, 0.68, 0.15)
bale2.rotation.y = 0.3
const baleTop = new THREE.Mesh(baleGeo, hayMat)
baleTop.position.set(0.25, 1.85, 0.05)
rig.add(bale1, bale2, baleTop)
}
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
return { root, disposeBindings }
}
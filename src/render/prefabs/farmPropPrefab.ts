import * as THREE from 'three'
import type { PrefabBuilder } from './types'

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
  const d = entity.size.z || 2

  if (style === 'barn') {
    // Красный фермерский амбар с двускатной крышей и белой окантовкой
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

    // Ворота амбара с белым крестом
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
  } else if (style === 'corn-patch') {
    // Хаотичные заросли кукурузы со случайным смещением, высотой и наклоном стеблей
    const stalkGeo = new THREE.CylinderGeometry(0.045, 0.085, 2.25, 6)
    const leafGeo = new THREE.BoxGeometry(0.52, 0.05, 0.14)
    const cobGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.3, 6)
    disposables.push(stalkGeo, leafGeo, cobGeo)

    // Детерминированный ГПСЧ от мировых координат участка
    let seed = Math.abs(Math.round(entity.pos.x * 73 + entity.pos.z * 139 + w * 17)) + 19
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    const area = w * d
    const stalkCount = Math.max(8, Math.round(area * 1.15))

    for (let i = 0; stalkCount > i; i++) {
      // Раскидываем стебли неравномерно с лёгкой кластеризацией кустов
      const px = (nextRand() - 0.5) * (w - 0.5)
      const pz = (nextRand() - 0.5) * (d - 0.5)
      const hScale = 0.72 + nextRand() * 0.55
      const tiltX = (nextRand() - 0.5) * 0.24
      const tiltZ = (nextRand() - 0.5) * 0.24

      const stalk = new THREE.Mesh(stalkGeo, stalkMat)
      stalk.position.set(px, 1.08 * hScale, pz)
      stalk.scale.set(0.85 + nextRand() * 0.35, hScale, 0.85 + nextRand() * 0.35)
      stalk.rotation.set(tiltX, nextRand() * Math.PI * 2, tiltZ)

      // Два раскидистых листа на разной высоте
      const leaf1 = new THREE.Mesh(leafGeo, stalkMat)
      leaf1.position.set(px, 1.15 * hScale, pz)
      leaf1.rotation.set(tiltX, nextRand() * Math.PI * 2, 0.25)

      const leaf2 = new THREE.Mesh(leafGeo, stalkMat)
      leaf2.position.set(px, 1.62 * hScale, pz)
      leaf2.rotation.set(-tiltX, nextRand() * Math.PI * 2, -0.28)

      rig.add(stalk, leaf1, leaf2)

      // Початки добавляем не на каждый стебель (примерно на 65% кустов)
      if (nextRand() > 0.35) {
        const cob = new THREE.Mesh(cobGeo, cobMat)
        const cobAngle = nextRand() * Math.PI * 2
        cob.position.set(
          px + Math.cos(cobAngle) * 0.12,
          1.32 * hScale,
          pz + Math.sin(cobAngle) * 0.12
        )
        cob.rotation.set(0.3, cobAngle, -0.35)
        rig.add(cob)
      }
    }
    } else if (style === 'gas-pump') {
    // Топливная колонка АЗС с бетонным островком, табло и заправочным шлангом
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
    // Навес заправочной станции на 4 колоннах с неоновой окантовкой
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
    // Тюки сена (укрытия во дворе фермы)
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

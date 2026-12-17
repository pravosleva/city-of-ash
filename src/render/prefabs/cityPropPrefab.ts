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
    },
  }
}

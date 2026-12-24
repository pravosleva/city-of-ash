import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildTerminalPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const baseColor = entity.color || 0x06b6d4
  const hackedColor = 0x10b981
  const isPayphone = entity.meta.terminalStyle === 'payphone'

  // === ВАРИАНТ 1: УЛИЧНЫЙ ТАКСОФОН (ОТКРЫТАЯ ТЕЛЕФОННАЯ БУДКА) ===
  if (isPayphone) {
    const boothMetalMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
    const canopyMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x0284c7 })
    const phoneBodyMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
    const screenGlowMat = new THREE.MeshBasicMaterial({ color: baseColor })
    const handsetMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })

    const postGeo = new THREE.BoxGeometry(0.16, 2.25, 0.16)
    const backPanelGeo = new THREE.BoxGeometry(0.92, 1.35, 0.08)
    const sideWingGeo = new THREE.BoxGeometry(0.06, 1.35, 0.52)
    const hoodGeo = new THREE.BoxGeometry(1.04, 0.24, 0.72)
    const signGeo = new THREE.BoxGeometry(0.86, 0.14, 0.04)
    const phoneGeo = new THREE.BoxGeometry(0.36, 0.54, 0.2)
    const dialGeo = new THREE.BoxGeometry(0.24, 0.22, 0.04)
    const handsetGeo = new THREE.BoxGeometry(0.11, 0.42, 0.12)

    const post = new THREE.Mesh(postGeo, boothMetalMat)
    post.position.set(0, 1.125, -0.22)

    const backPanel = new THREE.Mesh(backPanelGeo, boothMetalMat)
    backPanel.position.set(0, 1.52, -0.16)

    const wingL = new THREE.Mesh(sideWingGeo, boothMetalMat)
    wingL.position.set(-0.45, 1.52, 0.08)
    const wingR = new THREE.Mesh(sideWingGeo, boothMetalMat)
    wingR.position.set(0.45, 1.52, 0.08)

    const hood = new THREE.Mesh(hoodGeo, canopyMat)
    hood.position.set(0, 2.24, 0.08)

    const sign = new THREE.Mesh(signGeo, screenGlowMat)
    sign.position.set(0, 2.24, 0.45)

    const phoneBox = new THREE.Mesh(phoneGeo, phoneBodyMat)
    phoneBox.position.set(0.04, 1.45, -0.04)

    const dialScreen = new THREE.Mesh(dialGeo, screenGlowMat)
    dialScreen.position.set(0.06, 1.52, 0.07)

    const handset = new THREE.Mesh(handsetGeo, handsetMat)
    handset.position.set(-0.18, 1.46, 0.04)

    rig.add(post, backPanel, wingL, wingR, hood, sign, phoneBox, dialScreen, handset)

    const disposeBindings = [
      engine.effect(() => {
        root.visible = entity.isAlive.value && entity.isActive.value
      }),
      engine.effect(() => {
        const isHacked = entity.state.value === 'hacked'
        const activeColor = isHacked ? hackedColor : baseColor
        screenGlowMat.color.setHex(activeColor)
        handset.position.set(isHacked ? -0.26 : -0.18, isHacked ? 1.24 : 1.46, isHacked ? 0.14 : 0.04)
        handset.rotation.z = isHacked ? 0.45 : 0
      }),
      () => {
        postGeo.dispose()
        backPanelGeo.dispose()
        sideWingGeo.dispose()
        hoodGeo.dispose()
        signGeo.dispose()
        phoneGeo.dispose()
        dialGeo.dispose()
        handsetGeo.dispose()
        boothMetalMat.dispose()
        canopyMat.dispose()
        phoneBodyMat.dispose()
        screenGlowMat.dispose()
        handsetMat.dispose()
      },
    ]

    return {
      root,
      disposeBindings,
      onFrame: (_dt, elapsed) => {
        const isHacked = entity.state.value === 'hacked'
        const pulse = isHacked ? 1.05 : 0.92 + Math.sin(elapsed * 5) * 0.12
        sign.scale.setScalar(pulse)
      },
    }
  }

  // === ВАРИАНТ 2: СТАНДАРТНЫЙ КИБЕРПАНК-ТЕРМИНАЛ ===
  const pedestalGeo = new THREE.BoxGeometry(1.1, 0.25, 1.1)
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const pedestal = new THREE.Mesh(pedestalGeo, bodyMat)
  pedestal.position.y = 0.125
  rig.add(pedestal)

  const towerGeo = new THREE.BoxGeometry(0.8, 1.05, 0.65)
  const tower = new THREE.Mesh(towerGeo, bodyMat)
  tower.position.y = 0.775
  rig.add(tower)

  const screenGeo = new THREE.BoxGeometry(0.66, 0.48, 0.08)
  const screenMat = new THREE.MeshLambertMaterial({
    color: baseColor,
    emissive: baseColor,
    emissiveIntensity: 0.6,
  })
  const screen = new THREE.Mesh(screenGeo, screenMat)
  screen.position.set(0, 1.15, 0.34)
  screen.rotation.x = -0.35
  rig.add(screen)

  const antennaGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8)
  const antenna = new THREE.Mesh(antennaGeo, bodyMat)
  antenna.position.set(0.28, 1.5, -0.15)
  rig.add(antenna)

  const beaconGeo = new THREE.SphereGeometry(0.11, 12, 12)
  const beaconMat = new THREE.MeshBasicMaterial({ color: baseColor })
  const beacon = new THREE.Mesh(beaconGeo, beaconMat)
  beacon.position.set(0.28, 1.75, -0.15)
  rig.add(beacon)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    engine.effect(() => {
      const isHacked = entity.state.value === 'hacked'
      const activeColor = isHacked ? hackedColor : baseColor

      screenMat.color.setHex(activeColor)
      screenMat.emissive.setHex(activeColor)
      screenMat.emissiveIntensity = isHacked ? 0.85 : 0.55
      beaconMat.color.setHex(activeColor)
    }),
    () => {
      pedestalGeo.dispose()
      towerGeo.dispose()
      screenGeo.dispose()
      antennaGeo.dispose()
      beaconGeo.dispose()
      bodyMat.dispose()
      screenMat.dispose()
      beaconMat.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (_dt, elapsed) => {
      const isHacked = entity.state.value === 'hacked'
      const pulse = isHacked ? 1.15 : 0.85 + Math.sin(elapsed * 5) * 0.25
      beacon.scale.setScalar(pulse)
    },
  }
}

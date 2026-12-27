import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildReactorWellPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const style = String(entity.meta.propStyle ?? 'cooling-turbine')
  const accentColor = entity.color || 0x38bdf8

  const darkSteelMat = new THREE.MeshLambertMaterial({ color: 0x0b121e })
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const hazardMat = new THREE.MeshLambertMaterial({ color: 0xd97706 })
  const glowMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const plasmaRingMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    darkSteelMat,
    frameMat,
    hazardMat,
    glowMat,
    plasmaRingMat,
  ]

  let rotor: THREE.Group | null = null

  if (style === 'cooling-turbine') {
    // Массивная вертикальная охладительная турбина реактора с вращающимися лопастями и светящимся стержнем
    const h = entity.size.y || 5.2
    const r = Math.min(entity.size.x || 3.2, entity.size.z || 3.2) * 0.5

    const baseGeo = new THREE.CylinderGeometry(r * 1.05, r * 1.2, 0.7, 16)
    const base = new THREE.Mesh(baseGeo, darkSteelMat)
    base.position.y = 0.35

    const topGeo = new THREE.CylinderGeometry(r * 1.15, r * 1.0, 0.7, 16)
    const topCap = new THREE.Mesh(topGeo, frameMat)
    topCap.position.y = h - 0.35

    const coreGeo = new THREE.CylinderGeometry(r * 0.32, r * 0.32, h - 1.2, 14)
    const core = new THREE.Mesh(coreGeo, glowMat)
    core.position.y = h * 0.5

    const strutGeo = new THREE.BoxGeometry(0.24, h - 1.0, 0.28)
    const ringGeo = new THREE.TorusGeometry(r * 0.96, 0.08, 8, 24)
    ringGeo.rotateX(Math.PI / 2)

    rotor = new THREE.Group()
    rotor.position.y = h * 0.5
    const bladeGeo = new THREE.BoxGeometry(r * 1.72, h - 1.8, 0.14)
    for (let b = 0; 3 > b; b++) {
      const blade = new THREE.Mesh(bladeGeo, frameMat)
      blade.rotation.y = (b * Math.PI) / 3
      rotor.add(blade)
    }

    disposables.push(baseGeo, topGeo, coreGeo, strutGeo, ringGeo, bladeGeo)

    for (let i = 0; 4 > i; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4
      const strut = new THREE.Mesh(strutGeo, hazardMat)
      strut.position.set(Math.cos(ang) * r * 0.92, h * 0.5, Math.sin(ang) * r * 0.92)
      strut.rotation.y = -ang
      rig.add(strut)
    }

    for (const ry of [1.2, h * 0.5, h - 1.2]) {
      const ring = new THREE.Mesh(ringGeo, plasmaRingMat)
      ring.position.y = ry
      rig.add(ring)
    }

    rig.add(base, topCap, core, rotor)
  } else if (style === 'reactor-pylon') {
    // Энергетический пилон-стабилизатор с кольцами плазмы
    const h = entity.size.y || 4.2

    const plinthGeo = new THREE.BoxGeometry(1.8, 0.5, 1.8)
    const plinth = new THREE.Mesh(plinthGeo, darkSteelMat)
    plinth.position.y = 0.25

    const shaftGeo = new THREE.CylinderGeometry(0.32, 0.42, h - 0.8, 12)
    const shaft = new THREE.Mesh(shaftGeo, frameMat)
    shaft.position.y = h * 0.5

    const crownGeo = new THREE.OctahedronGeometry(0.45, 0)
    const crown = new THREE.Mesh(crownGeo, glowMat)
    crown.position.y = h - 0.1

    rotor = new THREE.Group()
    rotor.position.y = h * 0.55
    const arcGeo = new THREE.TorusGeometry(0.72, 0.05, 8, 22)
    arcGeo.rotateX(Math.PI / 2)
    const r1 = new THREE.Mesh(arcGeo, plasmaRingMat)
    r1.position.y = -0.5
    const r2 = new THREE.Mesh(arcGeo, plasmaRingMat)
    r2.position.y = 0.5
    rotor.add(r1, r2)

    disposables.push(plinthGeo, shaftGeo, crownGeo, arcGeo)
    rig.add(plinth, shaft, crown, rotor)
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
    onFrame: rotor
      ? (_dt, elapsed) => {
          rotor!.rotation.y = elapsed * 2.2
        }
      : undefined,
  }
}

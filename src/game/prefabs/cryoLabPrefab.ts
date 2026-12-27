import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildCryoLabPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const style = String(entity.meta.propStyle ?? 'cryo-pod')
  const iceColor = entity.color || 0x38bdf8

  const darkSteelMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const frostSteelMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const iceMat = new THREE.MeshLambertMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
  })
  const cryoGlowMat = new THREE.MeshBasicMaterial({ color: iceColor })
  const specimenMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.25,
  })
  const glassTubeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    darkSteelMat,
    frostSteelMat,
    iceMat,
    cryoGlowMat,
    specimenMat,
    glassTubeMat,
  ]

  let rotorGroup: THREE.Group | null = null
  let specimenMesh: THREE.Mesh | null = null

  if (style === 'cryo-ceiling') {
    // Криогенный потолок сектора: тёмные плиты, синие магистрали жидкого азота, крио-лампы и ледяные сталактиты
    const len = entity.size.x || 56
    const h = entity.size.y || 7.2
    const w = entity.size.z || 34

    const slabGeo = new THREE.BoxGeometry(len, 0.28, w)
    const slab = new THREE.Mesh(slabGeo, darkSteelMat)
    slab.position.set(0, h, 0)
    rig.add(slab)

    const beamGeo = new THREE.BoxGeometry(0.36, 0.54, w)
    const pipeGeo = new THREE.CylinderGeometry(0.18, 0.18, len - 1, 10)
    pipeGeo.rotateZ(Math.PI / 2)
    const lampGeo = new THREE.BoxGeometry(2.6, 0.14, 0.34)
    const icicleGeo = new THREE.ConeGeometry(0.14, 0.85, 6)
    icicleGeo.rotateX(Math.PI)

    disposables.push(slabGeo, beamGeo, pipeGeo, lampGeo, icicleGeo)

    const step = 6.5
    const count = Math.max(2, Math.floor(len / step))
    const startX = -((count - 1) * step) * 0.5

    for (let i = 0; count > i; i++) {
      const bx = startX + i * step
      const beam = new THREE.Mesh(beamGeo, frostSteelMat)
      beam.position.set(bx, h - 0.35, 0)
      rig.add(beam)

      for (const lz of [-w * 0.24, w * 0.24]) {
        const lamp = new THREE.Mesh(lampGeo, cryoGlowMat)
        lamp.position.set(bx + step * 0.3, h - 0.56, lz)
        rig.add(lamp)
      }

      // Ледяные сталактиты на несущих балках
      for (const iz of [-w * 0.36, -w * 0.1, w * 0.14, w * 0.36]) {
        const icicle = new THREE.Mesh(icicleGeo, iceMat)
        icicle.position.set(bx + (iz > 0 ? 0.25 : -0.25), h - 0.9, iz)
        icicle.scale.setScalar(0.75 + ((i + Math.abs(Math.round(iz))) % 3) * 0.25)
        rig.add(icicle)
      }
    }

    // Синие крио-магистрали жидкого азота вдоль всего потолка
    for (const pz of [-w * 0.32, 0, w * 0.32]) {
      const pipe = new THREE.Mesh(pipeGeo, iceMat)
      pipe.position.set(0, h - 0.52, pz)
      rig.add(pipe)
    }
  } else if (style === 'cryo-pod') {
    // Высокая стеклянная крио-капсула со светящимся жидким азотом и замороженным мутантом внутри
    const h = entity.size.y || 3.4
    const r = Math.min(entity.size.x || 1.6, entity.size.z || 1.6) * 0.5

    const baseGeo = new THREE.CylinderGeometry(r * 1.08, r * 1.18, 0.45, 14)
    const base = new THREE.Mesh(baseGeo, darkSteelMat)
    base.position.y = 0.225

    const capGeo = new THREE.CylinderGeometry(r * 1.15, r * 1.05, 0.45, 14)
    const cap = new THREE.Mesh(capGeo, frostSteelMat)
    cap.position.y = h - 0.225

    const ringGeo = new THREE.TorusGeometry(r * 1.06, 0.055, 8, 20)
    ringGeo.rotateX(Math.PI / 2)
    const ringBot = new THREE.Mesh(ringGeo, cryoGlowMat)
    ringBot.position.y = 0.48
    const ringTop = new THREE.Mesh(ringGeo, cryoGlowMat)
    ringTop.position.y = h - 0.48

    const glassGeo = new THREE.CylinderGeometry(r * 0.92, r * 0.92, h - 0.9, 16, 1, true)
    const glass = new THREE.Mesh(glassGeo, glassTubeMat)
    glass.position.y = h * 0.5

    const specGeo = new THREE.DodecahedronGeometry(r * 0.52, 1)
    specimenMesh = new THREE.Mesh(specGeo, specimenMat)
    specimenMesh.scale.set(0.85, 1.65, 0.85)
    specimenMesh.position.y = h * 0.5

    const strutGeo = new THREE.BoxGeometry(0.12, h - 0.5, 0.14)
    disposables.push(baseGeo, capGeo, ringGeo, glassGeo, specGeo, strutGeo)

    for (let i = 0; 4 > i; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4
      const strut = new THREE.Mesh(strutGeo, darkSteelMat)
      strut.position.set(Math.cos(ang) * r * 0.98, h * 0.5, Math.sin(ang) * r * 0.98)
      strut.rotation.y = -ang
      rig.add(strut)
    }

    rig.add(base, cap, ringBot, ringTop, glass, specimenMesh)
  } else if (style === 'cryo-generator') {
    // Криогенный охладительный узел с вращающимися турбинными кольцами и ледяными кристаллами
    const h = entity.size.y || 3.2

    const plinthGeo = new THREE.BoxGeometry(2.2, 0.5, 2.2)
    const plinth = new THREE.Mesh(plinthGeo, darkSteelMat)
    plinth.position.y = 0.25

    const coreGeo = new THREE.CylinderGeometry(0.42, 0.48, h - 0.7, 14)
    const core = new THREE.Mesh(coreGeo, cryoGlowMat)
    core.position.y = h * 0.5 + 0.1

    const topGeo = new THREE.CylinderGeometry(0.95, 1.1, 0.42, 12)
    const topCap = new THREE.Mesh(topGeo, frostSteelMat)
    topCap.position.y = h - 0.15

    rotorGroup = new THREE.Group()
    rotorGroup.position.y = h * 0.52
    const rotorRingGeo = new THREE.TorusGeometry(0.82, 0.07, 8, 22)
    rotorRingGeo.rotateX(Math.PI / 2)
    const r1 = new THREE.Mesh(rotorRingGeo, iceMat)
    r1.position.y = -0.45
    const r2 = new THREE.Mesh(rotorRingGeo, iceMat)
    r2.position.y = 0.45
    rotorGroup.add(r1, r2)

    const crystalGeo = new THREE.ConeGeometry(0.24, 0.9, 5)
    disposables.push(plinthGeo, coreGeo, topGeo, rotorRingGeo, crystalGeo)

    for (let c = 0; 4 > c; c++) {
      const ang = (c * Math.PI) / 2
      const crystal = new THREE.Mesh(crystalGeo, iceMat)
      crystal.position.set(Math.cos(ang) * 0.92, 0.65, Math.sin(ang) * 0.92)
      crystal.rotation.z = -Math.cos(ang) * 0.35
      crystal.rotation.x = Math.sin(ang) * 0.35
      rig.add(crystal)
    }

    rig.add(plinth, core, topCap, rotorGroup)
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
      rotorGroup || specimenMesh
        ? (_dt, elapsed) => {
            if (rotorGroup) {
              rotorGroup.rotation.y = elapsed * 2.4
            }
            if (specimenMesh) {
              specimenMesh.rotation.y = Math.sin(elapsed * 0.9) * 0.25
              specimenMesh.position.y = (entity.size.y || 3.4) * 0.5 + Math.sin(elapsed * 1.8) * 0.08
            }
          }
        : undefined,
  }
}

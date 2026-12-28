import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildVendingMachinePrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const bodyColor = entity.color || 0xdc2626
  const bodyMat = new THREE.MeshLambertMaterial({ color: bodyColor })
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const glassGlowMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  const keypadGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })

  const canMats = [
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6 }),
    new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
  ]

  const disposables: Array<{ dispose: () => void }> = [
    bodyMat,
    darkMetalMat,
    trimMat,
    glassGlowMat,
    keypadGlowMat,
    ...canMats,
  ]

  const w = entity.size.x || 1.05
  const h = entity.size.y || 2.05
  const d = entity.size.z || 0.85

  // 1. Основной корпус автомата и нижний цоколь
  const cabinetGeo = new THREE.BoxGeometry(w, h, d)
  const cabinet = new THREE.Mesh(cabinetGeo, bodyMat)
  cabinet.position.y = h * 0.5

  const plinthGeo = new THREE.BoxGeometry(w + 0.04, 0.14, d + 0.04)
  const plinth = new THREE.Mesh(plinthGeo, darkMetalMat)
  plinth.position.y = 0.07

  // 2. Светящаяся витрина с рядами банок газировки
  const windowW = w * 0.62
  const windowH = h * 0.56
  const windowX = -w * 0.12
  const windowY = h * 0.58

  const backingGeo = new THREE.BoxGeometry(windowW, windowH, 0.04)
  const backing = new THREE.Mesh(backingGeo, glassGlowMat)
  backing.position.set(windowX, windowY, d * 0.5 + 0.01)

  const shelfGeo = new THREE.BoxGeometry(windowW - 0.04, 0.025, 0.06)
  const canGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.09, 8)

  for (let row = 0; 4 > row; row++) {
    const ry = windowY - windowH * 0.36 + row * (windowH * 0.24)
    const shelf = new THREE.Mesh(shelfGeo, darkMetalMat)
    shelf.position.set(windowX, ry, d * 0.5 + 0.02)
    rig.add(shelf)

    for (let col = 0; 5 > col; col++) {
      const cx = windowX - windowW * 0.36 + col * (windowW * 0.18)
      const can = new THREE.Mesh(canGeo, canMats[(row + col) % canMats.length])
      can.position.set(cx, ry + 0.055, d * 0.5 + 0.035)
      rig.add(can)
    }
  }

  // 3. Панель купюроприёмника/кнопок справа и лоток выдачи банок снизу
  const panelGeo = new THREE.BoxGeometry(w * 0.22, h * 0.44, 0.04)
  const panel = new THREE.Mesh(panelGeo, darkMetalMat)
  panel.position.set(w * 0.32, h * 0.58, d * 0.5 + 0.015)

  const displayGeo = new THREE.BoxGeometry(w * 0.16, 0.12, 0.02)
  const display = new THREE.Mesh(displayGeo, keypadGlowMat)
  display.position.set(w * 0.32, h * 0.7, d * 0.5 + 0.035)

  const chuteGeo = new THREE.BoxGeometry(w * 0.78, 0.24, 0.06)
  const chute = new THREE.Mesh(chuteGeo, trimMat)
  chute.position.set(0, 0.32, d * 0.5 + 0.015)

  rig.add(cabinet, plinth, backing, panel, display, chute)
  disposables.push(cabinetGeo, plinthGeo, backingGeo, shelfGeo, canGeo, panelGeo, displayGeo, chuteGeo)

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
  }
}

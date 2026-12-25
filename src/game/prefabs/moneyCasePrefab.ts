// src/game/prefabs/moneyCasePrefab.ts
import * as THREE from 'three'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

export const buildMoneyCasePrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const caseGroup = new THREE.Group()
  caseGroup.position.y = 0.55
  root.add(caseGroup)

  const leatherMat = new THREE.MeshLambertMaterial({ color: 0x78350f })
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x451a03 })
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  const cashMat = new THREE.MeshBasicMaterial({ color: 0x22c55e })
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  })

  // Основной корпус чемодана
  const bodyGeo = new THREE.BoxGeometry(0.72, 0.46, 0.26)
  const body = new THREE.Mesh(bodyGeo, leatherMat)

  // Кожаные ремни по бокам и золотые замки
  const strapGeo = new THREE.BoxGeometry(0.08, 0.49, 0.29)
  const strapL = new THREE.Mesh(strapGeo, trimMat)
  strapL.position.x = -0.22
  const strapR = new THREE.Mesh(strapGeo, trimMat)
  strapR.position.x = 0.22

  const lockGeo = new THREE.BoxGeometry(0.11, 0.1, 0.31)
  const lockL = new THREE.Mesh(lockGeo, goldMat)
  lockL.position.set(-0.22, 0.04, 0)
  const lockR = new THREE.Mesh(lockGeo, goldMat)
  lockR.position.set(0.22, 0.04, 0)

  // Ручка сверху
  const handleGeo = new THREE.BoxGeometry(0.26, 0.08, 0.08)
  const handle = new THREE.Mesh(handleGeo, trimMat)
  handle.position.y = 0.28

  // Выглядывающие зелёные пачки купюр из щели крышки
  const billGeo = new THREE.BoxGeometry(0.56, 0.04, 0.28)
  const bills = new THREE.Mesh(billGeo, cashMat)
  bills.position.y = 0.12

  // Золотой маркер-кольцо на земле под чемоданом
  const ringGeo = new THREE.RingGeometry(0.52, 0.72, 24)
  ringGeo.rotateX(-Math.PI / 2)
  const ring = new THREE.Mesh(ringGeo, glowMat)
  ring.position.y = 0.02

  caseGroup.add(body, strapL, strapR, lockL, lockR, handle, bills)
  root.add(ring)

  const disposables = [
    leatherMat,
    trimMat,
    goldMat,
    cashMat,
    glowMat,
    bodyGeo,
    strapGeo,
    lockGeo,
    handleGeo,
    billGeo,
    ringGeo,
  ]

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
    onFrame: (dt, elapsed) => {
      caseGroup.rotation.y += dt * 1.8
      caseGroup.position.y = 0.55 + Math.sin(elapsed * 3.5) * 0.09
      const s = 1 + Math.sin(elapsed * 4.0) * 0.12
      ring.scale.set(s, 1, s)
    },
  }
}

// src/game/prefabs/testWallPropsPrefab.ts
import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

/** 1. Гладкий контейнер с ровной металлической обшивкой */
export const buildSmoothContainerPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const w = entity.size.x || 2.4
  const h = entity.size.y || 2.5
  const d = entity.size.z || 4.6

  const bodyGeo = new THREE.BoxGeometry(w, h, d)
  const bodyMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x334155 })
  const body = new THREE.Mesh(bodyGeo, bodyMat)
  body.position.y = h / 2

  const trimGeo = new THREE.BoxGeometry(w + 0.06, 0.14, d + 0.06)
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const topTrim = new THREE.Mesh(trimGeo, trimMat)
  topTrim.position.y = h - 0.07
  const botTrim = new THREE.Mesh(trimGeo, trimMat)
  botTrim.position.y = 0.07

  root.add(body, topTrim, botTrim)

  const disposables = [bodyGeo, bodyMat, trimGeo, trimMat]
  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  return { root, disposeBindings }
}

/** 2. Гофрированный контейнер со сложным рельефом (рёбра жёсткости, штанги замков, угловые фитинги) */
export const buildRibbedContainerPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const w = entity.size.x || 2.4
  const h = entity.size.y || 2.5
  const d = entity.size.z || 4.6

  const baseGeo = new THREE.BoxGeometry(w - 0.16, h, d - 0.16)
  const baseMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x1e293b })
  const base = new THREE.Mesh(baseGeo, baseMat)
  base.position.y = h / 2
  root.add(base)

  const frameMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const ribMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const latchMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b })

  // Вертикальные гофрированные рёбра по бокам
  const ribGeo = new THREE.BoxGeometry(w, h - 0.28, 0.14)
  const ribCount = Math.max(5, Math.floor(d / 0.45))
  for (let i = 0; ribCount > i; i++) {
    const t = ribCount > 1 ? i / (ribCount - 1) - 0.5 : 0
    const rib = new THREE.Mesh(ribGeo, ribMat)
    rib.position.set(0, h / 2, t * (d - 0.45))
    root.add(rib)
  }

  // Горизонтальные силовые балки и торцевые замки
  const beamGeo = new THREE.BoxGeometry(w + 0.06, 0.16, d + 0.06)
  const topBeam = new THREE.Mesh(beamGeo, frameMat)
  topBeam.position.y = h - 0.08
  const midBeam = new THREE.Mesh(beamGeo, frameMat)
  midBeam.position.y = h * 0.5
  const botBeam = new THREE.Mesh(beamGeo, frameMat)
  botBeam.position.y = 0.08

  const rodGeo = new THREE.CylinderGeometry(0.035, 0.035, h - 0.2, 8)
  const rod1 = new THREE.Mesh(rodGeo, latchMat)
  rod1.position.set(-w * 0.25, h / 2, d / 2 - 0.02)
  const rod2 = new THREE.Mesh(rodGeo, latchMat)
  rod2.position.set(w * 0.25, h / 2, d / 2 - 0.02)

  root.add(topBeam, midBeam, botBeam, rod1, rod2)

  const disposables = [baseGeo, baseMat, frameMat, ribMat, latchMat, ribGeo, beamGeo, rodGeo]
  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  return { root, disposeBindings }
}

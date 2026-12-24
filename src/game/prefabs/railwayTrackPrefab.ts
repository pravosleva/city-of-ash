import * as THREE from 'three'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

export const buildRailwayTrackPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const length = entity.size.z || 68
  const gauge = 1.6

  const gravelMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const sleeperMat = new THREE.MeshLambertMaterial({ color: 0x3b1706 })
  const railMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })

  const ballastGeo = new THREE.BoxGeometry(3.6, 0.06, length)
  const ballast = new THREE.Mesh(ballastGeo, gravelMat)
  ballast.position.y = -0.06
  root.add(ballast)

  const railGeo = new THREE.BoxGeometry(0.1, 0.14, length)
  const railL = new THREE.Mesh(railGeo, railMat)
  railL.position.set(-gauge * 0.5, 0.04, 0)
  const railR = new THREE.Mesh(railGeo, railMat)
  railR.position.set(gauge * 0.5, 0.04, 0)
  root.add(railL, railR)

  const sleeperCount = Math.floor(length / 0.85)
  const sleeperGeo = new THREE.BoxGeometry(2.5, 0.08, 0.24)
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount)
  const dummy = new THREE.Object3D()

  for (let i = 0; sleeperCount > i; i++) {
    dummy.position.set(0, -0.02, -length * 0.5 + 0.42 + i * 0.85)
    dummy.updateMatrix()
    sleepers.setMatrixAt(i, dummy.matrix)
  }
  sleepers.instanceMatrix.needsUpdate = true
  root.add(sleepers)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      ballastGeo.dispose()
      railGeo.dispose()
      sleeperGeo.dispose()
      sleepers.dispose()
      gravelMat.dispose()
      sleeperMat.dispose()
      railMat.dispose()
    },
  ]

  return { root, disposeBindings }
}

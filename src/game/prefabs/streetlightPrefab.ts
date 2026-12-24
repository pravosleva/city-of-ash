import { CleanupFn } from '@pravosleva/reactive-engine'
import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildStreetlightPrefab: PrefabBuilder = (entity, engine) => {
  const lampColor = entity.color || 0xffffff // 0x38bdf8
  const isFlickeringLamp = Boolean(entity.meta.flicker)

  const root = new THREE.Group()
  const disposables: Array<{ dispose: () => void }> = []
  const disposeBindings: CleanupFn[] = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  const rotY = Number(entity.meta.rotY ?? 0)
  root.rotation.y = rotY

  const poleMat = new THREE.MeshLambertMaterial({ color: 0x18181b })
  const lampMat = new THREE.MeshBasicMaterial({ color: lampColor })
  const coneMat = new THREE.MeshBasicMaterial({
    color: lampColor, // 0xe2e8f0,
    transparent: true,
    opacity: isFlickeringLamp ? 0.14 : 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  })

  const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8)
  const pole = new THREE.Mesh(poleGeo, poleMat)
  pole.position.y = 2.2

  const armGeo = new THREE.BoxGeometry(1.1, 0.08, 0.08)
  const arm = new THREE.Mesh(armGeo, poleMat)
  arm.position.set(0.45, 4.35, 0)

  const lampGeo = new THREE.BoxGeometry(0.42, 0.1, 0.24)
  const lamp = new THREE.Mesh(lampGeo, lampMat)
  lamp.position.set(0.85, 4.28, 0)

  const coneGeo = new THREE.ConeGeometry(2.1, 4.2, 16, 1, true)
  const cone = new THREE.Mesh(coneGeo, coneMat)
  cone.position.set(0.85, 2.15, 0)

  root.add(pole, arm, lamp, cone)
  disposables.push(poleMat, lampMat, coneMat, poleGeo, armGeo, lampGeo, coneGeo)

  const flicker = Boolean(entity.meta.flicker)
  return {
    root,
    disposeBindings,
    onFrame: flicker
      ? (_dt, elapsed) => {
          const on = Math.sin(elapsed * 19.3) * Math.cos(elapsed * 7.1) > -0.65
          lampMat.color.setHex(on ? 0xffffff : 0x334155)
          cone.visible = on
        }
      : undefined,
  }
}

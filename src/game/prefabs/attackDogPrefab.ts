import * as THREE from 'three'
import { WorldService } from '../../engine/core/WorldService'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

export const buildAttackDogPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const dogGroup = new THREE.Group()
  root.add(dogGroup)

  const furMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x78350f })
  const darkFurMat = new THREE.MeshLambertMaterial({ color: 0x292524 })
  const collarMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
  const fangMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc })

  const disposables: Array<{ dispose: () => void }> = [
    furMat,
    darkFurMat,
    collarMat,
    eyeMat,
    fangMat,
  ]

  // 1. Туловище и шипованный красный ошейник
  const bodyGeo = new THREE.BoxGeometry(0.36, 0.34, 0.72)
  const collarGeo = new THREE.BoxGeometry(0.4, 0.38, 0.1)
  disposables.push(bodyGeo, collarGeo)

  const body = new THREE.Mesh(bodyGeo, furMat)
  body.position.set(0, 0.42, 0)

  const collar = new THREE.Mesh(collarGeo, collarMat)
  collar.position.set(0, 0.44, 0.28)
  dogGroup.add(body, collar)

  // 2. Голова, морда, уши и светящиеся красные глаза
  const headGeo = new THREE.BoxGeometry(0.32, 0.28, 0.32)
  const snoutGeo = new THREE.BoxGeometry(0.2, 0.16, 0.22)
  const earGeo = new THREE.ConeGeometry(0.06, 0.16, 4)
  const eyeGeo = new THREE.BoxGeometry(0.05, 0.05, 0.04)
  const fangGeo = new THREE.BoxGeometry(0.03, 0.07, 0.03)
  disposables.push(headGeo, snoutGeo, earGeo, eyeGeo, fangGeo)

  const head = new THREE.Mesh(headGeo, darkFurMat)
  head.position.set(0, 0.58, 0.42)

  const snout = new THREE.Mesh(snoutGeo, furMat)
  snout.position.set(0, 0.52, 0.62)

  const earL = new THREE.Mesh(earGeo, darkFurMat)
  earL.position.set(-0.1, 0.76, 0.38)
  const earR = new THREE.Mesh(earGeo, darkFurMat)
  earR.position.set(0.1, 0.76, 0.38)

  const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
  eyeL.position.set(-0.08, 0.62, 0.58)
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat)
  eyeR.position.set(0.08, 0.62, 0.58)

  const fangL = new THREE.Mesh(fangGeo, fangMat)
  fangL.position.set(-0.06, 0.44, 0.68)
  const fangR = new THREE.Mesh(fangGeo, fangMat)
  fangR.position.set(0.06, 0.44, 0.68)

  dogGroup.add(head, snout, earL, earR, eyeL, eyeR, fangL, fangR)

  // 3. Четыре лапы и хвост
  const legGeo = new THREE.BoxGeometry(0.1, 0.28, 0.1)
  const tailGeo = new THREE.BoxGeometry(0.07, 0.07, 0.28)
  disposables.push(legGeo, tailGeo)

  const legs: THREE.Mesh[] = []
  for (const [lx, lz] of [
    [-0.12, 0.24],
    [0.12, 0.24],
    [-0.12, -0.24],
    [0.12, -0.24],
  ]) {
    const leg = new THREE.Mesh(legGeo, darkFurMat)
    leg.position.set(lx, 0.14, lz)
    dogGroup.add(leg)
    legs.push(leg)
  }

  const tail = new THREE.Mesh(tailGeo, darkFurMat)
  tail.position.set(0, 0.54, -0.44)
  tail.rotation.x = 0.5
  dogGroup.add(tail)

  let runPhase = 0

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
    onFrame: (dt, elapsed) => {
      if (!entity.isAlive.value) return

      runPhase += dt * 18
      const swing = Math.sin(runPhase) * 0.6
      legs[0].rotation.x = swing
      legs[1].rotation.x = -swing
      legs[2].rotation.x = -swing
      legs[3].rotation.x = swing

      dogGroup.position.y = Math.abs(Math.sin(runPhase)) * 0.08
      tail.rotation.y = Math.sin(elapsed * 14) * 0.45

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (Math.hypot(dx, dz) > 0.1) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - dogGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          dogGroup.rotation.y += diff * Math.min(1, dt * 12)
        }
      }
    },
  }
}

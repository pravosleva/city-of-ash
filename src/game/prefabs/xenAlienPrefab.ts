import * as THREE from 'three'
import { WorldService } from '../../engine/core/WorldService'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

export const buildXenAlienPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const alienType = String(entity.meta.alienType ?? 'headcrab')
  const isHeadcrab = alienType === 'headcrab'

  const primaryMat = new THREE.MeshLambertMaterial({
    color: entity.color || (isHeadcrab ? 0xd97706 : 0x4d7c0f),
    emissive: 0x22c55e,
    emissiveIntensity: 0,
  })
  const clawMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const eyeMat = new THREE.MeshBasicMaterial({ color: isHeadcrab ? 0xef4444 : 0x4ade80 })

  const disposables: Array<{ dispose: () => void }> = [primaryMat, clawMat, eyeMat]
  const limbs: THREE.Object3D[] = []

  if (isHeadcrab) {
    // Быстрый прыгающий Хедкраб (4 суставчатые лапы + округлый панцирь)
    const shellGeo = new THREE.SphereGeometry(0.34, 12, 10)
    shellGeo.scale(1.15, 0.72, 1.25)
    const legGeo = new THREE.BoxGeometry(0.08, 0.34, 0.08)
    const fangGeo = new THREE.ConeGeometry(0.05, 0.16, 5)
    fangGeo.rotateX(Math.PI)
    disposables.push(shellGeo, legGeo, fangGeo)

    const shell = new THREE.Mesh(shellGeo, primaryMat)
    shell.position.y = 0.34
    bodyGroup.add(shell)

    const legCoords = [
      [-0.28, 0.25],
      [0.28, 0.25],
      [-0.3, -0.25],
      [0.3, -0.25],
    ]
    for (const [lx, lz] of legCoords) {
      const leg = new THREE.Mesh(legGeo, clawMat)
      leg.position.set(lx, 0.18, lz)
      leg.rotation.z = lx > 0 ? -0.35 : 0.35
      bodyGroup.add(leg)
      limbs.push(leg)
    }

    const fangL = new THREE.Mesh(fangGeo, clawMat)
    fangL.position.set(-0.1, 0.18, 0.34)
    const fangR = new THREE.Mesh(fangGeo, clawMat)
    fangR.position.set(0.1, 0.18, 0.34)
    bodyGroup.add(fangL, fangR)
  } else {
    // Вортигонт: гуманоид с зелёным глазом на груди и светящимися ладонями
    const legGeo = new THREE.BoxGeometry(0.18, 0.68, 0.22)
    const torsoGeo = new THREE.BoxGeometry(0.54, 0.78, 0.34)
    const armGeo = new THREE.BoxGeometry(0.14, 0.58, 0.14)
    const thirdArmGeo = new THREE.BoxGeometry(0.12, 0.38, 0.12)
    const headGeo = new THREE.BoxGeometry(0.34, 0.32, 0.36)
    const eyeGeo = new THREE.SphereGeometry(0.09, 10, 10)
    const palmOrbGeo = new THREE.SphereGeometry(0.08, 8, 8)
    disposables.push(legGeo, torsoGeo, armGeo, thirdArmGeo, headGeo, eyeGeo, palmOrbGeo)

    const legL = new THREE.Mesh(legGeo, primaryMat)
    legL.position.set(-0.16, 0.34, 0)
    const legR = new THREE.Mesh(legGeo, primaryMat)
    legR.position.set(0.16, 0.34, 0)
    limbs.push(legL, legR)

    const torso = new THREE.Mesh(torsoGeo, primaryMat)
    torso.position.y = 1.02

    const chestEye = new THREE.Mesh(eyeGeo, eyeMat)
    chestEye.position.set(0, 1.12, 0.18)

    const thirdArm = new THREE.Mesh(thirdArmGeo, primaryMat)
    thirdArm.position.set(0, 0.84, 0.22)
    thirdArm.rotation.x = -0.5

    const armL = new THREE.Mesh(armGeo, primaryMat)
    armL.position.set(-0.36, 1.05, 0.18)
    armL.rotation.x = -0.85

    const armR = new THREE.Mesh(armGeo, primaryMat)
    armR.position.set(0.36, 1.05, 0.18)
    armR.rotation.x = -0.85

    const orbL = new THREE.Mesh(palmOrbGeo, eyeMat)
    orbL.position.set(-0.36, 0.85, 0.42)
    const orbR = new THREE.Mesh(palmOrbGeo, eyeMat)
    orbR.position.set(0.36, 0.85, 0.42)

    const head = new THREE.Mesh(headGeo, primaryMat)
    head.position.set(0, 1.54, 0.1)
    const mainEye = new THREE.Mesh(eyeGeo, eyeMat)
    mainEye.position.set(0, 1.55, 0.28)

    bodyGroup.add(legL, legR, torso, chestEye, thirdArm, armL, armR, orbL, orbR, head, mainEye)
  }

  let prevHp = entity.hp.value
  let hitTimer = 0
  const phase = (entity.pos.x + entity.pos.z) * 0.9

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) hitTimer = 0.08
      prevHp = hp
    }),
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
      if (!entity.isAlive.value) return
      if (hitTimer > 0) {
        hitTimer = Math.max(0, hitTimer - dt)
        primaryMat.emissiveIntensity = (hitTimer / 0.08) * 0.85
      } else {
        primaryMat.emissiveIntensity = 0
      }

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (Math.hypot(dx, dz) > 0.1) {
          bodyGroup.rotation.y = Math.atan2(dx, dz)
        }
      }

      if (isHeadcrab) {
        // Прыжки хедкраба
        const hop = Math.abs(Math.sin(elapsed * 9 + phase))
        bodyGroup.position.y = hop * 0.24
        for (let i = 0; limbs.length > i; i++) {
          limbs[i].rotation.x = Math.sin(elapsed * 14 + i) * 0.45
        }
      } else {
        // Шаг вортигонта
        const stride = Math.sin(elapsed * 8 + phase) * 0.42
        if (limbs[0]) limbs[0].rotation.x = stride
        if (limbs[1]) limbs[1].rotation.x = -stride
        bodyGroup.position.y = Math.abs(Math.sin(elapsed * 8 + phase)) * 0.04
      }
    },
  }
}

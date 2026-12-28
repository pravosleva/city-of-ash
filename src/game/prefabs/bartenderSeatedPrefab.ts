import * as THREE from 'three'
import { WorldService } from '~/engine/core/WorldService'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildBartenderSeatedPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const baseRotY = Number(entity.meta.rotY ?? 0)

  const chromeMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x18181b })
  const leatherMat = new THREE.MeshLambertMaterial({ color: 0x450a0a })
  const shirtMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  const vestMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const shoeMat = new THREE.MeshLambertMaterial({ color: 0x090d16 })
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x292524 })

  const disposables: Array<{ dispose: () => void }> = [
    chromeMat,
    darkMetalMat,
    leatherMat,
    shirtMat,
    vestMat,
    pantsMat,
    shoeMat,
    brassMat,
    skinMat,
    hairMat,
  ]

  // 1. Стационарная основа барного кресла (диск на полу, стойка и круглая подножка)
  const basePlateGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.04, 16)
  const stemGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.56, 12)
  const footRingGeo = new THREE.TorusGeometry(0.24, 0.018, 8, 20)
  footRingGeo.rotateX(Math.PI / 2)
  disposables.push(basePlateGeo, stemGeo, footRingGeo)

  const basePlate = new THREE.Mesh(basePlateGeo, darkMetalMat)
  basePlate.position.y = 0.02
  const stem = new THREE.Mesh(stemGeo, chromeMat)
  stem.position.y = 0.3
  const footRing = new THREE.Mesh(footRingGeo, chromeMat)
  footRing.position.y = 0.22
  root.add(basePlate, stem, footRing)

  // 2. Поворотная группа (сиденье кресла + сидящий Маркус)
  const swivelGroup = new THREE.Group()
  swivelGroup.rotation.y = baseRotY
  root.add(swivelGroup)

  // Кожаное сиденье, подлокотники и спинка кресла
  const seatGeo = new THREE.BoxGeometry(0.56, 0.09, 0.52)
  const backrestGeo = new THREE.BoxGeometry(0.54, 0.44, 0.08)
  const armRestGeo = new THREE.BoxGeometry(0.06, 0.22, 0.42)
  disposables.push(seatGeo, backrestGeo, armRestGeo)

  const seat = new THREE.Mesh(seatGeo, leatherMat)
  seat.position.set(0, 0.58, 0.02)
  const backrest = new THREE.Mesh(backrestGeo, leatherMat)
  backrest.position.set(0, 0.84, -0.22)
  backrest.rotation.x = -0.14
  const armRestL = new THREE.Mesh(armRestGeo, darkMetalMat)
  armRestL.position.set(-0.29, 0.72, 0)
  const armRestR = new THREE.Mesh(armRestGeo, darkMetalMat)
  armRestR.position.set(0.29, 0.72, 0)
  swivelGroup.add(seat, backrest, armRestL, armRestR)

  // 3. Сидячие ноги Маркуса (бёдра горизонтально вперёд +Z, голени вниз)
  const thighGeo = new THREE.BoxGeometry(0.18, 0.17, 0.42)
  const shinGeo = new THREE.BoxGeometry(0.16, 0.42, 0.17)
  const bootGeo = new THREE.BoxGeometry(0.18, 0.09, 0.26)
  disposables.push(thighGeo, shinGeo, bootGeo)

  for (const sideX of [-0.14, 0.14]) {
    const thigh = new THREE.Mesh(thighGeo, pantsMat)
    thigh.position.set(sideX, 0.68, 0.2)
    thigh.rotation.y = sideX * 0.18

    const shin = new THREE.Mesh(shinGeo, pantsMat)
    shin.position.set(sideX * 1.15, 0.44, 0.36)

    const boot = new THREE.Mesh(bootGeo, shoeMat)
    boot.position.set(sideX * 1.15, 0.22, 0.4)

    swivelGroup.add(thigh, shin, boot)
  }

  // 4. Торс в белой рубашке, жилетке с галстуком-боло и расслабленные руки
  const upperBody = new THREE.Group()
  upperBody.position.set(0, 0.64, -0.04)
  swivelGroup.add(upperBody)

  const torsoGeo = new THREE.BoxGeometry(0.52, 0.62, 0.3)
  const vestGeo = new THREE.BoxGeometry(0.54, 0.48, 0.32)
  const tieGeo = new THREE.BoxGeometry(0.075, 0.24, 0.04)
  const armUpperGeo = new THREE.BoxGeometry(0.14, 0.32, 0.14)
  const forearmGeo = new THREE.BoxGeometry(0.13, 0.13, 0.32)
  disposables.push(torsoGeo, vestGeo, tieGeo, armUpperGeo, forearmGeo)

  const torso = new THREE.Mesh(torsoGeo, shirtMat)
  torso.position.y = 0.31
  const vest = new THREE.Mesh(vestGeo, vestMat)
  vest.position.y = 0.34
  const tie = new THREE.Mesh(tieGeo, brassMat)
  tie.position.set(0, 0.46, 0.17)

  // Левая рука лежит на подлокотнике
  const leftUpperArm = new THREE.Mesh(armUpperGeo, shirtMat)
  leftUpperArm.position.set(-0.33, 0.4, 0.02)
  leftUpperArm.rotation.z = 0.12
  const leftForearm = new THREE.Mesh(forearmGeo, shirtMat)
  leftForearm.position.set(-0.33, 0.24, 0.16)

  // Правая рука (слегка жестикулирует при разговоре)
  const rightArmPivot = new THREE.Group()
  rightArmPivot.position.set(0.33, 0.52, 0)
  const rightUpperArm = new THREE.Mesh(armUpperGeo, shirtMat)
  rightUpperArm.position.set(0, -0.14, 0.04)
  rightUpperArm.rotation.x = -0.35
  const rightForearm = new THREE.Mesh(forearmGeo, shirtMat)
  rightForearm.position.set(0, -0.26, 0.22)
  rightArmPivot.add(rightUpperArm, rightForearm)

  upperBody.add(torso, vest, tie, leftUpperArm, leftForearm, rightArmPivot)

  // 5. Голова Маркуса (поворачивается к игроку с опережением)
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 0.78, 0.02)

  const headGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32)
  const hairGeo = new THREE.BoxGeometry(0.34, 0.095, 0.34)
  const mustacheGeo = new THREE.BoxGeometry(0.22, 0.05, 0.05)
  const eyeGeo = new THREE.BoxGeometry(0.05, 0.04, 0.04)
  disposables.push(headGeo, hairGeo, mustacheGeo, eyeGeo)

  const head = new THREE.Mesh(headGeo, skinMat)
  const hair = new THREE.Mesh(hairGeo, hairMat)
  hair.position.set(0, 0.16, -0.02)
  const mustache = new THREE.Mesh(mustacheGeo, hairMat)
  mustache.position.set(0, -0.055, 0.17)
  const eyeL = new THREE.Mesh(eyeGeo, pantsMat)
  eyeL.position.set(-0.075, 0.03, 0.165)
  const eyeR = new THREE.Mesh(eyeGeo, pantsMat)
  eyeR.position.set(0.075, 0.03, 0.165)

  headGroup.add(head, hair, mustache, eyeL, eyeR)
  upperBody.add(headGroup)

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
      const player = world.getEntity('player')
      let targetChairYaw = baseRotY
      let isPlayerNear = false

      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        const dist = Math.hypot(dx, dz)
        if (dist > 0.1 && 14 >= dist) {
          targetChairYaw = Math.atan2(dx, dz)
          isPlayerNear = 6.5 >= dist
        }
      }

      // Плавное вращение кресла с Маркусом к игроку
      let diff = targetChairYaw - swivelGroup.rotation.y
      while (diff > Math.PI) diff -= Math.PI * 2
      while (-Math.PI > diff) diff += Math.PI * 2
      swivelGroup.rotation.y += diff * Math.min(1, dt * 5.5)

      // Голова чуть опережает поворот кресла, следя за игроком
      headGroup.rotation.y = Math.max(-0.6, Math.min(0.6, diff * 0.75))
      headGroup.rotation.x = isPlayerNear ? Math.sin(elapsed * 2.4) * 0.05 : 0.04

      // Лёгкое дыхание и приветственный жест правой рукой, когда игрок подходит к стойке
      upperBody.position.y = 0.64 + Math.sin(elapsed * 2.2) * 0.01
      const targetArmPitch = isPlayerNear ? -0.32 + Math.sin(elapsed * 3.2) * 0.08 : 0
      rightArmPivot.rotation.x += (targetArmPitch - rightArmPivot.rotation.x) * Math.min(1, dt * 6)
    },
  }
}

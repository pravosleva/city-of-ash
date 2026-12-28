import * as THREE from 'three'
import { WorldService } from '~/engine/core/WorldService'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

interface BloodParticle {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  size: number
  settled: boolean
  isFountain: boolean
}

export const buildBartenderHeadPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const victimId = typeof entity.meta.victimId === 'string' ? entity.meta.victimId : 'villain-marcus'
  let syncedWithVictim = false
  const syncVictimPos = () => {
    if (syncedWithVictim) return
    const v = world.getEntity(victimId)
    if (v) {
      entity.pos.x = v.pos.x
      entity.pos.y = v.pos.y
      entity.pos.z = v.pos.z
      root.position.set(v.pos.x, v.pos.y, v.pos.z)
      syncedWithVictim = true
    }
  }
  syncVictimPos()

  let dirX = 0.7
  let dirZ = -0.7
  const player = world.getEntity('player')
  if (player) {
    const dx = entity.pos.x - player.pos.x
    const dz = entity.pos.z - player.pos.z
    const len = Math.hypot(dx, dz)
    if (len > 0.05) {
      dirX = dx / len
      dirZ = dz / len
    }
  }
  const perpX = -dirZ
  const perpZ = dirX

  const shirtMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  const vestMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x292524 })
  const bloodMat = new THREE.MeshBasicMaterial({
    color: 0x991b1b,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  })
  const brightBloodMat = new THREE.MeshBasicMaterial({
    color: 0xdc2626,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })

  // 1. Обезглавленный корпус бармена, падающий на спину
  const bodyGroup = new THREE.Group()
  bodyGroup.rotation.y = Math.atan2(dirX, dirZ)
  root.add(bodyGroup)

  const legGeo = new THREE.BoxGeometry(0.2, 0.58, 0.22)
  const leftLeg = new THREE.Mesh(legGeo, pantsMat)
  leftLeg.position.set(-0.16, 0.29, 0)
  const rightLeg = new THREE.Mesh(legGeo, pantsMat)
  rightLeg.position.set(0.16, 0.29, 0)

  const torsoGeo = new THREE.BoxGeometry(0.58, 0.66, 0.34)
  const vestGeo = new THREE.BoxGeometry(0.6, 0.5, 0.36)
  const tieGeo = new THREE.BoxGeometry(0.08, 0.26, 0.04)
  const torso = new THREE.Mesh(torsoGeo, shirtMat)
  torso.position.y = 0.92
  const vest = new THREE.Mesh(vestGeo, vestMat)
  vest.position.y = 0.95
  const tie = new THREE.Mesh(tieGeo, brassMat)
  tie.position.set(0, 1.08, 0.19)

  const armGeo = new THREE.BoxGeometry(0.16, 0.46, 0.16)
  const leftArm = new THREE.Mesh(armGeo, shirtMat)
  leftArm.position.set(-0.38, 0.88, 0.08)
  leftArm.rotation.x = -0.35
  const rightArm = new THREE.Mesh(armGeo, shirtMat)
  rightArm.position.set(0.38, 0.9, 0.18)
  rightArm.rotation.x = -0.85

  const neckGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.08, 10)
  const neck = new THREE.Mesh(neckGeo, brightBloodMat)
  neck.position.set(0, 1.27, 0)

  bodyGroup.add(leftLeg, rightLeg, torso, vest, tie, leftArm, rightArm, neck)

  // 2. Усатая голова бармена, срываемая выстрелом
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.46, 0)
  headGroup.rotation.y = Math.atan2(-dirX, -dirZ)
  root.add(headGroup)

  const headGeo = new THREE.BoxGeometry(0.34, 0.34, 0.34)
  const hairGeo = new THREE.BoxGeometry(0.36, 0.1, 0.36)
  const mustacheGeo = new THREE.BoxGeometry(0.24, 0.055, 0.05)
  const eyeGeo = new THREE.BoxGeometry(0.055, 0.045, 0.04)

  const head = new THREE.Mesh(headGeo, skinMat)
  const hair = new THREE.Mesh(hairGeo, hairMat)
  hair.position.set(0, 0.17, -0.02)
  const mustache = new THREE.Mesh(mustacheGeo, hairMat)
  mustache.position.set(0, -0.06, 0.18)
  const eyeL = new THREE.Mesh(eyeGeo, pantsMat)
  eyeL.position.set(-0.08, 0.03, 0.175)
  const eyeR = new THREE.Mesh(eyeGeo, pantsMat)
  eyeR.position.set(0.08, 0.03, 0.175)

  headGroup.add(head, hair, mustache, eyeL, eyeR)

  // 3. Растекающаяся лужа крови и след головы
  const puddleGeo = new THREE.CircleGeometry(1.0, 20)
  puddleGeo.rotateX(-Math.PI / 2)
  const mainPuddle = new THREE.Mesh(puddleGeo, bloodMat)
  mainPuddle.position.set(dirX * 0.35, 0.025, dirZ * 0.35)
  mainPuddle.scale.set(0.25, 1, 0.25)
  root.add(mainPuddle)

  const maxTrailSegments = 36
  const trailGeo = new THREE.CircleGeometry(0.18, 10)
  trailGeo.rotateX(-Math.PI / 2)
  const trailMesh = new THREE.InstancedMesh(trailGeo, bloodMat, maxTrailSegments)
  trailMesh.frustumCulled = false
  trailMesh.count = 0
  root.add(trailMesh)

  let trailCount = 0
  let lastTrailX = Number.NaN
  let lastTrailZ = Number.NaN

  const exitCount = 26
  const fountainCount = 18
  const totalDrops = exitCount + fountainCount

  const dropGeo = new THREE.SphereGeometry(0.055, 6, 6)
  const dropsMesh = new THREE.InstancedMesh(dropGeo, brightBloodMat, totalDrops)
  dropsMesh.frustumCulled = false
  root.add(dropsMesh)

  const particles: BloodParticle[] = []
  const dummy = new THREE.Object3D()

  for (let i = 0; exitCount > i; i++) {
    const spread = ((i / (exitCount - 1)) - 0.5) * 1.15 + Math.sin(i * 4.7) * 0.18
    const speed = 3.2 + (i % 5) * 0.95
    particles.push({
      x: dirX * 0.18,
      y: 1.44 + (i % 3) * 0.05,
      z: dirZ * 0.18,
      vx: (dirX + perpX * spread) * speed,
      vy: 1.1 + (i % 4) * 0.65,
      vz: (dirZ + perpZ * spread) * speed,
      size: 0.65 + (i % 4) * 0.28,
      settled: false,
      isFountain: false,
    })
  }

  for (let i = 0; fountainCount > i; i++) {
    const angle = (i / fountainCount) * Math.PI * 2
    const radialSpeed = 0.45 + (i % 3) * 0.35
    particles.push({
      x: 0,
      y: 1.26,
      z: 0,
      vx: Math.cos(angle) * radialSpeed + dirX * 0.35,
      vy: 3.6 + (i % 5) * 0.65,
      vz: Math.sin(angle) * radialSpeed + dirZ * 0.35,
      size: 0.55 + (i % 3) * 0.25,
      settled: false,
      isFountain: true,
    })
  }

  const disposables = [
    shirtMat,
    vestMat,
    pantsMat,
    brassMat,
    skinMat,
    hairMat,
    bloodMat,
    brightBloodMat,
    legGeo,
    torsoGeo,
    vestGeo,
    tieGeo,
    armGeo,
    neckGeo,
    headGeo,
    hairGeo,
    mustacheGeo,
    eyeGeo,
    puddleGeo,
    trailGeo,
    trailMesh,
    dropGeo,
    dropsMesh,
  ]

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  let elapsedLocal = 0
  let headVx = (dirX + perpX * 0.2) * 3.8
  let headVz = (dirZ + perpZ * 0.2) * 3.8
  let headVy = 3.2
  let spinX = 7.5
  let spinZ = 4.2
  let headStopped = false
  let bodyFallAngle = 0

  return {
    root,
    disposeBindings,
    onFrame: (dt) => {
      syncVictimPos()
      elapsedLocal += dt

      if (elapsedLocal > 0.14 && Math.PI / 2 > bodyFallAngle) {
        const fallSpeed = 2.2 + bodyFallAngle * 3.8
        bodyFallAngle = Math.min(Math.PI / 2, bodyFallAngle + fallSpeed * dt)
        bodyGroup.rotation.x = -bodyFallAngle
        bodyGroup.position.y = Math.sin(bodyFallAngle) * 0.18
      }

      const puddleGrowth = Math.min(1.35, 0.25 + elapsedLocal * 0.55)
      mainPuddle.scale.set(puddleGrowth, 1, puddleGrowth * 1.25)

      if (!headStopped) {
        headGroup.position.x += headVx * dt
        headGroup.position.z += headVz * dt
        headGroup.position.y += headVy * dt
        headVy -= 15.5 * dt

        headGroup.rotation.x += spinX * dt
        headGroup.rotation.z += spinZ * dt

        if (headGroup.position.y <= 0.19) {
          headGroup.position.y = 0.19

          const distSinceLast = Number.isNaN(lastTrailX)
            ? Infinity
            : Math.hypot(headGroup.position.x - lastTrailX, headGroup.position.z - lastTrailZ)

          if (distSinceLast >= 0.08 && maxTrailSegments > trailCount) {
            const speed = Math.hypot(headVx, headVz)
            const widthFactor = 0.85 + Math.min(0.45, speed * 0.18)
            dummy.position.set(headGroup.position.x, 0.016, headGroup.position.z)
            dummy.rotation.set(0, Math.atan2(headVx, headVz), 0)
            dummy.scale.set(widthFactor, 1, 1.35)
            dummy.updateMatrix()
            trailMesh.setMatrixAt(trailCount, dummy.matrix)
            trailCount++
            trailMesh.count = trailCount
            trailMesh.instanceMatrix.needsUpdate = true

            lastTrailX = headGroup.position.x
            lastTrailZ = headGroup.position.z
          }

          if (Math.abs(headVy) > 2.2) {
            headVy = -headVy * 0.22
            headVx *= 0.82
            headVz *= 0.82
            spinX *= 0.55
            spinZ *= 0.55
          } else {
            headVy = 0
            headVx *= Math.max(0, 1 - dt * 2.1)
            headVz *= Math.max(0, 1 - dt * 2.1)
            spinX *= Math.max(0, 1 - dt * 3.8)
            spinZ *= Math.max(0, 1 - dt * 3.8)
            if (Math.hypot(headVx, headVz) < 0.06) {
              headStopped = true
            }
          }
        }
      }

      for (let i = 0; totalDrops > i; i++) {
        const p = particles[i]
        if (!p.settled) {
          const activeDelay = p.isFountain ? 0.06 : 0
          if (elapsedLocal >= activeDelay) {
            p.x += p.vx * dt
            p.y += p.vy * dt
            p.z += p.vz * dt
            p.vy -= 14.8 * dt

            if (p.y <= 0.02) {
              p.y = 0.02
              p.settled = true
            }
          }
        }

        dummy.position.set(p.x, p.y, p.z)
        if (!p.settled) {
          const speed = Math.hypot(p.vx, p.vy, p.vz)
          const stretch = Math.min(2.4, 1 + speed * 0.22)
          dummy.rotation.set(0, Math.atan2(p.vx, p.vz), 0)
          dummy.scale.set(p.size * 0.75, p.size * 0.75, p.size * stretch)
        } else {
          dummy.rotation.set(0, i * 1.1, 0)
          dummy.scale.set(p.size * 1.9, 0.08, p.size * 1.5)
}
dummy.updateMatrix()
dropsMesh.setMatrixAt(i, dummy.matrix)
}
dropsMesh.instanceMatrix.needsUpdate = true
},
}
}
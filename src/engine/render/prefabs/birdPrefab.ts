import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildBirdPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()

  const bodyMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x292524 })
  const wingMat = new THREE.MeshLambertMaterial({ color: 0x44403c })
  const beakMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })

  const birdGroup = new THREE.Group()
  root.add(birdGroup)

  // 1. Туловище, голова, клюв и хвост (нос направлен вдоль +Z)
  const torsoGeo = new THREE.BoxGeometry(0.16, 0.14, 0.44)
  const headGeo = new THREE.BoxGeometry(0.12, 0.12, 0.14)
  const beakGeo = new THREE.ConeGeometry(0.04, 0.12, 4)
  beakGeo.rotateX(Math.PI / 2)
  const tailGeo = new THREE.BoxGeometry(0.2, 0.03, 0.2)

  const torso = new THREE.Mesh(torsoGeo, bodyMat)
  const head = new THREE.Mesh(headGeo, bodyMat)
  head.position.set(0, 0.04, 0.26)

  const beak = new THREE.Mesh(beakGeo, beakMat)
  beak.position.set(0, 0.03, 0.38)

  const tail = new THREE.Mesh(tailGeo, wingMat)
  tail.position.set(0, 0.02, -0.28)
  tail.rotation.x = 0.18

  birdGroup.add(torso, head, beak, tail)

  // 2. Два подвижных крыла с шарниром у корпуса
  const wingGeo = new THREE.BoxGeometry(0.46, 0.025, 0.22)

  const leftWingPivot = new THREE.Group()
  leftWingPivot.position.set(-0.07, 0.04, 0.02)
  const leftWing = new THREE.Mesh(wingGeo, wingMat)
  leftWing.position.set(-0.23, 0, 0)
  leftWingPivot.add(leftWing)

  const rightWingPivot = new THREE.Group()
  rightWingPivot.position.set(0.07, 0.04, 0.02)
  const rightWing = new THREE.Mesh(wingGeo, wingMat)
  rightWing.position.set(0.23, 0, 0)
  rightWingPivot.add(rightWing)

  birdGroup.add(leftWingPivot, rightWingPivot)

  // Параметры кругового полёта в небе
  const radius = Number(entity.meta.orbitRadius ?? 9)
  const speed = Number(entity.meta.orbitSpeed ?? 0.55)
  const altitude = Number(entity.meta.altitude ?? 7.5)
  const phase = Number(entity.meta.phase ?? 0)
  const flapSpeed = Number(entity.meta.flapSpeed ?? 8.5)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      torsoGeo.dispose()
      headGeo.dispose()
      beakGeo.dispose()
      tailGeo.dispose()
      wingGeo.dispose()
      bodyMat.dispose()
      wingMat.dispose()
      beakMat.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (_dt, elapsed) => {
      const angle = elapsed * speed + phase
      const localX = Math.cos(angle) * radius
      const localZ = Math.sin(angle) * radius
      const bobY = Math.sin(elapsed * 2.2 + phase) * 0.35

      birdGroup.position.set(localX, altitude + bobY, localZ)

      // Направление касательной по окружности
      const tangentX = -Math.sin(angle) * Math.sign(speed || 1)
      const tangentZ = Math.cos(angle) * Math.sign(speed || 1)
      birdGroup.rotation.y = Math.atan2(tangentX, tangentZ)
      // Лёгкий крен крыльев при развороте
      birdGroup.rotation.z = speed >= 0 ? -0.22 : 0.22

      // Периодические взмахи крыльев и планирование
      const flapCycle = Math.sin(elapsed * flapSpeed + phase)
      const isGliding = Math.sin(elapsed * 1.3 + phase) > 0.45
      const wingAngle = isGliding ? 0.08 : flapCycle * 0.52
      leftWingPivot.rotation.z = -wingAngle
      rightWingPivot.rotation.z = wingAngle
    },
  }
}

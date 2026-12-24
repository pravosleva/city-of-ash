import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildHovercarPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const hullColor = entity.color || 0xf43f5e

  const hullMat = new THREE.MeshLambertMaterial({ color: hullColor })
  const cabinMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
  const thrusterMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.75,
  })

  const carGroup = new THREE.Group()
  root.add(carGroup)

  // 1. Обтекаемый корпус и кабина
  const bodyGeo = new THREE.BoxGeometry(1.45, 0.44, 3.2)
  const body = new THREE.Mesh(bodyGeo, hullMat)

  const cabinGeo = new THREE.BoxGeometry(1.12, 0.34, 1.55)
  const cabin = new THREE.Mesh(cabinGeo, cabinMat)
  cabin.position.set(0, 0.34, -0.1)

  // 2. Передние фары и задние габариты (нос направлен вдоль +Z)
  const lightGeo = new THREE.BoxGeometry(0.32, 0.1, 0.08)
  const headL = new THREE.Mesh(lightGeo, headlightMat)
  headL.position.set(-0.46, 0.02, 1.61)
  const headR = new THREE.Mesh(lightGeo, headlightMat)
  headR.position.set(0.46, 0.02, 1.61)

  const tailL = new THREE.Mesh(lightGeo, taillightMat)
  tailL.position.set(-0.46, 0.04, -1.61)
  const tailR = new THREE.Mesh(lightGeo, taillightMat)
  tailR.position.set(0.46, 0.04, -1.61)

  // 3. Четыре антигравитационных диска снизу
  const padGeo = new THREE.CylinderGeometry(0.26, 0.32, 0.08, 12)
  const pads: THREE.Mesh[] = []
  for (const [px, pz] of [
    [-0.62, 1.0],
    [0.62, 1.0],
    [-0.62, -1.0],
    [0.62, -1.0],
  ]) {
    const pad = new THREE.Mesh(padGeo, thrusterMat)
    pad.position.set(px, -0.24, pz)
    carGroup.add(pad)
    pads.push(pad)
  }

  carGroup.add(body, cabin, headL, headR, tailL, tailR)

  // Параметры маршрута патрулирования в воздухе
  const axis = entity.meta.axis === 'x' ? 'x' : 'z'
  const span = Number(entity.meta.span ?? 22)
  const speed = Number(entity.meta.speed ?? 9)
  const altitude = Number(entity.meta.altitude ?? 7.5)
  const phase = Number(entity.meta.phase ?? 0)

  const baseX = entity.pos.x
  const baseZ = entity.pos.z
  let cursor = phase

  carGroup.position.y = altitude

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      bodyGeo.dispose()
      cabinGeo.dispose()
      lightGeo.dispose()
      padGeo.dispose()
      hullMat.dispose()
      cabinMat.dispose()
      headlightMat.dispose()
      taillightMat.dispose()
      thrusterMat.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      cursor += dt * speed
      const halfSpan = Math.max(2, span)
      const period = halfSpan * 2
      // Плавное движение туда-обратно по трассе проспекта с разворотом на концах
      const raw = ((cursor % period) + period) % period
      const dir = raw < halfSpan ? 1 : -1
      const offset = dir === 1 ? -halfSpan * 0.5 + raw : halfSpan * 0.5 - (raw - halfSpan)

      if (axis === 'z') {
        carGroup.position.set(0, altitude + Math.sin(elapsed * 4 + phase) * 0.16, offset)
        carGroup.rotation.y = dir === 1 ? 0 : Math.PI
      } else {
        carGroup.position.set(offset, altitude + Math.sin(elapsed * 4 + phase) * 0.16, 0)
        carGroup.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2
      }
    },
  }
}

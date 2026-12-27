import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildElectricalBreakerPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const cabinetMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const doorMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const conduitMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const hazardMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  const statusMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })

  const disposables: Array<{ dispose: () => void }> = [
    cabinetMat,
    doorMat,
    conduitMat,
    hazardMat,
    statusMat,
  ]

  // Опорная стойка + металлический распределительный щит
  const postGeo = new THREE.BoxGeometry(0.22, 1.9, 0.22)
  const post = new THREE.Mesh(postGeo, conduitMat)
  post.position.set(0, 0.95, -0.18)

  const boxGeo = new THREE.BoxGeometry(0.95, 1.25, 0.42)
  const box = new THREE.Mesh(boxGeo, cabinetMat)
  box.position.set(0, 1.25, 0)

  const doorGeo = new THREE.BoxGeometry(0.86, 1.14, 0.06)
  const door = new THREE.Mesh(doorGeo, doorMat)
  door.position.set(0, 1.25, 0.22)

  // Входящие и исходящие силовые кабели
  const pipeGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.95, 8)
  const pipeL = new THREE.Mesh(pipeGeo, conduitMat)
  pipeL.position.set(-0.28, 0.98, -0.06)
  const pipeR = new THREE.Mesh(pipeGeo, conduitMat)
  pipeR.position.set(0.28, 0.98, -0.06)

  // Знак высокого напряжения (жёлтый треугольник) и индикатор питания
  const warnGeo = new THREE.ConeGeometry(0.18, 0.3, 3)
  const warn = new THREE.Mesh(warnGeo, hazardMat)
  warn.position.set(0, 1.32, 0.26)

  const lampGeo = new THREE.SphereGeometry(0.075, 10, 10)
  const lamp = new THREE.Mesh(lampGeo, statusMat)
  lamp.position.set(0.26, 1.66, 0.26)

  // Рычаг рубильника сбоку щита
  const leverPivot = new THREE.Group()
  leverPivot.position.set(0.5, 1.25, 0.05)
  const leverArmGeo = new THREE.BoxGeometry(0.08, 0.38, 0.08)
  leverArmGeo.translate(0, 0.16, 0)
  const leverArm = new THREE.Mesh(leverArmGeo, hazardMat)
  leverPivot.add(leverArm)

  disposables.push(postGeo, boxGeo, doorGeo, pipeGeo, warnGeo, lampGeo, leverArmGeo)
  rig.add(post, box, door, pipeL, pipeR, warn, lamp, leverPivot)

  const disposeBindings = [
    engine.effect(() => {
      const isHacked = entity.state.value === 'hacked'
      statusMat.color.setHex(isHacked ? 0x10b981 : 0xef4444)
      leverPivot.rotation.x = isHacked ? 1.15 : -0.35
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
  }
}

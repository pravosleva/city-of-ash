import * as THREE from 'three'
import type { CleanupFn, ReactiveEngine } from '@pravosleva/reactive-engine'
import type { ReactiveEntity } from '../../core/WorldService'

export interface HpBarHandle {
  group: THREE.Group
  dispose: CleanupFn
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape()
  const x = -width / 2
  const y = -height / 2
  const r = Math.min(radius, width / 2, height / 2)

  shape.moveTo(x + r, y)
  shape.lineTo(x + width - r, y)
  shape.quadraticCurveTo(x + width, y, x + width, y + r)
  shape.lineTo(x + width, y + height - r)
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  shape.lineTo(x + r, y + height)
  shape.quadraticCurveTo(x, y + height, x, y + height - r)
  shape.lineTo(x, y + r)
  shape.quadraticCurveTo(x, y, x + r, y)

  return shape
}

export function createEntityHpBar(
  entity: ReactiveEntity,
  engine: ReactiveEngine,
  options?: { width?: number; height?: number; yOffset?: number }
): HpBarHandle {
  const width = options?.width ?? 0.85
  const height = options?.height ?? 0.11
  const radius = height * 0.45
  const yOffset = options?.yOffset ?? entity.size.y + 0.45

  const group = new THREE.Group()
  group.position.set(0, yOffset, 0)
  // Лёгкий наклон к камере, чтобы шкала читалась под углом 55°
  group.rotation.x = -0.55

  // 1. Внешняя белая скруглённая рамка
  const borderPad = 0.035
  const borderGeo = new THREE.ShapeGeometry(
    createRoundedRectShape(width + borderPad, height + borderPad, radius + borderPad * 0.5)
  )
  const borderMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  })
  const borderMesh = new THREE.Mesh(borderGeo, borderMat)

  // 2. Тёмная скруглённая подложка
  const bgGeo = new THREE.ShapeGeometry(createRoundedRectShape(width, height, radius))
  const bgMat = new THREE.MeshBasicMaterial({
    color: 0x0f172a,
    side: THREE.DoubleSide,
  })
  const bgMesh = new THREE.Mesh(bgGeo, bgMat)
  bgMesh.position.z = 0.005

  // 3. Внутренняя цветная шкала HP (привязана к левому краю)
  const innerW = width - 0.03
  const innerH = height - 0.03
  const fillGeo = new THREE.ShapeGeometry(
    createRoundedRectShape(innerW, innerH, Math.max(0.01, radius - 0.015))
  )
  const fillMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    side: THREE.DoubleSide,
  })
  const fillMesh = new THREE.Mesh(fillGeo, fillMat)
  fillMesh.position.z = 0.01

  group.add(borderMesh, bgMesh, fillMesh)

  const disposeEffect = engine.effect(() => {
    const alive = entity.isAlive.value && entity.isActive.value
    group.visible = alive

    const ratio = Math.max(0, Math.min(1, entity.hp.value / entity.maxHp))
    fillMesh.scale.x = Math.max(0.001, ratio)
    fillMesh.position.x = -(innerW * (1 - ratio)) * 0.5

    // if (ratio > 0.5) {
    //   fillMat.color.setHex(entity.kind === 'player' ? 0x22c55e : 0xef4444)
    // } else if (ratio > 0.25) {
    //   fillMat.color.setHex(0xf59e0b)
    // } else {
    //   fillMat.color.setHex(0xdc2626)
    // }
    if (entity.kind === 'enemy')
      fillMat.color.setHex(ratio > 0.25 ? 0xef4444 : 0xb91c1c)
    else if (ratio > 0.5)
      fillMat.color.setHex(0x22c55e) // зелёный для игрока
    else if (ratio > 0.25)
      fillMat.color.setHex(0xf59e0b) // жёлтый при среднем HP
    else
      fillMat.color.setHex(0xdc2626) // красный при критическом HP
  })

  return {
    group,
    dispose: () => {
      disposeEffect()
      borderGeo.dispose()
      borderMat.dispose()
      bgGeo.dispose()
      bgMat.dispose()
      fillGeo.dispose()
      fillMat.dispose()
    },
  }
}

import * as THREE from 'three'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

export const buildTowerCranePrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const craneColor = entity.color || 0xf59e0b

  const yellowMat = new THREE.MeshLambertMaterial({ color: craneColor })
  const darkSteelMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const concreteMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const cabinGlassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
  const containerMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 })

  const disposables: Array<{ dispose: () => void }> = [
    yellowMat,
    darkSteelMat,
    concreteMat,
    cabinGlassMat,
    beaconMat,
    containerMat,
  ]

  const mastHeight = Number(entity.meta.mastHeight ?? 22)
  const jibLength = Number(entity.meta.jibLength ?? 15)

  // 1. Тяжёлый бетонный фундамент-противовес
  const baseGeo = new THREE.BoxGeometry(3.2, 0.7, 3.2)
  const base = new THREE.Mesh(baseGeo, concreteMat)
  base.position.y = 0.35
  root.add(base)
  disposables.push(baseGeo)

  // 2. Вертикальная решётчатая мачта крана (4 угловые стойки + диагональные перемычки)
  const mastGroup = new THREE.Group()
  root.add(mastGroup)

  const cornerGeo = new THREE.BoxGeometry(0.18, mastHeight, 0.18)
  disposables.push(cornerGeo)
  for (const [cx, cz] of [
    [-0.55, -0.55],
    [0.55, -0.55],
    [-0.55, 0.55],
    [0.55, 0.55],
  ]) {
    const post = new THREE.Mesh(cornerGeo, yellowMat)
    post.position.set(cx, mastHeight * 0.5 + 0.5, cz)
    mastGroup.add(post)
  }

  const braceGeo = new THREE.BoxGeometry(1.24, 0.12, 1.24)
  disposables.push(braceGeo)
  const ringSteps = Math.floor(mastHeight / 2.2)
  for (let i = 1; ringSteps >= i; i++) {
    const brace = new THREE.Mesh(braceGeo, darkSteelMat)
    brace.position.y = i * 2.2
    mastGroup.add(brace)
  }

  // 3. Поворотная башня: кабина крановщика, оголовок, стрела и противовес
  const slewingGroup = new THREE.Group()
  slewingGroup.position.y = mastHeight + 0.6
  slewingGroup.rotation.y = Number(entity.meta.rotY ?? 0.5)
  root.add(slewingGroup)

  // Кабина оператора
  const cabinGeo = new THREE.BoxGeometry(1.15, 1.35, 1.45)
  const glassGeo = new THREE.BoxGeometry(1.05, 0.75, 0.12)
  const cabin = new THREE.Mesh(cabinGeo, darkSteelMat)
  cabin.position.set(0.85, 0.4, 0.6)
  const glass = new THREE.Mesh(glassGeo, cabinGlassMat)
  glass.position.set(0.85, 0.52, 1.32)
  slewingGroup.add(cabin, glass)
  disposables.push(cabinGeo, glassGeo)

  // Оголовок крана и красный маячок
  const apexGeo = new THREE.ConeGeometry(0.85, 2.8, 4)
  const apex = new THREE.Mesh(apexGeo, yellowMat)
  apex.position.y = 2.1
  apex.rotation.y = Math.PI / 4

  const beaconGeo = new THREE.SphereGeometry(0.18, 8, 8)
  const beacon = new THREE.Mesh(beaconGeo, beaconMat)
  beacon.position.y = 3.6
  slewingGroup.add(apex, beacon)
  disposables.push(apexGeo, beaconGeo)

  // Основная стрела (вдоль +Z) и контрстрела с бетонными блоками (вдоль -Z)
  const jibGeo = new THREE.BoxGeometry(0.75, 0.75, jibLength)
  const jib = new THREE.Mesh(jibGeo, yellowMat)
  jib.position.set(0, 1.15, jibLength * 0.5 - 0.5)

  const counterJibGeo = new THREE.BoxGeometry(0.75, 0.65, 5.5)
  const counterJib = new THREE.Mesh(counterJibGeo, yellowMat)
  counterJib.position.set(0, 1.15, -2.8)

  const weightGeo = new THREE.BoxGeometry(1.35, 1.1, 1.6)
  const weight = new THREE.Mesh(weightGeo, concreteMat)
  weight.position.set(0, 0.9, -4.6)

  slewingGroup.add(jib, counterJib, weight)
  disposables.push(jibGeo, counterJibGeo, weightGeo)

  // 4. Подвижная грузовая тележка, трос и подвешенный строительный контейнер
  const trolleyGroup = new THREE.Group()
  trolleyGroup.position.set(0, 0.72, jibLength * 0.55)
  slewingGroup.add(trolleyGroup)

  const trolleyGeo = new THREE.BoxGeometry(0.95, 0.25, 1.1)
  const cableGeo = new THREE.CylinderGeometry(0.03, 0.03, 7.5, 6)
  const loadGeo = new THREE.BoxGeometry(1.6, 1.35, 2.8)
  disposables.push(trolleyGeo, cableGeo, loadGeo)

  const trolley = new THREE.Mesh(trolleyGeo, darkSteelMat)
  const cable = new THREE.Mesh(cableGeo, darkSteelMat)
  cable.position.y = -3.75

  const cargo = new THREE.Mesh(loadGeo, containerMat)
  cargo.position.y = -7.8
  trolleyGroup.add(trolley, cable, cargo)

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
    onFrame: (_dt, elapsed) => {
      // Плавное покачивание стрелы крана и движение тележки с грузом
      slewingGroup.rotation.y += Math.sin(elapsed * 0.35) * 0.0018
      trolleyGroup.position.z = jibLength * 0.52 + Math.sin(elapsed * 0.55) * (jibLength * 0.22)
      cargo.rotation.y = Math.sin(elapsed * 0.9) * 0.08
      beacon.visible = Math.sin(elapsed * 4.5) > 0
    },
  }
}

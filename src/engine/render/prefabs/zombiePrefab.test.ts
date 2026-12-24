import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../../core/WorldService'
import { buildZombiePrefab } from '../../../game/prefabs/zombiePrefab'

describe('buildZombiePrefab (Зомби)', () => {
  it('спавнит лужи крови в мировых координатах сцены (не двигаются за зомби и не исчезают после гибели)', () => {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)
    const scene = new THREE.Scene()

    const zombie = world.spawn({
      id: 'zombie-test-1',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: -5, y: 0, z: 10 },
      hp: 80,
    })

    const built = buildZombiePrefab(zombie, engine)
    built.root.position.set(zombie.pos.x, zombie.pos.y, zombie.pos.z)
    scene.add(built.root)

    // 1. Наносим урон и дожидаемся приземления всех 5 капель (~1.2 сек)
    world.damage('zombie-test-1', 25)
    for (let i = 0; 30 > i; i++) {
      built.onFrame?.(0.04, i * 0.04)
    }

    const scenePuddles = scene.children.filter(
      (child): child is THREE.Mesh =>
        child instanceof THREE.Mesh && child.geometry instanceof THREE.CircleGeometry && child.visible
    )
    expect(scenePuddles.length).toBe(5)

    const puddle = scenePuddles[0]!
    const originX = puddle.position.x
    const originZ = puddle.position.z

    // 2. Перемещаем зомби — лужи на асфальте остаются в прежних мировых координатах
    built.root.position.set(12, 0, -4)
    built.onFrame?.(0.04, 1.0)
    expect(puddle.position.x).toBe(originX)
    expect(puddle.position.z).toBe(originZ)

    // 3. Добиваем зомби и прокручиваем физику гибели (капли + скольжение головы)
    world.damage('zombie-test-1', 55)
    for (let i = 0; 35 > i; i++) {
      built.onFrame?.(0.04, 1.1 + i * 0.04)
    }

    const puddlesAfterDeath = scene.children.filter(
      (child): child is THREE.Mesh =>
        child instanceof THREE.Mesh && child.geometry instanceof THREE.CircleGeometry && child.visible
    )
    expect(puddlesAfterDeath.length).toBeGreaterThanOrEqual(17)

    // 4. Очистка при завершении/перезапуске миссии удаляет лужицы со сцены
    for (const dispose of built.disposeBindings) {
      dispose()
    }
    const remainingPuddles = scene.children.filter(
      (child): child is THREE.Mesh =>
        child instanceof THREE.Mesh && child.geometry instanceof THREE.CircleGeometry
    )
    expect(remainingPuddles.length).toBe(0)
  })
})

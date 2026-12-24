import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '~/engine/core/WorldService'
import { buildAshNursePrefab } from './ashNursePrefab'

describe('buildAshNursePrefab (Медсестра)', () => {
  it('оставляет лужицы крови в мировых координатах сцены (они не едут за бегущей медсестрой и сохраняются до конца раунда)', () => {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)
    const scene = new THREE.Scene()

    const nurse = world.spawn({
      id: 'ash-nurse-test-1',
      kind: 'enemy',
      prefab: 'ash-nurse',
      position: { x: 4, y: 0, z: 6 },
      hp: 100,
    })

    const built = buildAshNursePrefab(nurse, engine)
    built.root.position.set(nurse.pos.x, nurse.pos.y, nurse.pos.z)
    scene.add(built.root)

    // 1. Наносим несмертельный урон — вылетают 5 капель (~1.2 сек до падения всех капель)
    world.damage('ash-nurse-test-1', 35)

    // Прокручиваем симуляцию полёта капель до падения на пол (~0.8 сек)
    for (let i = 0; 30 > i; i++) {
      built.onFrame?.(0.04, i * 0.04)
    }

    // Лужицы должны прикрепиться непосредственно к scene (а не к built.root)
    const scenePuddles = scene.children.filter(
      (child): child is THREE.Mesh =>
        child instanceof THREE.Mesh && child.geometry instanceof THREE.CircleGeometry && child.visible
    )
    expect(scenePuddles.length).toBe(5)

    // Фиксируем мировые координаты первой лужицы
    const firstPuddle = scenePuddles[0]!
    const savedX = firstPuddle.position.x
    const savedZ = firstPuddle.position.z

    // 2. Медсестра убегает в другую точку карты — лужицы остаются на старом месте!
    built.root.position.set(18, 0, -12)
    built.onFrame?.(0.04, 1.0)
    expect(firstPuddle.position.x).toBe(savedX)
    expect(firstPuddle.position.z).toBe(savedZ)

    // 3. Добиваем медсестру (ещё 14 капель -> суммарно 19 лужиц без перезаписи благодаря PUDDLE_POOL = 24)
    world.damage('ash-nurse-test-1', 65)
    for (let i = 0; 35 > i; i++) {
      built.onFrame?.(0.04, 1.3 + i * 0.04)
    }

    const totalPuddlesAfterDeath = scene.children.filter(
      (child): child is THREE.Mesh =>
        child instanceof THREE.Mesh && child.geometry instanceof THREE.CircleGeometry && child.visible
    )
    expect(totalPuddlesAfterDeath.length).toBe(19)

    // 4. При очистке уровня (disposeBindings) все лужицы удаляются со сцены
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

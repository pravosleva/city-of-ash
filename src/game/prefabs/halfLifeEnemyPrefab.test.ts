import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../../engine/core/WorldService'
import { buildHalfLifeEnemyPrefab } from './halfLifeEnemyPrefab'

describe('buildHalfLifeEnemyPrefab (Хаундай)', () => {
  it('создаёт модель Хаундая, приседает при зарядке волны и оставляет лужицы на полу до конца миссии', () => {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)
    const scene = new THREE.Scene()

    const houndeye = world.spawn({
      id: 'houndeye-visual-1',
      kind: 'enemy',
      prefab: 'hl-enemy',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
      meta: {
        enemyStyle: 'houndeye',
        sonicAttack: true,
      },
    })

    const built = buildHalfLifeEnemyPrefab(houndeye, engine)
    scene.add(built.root)

    const bodyGroup = built.root.children[0] as THREE.Group
    expect(bodyGroup).toBeInstanceOf(THREE.Group)

    const splashMeshes = built.root.children.filter(
      (child): child is THREE.Mesh =>
        child instanceof THREE.Mesh && child.geometry instanceof THREE.SphereGeometry
    )
    expect(splashMeshes.length).toBe(14)

    // 1. Проверяем анимацию приседания при зарядке звуковой волны
    houndeye.meta.sonicCharge = 0.8
    built.onFrame?.(0.016, 1.0)
    expect(bodyGroup.position.y).toBeLessThan(0)

    // 2. Наносим урон — появляются брызги (5 капель) и лужица на полу сцены
    world.damage('houndeye-visual-1', 30)
    expect(splashMeshes.filter((m) => m.visible).length).toBe(5)

    // 3. Добиваем Хаундая — корпус скрывается, но root виден, пока летит всплеск из 14 капель
    world.damage('houndeye-visual-1', 70)
    expect(houndeye.isAlive.value).toBe(false)
    expect(bodyGroup.visible).toBe(false)
    expect(splashMeshes.filter((m) => m.visible).length).toBe(14)

    built.onFrame?.(0.05, 1.1)
    expect(built.root.visible).toBe(true)

    // 4. Через 0.7 сек капли упали на пол: root скрывается, а лужицы на сцене остаются до конца раунда
    built.onFrame?.(0.7, 1.8)
    expect(built.root.visible).toBe(false)

    const puddlesOnFloor = scene.children.filter(
      (child): child is THREE.Mesh =>
        child instanceof THREE.Mesh && child.geometry instanceof THREE.CircleGeometry && child.visible
    )
    expect(puddlesOnFloor.length).toBeGreaterThan(0)

    // 5. При очистке мира (disposeBindings) лужицы удаляются со сцены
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

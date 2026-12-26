import { describe, it, expect, beforeEach } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from './WorldService'

describe('WorldService', () => {
  let engine: ReactiveEngine
  let world: WorldService

  beforeEach(() => {
    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
  })

  it('должен спавнить и удалять сущности с обновлением реактивного списка entityIds', () => {
    expect(world.entityIds.value).toEqual([])

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 1, z: 0 },
      hp: 100,
    })

    expect(world.entityIds.value).toEqual(['player'])
    expect(world.getEntity('player')).toBe(player)
    expect(player.isAlive.value).toBe(true)

    world.despawn('player')
    expect(world.entityIds.value).toEqual([])
    expect(world.getEntity('player')).toBeUndefined()
  })

  it('должен атомарно обновлять hp, isAlive и state при получении смертельного урона', () => {
    const drone = world.spawn({
      id: 'drone-1',
      kind: 'enemy',
      position: { x: 5, y: 2, z: -3 },
      hp: 50,
    })

    const snapshots: Array<{ hp: number; alive: boolean; state: string }> = []
    engine.effect(() => {
      snapshots.push({
        hp: drone.hp.value,
        alive: drone.isAlive.value,
        state: drone.state.value,
      })
    })

    // Наносим 20 урона — объект ещё жив
    world.damage('drone-1', 20)
    expect(drone.hp.value).toBe(30)
    expect(drone.isAlive.value).toBe(true)

    // Наносим 40 урона (сверх остатка) — hp не уходит в минус, срабатывает один батч смерти
    world.damage('drone-1', 40)
    expect(drone.hp.value).toBe(0)
    expect(drone.isAlive.value).toBe(false)
    expect(drone.state.value).toBe('dead')

    // Проверяем, что не было промежуточных «глитчей» (hp: 0 при isAlive: true)
    expect(snapshots).toEqual([
      { hp: 50, alive: true, state: 'idle' },
      { hp: 30, alive: true, state: 'idle' },
      { hp: 0, alive: false, state: 'dead' },
    ])

    // Повторный урон по мёртвой сущности игнорируется
    world.damage('drone-1', 10)
    expect(snapshots).toHaveLength(3)
  })

  it('должен лениво создавать и переиспользовать типизированные флаги сценария', () => {
    const alarmA = world.flag('alarmRaised', false)
    const alarmB = world.flag('alarmRaised', true)

    expect(alarmA).toBe(alarmB)
    expect(alarmA.value).toBe(false)

    alarmA.value = true
    expect(alarmB.value).toBe(true)
  })

  it('должен корректно вычислять высоту пола (elevation) для многоуровневых WalkableZone', () => {
    world.setBounds({
      width: 40,
      depth: 40,
      walkableZones: [
        { id: 'upper-bridge', x: -10, z: 0, width: 10, depth: 10, elevation: 1.5 },
        { id: 'main-ground', x: 0, z: 0, width: 12, depth: 10, elevation: 0 },
        { id: 'sunken-tracks', x: 10, z: 0, width: 10, depth: 10, elevation: -0.8 },
      ],
    })

    // Внутри каждой зоны возвращается её elevation
    expect(world.getElevationAt(-12, 0)).toBe(1.5)
    expect(world.getElevationAt(0, 0)).toBe(0)
    expect(world.getElevationAt(12, 0)).toBe(-0.8)

    // На стыке зон (X = -5, перекрытие upper-bridge 1.5 и main-ground 0) приоритет у более высокой
    expect(world.getElevationAt(-5, 0)).toBe(1.5)

    // На стыке main-ground (0) и sunken-tracks (-0.8) при X = 5 игрок ещё на краю платформы (0)
    expect(world.getElevationAt(5, 0)).toBe(0)

    // За пределами всех зон возвращается 0
    expect(world.getElevationAt(30, 30)).toBe(0)
  })

})

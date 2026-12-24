import { describe, it, expect } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from './WorldService'

describe('Регрессия Issue #4: безопасное уничтожение сигналов сущностей в игровом графе', () => {
  it('уничтожение сигнала врага (.destroy()) не разрывает остальные зависимости HUD/computed и не портит LinkPool', () => {
    const engine = new ReactiveEngine()
    const enemyHp = engine.signal(100)
    const playerScore = engine.signal(500)
    const bonusMultiplier = engine.computed(() => playerScore.value * 2)

    let trackEnemy = true
    const hudSummary = engine.computed(
      () => (trackEnemy ? enemyHp.value : 0) + bonusMultiplier.value
    )

    expect(hudSummary.value).toBe(1100)

    // Враг уничтожен, его сигнал очищается через .destroy()
    trackEnemy = false
    enemyHp.destroy()

    // Живая зависимость playerScore -> bonusMultiplier -> hudSummary обязана продолжать работать
    playerScore.value = 750
    expect(hudSummary.value).toBe(1500)

    // Изолированный второй экземпляр движка (например, превью в редакторе) не затронут через общий LinkPool
    const previewEngine = new ReactiveEngine()
    const previewHp = previewEngine.signal(50)
    const observed: number[] = []
    previewEngine.effect(() => {
      observed.push(previewHp.value)
    })

    previewHp.value = 25
    expect(observed).toEqual([50, 25])
  })

  it('остановка эффектов после .destroy() сигнала не вызывает бесконечный цикл при создании новых подписок', () => {
    const engine = new ReactiveEngine()
    const tempSignal = engine.signal(1)
    const sharedSignal = engine.signal(10)

    let active = true
    const stop1 = engine.effect(() => {
      if (active) void tempSignal.value
      void sharedSignal.value
    })
    const stop2 = engine.effect(() => {
      if (active) void tempSignal.value
      void sharedSignal.value
    })

    active = false
    tempSignal.destroy()
    stop1()
    stop2()

    const nextEngine = new ReactiveEngine()
    const s = nextEngine.signal(1)
    const logA: number[] = []
    const logB: number[] = []

    nextEngine.effect(() => {
      logA.push(s.value)
    })
    nextEngine.effect(() => {
      logB.push(s.value)
    })

    s.value = 2

    expect(logA).toEqual([1, 2])
    expect(logB).toEqual([1, 2])
  })

  it('world.despawn() освобождает реактивные сигналы удалённой сущности без влияния на живых участников боя', () => {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
    })

    const enemyA = world.spawn({
      id: 'enemy-a',
      kind: 'enemy',
      position: { x: 4, y: 0, z: 4 },
      hp: 60,
    })

    const enemyB = world.spawn({
      id: 'enemy-b',
      kind: 'enemy',
      position: { x: -4, y: 0, z: -4 },
      hp: 80,
    })

    let trackEnemyA = true
    const totalThreatHp = engine.computed(
      () => (trackEnemyA ? enemyA.hp.value : 0) + enemyB.hp.value + player.hp.value
    )

    expect(totalThreatHp.value).toBe(240)

    // Подписываемся на enemyA до деспавна
    let enemyAListenerCalls = 0
    engine.effect(() => {
      void enemyA.hp.value
      enemyAListenerCalls++
    })
    expect(enemyAListenerCalls).toBe(1)

    // Удаляем enemy-a из мира
    trackEnemyA = false
    world.despawn('enemy-a')

    // Живые сущности enemy-b и player продолжают реактивно обновлять totalThreatHp
    world.damage('enemy-b', 30)
    world.damage('player', 15)

    expect(totalThreatHp.value).toBe(135)
    expect(world.getEntity('enemy-a')).toBeUndefined()
    // Старый подписчик удалённой сущности больше не срабатывает
    expect(enemyAListenerCalls).toBe(1)
  })

})

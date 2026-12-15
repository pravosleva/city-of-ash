import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../core/WorldService'
import { ScenarioService, type ScenarioDefinition } from './ScenarioService'

describe('ScenarioService', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let scenarios: ScenarioService

  beforeEach(() => {
    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    scenarios = engine.inject(ScenarioService)
  })

  it('должен загружать сценарий, спавнить сущности и выполнять цепочку действий при срабатывании триггера', async () => {
    vi.useFakeTimers()

    const mission: ScenarioDefinition = {
      id: 'reactor-breach',
      title: 'Операция: Реактор',
      initialObjective: 'Уничтожьте турель у входа',
      entities: [
        { id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 },
        { id: 'turret-1', kind: 'enemy', position: { x: 10, y: 0, z: 0 }, hp: 40 },
        { id: 'gate-1', kind: 'door', position: { x: 15, y: 0, z: 0 }, meta: { locked: true } },
      ],
      rules: [
        {
          id: 'on-turret-destroyed',
          when: (w) => w.getEntity('turret-1')?.isAlive.value === false,
          run: async (ctx) => {
            ctx.showDialog('Центр', 'Турель подавлена! Открываем шлюз...')
            await ctx.wait(1000)
            const gate = ctx.world.getEntity('gate-1')
            if (gate) gate.state.value = 'open'
            ctx.setObjective('Войдите в сектор реактора')
            ctx.clearDialog()
          },
        },
      ],
    }

    scenarios.loadScenario(mission)

    expect(scenarios.currentObjective.value).toBe('Уничтожьте турель у входа')
    expect(world.getEntity('gate-1')?.state.value).toBe('idle')

    // Наносим смертельный урон турели -> должен сработать триггер on-turret-destroyed
    world.damage('turret-1', 50)

    expect(scenarios.triggeredRuleIds.value).toEqual(['on-turret-destroyed'])
    expect(scenarios.dialog.value).toEqual({
      speaker: 'Центр',
      text: 'Турель подавлена! Открываем шлюз...',
    })

    // Проматываем 1 секунду таймера внутри сценария
    await vi.advanceTimersByTimeAsync(1000)

    expect(world.getEntity('gate-1')?.state.value).toBe('open')
    expect(scenarios.currentObjective.value).toBe('Войдите в сектор реактора')
    expect(scenarios.dialog.value).toBeNull()

    vi.useRealTimers()
  })

  it('должен мгновенно отменять активные асинхронные шаги сценария при перезапуске или остановке', async () => {
    vi.useFakeTimers()
    const afterWaitSpy = vi.fn()

    scenarios.loadScenario({
      id: 'abort-test',
      title: 'Тест отмены',
      initialObjective: 'Старт',
      entities: [],
      rules: [
        {
          id: 'delayed-rule',
          when: (w) => w.flag('start', false).value === true,
          run: async (ctx) => {
            await ctx.wait(5000)
            afterWaitSpy()
            ctx.setObjective('Завершено')
          },
        },
      ],
    })

    // Запускаем триггер
    world.flag('start', false).value = true

    // Через 2 секунды прерываем сценарий (например, игрок нажал «Рестарт»)
    await vi.advanceTimersByTimeAsync(2000)
    scenarios.stopScenario()

    // Проматываем оставшееся время — действие после wait() НЕ должно выполниться
    await vi.advanceTimersByTimeAsync(5000)
    expect(afterWaitSpy).not.toHaveBeenCalled()
    expect(scenarios.currentObjective.value).toBe('Старт')

    vi.useRealTimers()
  })

  it('должен фиксировать поражение при гибели игрока', () => {
    scenarios.loadScenario({
      id: 'death-test',
      title: 'Тест поражения',
      initialObjective: 'Выжить',
      entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 30 }],
      rules: [
        {
          id: 'on-player-dead',
          logic: 'AND',
          conditions: [{ id: 'c1', source: 'entity.isAlive', targetId: 'player', operator: 'eq', value: false }],
          actions: [{ id: 'a1', type: 'setObjective', text: 'Миссия провалена' }],
        },
      ],
    })

    world.damage('player', 30)

    expect(world.getEntity('player')?.isAlive.value).toBe(false)
    expect(scenarios.currentObjective.value).toBe('Миссия провалена')
  })

  it('должен локально переопределять victoryScreen и nextMissionId при срабатывании правила completeMission', () => {
    scenarios.loadScenario({
      id: 'branching-mission',
      title: 'Выбор тактики',
      initialObjective: 'Проникните в реактор',
      nextMissionId: 'default-next',
      victoryScreen: {
        title: 'Базовая победа',
        message: 'Стандартный отчёт штаба',
        continueLabel: 'Далее',
      },
      entities: [
        { id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 },
        { id: 'guard-1', kind: 'enemy', position: { x: 5, y: 0, z: 0 }, hp: 50 },
      ],
      rules: [
        {
          id: 'stealth-ending',
          logic: 'AND',
          conditions: [
            { id: 'c1', source: 'playerZone', operator: 'eq', value: 'reactor-core' },
            { id: 'c2', source: 'entity.isAlive', targetId: 'guard-1', operator: 'eq', value: true },
          ],
          actions: [
            {
              id: 'a-stealth',
              type: 'completeMission',
              nextMissionId: 'secret-stealth-mission',
              victoryScreen: {
                title: 'Идеальный стелс!',
                message: 'Вы обошли охрану без единого выстрела.',
                bannerUrl: './banners/stealth.png',
              },
            },
          ],
        },
      ],
    })

    // Проверяем исходные значения до срабатывания правила
    expect(scenarios.activeVictoryScreen.value?.title).toBe('Базовая победа')
    expect(scenarios.nextMissionId.value).toBe('default-next')

    // Игрок входит в зону реактора, пока охранник жив -> срабатывает стелс-концовка
    world.playerZone.value = 'reactor-core'

    expect(scenarios.isMissionCompleted.value).toBe(true)
    expect(scenarios.nextMissionId.value).toBe('secret-stealth-mission')
    expect(scenarios.activeVictoryScreen.value).toEqual({
      title: 'Идеальный стелс!',
      message: 'Вы обошли охрану без единого выстрела.',
      bannerUrl: './banners/stealth.png',
      continueLabel: 'Далее',
    })
  })

})

import { describe, it, expect, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../core/WorldService'
import { LoopService } from '../core/LoopService'
import { CombatService } from '../core/CombatService'
import { ScenarioService, type ScenarioDefinition } from '../scenario/ScenarioService'
import { MenuService } from '~/engine/core/MenuService'

describe('Сценарные подсказки, цели и интерактивные объекты', () => {
  it('обновляет currentObjective, управляет жизненным циклом dialog и отслеживает interactTargetId', async () => {
    vi.useFakeTimers()

    try {
      const engine = new ReactiveEngine()
      const world = engine.inject(WorldService)
      const loop = engine.inject(LoopService)
      const scenarios = engine.inject(ScenarioService)
      engine.inject(CombatService)

      await vi.advanceTimersByTimeAsync(0)

      const menu = engine.inject(MenuService)
      await vi.advanceTimersByTimeAsync(0)
      menu.screenMode.value = 'playing'
      loop.isPaused.value = false
      
      loop.isPaused.value = false

      const hintsScenario: ScenarioDefinition = {
        id: 'scenario-hints-test',
        previewBannerUrl: '',
        title: 'Тест сценарных подсказок',
        initialObjective: 'Дойдите до терминала связи в секторе B',
        entities: [
          {
            id: 'player',
            kind: 'player',
            position: { x: 0, y: 0, z: 10 },
            hp: 100,
          },
          {
            id: 'comm-terminal',
            kind: 'door',
            position: { x: 0, y: 0, z: 0 },
            size: { x: 1.5, y: 2, z: 1.5 },
            meta: { hackable: true, actionLabel: 'взлома терминала связи' },
          },
        ],
        rules: [
          {
            id: 'rule-sector-b-dialog',
            once: true,
            logic: 'AND',
            conditions: [{ id: 'c-sec-b', source: 'playerZone', operator: 'eq', value: 'sector-b' }],
            actions: [
              {
                id: 'a-dlg-show',
                type: 'showDialog',
                speaker: 'Навигатор',
                text: 'Вы в секторе B. Подойдите к терминалу и нажмите [E].',
              },
              { id: 'a-dlg-wait', type: 'wait', ms: 2000 },
              { id: 'a-dlg-clear', type: 'clearDialog' },
            ],
          },
          {
            id: 'rule-terminal-hacked',
            once: true,
            logic: 'AND',
            conditions: [
              { id: 'c-term-hacked', source: 'entity.state', targetId: 'comm-terminal', operator: 'eq', value: 'hacked' },
            ],
            actions: [
              {
                id: 'a-obj-next',
                type: 'setObjective',
                text: 'Сигнал передан! Следуйте к эвакуационному шлюзу.',
              },
            ],
          },
        ],
      }

      scenarios.loadScenario(hintsScenario)

      // 1. Стартовая цель установлена, диалог и интерактивная цель пусты
      expect(scenarios.currentObjective.value).toBe('Дойдите до терминала связи в секторе B')
      expect(scenarios.dialog.value).toBeNull()
      expect(world.interactTargetId.value).toBeNull()

      // 2. Игрок входит в зону sector-b -> появляется диалог
      world.playerZone.value = 'sector-b'
      await vi.advanceTimersByTimeAsync(10)
      expect(scenarios.dialog.value).toEqual({
        speaker: 'Навигатор',
        text: 'Вы в секторе B. Подойдите к терминалу и нажмите [E].',
      })

      // Продвигаем игровое время на 2.5 сек -> срабатывает clearDialog
      // 1-й шаг: фиксируем начало отсчёта
      scenarios.missionElapsedSec.value = 0.1
      await vi.advanceTimersByTimeAsync(10)

      // 2-й шаг: продвигаем время > 4.2 сек (минимальная пауза чтения реплики диалога)
      scenarios.missionElapsedSec.value = 4.5
      await vi.advanceTimersByTimeAsync(10)
      expect(scenarios.dialog.value).toBeNull()

      // 3. Игрок подходит к терминалу -> появляется интерактивная подсказка interactTargetId
      const rafQueue: FrameRequestCallback[] = []
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        rafQueue.push(cb)
        return rafQueue.length
      })
      vi.stubGlobal('cancelAnimationFrame', () => {})

      loop.start()
      rafQueue.shift()?.(16)

      const player = world.getEntity('player')!
      player.pos.x = 0
      player.pos.z = 1.2
      rafQueue.shift()?.(32)
      expect(world.interactTargetId.value).toBe('comm-terminal')

      // 4. Игрок взламывает терминал -> currentObjective обновляется на следующую цель
      const terminal = world.getEntity('comm-terminal')!
      terminal.state.value = 'hacked'
      await vi.advanceTimersByTimeAsync(10)
      expect(scenarios.currentObjective.value).toBe('Сигнал передан! Следуйте к эвакуационному шлюзу.')

      // 5. Игрок отходит от терминала -> подсказка взаимодействия сбрасывается
      player.pos.z = 8
      rafQueue.shift()?.(48)
      expect(world.interactTargetId.value).toBeNull()

      loop.stop()
      scenarios.destroy()
    } finally {
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })
})

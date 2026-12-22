import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { LoopService } from './LoopService'
import { MenuService } from './MenuService'
import { WorldService } from './WorldService'
import { ScenarioService } from '../scenario/ScenarioService'
import { BUILT_IN_MISSIONS, ScenarioEditorService } from '../scenario/ScenarioEditorService'
import { ProgressService } from './ProgressService'
import { SoundService } from './SoundService'
import { InputService } from './InputService'

describe('MenuService & Campaign Flow', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let loop: LoopService
  let scenarios: ScenarioService
  let editor: ScenarioEditorService
  let menu: MenuService
  let storageMap: Map<string, string>
  let progress: ProgressService
  let sound: SoundService

  beforeEach(async () => {
    vi.useFakeTimers()
    storageMap = new Map<string, string>()

    vi.stubGlobal('localStorage', {
      getItem: vi.fn((key: string) => storageMap.get(key) ?? null),
      setItem: vi.fn((key: string, value: string) => {
        storageMap.set(key, value)
      }),
      removeItem: vi.fn((key: string) => {
        storageMap.delete(key)
      }),
    })

    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1))
    vi.stubGlobal('cancelAnimationFrame', vi.fn())

    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    loop = engine.inject(LoopService)
    scenarios = engine.inject(ScenarioService)
    editor = engine.inject(ScenarioEditorService)
    menu = engine.inject(MenuService)
    progress = engine.inject(ProgressService)
    sound = engine.inject(SoundService)

    // Дожидаемся выполнения onInit() сервисов
    await vi.advanceTimersByTimeAsync(0)
  })

  afterEach(() => {
    loop.stop()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  const pressKey = (code: string) => {
    menu.handleKeyDown({ code, preventDefault: vi.fn() } as unknown as KeyboardEvent)
  }

  it('должен стартовать в главном меню на паузе и запускать миссию по нажатию Enter', () => {
    expect(menu.screenMode.value).toBe('menu')
    expect(loop.isPaused.value).toBe(true)

    pressKey('Enter')

    expect(menu.screenMode.value).toBe('playing')
    expect(loop.isPaused.value).toBe(false)
    expect(world.getEntity('player')).toBeDefined()
  })

  it('должен ставить игру на паузу по Escape и позволять выйти в главное меню стрелками', () => {
    menu.startGame()
    expect(loop.isPaused.value).toBe(false)

    // Нажимаем Escape -> включается пауза, курсор на 0 («Вернуться в игру»)
    pressKey('Escape')
    expect(loop.isPaused.value).toBe(true)
    expect(menu.pauseCursor.value).toBe(0)

    // Листаем стрелкой вниз дважды: 0 -> 1 («Рестарт») -> 2 («Выйти в главное меню»)
    pressKey('ArrowDown')
    expect(menu.pauseCursor.value).toBe(1)
    pressKey('ArrowDown')
    expect(menu.pauseCursor.value).toBe(2)

    // Подтверждаем выход в главное меню
    pressKey('Enter')
    expect(menu.screenMode.value).toBe('menu')
    expect(loop.isPaused.value).toBe(true)
  })

  it('должен открывать промежуточный экран успеха после победы и переходить к следующей миссии по Enter', () => {
    const firstMission = BUILT_IN_MISSIONS[0]
    const secondMission = BUILT_IN_MISSIONS[1]

    editor.selectMissionById(firstMission.id)
    menu.startGame()
    expect(scenarios.activeScenario.value?.id).toBe(firstMission.id)

    // Имитируем завершение первой миссии
    scenarios.nextMissionId.value = secondMission.id
    scenarios.isMissionCompleted.value = true

    // Игра встаёт на паузу и выставляет ID следующей миссии для экрана успеха
    expect(loop.isPaused.value).toBe(true)
    expect(menu.pendingNextMissionId.value).toBe(secondMission.id)
    expect(scenarios.activeScenario.value?.id).toBe(firstMission.id)

    // Нажатие Escape не должно сбрасывать паузу при активном экране победы
    pressKey('Escape')
    expect(loop.isPaused.value).toBe(true)

    // Подтверждаем переход клавишей Enter -> запускается вторая миссия
    pressKey('Enter')
    expect(menu.pendingNextMissionId.value).toBeNull()
    expect(scenarios.activeScenario.value?.id).toBe(secondMission.id)
    expect(scenarios.isMissionCompleted.value).toBe(false)
    expect(loop.isPaused.value).toBe(false)
    expect(menu.screenMode.value).toBe('playing')
  })

  it('должен показывать экран завершения кампании после прохождения последней миссии', () => {
    const progress = engine.inject(ProgressService)
    const lastMission = BUILT_IN_MISSIONS[BUILT_IN_MISSIONS.length - 1]

    // Разблокируем последнюю миссию перед её запуском
    progress.state.value = {
      ...progress.state.value,
      unlockedIds: [...progress.state.value.unlockedIds, lastMission.id],
    }

    editor.selectMissionById(lastMission.id)
    menu.startGame()

    // Завершаем последнюю миссию без nextMissionId
    scenarios.nextMissionId.value = null
    scenarios.isMissionCompleted.value = true

    expect(menu.pendingNextMissionId.value).toBeNull()
    expect(menu.isCampaignFinished.value).toBe(true)
    expect(loop.isPaused.value).toBe(true)
  })

  it('регрессия: переход из Миссии 7 в Миссию 7B сбрасывает playerZone, не засчитывает ложную мгновенную победу и защищён от двойного клика', () => {
    // 1. Выбираем и запускаем Миссию 7 (titan-protocol)
    editor.selectMissionById('titan-protocol')
    menu.startGame()

    expect(menu.screenMode.value).toBe('playing')
    expect(scenarios.activeScenario.value?.id).toBe('titan-protocol')

    // Имитируем остаточное значение зоны выхода от прошлой сессии в 7B
    world.playerZone.value = 'city-recon-exit'

    // 2. Завершаем Миссию 7
    scenarios.isMissionCompleted.value = true

    expect(menu.pendingNextMissionId.value).toBe('city-recon-walk')
    expect(loop.isPaused.value).toBe(true)
    expect(progress.isUnlocked('city-recon-walk')).toBe(true)

    // 3. Нажимаем «К Миссии 7b →» (proceedToNextMission)
    const loadSpy = vi.spyOn(scenarios, 'loadScenario')
    menu.proceedToNextMission()
    expect(menu.pendingNextMissionId.value).toBeNull()

    // Сценарий 7B загрузился, игра идёт, ложной мгновенной победы нет
    expect(loadSpy).toHaveBeenCalledTimes(1)
    expect(scenarios.activeScenario.value?.id).toBe('city-recon-walk')
    expect(scenarios.isMissionCompleted.value).toBe(false)
    expect(menu.pendingNextMissionId.value).toBeNull()
    expect(menu.screenMode.value).toBe('playing')
    expect(loop.isPaused.value).toBe(false)
    expect(world.playerZone.value).toBe('')

    // 4. Быстрый повторный вызов proceedToNextMission() не перезапускает уровень повторно
    menu.proceedToNextMission()
    expect(menu.pendingNextMissionId.value).toBeNull()
    expect(loadSpy).toHaveBeenCalledTimes(1)
  })

  it('регрессия: при переходе через proceedToNextMission смена editor.draft не перезапускает эффект победы старой миссии', () => {
    const stopSpy = vi.spyOn(sound, 'stopMusic')
    const victorySpy = vi.spyOn(sound, 'playVictory')

    editor.selectMissionById('titan-protocol')
    menu.startGame()

    // Побеждаем в Миссии 7
    scenarios.isMissionCompleted.value = true
    expect(victorySpy).toHaveBeenCalledTimes(1)
    expect(menu.pendingNextMissionId.value).toBe('city-recon-walk')

    stopSpy.mockClear()
    victorySpy.mockClear()

    // Нажимаем «К Миссии 7b →»
    menu.proceedToNextMission()

    // Старый трек победы остановлен, повторный победный звук не сработал, Миссия 7B активна
    expect(stopSpy).toHaveBeenCalled()
    expect(victorySpy).not.toHaveBeenCalled()
    expect(scenarios.activeScenario.value?.id).toBe('city-recon-walk')
    expect(menu.pendingNextMissionId.value).toBeNull()
    expect(menu.screenMode.value).toBe('playing')
    expect(loop.isPaused.value).toBe(false)
  })

  it('регрессия: выход в главное меню через exitToMenu не обрывает таймеры миссии и возобновляет ambient при возврате', async () => {
    vi.useFakeTimers()

    try {
      progress.markMissionCompleted('city-recon-walk', 'neon-skyscrapers')

      // 1. Запускаем Миссию 8 (neon-skyscrapers), где волна зомби спавнится через 20 сек + 6 сек диалога
      editor.selectMissionById('neon-skyscrapers')
      menu.startGame()
      world.playerZone.value = 'spawn'
      await vi.advanceTimersByTimeAsync(10)

      expect(scenarios.activeScenario.value?.id).toBe('neon-skyscrapers')
      expect(scenarios.triggeredRuleIds.value).toContain('zombie-outbreak-at-16s')

      const countEnemies = () =>
        Array.from(world.getAllEntities()).filter((e) => e.kind === 'enemy' && e.isAlive.value)
          .length

      // До 20-й секунды врагов на карте ещё нет
      scenarios.missionElapsedSec.value = 8
      await vi.advanceTimersByTimeAsync(100)
      expect(countEnemies()).toBe(0)

      // 2. Игрок выходит в главное меню через exitToMenu()
      const stopMusicSpy = vi.spyOn(sound, 'stopMusic')
      menu.exitToMenu()

      expect(menu.screenMode.value).toBe('menu')
      expect(loop.isPaused.value).toBe(true)
      expect(stopMusicSpy).not.toHaveBeenCalled()
      expect(scenarios.activeScenario.value?.id).toBe('neon-skyscrapers')

      // Проходит 30 секунд реального времени на паузе в меню — враги НЕ должны появиться раньше времени
      await vi.advanceTimersByTimeAsync(30000)
      expect(countEnemies()).toBe(0)

      // 3. Возвращаемся в бой (как кнопка «Продолжить текущий бой»)
      menu.screenMode.value = 'playing'
      loop.isPaused.value = false
      sound.setMusicPaused(false)

      // Догоняем игровое время пошагово (20.5с -> завершение первого wait, 27.0с -> завершение диалога и спавн)
      scenarios.missionElapsedSec.value = 20.5
      await vi.advanceTimersByTimeAsync(10)

      scenarios.missionElapsedSec.value = 27.0
      await vi.advanceTimersByTimeAsync(10)

      // Волна зомби успешно заспавнилась после возврата из меню!
      expect(countEnemies()).toBeGreaterThan(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('регрессия: выход в главное меню после финала кампании и выбор любой миссии запускает её с нуля без ложного экрана победы', () => {
    const lastMission = BUILT_IN_MISSIONS[BUILT_IN_MISSIONS.length - 1]!
    for (const m of BUILT_IN_MISSIONS) {
      progress.markMissionCompleted(m.id, null)
    }

    editor.selectMissionById(lastMission.id)
    menu.startGame()
    scenarios.isMissionCompleted.value = true

    expect(menu.isCampaignFinished.value).toBe(true)

    // 1. Выходим с экрана финальных титров в главное меню
    menu.exitToMenu()
    expect(menu.screenMode.value).toBe('menu')

    // 2. Выбираем в меню миссию с городом (neon-skyscrapers) и запускаем её
    editor.selectMissionById('neon-skyscrapers')
    menu.startGame()

    // Не должно всплывать ложное окно победы с переходом на следующую миссию (haunted-farm)!
    expect(menu.screenMode.value).toBe('playing')
    expect(loop.isPaused.value).toBe(false)
    expect(scenarios.isMissionCompleted.value).toBe(false)
    expect(menu.pendingNextMissionId.value).toBeNull()
    expect(scenarios.activeScenario.value?.id).toBe('neon-skyscrapers')

    scenarios.destroy()
  })

  it('регрессия: системный сброс PointerLock и одновременный Escape не закрывают паузу мгновенно, а повторный Esc возвращает в игру', () => {
    const input = engine.inject(InputService)
    input.cameraMode.value = 'fps'

    menu.startGame()
    expect(loop.isPaused.value).toBe(false)

    // 1. Симулируем активный захват курсора в FPS
    input.isPointerLocked.value = true
    expect(loop.isPaused.value).toBe(false)

    // 2. Пользователь нажимает Esc: браузер сначала снимает PointerLock -> игра ставится на паузу
    input.isPointerLocked.value = false
    expect(loop.isPaused.value).toBe(true)

    // В ту же миллисекунду (или через 40 мс) приходит keydown Escape от того же нажатия — он должен быть проигнорирован!
    vi.advanceTimersByTime(40)
    pressKey('Escape')
    expect(loop.isPaused.value).toBe(true)

    // Зажатая клавиша (repeat: true) также не должна дёргать паузу
    menu.handleKeyDown({
      code: 'Escape',
      repeat: true,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent)
    expect(loop.isPaused.value).toBe(true)

    // 3. Через 250 мс пользователь осознанно нажимает Escape повторно -> возвращаемся в игру
    vi.advanceTimersByTime(250)
    pressKey('Escape')
    expect(loop.isPaused.value).toBe(false)

    scenarios.destroy()
  })

  it('регрессия: при выходе в главное меню с экрана победы очищает завершённый сценарий, чтобы нельзя было вернуться в пустой бой после убийства босса', async () => {
    editor.selectMissionById('titan-protocol')
    menu.startGame()
    await vi.advanceTimersByTimeAsync(0)

    // Имитируем завершение миссии (появление экрана победы с pendingNextMissionId)
    scenarios.isMissionCompleted.value = true
    await vi.advanceTimersByTimeAsync(0)
    expect(menu.pendingNextMissionId.value).toBeTruthy()

    // Нажимаем «В главное меню» на экране победы
    menu.exitToMenu()
    await vi.advanceTimersByTimeAsync(0)

    expect(menu.screenMode.value).toBe('menu')
    expect(menu.pendingNextMissionId.value).toBeNull()
    expect(world.getEntity('player')).toBeUndefined()
  })

  it('должен поддерживать навигацию стрелками ArrowLeft / ArrowRight и подтверждение Enter на экране победы между «В главное меню» (0) и «Продолжить» (1)', async () => {
    editor.selectMissionById('titan-protocol')
    menu.startGame()
    await vi.advanceTimersByTimeAsync(0)

    scenarios.isMissionCompleted.value = true
    await vi.advanceTimersByTimeAsync(0)

    // По умолчанию выбрана правая кнопка «Продолжить» (1)
    expect(menu.victoryCursor.value).toBe(1)

    // Нажимаем ArrowLeft -> фокус переходит на «В главное меню» (0)
    menu.handleKeyDown({ code: 'ArrowLeft', preventDefault: vi.fn() } as unknown as KeyboardEvent)
    expect(menu.victoryCursor.value).toBe(0)

    // Нажимаем Enter -> выходим в главное меню
    menu.handleKeyDown({ code: 'Enter', preventDefault: vi.fn() } as unknown as KeyboardEvent)
    expect(menu.screenMode.value).toBe('menu')
    expect(world.getEntity('player')).toBeUndefined()
  })

  it('регрессия: выход в главное меню после финальных титров (когда isCampaignFinished сброшен перед exitToMenu) всё равно очищает мир и не даёт вернуться в завершённый бой', async () => {
    const lastMission = BUILT_IN_MISSIONS[BUILT_IN_MISSIONS.length - 1]!
    progress.state.value = {
      ...progress.state.value,
      unlockedIds: [...progress.state.value.unlockedIds, lastMission.id],
    }

    editor.selectMissionById(lastMission.id)
    menu.startGame()
    await vi.advanceTimersByTimeAsync(0)

    // Имитируем победу в финальной миссии -> открываются титры (isCampaignFinished = true)
    scenarios.nextMissionId.value = null
    scenarios.isMissionCompleted.value = true
    await vi.advanceTimersByTimeAsync(0)
    expect(menu.isCampaignFinished.value).toBe(true)

    // Имитируем клик по кнопке на экране титров (как в HudModals.tsx)
    menu.isCampaignFinished.value = false
    menu.exitToMenu()
    await vi.advanceTimersByTimeAsync(0)

    expect(menu.screenMode.value).toBe('menu')
    expect(world.getEntity('player')).toBeUndefined()
    expect(menu.canResumeActiveRun()).toBe(false)
  })

  it('регрессия: метод canResumeActiveRun() возвращает false для любого завершённого, проваленного или заблокированного раунда', async () => {
    editor.selectMissionById('titan-protocol')
    menu.startGame()
    await vi.advanceTimersByTimeAsync(0)

    // В разгар боя возврат разрешён
    expect(menu.canResumeActiveRun()).toBe(true)

    // После победы возврат запрещён, даже если мир ещё не очищен
    scenarios.isMissionCompleted.value = true
    expect(menu.canResumeActiveRun()).toBe(false)

    // Даже если флаг isMissionCompleted сбросили, но раунд уже был завершён (isRunFinished) — возврат запрещён
    scenarios.isMissionCompleted.value = false
    expect(menu.canResumeActiveRun()).toBe(false)
  })

})

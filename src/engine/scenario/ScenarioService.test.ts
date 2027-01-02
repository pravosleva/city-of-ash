import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../core/WorldService'
import { SoundService } from '../core/SoundService'
import { LoopService } from '../core/LoopService'
import { ScenarioService, type ScenarioDefinition } from './ScenarioService'
import { ModelCacheService } from '../render/ModelCacheService'

describe('ScenarioService', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let scenarios: ScenarioService
  let sound: SoundService

  beforeEach(() => {
    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    sound = engine.inject(SoundService)

    vi.spyOn(sound, 'stopMusic').mockImplementation(() => {})
    vi.spyOn(sound, 'preloadAudio').mockImplementation(() => {})
    vi.spyOn(sound, 'playAmbientMusic').mockImplementation(() => {})
    vi.spyOn(sound, 'playAudioUrl').mockImplementation(() => {})

    scenarios = engine.inject(ScenarioService)
  })

  afterEach(() => {
    scenarios.stopScenario()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('должен загружать сценарий, спавнить сущности и выполнять цепочку действий при срабатывании триггера', async () => {
    vi.useFakeTimers()

    const mission: ScenarioDefinition = {
      id: 'reactor-breach',
      previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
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
      previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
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
      previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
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
      previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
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

  it('должен отслеживать динамически заспавненный терминал (spawnEntity) и открывать шлюз после его взлома (state === hacked)', () => {
    const def: ScenarioDefinition = {
      id: 'test-dynamic-spawn',
      previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
      title: 'Тест динамического спавна',
      initialObjective: 'Уничтожьте стража',
      entities: [
        { id: 'player', kind: 'player', position: { x: 0, y: 0, z: 5 }, hp: 100 },
        { id: 'guard-1', kind: 'enemy', position: { x: 0, y: 0, z: 0 }, hp: 50 },
        {
          id: 'main-gate',
          kind: 'door',
          position: { x: 0, y: 0, z: -5 },
          meta: { unbreakable: true },
        },
      ],
      rules: [
        {
          id: 'spawn-terminal-after-guard',
          once: true,
          logic: 'AND',
          conditions: [
            { id: 'c1', source: 'entity.isAlive', targetId: 'guard-1', operator: 'eq', value: false },
          ],
          actions: [
            { id: 'a1', type: 'setObjective', text: 'Взломайте появившийся терминал' },
            {
              id: 'a2',
              type: 'spawnEntity',
              spec: {
                id: 'dynamic-terminal',
                kind: 'door',
                prefab: 'terminal',
                position: { x: 2, y: 0, z: -2 },
                meta: { interactable: true, hackable: true },
              },
            },
          ],
        },
        {
          id: 'open-gate-on-hack',
          once: true,
          logic: 'AND',
          conditions: [
            { id: 'c2', source: 'entity.state', targetId: 'dynamic-terminal', operator: 'eq', value: 'hacked' },
          ],
          actions: [
            {
              id: 'a3',
              type: 'setEntityState',
              targetId: 'main-gate',
              state: 'open',
              soundUrl: 'https://example.com',
            },
            { id: 'a4', type: 'setObjective', text: 'Шлюз открыт!' },
          ],
        },
      ],
    }

    scenarios.loadScenario(def)

    expect(world.getEntity('dynamic-terminal')).toBeUndefined()
    expect(world.getEntity('main-gate')?.state.value).toBe('idle')

    // 1. Убиваем стража -> спавнится терминал
    world.damage('guard-1', 50)
    expect(scenarios.currentObjective.value).toBe('Взломайте появившийся терминал')
    const terminal = world.getEntity('dynamic-terminal')
    expect(terminal).toBeDefined()

    // 2. Взламываем динамический терминал -> открывается шлюз
    terminal!.state.value = 'hacked'
    const gate = world.getEntity('main-gate')!
    expect(gate.state.value).toBe('open')
    expect(gate.meta.openSoundUrl).toBe('https://example.com')
    expect(scenarios.currentObjective.value).toBe('Шлюз открыт!')
    expect(scenarios.triggeredRuleIds.value).toEqual([
      'spawn-terminal-after-guard',
      'open-gate-on-hack',
    ])
  })

  it('должен поддерживать декларативную логику OR и установку флагов (setFlag)', () => {
    scenarios.loadScenario({
      id: 'test-or-flags',
      previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
      title: 'Тест OR и флагов',
      initialObjective: 'Активируйте любой контур',
      entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 }],
rules: [
{
id: 'rule-or',
once: true,
logic: 'OR',
conditions: [
{ id: 'c-flag', source: 'flag', targetId: 'overrideActive', operator: 'eq', value: true },
{ id: 'c-zone', source: 'playerZone', operator: 'eq', value: 'extraction' },
],
actions: [
{ id: 'a-flag', type: 'setFlag', key: 'missionCleared', value: true },
{ id: 'a-obj', type: 'setObjective', text: 'Контур активирован по OR' },
],
},
],
})
// Активируем только одно условие из двух (OR)
world.flag('overrideActive', false).value = true
expect(world.flag('missionCleared', false).value).toBe(true)
expect(scenarios.currentObjective.value).toBe('Контур активирован по OR')
})
it('должен предзагружать аудиофайлы сценария, запускать фоновую музыку и проигрывать playSound', () => {
scenarios.loadScenario({
id: 'test-audio-preload',
previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
title: 'Тест аудио в сценарии',
initialObjective: 'Старт',
ambientMusicUrl: 'https://example.com',
ambientMusicVolume: 0.25,
victoryScreen: {
victorySoundUrl: 'https://example.com',
},
entities: [
{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 },
{
id: 'gate',
kind: 'door',
position: { x: 0, y: 0, z: -4 },
meta: { openSoundUrl: 'https://example.com' },
},
],
rules: [
{
id: 'play-custom-sfx',
once: true,
logic: 'AND',
conditions: [{ id: 'c1', source: 'playerZone', operator: 'eq', value: 'alarm-zone' }],
actions: [{ id: 'a1', type: 'playSound', soundUrl: 'https://example.com' }],
},
],
})
expect(sound.preloadAudio).toHaveBeenCalledWith(
expect.arrayContaining([
'https://example.com',
'https://example.com',
'https://example.com',
'https://example.com',
])
)
expect(sound.playAmbientMusic).toHaveBeenCalledWith('https://example.com', 0.25, true)
world.playerZone.value = 'alarm-zone'
expect(sound.playAudioUrl).toHaveBeenCalledWith('https://example.com')
})
it('должен предзагружать треки из changeMusic и переключать фоновую музыку с учётом флага loop', () => {
scenarios.loadScenario({
id: 'test-change-music',
previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
title: 'Тест смены музыки',
initialObjective: 'Старт',
ambientMusicUrl: 'https://example.com',
ambientMusicVolume: 0.25,
ambientMusicLoop: false,
entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 }],
rules: [
{
id: 'switch-to-boss-track',
once: true,
logic: 'AND',
conditions: [{ id: 'c1', source: 'playerZone', operator: 'eq', value: 'boss-arena' }],
actions: [
{
id: 'a1',
type: 'changeMusic',
musicUrl: 'https://example.com',
volume: 0.4,
loop: false,
},
],
},
{
id: 'switch-to-looped-track',
once: true,
logic: 'AND',
conditions: [{ id: 'c2', source: 'playerZone', operator: 'eq', value: 'looped-zone' }],
actions: [
{
id: 'a2',
type: 'changeMusic',
musicUrl: 'https://example.com',
volume: 0.3,
},
],
},
{
id: 'mute-music-after',
once: true,
logic: 'AND',
conditions: [{ id: 'c3', source: 'playerZone', operator: 'eq', value: 'quiet-zone' }],
actions: [{ id: 'a3', type: 'changeMusic', musicUrl: '' }],
},
],
})
// Стартовый трек запущен с ambientMusicLoop: false
expect(sound.playAmbientMusic).toHaveBeenCalledWith('https://example.com', 0.25, false)
// Все треки предзагружены
expect(sound.preloadAudio).toHaveBeenCalledWith(
expect.arrayContaining([
'https://example.com',
'https://example.com',
'https://example.com',
])
)
// Смена на однократный трек (loop: false)
world.playerZone.value = 'boss-arena'
expect(sound.playAmbientMusic).toHaveBeenCalledWith('https://example.com', 0.4, false)
// Смена на зацикленный трек по умолчанию (loop: true)
world.playerZone.value = 'looped-zone'
expect(sound.playAmbientMusic).toHaveBeenCalledWith('https://example.com', 0.3, true)
// Остановка музыки при пустом musicUrl
world.playerZone.value = 'quiet-zone'
expect(sound.stopMusic).toHaveBeenCalled()
})
  it('должен поддерживать повторяемые диалоги с NPC (once: false + сброс setEntityState в closed)', async () => {
  vi.useFakeTimers()
  try {
  const loop = engine.inject(LoopService)
  loop.isPaused.value = false
  scenarios.loadScenario({
  id: 'repeatable-npc-dialogue-test',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  title: 'Тест повторяемых диалогов',
  initialObjective: 'Поговорите с персонажем',
  entities: [
  { id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 },
  {
  id: 'npc-talk-zone',
  kind: 'door',
  prefab: 'terminal',
  position: { x: 1, y: 0, z: 0 },
  meta: { hidden: true, interactable: true, hackable: true },
  },
  ],
  rules: [
  {
  id: 'npc-repeatable-rule',
  name: 'Повторяемая реплика NPC',
  once: false,
  logic: 'AND',
  conditions: [
  {
  id: 'c-npc',
  source: 'entity.state',
  targetId: 'npc-talk-zone',
  operator: 'eq',
  value: 'hacked',
  },
  ],
  actions: [
  {
  id: 'a-dlg',
  type: 'showDialog',
  speaker: 'Графиня Морозова',
  text: 'Около 23:15 мимо прошёл Полковник Вэнс.',
  },
  { id: 'a-wait', type: 'wait', ms: 1000 },
  { id: 'a-clear', type: 'clearDialog' },
  {
  id: 'a-reset',
  type: 'setEntityState',
  targetId: 'npc-talk-zone',
  state: 'closed',
  },
  ],
  },
  ],
  })
  const talkZone = world.getEntity('npc-talk-zone')!
  expect(talkZone.state.value).toBe('idle')
  expect(scenarios.dialog.value).toBeNull()

  // 1-й разговор с NPC
  talkZone.state.value = 'hacked'
  expect(scenarios.dialog.value?.speaker).toBe('Графиня Морозова')
  expect(scenarios.dialog.value?.text).toContain('23:15')
  // Ждём завершения диалога (минимальная пауза чтения реплики = 4200 мс)
  await vi.advanceTimersByTimeAsync(4550)
  await Promise.resolve()
  expect(scenarios.dialog.value).toBeNull()
  expect(talkZone.state.value).toBe('closed')

  // 2-й разговор с тем же NPC -> диалог снова запускается
  talkZone.state.value = 'hacked'
  expect(scenarios.dialog.value?.speaker).toBe('Графиня Морозова')

  await vi.advanceTimersByTimeAsync(4550)
  expect(scenarios.dialog.value).toBeNull()
  expect(talkZone.state.value).toBe('closed')
  } finally {
  vi.useRealTimers()
  }
  })

  it('не должен закрывать новый диалог по истечении таймера от предыдущего диалога (защита по dialogToken)', async () => {
    vi.useFakeTimers()

    try {
      scenarios.loadScenario({
        id: 'dialog-overlap-test',
        previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
        title: 'Тест перекрытия диалогов',
        initialObjective: 'Опросите свидетелей',
        entities: [
          { id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 },
          { id: 'npc-1', kind: 'door', prefab: 'terminal', position: { x: 1, y: 0, z: 0 }, meta: { hidden: true, interactable: true, hackable: true } },
          { id: 'npc-2', kind: 'door', prefab: 'terminal', position: { x: 3, y: 0, z: 0 }, meta: { hidden: true, interactable: true, hackable: true } },
        ],
        rules: [
          {
            id: 'rule-npc-1',
            once: true,
            logic: 'AND',
            conditions: [{ id: 'c1', source: 'entity.state', targetId: 'npc-1', operator: 'eq', value: 'hacked' }],
            actions: [
              { id: 'a1', type: 'showDialog', speaker: 'Свидетель 1', text: 'Первая реплика' },
              { id: 'a2', type: 'wait', ms: 2000 },
              { id: 'a3', type: 'clearDialog' },
            ],
          },
          {
            id: 'rule-npc-2',
            once: true,
            logic: 'AND',
            conditions: [{ id: 'c2', source: 'entity.state', targetId: 'npc-2', operator: 'eq', value: 'hacked' }],
            actions: [
              { id: 'b1', type: 'showDialog', speaker: 'Свидетель 2', text: 'Вторая важная реплика' },
              { id: 'b2', type: 'wait', ms: 2000 },
              { id: 'b3', type: 'clearDialog' },
            ],
          },
        ],
      })

      // 1. Запускаем первый диалог (таймер чтения = 4200 мс)
      world.getEntity('npc-1')!.state.value = 'hacked'
      expect(scenarios.dialog.value?.speaker).toBe('Свидетель 1')

      // 2. Через 3500 мс игрок нажимает [E] у второго персонажа
      await vi.advanceTimersByTimeAsync(3500)
      world.getEntity('npc-2')!.state.value = 'hacked'
      expect(scenarios.dialog.value?.speaker).toBe('Свидетель 2')

      // 3. Ещё через 800 мс (4300 мс с начала 1-го диалога) старый таймер срабатывает,
      // но второй диалог ДОЛЖЕН остаться на экране!
      await vi.advanceTimersByTimeAsync(800)
      expect(scenarios.dialog.value?.speaker).toBe('Свидетель 2')
      expect(scenarios.dialog.value?.text).toBe('Вторая важная реплика')

      // 4. И только по истечении полных 4500 мс второго диалога окно закрывается
      await vi.advanceTimersByTimeAsync(3800)
      expect(scenarios.dialog.value).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('действие setAtmosphere устанавливает целевые параметры тумана и сбрасывается при перезапуске сценария', async () => {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)
    const scenarios = engine.inject(ScenarioService)

    const fogScenario: ScenarioDefinition = {
      id: 'fog-transition-test',
      previewBannerUrl: '',
      title: 'Тест плавного тумана',
      initialObjective: 'Войти в туманную зону',
      fogColor: 0x0b0f17,
      fogDensity: 0.012,
      ambientLightIntensity: 0.85,
      entities: [
        {
          id: 'player',
          kind: 'player',
          position: { x: 0, y: 0, z: 0 },
          hp: 100,
        },
      ],
      rules: [
        {
          id: 'rule-enter-fog',
          once: true,
          logic: 'AND',
          conditions: [{ id: 'c-zone', source: 'playerZone', operator: 'eq', value: 'mist-zone' }],
          actions: [
            {
              id: 'a-set-fog',
              type: 'setAtmosphere',
              fogColor: 0x091612,
              fogDensity: 0.032,
              ambientLightIntensity: 0.58,
              transitionSec: 2.2,
            },
          ],
        },
      ],
    }

    scenarios.loadScenario(fogScenario)
    expect(scenarios.atmosphereOverride.value).toBeNull()

    // Игрок входит в зону — срабатывает триггер setAtmosphere
    world.playerZone.value = 'mist-zone'
    await new Promise((r) => setTimeout(r, 10))

    expect(scenarios.atmosphereOverride.value).toEqual({
      fogColor: 0x091612,
      fogDensity: 0.032,
      ambientLightIntensity: 0.58,
      transitionSec: 2.2,
    })

    // При перезапуске сценария переопределение атмосферы сбрасывается в null
    scenarios.loadScenario(fogScenario)
    expect(scenarios.atmosphereOverride.value).toBeNull()

    scenarios.destroy()
  })

    it('должен включать режим кат-сцены (isCutscene) при focusCamera и автоматически сбрасывать его по таймеру', async () => {
    vi.useFakeTimers()
    try {
      scenarios.loadScenario({
        id: 'cutscene-test',
        previewBannerUrl: '',
        title: 'Тест кат-сцены',
        initialObjective: 'Тестовая цель',
        bounds: { width: 20, depth: 20 },
        entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 } }],
        rules: [
          {
            id: 'r-cutscene',
            once: true,
            conditions: [{ id: 'c1', source: 'elapsedSec', operator: 'gte', value: 1 }],
            actions: [
              { id: 'a1', type: 'focusCamera', x: 5, z: -8, durationMs: 1500, heightScale: 0.8 },
            ],
          },
        ],
      })

      expect(scenarios.isCutscene.value).toBe(false)
      expect(scenarios.cameraFocus.value).toBeNull()

      scenarios.missionElapsedSec.value = 1.0
      await vi.advanceTimersByTimeAsync(0)

      expect(scenarios.isCutscene.value).toBe(true)
      expect(scenarios.cameraFocus.value).toEqual({ x: 5, z: -8, heightScale: 0.8, turnSpeed: 3 })

      await vi.advanceTimersByTimeAsync(1500)
      expect(scenarios.isCutscene.value).toBe(false)
      expect(scenarios.cameraFocus.value).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('должен поддерживать замедление времени (setTimeScale и slowMo в explodeEntity), затемнение экрана (fadeScreen) и ashEffect в setAtmosphere', async () => {
    vi.useFakeTimers()
    try {
      scenarios.loadScenario({
        id: 'fx-test',
        previewBannerUrl: '',
        title: 'Тест киноэффектов',
        initialObjective: 'Тестовая цель',
        bounds: { width: 20, depth: 20 },
        entities: [
          { id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 } },
          { id: 'desk', kind: 'prop', position: { x: 0, y: 0, z: -4 } },
        ],
        rules: [
          {
            id: 'r-fx',
            once: true,
            conditions: [{ id: 'c1', source: 'elapsedSec', operator: 'gte', value: 1 }],
            actions: [
              {
                id: 'a-exp',
                type: 'explodeEntity',
                targetId: 'desk',
                slowMo: { scale: 0.3, durationMs: 1000 },
              },
              {
                id: 'a-atm',
                type: 'setAtmosphere',
                fogColor: 0x14060b,
                fogDensity: 0.031,
                ambientLightIntensity: 0.28,
                transitionSec: 0.7,
                ashEffect: true,
              },
              { id: 'a-fade', type: 'fadeScreen', opacity: 1 },
            ],
          },
        ],
      })

      expect(scenarios.timeScaleOverride.value).toBe(1)
      expect(scenarios.screenFade.value).toBe(0)

      scenarios.missionElapsedSec.value = 1.0
      await vi.advanceTimersByTimeAsync(0)

      expect(scenarios.timeScaleOverride.value).toBe(0.3)
      expect(scenarios.screenFade.value).toBe(1)
      expect(scenarios.atmosphereOverride.value?.ashEffect).toBe(true)

      await vi.advanceTimersByTimeAsync(1000)
      expect(scenarios.timeScaleOverride.value).toBe(1)

      // При перезапуске / остановке сценария все эффекты сбрасываются
      scenarios.stopScenario()
      expect(scenarios.screenFade.value).toBe(0)
      expect(scenarios.isCutscene.value).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('должен поддерживать автоматическое затемнение и восстановление экрана в setTimeScale (fadeInBefore / fadeOutAfter) и сброс при completeMission', async () => {
    vi.useFakeTimers()
    try {
      scenarios.loadScenario({
        id: 'slowmo-fade-test',
        previewBannerUrl: '',
        title: '[PRIMARY=Тест слоумо][SECONDARY=Затемнение]',
        initialObjective: 'Проверка слоумо',
        bounds: { width: 20, depth: 20 },
        entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 } }],
        rules: [
          {
            id: 'r-slowmo-fade',
            once: true,
            conditions: [{ id: 'c1', source: 'elapsedSec', operator: 'gte', value: 1 }],
            actions: [
              {
                id: 'a-slow',
                type: 'setTimeScale',
                scale: 0.25,
                durationMs: 1000,
                fade: { fadeInBefore: true, fadeOutAfter: true, opacity: 0.8 },
              },
              { id: 'a-wait', type: 'wait', ms: 1200 },
              { id: 'a-win', type: 'completeMission' },
            ],
          },
        ],
      })

      expect(scenarios.activeScenarioTitle.value).toBe('Тест слоумо (Затемнение)')
      expect(scenarios.screenFade.value).toBe(0)

      // 1. Включение слоумо включает затемнение (0.8)
      scenarios.missionElapsedSec.value = 1.0
      await vi.advanceTimersByTimeAsync(0)
      expect(scenarios.timeScaleOverride.value).toBe(0.25)
      expect(scenarios.screenFade.value).toBe(0.8)

      // 2. По окончании durationMs (1000 мс) слоумо и затемнение автоматически снимаются
      await vi.advanceTimersByTimeAsync(1000)
      expect(scenarios.timeScaleOverride.value).toBe(1)
      expect(scenarios.screenFade.value).toBe(0)

      // 3. Продвигаем игровое время миссии на +1.5 сек (после wait: 1200 мс) -> миссия завершена, screenFade = 0
      scenarios.missionElapsedSec.value = 2.5
      await vi.advanceTimersByTimeAsync(0)
      expect(scenarios.isMissionCompleted.value).toBe(true)
      expect(scenarios.screenFade.value).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('должен поддерживать действие damageEntity и условие сближения entity.distanceTo', async () => {
    vi.useFakeTimers()
    try {
      scenarios.loadScenario({
        id: 'distance-and-damage-test',
        previewBannerUrl: '',
        title: 'Тест дистанции и урона',
        initialObjective: 'Тест',
        bounds: { width: 20, depth: 20 },
        entities: [
          { id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 } },
          { id: 'boss', kind: 'enemy', position: { x: 0, y: 0, z: 10 }, hp: 200 },
          { id: 'npc', kind: 'prop', position: { x: 0, y: 0, z: 2 }, hp: 50 },
        ],
        rules: [
          {
            id: 'r-kill-npc-on-approach',
            once: true,
            logic: 'AND',
            conditions: [
              { id: 'c-tick', source: 'elapsedSec', operator: 'gte', value: 0 },
              {
                id: 'c-dist',
                source: 'entity.distanceTo',
                targetId: 'boss',
                otherId: 'npc',
                operator: 'lte',
                value: 3.0,
              },
            ],
            actions: [
              { id: 'a-dmg', type: 'damageEntity', targetId: 'npc', amount: 50 },
            ],
          },
        ],
      })

      // На дистанции 8м NPC жив
      expect(world.getEntity('npc')?.isAlive.value).toBe(true)

      // Сближаем босса до 2.5м (<= 3.0) и обновляем тик
      const boss = world.getEntity('boss')!
      boss.pos.z = 4.5
      scenarios.missionElapsedSec.value = 0.1
      await vi.advanceTimersByTimeAsync(0)

      // NPC погиб от damageEntity, но остался в мире (не despawn)
      expect(world.getEntity('npc')).toBeDefined()
      expect(world.getEntity('npc')?.isAlive.value).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('должен автоматически скрывать временное уведомление (showTransientDialog) по таймеру и не затирать сюжетный диалог', async () => {
    vi.useFakeTimers()
    try {
      scenarios.loadScenario({
        id: 'transient-dialog-test',
        previewBannerUrl: '',
        title: 'Тест автоскрытия уведомления',
        initialObjective: 'Тест',
        entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 } }],
        rules: [
          {
            id: 'r-story-dlg',
            once: true,
            logic: 'AND',
            conditions: [{ id: 'c-flag', source: 'flag', targetId: 'triggerStory', operator: 'eq', value: true }],
            actions: [
              { id: 'a-dlg', type: 'showDialog', speaker: 'Навигатор', text: 'Сюжетное сообщение' },
              { id: 'a-wait', type: 'wait', ms: 4000 },
              { id: 'a-clr', type: 'clearDialog' },
            ],
          },
        ],
      })

      // 1. Показываем временное уведомление (например, deniedMessage у закрытого шлюза)
      scenarios.showTransientDialog('Система безопасности', 'Объект закрыт.', 2500)
      expect(scenarios.dialog.value).toEqual({
        speaker: 'Система безопасности',
        text: 'Объект закрыт.',
      })

      // 2. По истечении 2500 мс уведомление автоматически исчезает
      await vi.advanceTimersByTimeAsync(2500)
      expect(scenarios.dialog.value).toBeNull()

      // 3. Повторно показываем уведомление и через 1000 мс запускаем сюжетный диалог
      scenarios.showTransientDialog('Система безопасности', 'Объект закрыт.', 2500)
      await vi.advanceTimersByTimeAsync(1000)
      world.flag('triggerStory', false).value = true
      expect(scenarios.dialog.value).toEqual({
        speaker: 'Навигатор',
        text: 'Сюжетное сообщение',
      })

      // 4. Через ещё 1600 мс (2600 мс с момента показа уведомления) старый таймер НЕ закрывает сюжетный диалог
      await vi.advanceTimersByTimeAsync(1600)
      expect(scenarios.dialog.value).toEqual({
        speaker: 'Навигатор',
        text: 'Сюжетное сообщение',
      })

      // 5. Проверка досрочного закрытия по Enter (skipActiveDialog)
      scenarios.showTransientDialog('Система безопасности', 'Закрытое заведение.', 2500)
      scenarios.skipActiveDialog()
      expect(scenarios.dialog.value).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('должен рассчитывать время автоскрытия showTransientDialog по длине текста и не затирать сюжетный диалог', async () => {
    vi.useFakeTimers()
    try {
      scenarios.loadScenario({
        id: 'transient-dialog-test',
        previewBannerUrl: '',
        title: 'Тест автоскрытия уведомления',
        initialObjective: 'Тест',
        entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 } }],
        rules: [
          {
            id: 'r-story-dlg',
            once: true,
            logic: 'AND',
            conditions: [{ id: 'c-flag', source: 'flag', targetId: 'triggerStory', operator: 'eq', value: true }],
            actions: [
              { id: 'a-dlg', type: 'showDialog', speaker: 'Навигатор', text: 'Сюжетное сообщение' },
              { id: 'a-wait', type: 'wait', ms: 4000 },
              { id: 'a-clr', type: 'clearDialog' },
            ],
          },
        ],
      })

      // 1. Короткое сообщение («Объект закрыт.» — 15 символов -> срабатывает минимум 2600 мс)
      scenarios.showTransientDialog('Система безопасности', 'Объект закрыт.')
      expect(scenarios.dialog.value?.text).toBe('Объект закрыт.')

      await vi.advanceTimersByTimeAsync(2600)
      expect(scenarios.dialog.value).toBeNull()

      // 2. Длинное сообщение (80 символов -> 55 * 55 + 1200 + 25 * 78 = 6175 мс)
      const longMsg = 'Ворота загона заперты на амбарный замок! Найдите ключ на заправке к востоку.'
      scenarios.showTransientDialog('Система безопасности', longMsg)

      // Через 3000 мс длинное уведомление ещё на экране
      await vi.advanceTimersByTimeAsync(3000)
      expect(scenarios.dialog.value?.text).toBe(longMsg)

      // По истечении полных 6175 мс — закрывается
      await vi.advanceTimersByTimeAsync(3250)
      expect(scenarios.dialog.value).toBeNull()

      // 3. Сюжетный диалог не затирается таймером старого уведомления
      scenarios.showTransientDialog('Система безопасности', 'Объект закрыт.')
      await vi.advanceTimersByTimeAsync(1000)
      world.flag('triggerStory', false).value = true
      expect(scenarios.dialog.value?.text).toBe('Сюжетное сообщение')

      await vi.advanceTimersByTimeAsync(2000)
      expect(scenarios.dialog.value?.text).toBe('Сюжетное сообщение')
    } finally {
      vi.useRealTimers()
    }
  })

  it('должен предзагружать уникальные 3D-модели (meta.modelUrl) из entities и правил spawnEntity при загрузке сценария', () => {
    const modelCache = engine.inject(ModelCacheService)
    const preloadSpy = vi.spyOn(modelCache, 'preload').mockResolvedValue(undefined)

    scenarios.loadScenario({
      id: 'model-preload-test',
      previewBannerUrl: 'https://pravosleva.pro',
      title: 'Тест предзагрузки моделей',
      initialObjective: 'Старт',
      entities: [
        { id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 },
        {
          id: 'static-android',
          kind: 'prop',
          prefab: 'gltf-model',
          position: { x: 0, y: 0, z: -4 },
          meta: { modelUrl: 'https://example.com/1' },
        },
        {
          id: 'duplicate-android',
          kind: 'prop',
          prefab: 'gltf-model',
          position: { x: 2, y: 0, z: -4 },
          meta: { modelUrl: 'https://example.com/1' },
        },
      ],
      rules: [
        {
          id: 'spawn-boss-rule',
          once: true,
          logic: 'AND',
          conditions: [{ id: 'c1', source: 'elapsedSec', operator: 'gte', value: 10 }],
          actions: [
            {
              id: 'a-spawn',
              type: 'spawnEntity',
              spec: {
                id: 'spawned-mech',
                kind: 'enemy',
                prefab: 'gltf-model',
                position: { x: 4, y: 0, z: -4 },
                hp: 300,
                meta: { modelUrl: 'https://example.com/0' },
              },
            },
          ],
        },
      ],
    })

    expect(preloadSpy).toHaveBeenCalledTimes(1)
    expect(preloadSpy).toHaveBeenCalledWith([
      'https://example.com/1',
      'https://example.com/0',
    ])
  })

  it('не должен вызывать modelCache.preload, если в сценарии нет сущностей с meta.modelUrl', () => {
    const modelCache = engine.inject(ModelCacheService)
    const preloadSpy = vi.spyOn(modelCache, 'preload').mockResolvedValue(undefined)

    scenarios.loadScenario({
      id: 'no-models-test',
      previewBannerUrl: 'https://pravosleva.pro',
      title: 'Обычная миссия без glb',
      initialObjective: 'Старт',
      entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 }],
      rules: [],
    })

    expect(preloadSpy).not.toHaveBeenCalled()
  })

})
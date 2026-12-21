import { BaseREServiceEnhanced, type CleanupFn } from '@pravosleva/reactive-engine'
import { ArenaBounds, WorldService, type EntitySpec } from '../core/WorldService'
import { SoundService } from '~/core/SoundService'
import { ALL_BUILT_IN_MISSIONS } from './ScenarioEditorService'

export type ConditionOperator = 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte'

export interface ScenarioCondition {
  id: string
  source: 'entity.hp' | 'entity.isAlive' | 'entity.state' | 'flag' | 'playerZone' | 'elapsedSec'
  targetId?: string
  operator: ConditionOperator
  value: string | number | boolean
}

export type ScenarioAction =
  | { id: string; type: 'setObjective'; text: string; soundUrl?: string }
  | { id: string; type: 'showDialog'; speaker: string; text: string; soundUrl?: string }
  | { id: string; type: 'clearDialog' }
  | { id: string; type: 'wait'; ms: number }
  | { id: string; type: 'setEntityState'; targetId: string; state: string; soundUrl?: string }
  | { id: string; type: 'playSound'; soundUrl: string }

  | { id: string; type: 'setFlag'; key: string; value: string | number | boolean }
  | { id: string; type: 'spawnEntity'; spec: EntitySpec }
  | { id: string; type: 'despawnEntity'; targetId: string }
  | {
      id: string
      type: 'completeMission'
      nextMissionId?: string
      victoryScreen?: MissionVictoryConfig
    }
  | {
      id: string
      type: 'changeMusic'
      musicUrl: string
      volume?: number
      loop?: boolean
    }
  | { id: string; type: 'explodeEntity'; targetId: string; color?: number; soundUrl?: string }
  | {
      id: string
      type: 'setAtmosphere'
      fogColor?: number
      fogDensity?: number
      ambientLightIntensity?: number
      transitionSec?: number
    }

export interface ScenarioContext {
  world: WorldService
  signal: AbortSignal
  setObjective: (text: string) => void
  showDialog: (speaker: string, text: string) => void
  clearDialog: () => void
  showScopedDialog?: (speaker: string, text: string) => number
  clearScopedDialog?: (token: number) => void
  playSound?: (url: string) => void
  changeMusic?: (url: string, volume?: number, loop?: boolean) => void
  explodeEntity?: (targetId: string, color?: number, soundUrl?: string) => void
  wait: (ms: number) => Promise<void>
  completeMission: (nextMissionId?: string, victoryScreen?: MissionVictoryConfig) => void
  setAtmosphere?: (cfg: {
    fogColor?: number
    fogDensity?: number
    ambientLightIntensity?: number
    transitionSec?: number
  }) => void
}

export interface ScenarioRule {
  id: string
  name?: string
  once?: boolean
  /** Программное условие (для кода) */
  when?: (world: WorldService) => boolean
  /** Программный обработчик (для кода) */
  run?: (ctx: ScenarioContext) => Promise<void> | void
  /** Декларативные условия (для визуального редактора и JSON) */
  logic?: 'AND' | 'OR'
  conditions?: ScenarioCondition[]
  /** Декларативная цепочка действий (для визуального редактора и JSON) */
  actions?: ScenarioAction[]
}

export interface MissionVictoryConfig {
  /** Заголовок экрана успеха (например: «Сектор зачищен!») */
  title?: string
  /** Сопроводительный текст или итоги брифинга */
  message?: string
  /** Опциональный URL изображения для баннера */
  bannerUrl?: string
  /** Целевой URL для перехода в новой вкладке при клике на баннер */
  bannerLinkUrl?: string
  /** Текст на кнопке перехода дальше (по умолчанию «Продолжить →») */
  continueLabel?: string
  victorySoundUrl?: string
}

export interface MissionDefeatConfig {
  title?: string
  message?: string
  retryLabel?: string
  defeatSoundUrl?: string
}
export type SkyPreset = 'night' | 'moonlight' | 'sunset' | 'sunrise'

export interface DayNightTransitionConfig {
  /** Секунда миссии, на которой начинается закат/сгущение тьмы (например, 15) */
  startSec: number
  /** Длительность перехода из дня в глухую ночь в секундах (например, 30) */
  durationSec: number
  /** Конечный цвет неба/тумана ночью (по умолчанию 0x090b10) */
  nightFogColor?: number
  /** Конечная плотность тумана ночью (по умолчанию 0.032) */
  nightFogDensity?: number
  /** Конечный множитель света ночью (по умолчанию 0.35) */
  nightAmbientIntensity?: number
  /** Включает падающие хлопья пепла в воздухе (атмосфера Сайлент-Хилл) */
  ashEffect?: boolean
  /** Плавная смена освещения из дневного/пасмурного в ночное по ходу миссии */
  dayNightTransition?: DayNightTransitionConfig
}

export interface ScenarioDefinition {
  id: string
  previewBannerUrl: string
  /** Если true — миссия отображается в кампании только при активном IS_DEBUG_MODE */
  isForDebugMode?: boolean
  title: string
  initialObjective: string
  /** Показывать ли тактический радар-миникарту в HUD (по умолчанию true) */
  showRadar?: boolean
  ambientMusicUrl?: string
  ambientMusicVolume?: number
  keepAmbientOnVictory?: boolean
  nextMissionId?: string
  /** Лимит времени на уровень в секундах (опционально) */
  timeLimitSec?: number
  victoryScreen?: MissionVictoryConfig
  /** Настраиваемый экран проигрыша (при гибели или истечении таймера) */
  defeatScreen?: MissionDefeatConfig
  bounds?: ArenaBounds
  entities: EntitySpec[]
  rules: ScenarioRule[]
  /** Доступен ли плазмоган со старта миссии (по умолчанию false) */
  unlockPlasma?: boolean
  /** Высота камеры в режиме вида сверху (по умолчанию 14, ограничивается диапазоном 8..24) */
  topDownCameraHeight?: number
  /** Зацикливать ли стартовую фоновую музыку (по умолчанию true) */
  ambientMusicLoop?: boolean
  /** Цвет и плотность атмосферного тумана (THREE.FogExp2) */
  fogColor?: number
  fogDensity?: number
  /** Множитель общего освещения уровня (1.0 по умолчанию, 0.55 для мрачных локаций) */
  ambientLightIntensity?: number
  /** Пресет небесного светила и атмосферного света (луна, вечерняя заря, рассвет) */
  skyPreset?: SkyPreset
  /** Включает падающие хлопья пепла в воздухе (атмосфера Сайлент-Хилл) */
  ashEffect?: boolean
  /** Плавная смена освещения из дневного/пасмурного в ночное по ходу миссии */
  dayNightTransition?: DayNightTransitionConfig
  unlockMinigun?: boolean
}

function compareValues(
  actual: unknown,
  operator: ConditionOperator,
  expected: string | number | boolean
): boolean {
  switch (operator) {
    case 'eq':
      return actual === expected
    case 'neq':
      return actual !== expected
    case 'gt':
      return Number(actual) > Number(expected)
    case 'lt':
      return Number(actual) < Number(expected)
    case 'gte':
      return Number(actual) >= Number(expected)
    case 'lte':
      return Number(actual) <= Number(expected)
    default:
      return false
  }
}

export function evaluateConditions(
  world: WorldService,
  conditions: ScenarioCondition[],
  logic: 'AND' | 'OR' = 'AND',
  elapsedSec = 0
): boolean {
  if (conditions.length === 0) return false

  const checkSingle = (cond: ScenarioCondition): boolean => {
    switch (cond.source) {
      case 'elapsedSec':
        return compareValues(elapsedSec, cond.operator, cond.value)
      case 'playerZone':
        return compareValues(world.playerZone.value, cond.operator, cond.value)
        return compareValues(world.playerZone.value, cond.operator, cond.value)
      case 'flag': {
        if (!cond.targetId) return false
        return compareValues(world.flag(cond.targetId, false).value, cond.operator, cond.value)
      }
      case 'entity.hp': {
        if (!cond.targetId) return false
        void world.entityIds.value // Подписываем эффект на появление/удаление сущностей
        const entity = world.getEntity(cond.targetId)
        return entity ? compareValues(entity.hp.value, cond.operator, cond.value) : false
      }
      case 'entity.isAlive': {
        if (!cond.targetId) return false
        void world.entityIds.value
        const entity = world.getEntity(cond.targetId)
        return entity ? compareValues(entity.isAlive.value, cond.operator, cond.value) : false
      }
      case 'entity.state': {
        if (!cond.targetId) return false
        void world.entityIds.value
        const entity = world.getEntity(cond.targetId)
        return entity ? compareValues(entity.state.value, cond.operator, cond.value) : false
      }
      default:
        return false
    }
  }

  return logic === 'AND' ? conditions.every(checkSingle) : conditions.some(checkSingle)
}

async function executeActions(actions: ScenarioAction[], ctx: ScenarioContext): Promise<void> {
  let lastActionWasDialog = false
  let activeDialogToken = -1

  for (let i = 0; actions.length > i; i++) {
    if (ctx.signal.aborted) return
    const action = actions[i]

    switch (action.type) {
      case 'setObjective':
        ctx.setObjective(action.text)
        lastActionWasDialog = false
        break
      case 'showDialog':
        if (ctx.showScopedDialog) {
          activeDialogToken = ctx.showScopedDialog(action.speaker, action.text)
        } else {
          ctx.showDialog(action.speaker, action.text)
        }
        lastActionWasDialog = true
        break
      case 'clearDialog':
        if (ctx.clearScopedDialog && activeDialogToken !== -1) {
          ctx.clearScopedDialog(activeDialogToken)
        } else {
          ctx.clearDialog()
        }
        activeDialogToken = -1
        lastActionWasDialog = false
        break
      case 'wait': {
        const nextAction = actions[i + 1]
        const isDialogReadPause =
          lastActionWasDialog &&
          (nextAction?.type === 'clearDialog' || nextAction?.type === 'showDialog')

        const effectiveMs = isDialogReadPause
          ? Math.max(4200, Math.round(action.ms * 1.5))
          : action.ms

        await ctx.wait(effectiveMs)
        lastActionWasDialog = false
        break
      }
      case 'setEntityState': {
        const entity = ctx.world.getEntity(action.targetId)
        if (entity) {
          if (action.soundUrl) {
            entity.meta.openSoundUrl = action.soundUrl
          }
          entity.state.value = action.state
        }
        lastActionWasDialog = false
        break
      }
      case 'playSound': {
        ctx.playSound?.(action.soundUrl)
        lastActionWasDialog = false
        break
      }
      case 'changeMusic': {
        ctx.changeMusic?.(action.musicUrl, action.volume, action.loop)
        lastActionWasDialog = false
        break
      }
      case 'setFlag':
        ctx.world.flag(action.key, action.value).value = action.value
        lastActionWasDialog = false
        break
      case 'spawnEntity':
        ctx.world.spawn(action.spec)
        lastActionWasDialog = false
        break
      case 'despawnEntity':
        ctx.world.despawn(action.targetId)
        lastActionWasDialog = false
        break
      case 'explodeEntity':
        ctx.explodeEntity?.(action.targetId, action.color, action.soundUrl)
        lastActionWasDialog = false
        break
      case 'completeMission':
        ctx.completeMission(action.nextMissionId, action.victoryScreen)
        lastActionWasDialog = false
        break
      case 'setAtmosphere': {
        ctx.setAtmosphere?.({
          fogColor: action.fogColor,
          fogDensity: action.fogDensity,
          ambientLightIntensity: action.ambientLightIntensity,
          transitionSec: action.transitionSec,
        })
        lastActionWasDialog = false
        break
      }
    }
  }
}


export class ScenarioService extends BaseREServiceEnhanced {
  private readonly world = this.engine.inject(WorldService)
  private readonly sound = this.engine.inject(SoundService)
  public readonly activeScenario = this.engine.signal<ScenarioDefinition | null>(null)
  public readonly activeScenarioTitle = this.engine.signal<string>('')
  public readonly currentObjective = this.engine.signal<string>('')
  public readonly dialog = this.engine.signal<{ speaker: string; text: string } | null>(null)
    public readonly lastExplosion = this.engine.signal<{
    id: string
    x: number
    y: number
    z: number
    color: number
  } | null>(null)
  public readonly triggeredRuleIds = this.engine.signal<string[]>([])
  private ruleDisposers: CleanupFn[] = []
  private abortController: AbortController | null = null
  public readonly isMissionCompleted = this.engine.signal<boolean>(false)
  public readonly nextMissionId = this.engine.signal<string | null>(null)
  public readonly activeVictoryScreen = this.engine.signal<MissionVictoryConfig | null>(null)

  public readonly remainingTimeSec = this.engine.signal<number | null>(null)
  public readonly isTimeExpired = this.engine.signal<boolean>(false)
  public readonly activeDefeatScreen = this.engine.signal<MissionDefeatConfig | null>(null)

  public readonly missionElapsedSec = this.engine.signal<number>(0)
    /** Увеличивается на 1 при каждом запуске/перезапуске сценария (для чистого сброса статистики) */
  public readonly scenarioRunId = this.engine.signal<number>(0)

  private dialogToken = 0

  public loadScenario(def: ScenarioDefinition): void {
    const wasPrevMusicKept =
      Boolean(this.activeScenario.value?.keepAmbientOnVictory) &&
      this.isMissionCompleted.value

    this.scenarioRunId.value += 1
    this.missionElapsedSec.value = 0
    this.stopScenario()

    const controller = new AbortController()
    this.abortController = controller

    this.world.clearWorld()
    this.engine.batch(() => {
      const cleanTitle = def.title
        .replace(/\[PRIMARY=([^\]]+)\]/g, '$1')
        .replace(/\[SECONDARY=([^\]]+)\]/g, ' ($1)')
        .trim()

      this.activeScenario.value = def
      this.activeScenarioTitle.value = cleanTitle
      this.currentObjective.value = def.initialObjective
      this.dialog.value = null
      this.triggeredRuleIds.value = []
      this.isMissionCompleted.value = false
      this.nextMissionId.value = def.nextMissionId ?? null
      this.activeVictoryScreen.value = def.victoryScreen ? { ...def.victoryScreen } : null
      this.remainingTimeSec.value = typeof def.timeLimitSec === 'number' ? def.timeLimitSec : null
      this.isTimeExpired.value = false
      this.activeDefeatScreen.value = def.defeatScreen ? { ...def.defeatScreen } : null
      this.atmosphereOverride.value = null
    })

    // -- Sounds preloading
    const soundUrls = new Set<string>()
    if (def.ambientMusicUrl) {
      soundUrls.add(def.ambientMusicUrl)
    }
    if (def.victoryScreen?.victorySoundUrl) {
      soundUrls.add(def.victoryScreen.victorySoundUrl)
    }

    for (const spec of def.entities) {
      if (typeof spec.meta?.openSoundUrl === 'string' && spec.meta.openSoundUrl) {
        soundUrls.add(spec.meta.openSoundUrl)
      }
    }

    for (const rule of def.rules) {
      for (const action of rule.actions ?? []) {
        if ('soundUrl' in action && typeof action.soundUrl === 'string' && action.soundUrl) {
          soundUrls.add(action.soundUrl)
        }
        if (action.type === 'changeMusic' && action.musicUrl) {
          soundUrls.add(action.musicUrl)
        }
        if (action.type === 'completeMission' && action.victoryScreen?.victorySoundUrl) {
          soundUrls.add(action.victoryScreen.victorySoundUrl)
        }
      }
    }

    if (def.nextMissionId) {
      const nextMission = ALL_BUILT_IN_MISSIONS.find((m) => m.id === def.nextMissionId)
      if (nextMission?.ambientMusicUrl) {
        soundUrls.add(nextMission.ambientMusicUrl)
      }
    }

    if (soundUrls.size > 0) {
      this.sound.preloadAudio(Array.from(soundUrls))
    }

    if (def.ambientMusicUrl) {
      this.sound.playAmbientMusic(
        def.ambientMusicUrl,
        def.ambientMusicVolume ?? 0.25,
        def.ambientMusicLoop ?? true
      )
    } else if (!wasPrevMusicKept) {
      this.sound.stopMusic()
    }
    // --

    for (const spec of def.entities) {
      this.world.spawn(spec)
    }

    const ctx: ScenarioContext = {
      world: this.world,
      signal: controller.signal,
      setObjective: (text) => {
        if (!controller.signal.aborted) this.currentObjective.value = text
      },
      showDialog: (speaker, text) => {
        if (!controller.signal.aborted) {
          this.dialogToken += 1
          this.dialog.value = { speaker, text }
        }
      },
      clearDialog: () => {
        if (!controller.signal.aborted) {
          this.dialogToken += 1
          this.dialog.value = null
        }
      },
      showScopedDialog: (speaker, text) => {
        if (controller.signal.aborted) return -1
        const token = ++this.dialogToken
        this.dialog.value = { speaker, text }
        return token
      },
      clearScopedDialog: (token) => {
        if (!controller.signal.aborted && this.dialogToken === token) {
          this.dialog.value = null
        }
      },
      playSound: (url) => {
        if (!controller.signal.aborted) this.sound.playAudioUrl(url)
      },
      changeMusic: (url, volume, loop = true) => {
        if (url) {
          this.sound.playAmbientMusic(url, volume ?? 0.35, loop)
        } else {
          this.sound.stopMusic()
        }
      },
      wait: (ms) =>
        new Promise<void>((resolve, reject) => {
          if (controller.signal.aborted) {
            reject(new DOMException('Scenario aborted', 'AbortError'))
            return
          }
          if (0 >= ms) {
            resolve()
            return
          }

          const targetSec = ms / 1000
          const startElapsed = this.missionElapsedSec.value
          let fallbackAccumulatedMs = 0
          let lastTickMs = Date.now()
          let settled = false

          const cleanup = () => {
            settled = true
            disposeElapsed()
            clearInterval(fallbackTimer)
            controller.signal.removeEventListener('abort', onAbort)
          }

          const onAbort = () => {
            if (settled) return
            cleanup()
            reject(new DOMException('Scenario aborted', 'AbortError'))
          }

          // 1. Основной режим (в реальной игре): считаем только активное игровое время миссии (пауза не учитывается)
          const disposeElapsed = this.engine.effect(() => {
            const currentElapsed = this.missionElapsedSec.value
            if (!settled && currentElapsed - startElapsed >= targetSec) {
              cleanup()
              resolve()
            }
          })

          // 2. Резервный режим (только для юнит-тестов без LoopService, когда missionElapsedSec === 0)
          const fallbackTimer = setInterval(() => {
            if (settled) return
            const now = Date.now()
            const dtMs = now - lastTickMs
            lastTickMs = now

            // Если игровой цикл уже отсчитывал игровое время (missionElapsedSec > 0),
            // значит время управляется только через missionElapsedSec и останавливается на паузе
            if (this.missionElapsedSec.value > 0) return

            fallbackAccumulatedMs += dtMs
            if (fallbackAccumulatedMs >= ms) {
              cleanup()
              resolve()
            }
          }, 50)

          controller.signal.addEventListener('abort', onAbort, { once: true })
        }),
      completeMission: (nextId?: string, overrideScreen?: MissionVictoryConfig) => {
        if (controller.signal.aborted) return
        if (nextId) this.nextMissionId.value = nextId
        if (overrideScreen) {
          this.activeVictoryScreen.value = {
            ...(this.activeVictoryScreen.value ?? {}),
            ...overrideScreen,
          }
        }
        this.isMissionCompleted.value = true
      },
      explodeEntity: (targetId: string, color = 0x38bdf8, soundUrl?: string) => {
        if (controller.signal.aborted) return
        const entity = this.world.getEntity(targetId)
        if (!entity) return
        const pos = { x: entity.pos.x, y: entity.pos.y, z: entity.pos.z }
        if (soundUrl) {
          this.sound.playAudioUrl(soundUrl)
        } else {
          this.sound.playExplosion()
        }
        this.lastExplosion.value = {
          id: `${targetId}-${Date.now()}`,
          x: pos.x,
          y: pos.y + 0.9,
          z: pos.z,
          color,
        }
        this.world.despawn(targetId)
      },
      setAtmosphere: (cfg) => {
        if (controller.signal.aborted) return
        this.atmosphereOverride.value = {
          fogColor: cfg.fogColor,
          fogDensity: cfg.fogDensity,
          ambientLightIntensity: cfg.ambientLightIntensity,
          transitionSec: Math.max(0.05, Number(cfg.transitionSec ?? 1.8)),
        }
      },

    }

    this.world.setBounds({
      width: def.bounds?.width ?? 24,
      depth: def.bounds?.depth ?? 28,
      walkableZones: def.bounds?.walkableZones,
      showBorder: def.bounds?.showBorder ?? true,
      borderColor: def.bounds?.borderColor ?? 0x38bdf8,
    })

        for (const rule of def.rules) {
      const once = rule.once ?? true
      let hasFired = false
      let isRunning = false

      const dispose = this.engine.effect(() => {
        if (controller.signal.aborted) return
        if (once && hasFired) return

        // 1. Всегда вычисляем условие ДО проверки isRunning, чтобы не терять реактивные подписки!
        const matched = rule.when
          ? rule.when(this.world)
          : evaluateConditions(
              this.world,
              rule.conditions ?? [],
              rule.logic ?? 'AND',
              this.missionElapsedSec.value
            )

        if (!matched || isRunning) return

        hasFired = true
        isRunning = true

        this.engine.untrack(() => {
          this.triggeredRuleIds.value = [...this.triggeredRuleIds.value, rule.id]

          const runAndRelease = async () => {
            try {
              if (rule.run) {
                await rule.run(ctx)
              } else {
                await executeActions(rule.actions ?? [], ctx)
              }
            } finally {
              isRunning = false
            }
          }

          runAndRelease().catch((err: unknown) => {
            if ((err as { name?: string })?.name !== 'AbortError') {
              console.error(`[ScenarioRule:${rule.id}]`, err)
            }
          })
        })
      })

      this.ruleDisposers.push(dispose)
    }

  }

  public stopScenario(): void {
    this.abortController?.abort()
    this.abortController = null

    for (const dispose of this.ruleDisposers) {
      dispose()
    }
    this.ruleDisposers = []
  }

  public destroy(): void {
    this.stopScenario()
  }

  public readonly atmosphereOverride = this.engine.signal<{
    fogColor?: number
    fogDensity?: number
    ambientLightIntensity?: number
    transitionSec: number
  } | null>(null)
}

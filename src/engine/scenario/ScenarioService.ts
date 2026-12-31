import { BaseREServiceEnhanced, type CleanupFn } from '@pravosleva/reactive-engine'
import { ArenaBounds, WorldService, type EntitySpec } from '../core/WorldService'
import { SoundService } from '~/engine/core/SoundService'
import { I18nService, type LocalizedString } from '../core/I18nService'
import { ALL_BUILT_IN_MISSIONS } from './ScenarioEditorService'
import { formatCleanMissionTitle } from './missionTitle'
import { UiThemeId } from '../core/storageVersion'
import { ModelCacheService } from '../render/ModelCacheService'

export type ConditionOperator = 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte'

/** Единый расчёт времени чтения сообщения на основе длины текста (минимум 2600 мс для коротких уведомлений) */
function computeReadDurationMs(textLength: number, minMs = 4200, baseMs = 0): number {
  const byLengthMs = textLength > 0 ? textLength * 55 + 1200 : 0
  return Math.max(minMs, baseMs, byLengthMs)
}

export interface ScenarioCondition {
  id: string
  source:
    | 'entity.hp'
    | 'entity.isAlive'
    | 'entity.state'
    | 'entity.distanceTo'
    | 'flag'
    | 'playerZone'
    | 'elapsedSec'
  targetId?: string
  otherId?: string
  operator: ConditionOperator
  value: string | number | boolean
}

export interface SlowMoFadeConfig {
  /** Затемнить экран в начале замедления времени (`true` — плавно/сразу наложить затемнение) */
  fadeInBefore?: boolean
  /** Убрать затемнение экрана сразу после окончания слоумо (`true` — сбросить `screenFade` в `0`) */
  fadeOutAfter?: boolean
  /** Целевая непрозрачность затемнения экрана от `0` до `1` (по умолчанию `0.85`) */
  opacity?: number
}

/** Декларативное действие сценарного правила, выполняемое последовательно в рамках цепочки `actions` */
export type ScenarioAction =
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Обновить текст текущей боевой задачи (Objective) в HUD */
      type: 'setObjective'
      /** Локализованный текст новой задачи */
      text: LocalizedString
      /** Опциональный URL звукового эффекта при обновлении задачи */
      soundUrl?: string
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Показать реплику диалога или радиосообщение внизу экрана */
      type: 'showDialog'
      /** Имя или позывной говорящего */
      speaker: LocalizedString
      /** Локализованный текст реплики */
      text: LocalizedString
      /** Опциональный URL озвучки или звукового сигнала вызова */
      soundUrl?: string
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Скрыть текущее активное окно диалога */
      type: 'clearDialog'
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Приостановить выполнение цепочки действий на заданное время (для реплик автоматически адаптируется под длину текста и пропускается по клику/пробелу) */
      type: 'wait'
      /** Базовая длительность паузы в миллисекундах */
      ms: number
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Изменить состояние сущности мира (например, открыть дверь `'open'`, активировать терминал `'hacked'` или сбросить в `'idle'`) */
      type: 'setEntityState'
      /** ID целевой сущности в `WorldService` */
      targetId: string
      /** Новое строковое состояние (`entity.state.value`) */
      state: string
      /** Опциональный URL звука (например, звук открытия гермошлюза, сохраняется в `meta.openSoundUrl`) */
      soundUrl?: string
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Воспроизвести одиночный звуковой эффект по URL */
      type: 'playSound'
      /** Прямой URL аудиофайла */
      soundUrl: string
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Установить или обновить глобальный флаг миссии (`world.flag(key)`) */
      type: 'setFlag'
      /** Имя флага (используется в условиях `source: 'flag'`) */
      key: string
      /** Значение флага (`boolean`, `number` или `string`) */
      value: string | number | boolean
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Создать (заспавнить) новую сущность в игровом мире */
      type: 'spawnEntity'
      /** Полная спецификация создаваемой сущности (враг, проп, триггер, пикап и т.д.) */
      spec: EntitySpec
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Удалить сущность и её 3D-модель из игрового мира */
      type: 'despawnEntity'
      /** ID удаляемой сущности */
      targetId: string
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Завершить текущую миссию победой и показать экран итогов */
      type: 'completeMission'
      /** Опциональное переопределение ID следующей миссии кампании */
      nextMissionId?: string
      /** Опциональное переопределение заголовка, текста и кнопки экрана победы */
      victoryScreen?: MissionVictoryConfig
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Сменить или остановить фоновую музыку уровня */
      type: 'changeMusic'
      /** URL нового музыкального трека (пустая строка — остановить музыку) */
      musicUrl: string
      /** Громкость воспроизведения от `0` до `1` (по умолчанию `0.35`) */
      volume?: number
      /** Зацикливать ли воспроизведение трека (по умолчанию `true`) */
      loop?: boolean
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Взорвать и удалить сущность со вспышкой света, разлётом обломков и тряской камеры */
      type: 'explodeEntity'
      /** ID взрываемой сущности */
      targetId: string
      /** Цвет искр и вспышки взрыва в HEX-формате (по умолчанию `0x38bdf8`) */
      color?: number
      /** Опциональный URL кастомного звука взрыва */
      soundUrl?: string
      /** Опциональное кинематографичное замедление времени (слоумо) в момент взрыва */
      slowMo?: {
        /** Множитель скорости времени (`0.05..2.5`, например `0.35`) */
        scale: number
        /** Длительность слоумо в миллисекундах */
        durationMs: number
        /** Настройки затемнения экрана на время слоумо */
        fade?: SlowMoFadeConfig
      }
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Плавно изменить туман, освещение и погодные эффекты уровня */
      type: 'setAtmosphere'
      /** Целевой цвет неба и тумана в HEX-формате */
      fogColor?: number
      /** Целевая плотность экспоненциального тумана (`0` — без тумана, `0.01..0.05` — густой туман) */
      fogDensity?: number
      /** Целевой множитель общего освещения сцены */
      ambientLightIntensity?: number
      /** Длительность плавного перехода атмосферы в секундах (по умолчанию `1.8`) */
      transitionSec?: number
      /** Включить/выключить падающие хлопья пепла в воздухе */
      ashEffect?: boolean
      /** Включить/выключить дождь */
      rainEffect?: boolean
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Захватить и сфокусировать камеру на цели или точке на карте (включает режим кат-сцены `isCutscene`) */
      type: 'focusCamera'
      /** ID сущности мира, за координатами которой нужно сфокусироваться (если задан, переопределяет `x` и `z`) */
      targetId?: string
      /** Мировая координата X целевой точки фокусировки (используется, если не задан `targetId`) */
      x: number
      /** Мировая координата Z целевой точки фокусировки (используется, если не задан `targetId`) */
      z: number
      /** Длительность удержания фокуса камеры и режима кат-сцены (`isCutscene`) в миллисекундах (минимум 200 мс) */
      durationMs: number
      /** Множитель высоты камеры относительно `topDownCameraHeight` в режиме вида сверху (по умолчанию `0.85`; `< 1` — приближение) */
      heightScale?: number
      /** Скорость поворота взгляда (в FPS) и плавности перелёта (в Top-Down) к цели (по умолчанию `3.0`; меньше — плавнее) */
      turnSpeed?: number
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Установить уровень затемнения экрана поверх 3D-сцены (`screenFade`) */
      type: 'fadeScreen'
      /** Целевая непрозрачность затемнения от `0` (полностью прозрачно) до `1` (чёрный экран) */
      opacity: number
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Изменить скорость течения игрового времени (эффект слоумо / ускорения) */
      type: 'setTimeScale'
      /** Множитель скорости времени в диапазоне `0.05..2.5` (`1` — нормальная скорость) */
      scale: number
      /** Длительность эффекта в миллисекундах (если не задана, действует до следующего вызова `setTimeScale` или конца миссии) */
      durationMs?: number
      /** Настройки затемнения экрана на время действия эффекта */
      fade?: SlowMoFadeConfig
    }
  | {
      /** Уникальный идентификатор действия в рамках правила */
      id: string
      /** Нанести прямой урон указанной сущности (игроку, врагу или разрушаемому объекту) */
      type: 'damageEntity'
      /** ID сущности, получающей урон */
      targetId: string
      /** Количество единиц урона */
      amount: number
    }
export interface ScenarioContext {
  world: WorldService
  signal: AbortSignal
  setObjective: (text: LocalizedString) => void
  showDialog: (speaker: LocalizedString, text: LocalizedString) => void
  clearDialog: () => void
  showScopedDialog?: (speaker: LocalizedString, text: LocalizedString) => number
  clearScopedDialog?: (token: number) => void
  playSound?: (url: string) => void
  changeMusic?: (url: string, volume?: number, loop?: boolean) => void
  explodeEntity?: (targetId: string, color?: number, soundUrl?: string) => void
  wait: (ms: number, canSkipOnDialog?: boolean) => Promise<void>
  completeMission: (nextMissionId?: string, victoryScreen?: MissionVictoryConfig) => void
  setAtmosphere?: (cfg: {
    fogColor?: number
    fogDensity?: number
    ambientLightIntensity?: number
    transitionSec?: number
    ashEffect?: boolean
    rainEffect?: boolean
  }) => void
  /**
   * Активирует режим кат-сцены и переводит фокус камеры в заданную мировую точку.
   * @param x Мировая координата X цели
   * @param z Мировая координата Z цели
   * @param durationMs Длительность удержания фокуса в миллисекундах
   * @param heightScale Множитель высоты камеры в виде сверху (по умолчанию `0.85`)
   * @param turnSpeed Скорость поворота и перелёта камеры к цели (по умолчанию `3.0`)
   */
  focusCamera?: (x: number, z: number, durationMs: number, heightScale?: number, turnSpeed?: number) => void
  setTimeScale?: (scale: number, durationMs?: number, fade?: SlowMoFadeConfig) => void
  fadeScreen?: (opacity: number) => void
  getDialogTextLength?: () => number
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
  title?: LocalizedString
  /** Сопроводительный текст или итоги брифинга */
  message?: LocalizedString
  /** Опциональный URL изображения для баннера */
  bannerUrl?: string
  /** Целевой URL для перехода в новой вкладке при клике на баннер */
  bannerLinkUrl?: string
  /** Текст на кнопке перехода дальше (по умолчанию «Продолжить →») */
  continueLabel?: LocalizedString
  victorySoundUrl?: string
}

export interface MissionDefeatConfig {
  title?: LocalizedString
  message?: LocalizedString
  retryLabel?: LocalizedString
  defeatSoundUrl?: string
}

export interface ResolvedVictoryConfig {
  title?: string
  message?: string
  bannerUrl?: string
  bannerLinkUrl?: string
  continueLabel?: string
  victorySoundUrl?: string
}

export interface ResolvedDefeatConfig {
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
  title: LocalizedString
  initialObjective: LocalizedString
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
  rainEffect?: boolean
  /** Отключает SVG-фильтр пост-обработки на #canvas-root (например, ч/б фильтр sin-city-red в теме noir) во время игры */
  disableCanvasFilter?: boolean
  /** Временное переопределение UI-темы только на время прохождения этой миссии (не затрагивает меню и localStorage) */
  uiThemeOverride?: UiThemeId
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
      case 'flag': {
        if (!cond.targetId) return false
        return compareValues(world.flag(cond.targetId, false).value, cond.operator, cond.value)
      }
      case 'entity.hp': {
        if (!cond.targetId) return false
        void world.entityIds.value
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
      case 'entity.distanceTo': {
        if (!cond.targetId || !cond.otherId) return false
        void world.entityIds.value
        const a = world.getEntity(cond.targetId)
        const b = world.getEntity(cond.otherId)
        if (!a || !b || !a.isAlive.value || !b.isActive.value) return false
        const dist = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z)
        return compareValues(dist, cond.operator, cond.value)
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
      case 'focusCamera': {
        const targetEntity = action.targetId ? ctx.world.getEntity(action.targetId) : undefined
        const fx = targetEntity ? targetEntity.pos.x : action.x
        const fz = targetEntity ? targetEntity.pos.z : action.z
        ctx.focusCamera?.(fx, fz, action.durationMs, action.heightScale, action.turnSpeed)
        lastActionWasDialog = false
        break
      }

      case 'setTimeScale':
        ctx.setTimeScale?.(action.scale, action.durationMs, action.fade)
        lastActionWasDialog = false
        break
      case 'damageEntity':
        ctx.world.damage(action.targetId, action.amount)
        lastActionWasDialog = false
        break
      case 'wait': {
        const nextAction = actions[i + 1]
        const isDialogReadPause =
          lastActionWasDialog &&
          (nextAction?.type === 'clearDialog' || nextAction?.type === 'showDialog')

        const dialogLen = isDialogReadPause ? (ctx.getDialogTextLength?.() ?? 0) : 0
        const effectiveMs = isDialogReadPause
          ? computeReadDurationMs(dialogLen, 4200, Math.round(action.ms * 1.5))
          : action.ms
        await ctx.wait(effectiveMs, isDialogReadPause)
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
case 'fadeScreen':
        ctx.fadeScreen?.(action.opacity)
        lastActionWasDialog = false
        break
case 'despawnEntity':
ctx.world.despawn(action.targetId)
lastActionWasDialog = false
break
 case 'explodeEntity':
        if (action.slowMo) {
          ctx.setTimeScale?.(action.slowMo.scale, action.slowMo.durationMs, action.slowMo.fade)
        }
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
          ashEffect: action.ashEffect,
          rainEffect: action.rainEffect,
        })
        lastActionWasDialog = false
        break
      }
}
}
}
export class ScenarioService extends BaseREServiceEnhanced {
  public readonly screenFade = this.engine.signal<number>(0)
private readonly world = this.engine.inject(WorldService)
public readonly timeScaleOverride = this.engine.signal<number>(1)
private timeScaleTimer: ReturnType<typeof setTimeout> | null = null
private readonly sound = this.engine.inject(SoundService)
private readonly modelCache = this.engine.inject(ModelCacheService)
private readonly i18n = this.engine.inject(I18nService)
public readonly activeScenario = this.engine.signal<ScenarioDefinition | null>(null)
public readonly activeScenarioTitle = this.engine.signal('')
public readonly currentObjective = this.engine.signal('')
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
public readonly isMissionCompleted = this.engine.signal(false)
public readonly nextMissionId = this.engine.signal<string | null>(null)
public readonly activeVictoryScreen = this.engine.signal<ResolvedVictoryConfig | null>(null)
public readonly remainingTimeSec = this.engine.signal<number | null>(null)
public readonly isTimeExpired = this.engine.signal(false)
public readonly activeDefeatScreen = this.engine.signal<ResolvedDefeatConfig | null>(null)
public readonly missionElapsedSec = this.engine.signal(0)
/** Увеличивается на 1 при каждом запуске/перезапуске сценария (для чистого сброса статистики) */
public readonly scenarioRunId = this.engine.signal(0)
private dialogToken = 0

// Сырые локализуемые значения для мгновенного переключения языка на лету
private rawScenarioTitle: LocalizedString = ''
private rawObjective: LocalizedString = ''
private rawDialog: { speaker: LocalizedString; text: LocalizedString } | null = null
private rawVictoryScreen: MissionVictoryConfig | null = null
private rawDefeatScreen: MissionDefeatConfig | null = null
private isLocaleWatcherBound = false

private formatTitle(raw: LocalizedString): string {
    return formatCleanMissionTitle(this.i18n.text(raw))
  }
  /** Текущие параметры активного фокуса камеры в кат-сцене (`null`, когда камера управляется игроком) */
  public readonly cameraFocus = this.engine.signal<{
    /** Мировая координата X точки фокусировки */
    x: number
    /** Мировая координата Z точки фокусировки */
    z: number
    /** Множитель высоты камеры относительно базовой высоты уровня в режиме Top-Down */
    heightScale: number
    /** Скорость поворота взгляда в FPS и плавности перелёта в Top-Down */
    turnSpeed: number
  } | null>(null)
  private cameraFocusTimer: ReturnType<typeof setTimeout> | null = null

private resolveVictory(raw: MissionVictoryConfig | null): ResolvedVictoryConfig | null {
if (!raw) return null
return {
...raw,
title: raw.title !== undefined ? this.i18n.text(raw.title) : undefined,
message: raw.message !== undefined ? this.i18n.text(raw.message) : undefined,
continueLabel: raw.continueLabel !== undefined ? this.i18n.text(raw.continueLabel) : undefined,
}
}
private resolveDefeat(raw: MissionDefeatConfig | null): ResolvedDefeatConfig | null {
if (!raw) return null
return {
...raw,
title: raw.title !== undefined ? this.i18n.text(raw.title) : undefined,
message: raw.message !== undefined ? this.i18n.text(raw.message) : undefined,
retryLabel: raw.retryLabel !== undefined ? this.i18n.text(raw.retryLabel) : undefined,
}
}
private ensureLocaleWatcher(): void {
if (this.isLocaleWatcherBound) return
this.isLocaleWatcherBound = true
this.engine.effect(() => {
void this.i18n.locale.value
if (!this.activeScenario.value) return
this.engine.batch(() => {
this.activeScenarioTitle.value = this.formatTitle(this.rawScenarioTitle)
this.currentObjective.value = this.i18n.text(this.rawObjective)
this.dialog.value = this.rawDialog
? {
speaker: this.i18n.text(this.rawDialog.speaker),
text: this.i18n.text(this.rawDialog.text),
}
: null
this.activeVictoryScreen.value = this.resolveVictory(this.rawVictoryScreen)
this.activeDefeatScreen.value = this.resolveDefeat(this.rawDefeatScreen)
})
})
}
public loadScenario(def: ScenarioDefinition): void {
  this.screenFade.value = 0
this.ensureLocaleWatcher()
const wasPrevMusicKept =
Boolean(this.activeScenario.value?.keepAmbientOnVictory) &&
this.isMissionCompleted.value
this.scenarioRunId.value += 1
this.missionElapsedSec.value = 0
this.stopScenario()
const controller = new AbortController()
this.abortController = controller
this.rawScenarioTitle = def.title
this.rawObjective = def.initialObjective
this.rawDialog = null
this.rawVictoryScreen = def.victoryScreen ? { ...def.victoryScreen } : null
this.rawDefeatScreen = def.defeatScreen ? { ...def.defeatScreen } : null
this.world.clearWorld()
this.engine.batch(() => {
this.activeScenario.value = def
this.activeScenarioTitle.value = this.formatTitle(def.title)
this.currentObjective.value = this.i18n.text(def.initialObjective)
this.dialog.value = null
this.triggeredRuleIds.value = []
this.isMissionCompleted.value = false
this.nextMissionId.value = def.nextMissionId ?? null
this.activeVictoryScreen.value = this.resolveVictory(this.rawVictoryScreen)
this.remainingTimeSec.value = typeof def.timeLimitSec === 'number' ? def.timeLimitSec : null
this.isTimeExpired.value = false
this.activeDefeatScreen.value = this.resolveDefeat(this.rawDefeatScreen)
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

    // -- 3D Models (.glb/.gltf) preloading
    const modelUrls = new Set<string>()
    for (const spec of def.entities) {
      if (typeof spec.meta?.modelUrl === 'string' && spec.meta.modelUrl) {
        modelUrls.add(spec.meta.modelUrl)
      }
    }
    for (const rule of def.rules) {
      for (const action of rule.actions ?? []) {
        if (
          action.type === 'spawnEntity' &&
          typeof action.spec.meta?.modelUrl === 'string' &&
          action.spec.meta.modelUrl
        ) {
          modelUrls.add(action.spec.meta.modelUrl)
        }
      }
    }
    if (modelUrls.size > 0) {
      void this.modelCache.preload(Array.from(modelUrls))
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
if (!controller.signal.aborted) {
this.rawObjective = text
this.currentObjective.value = this.i18n.text(text)
}
},
  showDialog: (speaker, text) => {
          if (!controller.signal.aborted) {
            this.clearTransientDialogTimer()
            this.dialogToken += 1
            this.rawDialog = { speaker, text }
            this.dialog.value = {
              speaker: this.i18n.text(speaker),
              text: this.i18n.text(text),
            }
          }
        },
clearDialog: () => {
          if (!controller.signal.aborted) {
            this.clearTransientDialogTimer()
            this.dialogToken += 1
            this.rawDialog = null
            this.dialog.value = null
          }
        },
showScopedDialog: (speaker, text) => {
          if (controller.signal.aborted) return -1
          this.clearTransientDialogTimer()
          const token = ++this.dialogToken
          this.rawDialog = { speaker, text }
          this.dialog.value = {
            speaker: this.i18n.text(speaker),
            text: this.i18n.text(text),
          }
          return token
        },
clearScopedDialog: (token) => {
          if (!controller.signal.aborted && this.dialogToken === token) {
            this.clearTransientDialogTimer()
            this.rawDialog = null
            this.dialog.value = null
          }
        },
playSound: (url) => {
if (!controller.signal.aborted) this.sound.playAudioUrl(url)
},
      setTimeScale: (scale, durationMs, fade) => {
        if (controller.signal.aborted) return
        if (this.timeScaleTimer) {
          clearTimeout(this.timeScaleTimer)
          this.timeScaleTimer = null
        }
        this.timeScaleOverride.value = Math.max(0.05, Math.min(2.5, scale))

        if (fade?.fadeInBefore) {
          this.screenFade.value = Math.max(0, Math.min(1, fade.opacity ?? 0.85))
        }

        if (typeof durationMs === 'number' && durationMs > 0) {
          this.timeScaleTimer = setTimeout(() => {
            this.timeScaleOverride.value = 1
            this.timeScaleTimer = null
            if (fade?.fadeOutAfter) {
              this.screenFade.value = 0
            }
          }, durationMs)
        }
      },

changeMusic: (url, volume, loop = true) => {
if (url) {
this.sound.playAmbientMusic(url, volume ?? 0.35, loop)
} else {
this.sound.stopMusic()
}
},
fadeScreen: (opacity) => {
        if (!controller.signal.aborted) {
          this.screenFade.value = Math.max(0, Math.min(1, opacity))
        }
      },
      setAtmosphere: (cfg) => {
        if (controller.signal.aborted) return
        this.atmosphereOverride.value = {
          fogColor: cfg.fogColor,
          fogDensity: cfg.fogDensity,
          ambientLightIntensity: cfg.ambientLightIntensity,
          transitionSec: Math.max(0.05, Number(cfg.transitionSec ?? 1.8)),
          ashEffect: cfg.ashEffect,
          rainEffect: cfg.rainEffect,
        }
      },
      getDialogTextLength: () => this.dialog.value?.text.length ?? 0,
            wait: (ms, canSkipOnDialog = false) =>
        new Promise((resolve, reject) => {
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
          const startSkipTick = this.dialogSkipTick.value
          let fallbackAccumulatedMs = 0
          let lastTickMs = Date.now()
          let settled = false
          const cleanup = () => {
            settled = true
            disposeElapsed()
            disposeSkip()
            clearInterval(fallbackTimer)
            controller.signal.removeEventListener('abort', onAbort)
          }
          const onAbort = () => {
            if (settled) return
            cleanup()
            reject(new DOMException('Scenario aborted', 'AbortError'))
          }
          const disposeElapsed = this.engine.effect(() => {
            const currentElapsed = this.missionElapsedSec.value
            if (!settled && currentElapsed - startElapsed >= targetSec) {
              cleanup()
              resolve()
            }
          })
          const disposeSkip = this.engine.effect(() => {
            const currentSkip = this.dialogSkipTick.value
            if (!settled && canSkipOnDialog && currentSkip !== startSkipTick) {
              cleanup()
              resolve()
            }
          })
          const fallbackTimer = setInterval(() => {
            if (settled) return
            const now = Date.now()
            const dtMs = now - lastTickMs
            lastTickMs = now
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
          this.screenFade.value = 0
          this.isCutscene.value = false
          if (nextId) this.nextMissionId.value = nextId
          if (overrideScreen) {
          this.rawVictoryScreen = {
          ...(this.rawVictoryScreen ?? {}),
          ...overrideScreen,
          }
          this.activeVictoryScreen.value = this.resolveVictory(this.rawVictoryScreen)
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
      focusCamera: (x, z, durationMs, heightScale = 0.85, turnSpeed = 3.0) => {
        if (controller.signal.aborted) return
        if (this.cameraFocusTimer) clearTimeout(this.cameraFocusTimer)
        this.isCutscene.value = true
        this.cameraFocus.value = { x, z, heightScale, turnSpeed }
        this.cameraFocusTimer = setTimeout(() => {
          this.cameraFocus.value = null
          this.isCutscene.value = false
          this.cameraFocusTimer = null
        }, Math.max(200, durationMs))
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
// Всегда вычисляем условие ДО проверки isRunning, чтобы не терять реактивные подписки!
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
public readonly isCutscene = this.engine.signal<boolean>(false)
public stopScenario(): void {
    this.abortController?.abort()
    this.abortController = null
    this.screenFade.value = 0
    this.clearTransientDialogTimer()
    if (this.timeScaleTimer) {
      clearTimeout(this.timeScaleTimer)
      this.timeScaleTimer = null
    }
    this.timeScaleOverride.value = 1
    for (const dispose of this.ruleDisposers) {
      dispose()
    }
    this.ruleDisposers = []
    if (this.cameraFocusTimer) {
      clearTimeout(this.cameraFocusTimer)
      this.cameraFocusTimer = null
    }
    this.cameraFocus.value = null
    this.isCutscene.value = false
  }
public destroy(): void {
this.stopScenario()
}
public readonly atmosphereOverride = this.engine.signal<{
    fogColor?: number
    fogDensity?: number
    ambientLightIntensity?: number
    transitionSec: number
    ashEffect?: boolean
    rainEffect?: boolean
  } | null>(null)

  public readonly dialogSkipTick = this.engine.signal<number>(0)

  public skipActiveDialog(): void {
    if (!this.dialog.value) return
    this.dialogSkipTick.value += 1
    // Если диалог был показан напрямую (например, отказ доступа у запертого шлюза без правила wait), закрываем его сразу
    if (this.rawDialog === null) {
      this.clearTransientDialogTimer()
      this.dialog.value = null
    }
  }

  private transientDialogTimer: ReturnType<typeof setTimeout> | null = null

  private clearTransientDialogTimer(): void {
    if (this.transientDialogTimer) {
      clearTimeout(this.transientDialogTimer)
      this.transientDialogTimer = null
    }
  }

  /** Показать системное уведомление (например, отказ доступа у шлюза) с автоскрытием по длине текста */
  public showTransientDialog(speaker: string, text: string, minDurationMs = 2600): void {
    this.clearTransientDialogTimer()
    this.dialogToken += 1
    const token = this.dialogToken
    this.rawDialog = null
    this.dialog.value = { speaker, text }

    const durationMs = computeReadDurationMs(text.length, minDurationMs)
    this.transientDialogTimer = setTimeout(() => {
      if (this.dialogToken === token && this.rawDialog === null) {
        this.dialog.value = null
      }
      this.transientDialogTimer = null
    }, durationMs)
  }
}
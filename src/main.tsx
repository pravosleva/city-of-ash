import './styles.css'
import { mount } from '@pravosleva/reactive-engine/dom'
import { InputService } from './engine/core/InputService'
import { LoopService } from './engine/core/LoopService'
import { WorldService } from './engine/core/WorldService'
import { ThreeRenderService } from './engine/render/ThreeRenderService'
import { ScenarioEditorService } from './engine/scenario/ScenarioEditorService'
import { ScenarioService } from './engine/scenario/ScenarioService'
import { GameHud } from './engine/ui/hud/GameHud'
import { CombatService } from './engine/core/CombatService'
import { MenuService } from './engine/core/MenuService'
import { ProgressService } from './engine/core/ProgressService'
import { SoundService } from './engine/core/SoundService'
import { APP_VERSION, IS_DEBUG_MODE, syncStorageWithAppVersion } from './engine/core/storageVersion'
import { I18nService, type LocalizedString } from './engine/core/I18nService'
import { ThemeService } from './engine/core/ThemeService'

// Принудительно сбрасываем localStorage при изменении версии в package.json
syncStorageWithAppVersion()

import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { AnalyticsService } from './engine/core/AnalyticsService'
import { DebugLogService } from './engine/core/DebugLogService'
import { createRouter } from '@pravosleva/reactive-engine/router'
import { AboutPage } from './engine/ui/AboutPage'
import { LandingPage } from './engine/ui/LandingPage'
import { MainMenuOverlay } from './engine/ui/MainMenuOverlay'

const engine = new ReactiveEngine()

let lastTrackedPath = ''
const trackRouteVisit = (path: string) => {
  if (lastTrackedPath === path) return
  lastTrackedPath = path
  analytics.trackPageView(path)
}

// <RouterView /> создаёт изолированный реактивный ScopeOwner при входе на /about и при возврате на / полностью удаляет DOM-узлы и отписывается от всех эффектов.
const router = createRouter({
  engine,
  mode: 'hash',
  routes: [
    {
      path: '/',
      beforeEnter: (ctx) => {
        debugLog.log('ROUTER', `beforeEnter -> ${ctx.path}`, {
          screenMode: menu.screenMode.value,
          paused: loop.isPaused.value,
        })
        trackRouteVisit(ctx.path)
        input.exitPointerLock()
        loop.isPaused.value = true
        menu.screenMode.value = 'menu'
        return true
      },
      component: LandingPage,
    },
    {
      path: '/play',
      beforeEnter: (ctx) => {
        trackRouteVisit(ctx.path)
        return true
      },
      component: MainMenuOverlay,
    },
    {
      path: '/about',
      beforeEnter: (ctx) => {
        debugLog.log('ROUTER', `beforeEnter -> ${ctx.path}`, {
          screenMode: menu.screenMode.value,
          paused: loop.isPaused.value,
        })
        trackRouteVisit(ctx.path)
        input.exitPointerLock()
        loop.isPaused.value = true
        menu.screenMode.value = 'menu'
        return true
      },
      component: AboutPage,
    },
  ],
})
const input = engine.inject(InputService)
const world = engine.inject(WorldService)
const loop = engine.inject(LoopService)
const render = engine.inject(ThreeRenderService)
const scenarios = engine.inject(ScenarioService)
const editor = engine.inject(ScenarioEditorService)
engine.inject(CombatService)
const menu = engine.inject(MenuService)
const progress = engine.inject(ProgressService)
const sound = engine.inject(SoundService)
const analytics = engine.inject(AnalyticsService)
analytics.onInit()
const debugLog = engine.inject(DebugLogService)
const i18n = engine.inject(I18nService)

const theme = engine.inject(ThemeService)
void theme.applyThemeCss(theme.theme.value)

// Временное переопределение визуального фильтра/темы для конкретной миссии (только во время геймплея, меню остаётся в noir)
engine.effect(() => {
  const def = scenarios.activeScenario.value
  const isPlaying = menu.screenMode.value === 'playing'
  const disableFilter = Boolean(isPlaying && def?.disableCanvasFilter)
  const overrideTheme = isPlaying ? def?.uiThemeOverride : undefined

  if (typeof document !== 'undefined') {
    if (disableFilter) {
      document.documentElement.setAttribute('data-canvas-filter', 'off')
    } else {
      document.documentElement.removeAttribute('data-canvas-filter')
    }

    const effectiveTheme = overrideTheme ?? theme.theme.value
    void theme.applyThemeCss(effectiveTheme)
  }
})

debugLog.log('BOOT', `App started v${APP_VERSION}`, {
  debug: IS_DEBUG_MODE,
  lastMissionId: progress.state.value.lastMissionId,
})

engine.effect(() => {
  const screenMode = menu.screenMode.value
  const paused = loop.isPaused.value
  engine.untrack(() => {
    debugLog.log('SCREEN', `screenMode=${screenMode}, paused=${paused}`, {
      draftId: editor.draft.value.id,
      activeId: scenarios.activeScenario.value?.id ?? null,
      pendingNext: menu.pendingNextMissionId.value,
    })
  })
})

engine.effect(() => {
  const zone = world.playerZone.value
  engine.untrack(() => {
    debugLog.log('ZONE', `playerZone="${zone}"`, {
      activeId: scenarios.activeScenario.value?.id ?? null,
      playerPos: world.getEntity('player')?.pos ?? null,
    })
  })
})

engine.effect(() => {
  const rules = scenarios.triggeredRuleIds.value
  if (rules.length > 0) {
    engine.untrack(() => {
      debugLog.log('RULE', `triggered=${rules[rules.length - 1]}`, {
        activeId: scenarios.activeScenario.value?.id ?? null,
        completed: scenarios.isMissionCompleted.value,
      })
    })
  }
})

engine.effect(() => {
  const completed = scenarios.isMissionCompleted.value
  engine.untrack(() => {
    debugLog.log('COMPLETE', `isMissionCompleted=${completed}`, {
      activeId: scenarios.activeScenario.value?.id ?? null,
      draftId: editor.draft.value.id,
      screenMode: menu.screenMode.value,
      nextMissionId: scenarios.nextMissionId.value,
    })
  })
})

window.addEventListener('keydown', menu.handleKeyDown)

document.addEventListener('visibilitychange', () => {
  if (document.hidden && !IS_DEBUG_MODE) {
    loop.isPaused.value = true
  }
})

const unlockMobileAudio = () => {
  if (
    menu.screenMode.value === 'playing' &&
    !loop.isPaused.value &&
    !scenarios.isMissionCompleted.value &&
    !menu.isPlayerDead.value &&
    !scenarios.isTimeExpired.value
  ) {
    sound.setMusicPaused(false)
  }
}
window.addEventListener('touchstart', unlockMobileAudio, { passive: true })
window.addEventListener('pointerdown', unlockMobileAudio, { passive: true })

const combat = engine.inject(CombatService)

// - Analytics
// Отправка ключевых событий прохождения миссий (mission_start, mission_victory, mission_defeat)
let lastTrackedStartRunId = 0
let lastTrackedOutcomeRunId = 0

engine.effect(() => {
  const screenMode = menu.screenMode.value
  const runId = scenarios.scenarioRunId.value
  const def = scenarios.activeScenario.value

  if (screenMode === 'playing' && def && runId > 0 && lastTrackedStartRunId !== runId) {
    lastTrackedStartRunId = runId
    engine.untrack(() => {
      analytics.trackEvent('mission_start', {
        mission_id: def.id,
        run_id: runId,
      })
    })
  }
})

engine.effect(() => {
  const completed = scenarios.isMissionCompleted.value
  const runId = scenarios.scenarioRunId.value
  const def = scenarios.activeScenario.value

  if (completed && def && runId > 0 && lastTrackedOutcomeRunId !== runId) {
    lastTrackedOutcomeRunId = runId
    engine.untrack(() => {
      analytics.trackEvent('mission_victory', {
        mission_id: def.id,
        run_id: runId,
        elapsed_sec: Math.round(scenarios.missionElapsedSec.value),
        shots_fired: combat.shotsFired.value,
        shots_hit: combat.shotsHit.value,
        enemies_defeated: combat.enemiesDefeated.value,
      })
    })
  }
})

engine.effect(() => {
  const dead = menu.isPlayerDead.value
  const expired = scenarios.isTimeExpired.value
  const runId = scenarios.scenarioRunId.value
  const def = scenarios.activeScenario.value

  if ((dead || expired) && def && runId > 0 && lastTrackedOutcomeRunId !== runId) {
    lastTrackedOutcomeRunId = runId
    engine.untrack(() => {
      analytics.trackEvent('mission_defeat', {
        mission_id: def.id,
        run_id: runId,
        reason: dead ? 'player_dead' : 'time_expired',
        elapsed_sec: Math.round(scenarios.missionElapsedSec.value),
      })
    })
  }
})
// -

engine.effect(() => {
  const key = input.lastActionKey.value
  if (!key || loop.isPaused.value || menu.screenMode.value !== 'playing' || scenarios.isCutscene.value) return

  engine.untrack(() => {
    if (key === 'KeyR') combat.startReload()
    else if (key === 'Digit1') combat.switchWeapon('blaster')
    else if (key === 'Digit2') combat.switchWeapon('plasma')
    else if (key === 'Digit3') combat.switchWeapon('minigun')
    else if (key === 'KeyQ') combat.toggleWeapon()
    else if (key === 'KeyH') combat.toggleHolster()
  })
})

engine.effect(() => {
  const def = scenarios.activeScenario.value
  if (def?.unlockPlasma) {
    combat.hasPlasmaWeapon.value = true
  }
})

window.addEventListener('wheel', (e) => {
  if (loop.isPaused.value || menu.screenMode.value !== 'playing' || scenarios.isCutscene.value) return
  if (Math.abs(e.deltaY) > 4) {
    combat.toggleWeapon()
  }
})

// 1. Взаимодействие по клавише [E] (взлом терминалов и ближняя атака)
engine.effect(() => {
  const key = input.lastActionKey.value
  if (key !== 'KeyE' || scenarios.isCutscene.value) return

  engine.untrack(() => {
    const targetId = world.interactTargetId.value
    if (!targetId || loop.isPaused.value) return

    const target = world.getEntity(targetId)
    if (!target || !target.isAlive.value) return

    if (target.meta.unbreakable) {
      sound.playAccessDenied()
      const isEn = i18n.isEnabled && i18n.locale.value === 'en'
      scenarios.showTransientDialog(
        isEn ? 'Security System' : 'Система безопасности',
        target.meta.deniedMessage
          ? i18n.text(target.meta.deniedMessage as LocalizedString)
          : isEn
            ? 'Access denied! The gate is locked by the security system.'
            : 'Доступ запрещён! Шлюз заблокирован системой защиты.'
      )
      return
    }

    if (target.meta.hackable) {
      if (target.state.value !== 'hacked') {
        target.state.value = 'hacked'
        sound.playTerminalHack()
      }
      return
    }

    world.damage(targetId, 20)
  })
})

// 2. Звук обновления задачи миссии
let prevObjective = ''
engine.effect(() => {
  const obj = scenarios.currentObjective.value
  if (obj && prevObjective && obj !== prevObjective) {
    sound.playObjectiveUpdate()
  }
  prevObjective = obj
})

// 3. Пауза / возобновление фоновой музыки миссии
// 4. Звук провала при гибели игрока или истечении таймера (строго 1 раз за раунд)
sound.bindLifecycleAudio({
  isPlayerDead: () => menu.isPlayerDead.value,
  isTimeExpired: () => scenarios.isTimeExpired.value,
  isMissionCompleted: () => scenarios.isMissionCompleted.value,
  isPaused: () => loop.isPaused.value,
  isPlayingScreen: () => menu.screenMode.value === 'playing',
  keepAmbientOnVictory: () => Boolean(scenarios.activeScenario.value?.keepAmbientOnVictory),
  getDefeatSoundUrl: () => scenarios.activeDefeatScreen.value?.defeatSoundUrl,
  isVictoryMusicKept: () => menu.isVictoryMusicKept.value,
})

engine.effect(() => {
  input.isInputLocked = scenarios.isCutscene.value
})

const ensureRoot = (id: string): HTMLElement => {
  let el = document.getElementById(id)
  if (!el) {
    el = document.createElement('div')
    el.id = id
    document.body.appendChild(el)
  }
  return el
}

window.addEventListener('error', (event) => {
  debugLog.log('JS_ERR', event.message || 'Uncaught error', {
    file: event.filename?.split('/').pop(),
    line: event.lineno,
    col: event.colno,
  })
})

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason as { name?: string; message?: string } | undefined
  debugLog.log('PROMISE_ERR', reason?.message || String(event.reason), {
    name: reason?.name,
  })
})


const canvasRoot = ensureRoot('canvas-root')
const hudRoot = ensureRoot('hud-root')

input.attach()
console.log('BEFORE LOOP')
loop.start()
console.log('AFTER LOOP')
render.mountCanvas(canvasRoot)
// scenarios.loadScenario(structuredClone(editor.draft.value))
editor.selectMissionById(progress.state.value.lastMissionId)

document.documentElement.setAttribute('data-ui-theme', theme.theme.value)

mount(hudRoot, GameHud, engine)

;(window as unknown as Record<string, unknown>).__GAME__ = {
  engine,
  input,
  world,
  loop,
  render,
  scenarios,
}

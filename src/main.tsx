import './styles.css'
import { mount } from '@pravosleva/reactive-engine/dom'
import { InputService } from './core/InputService'
import { LoopService } from './core/LoopService'
import { WorldService } from './core/WorldService'
import { ThreeRenderService } from './render/ThreeRenderService'
import { ScenarioEditorService } from './scenario/ScenarioEditorService'
import { ScenarioService } from './scenario/ScenarioService'
import { GameHud } from './ui/GameHud'
import { CombatService } from './core/CombatService'
import { MenuService } from './core/MenuService'
import { ProgressService } from './core/ProgressService'
import { SoundService } from './core/SoundService'
import { IS_DEBUG_MODE, syncStorageWithAppVersion } from './core/storageVersion'

// Принудительно сбрасываем localStorage при изменении версии в package.json
syncStorageWithAppVersion()

import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { AnalyticsService } from './core/AnalyticsService'

const engine = new ReactiveEngine()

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

window.addEventListener('keydown', menu.handleKeyDown)

document.addEventListener('visibilitychange', () => {
  if (document.hidden && !IS_DEBUG_MODE) {
    loop.isPaused.value = true
  }
})

const combat = engine.inject(CombatService)

engine.effect(() => {
  const key = input.lastActionKey.value
  if (!key || loop.isPaused.value || menu.screenMode.value !== 'playing') return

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
  if (loop.isPaused.value || menu.screenMode.value !== 'playing') return
  if (Math.abs(e.deltaY) > 4) {
    combat.toggleWeapon()
  }
})

// 1. Взаимодействие по клавише [E] (взлом терминалов и ближняя атака)
engine.effect(() => {
  const key = input.lastActionKey.value
  if (key !== 'KeyE') return

  engine.untrack(() => {
    const targetId = world.interactTargetId.value
    if (!targetId || loop.isPaused.value) return

    const target = world.getEntity(targetId)
    if (!target || !target.isAlive.value) return

    if (target.meta.unbreakable) {
      sound.playAccessDenied()
      scenarios.dialog.value = {
        speaker: 'Система безопасности',
        text:
          typeof target.meta.deniedMessage === 'string'
            ? target.meta.deniedMessage
            : 'Доступ запрещён! Шлюз заблокирован системой защиты.',
      }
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

// 3. Победный трек или продолжение фоновой музыки миссии
engine.effect(() => {
  if (scenarios.isMissionCompleted.value) {
    if (scenarios.activeScenario.value?.keepAmbientOnVictory) {
      sound.setMusicPaused(false)
      return
    }
    const victoryUrl = scenarios.activeVictoryScreen.value?.victorySoundUrl
    sound.playVictory(victoryUrl)
  }
})

// 4. Пауза / возобновление фоновой музыки миссии
engine.effect(() => {
  // На экране победы музыка играет ТОЛЬКО если у пройденной миссии явно включён keepAmbientOnVictory
  if (scenarios.isMissionCompleted.value) {
    sound.setMusicPaused(!scenarios.activeScenario.value?.keepAmbientOnVictory)
    return
  }

  const paused =
    loop.isPaused.value ||
    menu.screenMode.value !== 'playing'
  sound.setMusicPaused(paused)
})

// 5. Звук провала при гибели игрока или истечении таймера
engine.effect(() => {
  if (menu.isPlayerDead.value || scenarios.isTimeExpired.value) {
    sound.stopMusic()
    const defeatUrl = scenarios.activeDefeatScreen.value?.defeatSoundUrl
    if (defeatUrl) {
      sound.playAmbientMusic(defeatUrl, 0.35, false)
    } else {
      sound.playDefeat()
    }
  }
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

const canvasRoot = ensureRoot('canvas-root')
const hudRoot = ensureRoot('hud-root')

input.attach()
console.log('BEFORE LOOP')
loop.start()
console.log('AFTER LOOP')
render.mountCanvas(canvasRoot)
scenarios.loadScenario(structuredClone(editor.draft.value))
editor.selectMissionById(progress.state.value.lastMissionId)

mount(hudRoot, GameHud, engine)

;(window as unknown as Record<string, unknown>).__GAME__ = {
  engine,
  input,
  world,
  loop,
  render,
  scenarios,
}

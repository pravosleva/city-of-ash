import './styles.css'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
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

window.addEventListener('keydown', menu.handleKeyDown)

engine.effect(() => {
  const key = input.lastActionKey.value
  if (key !== 'KeyE') return

  let prevObjective = ''
  engine.effect(() => {
    const obj = scenarios.currentObjective.value
    if (obj && prevObjective && obj !== prevObjective) {
      sound.playObjectiveUpdate()
    }
    prevObjective = obj
  })

  engine.effect(() => {
    if (scenarios.isMissionCompleted.value) {
      sound.playVictory()
    }
  })

  engine.effect(() => {
    if (menu.isPlayerDead.value) {
      sound.playDefeat()
    }
  })

  engine.effect(() => {
    if (scenarios.isMissionCompleted.value) {
      const victoryUrl = scenarios.activeVictoryScreen.value?.victorySoundUrl
      sound.playVictory(victoryUrl)
    }
  })

  // Пауза / возобновление фоновой музыки миссии при нажатии Esc
  engine.effect(() => {
    const paused =
      loop.isPaused.value ||
      menu.screenMode.value !== 'playing' ||
      scenarios.isMissionCompleted.value ||
      menu.isPlayerDead.value
    sound.setMusicPaused(paused)
  })

  // При поражении останавливаем фоновый трек и играем звук провала
  engine.effect(() => {
    if (menu.isPlayerDead.value) {
      sound.stopMusic()
      sound.playDefeat()
    }
  })

  engine.untrack(() => {
    const targetId = world.interactTargetId.value
    if (!targetId || loop.isPaused.value) return

    const target = world.getEntity(targetId)
    if (!target || !target.isAlive.value || target.meta.unbreakable) return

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

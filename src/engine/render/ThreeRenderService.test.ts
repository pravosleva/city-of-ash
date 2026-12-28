import { describe, it, expect, beforeEach } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from '../core/WorldService'
import { ScenarioService } from '../scenario/ScenarioService'
import { CHAPTER_1_MISSION_NOIR_1 as DEMO_MISSION } from '~/game/scenarios/chapter-1/mission-noir-1'

describe('World & Scenario Integration', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let scenarios: ScenarioService

  beforeEach(() => {
    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    scenarios = engine.inject(ScenarioService)
  })

  it.skip('должен загружать DEMO_MISSION со всеми 4 сущностями на старте', () => {
    scenarios.loadScenario(DEMO_MISSION)

    expect(world.entityIds.value).toEqual([
      'player',
      'turret-alpha',
      'sector-gate',
      'core-zone',
      'heavy-mech-1',
    ])

    const player = world.getEntity('player')
    expect(player?.pos).toEqual({ x: 0, y: 0, z: 6 })
    expect(player?.isAlive.value).toBe(true)
  })
})

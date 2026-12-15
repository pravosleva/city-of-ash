import type { ReactiveEngine } from '@pravosleva/reactive-engine'
import type { WorldService } from '../core/WorldService'

export type Vec3 = [number, number, number]

export interface EntitySpawnConfig {
  id: string
  kind: 'player' | 'beacon' | 'gate' | 'hazard'
  position: Vec3
  color?: number
  radius?: number
  initialState?: Record<string, unknown>
}

export interface ScenarioActionContext {
  engine: ReactiveEngine
  world: WorldService
  signal: AbortSignal
  wait: (ms: number) => Promise<void>
  say: (speaker: string, text: string, durationMs?: number) => void
  setObjective: (text: string) => void
}

export interface ScenarioTriggerConfig {
  id: string
  once?: boolean
  /** Реактивное условие: как только вернёт true, запустится действие */
  when: (ctx: { engine: ReactiveEngine; world: WorldService }) => boolean
  execute: (ctx: ScenarioActionContext) => Promise<void> | void
}

export interface MissionScenario {
  id: string
  title: string
  initialObjective: string
  entities: EntitySpawnConfig[]
  triggers: ScenarioTriggerConfig[]
}

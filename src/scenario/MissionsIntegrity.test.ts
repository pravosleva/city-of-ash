import { describe, expect, it } from 'vitest'
import type { WalkableZone } from '../core/WorldService'
import { BUILT_IN_MISSIONS } from './ScenarioEditorService'

/** Проверяет, пересекаются или соприкасаются ли два прямоугольника зон */
function areZonesConnected(a: WalkableZone, b: WalkableZone): boolean {
  const eps = 0.05
  const aMinX = a.x - a.width * 0.5
  const aMaxX = a.x + a.width * 0.5
  const aMinZ = a.z - a.depth * 0.5
  const aMaxZ = a.z + a.depth * 0.5

  const bMinX = b.x - b.width * 0.5
  const bMaxX = b.x + b.width * 0.5
  const bMinZ = b.z - b.depth * 0.5
  const bMaxZ = b.z + b.depth * 0.5

  const overlapX = Math.min(aMaxX, bMaxX) - Math.max(aMinX, bMinX)
  const overlapZ = Math.min(aMaxZ, bMaxZ) - Math.max(aMinZ, bMinZ)

  // Касание по одной оси с ненулевым перекрытием по другой (или пересечение по обеим)
  const touchX = overlapX >= -eps && overlapZ > eps
  const touchZ = overlapZ >= -eps && overlapX > eps
  return touchX || touchZ
}

describe('BUILT_IN_MISSIONS — целостность геометрии, спавнов и правил всех миссий', () => {
  it('содержит все 9 встроенных миссий с уникальными ID', () => {
    expect(BUILT_IN_MISSIONS.length).toBeGreaterThanOrEqual(9)
    const ids = new Set(BUILT_IN_MISSIONS.map((m) => m.id))
    expect(ids.size).toBe(BUILT_IN_MISSIONS.length)
  })

  for (const mission of BUILT_IN_MISSIONS) {
    describe(`Миссия "${mission.title}" (${mission.id})`, () => {
      it('имеет корректную стартовую позицию игрока внутри проходимой зоны', () => {
        const player = mission.entities.find((e) => e.id === 'player')
        expect(player).toBeDefined()

        const zones =
          mission.bounds?.walkableZones && mission.bounds.walkableZones.length > 0
            ? mission.bounds.walkableZones
            : [
                {
                  id: 'default',
                  x: 0,
                  z: 0,
                  width: mission.bounds?.width ?? 24,
                  depth: mission.bounds?.depth ?? 28,
                },
              ]

        const isPlayerInside = zones.some(
          (z) =>
            z.width * 0.5 >= Math.abs(player!.position.x - z.x) &&
            z.depth * 0.5 >= Math.abs(player!.position.z - z.z)
        )
        expect(isPlayerInside).toBe(true)
      })

      it('не содержит изолированных островков в walkableZones (все зоны связаны в единый граф)', () => {
        const zones = mission.bounds?.walkableZones ?? []
        if (2 > zones.length) return

        const visited = new Set<number>([0])
        const queue: number[] = [0]

        while (queue.length > 0) {
          const curr = queue.shift()!
          for (let next = 0; zones.length > next; next++) {
            if (visited.has(next)) continue
            if (areZonesConnected(zones[curr], zones[next])) {
              visited.add(next)
              queue.push(next)
            }
          }
        }

        expect(visited.size).toBe(zones.length)
      })

      it('все targetId в условиях и действиях правил ссылаются на существующие или спавнящиеся сущности', () => {
        const knownIds = new Set<string>(mission.entities.map((e) => e.id))
        for (const rule of mission.rules) {
          for (const act of rule.actions ?? []) {
            if (act.type === 'spawnEntity') {
              knownIds.add(act.spec.id)
            }
          }
        }

        for (const rule of mission.rules) {
          for (const cond of rule.conditions ?? []) {
            if (
              cond.targetId &&
              (cond.source === 'entity.hp' ||
                cond.source === 'entity.isAlive' ||
                cond.source === 'entity.state')
            ) {
              expect(knownIds.has(cond.targetId)).toBe(true)
            }
          }
          for (const act of rule.actions ?? []) {
            if (act.type === 'setEntityState' || act.type === 'despawnEntity') {
              expect(knownIds.has(act.targetId)).toBe(true)
            }
          }
        }
      })

    })
  }
})

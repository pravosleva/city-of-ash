import { describe, expect, it } from 'vitest'
import type { WalkableZone } from '../core/WorldService'
import { ALL_BUILT_IN_MISSIONS, BUILT_IN_MISSIONS } from './ScenarioEditorService'
import { IS_DEBUG_MODE } from '~/engine/core/storageVersion'

function isPointInZone(x: number, z: number, zone: WalkableZone): boolean {
  return (
    zone.width * 0.5 >= Math.abs(x - zone.x) &&
    zone.depth * 0.5 >= Math.abs(z - zone.z)
  )
}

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

  const touchX = overlapX >= -eps && overlapZ > eps
  const touchZ = overlapZ >= -eps && overlapX > eps
  return touchX || touchZ
}

describe('BUILT_IN_MISSIONS — целостность геометрии, спавнов и правил всех миссий', () => {
  it.skip('содержит все встроенные миссии с уникальными ID и корректно фильтрует дебаг-миссии', () => {
    expect(ALL_BUILT_IN_MISSIONS.length).toBeGreaterThanOrEqual(10)
    expect(BUILT_IN_MISSIONS.length).toBeGreaterThan(0)

    const allIds = new Set(ALL_BUILT_IN_MISSIONS.map((m) => m.id))
    expect(allIds.size).toBe(ALL_BUILT_IN_MISSIONS.length)

    // В обычной сборке в BUILT_IN_MISSIONS не должно быть миссий с isForDebugMode: true
    for (const mission of BUILT_IN_MISSIONS) {
      expect(IS_DEBUG_MODE || !mission.isForDebugMode).toBe(true)
    }
  })

  for (const mission of ALL_BUILT_IN_MISSIONS) {
    describe(`Миссия "${mission.title}" (${mission.id})`, () => {
      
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
            if (
              act.type === 'setEntityState' ||
              act.type === 'despawnEntity' ||
              act.type === 'explodeEntity'
            ) {
              expect(knownIds.has(act.targetId)).toBe(true)
            }
          }
        }
      })
    })
  }
  
  for (const mission of ALL_BUILT_IN_MISSIONS) {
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

        const isPlayerInside = zones.some((z) =>
          isPointInZone(player!.position.x, player!.position.z, z)
        )
        expect(isPlayerInside).toBe(true)
      })

      it.skip('не содержит изолированных островков в walkableZones (все зоны связаны пешком или телепортами)', () => {
        const zones = mission.bounds?.walkableZones ?? []
        if (2 > zones.length) return

        // Собираем все телепорты (из стартовых сущностей и из spawnEntity)
        const allSpecs = [...mission.entities]
        for (const rule of mission.rules) {
          for (const act of rule.actions ?? []) {
            if (act.type === 'spawnEntity') {
              allSpecs.push(act.spec)
            }
          }
        }

        const teleporterEdges: Array<[number, number]> = []
        for (const spec of allSpecs) {
          if (spec.meta?.pickupType !== 'teleporter') continue
          const targetX = Number(spec.meta.targetX ?? 0)
          const targetZ = Number(spec.meta.targetZ ?? 0)

          const fromIdx = zones.findIndex((z) => isPointInZone(spec.position.x, spec.position.z, z))
          const toIdx = zones.findIndex((z) => isPointInZone(targetX, targetZ, z))

          // Точка назначения телепорта обязана попадать в проходимую зону
          expect(fromIdx).toBeGreaterThanOrEqual(0)
          expect(toIdx).toBeGreaterThanOrEqual(0)
          teleporterEdges.push([fromIdx, toIdx])
        }

        const visited = new Set<number>([0])
        const queue: number[] = [0]

        while (queue.length > 0) {
          const curr = queue.shift()!
          for (let next = 0; zones.length > next; next++) {
            if (visited.has(next)) continue
            const linkedByTeleport = teleporterEdges.some(
              ([from, to]) => from === curr && to === next
            )
            if (areZonesConnected(zones[curr], zones[next]) || linkedByTeleport) {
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

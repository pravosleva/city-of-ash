import { BaseREServiceEnhanced, type Signal } from '@pravosleva/reactive-engine'

export interface Vec3 {
  x: number
  y: number
  z: number
}

export type CollisionMode = 'solid' | 'slow' | 'passable'
export type CollisionShape = 'box' | 'circle'

export interface EntitySpec {
  id: string
  kind: 'player' | 'enemy' | 'door' | 'trigger' | 'prop'
  prefab?: string
  position: Vec3
  hp?: number
  maxHp?: number
  color?: number
  size?: Vec3
  /** Режим проходимости: solid (непроходимый), slow (замедляет движение), passable (свободный проход) */
  collisionMode?: CollisionMode
  /** Множитель скорости при прохождении сквозь объект в режиме 'slow' (от 0.1 до 1.0, по умолчанию 0.35) */
  slowFactor?: number
  /** Устаревший флаг для обратной совместимости JSON */
  solid?: boolean
  meta?: Record<string, unknown>
  collisionShape?: CollisionShape
}

export interface ReactiveEntity {
  readonly id: string
  readonly kind: EntitySpec['kind']
  readonly prefab?: string
  readonly pos: Vec3
  readonly size: Vec3
  readonly color: number
  readonly hp: Signal<number>
  readonly maxHp: number
  readonly isAlive: Signal<boolean>
  readonly isActive: Signal<boolean>
  readonly collisionMode: Signal<CollisionMode>
  readonly slowFactor: Signal<number>
  readonly state: Signal<string>
  readonly meta: Record<string, unknown>
  /** Направление последнего полученного удара (для физики отлетающих частей и брызг) */
  lastHitDir: { x: number; z: number }
  /** Текущий вектор физического импульса отдачи от попаданий */
  knockback: { x: number; z: number }
  readonly collisionShape: CollisionShape
}

export interface WalkableZone {
  id: string
  /** Центр зоны по X */
  x: number
  /** Центр зоны по Z */
  z: number
  /** Ширина по X */
  width: number
  /** Длина по Z */
  depth: number
  /** Высота пола зоны по Y (по умолчанию 0; отрицательная для утопленных путей/каналов, положительная для подиумов) */
  elevation?: number
  /** Опциональный цвет пола для этой платформы */
  color?: number
  /** Если true — зона находится под крышей, дождь и пепел внутрь не проникают */
  hasRoof?: boolean
}

export interface ArenaBounds {
  /** Запасной общий прямоугольник (используется, если walkableZones не заданы) */
  width: number
  depth: number
  /** Массив соединённых платформ и мостиков, образующих сложный ландшафт */
  walkableZones?: WalkableZone[]
  showBorder?: boolean
  borderColor?: number
}

export class WorldService extends BaseREServiceEnhanced {
  /** Реестр сущностей мира (Map для O(1) доступа в цикле кадра) */
  private readonly entitiesMap = new Map<string, ReactiveEntity>()

  /** Реактивный список ID сущностей (для синхронизации мешей в Three.js и отладки) */
  public readonly entityIds = this.engine.signal<string[]>([])

  /** Глобальные флаги/переменные сценария (например: 'generatorDestroyed', 'alarmRaised') */
  public readonly flags = new Map<string, Signal<boolean | number | string>>()

  /** Текущая зона, в которой находится игрок */
  public readonly playerZone = this.engine.signal<string>('spawn')

  /** ID ближайшего интерактивного объекта, с которым можно взаимодействовать по клавише E */
  public readonly interactTargetId = this.engine.signal<string | null>(null)

  public readonly bounds = this.engine.signal<ArenaBounds>({
    width: 24,
    depth: 28,
    showBorder: true,
    borderColor: 0x38bdf8,
  })

  public setBounds(next: Partial<ArenaBounds>): void {
    this.bounds.value = { ...this.bounds.value, ...next }
  }

  public spawn(spec: EntitySpec): ReactiveEntity {
    if (this.entitiesMap.has(spec.id)) {
      this.despawn(spec.id)
    }

    const maxHp = spec.maxHp ?? spec.hp ?? 100
    const initialHp = spec.hp ?? maxHp

    const hpSignal = this.engine.signal<number>(initialHp)
    const isAliveSignal = this.engine.signal<boolean>(initialHp > 0)
    const isActiveSignal = this.engine.signal<boolean>(true)
    const stateSignal = this.engine.signal<string>('idle')

    const defaultMode: CollisionMode =
      spec.collisionMode ??
      (spec.solid === true
        ? 'solid'
        : spec.solid === false
          ? 'passable'
          : spec.kind === 'door' || spec.kind === 'enemy'
            ? 'solid'
            : 'passable')

    const collisionModeSignal = this.engine.signal<CollisionMode>(defaultMode)
    const slowFactorSignal = this.engine.signal<number>(spec.slowFactor ?? 0.35)

    const entity: ReactiveEntity = {
      id: spec.id,
      kind: spec.kind,
      prefab: spec.prefab,
      pos: { x: spec.position.x, y: spec.position.y, z: spec.position.z },
      size: spec.size ?? { x: 1, y: 1, z: 1 },
      color: spec.color ?? 0x38bdf8,
      hp: hpSignal,
      maxHp,
      isAlive: isAliveSignal,
      isActive: isActiveSignal,
      collisionMode: collisionModeSignal,
      slowFactor: slowFactorSignal,
      state: stateSignal,
      meta: { ...(spec.meta ?? {}) },
      lastHitDir: { x: 0, z: -1 },
      knockback: { x: 0, z: 0 },
      collisionShape: spec.collisionShape ?? 'box',
    }

    this.entitiesMap.set(spec.id, entity)
    this.entityIds.value = Array.from(this.entitiesMap.keys())
    return entity
  }

  public despawn(id: string): void {
    const entity = this.entitiesMap.get(id)
    if (!entity) return
    this.entitiesMap.delete(id)
    this.disposeEntitySignals(entity)
    this.entityIds.value = Array.from(this.entitiesMap.keys())
  }

  public getEntity(id: string): ReactiveEntity | undefined {
    return this.entitiesMap.get(id)
  }

  public getAllEntities(): IterableIterator<ReactiveEntity> {
    return this.entitiesMap.values()
  }

  public damage(id: string, amount: number, hitDir?: { x: number; z: number }): void {
    const entity = this.entitiesMap.get(id)
    if (!entity || !entity.isAlive.value) return

    if (hitDir) {
      const len = Math.hypot(hitDir.x, hitDir.z) || 1
      const nx = hitDir.x / len
      const nz = hitDir.z / len
      entity.lastHitDir = { x: nx, z: nz }

      const isStationary =
        entity.prefab === 'turret' ||
        entity.prefab === 'hazard-bot' ||
        Boolean(entity.meta.stationary)

      if (!isStationary) {
        const isHeavyBoss =
          entity.prefab === 'juggernaut' ||
          entity.prefab === 'fire-boss' ||
          entity.prefab === 'hydra-boss' ||
          Boolean(entity.meta.isBoss)
        const resist = Number(entity.meta.knockbackResist ?? (isHeavyBoss ? 0.78 : 0.2))
        const impulse = Math.min(8.5, amount * 0.22) * Math.max(0, 1 - resist)

        entity.knockback.x += nx * impulse
        entity.knockback.z += nz * impulse
      }
    }

    const nextHp = Math.max(0, entity.hp.value - amount)
    this.engine.batch(() => {
      entity.hp.value = nextHp
      if (nextHp === 0) {
        entity.isAlive.value = false
        entity.state.value = 'dead'
      }
    })
  }

  /** Получить или лениво создать реактивный флаг сценария */
  public flag<T extends boolean | number | string>(
    key: string,
    initialValue: T
  ): Signal<T extends boolean ? boolean : T extends number ? number : T extends string ? string : T> {
    let existing = this.flags.get(key)
    if (!existing) {
      existing = this.engine.signal<boolean | number | string>(initialValue)
      this.flags.set(key, existing)
    }
    return existing as Signal<
      T extends boolean ? boolean : T extends number ? number : T extends string ? string : T
    >
  }
  
  public clearWorld(): void {
    for (const entity of this.entitiesMap.values()) {
      this.disposeEntitySignals(entity)
    }
    for (const flagSig of this.flags.values()) {
      flagSig.destroy()
    }
    this.entitiesMap.clear()
    this.flags.clear()
    this.engine.batch(() => {
      this.entityIds.value = []
      this.playerZone.value = ''
      this.interactTargetId.value = null
    })
  }

  private disposeEntitySignals(entity: ReactiveEntity): void {
    entity.hp.destroy()
    entity.isAlive.destroy()
    entity.isActive.destroy()
    entity.collisionMode.destroy()
    entity.slowFactor.destroy()
    entity.state.destroy()
  }

  /** Вычислить высоту пола (Y) в точке (x, z) на основе walkableZones */
  public getElevationAt(x: number, z: number): number {
    const zones = this.bounds.value.walkableZones
    if (!zones || zones.length === 0) return 0

    let found = false
    let bestElevation = 0
    for (let i = 0; zones.length > i; i++) {
      const zone = zones[i]
      if (
        zone.width * 0.5 >= Math.abs(x - zone.x) &&
        zone.depth * 0.5 >= Math.abs(z - zone.z)
      ) {
        const elev = zone.elevation ?? 0
        if (!found || elev > bestElevation) {
          bestElevation = elev
          found = true
        }
      }
    }
    return bestElevation
  }
}

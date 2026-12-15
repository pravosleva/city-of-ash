// src/render/prefabs/types.ts
import * as THREE from 'three'
import type { CleanupFn, ReactiveEngine } from '@pravosleva/reactive-engine'
import type { ReactiveEntity } from '../../core/WorldService'

export interface BuiltVisual {
  root: THREE.Group
  disposeBindings: CleanupFn[]
  /** Опциональный хук покадровой анимации (вращение турели, покачивание при ходьбе) */
  onFrame?: (dt: number, elapsed: number) => void
}

export type PrefabBuilder = (entity: ReactiveEntity, _engine: ReactiveEngine) => BuiltVisual

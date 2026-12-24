import type * as THREE from 'three'

export type PrefabFactory = (params?: Record<string, unknown>) => THREE.Object3D

const prefabsRegistry = new Map<string, PrefabFactory>()

export function registerPrefabs(map: Record<string, PrefabFactory>): void {
  for (const [key, factory] of Object.entries(map)) {
    prefabsRegistry.set(key, factory)
  }
}

export function createPrefab(type: string, params?: Record<string, unknown>): THREE.Object3D | null {
  const factory = prefabsRegistry.get(type)
  return factory ? factory(params) : null
}

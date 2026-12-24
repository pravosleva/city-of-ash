import * as THREE from 'three'
import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'

export interface ClonedModel {
  scene: THREE.Object3D
  animations: THREE.AnimationClip[]
}

export class AssetService extends BaseREServiceEnhanced {
  private readonly loader = new GLTFLoader()
  private readonly cache = new Map<string, Promise<GLTF>>()

  /** Загружает GLTF/GLB один раз и кэширует Promise (защита от дублирующих запросов) */
  public loadGltf(url: string): Promise<GLTF> {
    let pending = this.cache.get(url)
    if (!pending) {
      pending = new Promise<GLTF>((resolve, reject) => {
        this.loader.load(url, resolve, undefined, reject)
      })
      this.cache.set(url, pending)
    }
    return pending
  }

  /** Возвращает независимый клон модели со скелетом, переиспользуя геометрию и текстуры в GPU */
  public async instantiate(url: string): Promise<ClonedModel> {
    const gltf = await this.loadGltf(url)
    const clonedScene = cloneSkeleton(gltf.scene)

    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true
        child.receiveShadow = true
      }
    })

    return {
      scene: clonedScene,
      animations: gltf.animations,
    }
  }

  public clearCache(): void {
    this.cache.clear()
  }
}

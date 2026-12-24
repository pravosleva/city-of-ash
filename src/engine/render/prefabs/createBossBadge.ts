import * as THREE from 'three'
import type { ReactiveEngine, CleanupFn } from '@pravosleva/reactive-engine'
import type { ReactiveEntity } from '../../core/WorldService'

export interface BossBadgeHandle {
  sprite: THREE.Sprite
  dispose: CleanupFn
}

export function createBossAvatarSprite(
  entity: ReactiveEntity,
  engine: ReactiveEngine,
  options?: { yOffset?: number; scale?: number; borderColor?: string }
): BossBadgeHandle | null {
  const url = typeof entity.meta.avatarUrl === 'string' ? entity.meta.avatarUrl.trim() : ''
  if (!url) return null

  const yOffset = options?.yOffset ?? entity.size.y + 1.05
  const scale = options?.scale ?? 1.05
  const borderColor = options?.borderColor ?? '#f59e0b'

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace

  const drawPlaceholder = () => {
    ctx.clearRect(0, 0, size, size)
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, size / 2 - 10, 0, Math.PI * 2)
    ctx.fillStyle = '#1e293b'
    ctx.fill()
    ctx.lineWidth = 10
    ctx.strokeStyle = borderColor
    ctx.stroke()

    ctx.fillStyle = '#fca5a5'
    ctx.font = 'bold 96px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('⚠', size / 2, size / 2 + 4)
    texture.needsUpdate = true
  }

  drawPlaceholder()

  let disposed = false
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.onload = () => {
    if (disposed) return
    ctx.clearRect(0, 0, size, size)

    // Круглая маска с обрезкой по центру (object-fit: cover)
    ctx.save()
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, size / 2 - 12, 0, Math.PI * 2)
    ctx.closePath()
    ctx.clip()

    const aspect = img.width / (img.height || 1)
    let drawW = size
    let drawH = size
    let offsetX = 0
    let offsetY = 0
    if (aspect > 1) {
      drawW = size * aspect
      offsetX = -(drawW - size) / 2
    } else {
      drawH = size / aspect
      offsetY = -(drawH - size) / 2
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH)
    ctx.restore()

    // Неоновая круглая рамка вокруг портрета
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, size / 2 - 10, 0, Math.PI * 2)
    ctx.lineWidth = 10
    ctx.strokeStyle = borderColor
    ctx.stroke()

    texture.needsUpdate = true
  }
  img.src = url

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
  })
  const sprite = new THREE.Sprite(material)
  sprite.position.set(0, yOffset, 0)
  sprite.scale.set(scale, scale, 1)

  const stopVis = engine.effect(() => {
    sprite.visible = entity.isAlive.value && entity.isActive.value
  })

  return {
    sprite,
    dispose: () => {
      disposed = true
      stopVis()
      texture.dispose()
      material.dispose()
    },
  }
}

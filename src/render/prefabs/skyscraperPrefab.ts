import * as THREE from 'three'
import type { PrefabBuilder } from './types'
import { InputService } from '../../core/InputService'

export const buildSkyscraperPrefab: PrefabBuilder = (entity, engine) => {
  const input = engine.inject(InputService)
  const root = new THREE.Group()

  const w = entity.size.x || 5
  const h = entity.size.y || 14
  const d = entity.size.z || 5
  const neonColor = entity.color || 0x38bdf8

  // 1. Процедурная текстура светящихся окон небоскрёба
  const texW = 128
  const texH = 256
  const canvas = document.createElement('canvas')
  canvas.width = texW
  canvas.height = texH
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, texW, texH)

  const cols = 6
  const rows = 14
  const padX = 5
  const padY = 5
  const cellW = (texW - padX * (cols + 1)) / cols
  const cellH = (texH - padY * (rows + 1)) / rows

  // Детерминированный псевдорандом по координатам дома
  let seed = Math.abs(Math.round(entity.pos.x * 31 + entity.pos.z * 17)) + 7
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }

  for (let r = 0; rows > r; r++) {
    for (let c = 0; cols > c; c++) {
      const rnd = nextRand()
      if (rnd > 0.42) {
        ctx.fillStyle = rnd > 0.85 ? '#fef08a' : rnd > 0.65 ? '#bae6fd' : '#38bdf8'
      } else {
        ctx.fillStyle = '#1e293b'
      }
      const x = padX + c * (cellW + padX)
      const y = padY + r * (cellH + padY)
      ctx.fillRect(x, y, cellW, cellH)
    }
  }

  const windowTex = new THREE.CanvasTexture(canvas)
  windowTex.wrapS = THREE.RepeatWrapping
  windowTex.wrapT = THREE.RepeatWrapping
  windowTex.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 8)))
  windowTex.colorSpace = THREE.SRGBColorSpace

  const facadeMat = new THREE.MeshLambertMaterial({ map: windowTex })
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const neonMat = new THREE.MeshBasicMaterial({ color: neonColor })
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })

  const disposables: Array<{ dispose: () => void }> = [
    windowTex,
    facadeMat,
    roofMat,
    neonMat,
    beaconMat,
  ]

  // 2. Основной объём башни (мультиматериал: бока с окнами, крыша и низ — тёмный бетон)
  const towerGeo = new THREE.BoxGeometry(w, h, d)
  const materials = [facadeMat, facadeMat, roofMat, roofMat, facadeMat, facadeMat]
  const tower = new THREE.Mesh(towerGeo, materials)
  tower.position.y = h * 0.5
  root.add(tower)
  disposables.push(towerGeo)

  // 3. Архитектурный карниз и надстройка на крыше
  const trimGeo = new THREE.BoxGeometry(w + 0.24, 0.24, d + 0.24)
  const trim = new THREE.Mesh(trimGeo, neonMat)
  trim.position.y = h - 0.12
  root.add(trim)
  disposables.push(trimGeo)

  const penthouseGeo = new THREE.BoxGeometry(w * 0.55, 1.1, d * 0.55)
  const penthouse = new THREE.Mesh(penthouseGeo, roofMat)
  penthouse.position.y = h + 0.55
  root.add(penthouse)
  disposables.push(penthouseGeo)

  // 4. Радиомачта и мигающий красный авиационный маячок на вершине
  const spireGeo = new THREE.CylinderGeometry(0.04, 0.09, 2.8, 8)
  const spire = new THREE.Mesh(spireGeo, roofMat)
  spire.position.y = h + 2.4
  root.add(spire)
  disposables.push(spireGeo)

  const beaconGeo = new THREE.SphereGeometry(0.16, 8, 8)
  const beacon = new THREE.Mesh(beaconGeo, beaconMat)
  beacon.position.y = h + 3.85
  root.add(beacon)
  disposables.push(beaconGeo)

  const phaseOffset = (entity.pos.x + entity.pos.z) * 0.4

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) {
        item.dispose()
      }
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      // Мигание красного сигнального огня на крыше небоскрёба
      const blink = Math.sin(elapsed * 3.5 + phaseOffset) > 0
      beacon.visible = blink

      // В режиме top-down поджимаем высоту небоскрёбов до 3.6, чтобы они не перекрывали камеру
      const isTopDown = input.cameraMode.value === 'top-down'
      const targetScaleY = isTopDown ? Math.min(1, 3.6 / h) : 1
      root.scale.y += (targetScaleY - root.scale.y) * Math.min(1, dt * 10)
    },
  }
}

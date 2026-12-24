import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { InputService } from '~/engine/core/InputService'

export const buildSkyscraperPrefab: PrefabBuilder = (entity, engine) => {
  const input = engine.inject(InputService)
  const root = new THREE.Group()

  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const w = entity.size.x || 7
  const h = entity.size.y || 18
  const d = entity.size.z || 7
  const neonColor = entity.color || 0x38bdf8
  const isGloomy = Boolean(entity.meta.gloomy)

  const lobbyH = Math.min(3.4, h * 0.26)
  const upperH = Math.max(2.0, h - lobbyH)

  // 1. Процедурная текстура окон верхней башни
  const texW = 128
  const texH = 256
  const canvas = document.createElement('canvas')
  canvas.width = texW
  canvas.height = texH
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = isGloomy ? '#090d16' : '#0f172a'
  ctx.fillRect(0, 0, texW, texH)

  const cols = 6
  const rows = 14
  const padX = 5
  const padY = 5
  const cellW = (texW - padX * (cols + 1)) / cols
  const cellH = (texH - padY * (rows + 1)) / rows

  let seed = Math.abs(Math.round(entity.pos.x * 31 + entity.pos.z * 17)) + 7
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }

  const windowThreshold = isGloomy ? 0.84 : 0.42
  for (let r = 0; rows > r; r++) {
    for (let c = 0; cols > c; c++) {
      const rnd = nextRand()
      if (rnd > windowThreshold) {
        ctx.fillStyle = isGloomy
          ? rnd > 0.93
            ? '#94a3b8'
            : '#475569'
          : rnd > 0.85
            ? '#fef08a'
            : rnd > 0.65
              ? '#bae6fd'
              : '#38bdf8'
      } else {
        ctx.fillStyle = isGloomy ? '#0f172a' : '#1e293b'
      }
      const x = padX + c * (cellW + padX)
      const y = padY + r * (cellH + padY)
      ctx.fillRect(x, y, cellW, cellH)
    }
  }

  const windowTex = new THREE.CanvasTexture(canvas)
  windowTex.wrapS = THREE.RepeatWrapping
  windowTex.wrapT = THREE.RepeatWrapping
  windowTex.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(upperH / 7)))
  windowTex.colorSpace = THREE.SRGBColorSpace

  const facadeMat = new THREE.MeshLambertMaterial({ map: windowTex })
  const concreteMat = new THREE.MeshLambertMaterial({ color: isGloomy ? 0x263142 : 0x334155 })
  const darkStoneMat = new THREE.MeshLambertMaterial({ color: isGloomy ? 0x131b29 : 0x1e293b })
  const lobbyGlassMat = new THREE.MeshLambertMaterial({
    color: isGloomy ? 0x1e293b : 0x0ea5e9,
    emissive: isGloomy ? 0x0f172a : 0x0284c7,
    emissiveIntensity: isGloomy ? 0.1 : 0.35,
  })
  const doorGlassMat = new THREE.MeshBasicMaterial({ color: isGloomy ? 0x475569 : 0xe0f2fe })
  const sconceFlickerMat = new THREE.MeshBasicMaterial({
    color: isGloomy ? 0x64748b : 0xe0f2fe,
  })
  const neonMat = new THREE.MeshBasicMaterial({ color: neonColor })
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })

  const disposables: Array<{ dispose: () => void }> = [
    windowTex,
    facadeMat,
    concreteMat,
    darkStoneMat,
    lobbyGlassMat,
    doorGlassMat,
    sconceFlickerMat,
    neonMat,
    beaconMat,
  ]

  // 2. Бетонная отмостка вокруг основания здания
  const apronGeo = new THREE.BoxGeometry(w + 1.35, 0.14, d + 1.35)
  const apron = new THREE.Mesh(apronGeo, concreteMat)
  apron.position.y = 0.07
  rig.add(apron)
  disposables.push(apronGeo)

  // 3. Высокий первый этаж (стилобат-вестибюль с витринным остеклением и пилястрами)
  const lobbyGroup = new THREE.Group()
  rig.add(lobbyGroup)

  const lobbyCoreGeo = new THREE.BoxGeometry(w - 0.16, lobbyH - 0.24, d - 0.16)
  const lobbyCore = new THREE.Mesh(lobbyCoreGeo, lobbyGlassMat)
  lobbyCore.position.y = 0.14 + (lobbyH - 0.24) * 0.5

  const beltGeo = new THREE.BoxGeometry(w + 0.18, 0.24, d + 0.18)
  const lobbyBelt = new THREE.Mesh(beltGeo, darkStoneMat)
  lobbyBelt.position.y = lobbyH + 0.02

  const neonBeltGeo = new THREE.BoxGeometry(w + 0.24, 0.08, d + 0.24)
  const lobbyNeonBelt = new THREE.Mesh(neonBeltGeo, neonMat)
  lobbyNeonBelt.position.y = lobbyH + 0.16

  lobbyGroup.add(lobbyCore, lobbyBelt, lobbyNeonBelt)
  disposables.push(lobbyCoreGeo, beltGeo, neonBeltGeo)

  const pilasterGeo = new THREE.BoxGeometry(0.46, lobbyH, 0.46)
  disposables.push(pilasterGeo)
  for (const [px, pz] of [
    [-w * 0.5 + 0.18, -d * 0.5 + 0.18],
    [w * 0.5 - 0.18, -d * 0.5 + 0.18],
    [-w * 0.5 + 0.18, d * 0.5 - 0.18],
    [w * 0.5 - 0.18, d * 0.5 - 0.18],
  ]) {
    const pilaster = new THREE.Mesh(pilasterGeo, darkStoneMat)
    pilaster.position.set(px, 0.14 + lobbyH * 0.5, pz)
    lobbyGroup.add(pilaster)
  }

  // 4. Парадный подъезд: крыльцо, ступени лестницы, двери и козырёк
  const entranceZ = d * 0.5
  const porchW = Math.min(3.2, w * 0.48)

  const landingGeo = new THREE.BoxGeometry(porchW, 0.36, 0.9)
  const step1Geo = new THREE.BoxGeometry(porchW + 0.2, 0.24, 0.38)
  const step2Geo = new THREE.BoxGeometry(porchW + 0.36, 0.12, 0.36)
  const doorFrameGeo = new THREE.BoxGeometry(porchW * 0.72, lobbyH * 0.76, 0.16)
  const doorGlassGeo = new THREE.BoxGeometry(porchW * 0.6, lobbyH * 0.68, 0.18)
  const canopyGeo = new THREE.BoxGeometry(porchW + 0.6, 0.18, 1.35)
  const canopyStripGeo = new THREE.BoxGeometry(porchW + 0.64, 0.06, 1.39)
  const sconceGeo = new THREE.BoxGeometry(0.14, 0.42, 0.14)

  disposables.push(
    landingGeo,
    step1Geo,
    step2Geo,
    doorFrameGeo,
    doorGlassGeo,
    canopyGeo,
    canopyStripGeo,
    sconceGeo
  )

  const landing = new THREE.Mesh(landingGeo, concreteMat)
  landing.position.set(0, 0.18, entranceZ + 0.35)

  const step1 = new THREE.Mesh(step1Geo, concreteMat)
  step1.position.set(0, 0.12, entranceZ + 0.92)

  const step2 = new THREE.Mesh(step2Geo, concreteMat)
  step2.position.set(0, 0.06, entranceZ + 1.24)

  const doorFrame = new THREE.Mesh(doorFrameGeo, darkStoneMat)
  doorFrame.position.set(0, 0.36 + lobbyH * 0.76 * 0.5, entranceZ + 0.02)

  const doorGlass = new THREE.Mesh(doorGlassGeo, doorGlassMat)
  doorGlass.position.set(0, 0.36 + lobbyH * 0.68 * 0.5, entranceZ + 0.04)

  const canopy = new THREE.Mesh(canopyGeo, darkStoneMat)
  canopy.position.set(0, 0.36 + lobbyH * 0.78, entranceZ + 0.62)

  const canopyStrip = new THREE.Mesh(canopyStripGeo, neonMat)
  canopyStrip.position.set(0, 0.36 + lobbyH * 0.78, entranceZ + 0.62)

  const sconceL = new THREE.Mesh(sconceGeo, doorGlassMat)
  sconceL.position.set(-porchW * 0.44, 0.36 + lobbyH * 0.5, entranceZ + 0.08)
  const sconceR = new THREE.Mesh(sconceGeo, sconceFlickerMat)
  sconceR.position.set(porchW * 0.44, 0.36 + lobbyH * 0.5, entranceZ + 0.08)

  lobbyGroup.add(
    landing,
    step1,
    step2,
    doorFrame,
    doorGlass,
    canopy,
    canopyStrip,
    sconceL,
    sconceR
  )

  // 5. Верхняя башня с окнами, карнизом и радиомачтой (масштабируется отдельно в top-down)
  const upperTowerGroup = new THREE.Group()
  upperTowerGroup.position.y = lobbyH + 0.14
  rig.add(upperTowerGroup)

  const towerGeo = new THREE.BoxGeometry(w, upperH, d)
  const materials = [facadeMat, facadeMat, darkStoneMat, darkStoneMat, facadeMat, facadeMat]
  const tower = new THREE.Mesh(towerGeo, materials)
  tower.position.y = upperH * 0.5
  upperTowerGroup.add(tower)
  disposables.push(towerGeo)

  const trimGeo = new THREE.BoxGeometry(w + 0.24, 0.24, d + 0.24)
  const trim = new THREE.Mesh(trimGeo, neonMat)
  trim.position.y = upperH - 0.12
  upperTowerGroup.add(trim)
  disposables.push(trimGeo)

  const penthouseGeo = new THREE.BoxGeometry(w * 0.55, 1.1, d * 0.55)
  const penthouse = new THREE.Mesh(penthouseGeo, darkStoneMat)
  penthouse.position.y = upperH + 0.55
  upperTowerGroup.add(penthouse)
  disposables.push(penthouseGeo)

  const spireGeo = new THREE.CylinderGeometry(0.04, 0.09, 2.8, 8)
  const spire = new THREE.Mesh(spireGeo, darkStoneMat)
  spire.position.y = upperH + 2.4
  upperTowerGroup.add(spire)
  disposables.push(spireGeo)

  const beaconGeo = new THREE.SphereGeometry(0.16, 8, 8)
  const beacon = new THREE.Mesh(beaconGeo, beaconMat)
  beacon.position.y = upperH + 3.85
  upperTowerGroup.add(beacon)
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
      const blink = Math.sin(elapsed * 3.5 + phaseOffset) > 0
      beacon.visible = blink

      if (isGloomy) {
        // Редкое помаргивание старой лампы в подъезде
        const cycle = (elapsed * 1.3 + phaseOffset) % 6.0
        const isFlickering = cycle > 5.4 && Math.sin(elapsed * 42) > 0
        sconceR.visible = !isFlickering
      }

      const isTopDown = input.cameraMode.value === 'top-down'
      const targetUpperScaleY = isTopDown ? Math.min(1, 1.4 / upperH) : 1
      upperTowerGroup.scale.y += (targetUpperScaleY - upperTowerGroup.scale.y) * Math.min(1, dt * 10)
    },
  }
}

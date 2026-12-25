import * as THREE from 'three'
import type { CleanupFn } from '@pravosleva/reactive-engine'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

function createNeonSignTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 160
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#09090b'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.lineWidth = 8
  ctx.strokeStyle = '#ef4444'
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16)

  ctx.fillStyle = '#ffffff'
  ctx.font = '900 46px "Oswald", "Arial Black", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export const buildNoirPropPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const disposables: Array<{ dispose: () => void }> = []
  const disposeBindings: CleanupFn[] = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  const style = String(entity.meta.propStyle ?? 'container')
  const rotY = Number(entity.meta.rotY ?? 0)
  root.rotation.y = rotY

  // 1. Гофрированный грузовой контейнер
  if (style === 'container') {
    const w = entity.size.x || 2.4
    const h = entity.size.y || 2.5
    const d = entity.size.z || 6.0

    const bodyGeo = new THREE.BoxGeometry(w, h, d)
    const bodyMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x1e293b })
    const body = new THREE.Mesh(bodyGeo, bodyMat)
    body.position.y = h / 2
    root.add(body)
    disposables.push(bodyGeo, bodyMat)

    const ribGeo = new THREE.BoxGeometry(w + 0.08, h - 0.24, 0.12)
    const ribMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
    disposables.push(ribGeo, ribMat)

    const ribCount = Math.max(4, Math.floor(d / 0.55))
    for (let i = 0; ribCount > i; i++) {
      const t = ribCount > 1 ? i / (ribCount - 1) - 0.5 : 0
      const rib = new THREE.Mesh(ribGeo, ribMat)
      rib.position.set(0, h / 2, t * (d - 0.5))
      root.add(rib)
    }

    return { root, disposeBindings }
  }

  // 2. Уличный фонарь с конусом холодного света и мерцанием
  if (style === 'streetlight') {
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x18181b })
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    })

    const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8)
    const pole = new THREE.Mesh(poleGeo, poleMat)
    pole.position.y = 2.2

    const armGeo = new THREE.BoxGeometry(1.1, 0.08, 0.08)
    const arm = new THREE.Mesh(armGeo, poleMat)
    arm.position.set(0.45, 4.35, 0)

    const lampGeo = new THREE.BoxGeometry(0.42, 0.1, 0.24)
    const lamp = new THREE.Mesh(lampGeo, lampMat)
    lamp.position.set(0.85, 4.28, 0)

    const coneGeo = new THREE.ConeGeometry(2.1, 4.2, 16, 1, true)
    const cone = new THREE.Mesh(coneGeo, coneMat)
    cone.position.set(0.85, 2.15, 0)

    root.add(pole, arm, lamp, cone)
    disposables.push(poleMat, lampMat, coneMat, poleGeo, armGeo, lampGeo, coneGeo)

    const flicker = Boolean(entity.meta.flicker)
    return {
      root,
      disposeBindings,
      onFrame: flicker
        ? (_dt, elapsed) => {
            const on = Math.sin(elapsed * 19.3) * Math.cos(elapsed * 7.1) > -0.65
            lampMat.color.setHex(on ? 0xffffff : 0x334155)
            cone.visible = on
          }
        : undefined,
    }
  }

  // 3. Неоновая вывеска на стойке (Sin City Red & White)
  if (style === 'neon-sign') {
    const label = String(entity.meta.signText ?? 'SECTOR-4 // DOCKS')
    const tex = createNeonSignTexture(label)
    const boardGeo = new THREE.BoxGeometry(0.22, 1.35, 3.8)
    const sideMat = new THREE.MeshLambertMaterial({ color: 0x09090b })
    const faceMat = new THREE.MeshBasicMaterial({ map: tex })

    const board = new THREE.Mesh(boardGeo, [
      faceMat,
      faceMat,
      sideMat,
      sideMat,
      sideMat,
      sideMat,
    ])
    board.position.y = 2.6
    root.add(board)

    const postGeo = new THREE.CylinderGeometry(0.09, 0.11, 3.3, 8)
    const post = new THREE.Mesh(postGeo, sideMat)
    post.position.y = 1.65
    root.add(post)

    disposables.push(tex, boardGeo, sideMat, faceMat, postGeo)
    return { root, disposeBindings }
  }

  // 4. Силуэт погибшей связной «Стекло» в белом плаще на мокром асфальте
  if (style === 'fallen-informant') {
    const coatMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x09090b })
    const bloodMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 })

    const torsoGeo = new THREE.BoxGeometry(0.55, 0.24, 0.95)
    const torso = new THREE.Mesh(torsoGeo, coatMat)
    torso.position.set(0, 0.14, 0)
    torso.rotation.y = 0.2

    const headGeo = new THREE.SphereGeometry(0.17, 10, 10)
    const head = new THREE.Mesh(headGeo, darkMat)
    head.position.set(0.08, 0.17, 0.58)

    const legsGeo = new THREE.BoxGeometry(0.42, 0.18, 0.85)
    const legs = new THREE.Mesh(legsGeo, darkMat)
    legs.position.set(-0.08, 0.1, -0.78)
    legs.rotation.y = -0.25

    const puddleGeo = new THREE.CircleGeometry(1.15, 18)
    puddleGeo.rotateX(-Math.PI / 2)
    const puddle = new THREE.Mesh(puddleGeo, bloodMat)
    puddle.position.set(0.15, 0.015, 0.25)

    root.add(torso, head, legs, puddle)
    disposables.push(coatMat, darkMat, bloodMat, torsoGeo, headGeo, legsGeo, puddleGeo)
    return { root, disposeBindings }
  }

  // 4.5. Фасад городского дома (вайб Stray: тёмные стены, светящиеся окна, кондиционеры)
  if (style === 'building-facade') {
    const w = entity.size.x || 10
    const h = entity.size.y || 9
    const d = entity.size.z || 4

    const wallGeo = new THREE.BoxGeometry(w, h, d)
    const wallMat = new THREE.MeshLambertMaterial({ color: entity.color || 0x121318 })
    const wall = new THREE.Mesh(wallGeo, wallMat)
    wall.position.y = h / 2
    root.add(wall)
    disposables.push(wallGeo, wallMat)

    // Ряды светящихся окон (холодный белый / редкий багровый акцент)
    const winGeo = new THREE.BoxGeometry(0.95, 1.35, 0.14)
    const winLitMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 })
    const winRedMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    const winDarkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
    disposables.push(winGeo, winLitMat, winRedMat, winDarkMat)

    const alongZ = d > w
    const span = alongZ ? d : w
    const cols = Math.max(2, Math.floor((span - 1.5) / 2.4))
    const rows = Math.max(2, Math.floor((h - 2.2) / 2.6))

    for (let r = 0; rows > r; r++) {
      for (let c = 0; cols > c; c++) {
        const offset = -((cols - 1) * 2.4) / 2 + c * 2.4
        const wy = 2.4 + r * 2.5
        const hash = (r * 7 + c * 13) % 5
        const mat = hash === 0 ? winLitMat : hash === 1 ? winRedMat : winDarkMat

        const winA = new THREE.Mesh(winGeo, mat)
        const winB = new THREE.Mesh(winGeo, mat)

        if (alongZ) {
          winA.rotation.y = Math.PI / 2
          winB.rotation.y = Math.PI / 2
          winA.position.set(w / 2 + 0.05, wy, offset)
          winB.position.set(-w / 2 - 0.05, wy, offset)
        } else {
          winA.position.set(offset, wy, d / 2 + 0.05)
          winB.position.set(offset, wy, -d / 2 - 0.05)
        }
        root.add(winA, winB)
      }
    }

    // Навесные блоки кондиционеров на уровне 1–2 этажа
    const acGeo = new THREE.BoxGeometry(1.1, 0.75, 0.65)
    const acMat = new THREE.MeshLambertMaterial({ color: 0x3f3f46 })
    disposables.push(acGeo, acMat)

    const ac1 = new THREE.Mesh(acGeo, acMat)
    ac1.position.set(-w * 0.25, 2.7, d / 2 + 0.3)
    const ac2 = new THREE.Mesh(acGeo, acMat)
    ac2.position.set(w * 0.25, 4.8, d / 2 + 0.3)
    root.add(ac1, ac2)

    return { root, disposeBindings }
  }

  // 4.6. Уличный блок вентиляции / трансформаторная будка (вайб Stray)
  if (style === 'vent-unit') {
    const w = entity.size.x || 2.2
    const h = entity.size.y || 1.8
    const d = entity.size.z || 1.6

    const boxGeo = new THREE.BoxGeometry(w, h, d)
    const boxMat = new THREE.MeshLambertMaterial({ color: 0x27272a })
    const box = new THREE.Mesh(boxGeo, boxMat)
    box.position.y = h / 2
    root.add(box)

    const fanGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.14, 14)
    fanGeo.rotateX(Math.PI / 2)
    const fanMat = new THREE.MeshLambertMaterial({ color: 0x09090b })
    const fan = new THREE.Mesh(fanGeo, fanMat)
    fan.position.set(0, h * 0.55, d / 2 + 0.05)
    root.add(fan)

    const ledGeo = new THREE.BoxGeometry(0.18, 0.18, 0.12)
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    const led = new THREE.Mesh(ledGeo, ledMat)
    led.position.set(w * 0.32, h * 0.8, d / 2 + 0.05)
    root.add(led)

    disposables.push(boxGeo, boxMat, fanGeo, fanMat, ledGeo, ledMat)
    return {
      root,
      disposeBindings,
      onFrame: (dt) => {
        fan.rotation.z += dt * 5.5
      },
    }
  }

  // 4.7. Мусорные баки и мешки в подворотне
  if (style === 'alley-trash') {
    const binGeo = new THREE.BoxGeometry(1.4, 1.15, 0.95)
    const binMat = new THREE.MeshLambertMaterial({ color: 0x1f2937 })
    const bin = new THREE.Mesh(binGeo, binMat)
    bin.position.set(0, 0.58, 0)

    const lidGeo = new THREE.BoxGeometry(1.46, 0.12, 1.02)
    const lidMat = new THREE.MeshLambertMaterial({ color: 0x09090b })
    const lid = new THREE.Mesh(lidGeo, lidMat)
    lid.position.set(0, 1.18, 0)
    lid.rotation.z = 0.08

    const bagGeo = new THREE.DodecahedronGeometry(0.36, 0)
    const bagMat = new THREE.MeshLambertMaterial({ color: 0x111827 })
    const bag = new THREE.Mesh(bagGeo, bagMat)
    bag.position.set(0.95, 0.32, 0.15)

    root.add(bin, lid, bag)
    disposables.push(binGeo, binMat, lidGeo, lidMat, bagGeo, bagMat)
    return { root, disposeBindings }
  }

  // 5. Индустриальное укрытие (бетонный блок с верхней кромкой)
  const w = entity.size.x || 3.0
  const h = entity.size.y || 1.4
  const d = entity.size.z || 1.4

  const blockGeo = new THREE.BoxGeometry(w, h, d)
  const blockMat = new THREE.MeshLambertMaterial({ color: 0x27272a })
  const block = new THREE.Mesh(blockGeo, blockMat)
  block.position.y = h / 2
  root.add(block)

  const capGeo = new THREE.BoxGeometry(w + 0.06, 0.12, d + 0.06)
  const capMat = new THREE.MeshLambertMaterial({ color: 0x52525b })
  const cap = new THREE.Mesh(capGeo, capMat)
  cap.position.y = h
  root.add(cap)

  disposables.push(blockGeo, blockMat, capGeo, capMat)
  return { root, disposeBindings }
}

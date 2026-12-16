import * as THREE from 'three'
import type { PrefabBuilder } from './types'

export const buildHazardBotPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()

  const primaryColor = entity.color || 0xa855f7
  const dangerColor = 0xef4444
  const darkMetal = 0x1e293b

  const darkMat = new THREE.MeshLambertMaterial({ color: darkMetal })
  const bodyMat = new THREE.MeshLambertMaterial({ color: primaryColor })
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 })
  const emitterMat = new THREE.MeshLambertMaterial({
    color: dangerColor,
    emissive: dangerColor,
    emissiveIntensity: 0.85,
  })

  const disposables: Array<{ dispose: () => void }> = [darkMat, bodyMat, coreMat, emitterMat]

    // 1. Тяжёлое бронированное основание + 4 стабилизирующие опоры
  const baseGeo = new THREE.CylinderGeometry(0.56, 0.72, 0.28, 8)
  const base = new THREE.Mesh(baseGeo, darkMat)
  base.position.y = 0.14
  root.add(base)
  disposables.push(baseGeo)

  const strutGeo = new THREE.BoxGeometry(0.18, 0.34, 0.28)
  disposables.push(strutGeo)
  for (let i = 0; 4 > i; i++) {
    const angle = (i * Math.PI) / 2
    const strut = new THREE.Mesh(strutGeo, bodyMat)
    strut.position.set(Math.cos(angle) * 0.56, 0.2, Math.sin(angle) * 0.56)
    strut.rotation.y = -angle
    root.add(strut)
  }

  // 2. Центральный плазменный стержень и защитные рёбра
  const coreGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.05, 14)
  const core = new THREE.Mesh(coreGeo, coreMat)
  core.position.y = 0.8
  root.add(core)
  disposables.push(coreGeo)

  const ribGeo = new THREE.BoxGeometry(0.1, 1.02, 0.14)
  disposables.push(ribGeo)
  for (let i = 0; 4 > i; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4
    const rib = new THREE.Mesh(ribGeo, darkMat)
    rib.position.set(Math.cos(angle) * 0.36, 0.8, Math.sin(angle) * 0.36)
    rib.rotation.y = -angle
    root.add(rib)
  }

  // 3. Вращающиеся катушки-индукторы Теслы
  const coilGroup = new THREE.Group()
  coilGroup.position.y = 0.82
  root.add(coilGroup)

  const ringGeo = new THREE.TorusGeometry(0.46, 0.045, 8, 24)
  ringGeo.rotateX(Math.PI / 2)
  disposables.push(ringGeo)

  const lowerCoil = new THREE.Mesh(ringGeo, bodyMat)
  lowerCoil.position.y = -0.22
  const upperCoil = new THREE.Mesh(ringGeo, bodyMat)
  upperCoil.position.y = 0.22
  coilGroup.add(lowerCoil, upperCoil)

  // 4. Верхний парящий кристалл-излучатель
  const topGroup = new THREE.Group()
  topGroup.position.y = 1.56
  root.add(topGroup)

  const crystalGeo = new THREE.OctahedronGeometry(0.26, 0)
  const capGeo = new THREE.ConeGeometry(0.32, 0.22, 8)
  disposables.push(crystalGeo, capGeo)

  const crystal = new THREE.Mesh(crystalGeo, emitterMat)
  const cap = new THREE.Mesh(capGeo, darkMat)
  cap.position.y = -0.2
  topGroup.add(crystal, cap)

  // 5. Визуализация красной опасной зоны и ударной волны (auraRadius)
  const auraRadius = Number(entity.meta.auraRadius ?? 0)
  let pulseRing: THREE.Mesh | null = null
  let pulseMat: THREE.MeshBasicMaterial | null = null

  if (auraRadius > 0) {
    const auraGroup = new THREE.Group()
    root.add(auraGroup)

    // Полупрозрачная подложка опасной зоны
    const zoneGeo = new THREE.CircleGeometry(auraRadius, 40)
    zoneGeo.rotateX(-Math.PI / 2)
    const zoneMat = new THREE.MeshBasicMaterial({
      color: dangerColor,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })

    // Чёткий внешний контур границы поражения
    const borderGeo = new THREE.RingGeometry(auraRadius - 0.1, auraRadius, 40)
    borderGeo.rotateX(-Math.PI / 2)
    const borderMat = new THREE.MeshBasicMaterial({
      color: dangerColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })

    // Внутреннее предупреждающее кольцо
    const innerGeo = new THREE.RingGeometry(auraRadius * 0.52 - 0.04, auraRadius * 0.52, 32)
    innerGeo.rotateX(-Math.PI / 2)
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xf87171,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })

    // Расходящаяся ударная волна от центра к краю
    const pulseGeo = new THREE.RingGeometry(0.88, 1.0, 36)
    pulseGeo.rotateX(-Math.PI / 2)
    pulseMat = new THREE.MeshBasicMaterial({
      color: 0xfca5a5,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    })

    disposables.push(zoneGeo, zoneMat, borderGeo, borderMat, innerGeo, innerMat, pulseGeo, pulseMat)

    const zoneDisc = new THREE.Mesh(zoneGeo, zoneMat)
    zoneDisc.position.y = 0.015

    const borderRing = new THREE.Mesh(borderGeo, borderMat)
    borderRing.position.y = 0.022

    const innerRing = new THREE.Mesh(innerGeo, innerMat)
    innerRing.position.y = 0.02

    pulseRing = new THREE.Mesh(pulseGeo, pulseMat)
    pulseRing.position.y = 0.025

    auraGroup.add(zoneDisc, borderRing, innerRing, pulseRing)
  }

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

  const auraInterval = Math.max(0.25, Number(entity.meta.auraInterval ?? 0.75))

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      if (!entity.isAlive.value) return

      // Вращение катушек и парящего кристалла-излучателя
      coilGroup.rotation.y += dt * 1.8
      topGroup.rotation.y -= dt * 3.1
      topGroup.position.y = 1.56 + Math.sin(elapsed * 5) * 0.06

      // Пульсация центрального плазменного стержня
      const coreScale = 0.94 + Math.sin(elapsed * 10) * 0.08
      core.scale.set(coreScale, 1, coreScale)

      // Волна энергии, расходящаяся от центра к границе auraRadius в такт урону
      if (pulseRing && pulseMat && auraRadius > 0) {
        const phase = (elapsed % auraInterval) / auraInterval // 0 -> 1
        const currentR = Math.max(0.35, phase * auraRadius)
        pulseRing.scale.setScalar(currentR)
        pulseMat.opacity = (1 - phase) * 0.75
      }
    },
  }
}

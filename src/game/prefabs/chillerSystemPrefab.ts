import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildChillerSystemPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const frameMat = new THREE.MeshLambertMaterial({ color: 0x1f242d })
  const chillerBodyMat = new THREE.MeshLambertMaterial({ color: 0x374151 })
  const hydroBodyMat = new THREE.MeshLambertMaterial({ color: 0x4b5563 })
  const coilFinMat = new THREE.MeshLambertMaterial({ color: 0x6b7280 })
  const fanBladeMat = new THREE.MeshLambertMaterial({ color: 0x111827 })
  const supplyPipeMat = new THREE.MeshLambertMaterial({ color: 0x64748b }) // Изолированный подающий контур (светло-стальной)
  const returnPipeMat = new THREE.MeshLambertMaterial({ color: 0x475569 }) // Обратный контур (тёмно-стальной)
  const pumpMotorMat = new THREE.MeshLambertMaterial({ color: 0x27272a })
  const tankMat = new THREE.MeshLambertMaterial({ color: 0x18181b })
  const statusLedMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 })

  const disposables: Array<{ dispose: () => void }> = [
    frameMat,
    chillerBodyMat,
    hydroBodyMat,
    coilFinMat,
    fanBladeMat,
    supplyPipeMat,
    returnPipeMat,
    pumpMotorMat,
    tankMat,
    statusLedMat,
  ]

  // 1. Общая стальная рама-основание всей холодильной станции (длина по X: 6.2 м, глубина по Z: 2.2 м)
  const skidGeo = new THREE.BoxGeometry(6.2, 0.16, 2.2)
  const skid = new THREE.Mesh(skidGeo, frameMat)
  skid.position.set(0, 0.08, 0)
  rig.add(skid)
  disposables.push(skidGeo)

  // 2. КОМПРЕССОРНО-ИСПАРИТЕЛЬНЫЙ БЛОК ЧИЛЛЕРА (слева: X = -1.95)
  const chillerCabGeo = new THREE.BoxGeometry(2.0, 1.75, 1.65)
  const chillerCab = new THREE.Mesh(chillerCabGeo, chillerBodyMat)
  chillerCab.position.set(-1.95, 1.03, 0)

  const ctrlBoxGeo = new THREE.BoxGeometry(0.55, 0.72, 0.14)
  const ctrlBox = new THREE.Mesh(ctrlBoxGeo, frameMat)
  ctrlBox.position.set(-2.3, 1.15, 0.86)

  const ledGeo = new THREE.BoxGeometry(0.32, 0.14, 0.04)
  const led = new THREE.Mesh(ledGeo, statusLedMat)
  led.position.set(-2.3, 1.32, 0.93)

  // Горизонтальный кожухотрубный испаритель на передней раме чиллера
  const evapGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.45, 12)
  evapGeo.rotateZ(Math.PI / 2)
  const evap = new THREE.Mesh(evapGeo, tankMat)
  evap.position.set(-1.65, 0.48, 0.68)

  rig.add(chillerCab, ctrlBox, led, evap)
  disposables.push(chillerCabGeo, ctrlBoxGeo, ledGeo, evapGeo)

  // 3. ВЫНОСНОЙ КОНДЕНСАТОР ВОЗДУШНОГО ОХЛАЖДЕНИЯ С V-ОБРАЗНЫМИ ТЕПЛООБМЕННИКАМИ И ВЕНТИЛЯТОРАМИ (по центру: X = +0.25)
  const condBaseGeo = new THREE.BoxGeometry(2.1, 1.55, 1.7)
  const condBase = new THREE.Mesh(condBaseGeo, chillerBodyMat)
  condBase.position.set(0.25, 0.93, 0)

  const finPanelGeo = new THREE.BoxGeometry(1.9, 1.15, 0.08)
  const finFront = new THREE.Mesh(finPanelGeo, coilFinMat)
  finFront.position.set(0.25, 0.98, 0.86)
  const finBack = new THREE.Mesh(finPanelGeo, coilFinMat)
  finBack.position.set(0.25, 0.98, -0.86)

  rig.add(condBase, finFront, finBack)
  disposables.push(condBaseGeo, finPanelGeo)

  // Два верхних осевых вентилятора конденсатора
  const shroudGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.16, 16, 1, true)
  const bladeGeo = new THREE.BoxGeometry(0.72, 0.03, 0.12)
  disposables.push(shroudGeo, bladeGeo)

  const fanRotors: THREE.Group[] = []
  for (const fx of [-0.24, 0.74]) {
    const shroud = new THREE.Mesh(shroudGeo, frameMat)
    shroud.position.set(fx, 1.78, 0)

    const rotor = new THREE.Group()
    rotor.position.set(fx, 1.78, 0)
    const b1 = new THREE.Mesh(bladeGeo, fanBladeMat)
    const b2 = new THREE.Mesh(bladeGeo, fanBladeMat)
    b2.rotation.y = Math.PI / 2
    rotor.add(b1, b2)

    rig.add(shroud, rotor)
    fanRotors.push(rotor)
  }

  // 4. ГИДРОМОДУЛЬ С НАСОСНОЙ ГРУППОЙ И МЕМБРАННЫМ РАСШИРИТЕЛЬНЫМ БАКОМ (справа: X = +2.25)
  const hydroCabinetGeo = new THREE.BoxGeometry(1.45, 1.55, 1.55)
  const hydroCabinet = new THREE.Mesh(hydroCabinetGeo, hydroBodyMat)
  hydroCabinet.position.set(2.25, 0.93, -0.05)

  // Расширительный бак и буферная ёмкость
  const expTankGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.95, 12)
  const expTank = new THREE.Mesh(expTankGeo, supplyPipeMat)
  expTank.position.set(1.85, 0.65, 0.72)

  // Сдвоенные циркуляционные насосы с электродвигателями
  const pumpBodyGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.42, 10)
  pumpBodyGeo.rotateX(Math.PI / 2)
  for (const px of [2.32, 2.72]) {
    const pump = new THREE.Mesh(pumpBodyGeo, pumpMotorMat)
    pump.position.set(px, 0.44, 0.74)
    rig.add(pump)
  }

  rig.add(hydroCabinet, expTank)
  disposables.push(hydroCabinetGeo, expTankGeo, pumpBodyGeo)

  // 5. ТРУБОПРОВОДНАЯ ОБВЯЗКА (КОММУТАЦИЯ ВСЕХ 3 УЗЛОВ В ЕДИНЫЙ КОНТУР)
  const pipeHGeo = new THREE.CylinderGeometry(0.065, 0.065, 1.0, 10)
  pipeHGeo.rotateZ(Math.PI / 2)
  const pipeVGeo = new THREE.CylinderGeometry(0.065, 0.065, 1.0, 10)
  const pipeZGeo = new THREE.CylinderGeometry(0.065, 0.065, 1.0, 10)
  pipeZGeo.rotateX(Math.PI / 2)
  const flangeGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.06, 10)
  flangeGeo.rotateZ(Math.PI / 2)
  disposables.push(pipeHGeo, pipeVGeo, pipeZGeo, flangeGeo)

  // Фреоновый контур: Чиллер (-1.95) <-> Конденсатор (+0.25) (верхняя магистраль)
  const refrigSupply = new THREE.Mesh(pipeHGeo, returnPipeMat)
  refrigSupply.scale.set(1, 2.2, 1)
  refrigSupply.position.set(-0.85, 1.62, 0.45)

  const refrigReturn = new THREE.Mesh(pipeHGeo, supplyPipeMat)
  refrigReturn.scale.set(1, 2.2, 1)
  refrigReturn.position.set(-0.85, 1.38, 0.45)

  // Водяной/гликолевый контур: Испаритель чиллера (-1.65) <-> Гидромодуль (+2.25) (передняя коллекторная гребёнка)
  const waterSupplyHeader = new THREE.Mesh(pipeHGeo, supplyPipeMat)
  waterSupplyHeader.scale.set(1, 4.3, 1)
  waterSupplyHeader.position.set(0.35, 0.72, 0.94)

  const waterReturnHeader = new THREE.Mesh(pipeHGeo, returnPipeMat)
  waterReturnHeader.scale.set(1, 4.3, 1)
  waterReturnHeader.position.set(0.35, 0.96, 0.94)

  // Вертикальные стояки врезки в испаритель чиллера и в гидромодуль + уход труб в стену здания (-Z)
  for (const [vx, vy, vh, vz, mat] of [
    [-1.75, 0.6, 0.35, 0.94, supplyPipeMat],
    [-1.45, 0.72, 0.55, 0.94, returnPipeMat],
    [1.85, 0.9, 0.45, 0.94, supplyPipeMat],
    [2.52, 0.72, 0.52, 0.94, returnPipeMat],
  ] as const) {
    const riser = new THREE.Mesh(pipeVGeo, mat)
    riser.scale.set(1, vh, 1)
    riser.position.set(vx, vy, vz)
    rig.add(riser)
  }

  // Магистральные трубы подачи и обратки от гидромодуля в стену здания
  for (const [mx, my, mat] of [
    [2.15, 1.35, supplyPipeMat],
    [2.55, 1.35, returnPipeMat],
  ] as const) {
    const mainToWall = new THREE.Mesh(pipeZGeo, mat)
    mainToWall.scale.set(1, 1, 1.45)
    mainToWall.position.set(mx, my, -0.85)
    rig.add(mainToWall)
  }

  // Соединительные фланцы-задвижки на коллекторах
  for (const fx of [-0.95, 0.35, 1.55]) {
    const f1 = new THREE.Mesh(flangeGeo, frameMat)
    f1.position.set(fx, 0.72, 0.94)
    const f2 = new THREE.Mesh(flangeGeo, frameMat)
    f2.position.set(fx, 0.96, 0.94)
    rig.add(f1, f2)
  }

  rig.add(refrigSupply, refrigReturn, waterSupplyHeader, waterReturnHeader)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt) => {
      for (let i = 0; fanRotors.length > i; i++) {
        fanRotors[i].rotation.y += dt * (i % 2 === 0 ? 11.5 : -11.5)
      }
    },
  }
}

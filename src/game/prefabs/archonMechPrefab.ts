import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface ArchonSparkState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildArchonMechPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const scaleFactor = Math.max(0.95, (entity.size.y || 2.65) / 2.65)
  rig.scale.setScalar(scaleFactor)

  const armorMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.14,
  })
  const darkSteelMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const pistonChromeMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  const goldTrimMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b })
  const gunSteelMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const muzzleGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const canopyGlassMat = new THREE.MeshLambertMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  })
  const shieldDomeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    wireframe: true,
  })
  const reactorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const cabinLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })

  // Материалы пилота (директор Артур Вэнс в кабине)
  const suitMat = new THREE.MeshLambertMaterial({ color: 0x090d16 })
  const shirtMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  const tieMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })

  const sparkHotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const sparkAmberMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })

  const disposables: Array<{ dispose: () => void }> = [
    armorMat,
    darkSteelMat,
    pistonChromeMat,
    goldTrimMat,
    gunSteelMat,
    muzzleGlowMat,
    canopyGlassMat,
    shieldDomeMat,
    reactorMat,
    cabinLightMat,
    suitMat,
    shirtMat,
    tieMat,
    skinMat,
    hairMat,
    sparkHotMat,
    sparkAmberMat,
  ]

  // 1. Энергетический купол щита конденсаторов вокруг широкой машины
  const shieldGeo = new THREE.SphereGeometry(1.78, 20, 14)
  const shieldSphere = new THREE.Mesh(shieldGeo, shieldDomeMat)
  shieldSphere.position.set(0, 1.42, 0)
  rig.add(shieldSphere)
  disposables.push(shieldGeo)

  // 2. Широкая тазовая рама и мощные двуногие шагающие механизмы с двойной гидравликой
  const pelvisGeo = new THREE.BoxGeometry(1.26, 0.32, 0.94)
  const pelvis = new THREE.Mesh(pelvisGeo, darkSteelMat)
  pelvis.position.set(0, 1.18, 0)

  const hipAxleGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.48, 12)
  hipAxleGeo.rotateZ(Math.PI / 2)
  const hipAxle = new THREE.Mesh(hipAxleGeo, pistonChromeMat)
  hipAxle.position.set(0, 1.14, 0)

  rig.add(pelvis, hipAxle)
  disposables.push(pelvisGeo, hipAxleGeo)

  const upperArmorGeo = new THREE.BoxGeometry(0.34, 0.64, 0.36)
  const pistonRodGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.58, 8)
  const kneeDrumGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.38, 12)
  kneeDrumGeo.rotateZ(Math.PI / 2)
  const kneeGearGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.08, 12)
  kneeGearGeo.rotateZ(Math.PI / 2)
  const lowerLegGeo = new THREE.BoxGeometry(0.32, 0.68, 0.34)
  const ankleCylinderGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.36, 10)
  ankleCylinderGeo.rotateZ(Math.PI / 2)
  const footPlateGeo = new THREE.BoxGeometry(0.56, 0.18, 0.78)
  const toeClawGeo = new THREE.BoxGeometry(0.18, 0.16, 0.28)
  disposables.push(
    upperArmorGeo,
    pistonRodGeo,
    kneeDrumGeo,
    kneeGearGeo,
    lowerLegGeo,
    ankleCylinderGeo,
    footPlateGeo,
    toeClawGeo
  )

  const buildHeavyMechLeg = (offsetX: number) => {
    const hipPivot = new THREE.Group()
    hipPivot.position.set(offsetX, 1.14, 0)

    const upperLeg = new THREE.Mesh(upperArmorGeo, armorMat)
    upperLeg.position.set(0, -0.26, -0.14)
    upperLeg.rotation.x = 0.42

    // Внешний хромированный гидроцилиндр бедра
    const thighPiston = new THREE.Mesh(pistonRodGeo, pistonChromeMat)
    thighPiston.position.set(Math.sign(offsetX) * 0.19, -0.25, -0.02)
    thighPiston.rotation.x = 0.36
    hipPivot.add(upperLeg, thighPiston)

    const kneePivot = new THREE.Group()
    kneePivot.position.set(0, -0.54, -0.28)
    hipPivot.add(kneePivot)

    const kneeDrum = new THREE.Mesh(kneeDrumGeo, darkSteelMat)
    const kneeGear = new THREE.Mesh(kneeGearGeo, goldTrimMat)
    kneeGear.position.x = Math.sign(offsetX) * 0.18

    const lowerLeg = new THREE.Mesh(lowerLegGeo, darkSteelMat)
    lowerLeg.position.set(0, -0.32, 0.15)
    lowerLeg.rotation.x = -0.36

    const shinPiston = new THREE.Mesh(pistonRodGeo, pistonChromeMat)
    shinPiston.position.set(0, -0.3, -0.04)
    shinPiston.rotation.x = -0.32

    const ankle = new THREE.Mesh(ankleCylinderGeo, goldTrimMat)
    ankle.position.set(0, -0.58, 0.26)

    const foot = new THREE.Mesh(footPlateGeo, armorMat)
    foot.position.set(0, -0.62, 0.36)

    const toeL = new THREE.Mesh(toeClawGeo, goldTrimMat)
    toeL.position.set(-0.18, -0.63, 0.76)
    const toeR = new THREE.Mesh(toeClawGeo, goldTrimMat)
    toeR.position.set(0.18, -0.63, 0.76)

    kneePivot.add(kneeDrum, kneeGear, lowerLeg, shinPiston, ankle, foot, toeL, toeR)
    rig.add(hipPivot)
    return { hipPivot, kneePivot }
  }

  const leftLeg = buildHeavyMechLeg(-0.64)
  const rightLeg = buildHeavyMechLeg(0.64)

  // 3. Широкая открытая бронекабина (1.26 м шириной, чтобы отчётливо было видно пилота, педали и рычаги)
  const torsoGroup = new THREE.Group()
  torsoGroup.position.set(0, 1.34, 0)
  rig.add(torsoGroup)

  const cabinFloorGeo = new THREE.BoxGeometry(1.24, 0.14, 1.12)
  const cabinFloor = new THREE.Mesh(cabinFloorGeo, darkSteelMat)
  cabinFloor.position.set(0, 0.04, 0.06)

  const backArmorGeo = new THREE.BoxGeometry(1.26, 1.18, 0.28)
  const backArmor = new THREE.Mesh(backArmorGeo, armorMat)
  backArmor.position.set(0, 0.6, -0.44)

  const reactorCoreGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.66, 14)
  const reactorCore = new THREE.Mesh(reactorCoreGeo, reactorMat)
  reactorCore.position.set(0, 0.64, -0.64)

  // Низкие боковые комингсы и передний бронещиток (не закрывают ноги на педалях и руки на рычагах!)
  const sideGuardGeo = new THREE.BoxGeometry(0.12, 0.34, 1.04)
  const sideL = new THREE.Mesh(sideGuardGeo, armorMat)
  sideL.position.set(-0.58, 0.22, 0.06)
  const sideR = new THREE.Mesh(sideGuardGeo, armorMat)
  sideR.position.set(0.58, 0.22, 0.06)

  const frontNoseGeo = new THREE.BoxGeometry(1.24, 0.26, 0.2)
  const frontNose = new THREE.Mesh(frontNoseGeo, darkSteelMat)
  frontNose.position.set(0, 0.16, 0.56)

  // Золотой трубчатый каркас безопасности кабины с открытыми боковыми проёмами и подсветкой внутри
  const rollPostGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.12, 8)
  const canopyRoofGeo = new THREE.BoxGeometry(1.18, 0.08, 0.92)
  const canopyVisorGeo = new THREE.BoxGeometry(1.06, 0.62, 0.04)
  canopyVisorGeo.rotateX(-0.24)
  const domeLampGeo = new THREE.BoxGeometry(0.46, 0.05, 0.14)

  const postFL = new THREE.Mesh(rollPostGeo, goldTrimMat)
  postFL.position.set(-0.52, 0.76, 0.44)
  postFL.rotation.x = -0.24
  const postFR = new THREE.Mesh(rollPostGeo, goldTrimMat)
  postFR.position.set(0.52, 0.76, 0.44)
  postFR.rotation.x = -0.24

  const canopyRoof = new THREE.Mesh(canopyRoofGeo, armorMat)
  canopyRoof.position.set(0, 1.28, -0.02)

  const cabinLamp = new THREE.Mesh(domeLampGeo, cabinLightMat)
  cabinLamp.position.set(0, 1.23, 0.12)

  const canopyGlass = new THREE.Mesh(canopyVisorGeo, canopyGlassMat)
  canopyGlass.position.set(0, 0.74, 0.48)

  torsoGroup.add(
    cabinFloor,
    backArmor,
    reactorCore,
    sideL,
    sideR,
    frontNose,
    postFL,
    postFR,
    canopyRoof,
    cabinLamp,
    canopyGlass
  )
  disposables.push(
    cabinFloorGeo,
    backArmorGeo,
    reactorCoreGeo,
    sideGuardGeo,
    frontNoseGeo,
    rollPostGeo,
    canopyRoofGeo,
    canopyVisorGeo,
    domeLampGeo
  )

  // 4. Пилот (директор Вэнс), ножные педали и спаренные рычаги управления внутри кабины
  const seatBackGeo = new THREE.BoxGeometry(0.54, 0.68, 0.12)
  const seatBaseGeo = new THREE.BoxGeometry(0.54, 0.12, 0.46)
  const seatBack = new THREE.Mesh(seatBackGeo, darkSteelMat)
  seatBack.position.set(0, 0.52, -0.24)
  const seatBase = new THREE.Mesh(seatBaseGeo, darkSteelMat)
  seatBase.position.set(0, 0.2, -0.06)
  torsoGroup.add(seatBack, seatBase)
  disposables.push(seatBackGeo, seatBaseGeo)

  // Подпружиненные ножные педали впереди на полу кабины
  const pedalPlateGeo = new THREE.BoxGeometry(0.16, 0.04, 0.24)
  const pedalRodGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.22, 6)
  disposables.push(pedalPlateGeo, pedalRodGeo)

  const buildFootPedal = (px: number) => {
    const pedalPivot = new THREE.Group()
    pedalPivot.position.set(px, 0.13, 0.42)
    const plate = new THREE.Mesh(pedalPlateGeo, goldTrimMat)
    plate.rotation.x = 0.35
    const rod = new THREE.Mesh(pedalRodGeo, pistonChromeMat)
    rod.position.set(0, -0.06, 0.06)
    pedalPivot.add(plate, rod)
    torsoGroup.add(pedalPivot)
    return pedalPivot
  }

  const leftPedal = buildFootPedal(-0.18)
  const rightPedal = buildFootPedal(0.18)

  // Фигурка директора Артура Вэнса в кресле
  const pilotGroup = new THREE.Group()
  pilotGroup.position.set(0, 0.24, -0.04)
  torsoGroup.add(pilotGroup)

  const pilotTorsoGeo = new THREE.BoxGeometry(0.46, 0.5, 0.26)
  const pilotTorso = new THREE.Mesh(pilotTorsoGeo, suitMat)
  pilotTorso.position.set(0, 0.3, -0.04)

const shirtGeo = new THREE.BoxGeometry(0.18, 0.36, 0.04)
const shirt = new THREE.Mesh(shirtGeo, shirtMat)
shirt.position.set(0, 0.34, 0.095)
const tieGeo = new THREE.BoxGeometry(0.06, 0.3, 0.02)
const tie = new THREE.Mesh(tieGeo, tieMat)
tie.position.set(0, 0.32, 0.115)
const pilotHeadGeo = new THREE.BoxGeometry(0.26, 0.28, 0.26)
const pilotHead = new THREE.Mesh(pilotHeadGeo, skinMat)
pilotHead.position.set(0, 0.72, -0.02)
const pilotHairGeo = new THREE.BoxGeometry(0.28, 0.1, 0.28)
const pilotHair = new THREE.Mesh(pilotHairGeo, hairMat)
pilotHair.position.set(0, 0.84, -0.03)
// Бёдра и голени пилота, упирающиеся в педали
const pilotThighGeo = new THREE.BoxGeometry(0.14, 0.12, 0.34)
const pilotShinGeo = new THREE.BoxGeometry(0.13, 0.3, 0.13)
const pilotBootGeo = new THREE.BoxGeometry(0.14, 0.08, 0.22)
const thighL = new THREE.Mesh(pilotThighGeo, suitMat)
thighL.position.set(-0.16, 0.06, 0.16)
const thighR = new THREE.Mesh(pilotThighGeo, suitMat)
thighR.position.set(0.16, 0.06, 0.16)
const shinLPivot = new THREE.Group()
shinLPivot.position.set(-0.16, 0.06, 0.32)
const shinL = new THREE.Mesh(pilotShinGeo, suitMat)
shinL.position.set(0, -0.14, 0.04)
shinL.rotation.x = -0.25
const bootL = new THREE.Mesh(pilotBootGeo, darkSteelMat)
bootL.position.set(0, -0.26, 0.1)
shinLPivot.add(shinL, bootL)
const shinRPivot = new THREE.Group()
shinRPivot.position.set(0.16, 0.06, 0.32)
const shinR = new THREE.Mesh(pilotShinGeo, suitMat)
shinR.position.set(0, -0.14, 0.04)
shinR.rotation.x = -0.25
const bootR = new THREE.Mesh(pilotBootGeo, darkSteelMat)
bootR.position.set(0, -0.26, 0.1)
shinRPivot.add(shinR, bootR)
// Руки пилота и длинные рычаги управления
const pilotArmGeo = new THREE.BoxGeometry(0.11, 0.11, 0.38)
const leverShaftGeo = new THREE.CylinderGeometry(0.024, 0.03, 0.42, 8)
const leverKnobGeo = new THREE.SphereGeometry(0.048, 8, 8)
const leftPilotArm = new THREE.Mesh(pilotArmGeo, suitMat)
leftPilotArm.position.set(-0.28, 0.38, 0.16)
const rightPilotArm = new THREE.Mesh(pilotArmGeo, suitMat)
rightPilotArm.position.set(0.28, 0.38, 0.16)
const leverLPivot = new THREE.Group()
leverLPivot.position.set(-0.32, 0.02, 0.32)
const leverL = new THREE.Mesh(leverShaftGeo, pistonChromeMat)
leverL.position.y = 0.2
const knobL = new THREE.Mesh(leverKnobGeo, tieMat)
knobL.position.y = 0.42
leverLPivot.add(leverL, knobL)
const leverRPivot = new THREE.Group()
leverRPivot.position.set(0.32, 0.02, 0.32)
const leverR = new THREE.Mesh(leverShaftGeo, pistonChromeMat)
leverR.position.y = 0.2
const knobR = new THREE.Mesh(leverKnobGeo, tieMat)
knobR.position.y = 0.42
leverRPivot.add(leverR, knobR)
pilotGroup.add(
pilotTorso,
shirt,
tie,
pilotHead,
pilotHair,
thighL,
thighR,
shinLPivot,
shinRPivot,
leftPilotArm,
rightPilotArm,
leverLPivot,
leverRPivot
)
disposables.push(
pilotTorsoGeo,
shirtGeo,
tieGeo,
pilotHeadGeo,
pilotHairGeo,
pilotThighGeo,
pilotShinGeo,
pilotBootGeo,
pilotArmGeo,
leverShaftGeo,
leverKnobGeo
)
// 5. Массивные боковые роторные пулемёты (миниганы) по бокам широкой кабины
const podHousingGeo = new THREE.BoxGeometry(0.34, 0.4, 0.82)
const shoulderMountGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.28, 10)
shoulderMountGeo.rotateZ(Math.PI / 2)
const barrelClusterGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.8, 8)
barrelClusterGeo.rotateX(Math.PI / 2)
const clampDiskGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12)
clampDiskGeo.rotateX(Math.PI / 2)
const flashTipGeo = new THREE.CylinderGeometry(0.12, 0.07, 0.14, 10)
flashTipGeo.rotateX(Math.PI / 2)
disposables.push(podHousingGeo, shoulderMountGeo, barrelClusterGeo, clampDiskGeo, flashTipGeo)
const buildRotaryGunArm = (side: -1 | 1) => {
const armPivot = new THREE.Group()
armPivot.position.set(side * 0.88, 0.52, 0.08)
const mount = new THREE.Mesh(shoulderMountGeo, goldTrimMat)
mount.position.set(-side * 0.18, 0, 0)
const housing = new THREE.Mesh(podHousingGeo, darkSteelMat)
housing.position.set(0, -0.02, 0.08)
const rotorGroup = new THREE.Group()
rotorGroup.position.set(0, -0.02, 0.5)
for (let b = 0; 4 > b; b++) {
const ang = (b * Math.PI) / 2
const barrel = new THREE.Mesh(barrelClusterGeo, gunSteelMat)
barrel.position.set(Math.cos(ang) * 0.075, Math.sin(ang) * 0.075, 0.38)
rotorGroup.add(barrel)
}
const disk1 = new THREE.Mesh(clampDiskGeo, goldTrimMat)
disk1.position.z = 0.28
const disk2 = new THREE.Mesh(clampDiskGeo, goldTrimMat)
disk2.position.z = 0.64
const flash = new THREE.Mesh(flashTipGeo, muzzleGlowMat)
flash.position.z = 0.8
flash.visible = false
rotorGroup.add(disk1, disk2, flash)
armPivot.add(mount, housing, rotorGroup)
torsoGroup.add(armPivot)
return { armPivot, rotorGroup, flash }
}
const leftGun = buildRotaryGunArm(-1)
const rightGun = buildRotaryGunArm(1)
// 6. Пул искр короткого замыкания при попаданиях и гибели
const SPARK_POOL_SIZE = 32
const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.16)
disposables.push(sparkGeo)
const sparks: ArchonSparkState[] = []
for (let i = 0; SPARK_POOL_SIZE > i; i++) {
const mesh = new THREE.Mesh(sparkGeo, i % 2 === 0 ? sparkHotMat : sparkAmberMat)
mesh.visible = false
root.add(mesh)
sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55 })
}
let sparkCursor = 0
let hitFlashTimer = 0
let prevHp = entity.hp.value
let hasDied = false
let wreckageSettled = false
const DEATH_ANIM_SEC = 1.75
let deathTimer = 0
let deathPulseTimer = 0
let prevX = entity.pos.x
let prevZ = entity.pos.z
let walkPhase = 0
let barrelSpin = 0
const spawnSparks = (count: number, power: number, spreadWidth = 2.4) => {
const dirX = entity.lastHitDir.x
const dirZ = entity.lastHitDir.z
const host = root.parent ?? root
const isWorldHost = host !== root
for (let i = 0; count > i; i++) {
const slot = sparks[sparkCursor]
sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE
if (slot.mesh.parent !== host) host.add(slot.mesh)
slot.active = true
slot.life = 0
slot.maxLife = 0.35 + Math.random() * 0.35
slot.mesh.visible = true
slot.mesh.position.set(
(isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 1.1,
(isWorldHost ? entity.pos.y : 0) + 1.25 + Math.random() * 0.7,
(isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 1.1
)
const spread = (Math.random() - 0.5) * spreadWidth
slot.vx = (dirX + -dirZ * spread) * (power * (0.65 + Math.random() * 0.9))
slot.vz = (dirZ + dirX * spread) * (power * (0.65 + Math.random() * 0.9))
slot.vy = 2.2 + Math.random() * (power * 0.95)
}
}
const disposeBindings = [
engine.effect(() => {
const hp = entity.hp.value
if (prevHp > hp && entity.isActive.value) {
hitFlashTimer = 0.085
spawnSparks(0 >= hp ? 28 : 8, 0 >= hp ? 6.8 : 4.2)
}
prevHp = hp
}),
engine.effect(() => {
const alive = entity.isAlive.value
const active = entity.isActive.value
if (alive && hasDied) {
hasDied = false
wreckageSettled = false
deathTimer = 0
rig.position.set(0, 0, 0)
rig.rotation.set(0, 0, 0)
for (const s of sparks) {
s.active = false
s.mesh.visible = false
}
}
if (!alive && !hasDied && active) {
hasDied = true
deathTimer = DEATH_ANIM_SEC
deathPulseTimer = 0.2
shieldSphere.visible = false
leftGun.flash.visible = false
rightGun.flash.visible = false
}
rig.visible = alive || deathTimer > 0
root.visible = active && (alive || deathTimer > 0 || sparks.some((s) => s.active))
}),
() => {
for (const s of sparks) s.mesh.parent?.remove(s.mesh)
for (const item of disposables) {
item.dispose()
}
},
]
return {
root,
disposeBindings,
onFrame: (dt, elapsed) => {
for (const s of sparks) {
if (!s.active) continue
s.life += dt
if (s.life >= s.maxLife) {
s.active = false
s.mesh.visible = false
continue
}
s.vy -= 15 * dt
s.mesh.position.x += s.vx * dt
s.mesh.position.y += s.vy * dt
s.mesh.position.z += s.vz * dt
s.mesh.rotation.x += dt * 12
s.mesh.rotation.y += dt * 10
const isWorldSpark = s.mesh.parent !== root
const wx = isWorldSpark ? s.mesh.position.x : entity.pos.x + s.mesh.position.x
const wz = isWorldSpark ? s.mesh.position.z : entity.pos.z + s.mesh.position.z
const gy = world.getElevationAt(wx, wz)
const fy = isWorldSpark ? gy + 0.04 : gy - entity.pos.y + 0.04
if (fy >= s.mesh.position.y) {
s.mesh.position.y = fy
s.vy = Math.abs(s.vy) * 0.35
s.vx *= 0.65
s.vz *= 0.65
}
s.mesh.scale.setScalar(Math.max(0.25, 1 - s.life / s.maxLife))
}
// Анимация крушения шагохода Вэнса при гибели
if (!entity.isAlive.value) {
if (deathTimer > 0) {
deathTimer = Math.max(0, deathTimer - dt)
const progress = 1 - deathTimer / DEATH_ANIM_SEC
const fallEase = Math.min(1, progress * 1.45)
deathPulseTimer -= dt
if (0 >= deathPulseTimer) {
deathPulseTimer = 0.22
spawnSparks(12, 5.6, 2.8)
}
const jitter = (1 - fallEase) * Math.sin(elapsed * 42) * 0.08
rig.rotation.x = fallEase * 0.92
rig.rotation.z = fallEase * 0.34 + jitter
rig.position.y = -fallEase * 0.62
leftLeg.hipPivot.rotation.x = -fallEase * 0.5
rightLeg.hipPivot.rotation.x = -fallEase * 0.4
pilotHead.rotation.x = fallEase * 0.48
if (0 >= deathTimer) {
if (!wreckageSettled) {
wreckageSettled = true
spawnSparks(26, 7.2, 3.2)
}
rig.visible = true
}
}
return
}
// Состояние щита конденсаторов и форсажа реактора
const hasShield = Boolean(entity.meta.shieldActive)
shieldSphere.visible = hasShield
if (hasShield) {
shieldSphere.rotation.y = elapsed * 1.4
shieldSphere.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.025)
reactorMat.color.setHex(0x38bdf8)
} else {
reactorMat.color.setHex(0xf97316)
}
// Тяжёлый инерционный разворот широкой машины к игроку (чуть медленнее обычного)
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - root.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
const turnSpeed = Number(entity.meta.turnSpeed ?? 2.35)
root.rotation.y += diff * Math.min(1, dt * turnSpeed)
}
}
// Анимация мощных шагающих опор, нажатия пилотом на педали и дёргания рычагов
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving = (dt > 0 && moved / dt > 0.12) || entity.state.value === 'chase'
if (isMoving) {
walkPhase += dt * 7.2
const sL = Math.sin(walkPhase)
const sR = Math.sin(walkPhase + Math.PI)
leftLeg.hipPivot.rotation.x = sL * 0.38
leftLeg.kneePivot.rotation.x = Math.max(0, -sL) * 0.38
rightLeg.hipPivot.rotation.x = sR * 0.38
rightLeg.kneePivot.rotation.x = Math.max(0, -sR) * 0.38
torsoGroup.position.y = 1.34 + Math.abs(Math.cos(walkPhase)) * 0.08
torsoGroup.rotation.z = sL * 0.055
pilotGroup.rotation.x = 0.06 + Math.abs(sL) * 0.04
// Синхронное нажатие ног пилота на педали и работа рычагами
const pressL = Math.max(0, sL)
const pressR = Math.max(0, sR)
leftPedal.rotation.x = pressL * 0.34
rightPedal.rotation.x = pressR * 0.34
shinLPivot.rotation.x = -pressL * 0.26
shinRPivot.rotation.x = -pressR * 0.26
leverLPivot.rotation.x = sL * 0.26
leverRPivot.rotation.x = sR * 0.26
leftPilotArm.position.z = 0.16 + sL * 0.07
rightPilotArm.position.z = 0.16 + sR * 0.07
} else {
leftLeg.hipPivot.rotation.x = 0
leftLeg.kneePivot.rotation.x = 0
rightLeg.hipPivot.rotation.x = 0
rightLeg.kneePivot.rotation.x = 0
torsoGroup.position.y = 1.34 + Math.sin(elapsed * 2.4) * 0.025
torsoGroup.rotation.z = 0
pilotGroup.rotation.x = Math.sin(elapsed * 2.0) * 0.03
leftPedal.rotation.x = 0
rightPedal.rotation.x = 0
shinLPivot.rotation.x = 0
shinRPivot.rotation.x = 0
leverLPivot.rotation.x = Math.sin(elapsed * 2.8) * 0.08
leverRPivot.rotation.x = -Math.sin(elapsed * 2.8) * 0.08
leftPilotArm.position.z = 0.16
rightPilotArm.position.z = 0.16
}
// Вращение блоков стволов и вспышки при стрельбе (Вэнс резко тянет рычаги на себя)
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const isFiring = shotAgeMs >= 0 && 220 > shotAgeMs
if (isFiring) {
leverLPivot.rotation.x = -0.24
leverRPivot.rotation.x = -0.24
leftPilotArm.position.z = 0.1
rightPilotArm.position.z = 0.1
}
barrelSpin += dt * (isFiring ? 28 : 3.5)
leftGun.rotorGroup.rotation.z = barrelSpin
rightGun.rotorGroup.rotation.z = -barrelSpin
leftGun.flash.visible = isFiring && Math.sin(elapsed * 60) > 0
rightGun.flash.visible = isFiring && Math.cos(elapsed * 60) > 0
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
armorMat.emissiveIntensity = 0.14 + (hitFlashTimer / 0.085) * 0.75
} else {
armorMat.emissiveIntensity = hasShield ? 0.14 : 0.28
}
},
}
}
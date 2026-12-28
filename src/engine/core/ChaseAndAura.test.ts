import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { WorldService } from './WorldService'
import { LoopService } from './LoopService'
import { CombatService } from './CombatService'
import { SoundService } from './SoundService'
import { InputService } from './InputService'
import { ScenarioService } from '../scenario/ScenarioService'
import { CHAPTER_1_MISSION_NOIR_1 as MISSION_8 } from '~/game/scenarios/chapter-1/mission-noir-1'
import { DebugLogService } from './DebugLogService'

function setupFakeRaf() {
  let currentTime = 1000
  let tickCallback: FrameRequestCallback | null = null

  vi.spyOn(performance, 'now').mockImplementation(() => currentTime)
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    tickCallback = cb
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {
    tickCallback = null
  })

  return {
    step(dtMs: number) {
      currentTime += dtMs
      tickCallback?.(currentTime)
    },
  }
}

describe('CombatService — преследование игрока (chaseSpeed) и урон аурой', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let loop: LoopService
  let sound: SoundService
  let input: InputService
  let scenarios: ScenarioService

  beforeEach(() => {
    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    loop = engine.inject(LoopService)
    sound = engine.inject(SoundService)
    input = engine.inject(InputService)
    scenarios = engine.inject(ScenarioService)

    vi.spyOn(sound, 'playHit').mockImplementation(() => {})
    engine.inject(CombatService)
  })

  afterEach(() => {
    loop.stop()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('враг с chaseSpeed преследует игрока внутри aggroRange и наносит урон при входе в auraRadius', () => {
    world.setBounds({
      width: 30,
      depth: 30,
      walkableZones: [{ id: 'yard', x: 0, z: 0, width: 20, depth: 20 }],
    })

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 5 },
      hp: 100,
    })

    const dog = world.spawn({
      id: 'guard-dog',
      kind: 'enemy',
      prefab: 'attack-dog',
      position: { x: 0, y: 0, z: -2 }, // Дистанция = 7.0
      hp: 80,
      collisionMode: 'passable',
      meta: {
        noShoot: true,
        chaseSpeed: 6,
        aggroRange: 12,
        auraRadius: 1.4,
        auraDamage: 15,
        auraInterval: 0.5,
      },
    })

    const raf = setupFakeRaf()
    loop.start()

    // За 25 кадров по 40 мс (1.0 сек) пёс должен приблизиться к игроку и укусить его
    for (let i = 0; 25 > i; i++) {
      raf.step(40)
    }

    const finalDist = Math.hypot(player.pos.x - dog.pos.x, player.pos.z - dog.pos.z)
    expect(finalDist).toBeLessThan(1.5)
    expect(player.hp.value).toBeLessThan(100)
    expect(sound.playHit).toHaveBeenCalledWith(true)
  })

  it('не начинает преследование, если игрок находится дальше aggroRange', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 10 },
      hp: 100,
    })

    const dog = world.spawn({
      id: 'far-dog',
      kind: 'enemy',
      position: { x: 0, y: 0, z: -10 }, // Дистанция = 20 > aggroRange (10)
      hp: 80,
      meta: {
        noShoot: true,
        chaseSpeed: 6,
        aggroRange: 10,
      },
    })

    const raf = setupFakeRaf()
    loop.start()
    for (let i = 0; 10 > i; i++) {
      raf.step(40)
    }

    expect(dog.pos.z).toBe(-10)
  })

    it('регрессия: пули игрока наносят урон псу, даже когда он подбежал вплотную (dist < 1.0)', () => {
    world.setBounds({ width: 40, depth: 40 })
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
    })

    // Пёс подбежал впритык на дистанцию укуса (0.85 ед. впереди по -Z)
    const dog = world.spawn({
      id: 'sheriff-guard-dog',
      kind: 'enemy',
      prefab: 'attack-dog',
      position: { x: 0, y: 0, z: -0.85 },
      hp: 100,
      size: { x: 0.8, y: 0.9, z: 0.9 },
      collisionMode: 'passable',
      meta: {
        noShoot: true,
        chaseSpeed: 6.5,
        aggroRange: 17,
        auraRadius: 1.35,
        auraDamage: 14,
      },
    })

    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    const raf = setupFakeRaf()
    loop.start()

    // Делаем выстрел и проматываем 5 кадров полёта пули
    raf.step(20)
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    for (let i = 0; 5 > i; i++) {
      raf.step(20)
    }

    // Проверяем, что пёс получил урон (hp стало меньше 100)
    expect(dog.hp.value).toBeLessThan(100)
  })

    it('регрессия: преследователь огибает глухую стену (prop solid) и получает урон в ближнем бою', () => {
    world.setBounds({ width: 30, depth: 30 })
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    // Глухая стена перекрывает путь слева (x от -8 до -1, z = 0)
    world.spawn({
      id: 'wall-left',
      kind: 'prop',
      position: { x: -4.5, y: 0, z: 0 },
      size: { x: 7, y: 3, z: 0.6 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    })

    // Пёс стартует за стеной (x = -4, z = -4) и должен скользить вдоль стены вправо к проходу
    const dog = world.spawn({
      id: 'dog-behind-wall',
      kind: 'enemy',
      prefab: 'attack-dog',
      position: { x: -4, y: 0, z: -4 },
      hp: 100,
      size: { x: 0.8, y: 0.9, z: 0.9 },
      collisionMode: 'passable',
      meta: {
        noShoot: true,
        chaseSpeed: 6.5,
        aggroRange: 16,
      },
    })

    const raf = setupFakeRaf()
    loop.start()

    for (let i = 0; 10 > i; i++) {
      raf.step(40)
    }

    // На промежуточном этапе (пока x левее края стены -1) пёс скользит вправо и не проходит сквозь стену
    expect(dog.pos.x).toBeGreaterThan(-4)
    if (dog.pos.x <= -1) {
      expect(dog.pos.z).toBeLessThan(0)
    }

    for (let i = 0; 15 > i; i++) {
      raf.step(40)
    }

    // За полный цикл пёс обогнул стену справа (x > -1) и приблизился к игроку
    expect(dog.pos.x).toBeGreaterThan(-1)
    expect(dog.pos.z).toBeGreaterThan(0)
  })

  it('регрессия: зомби на перекрёстке walkableZones выбирает портал в сторону игрока, а не убегает в дальний зал', () => {
    world.setBounds({
      width: 60,
      depth: 80,
      walkableZones: [
        { id: 'genesis-biolab', x: 0, z: 32, width: 32, depth: 20 },   // z: 22..42
        { id: 'reactor-corridor', x: 0, z: 11, width: 14, depth: 22 }, // z: 0..22 (4 соседа!)
        { id: 'west-isolator', x: -17, z: 11, width: 20, depth: 14 },
        { id: 'east-isolator', x: 17, z: 11, width: 20, depth: 14 },
        { id: 'hydra-chamber', x: 0, z: -12, width: 32, depth: 24 },   // z: -24..0
      ],
    })

    // Игрок стоит в северной лаборатории (z = 28)
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 28 },
      hp: 100,
    })

    // Зомби стоит в центральном коридоре (z = 10), откуда есть выходы во все 4 стороны
    const zombie = world.spawn({
      id: 'corridor-zombie',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: 0, y: 0, z: 10 },
      hp: 80,
      collisionMode: 'passable',
      meta: {
        noShoot: true,
        chaseSpeed: 6,
        aggroRange: 30,
      },
    })

    const raf = setupFakeRaf()
    loop.start()

    for (let i = 0; 20 > i; i++) {
      raf.step(40)
    }

    // Зомби должен двигаться строго на север к игроку (z > 10), а не на юг к hydra-chamber
    expect(zombie.pos.z).toBeGreaterThan(14)
    expect(Math.hypot(player.pos.x - zombie.pos.x, player.pos.z - zombie.pos.z)).toBeLessThan(15)
  })

  it('регрессия: зомби из угла широкого зала выходит через узкий центральный проём коридора без застревания', () => {
    world.setBounds({
      width: 60,
      depth: 80,
      walkableZones: [
        { id: 'reactor-corridor', x: 0, z: 11, width: 14, depth: 22 }, // x: -7..+7, z: 0..22
        { id: 'hydra-chamber', x: 0, z: -12, width: 32, depth: 24 },   // x: -16..+16, z: -24..0
      ],
    })

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 8 },
      hp: 100,
    })

    // Зомби спавнится у боковой стены широкого зала (x = -12, z = -4), за пределами ширины коридора
    const zombie = world.spawn({
      id: 'corner-zombie',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: -12, y: 0, z: -4 },
      hp: 80,
      collisionMode: 'passable',
      meta: {
        noShoot: true,
        chaseSpeed: 6,
        aggroRange: 35,
      },
    })

    const raf = setupFakeRaf()
    loop.start()

    for (let i = 0; 50 > i; i++) {
      raf.step(40)
    }

    // Зомби сместился к центру проёма (x ближе к 0) и успешно перешёл в коридор (z > 0)
    expect(zombie.pos.x).toBeGreaterThan(-7)
    expect(zombie.pos.z).toBeGreaterThan(0)
    expect(Math.hypot(player.pos.x - zombie.pos.x, player.pos.z - zombie.pos.z)).toBeLessThan(9)
  })

  it('регрессия: попадание в плесень у границы walkableZones спавнит зомби вне хитбокса и позволяет ему добежать до игрока', () => {
    world.setBounds({
      width: 40,
      depth: 40,
      walkableZones: [{ id: 'hydra-chamber', x: 0, z: -12, width: 32, depth: 24 }], // x: -16..+16, z: -24..0
    })

    // Игрок стоит в центре зала и стреляет строго влево (-X) в плесень у стены
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: -4, y: 0, z: -11 },
      hp: 100,
    })

    const mold = world.spawn({
      id: 'mold-hydra-w',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: -14.5, y: 0, z: -11 },
      size: { x: 4.8, y: 2.6, z: 2.0 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'alien-mold', spawnZombieOnHit: true },
    })

    const combat = engine.inject(CombatService)
    input.cameraMode.value = 'top-down'
    combat.drawWeapon(true)

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: -1, z: 0 })
    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    const raf = setupFakeRaf()
    loop.start()

    // Делаем первый выстрел в плесень и отпускаем кнопки
    raf.step(20)
    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)

    // Проматываем полёт пули до попадания в плесень (~10 ед. при скорости 18 -> ~0.6 сек)
    for (let i = 0; 20 > i; i++) {
      raf.step(40)
    }

    const spawnedZombie = world.getEntity('mold-hydra-w-zombie-1')
    expect(spawnedZombie).toBeDefined()
    expect(mold.meta.zombieSpawnCount).toBe(1)

    // Зомби должен появиться внутри границ зала (x > -16) и правее хитбокса плесени (x > -14.5 + 2.4)
    expect(spawnedZombie!.pos.x).toBeGreaterThan(-12.1)
    expect(spawnedZombie!.pos.x).toBeLessThan(16)

    // Даём зомби ещё 1.6 сек на преследование игрока (заодно проходит кулдаун 1.1 сек)
    for (let i = 0; 40 > i; i++) {
      raf.step(40)
    }

    // Зомби не застрял в плесени и вплотную приблизился к игроку
    const distAfterChase = Math.hypot(
      player.pos.x - spawnedZombie!.pos.x,
      player.pos.z - spawnedZombie!.pos.z
    )
    expect(distAfterChase).toBeLessThan(2.0)

    // Убираем первого зомби (игрок его победил), чтобы он не перекрывал линию огня
    world.despawn('mold-hydra-w-zombie-1')

    // Повторный выстрел по той же плесени после кулдауна спавнит второго зомби
    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: -1, z: 0 })
    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    raf.step(20)
    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)

    for (let i = 0; 20 > i; i++) {
      raf.step(40)
    }

    expect(world.getEntity('mold-hydra-w-zombie-2')).toBeDefined()
    expect(mold.meta.zombieSpawnCount).toBe(2)

    // Повторный выстрел по той же плесени после кулдауна спавнит второго зомби
    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: -1, z: 0 })
    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    raf.step(20)
    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)

    for (let i = 0; 20 > i; i++) {
      raf.step(40)
    }

    expect(world.getEntity('mold-hydra-w-zombie-2')).toBeDefined()
    expect(mold.meta.zombieSpawnCount).toBe(2)
  })

  it('регрессия (лог Миссии 8): зомби из западного переулка и центра перекрёстка выходят на поперечную улицу к игроку без застревания', () => {
    world.setBounds({
      width: 68,
      depth: 74,
      walkableZones: [
        { id: 'avenue-main', x: 0, z: 0, width: 12, depth: 72 },     // x: -6..+6, z: -36..+36
        { id: 'cross-street', x: 0, z: 0, width: 64, depth: 12 },    // x: -32..+32, z: -6..+6
        { id: 'west-alley', x: -24, z: 14, width: 8, depth: 16 },    // x: -28..-20, z: 6..22 (стык с cross-street на z = 6!)
      ],
    })

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: -29.16, y: 0, z: 2.56 },
      hp: 100,
    })

    const alleyZombie = world.spawn({
      id: 'horde-z-1',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: -23.93, y: 0, z: 14.22 },
      hp: 80,
      collisionMode: 'passable',
      meta: { noShoot: true, chaseSpeed: 5.5, aggroRange: 45 },
    })

    const crossZombie = world.spawn({
      id: 'horde-z-7',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: 0, y: 0, z: 0.03 },
      hp: 80,
      collisionMode: 'passable',
      meta: { noShoot: true, chaseSpeed: 5.5, aggroRange: 45 },
    })

    const raf = setupFakeRaf()
    loop.start()

    // Симулируем 4.5 секунды погони (112 кадров по 40 мс)
    for (let i = 0; 112 > i; i++) {
      raf.step(40)
    }

    // Оба зомби должны выйти из переулка/перекрёстка на западную улицу и приблизиться к игроку
    expect(alleyZombie.pos.z).toBeLessThan(6)
    expect(Math.hypot(player.pos.x - alleyZombie.pos.x, player.pos.z - alleyZombie.pos.z)).toBeLessThan(10)

    expect(crossZombie.pos.x).toBeLessThan(-10)
    expect(Math.hypot(player.pos.x - crossZombie.pos.x, player.pos.z - crossZombie.pos.z)).toBeLessThan(15)
  })

  it('Хаундай (sonicAttack) останавливается на дистанции атаки, заряжает волну и наносит урон с отбрасыванием', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
    })

    const houndeye = world.spawn({
      id: 'houndeye-1',
      kind: 'enemy',
      prefab: 'hl-enemy',
      position: { x: 0, y: 0, z: 5.0 },
      hp: 120,
      collisionMode: 'passable',
      meta: {
        enemyStyle: 'houndeye',
        noShoot: true,
        chaseSpeed: 6.0,
        aggroRange: 20,
        sonicAttack: true,
        sonicTriggerDist: 3.1,
        sonicRadius: 3.7,
        sonicDamage: 22,
        sonicChargeSec: 0.65,
        sonicCooldownSec: 1.25,
      },
    })

    const combat = engine.inject(CombatService)
    const raf = setupFakeRaf()
    loop.start()

    // 1. За первые ~0.4 сек (10 кадров по 40 мс) Хаундай добегает с z=5.0 до дистанции <= 3.1 м
    for (let i = 0; 10 > i; i++) {
      raf.step(40)
    }

    expect(houndeye.pos.z).toBeLessThanOrEqual(3.1)
    const stoppedZ = houndeye.pos.z
    // Началась фаза зарядки звуковой волны, урон ещё не нанесён
    expect(Number(houndeye.meta.sonicCharge ?? 0)).toBeGreaterThan(0)
    expect(player.hp.value).toBe(100)

    // 2. В течение следующих 0.4 сек зарядки Хаундай стоит на месте и не подбегает ближе
    for (let i = 0; 10 > i; i++) {
      raf.step(40)
    }
    expect(Math.abs(houndeye.pos.z - stoppedZ)).toBeLessThan(0.05)

    // 3. Доводим зарядку до завершения (ещё 0.35 сек) — срабатывает ударная волна!
    for (let i = 0; 9 > i; i++) {
      raf.step(40)
    }

    expect(player.hp.value).toBe(78) // 100 - 22 урона
    expect(Number(houndeye.meta.sonicCharge ?? 0)).toBe(0)
    expect(Number(houndeye.meta.sonicCooldown ?? 0)).toBeGreaterThan(0)
    // Игрока отбросило ударной волной в направлении -Z
    expect(player.pos.z).toBeLessThan(0)
  })

  it('игрок может увернуться от звуковой волны Хаундая, выбежав за радиус sonicRadius во время зарядки', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
    })

    const houndeye = world.spawn({
      id: 'houndeye-dodge',
      kind: 'enemy',
      prefab: 'hl-enemy',
      position: { x: 0, y: 0, z: 2.5 },
      hp: 120,
      collisionMode: 'passable',
      meta: {
        enemyStyle: 'houndeye',
        noShoot: true,
        chaseSpeed: 6.0,
        aggroRange: 20,
        sonicAttack: true,
        sonicTriggerDist: 3.1,
        sonicRadius: 3.7,
        sonicDamage: 22,
        sonicChargeSec: 0.65,
        sonicCooldownSec: 1.25,
      },
    })

    engine.inject(CombatService)
    const raf = setupFakeRaf()
    loop.start()

    // Первый шаг запускает зарядку волны
    raf.step(40)
    expect(Number(houndeye.meta.sonicCharge ?? 0)).toBeGreaterThan(0)

    // Игрок отбегает на безопасную дистанцию 5.0 м (> sonicRadius 3.7 м)
    player.pos.z = -5.0

    // Доигрываем остаток зарядки (0.7 сек)
    for (let i = 0; 18 > i; i++) {
      raf.step(40)
    }

    // Ударная волна сработала, но урон не прошёл
    expect(Number(houndeye.meta.sonicCooldown ?? 0)).toBeGreaterThan(0)
    expect(player.hp.value).toBe(100)
  })

  it('регрессия (лог Миссии 8, карман у небоскрёба): зомби в (-17.21, 4.87) обходит южный угол tower-block-sw1 и выходит на проспект к игроку', () => {
    world.setBounds({
      width: 68,
      depth: 74,
      walkableZones: [
        { id: 'avenue-main', x: 0, z: 0, width: 12, depth: 72 },
        { id: 'cross-street', x: 0, z: 0, width: 64, depth: 12 }, // z: -6..+6
      ],
    })

    // Небоскрёб, перекрывающий северную половину cross-street от x=-16.75 до x=-10.25 и z=2.7..13.7
    world.spawn({
      id: 'tower-block-sw1',
      kind: 'prop',
      position: { x: -13.5, y: 0, z: 8.2 },
      size: { x: 11, y: 12, z: 6.5 },
      collisionMode: 'solid',
      meta: { rotY: Math.PI / 2 },
    })

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: -7, y: 0, z: 32 },
      hp: 100,
    })

    const trappedZombie = world.spawn({
      id: 'horde-z-5',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: -17.21, y: 0, z: 4.87 },
      hp: 80,
      collisionMode: 'passable',
      meta: { noShoot: true, chaseSpeed: 5.5, aggroRange: 60 },
    })

    const raf = setupFakeRaf()
    loop.start()

    // Симулируем 4.5 секунды погони (112 кадров по 40 мс)
    for (let i = 0; 112 > i; i++) {
      raf.step(40)
    }

    // Зомби должен обогнуть южный край небоскрёба (z < 2.7), выйти на проспект (x > -10) и пойти на север к игроку
    expect(trappedZombie.pos.x).toBeGreaterThan(-10)
    expect(trappedZombie.pos.z).toBeGreaterThan(6)
    expect(Math.hypot(player.pos.x - trappedZombie.pos.x, player.pos.z - trappedZombie.pos.z)).toBeLessThan(26)
  })

  it.skip('регрессия (лог Миссии 8, восточный тупик): зомби horde-z-6 из (24.5, 4.3) переходит на север в восточный переулок к игроку (23.58, 19.05)', () => {
    const scenarios = engine.inject(ScenarioService)
    scenarios.loadScenario(MISSION_8)

    const player = world.getEntity('player')!
    player.pos.x = 23.58
    player.pos.z = 19.05

    const eastZombie = world.spawn({
      id: 'horde-z-6-test',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: 24.5, y: 0, z: 4.3 },
      hp: 80,
      collisionMode: 'passable',
      meta: { noShoot: true, chaseSpeed: 5.5, aggroRange: 50 },
    })

    const raf = setupFakeRaf()
    loop.start()

    for (let i = 0; 100 > i; i++) {
      raf.step(40)
    }

    expect(eastZombie.pos.z).toBeGreaterThan(10)
    expect(Math.hypot(player.pos.x - eastZombie.pos.x, player.pos.z - eastZombie.pos.z)).toBeLessThan(8)
  })

  it('не фиксирует ложное срабатывание [STUCK], когда преследователь уже догнал игрока в ближнем бою (dist <= 1.35)', () => {
    const debugLog = engine.inject(DebugLogService)
    debugLog.clear()

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 0 },
      hp: 500,
    })

    const wolf = world.spawn({
      id: 'forest-wolf-close-test',
      kind: 'enemy',
      prefab: 'attack-dog',
      position: { x: 0, y: 0, z: 2.0 },
      hp: 80,
      collisionMode: 'passable',
      meta: {
        noShoot: true,
        chaseSpeed: 6.2,
        aggroRange: 25,
        auraRadius: 1.3,
        auraDamage: 5,
        auraInterval: 0.7,
      },
    })

    engine.inject(CombatService)
    const raf = setupFakeRaf()
    loop.start()

    // Симулируем 2.5 секунды: волк добегает до игрока (dist ~ 0.9) и атакует его вблизи
    for (let i = 0; 65 > i; i++) {
      raf.step(40)
    }

    expect(Math.hypot(player.pos.x - wolf.pos.x, player.pos.z - wolf.pos.z)).toBeLessThanOrEqual(1.35)
    expect(wolf.meta.stuckLogged).toBe(false)

    const stuckLogs = debugLog.entries.value.filter((entry) => entry.tag === 'STUCK')
    expect(stuckLogs.length).toBe(0)
  })

})

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { CombatService } from './CombatService'
import { InputService } from './InputService'
import { LoopService } from './LoopService'
import { WorldService } from './WorldService'
import { ScenarioService } from '../scenario/ScenarioService'
import { SoundService } from './SoundService'

describe('CombatService', () => {
  let engine: ReactiveEngine
  let world: WorldService
  let input: InputService
  let loop: LoopService
  let rafCallback: FrameRequestCallback | null = null
  let combat: CombatService
  let scenario: ScenarioService
  let sound: SoundService

  beforeEach(async () => {
    vi.useFakeTimers()
    rafCallback = null

    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafCallback = cb
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())

    engine = new ReactiveEngine()
    world = engine.inject(WorldService)
    input = engine.inject(InputService)
    loop = engine.inject(LoopService)
    combat = engine.inject(CombatService)
    scenario = engine.inject(ScenarioService)
    sound = engine.inject(SoundService)

    await vi.advanceTimersByTimeAsync(0)
  })

  afterEach(() => {
    loop.stop()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  const stepFrame = (nowMs: number) => {
    if (!rafCallback) throw new Error('requestAnimationFrame не запланирован')
    const cb = rafCallback
    rafCallback = null
    cb(nowMs)
  }

  it('должен создавать снаряд по нажатию Space, поражать врага и удалять пулю при попадании', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    const turret = world.spawn({
      id: 'turret-1',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      hp: 60,
    })

    // Игрок смотрит строго вперёд (z = -1) и зажимает Space
    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // Кадр 1: спавн пули (bullet-1)
    stepFrame(1020)
    expect(combat.getProjectiles()).toHaveLength(1)
    expect(combat.getProjectiles()[0].id).toBe('bullet-1')

    // Останавливаем игрока и отпускаем Space
    moveSpy.mockReturnValue({ x: 0, z: 0 })
    isPressedSpy.mockReturnValue(false)

    // Прокручиваем 5 кадров по 40 мс -> попадание в турель на z = 0
    stepFrame(1060)
    stepFrame(1100)
    stepFrame(1140)
    stepFrame(1180)
    stepFrame(1220)

    expect(turret.hp.value).toBe(40)
    expect(combat.getProjectiles()).toHaveLength(0)
  })

  it('должен блокировать выстрелы закрытой дверью и пропускать через открытую', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    const gate = world.spawn({
      id: 'gate-1',
      kind: 'door',
      position: { x: 0, y: 0, z: 2 },
      size: { x: 4, y: 2.5, z: 0.6 },
    })

    const turret = world.spawn({
      id: 'turret-1',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      hp: 60,
    })

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // 1. Стреляем при закрытой двери (прицел зафиксирован на z = -1)
    stepFrame(1020)
    moveSpy.mockReturnValue({ x: 0, z: 0 })
    isPressedSpy.mockReturnValue(false)
    stepFrame(1060)
    stepFrame(1100)

    // Пуля уничтожена о закрытую дверь, турель не получила урон
    expect(turret.hp.value).toBe(60)
    expect(combat.getProjectiles()).toHaveLength(0)

    // 2. Открываем дверь и прокручиваем 320 мс кадрами по 40 мс (с учётом ограничения dt <= 0.05s)
    gate.state.value = 'open'
    for (let t = 1140; 1460 >= t; t += 40) {
      stepFrame(t)
    }

    isPressedSpy.mockImplementation((code) => code === 'Space')
    stepFrame(1480)
    isPressedSpy.mockReturnValue(false)

    // Пуля пролетает сквозь открытый шлюз и попадает в турель
    for (let t = 1520; 1760 >= t; t += 40) {
      stepFrame(t)
    }

    expect(turret.hp.value).toBe(40)
  })

  it('должен заставлять вражескую турель стрелять по игроку в радиусе 11 единиц', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 5 },
      hp: 100,
    })

    world.spawn({
      id: 'turret-1',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      hp: 60,
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // Проматываем 1.3 секунды (начальный cooldown турели 1.2s) -> турель делает выстрел
    for (let t = 1040; 2400 >= t; t += 40) {
      stepFrame(t)
    }

    // Снаряд турели долетел до игрока и нанёс 10 урона
    expect(player.hp.value).toBe(90)
  })

  it('должен наносить периодический урон игроку внутри красной зоны auraRadius и отключать поле после гибели врага', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 6 },
      hp: 100,
    })

    const hazardBot = world.spawn({
      id: 'tesla-1',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 1.3, y: 2.0, z: 1.3 },
      hp: 60,
      meta: {
        auraRadius: 3.8,
        auraDamage: 25,
        auraInterval: 0.6,
        noShoot: true,
      },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // 1. Игрок за пределами радиуса 3.8 (dist = 6) -> урон не наносится
    stepFrame(1040)
    expect(player.hp.value).toBe(100)

    // 2. Игрок входит в красную зону (dist = 3.0 <= 3.8) -> мгновенный первый тик урона (-25 HP)
    player.pos.z = 3.0
    stepFrame(1080)
    expect(player.hp.value).toBe(75)

    // 3. До истечения интервала 0.6s повторного урона нет (прокручиваем 400 мс)
    for (let t = 1120; 1480 >= t; t += 40) {
      stepFrame(t)
    }
    expect(player.hp.value).toBe(75)

    // 4. После 0.6s срабатывает второй тик урона (-25 HP)
    for (let t = 1520; 1760 >= t; t += 40) {
      stepFrame(t)
    }
    expect(player.hp.value).toBe(50)

    // 5. Уничтожаем генератор -> красное поле отключается, урон больше не проходит
    world.damage('tesla-1', 60)
    for (let t = 1800; 2600 >= t; t += 40) {
      stepFrame(t)
    }
    expect(hazardBot.isAlive.value).toBe(false)
    expect(player.hp.value).toBe(50)
  })

    it('должен корректно считать убитых врагов и нанесённый урон без сброса при подборе ключа и сбрасывать только при новом loadScenario', () => {
    const scenarios = engine.inject(ScenarioService)

    scenarios.loadScenario({
      id: 'stats-persistence-test',
      previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
      title: 'Тест статистики боя',
      initialObjective: 'Зачистить сектор',
      entities: [
        { id: 'player', kind: 'player', position: { x: 0, y: 0, z: 4 }, hp: 100 },
        { id: 'zombie-1', kind: 'enemy', position: { x: 0, y: 0, z: 1 }, size: { x: 1, y: 1.7, z: 1 }, hp: 20 },
        { id: 'gate-key', kind: 'trigger', position: { x: 0, y: 0, z: 4 }, meta: { pickupType: 'key' } },
      ],
      rules: [],
    })

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // Кадр 1: выстрел + автоматический подбор ключа (despawn 'gate-key')
    stepFrame(1020)
    moveSpy.mockReturnValue({ x: 0, z: 0 })
    isPressedSpy.mockReturnValue(false)

    // Долёт пули до зомби (20 HP -> 0 HP)
    for (let t = 1060; 1260 >= t; t += 40) {
      stepFrame(t)
    }

    expect(world.getEntity('gate-key')).toBeUndefined()
    expect(world.getEntity('zombie-1')?.isAlive.value).toBe(false)
    expect(combat.enemiesDefeated.value).toBe(1)
    expect(combat.totalDamageDealt.value).toBe(20)

    // При запуске следующей миссии через loadScenario статистика чисто обнуляется
    scenarios.loadScenario({
      id: 'next-mission',
      previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
      title: 'Следующая миссия',
      initialObjective: 'Старт',
      entities: [{ id: 'player', kind: 'player', position: { x: 0, y: 0, z: 0 }, hp: 100 }],
      rules: [],
    })

    expect(combat.enemiesDefeated.value).toBe(0)
    expect(combat.totalDamageDealt.value).toBe(0)
  })

  it('должен применять физическое отбрасывание (knockback) с учётом сопротивления босса и наносить критический урон x1.35 в центр босса', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 3.65 },
      hp: 100,
    })

    const boss = world.spawn({
      id: 'fire-boss-1',
      kind: 'enemy',
      prefab: 'fire-boss',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 2.0, y: 2.5, z: 2.0 },
      hp: 300,
      maxHp: 300,
    })

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // Выстрел строго по центральной оси X = 0
    stepFrame(1020)
    moveSpy.mockReturnValue({ x: 0, z: 0 })
    isPressedSpy.mockReturnValue(false)

    // Шаг 20 мс -> на 10-м кадре пуля проходит через центральное ядро босса (offsetZ = 0.30 <= 0.374)
    for (let t = 1040; 1240 >= t; t += 20) {
      stepFrame(t)
    }

    expect(boss.hp.value).toBe(273)
    expect(combat.totalDamageDealt.value).toBe(27)
    // Босс получил импульс отдачи вдоль -Z и сдвинулся назад
    expect(boss.pos.z).toBeLessThan(0)
  })

  it('должен учитывать поворот препятствия на 90 градусов (rotY) при коллизии игрока и преследующих врагов', () => {
    // Автомобиль с базовым размером 1.8 (ширина) x 3.4 (длина), повёрнутый поперёк улицы на 90° (rotY = Math.PI / 2).
    // После поворота его полуоси составляют: halfX = 1.7, halfZ = 0.9.
    world.spawn({
      id: 'parked-car',
      kind: 'prop',
      prefab: 'city-prop',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 1.8, y: 1.3, z: 3.4 },
      collisionMode: 'solid',
      meta: { propStyle: 'wrecked-car', rotY: Math.PI / 2 },
    })

    // 1. Игрок подходит со стороны капота (x = 2.5, z = 0) и пытается пройти влево (x = -1)
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 2.5, y: 0, z: 0 },
      hp: 100,
    })

    // 2. Зомби гонится за игроком со стороны багажника (x = -2.5, z = 0)
    const zombie = world.spawn({
      id: 'zombie-1',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: -2.5, y: 0, z: 0 },
      size: { x: 0.9, y: 1.7, z: 0.9 },
      hp: 80,
      meta: { chaseSpeed: 6.0, aggroRange: 20, noShoot: true },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: -1, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()
    for (let t = 1040; 1440 >= t; t += 40) {
      stepFrame(t)
    }

    // Зомби не прошёл сквозь коллайдер повёрнутой на 90° машины (|x| < 2.12 и |z| < 1.32)
    const insideCarHitbox = Math.abs(zombie.pos.x) < 2.11 && Math.abs(zombie.pos.z) < 1.31
    expect(insideCarHitbox).toBe(false)
    expect(Math.abs(zombie.pos.z)).toBeGreaterThan(1.2)
  })

  it('не должен удалять снаряды внутри смещённых walkableZones, выходящих за [-width/2..width/2, -depth/2..depth/2]', () => {
    world.bounds.value = {
      width: 20,
      depth: 20,
      showBorder: false,
      borderColor: 0x38bdf8,
      walkableZones: [
        { id: 'shifted-paddock', x: -6, z: -25, width: 16, depth: 14 },
      ],
    }

    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: -6, y: 0, z: -21 },
      hp: 100,
    })

    const boss = world.spawn({
      id: 'boss',
      kind: 'enemy',
      position: { x: -6, y: 0, z: -25 },
      size: { x: 1.8, y: 2.2, z: 1.8 },
      hp: 100,
    })

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')

    vi.spyOn(performance, 'now').mockReturnValue(1000)
    loop.start()

    // Выстрел по направлению -Z внутри смещённой зоны (z = -21 -> -25)
    stepFrame(1020)
    moveSpy.mockReturnValue({ x: 0, z: 0 })
    isPressedSpy.mockReturnValue(false)

    // Прокручиваем 6 кадров по 40 мс (~4.3м полёта снаряда до босса на z = -25)
    for (let t = 1060; 1300 >= t; t += 40) {
      stepFrame(t)
    }

    expect(boss.hp.value).toBeLessThan(100)
  })

  it('не должен наносить урон игроку от вражеских снарядов во время активной кат-сцены (isCutscene = true)', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 6 },
      hp: 100,
    })

    world.spawn({
      id: 'turret-1',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 0 },
      hp: 60,
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()

    // Даём турели выстрелить ровно на 1.24с (31 кадр по 40 мс -> t = 2240)
    for (let t = 1040; 2240 >= t; t += 40) {
      stepFrame(t)
    }
    expect(combat.getProjectiles().length).toBeGreaterThan(0)

    // Включаем режим кат-сцены до того, как снаряд долетит до игрока (z = 6)
    scenario.isCutscene.value = true

    for (let t = 2280; 2700 >= t; t += 40) {
      stepFrame(t)
    }

    // Игрок не получил урон во время кат-сцены
    expect(player.hp.value).toBe(100)
  })

  it('должен продолжать преследование раненым боссом даже если игрок отбежал дальше исходного aggroRange', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 45 },
      hp: 100,
    })

    const boss = world.spawn({
      id: 'boss-1',
      kind: 'enemy',
      prefab: 'fire-boss',
      position: { x: 0, y: 0, z: 0 },
      hp: 360,
      maxHp: 360,
      meta: {
        isBoss: true,
        chaseSpeed: 4.0,
        aggroRange: 20, // дистанция до игрока 45 > 20
      },
    })

    // Раним босса -> он переходит в режим постоянной охоты за игроком
    world.damage('boss-1', 20)

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()
    stepFrame(1100) // 100 мс шага

    // Босс должен сдвинуться в сторону игрока (по +Z), несмотря на дистанцию 45 > aggroRange (20)
    expect(boss.pos.z).toBeGreaterThan(0)
  })

  it('должен начинать преследование на любой дистанции после получения урона (даже за пределами исходного aggroRange)', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 30 },
      hp: 100,
    })

    const enemy = world.spawn({
      id: 'stalker-1',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 0 },
      hp: 100,
      maxHp: 100,
      meta: {
        chaseSpeed: 5.0,
        aggroRange: 10, // игрок на дистанции 30 > 10
      },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()

    // 1. Пока враг не ранен и игрок дальше aggroRange (30 > 10), враг стоит на месте
    stepFrame(1100)
    expect(enemy.pos.z).toBe(0)

    // 2. Раним врага -> он переходит в режим преследования на всей карте
    world.damage('stalker-1', 15)
    stepFrame(1200)
    expect(enemy.pos.z).toBeGreaterThan(0)
  })

  it('регрессия: статистика боя (enemiesDefeated, totalDamageDealt) не сбрасывается при обновлении activeScenario.value посреди миссии', () => {
    scenario.scenarioRunId.value = 1
    combat.enemiesDefeated.value = 2
    combat.totalDamageDealt.value = 170

    // Имитируем обновление activeScenario.value во время прохождения миссии
    if (scenario.activeScenario.value) {
      scenario.activeScenario.value = { ...scenario.activeScenario.value }
    }

    expect(combat.enemiesDefeated.value).toBe(2)
    expect(combat.totalDamageDealt.value).toBe(170)
  })

  it('регрессия: пули игрока свободно пролетают сквозь скрытые passable-зоны взаимодействия (kind: door, collisionMode: passable) и поражают дальних врагов', () => {
    world.setBounds({ width: 14, depth: 70 })
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    // Скрытая зона разговора в проходе (как в MISSION_9A)
    world.spawn({
      id: 'hidden-talk-zone',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 0, y: 0, z: -2 },
      size: { x: 2.5, y: 1.5, z: 2.5 },
      collisionMode: 'passable',
      meta: { hidden: true, interactable: true, hackable: true },
    })

    // Дальний зомби на дистанции 32 м (z = -28)
    const farZombie = world.spawn({
      id: 'far-zombie',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: 0, y: 0, z: -28 },
      hp: 100,
      collisionMode: 'passable',
    })

    input.cameraMode.value = 'top-down'
    combat.drawWeapon(true)

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()
    stepFrame(1050) // выстрел в сторону -Z

    // Симулируем 2 секунды полёта пули (36 м > дистанции 32 м до farZombie)
    for (let t = 1100; t <= 3100; t += 50) {
      stepFrame(t)
    }

    expect(farZombie.hp.value).toBeLessThan(100)
  })

    it('должен вести крупного робота (ed209-boss) через центр стыка walkableZones и с увеличенным радиусом обхода, не ломая траекторию зомби', () => {
    // Два соприкасающихся коридора с Г-образным поворотом (имитация лестничного марша)
    world.bounds.value = {
      width: 40,
      depth: 40,
      showBorder: false,
      borderColor: 0x38bdf8,
      walkableZones: [
        { id: 'upper-hall', x: 0, z: 0, width: 10, depth: 8 },
        { id: 'stair-landing', x: 0, z: 7, width: 5.2, depth: 6 },
      ],
    }

    // Игрок стоит у левого края нижней площадки (x = -2.2, z = 9)
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: -2.2, y: 0, z: 9 },
      hp: 100,
    })

    // Робот ED-209 начинает преследование сверху со смещением вправо (x = 3.0, z = 0)
    const mech = world.spawn({
      id: 'ed209-1',
      kind: 'enemy',
      prefab: 'ed209-boss',
      position: { x: 3.0, y: 0, z: 0 },
      size: { x: 1.8, y: 2.3, z: 1.8 },
      hp: 850,
      maxHp: 850,
      meta: {
        isBoss: true,
        chaseSpeed: 4.0,
        aggroRange: 40,
        noShoot: true,
      },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()

    // Прокручиваем 1.6 секунды движения робота к стыку зон (z = 4)
    for (let t = 1040; 2640 >= t; t += 40) {
      stepFrame(t)
    }

    // Робот должен сместиться к центру проёма (x ближе к 0) и продвинуться в сторону лестничной площадки
    expect(Math.abs(mech.pos.x)).toBeLessThan(1.4)
    expect(mech.pos.z).toBeGreaterThan(2.5)
  })

  it('должен поддерживать кастомные параметры навигации avoidRadiusPad и wideAvoidance при обходе препятствий', () => {
    world.spawn({
      id: 'pillar-1',
      kind: 'prop',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 1.6, y: 2.5, z: 1.6 },
      collisionMode: 'solid',
    })

    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 5 },
      hp: 100,
    })

    const wideBot = world.spawn({
      id: 'wide-bot',
      kind: 'enemy',
      position: { x: 0.1, y: 0, z: -4 },
      size: { x: 1.2, y: 2.0, z: 1.2 },
      hp: 300,
      meta: {
        wideAvoidance: true,
        avoidRadiusPad: 0.35,
        chaseSpeed: 5.0,
        aggroRange: 25,
        noShoot: true,
      },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()
    for (let t = 1040; 2400 >= t; t += 40) {
      stepFrame(t)
    }

    // При проходе мимо колонны (полуширина 0.8 + базовый радиус 0.504 + pad 0.35 = 1.654) робот держит увеличенную дистанцию
    const minClearance = Math.hypot(wideBot.pos.x, wideBot.pos.z)
    expect(minClearance).toBeGreaterThan(1.55)
    expect(wideBot.pos.z).toBeGreaterThan(-1.5)
  })

  it('должен корректно переключать оружие на пулемёт (minigun), расходовать ленту и перезаряжать магазин из резерва', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    // Подбираем пулемёт
    world.spawn({
      id: 'pickup-mg',
      kind: 'trigger',
      position: { x: 0, y: 0, z: 4 },
      meta: { pickupType: 'weapon-minigun' },
    })

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockReturnValue(false)
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()
    stepFrame(1020)

    expect(combat.hasMinigunWeapon.value).toBe(true)
    expect(combat.currentWeapon.value).toBe('minigun')
    expect(combat.minigunClip.value).toBe(60)

    // Делаем 2 выстрела очередью (cooldown пулемёта 0.085 с)
    combat.minigunClip.value = 2
    combat.minigunReserve.value = 60
    moveSpy.mockReturnValue({ x: 0, z: -1 })
    isPressedSpy.mockImplementation((code) => code === 'Space')

    stepFrame(1040) // 1-й выстрел (остался 1 патрон)
    expect(combat.minigunClip.value).toBe(1)

    stepFrame(1090) // +50 мс (dt = 0.05 < 0.085, пулемёт ещё на кулдауне)
    stepFrame(1140) // +50 мс (итого 0.10 >= 0.085 -> 2-й выстрел, 0 патронов -> автостарт перезарядки)
    isPressedSpy.mockReturnValue(false)
    expect(combat.minigunClip.value).toBe(0)
    expect(combat.isReloading.value).toBe(true)

    // Проматываем 1.6 секунды перезарядки пулемёта (reloadSec = 1.55)
    for (let t = 1180; 2820 >= t; t += 40) {
      stepFrame(t)
    }

    expect(combat.isReloading.value).toBe(false)
    expect(combat.minigunClip.value).toBe(60)
    expect(combat.minigunReserve.value).toBe(0)
  })

  it('должен заставлять bio-enforcer выполнять боковой стрейф и менять направление рывком при выстреле игрока', () => {
    world.setBounds({ width: 40, depth: 40 })

    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 8 },
      hp: 100,
    })

    const arachnid = world.spawn({
      id: 'bio-enforcer-1',
      kind: 'enemy',
      prefab: 'bio-enforcer',
      position: { x: 0, y: 0, z: -2 }, // дистанция 10 <= 16 (огневая дистанция стрейфа)
      size: { x: 1.05, y: 1.95, z: 1.05 },
      hp: 220,
      maxHp: 220,
      meta: {
        chaseSpeed: 4.0,
        aggroRange: 30,
        noShoot: true,
        strafeDir: 1,
        strafeUntil: 999,
      },
    })

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockReturnValue(false)
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)

    combat.drawWeapon(true)
    loop.start()

    // 1. Арахнид начинает движение по дуге вправо (strafeDir = 1 -> смещение по -X при движении вдоль +Z)
    for (let i = 0; 8 > i; i++) {
      now += 40
      stepFrame(now)
    }

    const xBeforeShot = arachnid.pos.x
    expect(Math.abs(xBeforeShot)).toBeGreaterThan(0.35)
    expect(arachnid.meta.strafeDir).toBe(1)

    // 2. Игрок делает выстрел -> арахнид мгновенно меняет фланг стрейфа на противоположный и включает рывок
    moveSpy.mockReturnValue({ x: 0, z: -1 })
    isPressedSpy.mockImplementation((code) => code === 'Space')
    now += 40
    stepFrame(now)

    moveSpy.mockReturnValue({ x: 0, z: 0 })
    isPressedSpy.mockReturnValue(false)
    now += 40
    stepFrame(now)

    expect(arachnid.meta.strafeDir).toBe(-1)
    expect(Number(arachnid.meta.dodgeBoostUntil)).toBeGreaterThan(now * 0.001)
  })

  it('должен спавнить зомби при попадании пули в плесень (spawnZombieOnHit) с учётом кулдауна и лимита в 3 живых зомби', () => {
    world.setBounds({ width: 30, depth: 30 })

    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    world.spawn({
      id: 'mold-1',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 2.0, y: 1.4, z: 2.0 },
      collisionMode: 'solid',
      meta: { propStyle: 'alien-mold', spawnZombieOnHit: true },
    })

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockReturnValue(false)
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)

    combat.drawWeapon(true)
    loop.start()

    const fireAndHit = () => {
      // Отводим ранее заспавненных зомби далеко вбок от линии огня (x = 0)
      for (const ent of world.getAllEntities()) {
        if (ent.meta.parentMoldId === 'mold-1') {
          ent.pos.x = 12
        }
      }

      combat.blasterClip.value = 12
      moveSpy.mockReturnValue({ x: 0, z: -1 })
      isPressedSpy.mockImplementation((code) => code === 'Space')
      now += 40
      stepFrame(now)

      moveSpy.mockReturnValue({ x: 0, z: 0 })
      isPressedSpy.mockReturnValue(false)
      // Прокручиваем 7 кадров по 45 мс (315 мс > 260 мс кулдауна карабина и ~5.6 м полёта пули до плесени)
      for (let i = 0; 7 > i; i++) {
        now += 45
        stepFrame(now)
      }
    }

    // 1. Первое попадание -> спавнится 1-й зомби
    fireAndHit()
    expect(world.getEntity('mold-1-zombie-1')).toBeDefined()
    expect(world.getEntity('mold-1-zombie-1')?.meta.parentMoldId).toBe('mold-1')

    // 2. Попадание раньше кулдауна 1100 мс -> 2-й зомби ещё не спавнится
    fireAndHit()
    expect(world.getEntity('mold-1-zombie-2')).toBeUndefined()

    // 3. После истечения кулдауна спавнятся 2-й и 3-й зомби, но 4-й блокируется лимитом в 3 живых зомби
    now += 1200
    fireAndHit()
    expect(world.getEntity('mold-1-zombie-2')).toBeDefined()

    now += 1200
    fireAndHit()
    expect(world.getEntity('mold-1-zombie-3')).toBeDefined()

    now += 1200
    fireAndHit()
    expect(world.getEntity('mold-1-zombie-4')).toBeUndefined()
  })

  it('должен вылуплять пауков (spore-crawler) из био-кокона и разрывать кокон (state = ruptured) после выхода 3 пауков', () => {
    world.setBounds({ width: 30, depth: 30 })

    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    const cocoon = world.spawn({
      id: 'cocoon-1',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 1.6, y: 2.0, z: 1.6 },
      collisionMode: 'solid',
      meta: { propStyle: 'egg-sac', spawnZombieOnHit: true },
    })

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockReturnValue(false)
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)

    combat.drawWeapon(true)
    loop.start()

    const fireAtCocoon = () => {
      // Отводим вылупившихся пауков далеко в сторону от линии огня (x = 0)
      for (const ent of world.getAllEntities()) {
        if (ent.meta.parentMoldId === 'cocoon-1') {
          ent.pos.x = 12
        }
      }

      combat.blasterClip.value = 12
      moveSpy.mockReturnValue({ x: 0, z: -1 })
      isPressedSpy.mockImplementation((code) => code === 'Space')
      now += 40
      stepFrame(now)

      moveSpy.mockReturnValue({ x: 0, z: 0 })
      isPressedSpy.mockReturnValue(false)
      for (let i = 0; 7 > i; i++) {
        now += 45
        stepFrame(now)
      }
    }

    // 1-е попадание -> 1-й паук, кокон ещё цел
    fireAtCocoon()
    const spider1 = world.getEntity('cocoon-1-spider-1')
    expect(spider1).toBeDefined()
    expect(spider1?.prefab).toBe('spore-crawler')
    expect(cocoon.state.value).not.toBe('ruptured')

    // 2-е попадание -> 2-й паук, кокон ещё цел
    now += 1200
    fireAtCocoon()
    expect(world.getEntity('cocoon-1-spider-2')).toBeDefined()
    expect(cocoon.state.value).not.toBe('ruptured')

    // 3-е попадание -> 3-й паук и визуальный разрыв кокона ('ruptured')
    now += 1200
    fireAtCocoon()
    expect(world.getEntity('cocoon-1-spider-3')).toBeDefined()
    expect(cocoon.state.value).toBe('ruptured')
    expect(cocoon.meta.spawnZombieOnHit).toBe(false)

    // 4-е попадание -> разорванный кокон больше не спавнит пауков
    now += 1200
    fireAtCocoon()
    expect(world.getEntity('cocoon-1-spider-4')).toBeUndefined()
  })

  it('должен выполнять телепортационный рывок (blink-dash) для omega-sovereign только во 2-й фазе (shieldActive = false) в свободную точку вокруг игрока', () => {
    world.setBounds({ width: 50, depth: 50 })

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 6 },
      hp: 100,
    })

    const sovereign = world.spawn({
      id: 'sovereign-1',
      kind: 'enemy',
      prefab: 'omega-sovereign',
      position: { x: 0, y: 0, z: -8 }, // дистанция 14 <= 24
      size: { x: 2.3, y: 3.1, z: 2.3 },
      hp: 2400,
      maxHp: 2400,
      meta: {
        isBoss: true,
        shieldActive: true,
        chaseSpeed: 2.5,
        aggroRange: 40,
        noShoot: true,
        nextBlinkAt: 1050,
      },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)

    loop.start()

    // 1. В Фазе 1 (shieldActive = true) телепорт не срабатывает даже при now >= nextBlinkAt
    now = 1100
    stepFrame(now)
    expect(sovereign.meta.blinkAt).toBeUndefined()

        // 2. Переводим босса во 2-ю фазу -> начинается 850 мс фаза зарядки с меткой выхода на полу
    sovereign.meta.shieldActive = false
    sovereign.meta.nextBlinkAt = 1120

    now = 1140
    stepFrame(now)
    expect(Number(sovereign.meta.blinkChargeUntil)).toBe(1140 + 850)
    const posDuringCharge = { x: sovereign.pos.x, z: sovereign.pos.z }

    // Промежуточный кадр во время зарядки -> босс неподвижно ждёт завершения зарядки
    now = 1500
    stepFrame(now)
    expect(sovereign.pos.x).toBe(posDuringCharge.x)
    expect(sovereign.pos.z).toBe(posDuringCharge.z)

    // 3. Через 850 мс зарядка завершается и босс переносится в отмеченную точку (dist ~ 10.5 м)
    now = 2000
    stepFrame(now)

    expect(sovereign.meta.blinkAt).toBe(2000)
    expect(sovereign.meta.blinkFromX).toBe(posDuringCharge.x)
    expect(sovereign.meta.blinkFromZ).toBe(posDuringCharge.z)

  })

  it('должен уничтожать всех живых миньонов и отключать коконы/плесень при гибели босса с флагом killMinionsOnDeath', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    const boss = world.spawn({
      id: 'sovereign-boss',
      kind: 'enemy',
      prefab: 'omega-sovereign',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 2.0, y: 3.0, z: 2.0 },
      hp: 20, // добьём одним выстрелом карабина
      maxHp: 2000,
      meta: { isBoss: true, killMinionsOnDeath: true, noShoot: true },
    })

    const minionSpider = world.spawn({
      id: 'minion-spider-1',
      kind: 'enemy',
      prefab: 'spore-crawler',
      position: { x: 4, y: 0, z: -2 },
      hp: 95,
      meta: { parentMoldId: 'cocoon-1', noShoot: true },
    })

    const cocoon = world.spawn({
      id: 'cocoon-1',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: 6, y: 0, z: -2 },
      collisionMode: 'solid',
      meta: { propStyle: 'egg-sac', spawnZombieOnHit: true },
    })

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()
    stepFrame(1020)
    moveSpy.mockReturnValue({ x: 0, z: 0 })
    isPressedSpy.mockReturnValue(false)

    for (let t = 1060; 1300 >= t; t += 40) {
      stepFrame(t)
    }

    expect(boss.isAlive.value).toBe(false)
    expect(minionSpider.isAlive.value).toBe(false)
    expect(cocoon.meta.spawnZombieOnHit).toBe(false)
  })

  it('должен резать урон по боссу до 15% пока жив внешний пилон из shieldPylons и снимать защиту после уничтожения пилона', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    world.spawn({
      id: 'pylon-1',
      kind: 'enemy',
      position: { x: -5, y: 0, z: 0 },
      hp: 50,
    })

    const boss = world.spawn({
      id: 'shielded-boss',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 1.6, y: 2.2, z: 1.6 },
      hp: 200,
      maxHp: 200,
      meta: { shieldPylons: ['pylon-1'], noShoot: true },
    })

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)

    loop.start()

    // 1. Выстрел при живом пилоне (20 урона * 0.15 = 3, либо с критом в центр 27 * 0.15 = 4)
    now += 20
    stepFrame(now)
    moveSpy.mockReturnValue({ x: 0, z: 0 })
    isPressedSpy.mockReturnValue(false)
    for (let i = 0; 6 > i; i++) {
      now += 40
      stepFrame(now)
    }

    expect(boss.meta.shieldActive).toBe(true)
    expect(boss.hp.value).toBeGreaterThanOrEqual(196)

    // 2. Уничтожаем внешний пилон -> следующий выстрел проходит без снижения урона
    world.damage('pylon-1', 50)
    now += 300
    moveSpy.mockReturnValue({ x: 0, z: -1 })
    isPressedSpy.mockImplementation((code) => code === 'Space')
    stepFrame(now)
    moveSpy.mockReturnValue({ x: 0, z: 0 })
    isPressedSpy.mockReturnValue(false)

    const hpBeforeUnshieldedHit = boss.hp.value
    for (let i = 0; 6 > i; i++) {
      now += 40
      stepFrame(now)
    }

    expect(boss.meta.shieldActive).toBe(false)
    expect(hpBeforeUnshieldedHit - boss.hp.value).toBeGreaterThanOrEqual(20)
  })

  it('должен усиливать урон карабина до 26 и ускорять перезарядку в режиме Overdrive', () => {
    world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 4 },
      hp: 100,
    })

    world.spawn({
      id: 'pickup-od',
      kind: 'trigger',
      position: { x: 0, y: 0, z: 4 },
      meta: { pickupType: 'overdrive', durationSec: 10 },
    })

    const target = world.spawn({
      id: 'target-dummy',
      kind: 'enemy',
      position: { x: 0, y: 0, z: 0 },
      size: { x: 1.4, y: 1.8, z: 1.4 },
      hp: 100,
      meta: { noShoot: true },
    })

    combat.blasterClip.value = 1
    combat.blasterReserve.value = 12

    const moveSpy = vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: -1 })
    const isPressedSpy = vi.spyOn(input, 'isPressed').mockImplementation((code) => code === 'Space')
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()
    stepFrame(1020) // подбор overdrive + выстрел последним патроном -> автостарт ускоренной перезарядки (1.05 * 0.6 = 0.63 с)

    moveSpy.mockReturnValue({ x: 0, z: 0 })
    isPressedSpy.mockReturnValue(false)
    expect(combat.overdriveRemainingSec.value).toBeGreaterThan(9)
    expect(combat.isReloading.value).toBe(true)

    // Через 700 мс (меньше обычных 1050 мс) перезарядка в Overdrive уже завершена, а снаряд нанёс 26 урона
    for (let t = 1060; 1740 >= t; t += 40) {
      stepFrame(t)
    }

    expect(target.hp.value).toBe(74)
    expect(combat.isReloading.value).toBe(false)
    expect(combat.blasterClip.value).toBe(12)
  })

  it('должен запускать параболический снаряд миномёта (plasma-mortar-orb) и наносить урон игроку при приземлении в радиусе взрыва', () => {
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 8 },
      hp: 100,
    })

    world.spawn({
      id: 'mortar-1',
      kind: 'enemy',
      prefab: 'plasma-mortar-orb',
      position: { x: 0, y: 0, z: 0 },
      hp: 200,
      meta: {
        aggroRange: 20,
        flightSec: 1.0,
        peakHeight: 8.0,
        blastRadius: 3.0,
        projectileDamage: 30,
      },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    vi.spyOn(performance, 'now').mockReturnValue(1000)

    loop.start()

    // Прокручиваем 1.7 сек до выстрела миномёта (начальный cooldown 1.6 с)
    for (let t = 1040; 2720 >= t; t += 40) {
      stepFrame(t)
    }
    expect(combat.getMortarShells()).toHaveLength(1)

    // На середине полёта (через ~0.5 сек) снаряд летит по дуге выше стартовой отметки
    for (let t = 2760; 3200 >= t; t += 40) {
      stepFrame(t)
    }
    expect(combat.getMortarShells()[0]?.y).toBeGreaterThan(5.0)

    // Через оставшиеся 0.6 сек снаряд приземляется в точку игрока (z = 8) и наносит 30 урона
    for (let t = 3240; 3840 >= t; t += 40) {
      stepFrame(t)
    }

    expect(combat.getMortarShells()).toHaveLength(0)
    expect(player.hp.value).toBe(70)
  })

  it('должен выводить зомби из Г-образного кармана за препятствием (как у east-relay-terminal в mission-8) без зацикливания', () => {
    world.bounds.value = {
      width: 68,
      depth: 68,
      showBorder: false,
      borderColor: 0x38bdf8,
      walkableZones: [
        { id: 'central-cross-street', x: 0, z: 0, width: 60, depth: 10 },
        { id: 'east-side-avenue', x: 24, z: 6, width: 8, depth: 24 },
      ],
    }

    // Терминал у восточного края проспекта (x: 28, z: 0), создающий узкий карман X: 28..30, Z: 1..5
    world.spawn({
      id: 'east-relay-terminal',
      kind: 'door',
      prefab: 'terminal',
      position: { x: 28, y: 0, z: 0 },
      size: { x: 1.4, y: 1.6, z: 1.4 },
      collisionMode: 'solid',
    })

    // Игрок стоит южнее терминала на открытом проспекте
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 25.5, y: 0, z: -1.5 },
      hp: 100,
    })

    // Зомби зажат в кармане за терминалом и углом зоны (x: 28.8, z: 3.8)
    const zombie = world.spawn({
      id: 'horde-z-corner',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: 28.8, y: 0, z: 3.8 },
      size: { x: 0.9, y: 1.7, z: 0.9 },
      hp: 80,
      meta: {
        noShoot: true,
        chaseSpeed: 5.5,
        aggroRange: 48,
      },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)

    loop.start()

    // Прокручиваем 5 секунд преследования (100 кадров по 50 мс)
    for (let i = 0; 100 > i; i++) {
      now += 50
      stepFrame(now)
    }

    // Зомби успешно вышел из кармана, обошёл терминал слева (x < 27.2) и сблизился с игроком
    const distToPlayer = Math.hypot(zombie.pos.x - player.pos.x, zombie.pos.z - player.pos.z)
    expect(zombie.pos.x).toBeLessThan(27.2)
    expect(distToPlayer).toBeLessThan(1.5)
  })

  it('должен выбирать ближайший переулок (east-side-avenue) при перекрывающихся зонах в mission-8 вместо обхода через центр (x = 0)', () => {
    world.bounds.value = {
      width: 68,
      depth: 68,
      showBorder: false,
      borderColor: 0x38bdf8,
      walkableZones: [
        { id: 'south-avenue', x: 0, z: 26, width: 14, depth: 12 },
        { id: 'south-cross-street', x: 0, z: 16, width: 56, depth: 8 },
        { id: 'central-boulevard', x: 0, z: 0, width: 12, depth: 40 },
        { id: 'central-cross-street', x: 0, z: 0, width: 60, depth: 10 },
        { id: 'west-side-avenue', x: -24, z: 6, width: 8, depth: 24 },
        { id: 'east-side-avenue', x: 24, z: 6, width: 8, depth: 24 },
      ],
    }

    // Точные координаты из лога [+181.296s]: игрок на юго-востоке (x = 20.7, z = 18.21)
    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 20.7, y: 0, z: 18.21 },
      hp: 100,
    })

    // Зомби на востоке центральной улицы (x = 17.19, z = 2.96)
    const zombie = world.spawn({
      id: 'horde-z-3',
      kind: 'enemy',
      prefab: 'zombie',
      position: { x: 17.19, y: 0, z: 2.96 },
      size: { x: 0.9, y: 1.7, z: 0.9 },
      hp: 80,
      meta: {
        noShoot: true,
        chaseSpeed: 5.6,
        aggroRange: 48,
      },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)

    loop.start()

    // Прокручиваем 3.5 секунды (70 кадров по 50 мс)
    for (let i = 0; 70 > i; i++) {
      now += 50
      stepFrame(now)
    }

    // Зомби пошёл направо через east-side-avenue (x > 19), а не налево к центральному бульвару (x = 0)
    expect(zombie.pos.x).toBeGreaterThan(19.0)
    expect(Math.hypot(zombie.pos.x - player.pos.x, zombie.pos.z - player.pos.z)).toBeLessThan(1.5)
  })

  it('должен плавно изменять громкость позиционного трека (proximityAudio) при приближении к роботу ED-209 и останавливать трек при его гибели', () => {
    const createdAudios: Array<{
      src: string
      loop: boolean
      volume: number
      paused: boolean
      currentTime: number
      play: ReturnType<typeof vi.fn>
      pause: ReturnType<typeof vi.fn>
    }> = []

    class MockAudio {
      public src: string
      public loop = false
      public preload = ''
      public volume = 1
      public paused = true
      public currentTime = 0
      public play = vi.fn().mockImplementation(async () => {
        this.paused = false
      })
      public pause = vi.fn().mockImplementation(() => {
        this.paused = true
      })

      constructor(url = '') {
        this.src = url
        createdAudios.push(this)
      }
    }

    vi.stubGlobal('Audio', MockAudio)
    sound.isMuted.value = false
    sound.sfxVolume.value = 1.0
    world.setBounds({ width: 60, depth: 60 })

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 24 },
      hp: 100,
    })

    const mech = world.spawn({
      id: 'ed209-audio-test',
      kind: 'enemy',
      prefab: 'ed209-boss',
      position: { x: 0, y: 0, z: 0 },
      hp: 800,
      maxHp: 800,
      meta: {
        noShoot: true,
        proximityAudio: {
          url: 'https://example.com',
          minRadius: 4,
          maxRadius: 24,
          minVolume: 0.1,
          maxVolume: 0.6,
        },
      },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)

    loop.start()

    // 1. На дистанции >= maxRadius (24 м) трек запущен с минимальной громкостью (0.1)
    now += 20
    stepFrame(now)
    expect(createdAudios).toHaveLength(1)
    const mechAudio = createdAudios[0]
    expect(mechAudio.loop).toBe(true)
    expect(mechAudio.play).toHaveBeenCalledTimes(1)
    expect(mechAudio.volume).toBeCloseTo(0.1, 3)

    // 2. Игрок подходит на середину диапазона (дистанция = 14 м -> t = 0.5 -> громкость = 0.35)
    player.pos.z = 14
    now += 40
    stepFrame(now)
    expect(mechAudio.volume).toBeCloseTo(0.35, 3)

    // 3. Игрок вплотную внутри minRadius (дистанция = 2 м <= 4 м -> максимальная громкость = 0.6)
    player.pos.z = 2
    now += 40
    stepFrame(now)
    expect(mechAudio.volume).toBeCloseTo(0.6, 3)

    // 4. Уничтожаем робота -> трек механизмов мгновенно ставится на паузу и сбрасывается
    world.damage(mech.id, 9999)
    now += 40
    stepFrame(now)
    expect(mechAudio.pause).toHaveBeenCalled()
    expect(mechAudio.paused).toBe(true)
  })

  it('должен включать трек очереди (onlyWhenFiring: true) только во время стрельбы шестиствольной турели без вызова playShoot и ставить на паузу после прекращения огня', () => {
    const createdAudios: Array<{
      src: string
      loop: boolean
      volume: number
      paused: boolean
      currentTime: number
      play: ReturnType<typeof vi.fn>
      pause: ReturnType<typeof vi.fn>
    }> = []

    class MockAudio {
      public src: string
      public loop = false
      public preload = ''
      public volume = 1
      public paused = true
      public currentTime = 0
      public play = vi.fn().mockImplementation(async () => {
        this.paused = false
      })
      public pause = vi.fn().mockImplementation(() => {
        this.paused = true
      })

      constructor(url = '') {
        this.src = url
        createdAudios.push(this)
      }
    }

    vi.stubGlobal('Audio', MockAudio)
    const playShootSpy = vi.spyOn(sound, 'playShoot')
    sound.isMuted.value = false
    sound.sfxVolume.value = 1.0
    world.setBounds({ width: 80, depth: 80 })

    const player = world.spawn({
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 10 }, // дистанция = 10 м <= maxRange турели (11 м)
      hp: 100,
    })

    world.spawn({
      id: 'minigun-turret-test',
      kind: 'enemy',
      prefab: 'security-turret',
      position: { x: 0, y: 0, z: 0 },
      hp: 200,
      meta: {
        minigunTurret: true,
        fireCooldown: 0.16,
        aggroRange: 20,
        proximityAudio: {
          url: 'https://example.com',
          minRadius: 4,
          maxRadius: 20,
          minVolume: 0.1,
          maxVolume: 0.5,
          stopOutOfRange: true,
          onlyWhenFiring: true,
        },
      },
    })

    vi.spyOn(input, 'getMoveAxis').mockReturnValue({ x: 0, z: 0 })
    vi.spyOn(input, 'isPressed').mockReturnValue(false)
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)

    loop.start()

    // 1. Пока начальный кулдаун турели (0.65 с) ещё не прошёл и выстрелов не было — трек не запускается
    now += 40
    stepFrame(now)
    expect(createdAudios).toHaveLength(0)

    // 2. Проматываем 700 мс -> турель делает выстрел, запускается трек очереди (t = (12 - 4)/(20 - 4) = 0.5 -> vol = 0.3), playShoot не вызывается
    for (let i = 0; 14 > i; i++) {
      now += 50
      stepFrame(now)
    }

    expect(playShootSpy).not.toHaveBeenCalled()
    expect(createdAudios).toHaveLength(1)
    const burstAudio = createdAudios[0]
    expect(burstAudio.loop).toBe(true)
    expect(burstAudio.paused).toBe(false)
    expect(burstAudio.volume).toBeCloseTo(0.35, 3)

    // 3. Игрок отходит за пределы aggroRange (35 > 20 м), турель прекращает стрелять -> после окна 270 мс трек ставится на паузу
    player.pos.z = 35
    for (let i = 0; 8 > i; i++) {
      now += 50
      stepFrame(now)
    }

    expect(burstAudio.pause).toHaveBeenCalled()
    expect(burstAudio.paused).toBe(true)
  })

})

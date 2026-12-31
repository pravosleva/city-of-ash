import * as THREE from 'three'
import { BaseREServiceEnhanced, type CleanupFn } from '@pravosleva/reactive-engine'
import { LoopService } from '../core/LoopService'
import { WorldService, type ReactiveEntity } from '../core/WorldService'
import { buildGltfPrefab } from './prefabs/gltfPrefab'
import { buildTurretPrefab } from './prefabs/turretPrefab'
import type { BuiltVisual, PrefabBuilder } from './prefabs/types'
import { buildGuardPrefab } from './prefabs/guardPrefab'
import { buildHazardBotPrefab } from './prefabs/hazardBotPrefab'
import { buildPlayerPrefab } from './prefabs/playerPrefab'
import { CombatService } from '../core/CombatService'
import { createEntityHpBar } from './prefabs/createHpBar'
import { attachHitFeedback } from './prefabs/attachHitFeedback'
import { InputService } from '~/engine/core/InputService'
import { buildTerminalPrefab } from './prefabs/terminalPrefab'
import { SoundService } from '~/engine/core/SoundService'
import { createViewmodelWeapon, type ViewmodelWeaponHandle } from './prefabs/viewmodelWeapon'
import { buildPickupPrefab } from './prefabs/pickupPrefab'
import { createBossAvatarSprite } from './prefabs/createBossBadge'
import { ScenarioService } from '../scenario/ScenarioService'
import { buildBirdPrefab } from './prefabs/birdPrefab'
import { buildTeleporterPrefab } from './prefabs/teleporterPrefab'
import { MenuService } from '../core/MenuService'
import { DebugLogService } from '~/engine/core/DebugLogService'
import { GAME_PREFABS } from '~/game/prefabs'
import { buildMortarPrefab } from './prefabs/mortarPrefab'
import { buildPanelHousePrefab } from './prefabs/panelHousePrefab'
import { buildSkyscraperPrefab } from './prefabs/skyscraperPrefab'
import { buildRibbedContainerPrefab, buildSmoothContainerPrefab } from './prefabs/testWallPropsPrefab'
import { ModelCacheService } from './ModelCacheService'

export class ThreeRenderService extends BaseREServiceEnhanced {
  private readonly world = this.engine.inject(WorldService)
  private readonly loop = this.engine.inject(LoopService)
  private readonly scenarios = this.engine.inject(ScenarioService)

  public readonly debugStatus = this.engine.signal<string>('Не инициализирован')
  private readonly combat = this.engine.inject(CombatService)
  private readonly sound = this.engine.inject(SoundService)

  private scene: THREE.Scene | null = null
  private camera: THREE.PerspectiveCamera | null = null
  private renderer: THREE.WebGLRenderer | null = null
  private container: HTMLElement | null = null

  private readonly visuals = new Map<string, BuiltVisual>()
  private readonly prefabRegistry = new Map<string, PrefabBuilder>()
  private syncEntitiesDispose: CleanupFn | null = null
  private disposeBorderEffect: CleanupFn | null = null
  private disposeAtmosphereEffect: CleanupFn | null = null
  private unhookFrame: CleanupFn | null = null

  private bulletGeo: THREE.BufferGeometry | null = null
  private bulletMat: THREE.Material | null = null
  private celestialDisposables: Array<{ dispose: () => void }> = []
  private ashSystem: THREE.Points | null = null
  private ashPositions: Float32Array | null = null
  private ashSeeds: Float32Array | null = null

  private readonly dayBgColor = new THREE.Color()
  private readonly nightBgColor = new THREE.Color()
  private readonly dayAmbientColor = new THREE.Color()
  private readonly nightAmbientColor = new THREE.Color(0x64748b)
  private readonly dayDirColor = new THREE.Color()
  private readonly nightDirColor = new THREE.Color(0x94a3b8)
  private readonly daySunPos = new THREE.Vector3()
  private readonly nightMoonPos = new THREE.Vector3(-48, 42, -88)

  private rainSystem: THREE.LineSegments | null = null
  private rainPositions: Float32Array | null = null
  private rainSeeds: Float32Array | null = null

  // Поля для целевой атмосферы
  private readonly targetFogColor = new THREE.Color(0x0b0f17)
  private targetFogDensity = 0
  private targetAmbientIntensity = 1.4
  private atmosphereTransitionSpeed = 0

  // Тряска в кадре
  private shakeIntensity = 0

  private disposeExplosionEffect: CleanupFn | null = null
  private readonly activeDebris: Array<{
    mesh: THREE.Mesh
    mat: THREE.MeshBasicMaterial
    vx: number
    vy: number
    vz: number
    rx: number
    ry: number
    life: number
    maxLife: number
  }> = []
  private debrisGeo: THREE.BoxGeometry | null = null

  private baseFogDensity = 0
  private baseAmbientIntensity = 1.4
  private baseDirIntensity = 2.0

  private input = this.engine.inject(InputService)
  private viewmodel: ViewmodelWeaponHandle | null = null

  private readonly menu = this.engine.inject(MenuService)
  private lastRenderAt = 0
  private readonly activeFrameIntervalMs = 1000 / 75
  private readonly idleFrameIntervalMs = 65

  /** Коэффициент плавного перехода камеры: 0 = top-down, 1 = fps */
  private camBlend = 0
  private readonly topDownQuat = new THREE.Quaternion()
  private readonly fpsQuat = new THREE.Quaternion()
  private readonly topDownLookMatrix = new THREE.Matrix4()
  private readonly topDownPos = new THREE.Vector3()
  private readonly topDownTarget = new THREE.Vector3()
  private readonly cameraUp = new THREE.Vector3(0, 1, 0)
  private readonly fpsEuler = new THREE.Euler(0, 0, 0, 'YXZ')

  private readonly debugLog = this.engine.inject(DebugLogService)
  private hasLoggedRenderError = false

  private readonly modelCache = this.engine.inject(ModelCacheService)
  public readonly isCompilingScene = this.engine.signal<boolean>(false)
  private disposeWarmupEffect: CleanupFn | null = null

  public onInit(): void {
    // 1. Базовые префабы ядра движка
    this.registerPrefab('turret', buildTurretPrefab)
    this.registerPrefab('guard', buildGuardPrefab)
    this.registerPrefab('hazard-bot', buildHazardBotPrefab)
    this.registerPrefab('terminal', buildTerminalPrefab)
    this.registerPrefab('pickup', buildPickupPrefab)
    this.registerPrefab('bird', buildBirdPrefab)
    this.registerPrefab('teleporter', buildTeleporterPrefab)
    this.registerPrefab('mortar', buildMortarPrefab)
    this.registerPrefab('panel-house', buildPanelHousePrefab)
    this.registerPrefab('skyscraper', buildSkyscraperPrefab)
    this.registerPrefab('smooth-container', buildSmoothContainerPrefab)
    this.registerPrefab('ribbed-container', buildRibbedContainerPrefab)

    // 2. Префабы конкретной игры (защищены от перезаписи при sync-engine.sh)
    for (const [name, builder] of Object.entries(GAME_PREFABS)) {
      this.registerPrefab(name, builder)
    }
  }

  public registerPrefab(name: string, builder: PrefabBuilder): void {
    this.prefabRegistry.set(name, builder)
  }

  private ensurePrefabsRegistered(): void {
    if (this.prefabRegistry.size > 0) return
    this.onInit()
  }

  private createVisualForEntity(entity: ReactiveEntity): BuiltVisual {
    this.ensurePrefabsRegistered()

    // 1. Загрузка GLTF/GLB по префиксу "gltf:./models/bot.glb"
    if (entity.prefab?.startsWith('gltf:')) {
      const url = entity.prefab.slice('gltf:'.length)
      return buildGltfPrefab(entity, this.engine, {
        url,
        scale: Number(entity.meta.scale ?? 1),
        yOffset: Number(entity.meta.yOffset ?? 0),
        clipMap: entity.meta.clipMap as Record<string, string> | undefined,
      })
    }

    // 2. Поиск именованного префаба в реестре
    if (entity.prefab && this.prefabRegistry.has(entity.prefab)) {
      return this.prefabRegistry.get(entity.prefab)!(entity, this.engine)
    }

    // 3. Детализированный префаб игрока с прогресс-баром HP и вспышкой попаданий
    if (entity.kind === 'player') {
      return buildPlayerPrefab(entity, this.engine)
    }

        // 4. Фолбэк на базовые примитивы (двери, триггеры, снаряды)
    const root = new THREE.Group()
    const geometry = new THREE.BoxGeometry(entity.size.x, entity.size.y, entity.size.z)

    const isDoor = entity.kind === 'door'
    const material = new THREE.MeshLambertMaterial({
      color: entity.color,
      transparent: entity.kind === 'trigger' || isDoor,
      opacity: entity.kind === 'trigger' ? 0.35 : 1,
    })

    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.y = entity.size.y / 2
    root.add(mesh)

    const disposeBindings: CleanupFn[] = [
      () => {
        geometry.dispose()
        material.dispose()
      },
    ]

    if (isDoor) {
      let wasOpen = entity.state.value === 'open'
      let openProgress = wasOpen ? 1 : 0
      mesh.position.y = entity.size.y / 2 + openProgress * (entity.size.y * 1.15)
      material.opacity = 1 - openProgress
      root.visible = entity.isAlive.value && entity.isActive.value && openProgress < 0.99

      return {
        root,
        disposeBindings,
        onFrame: (dt) => {
          const isOpenNow = entity.state.value === 'open'
          if (isOpenNow && !wasOpen) {
            const customUrl =
              typeof entity.meta.openSoundUrl === 'string' ? entity.meta.openSoundUrl : undefined
            this.sound.playDoorOpen(customUrl)
          }
          wasOpen = isOpenNow

          const target = isOpenNow ? 1 : 0
          if (Math.abs(openProgress - target) > 0.001) {
            const speed = 1.4 // ~0.7 сек на полное открытие
            openProgress +=
              Math.sign(target - openProgress) *
              Math.min(Math.abs(target - openProgress), dt * speed)

            mesh.position.y = entity.size.y / 2 + openProgress * (entity.size.y * 1.15)
            material.opacity = Math.max(0, 1 - openProgress)
            material.emissive.setHex(entity.color)
            material.emissiveIntensity = Math.sin(openProgress * Math.PI) * 1.2
          }

          root.visible = entity.isAlive.value && entity.isActive.value && openProgress < 0.99
        },
      }
    }

    disposeBindings.push(
      this.engine.effect(() => {
        root.visible = entity.isAlive.value && entity.isActive.value
      })
    )

    return {
      root,
      disposeBindings,
      onFrame:
        entity.kind === 'enemy'
          ? (dt) => {
              mesh.rotation.y += dt * 1.4
            }
          : undefined,
    }
  }

  public mountCanvas(container: HTMLElement): void {
    this.container = container

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0b0f17)
    this.scene = scene

    const width = container.clientWidth || window.innerWidth
    const height = container.clientHeight || window.innerHeight
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 200)
    camera.position.set(0, 14, 16)
    camera.lookAt(0, 0, 0)
    this.camera = camera
    scene.add(camera)

    this.viewmodel = createViewmodelWeapon(this.engine)
    this.viewmodel.root.visible = false
    camera.add(this.viewmodel.root)

    this.bulletGeo = new THREE.SphereGeometry(0.16, 8, 8)
    this.bulletMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
    // const bulletInstanced = new THREE.InstancedMesh(this.bulletGeo, this.bulletMat, MAX_BULLETS)

    // -- Обломки
    this.debrisGeo = new THREE.BoxGeometry(0.24, 0.16, 0.24)

    this.disposeExplosionEffect = this.engine.effect(() => {
      const evt = this.scenarios.lastExplosion.value
      if (!evt || !this.debrisGeo) return

      const player = this.world.getEntity('player')
      const dist = player ? Math.hypot(player.pos.x - evt.x, player.pos.z - evt.z) : 0
      // Квадратичное затухание: в упор — мощный удар (0.58), на 12 м — лёгкая дрожь (0.17), дальше 26 м — 0
      const falloff = Math.max(0, 1 - dist / 26)
      const shakePower = falloff * falloff * 0.58
      if (shakePower > 0.015) {
        this.shakeIntensity = Math.max(this.shakeIntensity, shakePower)
      }

      // Яркая вспышка света в точке взрыва (затухает за 350 мс)
      const flashLight = new THREE.PointLight(evt.color, 14, 18, 1.5)
      flashLight.position.set(evt.x, evt.y + 0.8, evt.z)
      scene.add(flashLight)
      setTimeout(() => {
        scene.remove(flashLight)
        flashLight.dispose()
      }, 350)

      // 36 крупных осколков стекла, металла и искр по всей высоте объекта
      for (let i = 0; 36 > i; i++) {
        const isSpark = i % 3 === 0
        const mat = new THREE.MeshBasicMaterial({
          color: isSpark ? 0xfbbf24 : i % 2 === 0 ? evt.color : 0x94a3b8,
          transparent: true,
          opacity: 1,
        })
        const mesh = new THREE.Mesh(this.debrisGeo, mat)
        const scale = isSpark ? 0.75 : 1.0 + Math.random() * 1.25
        mesh.scale.set(scale, scale * 0.8, scale)
        mesh.position.set(
          evt.x + (Math.random() - 0.5) * 2.2,
          evt.y + Math.random() * 1.8,
          evt.z + (Math.random() - 0.5) * 1.4
        )
        scene.add(mesh)

        const angle = Math.random() * Math.PI * 2
        const speed = 3.2 + Math.random() * 7.5
        this.activeDebris.push({
          mesh,
          mat,
          vx: Math.cos(angle) * speed,
          vy: 4.0 + Math.random() * 6.0,
          vz: Math.sin(angle) * speed,
          rx: (Math.random() - 0.5) * 16,
          ry: (Math.random() - 0.5) * 16,
          life: 0,
          maxLife: 1.0 + Math.random() * 0.55,
        })
      }
    })
    // --

    // Небесное светило (диск луны или солнца с ореолом на горизонте)
    // 1. Сначала создаём источники света
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.4)
    scene.add(ambientLight)
    const dirLight = new THREE.DirectionalLight(0xffffff, 2.0)
    dirLight.position.set(10, 20, 12)
    scene.add(dirLight)

    // 2. Затем создаём небесное светило
    const celestialGroup = new THREE.Group()
    const discGeo = new THREE.CircleGeometry(7, 28)
    const discMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
    const haloGeo = new THREE.RingGeometry(7, 13.5, 28)
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.24,
      fog: false,
      side: THREE.DoubleSide,
    })
    const discMesh = new THREE.Mesh(discGeo, discMat)
    const haloMesh = new THREE.Mesh(haloGeo, haloMat)
    celestialGroup.add(discMesh, haloMesh)
    scene.add(celestialGroup)

    // 3. И только ПОСЛЕ этого запускаем эффект, который настраивает ambientLight и dirLight
    this.disposeAtmosphereEffect = this.engine.effect(() => {
      const def = this.scenarios.activeScenario.value
      const ov = this.scenarios.atmosphereOverride.value
      const preset = def?.skyPreset ?? 'night'
      const baseLightMult = def?.ambientLightIntensity ?? 1

      if (this.ashSystem) {
        this.ashSystem.visible = Boolean(ov?.ashEffect ?? def?.ashEffect)
      }
      if (this.rainSystem) {
        this.rainSystem.visible = Boolean(ov?.rainEffect ?? def?.rainEffect)
      }

      let presetBg = def?.fogColor ?? 0x0b0f17
      let presetFogDensity = def?.fogDensity ?? 0
      let presetAmbientMult = 1.4

      if (preset === 'moonlight') {
        presetBg = def?.fogColor ?? 0x09111e
        presetFogDensity = def?.fogDensity ?? 0.016
        presetAmbientMult = 1.05
        ambientLight.color.setHex(0x93c5fd)
        dirLight.color.setHex(0xe0f2fe)
        dirLight.intensity = 1.85 * baseLightMult
        dirLight.position.set(-28, 34, -42)

        celestialGroup.visible = true
        celestialGroup.position.set(-48, 42, -88)
        celestialGroup.lookAt(0, 10, 0)
        discMat.color.setHex(0xf1f5f9)
        haloMat.color.setHex(0x60a5fa)
        haloMat.opacity = 0.22
      } else if (preset === 'sunset') {
        presetBg = def?.fogColor ?? 0x26121b
        presetFogDensity = def?.fogDensity ?? 0.014
        presetAmbientMult = 1.15
        ambientLight.color.setHex(0xfdba74)
        dirLight.color.setHex(0xf97316)
        dirLight.intensity = 2.35 * baseLightMult
        dirLight.position.set(38, 16, -45)

        celestialGroup.visible = true
        celestialGroup.position.set(62, 19, -92)
        celestialGroup.lookAt(0, 8, 0)
        discMat.color.setHex(0xfbbf24)
        haloMat.color.setHex(0xe11d48)
        haloMat.opacity = 0.34
      } else if (preset === 'sunrise') {
        presetBg = def?.fogColor ?? 0x1a202c
        presetFogDensity = def?.fogDensity ?? 0.015
        presetAmbientMult = 1.25
        ambientLight.color.setHex(0xfef3c7)
        dirLight.color.setHex(0xfde047)
        dirLight.intensity = 2.2 * baseLightMult
        dirLight.position.set(-36, 18, -44)

        celestialGroup.visible = true
        celestialGroup.position.set(-60, 21, -92)
        celestialGroup.lookAt(0, 8, 0)
        discMat.color.setHex(0xfef9c3)
        haloMat.color.setHex(0xf59e0b)
        haloMat.opacity = 0.3
      } else {
        presetBg = def?.fogColor ?? 0x0b0f17
        presetFogDensity = def?.fogColor !== undefined ? (def.fogDensity ?? 0) : 0
        presetAmbientMult = 1.4
        ambientLight.color.setHex(0xffffff)
        dirLight.color.setHex(0xffffff)
        dirLight.intensity = 2.0 * baseLightMult
        dirLight.position.set(10, 20, 12)
        celestialGroup.visible = false
      }

      const finalBg = ov?.fogColor ?? presetBg
      const finalFogDensity = ov?.fogDensity ?? presetFogDensity
      const finalAmbient = presetAmbientMult * (ov?.ambientLightIntensity ?? baseLightMult)

      this.targetFogColor.setHex(finalBg)
      this.targetFogDensity = finalFogDensity
      this.targetAmbientIntensity = finalAmbient

      if (!ov) {
        // При старте или перезапуске миссии применяем атмосферу мгновенно
        scene.background = new THREE.Color(finalBg)
        scene.fog = finalFogDensity > 0 ? new THREE.FogExp2(finalBg, finalFogDensity) : null
        ambientLight.intensity = finalAmbient
        this.atmosphereTransitionSpeed = 0
      } else {
        // При срабатывании триггера setAtmosphere гарантируем наличие FogExp2 для плавного сгущения с 0
        if (!(scene.fog instanceof THREE.FogExp2)) {
          const startHex =
            scene.background instanceof THREE.Color ? scene.background.getHex() : presetBg
          scene.fog = new THREE.FogExp2(startHex, 0)
        }
        this.atmosphereTransitionSpeed = 1 / Math.max(0.05, ov.transitionSec)
      }

      // Сохраняем стартовые параметры сцены для плавного перехода дня в ночь (dayNightTransition)
      if (scene.background instanceof THREE.Color) {
        this.dayBgColor.copy(scene.background)
      }
      this.dayAmbientColor.copy(ambientLight.color)
      this.dayDirColor.copy(dirLight.color)
      this.daySunPos.copy(celestialGroup.position)
      this.baseAmbientIntensity = ambientLight.intensity
      this.baseDirIntensity = dirLight.intensity
      this.baseFogDensity = scene.fog instanceof THREE.FogExp2 ? scene.fog.density : 0

      if (this.ashSystem) {
        this.ashSystem.visible = Boolean(def?.ashEffect)
      }
      if (this.rainSystem) { this.rainSystem.visible = Boolean(def?.rainEffect) }
    })

    try {
      const rawDpr = window.devicePixelRatio || 1
      const cappedDpr = rawDpr > 2 ? 1.25 : Math.min(rawDpr, 1.5)

      const renderer = new THREE.WebGLRenderer({
        antialias: rawDpr < 1.5,
        powerPreference: 'default',
        stencil: false,
      })
      renderer.setSize(width, height)
      renderer.setPixelRatio(cappedDpr)
      container.innerHTML = ''
      container.appendChild(renderer.domElement)
      this.input.setPointerTarget(renderer.domElement)
      this.renderer = renderer

      const canvas = renderer.domElement
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        this.debugLog.log('WEBGL_LOST', 'WebGL context lost!')
      })
      canvas.addEventListener('webglcontextrestored', () => {
        this.hasLoggedRenderError = false
        this.debugLog.log('WEBGL_RESTORED', 'WebGL context restored')
      })

      const gl = renderer.getContext()
      this.debugLog.log('WEBGL_INIT', 'Renderer mounted', {
        w: width,
        h: height,
        dpr: cappedDpr,
        contextLost: gl.isContextLost(),
      })
    } catch (err) {
      const msg = (err as Error).message
      this.debugStatus.value = `ERROR: ${msg}`
      this.debugLog.log('WEBGL_ERR', msg || 'Failed to init WebGLRenderer')
      return
    }

    // Сохраняем для очистки в destroy()
    this.celestialDisposables = [discGeo, discMat, haloGeo, haloMat]

    // 4. Система падающего пепла (180 лёгких хлопьев вокруг камеры, zero-allocation)
    const ASH_COUNT = 180
    const ashPositions = new Float32Array(ASH_COUNT * 3)
    const ashSeeds = new Float32Array(ASH_COUNT * 2)
    for (let i = 0; ASH_COUNT > i; i++) {
      ashPositions[i * 3] = (Math.random() - 0.5) * 44
      ashPositions[i * 3 + 1] = Math.random() * 14
      ashPositions[i * 3 + 2] = (Math.random() - 0.5) * 44
      ashSeeds[i * 2] = Math.random() * Math.PI * 2 // фаза покачивания
      ashSeeds[i * 2 + 1] = 0.65 + Math.random() * 0.7 // индивидуальная скорость падения
    }

    const ashGeo = new THREE.BufferGeometry()
    ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPositions, 3))
    const ashMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.14,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })

    const ashPoints = new THREE.Points(ashGeo, ashMat)
    ashPoints.visible = false
    ashPoints.frustumCulled = false
    scene.add(ashPoints)

    this.ashSystem = ashPoints
    this.ashPositions = ashPositions
    this.ashSeeds = ashSeeds
    this.celestialDisposables.push(ashGeo, ashMat)

    const grid = new THREE.GridHelper(60, 30, 0x1e293b, 0x111827)
    grid.position.y = -0.09
    scene.add(grid)

    // 4Б. Система ночного дождя (320 полупрозрачных струй вокруг камеры, 1 draw call)
    const RAIN_COUNT = 320
    const rainPositions = new Float32Array(RAIN_COUNT * 6) // 2 вершины на каждую струю
    const rainSeeds = new Float32Array(RAIN_COUNT * 2) // [скорость, длина струи]
    for (let i = 0; RAIN_COUNT > i; i++) {
      const rx = (Math.random() - 0.5) * 46
      const ry = Math.random() * 16
      const rz = (Math.random() - 0.5) * 46
      const speedMult = 0.85 + Math.random() * 0.45
      const streakLen = 0.72 + Math.random() * 0.45

      rainSeeds[i * 2] = speedMult
      rainSeeds[i * 2 + 1] = streakLen

      const vIdx = i * 6
      rainPositions[vIdx] = rx
      rainPositions[vIdx + 1] = ry
      rainPositions[vIdx + 2] = rz
      rainPositions[vIdx + 3] = rx - 0.14
      rainPositions[vIdx + 4] = ry + streakLen
      rainPositions[vIdx + 5] = rz - 0.08
    }

    const rainGeo = new THREE.BufferGeometry()
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3))
    const rainMat = new THREE.LineBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })

    const rainLines = new THREE.LineSegments(rainGeo, rainMat)
    rainLines.visible = false
    rainLines.frustumCulled = false
    scene.add(rainLines)

    this.rainSystem = rainLines
    this.rainPositions = rainPositions
    this.rainSeeds = rainSeeds
    this.celestialDisposables.push(rainGeo, rainMat)

    // 0. Высокопроизводительный рендер всех снарядов за 1 draw call (InstancedMesh)
    const MAX_BULLETS = 256
    const bulletGeo = new THREE.SphereGeometry(0.16, 8, 8)
    const bulletMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
    const bulletInstanced = new THREE.InstancedMesh(bulletGeo, bulletMat, MAX_BULLETS)
    bulletInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    bulletInstanced.count = 0
    bulletInstanced.frustumCulled = false
    scene.add(bulletInstanced)

    const MAX_MORTARS = 16
    const mortarShellGeo = new THREE.ConeGeometry(0.16, 0.52, 8)
    const mortarShellMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
    const mortarZoneRingGeo = new THREE.RingGeometry(0.88, 1.0, 32)
    mortarZoneRingGeo.rotateX(-Math.PI / 2)
    const mortarZoneMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const mortarFillGeo = new THREE.CircleGeometry(1.0, 32)
    mortarFillGeo.rotateX(-Math.PI / 2)
    const mortarFillMat = new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })

    const mortarArcDotGeo = new THREE.SphereGeometry(0.065, 6, 6)
    const mortarArcDotsPerShell = 12
    const mortarArcInstanced = new THREE.InstancedMesh(
      mortarArcDotGeo,
      mortarShellMat,
      MAX_MORTARS * mortarArcDotsPerShell
    )
    mortarArcInstanced.frustumCulled = false
    mortarArcInstanced.count = 0
    scene.add(mortarArcInstanced)

    const mortarVisualPool = Array.from({ length: MAX_MORTARS }, () => {
      const shellMesh = new THREE.Mesh(mortarShellGeo, mortarShellMat)
      const outerRing = new THREE.Mesh(mortarZoneRingGeo, mortarZoneMat)
      const innerFill = new THREE.Mesh(mortarFillGeo, mortarFillMat)
      shellMesh.visible = false
      outerRing.visible = false
      innerFill.visible = false
      scene.add(shellMesh, outerRing, innerFill)
      return { shellMesh, outerRing, innerFill }
    })

    this.celestialDisposables.push(
      mortarShellGeo,
      mortarShellMat,
      mortarZoneRingGeo,
      mortarZoneMat,
      mortarFillGeo,
      mortarFillMat,
      mortarArcDotGeo
    )

    const dummyMatrix = new THREE.Matrix4()
    const tempColor = new THREE.Color()

    // 1. Реактивная отрисовка многозонного ландшафта и его внешнего периметра
    const borderGroup = new THREE.Group()
    scene.add(borderGroup)

    this.disposeBorderEffect = this.engine.effect(() => {
      const b = this.world.bounds.value
      const showBorder = b.showBorder ?? true
      const borderColor = b.borderColor ?? 0x38bdf8

      while (borderGroup.children.length > 0) {
        const child = borderGroup.children[0] as THREE.Mesh
        borderGroup.remove(child)
        child.geometry?.dispose()
        ;(child.material as THREE.Material)?.dispose()
      }

      const zones =
        b.walkableZones && b.walkableZones.length > 0
          ? b.walkableZones
          : [{ id: 'main', x: 0, z: 0, width: b.width, depth: b.depth }]

      const pointInZones = (px: number, pz: number): boolean => {
        for (const z of zones) {
          if (z.width * 0.5 >= Math.abs(px - z.x) && z.depth * 0.5 >= Math.abs(pz - z.z)) {
            return true
          }
        }
        return false
      }

      const wallH = 0.45
      const thickness = 0.14
      const step = 0.5
      const barMat = new THREE.MeshBasicMaterial({
        color: borderColor,
        transparent: true,
        opacity: 0.5,
      })

      for (const z of zones) {
        const elev = z.elevation ?? 0
        const plateHeight = elev > 0 ? Math.min(elev + 0.08, 0.45) : 0.08
        const plateGeo = new THREE.BoxGeometry(z.width, plateHeight, z.depth)
        const plateMat = new THREE.MeshLambertMaterial({ color: z.color ?? 0x131c2e })
        const plate = new THREE.Mesh(plateGeo, plateMat)
        plate.position.set(z.x, elev - plateHeight * 0.5, z.z)
        borderGroup.add(plate)

        if (!showBorder) continue

        const minX = z.x - z.width * 0.5
        const maxX = z.x + z.width * 0.5
        const minZ = z.z - z.depth * 0.5
        const maxZ = z.z + z.depth * 0.5

        for (let sx = minX + step * 0.5; maxX > sx; sx += step) {
          if (!pointInZones(sx, minZ - 0.15)) {
            const seg = new THREE.Mesh(new THREE.BoxGeometry(step, wallH, thickness), barMat)
            seg.position.set(sx, elev + wallH * 0.5, minZ)
            borderGroup.add(seg)
          }
          if (!pointInZones(sx, maxZ + 0.15)) {
            const seg = new THREE.Mesh(new THREE.BoxGeometry(step, wallH, thickness), barMat)
            seg.position.set(sx, elev + wallH * 0.5, maxZ)
            borderGroup.add(seg)
          }
        }

        for (let sz = minZ + step * 0.5; maxZ > sz; sz += step) {
          if (!pointInZones(minX - 0.15, sz)) {
            const seg = new THREE.Mesh(new THREE.BoxGeometry(thickness, wallH, step), barMat)
            seg.position.set(minX, elev + wallH * 0.5, sz)
            borderGroup.add(seg)
          }
          if (!pointInZones(maxX + 0.15, sz)) {
            const seg = new THREE.Mesh(new THREE.BoxGeometry(thickness, wallH, step), barMat)
            seg.position.set(maxX, elev + wallH * 0.5, sz)
            borderGroup.add(seg)
          }
        }
      }

      this.renderer?.render(scene, camera)
    })

    // 2. Автоматическая синхронизация 3D-объектов с сущностями мира
    this.syncEntitiesDispose = this.engine.effect(() => {
      const activeIds = new Set(this.world.entityIds.value)

      for (const [id, visual] of this.visuals.entries()) {
        if (!activeIds.has(id)) {
          visual.disposeBindings.forEach((fn) => fn())
          scene.remove(visual.root)
          this.visuals.delete(id)
        }
      }

      this.engine.untrack(() => {
        for (const id of activeIds) {
          if (this.visuals.has(id)) continue
          const entity = this.world.getEntity(id)
          if (!entity) continue
          if (entity.meta.hidden) continue

          const visual = this.createVisualForEntity(entity)
          visual.root.position.set(entity.pos.x, entity.pos.y, entity.pos.z)

          // Добавляем компактный прогресс-бар в белой рамке над игроком и каждым врагом
          if (entity.kind === 'player' || entity.kind === 'enemy') {
            const hpBar = createEntityHpBar(entity, this.engine, {
              width: entity.kind === 'player' ? 0.8 : 0.9,
              height: 0.11,
              yOffset: entity.kind === 'player' ? 1.85 : entity.size.y + 0.45,
            })
            visual.root.add(hpBar.group)
            visual.disposeBindings.push(hpBar.dispose)

            const avatarBadge = createBossAvatarSprite(entity, this.engine, {
              yOffset:
                typeof entity.meta.avatarYOffset === 'number'
                  ? entity.meta.avatarYOffset
                  : entity.size.y + 0.95,
              scale: typeof entity.meta.avatarScale === 'number' ? entity.meta.avatarScale : 0.95,
              borderColor:
                typeof entity.meta.avatarBorderColor === 'string'
                  ? entity.meta.avatarBorderColor
                  : '#f59e0b',
            })
            if (avatarBadge) {
              visual.root.add(avatarBadge.sprite)
              visual.disposeBindings.push(avatarBadge.dispose)
            }
          }

          if (entity.kind === 'enemy') {
            const hitFx = attachHitFeedback(visual.root, entity, this.engine)
            const baseOnFrame = visual.onFrame
            visual.onFrame = (dt, elapsed) => {
              baseOnFrame?.(dt, elapsed)
              hitFx.onFrame(dt)
            }
            visual.disposeBindings.push(hitFx.dispose)
          }

          scene.add(visual.root)
          this.visuals.set(id, visual)
        }
      })

      this.debugStatus.value = `OK (${width}×${height}px) | Visuals: ${this.visuals.size}`
      this.renderer?.render(scene, camera)
    })

    this.disposeWarmupEffect = this.engine.effect(() => {
      const pending = this.modelCache.pendingCount.value
      const scenario = this.scenarios.activeScenario.value
      if (!scenario || pending > 0 || !this.renderer || !this.scene || !this.camera) return

      this.engine.untrack(() => {
        const renderer = this.renderer!
        const activeScene = this.scene!
        const activeCamera = this.camera!
        this.isCompilingScene.value = true

        // Даём 1 микрозадачу, чтобы gltfModelPrefab добавил загруженные сцены в root
        queueMicrotask(() => {
          const warmup = async () => {
            try {
              if ('compileAsync' in renderer && typeof renderer.compileAsync === 'function') {
                await renderer.compileAsync(activeScene, activeCamera)
              } else {
                renderer.compile(activeScene, activeCamera)
              }
              renderer.render(activeScene, activeCamera)
            } finally {
              setTimeout(() => {
                this.isCompilingScene.value = false
              }, 140)
            }
          }
          void warmup()
        })
      })
    })

    // 3. Покадровое обновление координат, анимаций и камеры (60–120 FPS)
    this.unhookFrame = this.loop.onFrame((dt, elapsed) => {
      for (const [id, visual] of this.visuals.entries()) {
        const entity = this.world.getEntity(id)
        if (!entity) continue
        visual.root.position.x = entity.pos.x
        visual.root.position.y = entity.pos.y
        visual.root.position.z = entity.pos.z
        visual.onFrame?.(dt, elapsed)
      }

      const activeBullets = this.combat.getProjectiles()
      const visibleCount = Math.min(activeBullets.length, MAX_BULLETS)
      bulletInstanced.count = visibleCount

      const player = this.world.getEntity('player')
      const bulletBaseY = (player ? player.pos.y : 0) + 0.55
      for (let i = 0; visibleCount > i; i++) {
        const b = activeBullets[i]
        dummyMatrix.makeTranslation(b.x, bulletBaseY, b.z)
        bulletInstanced.setMatrixAt(i, dummyMatrix)
        tempColor.setHex(b.color)
        bulletInstanced.setColorAt(i, tempColor)
      }

      bulletInstanced.instanceMatrix.needsUpdate = true
      if (bulletInstanced.instanceColor) {
        bulletInstanced.instanceColor.needsUpdate = true
      }

      // - Mortars
      const activeMortars = this.combat.getMortarShells()
      const mortarCount = Math.min(activeMortars.length, MAX_MORTARS)
      let arcDotCursor = 0

      for (let i = 0; MAX_MORTARS > i; i++) {
        const vis = mortarVisualPool[i]
        if (i >= mortarCount) {
          vis.shellMesh.visible = false
          vis.outerRing.visible = false
          vis.innerFill.visible = false
          continue
        }

        const m = activeMortars[i]
        const progress = Math.min(1, m.elapsed / Math.max(0.1, m.duration))
        const startGroundY = this.world.getElevationAt(m.startX, m.startZ)
        const targetGroundY = this.world.getElevationAt(m.targetX, m.targetZ)
        const interpGroundY = startGroundY + (targetGroundY - startGroundY) * progress

        // 1. Позиция и наклон ракеты по касательной к параболе с учётом высоты поверхности
        vis.shellMesh.visible = true
        vis.shellMesh.position.set(m.x, interpGroundY + m.y, m.z)
        const nextT = Math.min(1, progress + 0.04)
        const nx = m.startX + (m.targetX - m.startX) * nextT
        const nz = m.startZ + (m.targetZ - m.startZ) * nextT
        const nextGroundY = startGroundY + (targetGroundY - startGroundY) * nextT
        const ny = nextGroundY + 1.4 * (1 - nextT) + 4 * m.peakHeight * nextT * (1 - nextT)
        vis.shellMesh.lookAt(nx, ny, nz)
        vis.shellMesh.rotateX(Math.PI / 2)

        // 2. Красный контур радиуса поражения и расширяющийся внутренний круг-таймер строго на высоте пола цели
        vis.outerRing.visible = true
        vis.outerRing.position.set(m.targetX, targetGroundY + 0.04, m.targetZ)
        vis.outerRing.scale.set(m.blastRadius, 1, m.blastRadius)

        vis.innerFill.visible = true
        vis.innerFill.position.set(m.targetX, targetGroundY + 0.032, m.targetZ)
        const fillRadius = Math.max(0.15, m.blastRadius * progress)
        vis.innerFill.scale.set(fillRadius, 1, fillRadius)

        // 3. Точки дуги траектории от текущей позиции мины до цели
        for (let step = 1; mortarArcDotsPerShell >= step; step++) {
          const st = progress + ((1 - progress) * step) / mortarArcDotsPerShell
          const ax = m.startX + (m.targetX - m.startX) * st
          const az = m.startZ + (m.targetZ - m.startZ) * st
          const stepGroundY = startGroundY + (targetGroundY - startGroundY) * st
          const ay = stepGroundY + 1.4 * (1 - st) + 4 * m.peakHeight * st * (1 - st)
          dummyMatrix.makeTranslation(ax, ay, az)
          mortarArcInstanced.setMatrixAt(arcDotCursor++, dummyMatrix)
        }
      }
      mortarArcInstanced.count = arcDotCursor
      mortarArcInstanced.instanceMatrix.needsUpdate = true
      // -

      const playerVisual = this.visuals.get('player')
      const isFps = this.input.cameraMode.value === 'fps'

      if (player) {
        // Плавно приближаем camBlend к 1 (FPS) или 0 (Top-Down) за ~0.35 сек
        const targetBlend = isFps ? 1 : 0
        const blendStep = Math.min(1, dt * 6.5)
        this.camBlend += (targetBlend - this.camBlend) * blendStep
        if (0.005 > Math.abs(targetBlend - this.camBlend)) {
          this.camBlend = targetBlend
        }

        // Показываем 3D-модель игрока, пока камера не подлетела вплотную к глазам
        const showThirdPersonPlayer = 0.88 > this.camBlend
        if (playerVisual) {
          playerVisual.root.visible =
            showThirdPersonPlayer && player.isAlive.value && player.isActive.value
        }
        if (this.viewmodel) {
          this.viewmodel.root.visible = this.camBlend >= 0.88 && player.isAlive.value
          if (this.viewmodel.root.visible) {
            this.viewmodel.onFrame(dt, elapsed)
          }
        }

        // 1. Вычисляем целевую позицию и поворот для вида сверху (Top-Down)
        const focus = this.scenarios.cameraFocus.value
        const rawCamHeight = this.scenarios.activeScenario.value?.topDownCameraHeight ?? 14
        const baseCamHeight = Math.max(8, Math.min(24, rawCamHeight))
        const camHeight = focus ? baseCamHeight * focus.heightScale : baseCamHeight
        const camZOffset = camHeight * 0.85

        const targetX = focus ? focus.x : player.pos.x
        const targetZ = focus ? focus.z : player.pos.z

        this.topDownPos.set(targetX, player.pos.y + camHeight, targetZ + camZOffset)
        this.topDownTarget.set(targetX, player.pos.y + 0.5, targetZ)
        this.topDownTarget.set(targetX, 0.5, targetZ)
        this.topDownLookMatrix.lookAt(this.topDownPos, this.topDownTarget, this.cameraUp)
        this.topDownQuat.setFromRotationMatrix(this.topDownLookMatrix)

        // 2. Вычисляем целевую позицию и поворот для вида от 1-го лица (FPS)
        let fpsX = player.pos.x
        const fpsY = player.pos.y + 1.45
        let fpsZ = player.pos.z
                if (focus && isFps) {
          const dx = focus.x - fpsX
          const dz = focus.z - fpsZ
          const distToFocus = Math.hypot(dx, dz)
          if (distToFocus > 0.25) {
            const dirX = dx / distToFocus
            const dirZ = dz / distToFocus
            const zones = this.world.bounds.value.walkableZones
            const isInsideWalkable = (px: number, pz: number) =>
              !zones ||
              zones.length === 0 ||
              zones.some(
                (z) =>
                  Math.max(0.2, z.width * 0.5 - 0.35) >= Math.abs(px - z.x) &&
                  Math.max(0.2, z.depth * 0.5 - 0.35) >= Math.abs(pz - z.z)
              )

            // Если на линии взгляда в упор (< 3.2 м) стоит высокое препятствие — смещаем камеру чуть вбок, не выходя за walkableZones
            for (const ent of this.world.getAllEntities()) {
              if (ent.id === 'player' || ent.collisionMode.value !== 'solid' || !ent.isActive.value) continue
              if (1.35 >= (ent.size.y || 0)) continue // Низкие стойки и столы не перекрывают взгляд стоящего человека
              const toEntX = ent.pos.x - fpsX
              const toEntZ = ent.pos.z - fpsZ
              const along = toEntX * dirX + toEntZ * dirZ
              if (along > 0.1 && 3.2 > along && distToFocus > along + 1.0) {
                const rotY = Number(ent.meta.rotY ?? 0)
                const cos = Math.abs(Math.cos(rotY))
                const sin = Math.abs(Math.sin(rotY))
                const effHalfX = (ent.size.x || 1) * 0.5 * cos + (ent.size.z || 1) * 0.5 * sin
                const effHalfZ = (ent.size.x || 1) * 0.5 * sin + (ent.size.z || 1) * 0.5 * cos
                const perpHalf = effHalfX * Math.abs(-dirZ) + effHalfZ * Math.abs(dirX)
                const perp = Math.abs(toEntX * -dirZ + toEntZ * dirX)
                const minClear = perpHalf + 0.45
                if (minClear > perp) {
                  const sideSign = toEntX * -dirZ + toEntZ * dirX >= 0 ? -1 : 1
                  const candX = fpsX + -dirZ * sideSign * (minClear - perp + 0.25)
                  const candZ = fpsZ + dirX * sideSign * (minClear - perp + 0.25)
                  if (isInsideWalkable(candX, candZ)) {
                    fpsX = candX
                    fpsZ = candZ
                  }
                  break
                }
              }
            }

            const desiredYaw = Math.atan2(-(focus.x - fpsX), -(focus.z - fpsZ))
            let diff = desiredYaw - this.input.yaw
            while (diff > Math.PI) diff -= Math.PI * 2
            while (-Math.PI > diff) diff += Math.PI * 2
            const realDt = Math.min(0.05, dt / Math.max(0.15, this.scenarios.timeScaleOverride.value))
            const speed = Math.max(0.4, focus.turnSpeed ?? 3.0)
            this.input.yaw += diff * Math.min(1, realDt * speed)
            this.input.pitch += (0 - this.input.pitch) * Math.min(1, realDt * speed)

          }
        }
        this.fpsEuler.set(this.input.pitch, this.input.yaw, 0, 'YXZ')
        this.fpsQuat.setFromEuler(this.fpsEuler)

        // 3. Смешиваем координаты и поворот с плавной S-кривой (smoothstep)
        const t = this.camBlend * this.camBlend * (3 - 2 * this.camBlend)
        if (t === 0) {
          const panLerp = focus ? Math.min(0.25, Math.max(0.02, (focus.turnSpeed ?? 3.0) * 0.02)) : 0.12
          camera.position.x += (this.topDownPos.x - camera.position.x) * panLerp
          camera.position.y += (this.topDownPos.y - camera.position.y) * panLerp
          camera.position.z += (this.topDownPos.z - camera.position.z) * panLerp
          camera.quaternion.copy(this.topDownQuat)
        } else if (t === 1) {
          camera.position.set(fpsX, fpsY, fpsZ)
          camera.quaternion.copy(this.fpsQuat)
        } else {
          camera.position.set(
            this.topDownPos.x + (fpsX - this.topDownPos.x) * t,
            this.topDownPos.y + (fpsY - this.topDownPos.y) * t,
            this.topDownPos.z + (fpsZ - this.topDownPos.z) * t
          )
          camera.quaternion.slerpQuaternions(this.topDownQuat, this.fpsQuat, t)
        }

        // Тряска в кадре
        if (this.shakeIntensity > 0.002) {
          camera.position.x += (Math.random() - 0.5) * this.shakeIntensity
          camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.7
          camera.position.z += (Math.random() - 0.5) * this.shakeIntensity
          this.shakeIntensity *= Math.exp(-7.5 * dt)
        }

        // 4. Анимация падающего пепла вокруг игрока
        if (this.ashSystem?.visible && this.ashPositions && this.ashSeeds) {
          const centerX = player ? player.pos.x : camera.position.x
          const centerZ = player ? player.pos.z : camera.position.z
          const posAttr = this.ashSystem.geometry.getAttribute('position') as THREE.BufferAttribute
          const count = this.ashSeeds.length / 2

          for (let i = 0; count > i; i++) {
            const idx = i * 3
            const phase = this.ashSeeds[i * 2]
            const speedMult = this.ashSeeds[i * 2 + 1]

            this.ashPositions[idx + 1] -= 1.35 * speedMult * dt
            this.ashPositions[idx] += Math.sin(elapsed * 1.4 + phase) * 0.65 * dt
            this.ashPositions[idx + 2] += Math.cos(elapsed * 1.1 + phase) * 0.65 * dt

            if (0.05 > this.ashPositions[idx + 1] || this.isUnderRoof(this.ashPositions[idx], this.ashPositions[idx + 2])) {
              this.ashPositions[idx + 1] = 13 + Math.random() * 2
              this.ashPositions[idx] = centerX + (Math.random() - 0.5) * 44
              this.ashPositions[idx + 2] = centerZ + (Math.random() - 0.5) * 44
            } else {
              const dx = this.ashPositions[idx] - centerX
              const dz = this.ashPositions[idx + 2] - centerZ
              if (Math.abs(dx) > 23) this.ashPositions[idx] = centerX - Math.sign(dx) * 22
              if (Math.abs(dz) > 23) this.ashPositions[idx + 2] = centerZ - Math.sign(dz) * 22
            }
          }
          posAttr.needsUpdate = true
        }

        // 4Б. Анимация падающих струй дождя вокруг игрока
        if (this.rainSystem?.visible && this.rainPositions && this.rainSeeds) {
          const centerX = player ? player.pos.x : camera.position.x
          const centerZ = player ? player.pos.z : camera.position.z
          const posAttr = this.rainSystem.geometry.getAttribute('position') as THREE.BufferAttribute
          const count = this.rainSeeds.length / 2
          const baseFallSpeed = 23.5
          const windX = -3.2
          const windZ = -1.8

          for (let i = 0; count > i; i++) {
            const vIdx = i * 6
            const speedMult = this.rainSeeds[i * 2]
            const streakLen = this.rainSeeds[i * 2 + 1]
            const fallStep = baseFallSpeed * speedMult * dt
            const driftX = windX * speedMult * dt
            const driftZ = windZ * speedMult * dt

            let x = this.rainPositions[vIdx] + driftX
            let y = this.rainPositions[vIdx + 1] - fallStep
            let z = this.rainPositions[vIdx + 2] + driftZ

            if (0.05 > y || this.isUnderRoof(x, z)) {
              y = 14.5 + Math.random() * 2.5
              x = centerX + (Math.random() - 0.5) * 46
              z = centerZ + (Math.random() - 0.5) * 46
            } else {
              const dx = x - centerX
              const dz = z - centerZ
              if (Math.abs(dx) > 24) x = centerX - Math.sign(dx) * 23
              if (Math.abs(dz) > 24) z = centerZ - Math.sign(dz) * 23
            }

            this.rainPositions[vIdx] = x
            this.rainPositions[vIdx + 1] = y
            this.rainPositions[vIdx + 2] = z
            this.rainPositions[vIdx + 3] = x - 0.14 * streakLen
            this.rainPositions[vIdx + 4] = y + streakLen
            this.rainPositions[vIdx + 5] = z - 0.08 * streakLen
          }
          posAttr.needsUpdate = true
        }

        // 5. Плавная смена дня на ночь по таймеру миссии (dayNightTransition)
        const dn = this.scenarios.activeScenario.value?.dayNightTransition
        if (dn) {
          const elapsedMission = this.scenarios.missionElapsedSec.value
          const rawProgress = (elapsedMission - dn.startSec) / Math.max(0.1, dn.durationSec)
          const k = Math.max(0, Math.min(1, rawProgress))
          const t = k * k * (3 - 2 * k)

          const targetFogHex = dn.nightFogColor ?? 0x090b10
          const targetFogDensity = dn.nightFogDensity ?? 0.032
          const targetNightMult = dn.nightAmbientIntensity ?? 0.35

          this.nightBgColor.setHex(targetFogHex)
          if (scene.background instanceof THREE.Color) {
            scene.background.lerpColors(this.dayBgColor, this.nightBgColor, t)
          }

          if (!(scene.fog instanceof THREE.FogExp2)) {
            scene.fog = new THREE.FogExp2(targetFogHex, 0)
          }
          scene.fog.color.lerpColors(this.dayBgColor, this.nightBgColor, t)
          scene.fog.density = this.baseFogDensity + (targetFogDensity - this.baseFogDensity) * t

          ambientLight.color.lerpColors(this.dayAmbientColor, this.nightAmbientColor, t)
          ambientLight.intensity =
            this.baseAmbientIntensity * (1 - t) + 1.05 * targetNightMult * t

          dirLight.color.lerpColors(this.dayDirColor, this.nightDirColor, t)
          dirLight.intensity = this.baseDirIntensity * (1 - t) + 1.4 * targetNightMult * t

          if (celestialGroup.visible) {
            celestialGroup.position.lerpVectors(this.daySunPos, this.nightMoonPos, t)
            celestialGroup.position.y = this.daySunPos.y * (1 - t) - 12 * t
            celestialGroup.lookAt(0, 8, 0)
          }
        }

        // 6. Плавная смена тумана и освещения по триггеру сценария (setAtmosphere)
        if (this.atmosphereTransitionSpeed > 0 && scene.fog instanceof THREE.FogExp2) {
          const alpha = Math.min(1, dt * this.atmosphereTransitionSpeed * 3.2)
          scene.fog.color.lerp(this.targetFogColor, alpha)
          scene.fog.density += (this.targetFogDensity - scene.fog.density) * alpha
          if (scene.background instanceof THREE.Color) {
            scene.background.copy(scene.fog.color)
          }
          ambientLight.intensity += (this.targetAmbientIntensity - ambientLight.intensity) * alpha

          if (
            0.0002 > Math.abs(this.targetFogDensity - scene.fog.density) &&
            0.005 > Math.abs(this.targetAmbientIntensity - ambientLight.intensity)
          ) {
            scene.fog.density = this.targetFogDensity
            scene.fog.color.copy(this.targetFogColor)
            if (scene.background instanceof THREE.Color) {
              scene.background.copy(this.targetFogColor)
            }
            ambientLight.intensity = this.targetAmbientIntensity
            this.atmosphereTransitionSpeed = 0
          }
        }
      }

      const now = performance.now()
      const isIdleScreen =
        this.menu.screenMode.value !== 'playing' ||
        this.loop.isPaused.value ||
        this.scenarios.isMissionCompleted.value ||
        this.scenarios.isTimeExpired.value

      // -- Обломки
      // Анимация разлёта обломков от взрыва объектов сценария
      for (let i = this.activeDebris.length - 1; i >= 0; i--) {
        const d = this.activeDebris[i]
        d.life += dt
        if (d.life >= d.maxLife) {
          scene.remove(d.mesh)
          d.mat.dispose()
          this.activeDebris.splice(i, 1)
          continue
        }
        d.vy -= 16 * dt // гравитация
        d.mesh.position.x += d.vx * dt
        d.mesh.position.y += d.vy * dt
        d.mesh.position.z += d.vz * dt
        if (0.08 > d.mesh.position.y) {
          d.mesh.position.y = 0.08
          d.vy = Math.abs(d.vy) * 0.42
          d.vx *= 0.75
          d.vz *= 0.75
        }
        d.mesh.rotation.x += d.rx * dt
        d.mesh.rotation.y += d.ry * dt
        d.mat.opacity = Math.max(0, 1 - d.life / d.maxLife)
      }
      // --

      const minInterval = isIdleScreen ? this.idleFrameIntervalMs : this.activeFrameIntervalMs
      if (minInterval - 1.5 > now - this.lastRenderAt) {
        return
      }
      this.lastRenderAt = now

      try {
        this.renderer?.render(scene, camera)
      } catch (err: unknown) {
        if (!this.hasLoggedRenderError) {
          this.hasLoggedRenderError = true
          const e = err as { name?: string; message?: string }
          this.debugLog.log('RENDER_ERR', e?.message || 'Render failed', {
            name: e?.name,
            camPos: {
              x: +camera.position.x.toFixed(2),
              y: +camera.position.y.toFixed(2),
              z: +camera.position.z.toFixed(2),
            },
          })
        }
      }

    })

    window.addEventListener('resize', this.onResize)
  }

  private readonly onResize = (): void => {
    if (!this.container || !this.camera || !this.renderer) return
    const w = this.container.clientWidth || window.innerWidth
    const h = this.container.clientHeight || window.innerHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
  }

  public destroy(): void {
    window.removeEventListener('resize', this.onResize)
    this.disposeWarmupEffect?.()
    this.disposeAtmosphereEffect?.()
    this.disposeExplosionEffect?.()
    for (const d of this.activeDebris) {
      this.scene?.remove(d.mesh)
      d.mat.dispose()
    }
    this.activeDebris.length = 0
    this.debrisGeo?.dispose()
    this.debrisGeo = null
    for (const item of this.celestialDisposables) {
      item.dispose()
    }
    this.celestialDisposables = []
    this.viewmodel?.dispose()
    this.viewmodel = null
    this.disposeBorderEffect?.()
    this.syncEntitiesDispose?.()
    this.unhookFrame?.()
    for (const visual of this.visuals.values()) {
      visual.disposeBindings.forEach((fn) => fn())
    }
    this.visuals.clear()
    this.renderer?.dispose()
    this.bulletGeo?.dispose()
    this.bulletMat?.dispose()
    this.bulletGeo = null
    this.bulletMat = null

    this.ashSystem = null
    this.ashPositions = null
    this.ashSeeds = null

    this.rainSystem = null
    this.rainPositions = null
    this.rainSeeds = null
  }

  public getPerfStats(): {
    geometries: number
    textures: number
    calls: number
    triangles: number
  } {
    if (!this.renderer) {
      return { geometries: 0, textures: 0, calls: 0, triangles: 0 }
    }
    return {
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    }
  }

  private isUnderRoof(x: number, z: number): boolean {
    const zones = this.world.bounds.value.walkableZones
    if (!zones || zones.length === 0) return false
    for (let i = 0; zones.length > i; i++) {
      const zone = zones[i]
      if (!zone.hasRoof) continue
      if (
        zone.width * 0.5 >= Math.abs(x - zone.x) &&
        zone.depth * 0.5 >= Math.abs(z - zone.z)
      ) {
        return true
      }
    }
    return false
  }

}
import fs from 'node:fs'
import path from 'node:path'
// import { performance } from 'node:perf_hooks'
import * as THREE from 'three'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import pkg from '../package.json'
// import { WorldService } from '../src/core/WorldService'
// import { LoopService } from '../src/core/LoopService'
// import { MenuService } from '../src/core/MenuService'
// import { SoundService } from '../src/core/SoundService'
// import { ScenarioService } from '../src/scenario/ScenarioService'
// import { ThreeRenderService } from '../src/render/ThreeRenderService'
// import { MISSION_8A } from '../src/scenarios/mission-8a'
import Module from 'node:module'
import { pathToFileURL } from 'node:url'

if (typeof (Module as unknown as { registerHooks?: unknown }).registerHooks === 'function') {
  ;(Module as unknown as { registerHooks: (hooks: { resolve: (specifier: string, context: unknown, nextResolve: (s: string, c: unknown) => unknown) => unknown }) => void }).registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === '@pravosleva/reactive-engine/router') {
        const target = path.resolve(process.cwd(), 'node_modules/@pravosleva/reactive-engine/dist/router/index.mjs')
        return { url: pathToFileURL(target).href, shortCircuit: true }
      }
      return nextResolve(specifier, context)
    },
  })
}
interface RenderBenchRecord {
  version: string
  timestamp: string
  dateFormatted: string
  nodeVersion: string
  appliedDpr: number
  antialiasEnabled: boolean
  activeRendersPerSec: number
  idleRendersPerSec: number
  activePixelLoadMPixSec: number
  idlePixelLoadMPixSec: number
}

const HISTORY_DIR = path.resolve(process.cwd(), 'benchmarks')
const HISTORY_FILE = path.join(HISTORY_DIR, 'render-history.json')

const SIM_WIDTH = 1920
const SIM_HEIGHT = 1080
const SIM_RAW_DPR = 2.0
const SIM_REFRESH_HZ = 144

let fakeNow = 1000
let rafCallback: ((t: number) => void) | null = null
let capturedPixelRatio = SIM_RAW_DPR
let capturedAntialias = true
let renderCallCount = 0

// Минимальный WebGL-контекст для инициализации оригинального THREE.WebGLRenderer в Node.js
const createGlMock = (antialiasFlag: boolean) =>
  new Proxy(
    {
      VERSION: 0x1f02,
      SHADING_LANGUAGE_VERSION: 0x8b8c,
      VENDOR: 0x1f00,
      RENDERER: 0x1f01,
      getContextAttributes: () => ({
        alpha: true,
        antialias: antialiasFlag,
        depth: true,
        stencil: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false,
        powerPreference: 'default',
      }),
      getExtension: () => ({}),
      getParameter: (param: number) => {
        if (param === 0x1f02) return 'WebGL 2.0 (OpenGL ES 3.0 Chromium)'
        if (param === 0x8b8c) return 'WebGL GLSL ES 3.00'
        if (param === 0x1f00) return 'MockVendor'
        if (param === 0x1f01) return 'MockGPU'
        return 16
      },
      getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
      createShader: () => ({}),
      getShaderParameter: () => true,
      createProgram: () => ({}),
      createBuffer: () => ({}),
      createTexture: () => ({}),
      createFramebuffer: () => ({}),
      checkFramebufferStatus: () => 36053,
      getProgramParameter: (_program: unknown, pname: number) => {
        // ACTIVE_UNIFORMS = 0x8B86, ACTIVE_ATTRIBUTES = 0x8B89
        if (pname === 0x8b86 || pname === 0x8b89) return 0
        return true
      },
      getActiveUniform: () => ({ name: 'uMock', type: 0x1406, size: 1 }),
      getActiveAttrib: () => ({ name: 'aMock', type: 0x1406, size: 1 }),
      POINTS: 0,
      LINES: 1,
      LINE_LOOP: 2,
      LINE_STRIP: 3,
      TRIANGLES: 4,
      TRIANGLE_STRIP: 5,
      TRIANGLE_FAN: 6,
    },
    {
      get(target, prop) {
        if (prop in target) return target[prop as keyof typeof target]
        return () => {}
      },
    }
  )

// Стабы браузерного окружения
;(globalThis as Record<string, unknown>).window = {
  devicePixelRatio: SIM_RAW_DPR,
  innerWidth: SIM_WIDTH,
  innerHeight: SIM_HEIGHT,
  navigator: {},
  matchMedia: () => ({ matches: false }),
  addEventListener: () => {},
  removeEventListener: () => {},
}

const createFakeElement = () => ({
  style: {},
  width: SIM_WIDTH,
  height: SIM_HEIGHT,
  getContext: (_type: string, attrs?: { antialias?: boolean }) => {
    if (attrs && typeof attrs.antialias === 'boolean') {
      capturedAntialias = attrs.antialias
    }
    return createGlMock(capturedAntialias)
  },
  addEventListener: () => {},
  removeEventListener: () => {},
  requestPointerLock: () => {},
})

;(globalThis as Record<string, unknown>).document = {
  createElement: createFakeElement,
  createElementNS: (_ns: string, _tag: string) => createFakeElement(),
  addEventListener: () => {},
  removeEventListener: () => {},
  pointerLockElement: null,
}

globalThis.performance = {
  ...globalThis.performance,
  now: () => fakeNow,
} as Performance

globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
  rafCallback = cb
  return 1
}) as typeof requestAnimationFrame

globalThis.cancelAnimationFrame = (() => {
  rafCallback = null
}) as typeof cancelAnimationFrame

function loadHistory(): RenderBenchRecord[] {
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'))
      return Array.isArray(parsed) ? parsed : []
    }
  } catch {
    // Игнорируем повреждённый JSON
  }
  return []
}

function saveHistory(records: RenderBenchRecord[]): void {
  fs.mkdirSync(HISTORY_DIR, { recursive: true })
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(records, null, 2), 'utf-8')
}

async function runRenderBenchmark() {
  const [
    { WorldService },
    { LoopService },
    { MenuService },
    { SoundService },
    { ScenarioService },
    { ThreeRenderService },
    { MISSION_8A },
  ] = await Promise.all([
    import('../src/engine/core/WorldService'),
    import('../src/engine/core/LoopService'),
    import('../src/engine/core/MenuService'),
    import('../src/engine/core/SoundService'),
    import('../src/engine/scenario/ScenarioService'),
    import('../src/engine/render/ThreeRenderService'),
    import('../src/game/scenarios/mission-8a'),
  ])
  const now = new Date()
  const dateFormatted = now.toLocaleString('ru-RU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  console.log(`=== GPU / Render Benchmark: reactive-3d-engine v${pkg.version} ===`)
  console.log(
    `Дата замера: ${dateFormatted} | Экран: ${SIM_WIDTH}x${SIM_HEIGHT}, DPR=${SIM_RAW_DPR}, ${SIM_REFRESH_HZ} Гц\n`
  )

  // Перехватываем setPixelRatio и render на прототипе оригинального WebGLRenderer
  const origSetPixelRatio = THREE.WebGLRenderer.prototype.setPixelRatio
  const origRender = THREE.WebGLRenderer.prototype.render

  THREE.WebGLRenderer.prototype.setPixelRatio = function (value: number) {
    capturedPixelRatio = value
    return origSetPixelRatio.call(this, value)
  }

  THREE.WebGLRenderer.prototype.render = function () {
    renderCallCount += 1
  }

  try {
    const engine = new ReactiveEngine()
    const world = engine.inject(WorldService)
    const loop = engine.inject(LoopService)
    const menu = engine.inject(MenuService)
    const sound = engine.inject(SoundService)
    const scenarios = engine.inject(ScenarioService)
    const renderService = engine.inject(ThreeRenderService)

    sound.isMuted.value = true

    const fakeContainer = {
      clientWidth: SIM_WIDTH,
      clientHeight: SIM_HEIGHT,
      innerHTML: '',
      appendChild: () => {},
      removeChild: () => {},
    } as unknown as HTMLElement

    renderService.mountCanvas(fakeContainer)

    // Перехватываем методы непосредственно на созданном экземпляре renderer
    const internalRenderer = (
      renderService as unknown as { renderer: THREE.WebGLRenderer | null }
    ).renderer

    if (internalRenderer) {
      capturedPixelRatio = internalRenderer.getPixelRatio()
      internalRenderer.render = () => {
        renderCallCount += 1
      }
    }

    if (renderService.debugStatus.value.startsWith('ERROR')) {
      console.error('Ошибка инициализации ThreeRenderService:', renderService.debugStatus.value)
      process.exit(1)
    }

    scenarios.loadScenario(MISSION_8A)
    loop.start()

    const stepMs = 1000 / SIM_REFRESH_HZ
    const simDurationSec = 5
    const totalTicks = Math.round(simDurationSec * SIM_REFRESH_HZ)

    // 1. Активный бой (playing)
    menu.screenMode.value = 'playing'
    loop.isPaused.value = false
    renderCallCount = 0

    for (let i = 0; totalTicks > i; i++) {
      fakeNow += stepMs
      rafCallback?.(fakeNow)
    }
    const activeRendersPerSec = Number((renderCallCount / simDurationSec).toFixed(1))

    // 2. Главное меню / пауза (menu)
    menu.screenMode.value = 'menu'
    renderCallCount = 0

    for (let i = 0; totalTicks > i; i++) {
      fakeNow += stepMs
      rafCallback?.(fakeNow)
    }
    const idleRendersPerSec = Number((renderCallCount / simDurationSec).toFixed(1))

    scenarios.stopScenario()
    world.clearWorld()
    loop.stop()
    renderService.destroy()

    const basePixels = SIM_WIDTH * SIM_HEIGHT
    const effectivePixelsPerFrame = basePixels * capturedPixelRatio * capturedPixelRatio
    const activePixelLoadMPixSec = Number(
      ((effectivePixelsPerFrame * activeRendersPerSec) / 1_000_000).toFixed(1)
    )
    const idlePixelLoadMPixSec = Number(
      ((effectivePixelsPerFrame * idleRendersPerSec) / 1_000_000).toFixed(1)
    )

    const record: RenderBenchRecord = {
      version: pkg.version,
      timestamp: now.toISOString(),
      dateFormatted,
      nodeVersion: process.version,
      appliedDpr: Number(capturedPixelRatio.toFixed(2)),
      antialiasEnabled: capturedAntialias,
      activeRendersPerSec,
      idleRendersPerSec,
      activePixelLoadMPixSec,
      idlePixelLoadMPixSec,
    }

    const history = loadHistory()
    history.push(record)
    saveHistory(history)

    console.log(
      `1. Применённый PixelRatio (DPR): ${record.appliedDpr} | MSAA antialias: ${record.antialiasEnabled}`
    )
    console.log(
      `2. Активный бой (playing):       ${record.activeRendersPerSec} FPS -> ${record.activePixelLoadMPixSec} MPix/сек`
    )
    console.log(
      `3. Главное меню / пауза (idle):  ${record.idleRendersPerSec} FPS -> ${record.idlePixelLoadMPixSec} MPix/сек\n`
    )

    const byVersion = new Map<string, RenderBenchRecord>()
    for (const item of history) {
      byVersion.set(item.version, item)
    }

        console.log('=== История GPU-нагрузки между версиями ===')
    const tableRows: Record<string, Record<string, string | number>> = {}
    for (const [ver, item] of byVersion.entries()) {
      tableRows[`v${ver}`] = {
        DPR: item.appliedDpr,
        MSAA: item.antialiasEnabled ? 'Да' : 'Нет',
        'Бой (FPS)': item.activeRendersPerSec,
        'Бой (MPix/с)': item.activePixelLoadMPixSec,
        'Меню (FPS)': item.idleRendersPerSec,
        'Меню (MPix/с)': item.idlePixelLoadMPixSec,
        'Дата замера': item.timestamp,
      }
    }
    console.table(tableRows)

    const prevRender = history.slice().reverse().find((r) => r.version !== record.version)
    const idleSavingPct =
      record.activePixelLoadMPixSec > 0
        ? Math.round((1 - record.idlePixelLoadMPixSec / record.activePixelLoadMPixSec) * 100)
        : 0

    console.log('\n=== Аналитические выводы (GPU & Троттлинг) ===')
    console.log(
      `• Режим боя: ${record.activeRendersPerSec} FPS (${record.activePixelLoadMPixSec} MPix/с при DPR=${record.appliedDpr}, MSAA=${record.antialiasEnabled ? 'вкл' : 'выкл'}).`
    )
    console.log(
      `✔ Экономия ресурса GPU в меню/паузе: снижение нагрузки на ${idleSavingPct}% (${record.idleRendersPerSec} FPS, ${record.idlePixelLoadMPixSec} MPix/с).`
    )

    if (record.activePixelLoadMPixSec > 550) {
      console.log(
        '⚠️ Высокий филлрейт (> 550 MPix/с) — на бюджетных мобильных GPU возможен нагрев или WEBGL_LOST.'
      )
    } else {
      console.log('✔ Филлрейт в безопасной зоне для мобильных GPU (< 550 MPix/с).')
    }

    if (prevRender) {
      const mpixDiff = record.activePixelLoadMPixSec - prevRender.activePixelLoadMPixSec
      const sign = mpixDiff >= 0 ? '+' : ''
      console.log(
        `• Динамика GPU vs v${prevRender.version}: ${sign}${mpixDiff.toFixed(1)} MPix/с в бою.`
      )
    }
  } finally {
    THREE.WebGLRenderer.prototype.setPixelRatio = origSetPixelRatio
    THREE.WebGLRenderer.prototype.render = origRender
  }

}

runRenderBenchmark().catch((err) => {
  console.error(err)
  process.exit(1)
})

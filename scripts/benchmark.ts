import fs from 'node:fs'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import pkg from '../package.json'
import { WorldService } from '../src/engine/core/WorldService'
import { InputService } from '../src/engine/core/InputService'
import { LoopService } from '../src/engine/core/LoopService'
import { CombatService } from '../src/engine/core/CombatService'
import { SoundService } from '../src/engine/core/SoundService'
import { ScenarioService } from '../src/engine/scenario/ScenarioService'
import { MISSION_0D } from '../src/game/scenarios/mission-0d'

interface BenchmarkRecord {
  version: string
  timestamp: string
  dateFormatted: string
  nodeVersion: string
  frames: {
    count: number
    avgMs: number
    p95Ms: number
    maxMs: number
    theoreticalFps: number
    heapDeltaMb: number
  }
  leakCheck: {
    cycles: number
    heapBeforeMb: number
    heapAfterMb: number
    deltaMb: number
    kbPerCycle: number
  }
}

const HISTORY_DIR = path.resolve(process.cwd(), 'benchmarks')
const HISTORY_FILE = path.join(HISTORY_DIR, 'history.json')

// Стабы для headless-режима
let fakeNow = 1000
let rafCallback: ((t: number) => void) | null = null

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

function bytesToMb(bytes: number): number {
  return Number((bytes / (1024 * 1024)).toFixed(3))
}

function forceGc(): void {
  if (typeof globalThis.gc === 'function') {
    globalThis.gc()
  }
}

function loadHistory(): BenchmarkRecord[] {
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const raw = fs.readFileSync(HISTORY_FILE, 'utf-8')
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    }
  } catch {
    // Если файл повреждён, начинаем новую историю
  }
  return []
}

function saveHistory(records: BenchmarkRecord[]): void {
  fs.mkdirSync(HISTORY_DIR, { recursive: true })
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(records, null, 2), 'utf-8')
}

function formatDiff(current: number, previous: number, unit: string): string {
  const diff = current - previous
  if (Math.abs(diff) < 0.0001) return `(= 0 ${unit})`
  const sign = diff > 0 ? '+' : ''
  return `(${sign}${diff.toFixed(4)} ${unit})`
}

function printAnalyticalSummary(history: BenchmarkRecord[], current: BenchmarkRecord): void {
  const prevOtherVersion = [...history]
    .reverse()
    .find((r) => r.version !== current.version)

  const frameBudgetMs = 16.67 // 60 FPS
  const budgetUsagePct = ((current.frames.avgMs / frameBudgetMs) * 100).toFixed(2)
  const safetyFactor = current.frames.avgMs > 0 ? Math.round(frameBudgetMs / current.frames.avgMs) : 9999

  console.log('\n=== Аналитические выводы (CPU & Memory) ===')

  // 1. Оценка CPU и запаса производительности
  if (0.05 >= current.frames.avgMs) {
    console.log(
      `✔ CPU / Симуляция боя: отлично (${current.frames.avgMs.toFixed(4)} мс, ~${current.frames.theoreticalFps} FPS) — занимает ${budgetUsagePct}% от бюджета 60 FPS (запас ×${safetyFactor}).`
    )
  } else if (0.5 >= current.frames.avgMs) {
    console.log(
      `⚠️ CPU / Симуляция боя: умеренная нагрузка (${current.frames.avgMs.toFixed(4)} мс, ~${current.frames.theoreticalFps} FPS) — занимает ${budgetUsagePct}% от бюджета 60 FPS.`
    )
  } else {
    console.log(
      `❌ CPU / Симуляция боя: высокая нагрузка (${current.frames.avgMs.toFixed(4)} мс) — проверьте циклы поиска пути и коллизий.`
    )
  }

  // 2. Сравнение с предыдущей версией
  if (prevOtherVersion) {
    const deltaMs = current.frames.avgMs - prevOtherVersion.frames.avgMs
    const sign = deltaMs >= 0 ? '+' : ''
    const verdict =
      Math.abs(deltaMs) < 0.005
        ? 'без значимых изменений'
        : deltaMs > 0
          ? 'небольшое замедление из-за новой логики'
          : 'ускорение по сравнению с прошлой версией'
    console.log(
      `• Динамика vs v${prevOtherVersion.version}: ${sign}${deltaMs.toFixed(4)} мс (${verdict}).`
    )
  }

  // 3. Оценка утечек памяти
  const leakKb = current.leakCheck.kbPerCycle
  if (0.15 >= leakKb) {
    console.log(
      `✔ Память / Очистка мира: утечек нет (${leakKb.toFixed(2)} KB / цикл за ${current.leakCheck.cycles} перезагрузок).`
    )
  } else if (1.0 >= leakKb) {
    console.log(
      `⚠️ Память / Очистка мира: незначительный рост кучи (${leakKb.toFixed(2)} KB / цикл) — проверьте dispose() у новых префабов.`
    )
  } else {
    console.log(
      `❌ Память / Очистка мира: обнаружена утечка (${leakKb.toFixed(2)} KB / цикл)!`
    )
  }
}

function printSummaries(history: BenchmarkRecord[], current: BenchmarkRecord): void {
  const sameVersionRuns = history.filter((r) => r.version === current.version)
  const prevSameVersion = sameVersionRuns.length > 1 ? sameVersionRuns[sameVersionRuns.length - 2] : null

  console.log(`=== Сводка по текущей версии v${current.version} (прогонов: ${sameVersionRuns.length}) ===`)

  if (prevSameVersion) {
    console.log(
      `   - Avg Frame: ${current.frames.avgMs.toFixed(4)} мс ${formatDiff(current.frames.avgMs, prevSameVersion.frames.avgMs, 'мс')}`
    )
    console.log(
      `   - P95 Frame: ${current.frames.p95Ms.toFixed(4)} мс ${formatDiff(current.frames.p95Ms, prevSameVersion.frames.p95Ms, 'мс')}`
    )
    console.log(
      `   - Leak/цикл: ${current.leakCheck.kbPerCycle.toFixed(2)} KB ${formatDiff(current.leakCheck.kbPerCycle, prevSameVersion.leakCheck.kbPerCycle, 'KB')}`
    )
  }

  const avgAcrossVersion =
    sameVersionRuns.reduce((sum, r) => sum + r.frames.avgMs, 0) / sameVersionRuns.length
  const p95AcrossVersion =
    sameVersionRuns.reduce((sum, r) => sum + r.frames.p95Ms, 0) / sameVersionRuns.length
  console.log(
    `   - Среднее по всем прогонам v${current.version}: avg = ${avgAcrossVersion.toFixed(4)} мс, p95 = ${p95AcrossVersion.toFixed(4)} мс\n`
  )

  // Группировка по всем версиям
  const byVersion = new Map<string, BenchmarkRecord[]>()
  for (const rec of history) {
    const list = byVersion.get(rec.version) ?? []
    list.push(rec)
    byVersion.set(rec.version, list)
  }

  console.log('=== История производительности между версиями ===')
  const tableRows: Record<string, Record<string, string | number>> = {}
  for (const [ver, runs] of byVersion.entries()) {
    const vAvg = runs.reduce((s, r) => s + r.frames.avgMs, 0) / runs.length
    const vP95 = runs.reduce((s, r) => s + r.frames.p95Ms, 0) / runs.length
    const vHeap = runs.reduce((s, r) => s + r.frames.heapDeltaMb, 0) / runs.length
    const vLeak = runs.reduce((s, r) => s + r.leakCheck.kbPerCycle, 0) / runs.length
    const lastDate = runs[runs.length - 1].dateFormatted

    tableRows[`v${ver}`] = {
      'Прогонов': runs.length,
      'Avg (мс)': Number(vAvg.toFixed(4)),
      'P95 (мс)': Number(vP95.toFixed(4)),
      'Heap 10k (MB)': Number(vHeap.toFixed(2)),
      'Leak (KB/цикл)': Number(vLeak.toFixed(2)),
      'Последний замер': lastDate,
    }
  }
  console.table(tableRows)

  printAnalyticalSummary(history, current)
}

async function runBenchmark() {
  const now = new Date()
  const dateFormatted = now.toLocaleString('ru-RU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  console.log(`=== Benchmark: reactive-3d-engine v${pkg.version} ===`)
  console.log(`Дата замера: ${dateFormatted} | Node: ${process.version}\n`)

  const engine = new ReactiveEngine()
  const world = engine.inject(WorldService)
  const input = engine.inject(InputService)
  const loop = engine.inject(LoopService)
  const sound = engine.inject(SoundService)
  const scenarios = engine.inject(ScenarioService)

  sound.isMuted.value = true
  engine.inject(CombatService)

  // 1. Стресс-тест 10 000 кадров
  scenarios.loadScenario(MISSION_0D)

  for (let i = 0; i < 60; i++) {
    world.spawn({
      id: `bench-enemy-${i}`,
      kind: 'enemy',
      prefab: i % 2 === 0 ? 'guard' : 'turret',
      position: { x: (i % 10) * 2 - 9, y: 0, z: Math.floor(i / 10) * 2 - 8 },
      hp: 1000,
      collisionMode: 'solid',
    })
  }

  input.cameraMode.value = 'fps'
  input.isMouseDown = true
  loop.start()

  for (let i = 0; i < 500; i++) {
    fakeNow += 16.67
    rafCallback?.(fakeNow)
  }

  const TOTAL_FRAMES = 10_000
  const frameTimes: number[] = new Array(TOTAL_FRAMES)

  forceGc()
  const memBeforeFrames = process.memoryUsage().heapUsed

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    input.yaw = (i * 0.02) % (Math.PI * 2)
    fakeNow += 16.67

    const t0 = performance.now()
    rafCallback?.(fakeNow)
    const t1 = performance.now()
    frameTimes[i] = t1 - t0
  }

  forceGc()
  const memAfterFrames = process.memoryUsage().heapUsed

  frameTimes.sort((a, b) => a - b)
  const sum = frameTimes.reduce((acc, v) => acc + v, 0)
  const avg = sum / TOTAL_FRAMES
  const p95 = frameTimes[Math.floor(TOTAL_FRAMES * 0.95)]
  const max = frameTimes[TOTAL_FRAMES - 1]
  const theoreticalFps = avg > 0 ? Math.round(1000 / avg) : 9999
  const heapDeltaFrames = bytesToMb(memAfterFrames - memBeforeFrames)

  console.log(`1. Симуляция ${TOTAL_FRAMES} кадров (65+ сущностей + пули):`)
  console.log(`   - Среднее время кадра (avg): ${avg.toFixed(4)} мс (~${theoreticalFps} FPS)`)
  console.log(`   - 95-й перцентиль (p95):     ${p95.toFixed(4)} мс`)
  console.log(`   - Максимум (max):            ${max.toFixed(4)} мс`)
  console.log(`   - Heap delta за 10k кадров:  ${heapDeltaFrames.toFixed(2)} MB\n`)

  // 2. Проверка утечек при перезапуске миссий
  const RELOAD_CYCLES = 500
  forceGc()
  const memBeforeReloads = process.memoryUsage().heapUsed

  for (let i = 0; i < RELOAD_CYCLES; i++) {
    scenarios.loadScenario(MISSION_0D)
    fakeNow += 16.67
    rafCallback?.(fakeNow)
  }

  scenarios.stopScenario()
  world.clearWorld()
  loop.stop()

  forceGc()
  const memAfterReloads = process.memoryUsage().heapUsed
  const leakDeltaBytes = memAfterReloads - memBeforeReloads
  const kbPerCycle = Number((leakDeltaBytes / RELOAD_CYCLES / 1024).toFixed(3))

  console.log(`2. Проверка утечек (${RELOAD_CYCLES} циклов loadScenario -> clearWorld):`)
  console.log(`   - Прирост Heap: ${bytesToMb(leakDeltaBytes).toFixed(2)} MB (${kbPerCycle.toFixed(2)} KB / цикл)\n`)

  // Сохранение в JSON и вывод сводок
  const record: BenchmarkRecord = {
    version: pkg.version,
    timestamp: now.toISOString(),
    dateFormatted,
    nodeVersion: process.version,
    frames: {
      count: TOTAL_FRAMES,
      avgMs: Number(avg.toFixed(4)),
      p95Ms: Number(p95.toFixed(4)),
      maxMs: Number(max.toFixed(4)),
      theoreticalFps,
      heapDeltaMb: heapDeltaFrames,
    },
    leakCheck: {
      cycles: RELOAD_CYCLES,
      heapBeforeMb: bytesToMb(memBeforeReloads),
      heapAfterMb: bytesToMb(memAfterReloads),
      deltaMb: bytesToMb(leakDeltaBytes),
      kbPerCycle,
    },
  }

  const history = loadHistory()
  history.push(record)
  saveHistory(history)

  console.log(`Результат сохранён в ${path.relative(process.cwd(), HISTORY_FILE)}\n`)
  printSummaries(history, record)
}

runBenchmark().catch((err) => {
  console.error(err)
  process.exit(1)
})

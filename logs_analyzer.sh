#!/usr/bin/env bash
set -euo pipefail

LOG_FILE="${1:-logs_analysis.txt}"

if [[ ! -f "$LOG_FILE" ]]; then
  echo "❌ Файл не найден: $LOG_FILE"
  echo "Использование: ./logs_analyzer.sh [путь_к_файлу_логов.txt]"
  exit 1
fi

node -e '
const fs = require("fs");
const file = process.argv[1];
const raw = fs.readFileSync(file, "utf8");
const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const GREEN = "\x1b[32m";
const CYAN = "\x1b[36m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const RESET = "\x1b[0m";

const entries = [];
const lineRe = /^\[\+([\d.]+)s\]\s+\[([A-Z_]+)\]\s+(.*?)(?:\s+\|\s+(\{.*\}))?$/;

for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(lineRe);
  if (!m) continue;
  let data = null;
  if (m[4]) {
    try { data = JSON.parse(m[4]); } catch {}
  }
  entries.push({
    lineNum: i + 1,
    t: parseFloat(m[1]),
    tag: m[2],
    msg: m[3],
    data,
    raw: lines[i],
  });
}

if (entries.length === 0) {
  console.log(`${YELLOW}⚠️  В файле ${file} не найдено строк формата [+0.000s] [TAG] ...${RESET}`);
  process.exit(0);
}

const anomalies = [];
const addAnomaly = (severity, entry, title, details) => {
  anomalies.push({ severity, entry, title, details });
};

let lastCompleteAt = null;
let lastCompleteMission = null;
let lastPlayStartAt = null;
let lastPlayDraftId = null;

for (let i = 0; i < entries.length; i++) {
  const e = entries[i];
  const prev = i > 0 ? entries[i - 1] : null;

  if (e.tag === "BOOT") {
    console.log(`${BOLD}${CYAN}=== Анализ лога: ${e.msg} (строк: ${entries.length}) ===${RESET}\n`);
  }

  if (e.tag === "SCREEN" && e.msg.includes("screenMode=playing, paused=false")) {
    lastPlayStartAt = e.t;
    lastPlayDraftId = e.data?.draftId ?? null;
  }

  if (e.tag === "SCREEN" && e.data?.pendingNext && lastPlayStartAt !== null && e.t - lastPlayStartAt < 2.0) {
    addAnomaly(
      "CRITICAL",
      e,
      `Ложный экран победы через ${(e.t - lastPlayStartAt).toFixed(3)}с после старта "${lastPlayDraftId}" -> pendingNext="${e.data.pendingNext}"!`,
      "Вероятно, isMissionCompleted от предыдущей миссии не был сброшен до переключения screenMode='playing'"
    );
  }

  // 1. Застревания врагов [STUCK]
  if (e.tag === "STUCK") {
    const d = e.data || {};
    const obs = (d.nearbyObstacles || []).map((o) => `${o.id} (dist=${o.dist}m)`).join(", ");
    addAnomaly(
      "HIGH",
      e,
      `Застревание врага: ${e.msg}`,
      `Миссия=${d.mission}, enemyPos=${JSON.stringify(d.enemyPos)}, playerPos=${JSON.stringify(d.playerPos)}, movedDist=${d.movedDist}m, препятствия=[${obs}]`
    );
  }

  // 1b. Преждевременная обрезка снарядов за границами bounds [BULLET_OOB]
  if (e.tag === "BULLET_OOB") {
    const d = e.data || {};
    addAnomaly(
      "HIGH",
      e,
      `Обрезка снаряда за границами арены: ${e.msg}`,
      `Миссия=${d.mission}, bulletPos=${JSON.stringify(d.bulletPos)}, bounds=${JSON.stringify(d.bounds)}`
    );
  }

  // 2. Ошибки аудио [AUDIO_ERR] или запуск музыки на паузе
  if (e.tag === "AUDIO_ERR") {
    addAnomaly("HIGH", e, `Ошибка воспроизведения аудио: ${e.msg}`, JSON.stringify(e.data));
  }
  if (e.tag === "AUDIO" && e.data?.paused === true) {
    addAnomaly(
      "WARN",
      e,
      `Фоновая музыка вызвана при paused=true (${e.data?.url})`,
      "На мобильных браузерах это может заблокировать звук из-за Autoplay Policy"
    );
  }

  // 3. Гонка побед: мгновенная победа (< 3.0 сек после старта уровня или после прошлой победы)
  if (e.tag === "COMPLETE" && e.data?.isMissionCompleted === true) {
    if (lastCompleteAt !== null && e.t - lastCompleteAt < 3.0) {
      addAnomaly(
        "CRITICAL",
        e,
        `Повторная/мгновенная победа через ${(e.t - lastCompleteAt).toFixed(3)}с!`,
        `Предыдущая победа: ${lastCompleteMission} (+${lastCompleteAt}s) -> текущая: ${e.data?.activeId} (+${e.t}s)`
      );
    }
    lastCompleteAt = e.t;
    lastCompleteMission = e.data?.activeId;
  }

  // 4. Залипание pendingNextMissionId во время активной игры (paused=false)
  if (e.tag === "SCREEN" && e.msg.includes("screenMode=playing, paused=false") && e.data?.pendingNext) {
    addAnomaly(
      "CRITICAL",
      e,
      `pendingNext не сброшен при активной игре (pendingNext="${e.data.pendingNext}")`,
      "Риск ложного экрана успеха поверх следующего уровня"
    );
  }

  // 5. Рассинхрон draftId и activeId во время активного боя (paused=false)
  if (
    e.tag === "SCREEN" &&
    e.msg.includes("screenMode=playing, paused=false") &&
    e.data?.activeId &&
    e.data?.draftId &&
    e.data.activeId !== e.data.draftId
  ) {
    const nextComplete = entries.slice(i + 1, i + 4).find((x) => x.tag === "COMPLETE");
    if (!nextComplete || nextComplete.t - e.t > 0.2) {
      addAnomaly(
        "WARN",
        e,
        `Рассинхрон draftId="${e.data.draftId}" и activeId="${e.data.activeId}" в бою`,
        "Возможен запуск не того уровня при рестарте"
      );
    }
  }

  // 6. Аномальный скачок времени между соседними событиями (> 120с без паузы)
  if (prev && e.t - prev.t > 120 && prev.msg.includes("paused=false")) {
    addAnomaly("INFO", e, `Долгая пауза/разрыв лога: +${(e.t - prev.t).toFixed(1)}с`, `После: ${prev.raw}`);
  }

  // 7. Ошибки рендера, WebGL и неперехваченные исключения JS
  if (["WEBGL_LOST", "WEBGL_ERR", "RENDER_ERR", "JS_ERR", "PROMISE_ERR"].includes(e.tag)) {
    addAnomaly("CRITICAL", e, `Сбой графики/JS [${e.tag}]: ${e.msg}`, JSON.stringify(e.data));
  }

  // 8. Гонка клавиши Escape и системного снятия PointerLock ([PTR_UNLOCK_PAUSE] + [ESC_KEY])
  if (e.tag === "ESC_KEY") {
    const msSinceUnlock = e.data?.msSincePointerUnlock;
    if (typeof msSinceUnlock === "number" && msSinceUnlock >= 0 && msSinceUnlock < 200) {
      addAnomaly(
        "WARN",
        e,
        `Двойное срабатывание Esc через ${msSinceUnlock}мс после PTR_UNLOCK_PAUSE`,
        `isPaused=${e.data?.isPaused}, isLocked=${e.data?.isLocked} — защита от дребезга должна подавить повторное переключение`
      );
    }
  }
}

// 1. Сводка проверок
const stuckCount = anomalies.filter((a) => a.entry.tag === "STUCK").length;
const audioErrCount = anomalies.filter((a) => a.entry.tag === "AUDIO_ERR" || a.entry.tag === "AUDIO").length;
const escRaceCount = anomalies.filter((a) => a.entry.tag === "ESC_KEY").length;
const flowErrCount = anomalies.filter((a) => a.severity === "CRITICAL").length;
const bulletOobCount = anomalies.filter((a) => a.entry.tag === "BULLET_OOB").length;

console.log(`${BOLD}Сводка проверок:${RESET}`);
console.log(`  • Критические гонки переходов / побед: ${flowErrCount > 0 ? RED + flowErrCount : GREEN + "0"}${RESET}`);
console.log(`  • Застревания ИИ ([STUCK]):            ${stuckCount > 0 ? YELLOW + stuckCount : GREEN + "0"}${RESET}`);
console.log(`  • Проблемы аудио ([AUDIO*]):           ${audioErrCount > 0 ? YELLOW + audioErrCount : GREEN + "0"}${RESET}`);
console.log(`  • Гонки Esc / PointerLock ([ESC_KEY]): ${escRaceCount > 0 ? YELLOW + escRaceCount : GREEN + "0"}${RESET}\n`);
console.log(`  • Обрезка пуль за bounds ([BULLET_OOB]): ${bulletOobCount > 0 ? YELLOW + bulletOobCount : GREEN + "0"}${RESET}`);

// 2. Детализация аномалий
if (anomalies.length === 0) {
  console.log(`${GREEN}${BOLD}✔ Аномалий не обнаружено! Все переходы, тайминги и ИИ отработали штатно.${RESET}`);
} else {
  console.log(`${BOLD}Найденные аномалии (${anomalies.length}):${RESET}`);
  for (const a of anomalies) {
    const color = a.severity === "CRITICAL" ? RED : a.severity === "HIGH" ? RED : YELLOW;
    console.log(`\n${color}[${a.severity}] Строка #${a.entry.lineNum} (+${a.entry.t.toFixed(3)}s): ${a.title}${RESET}`);
    console.log(`  ${DIM}${a.details}${RESET}`);
  }
}

// 3. Готовый шаблон для отправки на разбор — строго в самом конце
console.log(`\n${BOLD}${CYAN}=== Шаблон для передачи на разбор ===${RESET}`);
console.log(`${DIM}Скопируйте блок ниже и добавьте 1–2 предложения контекста:${RESET}\n`);
console.log("Контекст: <опишите здесь, что делали и что пошло не так, например: после победы в Миссии 7 нажал «К миссии 7b», но не заиграла музыка>");
if (anomalies.length > 0) {
  console.log("\nАвтоматически обнаруженные аномалии:");
  for (const a of anomalies) {
    console.log(`- [${a.severity}] (+${a.entry.t.toFixed(3)}s) ${a.title} | ${a.details}`);
  }
} else {
  console.log("\nАвтоматический парсер критических аномалий не нашёл — проверьте хронологию выше:");
}
' "$LOG_FILE"

#!/usr/bin/env bash
set -euo pipefail

# Настройка частей URL (можно передать ветку первым аргументом: ./generate-mission-prompt.sh master)
PROTO="https://"
HOST="raw.githubusercontent.com"
OWNER="pravosleva"
REPO="reactive-3d-engine"
REF_PREFIX="refs/heads"
BRANCH="${1:-exp}"

# EXAMPLE: https://raw.githubusercontent.com/pravosleva/reactive-3d-engine/refs/heads/master/docs/ENEMIES_SPEC.md

BASE_URL="${PROTO}${HOST}/${OWNER}/${REPO}/${REF_PREFIX}/${BRANCH}"

URL_CONTEXT="${BASE_URL}/docs/CONTEXT_HANDOFF.md"
URL_WEAPONS="${BASE_URL}/docs/WEAPONS_SPEC.md"
URL_ENEMIES="${BASE_URL}/docs/ENEMIES_SPEC.md"
URL_INTERACTABLES="${BASE_URL}/docs/INTERACTABLES_SPEC.md"
URL_DIRECTOR="${BASE_URL}/docs/SCENARIO_DIRECTOR_SPEC.md"
URL_SCENARIO_SERVICE="${BASE_URL}/src/engine/scenario/ScenarioService.ts"

OUT_DIR="docs"
OUT_FILE="${OUT_DIR}/NEW_MISSION_PROMPT.md"

mkdir -p "${OUT_DIR}"

cat <<EOF > "${OUT_FILE}"
Привет! Разрабатываем новую сюжетную миссию для 3D-экшена на нашем движке **Reactive 3D Engine**.

### Исходные спецификации и контекст архитектуры:
* **Контекст проекта и разделения \`src/engine/\` vs \`src/game/\`:** ${URL_CONTEXT}
* **Оружие и боеприпасы:** ${URL_WEAPONS}
* **Враги, турели, миномёты и боссы:** ${URL_ENEMIES}
* **Терминалы, таксофоны, двери и триггеры:** ${URL_INTERACTABLES}
* **Режиссура, геометрия \`walkableZones\` и правила тестов (\`MissionsIntegrity\`):** ${URL_DIRECTOR}
* **Типизация сценария (\`ScenarioDefinition\`):** ${URL_SCENARIO_SERVICE}

### Задача на этот чат:
Спроектируй и напиши код новой миссии **\`src/game/scenarios/<имя-файла>.ts\`** (поэтапно, чтобы код не обрезался):
* **ID миссии и связь с кампанией:** \`<id-текущей-миссии>\` -> \`nextMissionId: '<id-следующей-миссии>'\`
* **Сеттинг, атмосфера и сюжетная завязка:** <опишите локацию, погоду/время суток, цель героя и поворот сюжета>
* **Ключевые сцены и механики:** <например: звонок по таксофону, зачистка периметра, миномётный обстрел, финальная схватка с боссом>

### Требования к коду:
1. Строго соблюдай связность \`bounds.walkableZones\` (без щелей) и все правила \`MissionsIntegrity.test.ts\` (каждый \`targetId\` должен существовать или спавниться через \`spawnEntity\`).
2. Выдерживай баланс патронов и аптечек под суммарное HP врагов.
3. Все тексты (\`title\`, \`setObjective\`, \`showDialog\`, \`actionLabel\`, \`deniedMessage\`, экраны победы/поражения) оформляй двуязычно (\`{ ru: '...', en: '...' }\`).
4. Выводи код миссии поэтапно (шапка и \`entities\` -> секция \`rules\`), полностью и без сокращений.
EOF

echo "✅ Файл ${OUT_FILE} успешно создан (ветка: ${BRANCH})"

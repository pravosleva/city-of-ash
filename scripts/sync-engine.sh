#!/usr/bin/env bash
set -euo pipefail

# Использование: ./scripts/sync-engine.sh [UPSTREAM_BRANCH]
UPSTREAM_BRANCH="${1:-master}"

# Проверка 1: git-репозиторий
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Ошибка: текущая директория не является git-репозиторием."
  exit 1
fi

# Проверка 2: наличие remote upstream
if ! git remote get-url upstream >/dev/null 2>&1; then
  echo "Ошибка: remote 'upstream' не настроен."
  echo "Сначала выполните ./scripts/setup-repo.sh <URL_нового_репозитория>"
  exit 1
fi

# Проверка 3: чистое рабочее дерево перед слиянием
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Ошибка: в рабочем дереве есть незакоммиченные изменения."
  echo "Закоммитьте или спрячьте их (git stash) перед обновлением движка."
  exit 1
fi

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
echo "Загружаю обновления ядра из upstream/$UPSTREAM_BRANCH в ветку '$CURRENT_BRANCH'..."

# Явный refspec гарантирует создание refs/remotes/upstream/$UPSTREAM_BRANCH даже после --single-branch
git fetch upstream "+refs/heads/$UPSTREAM_BRANCH:refs/remotes/upstream/$UPSTREAM_BRANCH"

# Проверяем, есть ли вообще новые коммиты в upstream
NEW_COMMITS="$(git rev-list --count "HEAD..upstream/$UPSTREAM_BRANCH")"
if [[ "$NEW_COMMITS" -eq 0 ]]; then
  echo "Движок уже актуален: новых коммитов в upstream/$UPSTREAM_BRANCH нет."
  exit 0
fi

echo "Найдено новых коммитов в движке: $NEW_COMMITS"
git log --oneline "HEAD..upstream/$UPSTREAM_BRANCH"
echo ""

# Выполняем слияние без автоматического создания коммита, чтобы можно было проверить diff
if git merge --no-commit --no-ff "upstream/$UPSTREAM_BRANCH"; then
  echo ""
  echo "Изменения движка успешно подготовлены к слиянию (без конфликтов)."
  echo "Проверьте изменения (git status / git diff --cached) и завершите слияние:"
  echo "  git commit -m \"chore(engine): sync with upstream/$UPSTREAM_BRANCH\""
else
  echo ""
  echo "Внимание: возникли конфликты при слиянии (вероятно, в src/game/ или .env.example)."
  echo "Разрешите конфликты (для файлов игры оставляйте свою версию: git checkout --ours src/game/...),"
  echo "затем выполните: git add . && git commit"
  exit 1
fi

UPSTREAM_VER="$(git show "upstream/$UPSTREAM_BRANCH:package.json" | node -e "console.log(JSON.parse(require('fs').readFileSync(0, 'utf8')).version)")"
if [[ -n "$UPSTREAM_VER" && -f "src/engine/core/storageVersion.ts" ]]; then
  node -e '
    const fs = require("fs");
    const p = "src/engine/core/storageVersion.ts";
    const s = fs.readFileSync(p, "utf8").replace(/export const ENGINE_VERSION = .*/, `export const ENGINE_VERSION = '\''${process.argv[1]}'\''`);
    fs.writeFileSync(p, s, "utf8");
  ' "$UPSTREAM_VER"
  git add src/engine/core/storageVersion.ts
  echo "Версия ядра обновлена до v$UPSTREAM_VER"
fi
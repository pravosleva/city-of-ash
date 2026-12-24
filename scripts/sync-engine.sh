#!/usr/bin/env bash
set -euo pipefail

# Использование: ./scripts/sync-engine.sh [UPSTREAM_BRANCH]
UPSTREAM_BRANCH="${1:-master}"

# Пути, которые НИКОГДА не перезаписываются из оригинального движка
PROTECTED_PATHS=(
  "src/game"
  "README.md"
  ".env.example"
  ".env.development.local"
  ".env.production.local"
)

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

<<<<<<< HEAD
# Явный refspec гарантирует создание refs/remotes/upstream/$UPSTREAM_BRANCH даже после --single-branch
=======
# Явный refspec гарантирует создание refs/remotes/upstream/$UPSTREAM_BRANCH
>>>>>>> upstream/master
git fetch upstream "+refs/heads/$UPSTREAM_BRANCH:refs/remotes/upstream/$UPSTREAM_BRANCH"

# Проверяем, есть ли новые коммиты в upstream
NEW_COMMITS="$(git rev-list --count "HEAD..upstream/$UPSTREAM_BRANCH")"
if [[ "$NEW_COMMITS" -eq 0 ]]; then
  echo "Движок уже актуален: новых коммитов в upstream/$UPSTREAM_BRANCH нет."
  exit 0
fi

echo "Найдено новых коммитов в движке: $NEW_COMMITS"
git log --oneline "HEAD..upstream/$UPSTREAM_BRANCH"
echo ""

echo "Выполняю слияние с защитой файлов игры..."
set +e
git merge --no-commit --no-ff "upstream/$UPSTREAM_BRANCH"
set -e

# Восстанавливаем нашу версию для всех защищённых путей (даже если были конфликты)
for target in "${PROTECTED_PATHS[@]}"; do
  if git ls-files --error-unmatch "$target" >/dev/null 2>&1 || [[ -e "$target" ]]; then
    git checkout --ours -- "$target" 2>/dev/null || true
    git add -- "$target" 2>/dev/null || true
  fi
done

# Удаляем файлы из upstream внутри PROTECTED_PATHS, которых не было в нашей игре
for target in "${PROTECTED_PATHS[@]}"; do
  while IFS= read -r added_file; do
    [[ -z "$added_file" ]] && continue
    git rm -f -- "$added_file" >/dev/null 2>&1 || true
  done < <(git diff --cached --name-only --diff-filter=A -- "$target")
done

# Автоматически обновляем ENGINE_VERSION из upstream/package.json
UPSTREAM_VER="$(git show "upstream/$UPSTREAM_BRANCH:package.json" 2>/dev/null | node -e "try { console.log(JSON.parse(require('fs').readFileSync(0, 'utf8')).version || '') } catch {}" || true)"
if [[ -n "$UPSTREAM_VER" && -f "src/engine/core/storageVersion.ts" ]]; then
  node -e '
    const fs = require("fs");
    const p = "src/engine/core/storageVersion.ts";
    const s = fs.readFileSync(p, "utf8").replace(
      /export const ENGINE_VERSION = .*/,
      `export const ENGINE_VERSION = '\''${process.argv[1]}'\''`
    );
    fs.writeFileSync(p, s, "utf8");
  ' "$UPSTREAM_VER"
  git add src/engine/core/storageVersion.ts
  echo "Версия ядра обновлена до v$UPSTREAM_VER"
fi

# Проверяем, остались ли неразрешённые конфликты за пределами PROTECTED_PATHS
UNMERGED="$(git diff --name-only --diff-filter=U)"
if [[ -n "$UNMERGED" ]]; then
  echo ""
  echo "Внимание: остались конфликты в файлах ядра:"
  echo "$UNMERGED"
  echo "Разрешите их вручную, затем выполните: git add . && git commit"
  exit 1
fi

echo ""
echo "Изменения движка успешно подготовлены к слиянию (файлы игры сохранены)."
echo "Проверьте изменения (git status / git diff --cached) и завершите слияние:"
echo "  git commit -m \"chore(engine): sync with upstream/$UPSTREAM_BRANCH\""

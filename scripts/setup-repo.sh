#!/usr/bin/env bash
set -euo pipefail

# Использование: ./scripts/setup-repo.sh <NEW_ORIGIN_URL> [TARGET_BRANCH]
NEW_ORIGIN_URL="${1:-}"
TARGET_BRANCH="${2:-main}"
TEMPLATE_REPO_MARKER="reactive-3d-engine"

if [[ -z "$NEW_ORIGIN_URL" ]]; then
  echo "Ошибка: не указан URL нового репозитория."
  echo "Использование: $0 <git-url-нового-репозитория> [имя-ветки (по умолчанию: main)]"
  exit 1
fi

# Проверка 1: находимся ли мы внутри git-репозитория
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Ошибка: текущая директория не является git-репозиторием."
  exit 1
fi

# Проверка 2: не пытаемся ли привязать обратно к шаблону движка
if [[ "$NEW_ORIGIN_URL" == *"$TEMPLATE_REPO_MARKER"* ]]; then
  echo "Ошибка: указанный URL ($NEW_ORIGIN_URL) похож на исходный шаблон ($TEMPLATE_REPO_MARKER)."
  echo "Укажите URL вашего нового репозитория для игры."
  exit 1
fi

# Проверка 3: нет ли незакоммиченных изменений
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Внимание: в рабочем дереве есть незакоммиченные изменения."
  read -r -p "Продолжить настройку remote без коммита? [y/N]: " CONFIRM
  if [[ ! "$CONFIRM" =~ ^[Yy]$ ]]; then
    echo "Отменено. Сначала сделайте git add / git commit."
    exit 1
  fi
fi

# Проверка 4: состояние origin и upstream
CURRENT_ORIGIN="$(git remote get-url origin 2>/dev/null || true)"
CURRENT_UPSTREAM="$(git remote get-url upstream 2>/dev/null || true)"

if [[ -n "$CURRENT_UPSTREAM" ]]; then
  echo "Инфо: remote 'upstream' уже настроен ($CURRENT_UPSTREAM)."
  if [[ -n "$CURRENT_ORIGIN" ]]; then
    echo "Обновляю URL для 'origin' -> $NEW_ORIGIN_URL"
    git remote set-url origin "$NEW_ORIGIN_URL"
  else
    echo "Добавляю 'origin' -> $NEW_ORIGIN_URL"
    git remote add origin "$NEW_ORIGIN_URL"
  fi
else
  if [[ -n "$CURRENT_ORIGIN" ]]; then
    echo "Переименовываю старый 'origin' ($CURRENT_ORIGIN) в 'upstream'..."
    git remote rename origin upstream
  else
    echo "Ошибка: remote 'origin' не найден, нечего переименовывать в 'upstream'."
    exit 1
  fi
  echo "Добавляю новый 'origin' -> $NEW_ORIGIN_URL"
  git remote add origin "$NEW_ORIGIN_URL"
fi

# Блокируем случайный git push в шаблон движка
git remote set-url --push upstream no_push

# Переименовываем текущую ветку в TARGET_BRANCH (например, main)
CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$CURRENT_BRANCH" != "$TARGET_BRANCH" ]]; then
  echo "Переименовываю локальную ветку '$CURRENT_BRANCH' -> '$TARGET_BRANCH'..."
  git branch -M "$TARGET_BRANCH"
fi

echo ""
echo "=== Текущие remote-ссылки ==="
git remote -v
echo "============================="
echo ""

read -r -p "Выполнить первый push в 'origin/$TARGET_BRANCH'? [Y/n]: " DO_PUSH
if [[ -z "$DO_PUSH" || "$DO_PUSH" =~ ^[Yy]$ ]]; then
  git push -u origin "$TARGET_BRANCH"
  echo "Готово! Новый репозиторий привязан и запушен в origin/$TARGET_BRANCH."
else
  echo "Готово! Remote настроены. Когда будете готовы, выполните: git push -u origin $TARGET_BRANCH"
fi

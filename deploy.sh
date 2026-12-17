#!/bin/bash

# Останавливать выполнение скрипта при любой ошибке
set -e

DRY_RUN=false

for arg in "$@"; do
    if [ "$arg" == "--dry-run" ]; then
        DRY_RUN=true
        echo "=== DRY RUN MODE ENABLED ==="
    fi
done

# --- БЛОК АВТОПЕРЕКЛЮЧЕНИЯ ВЕРСИИ NODE.JS ---
NODE_REQ_VERSION="22.20.0"

if [ -f ".nvmrc" ]; then
    NODE_REQ_VERSION=$(cat .nvmrc | tr -d '[:space:]')
    echo "--> Detected Node.js version from .nvmrc: $NODE_REQ_VERSION"
else
    echo "--> .nvmrc not found, using default fallback version: $NODE_REQ_VERSION"
fi

echo "--> Setting up Node.js environment..."

if [ -d "$HOME/.local/share/fnm" ] || command -v fnm &> /dev/null; then
    echo "Using fnm to set Node.js version..."
    eval "$(fnm env --use-on-cd)"
    fnm use "$NODE_REQ_VERSION" || fnm install "$NODE_REQ_VERSION" && fnm use "$NODE_REQ_VERSION"
elif [ -s "$HOME/.nvm/nvm.sh" ]; then
    echo "Using nvm to set Node.js version..."
    export NVM_DIR="$HOME/.nvm"
    source "$NVM_DIR/nvm.sh"
    nvm use "$NODE_REQ_VERSION" || nvm install "$NODE_REQ_VERSION" && nvm use "$NODE_REQ_VERSION"
else
    echo "WARNING: Neither fnm nor nvm found. Using system Node.js."
fi

echo "Current Node.js version: $(node -v)"
# --------------------------------------------

# Загрузка переменных окружения
if [ ! -f ".env.production.local" ]; then
    echo "ERROR: .env.production.local not found!" >&2
    exit 1
fi

source ./_aux.read-env.sh
# Очищаем значения от случайных инлайн-комментариев (# ...) и пробелов
PROD_TARGET_PATH_BUILD_DIR=$(read_env PROD_TARGET_PATH_BUILD_DIR .env.production.local | sed 's/[[:space:]]*#.*$//' | xargs)
VITE_BASE_PATH_VALUE=$(read_env VITE_BASE_PATH .env.production.local | sed 's/[[:space:]]*#.*$//' | xargs)

if [ -z "$PROD_TARGET_PATH_BUILD_DIR" ]; then
    echo "ERROR: PROD_TARGET_PATH_BUILD_DIR is empty in .env.production.local!" >&2
    exit 1
fi

export VITE_BASE_PATH="${VITE_BASE_PATH_VALUE:-/reactive-3d-engine/}"

# Прогон тестов перед сборкой
echo '--> Running unit tests... 🧪'
yarn test

# Сборка production-бандла
echo "--> Building app with base='$VITE_BASE_PATH'... 🛠️"
yarn build

# Валидация сборки
if [ ! -d "dist" ] || [ -z "$(ls -A dist)" ]; then
    echo "ERROR: Build folder 'dist' is missing or empty! Deploy aborted." >&2
    exit 1
fi

# Извлекаем чистый путь на сервере (часть после ':', если указан user@host:/path)
REMOTE_DIR="${PROD_TARGET_PATH_BUILD_DIR#*:}"

print_deploy_troubleshooting() {
    echo "" >&2
    echo "==================================================================" >&2
    echo "❌ ОШИБКА ДЕПЛОЯ: не удалось записать файлы в целевую директорию!" >&2
    echo "   Цель: $PROD_TARGET_PATH_BUILD_DIR" >&2
    echo "------------------------------------------------------------------" >&2
    echo "Что нужно проверить и выполнить на сервере:" >&2
    echo "  1. Убедитесь, что в .env.production.local нет комментариев в строке с путём." >&2
    echo "  2. Создайте целевую директорию на сервере:" >&2
    echo "     mkdir -p \"$REMOTE_DIR\"" >&2
    echo "  3. Выдайте права на запись пользователю deployer (или вашему SSH-пользователю):" >&2
    echo "     sudo chown -R deployer:deployer \"$REMOTE_DIR\"" >&2
    echo "     sudo chmod -R 755 \"$REMOTE_DIR\"" >&2
    echo "  4. Проверьте SSH-доступ без пароля:" >&2
    echo "     ssh deployer@<host> \"ls -ld $REMOTE_DIR\"" >&2
    echo "==================================================================" >&2
}

# Деплой через rsync
if [ "$DRY_RUN" = true ]; then
    echo '-- [DRY-RUN] DEPLOY STARTED 🛫 (Simulation)'
    echo "Target: $PROD_TARGET_PATH_BUILD_DIR"
    rsync -a --dry-run --delete --itemize-changes dist/ "$PROD_TARGET_PATH_BUILD_DIR" | grep -v '^\.' || true
    echo '-- [DRY-RUN] DEPLOY COMPLETED 🛬 (Simulation)'
else
    echo '-- DEPLOY STARTED 🛫'
    echo "Target: $PROD_TARGET_PATH_BUILD_DIR"

    if [[ "$PROD_TARGET_PATH_BUILD_DIR" == *:* ]]; then
        # Удалённый сервер по SSH: автоматически создаём целевую папку перед rsync
        if ! rsync -av --delete --rsync-path="mkdir -p \"$REMOTE_DIR\" && rsync" dist/ "$PROD_TARGET_PATH_BUILD_DIR"; then
            print_deploy_troubleshooting
            exit 1
        fi
    else
        # Локальный путь на той же машине
        if ! (mkdir -p "$PROD_TARGET_PATH_BUILD_DIR" && rsync -av --delete dist/ "$PROD_TARGET_PATH_BUILD_DIR"); then
            print_deploy_troubleshooting
            exit 1
        fi
    fi

    echo '-- DEPLOY COMPLETED 🛬'
fi

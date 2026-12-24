# Чек-лист создания новой игры из шаблона

## 1. Создание репозитория
1. Нажмите **Use this template → Create a new repository** на GitHub.
2. Клонируйте репозиторий и установите зависимости:
   ```bash
   yarn install
   ```

## 2. Быстрая инициализация (автоматически или вручную)
* **Автоматически (рекомендуется):**
  ```bash
  yarn init:game
  ```
  Скрипт спросит названия игры (RU/EN), уникальный префикс `localStorage` и тему оформления по умолчанию, после чего обновит `package.json`, `.env.*` и `src/game/game.config.ts`.

* **Вручную:**
  1. В `.env.development.local` и `.env.production.local` задайте:
     - `VITE_GAME_TITLE_RU` / `VITE_GAME_TITLE_EN` — название игры на главной и во вкладке браузера;
     - `VITE_LS_PREFIX` — уникальный префикс ключей `localStorage` (чтобы сохранения не пересекались с другими играми);
     - `VITE_UI_THEMES` — список доступных тем оформления через запятую.
  2. В `src/game/game.config.ts` укажите `defaultTheme`, `credits` (титры) и при необходимости `victoryBannerUrl`.
  3. В `src/game/locale.overrides.ts` обновите описание игры в `about.overview.text`.

## 3. Контент и миссии (`src/game/`)
1. Добавьте JSON/TS-сценарии миссий в `src/game/scenarios/` и зарегистрируйте их в `src/game/scenarios/index.ts`.
2. При необходимости замените текстуры, превью миссий или звуки в `src/game/assets/`.

## 4. Проверка перед релизом
```bash
yarn test && yarn build
```

## 5. Как подтягивать обновления ядра (`src/engine/`)
```bash
git remote add upstream <URL_шаблона_движка>
git fetch upstream
git merge upstream/main
```

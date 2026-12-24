# City of Ash / Город пепла

Сюжетный 3D-шутер от первого и третьего лица в стилистике графического романа **Dark Noir / Sin City**, построенный на базе **Reactive 3D Engine**.

## Быстрый старт (локально)

1. Установите зависимости:
   ```bash
   yarn install
   ```
2. Запустите dev-сервер:
   ```bash
   yarn dev
   ```

---

## Привязка к новому репозиторию на GitHub

Исходный репозиторий движка уже переименован в `upstream` (с защитой от случайного `push`). Чтобы опубликовать вашу игру в новый репозиторий GitHub:

1. Создайте **новый пустой репозиторий** на GitHub (не добавляйте `README.md`, `.gitignore` или лицензию при создании).
2. Скопируйте SSH или HTTPS URL нового репозитория (например, `git@github.com:username/city-of-ash.git`).
3. Выполните в корне проекта:

   ```bash
   # Вариант А: через встроенный скрипт с проверками
   yarn repo:setup <URL_вашего_репозитория> main

   # Вариант Б: стандартными командами Git
   git remote add origin <URL_вашего_репозитория>
   git branch -M main
   git add -A
   git commit -m "chore: init noir project city-of-ash"
   git push -u origin main
   ```

---

## Настройка параметров игры

Все основные параметры можно изменить в любой момент в файлах `.env.development.local` и `.env.production.local`:

* `VITE_GAME_TITLE_RU` / `VITE_GAME_TITLE_EN` — название игры на стартовом экране и во вкладке браузера.
* `VITE_LS_PREFIX` — уникальный префикс ключей `localStorage` (изолирует сохранения от других игр).
* `VITE_DEFAULT_UI_THEME` — тема оформления по умолчанию (установлена `noir`).
* `VITE_UI_THEMES` — список доступных игроку тем оформления.

## Подтягивание обновлений ядра движка

Когда в базовом движке выходят обновления (`src/engine/`), заберите их командой:

```bash
yarn engine:sync master
```

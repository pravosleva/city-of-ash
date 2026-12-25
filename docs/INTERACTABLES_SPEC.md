# Справочник по интерактивным элементам, дверям и триггерам (Reactive 3D Engine)

Этот документ описывает, как в `ScenarioDefinition` настраивать терминалы, уличные таксофоны, невидимые зоны разговора с NPC, подбираемые квестовые предметы, запираемые ворота/шлюзы и телепорты (`LoopService.ts`, `main.tsx`, `terminalPrefab.ts`).

---

## 1. Как работает клавиша `[E]` (`LoopService` + `main.tsx`)

* **Радиус поиска:** по умолчанию `1.55 м` от игрока (можно переопределить через `meta.interactRadius: number`, например `2.2` для широких стоек).
* **Какие сущности интерактивны:**
  * `kind: 'door'` (пока `state !== 'open'` и `state !== 'hacked'`)
  * `kind: 'enemy'` (ближняя атака при подходе вплотную)
  * Любая сущность с `meta.interactable === true` (пока `state !== 'hacked'`).
* **Что происходит при нажатии `[E]` (`main.tsx`):**
  1. Если у объекта `kind === 'door'` и `meta.unbreakable === true` (запертые ворота/шлюз) — выводится сообщение `meta.deniedMessage` (или стандартное «Доступ запрещён!») и проигрывается звук отказа.
  2. Если у объекта `meta.hackable === true` (или `kind === 'door'` без `unbreakable`) — его `entity.state.value` переводится в **`'hacked'`**, а текст подсказки на экране берётся из `meta.actionLabel` (формат: `Нажмите [E] для ${actionLabel}`).
  3. Для повторного опроса того же персонажа/терминала (`once: false` в правиле) в конце цепочки действий необходимо сбросить состояние обратно: `{ type: 'setEntityState', targetId: '...', state: 'idle' }`.

---

## 2. Варианты интерактивных объектов (`entities` / `spawnEntity`)

### А. Стандартный компьютерный терминал (`prefab: 'terminal'`)
Используется для взлома систем, открытия шлюзов, активации консоли управления.

```ts
{
  id: 'control-terminal-1',
  kind: 'door',
  prefab: 'terminal',
  position: { x: 0, y: 0, z: 0 },
  size: { x: 1.2, y: 1.5, z: 1.2 },
  color: 0x38bdf8,
  collisionMode: 'solid',
  meta: {
    interactable: true,
    hackable: true,
    actionLabel: {
      ru: 'взлома терминала управления шлюзом',
      en: 'hack the gate control terminal',
    },
  },
}
```

### Б. Уличный таксофон (`prefab: 'terminal'` + `terminalStyle: 'payphone'`)
Встроенный в ядро стиль телефонной будки (`terminalPrefab.ts`). Поддерживает поворот `rotY`. Рекомендуется наводить на него камеру при старте или нахождении (`focusCamera`) и возвращать затемнение (`fadeScreen: 0`), чтобы игрок сразу видел точку связи.

```ts
{
  id: 'street-payphone-1',
  kind: 'door',
  prefab: 'terminal',
  position: { x: -8.5, y: 0, z: 26.8 },
  size: { x: 1.1, y: 2.3, z: 0.9 },
  color: 0x0284c7,
  collisionMode: 'solid',
  meta: {
    interactable: true,
    hackable: true,
    terminalStyle: 'payphone',
    rotY: 0, // Поворот будки (0, Math.PI / 2, Math.PI, -Math.PI / 2)
    actionLabel: {
      ru: 'звонка связному по таксофону',
      en: 'call contact on the payphone',
    },
  },
}
```

### В. Невидимая зона диалога / взаимодействия с NPC (`meta.hidden: true`)
Используется перед барной стойкой, дверью или визуальным NPC-персонажем, чтобы не рисовать лишний терминал, но дать игроку кнопку `[E]`.

```ts
{
  id: 'npc-talk-zone',
  kind: 'door',
  prefab: 'terminal',
  position: { x: 2.2, y: 0, z: -2.8 },
  size: { x: 2.2, y: 1.5, z: 1.5 },
  collisionMode: 'passable',
  meta: {
    hidden: true,
    interactable: true,
    hackable: true,
    interactRadius: 2.0,
    actionLabel: {
      ru: 'разговора с барменом',
      en: 'talk to the bartender',
    },
  },
}
```

### Г. Квестовый предмет / улика / чемодан, подбираемый по `[E]`
Использует `kind: 'door'` + `prefab: 'pickup'` (или кастомный префаб, например `'money-case'`) с `interactable: true, hackable: true`. После нажатия `[E]` в правиле вызывается `despawnEntity`, чтобы убрать предмет с земли.

```ts
{
  id: 'quest-clue-item',
  kind: 'door',
  prefab: 'pickup', // или 'money-case'
  position: { x: 0, y: 0, z: 0 },
  size: { x: 1.2, y: 1.2, z: 1.2 },
  color: 0xfbbf24,
  collisionMode: 'passable',
  meta: {
    pickupType: 'clue',
    interactable: true,
    hackable: true,
    actionLabel: {
      ru: 'осмотра зашифрованного носителя',
      en: 'inspect the encrypted drive',
    },
  },
}
```

---

## 3. Запираемые двери, ворота и шлюзы (`kind: 'door'`)

* **Запертая дверь с подсказкой при попытке открыть (`unbreakable: true`):**
  * Пока `state.value === 'idle'`, дверь имеет `collisionMode: 'solid'` и не пропускает ни игрока, ни врагов, ни пули.
  * При нажатии `[E]` у двери игрок видит `meta.deniedMessage`.
  * Открывается действием сценария `{ type: 'setEntityState', targetId: 'gate-id', state: 'open', soundUrl?: '...' }` — дверь плавно поднимается вверх, становится прозрачной и перестаёт блокировать проход и поиск пути (BFS).

```ts
{
  id: 'sector-gate-1',
  kind: 'door',
  position: { x: 0, y: 0, z: -8.0 },
  size: { x: 6.0, y: 3.0, z: 0.6 },
  hp: 99999,
  color: 0xd97706,
  collisionMode: 'solid',
  meta: {
    unbreakable: true,
    openSoundUrl: 'https://pravosleva.pro',
    deniedMessage: {
      ru: 'Шлюз заблокирован! Сначала активируйте терминал связи.',
      en: 'Gate locked! Activate the comm terminal first.',
    },
  },
}
```

---

## 4. Невидимые триггер-зоны (`kind: 'trigger'`) и телепорты

### А. Зона срабатывания события (`playerZone`)
Не блокирует движение (`collisionMode: 'passable'`). Когда игрок входит в радиус `Math.max(size.x, size.z) * 0.6`, сигнал `world.playerZone.value` принимает значение `meta.zoneName ?? id`.

```ts
{
  id: 'ambush-trigger-zone',
  kind: 'trigger',
  position: { x: 0, y: 0, z: -15 },
  size: { x: 10, y: 1, z: 6 },
  collisionMode: 'passable',
  meta: {
    hidden: true,
    zoneName: 'ambush-zone',
  },
}
```

### Б. Портал / Телепорт (`prefab: 'teleporter'`)
Мгновенно переносит игрока в точку `(targetX, targetZ)` с кулдауном `1.2 с` при наступании (`dist <= 1.15 м`).

```ts
{
  id: 'portal-1',
  kind: 'trigger',
  prefab: 'teleporter',
  position: { x: -10, y: 0, z: 0 },
  size: { x: 1.6, y: 2.2, z: 1.6 },
  color: 0x38bdf8,
  meta: {
    pickupType: 'teleporter',
    targetX: 10,
    targetZ: -12,
  },
}
```

# Справочник по врагам, турелям и боссам (Reactive 3D Engine)

Этот документ описывает все доступные архетипы противников, их ИИ-поведение (`CombatService.ts`), визуальные префабы (в ядре и в `src/game/prefabs/`) и готовые шаблоны `EntitySpec` для создания новых миссий.

---

## 1. Общие правила конфигурации врага (`EntitySpec`)

* **Базовые поля:** `kind: 'enemy'`, `id`, `prefab`, `position: { x, y: 0, z }`, `hp`, `maxHp` (опционально, по умолчанию = `hp`), `size`, `color`.
* **Ключевые `meta`-флаги ИИ (`CombatService.ts` и `WorldService.ts`):**
  * `chaseSpeed: number` — скорость преследования игрока (`0` для стационарных установок и турелей; `2.8–3.8` для стрелков; `4.5–6.8` для быстрых зверей/зомби).
  * `aggroRange: number` — радиус обнаружения игрока (по умолчанию `14` для преследования; при получении урона или при `isBoss: true` радиус становится бесконечным).
  * `noShoot: boolean` — отключает стрельбу (для врагов ближнего боя с аурой).
  * `noKnockback: boolean` — запрещает отбрасывание от попаданий пуль.
  * `stationary: boolean` — запрещает импульс отбрасывания для неподвижных объектов.
  * `isBoss: boolean` + `bossTitle: LocalizedString` — включает верхнюю полоску здоровья босса в HUD (`GameHud.tsx`) и критический урон `x1.35` при попадании в центральную зону.
  * `avatarUrl`, `avatarYOffset`, `avatarScale`, `avatarBorderColor` — плавающий спрайт-аватар над головой врага/босса (`createBossBadge.ts`).

---

## 2. Базовые враги ядра движка (`src/engine/render/prefabs/`)

Всегда доступны в любой игре-наследнике после `yarn engine:sync`.

### 1. `guard` — Тактический стрелок / Пехотинец
* **Визуал (`guardPrefab.ts`):** боец в бронежилете, тактическом шлеме со светящимся визором, штурмовой винтовкой с дульной вспышкой; при гибели — либо обильные брызги крови, либо отлёт шлема со скользящим кровавым следом.
* **Атака:** одиночный выстрел (`10 HP`, цвет `0xf43f5e`), дальность `11 м`, кулдаун `1.4 с`.
* **Шаблон:**
```ts
{
  id: 'guard-1',
  kind: 'enemy',
  prefab: 'guard',
  position: { x: 0, y: 0, z: 0 },
  hp: 90,
  size: { x: 0.9, y: 1.8, z: 0.9 },
  color: 0xf43f5e,
  collisionMode: 'solid',
  meta: { chaseSpeed: 3.1, aggroRange: 15 },
}
```

### 2. `turret` — Автоматическая спаренная турель
* **Визуал (`turretPrefab.ts`):** стационарная платформа на 3 опорах с поворотной башней, спаренными стволами, сигнальным маячком и красным лазерным целеуказателем при захвате игрока.
* **Атака:** одиночный выстрел (`10 HP`), дальность `11 м`, кулдаун `1.4 с`. Обязательно ставить `chaseSpeed: 0`.
* **Шаблон:**
```ts
{
  id: 'turret-1',
  kind: 'enemy',
  prefab: 'turret',
  position: { x: 0, y: 0, z: 0 },
  hp: 115,
  size: { x: 1.2, y: 1.5, z: 1.2 },
  color: 0xdc2626,
  collisionMode: 'solid',
  meta: { chaseSpeed: 0, aggroRange: 14 },
}
```

### 3. `mortar` — Стационарный миномёт / Ракетница
* **Визуал (`mortarPrefab.ts`):** тренога с поворотной платформой и наклонённым под `62°` стволом с откатом и вспышкой залпа.
* **Атака:** навесной выстрел миной по параболе с визуальной траекторией и красным кольцом зоны поражения на земле. Взрывается при приземлении с нанесением урона по площади (убывает от центра к краю).
* **Шаблон:**
```ts
{
  id: 'mortar-1',
  kind: 'enemy',
  prefab: 'mortar',
  position: { x: 0, y: 0, z: 0 },
  hp: 150,
  size: { x: 1.4, y: 1.5, z: 1.4 },
  color: 0xf97316,
  collisionMode: 'solid',
  meta: {
    chaseSpeed: 0,
    aggroRange: 30,
    minRange: 3.0,
    shootInterval: 2.9,
    flightSec: 1.65,
    peakHeight: 9.5,
    blastRadius: 2.6,
    projectileDamage: 32,
    leadFactor: 1.5,
  },
}
```

### 4. `hazard-bot` — Дроид-камикадзе / Генератор-излучатель
* **Визуал (`hazardBotPrefab.ts`):** компактный колёсно-гусеничный дроид с пульсирующим энергоядром.
* **Атака:** ближний контактный урон по ауре (`noShoot: true`, `auraRadius`, `auraDamage`, `auraInterval`). При `chaseSpeed > 0` быстро преследует игрока; при `chaseSpeed: 0, aggroRange: 0` работает как стационарный энергетический генератор.
* **Шаблон:**
```ts
{
  id: 'hazard-bot-1',
  kind: 'enemy',
  prefab: 'hazard-bot',
  position: { x: 0, y: 0, z: 0 },
  hp: 90,
  size: { x: 1.1, y: 1.3, z: 1.1 },
  color: 0xdc2626,
  collisionMode: 'solid',
  meta: {
    noShoot: true,
    chaseSpeed: 4.5,
    aggroRange: 16,
    auraRadius: 1.7,
    auraDamage: 14,
    auraInterval: 0.75,
  },
}
```

---

## 3. Тематические враги и боссы (`src/game/prefabs/`)

Доступны в основном репозитории (и могут быть перенесены/адаптированы в дочерних играх):

### Рядовые и элитные враги:
* **`zombie` (`zombiePrefab.ts`):** быстрый заражённый с вытянутыми руками; ближний бой (`noShoot: true`, `chaseSpeed: 5.2–5.8`, `collisionMode: 'passable'`, `auraRadius: 1.2`, `auraDamage: 14`).
* **`attack-dog` (`attackDogPrefab.ts`):** агрессивный сторожевой пёс; высокая скорость рывка (`noShoot: true`, `chaseSpeed: 6.2–6.8`, `collisionMode: 'passable'`, `auraRadius: 1.35`, `auraDamage: 14–16`).
* **`ash-nurse` (`ashNursePrefab.ts`):** безликая медсестра из Сайлент-Риджа; ближний бой с высокой аурой (`noShoot: true`, `chaseSpeed: 3.8–4.4`, `auraRadius: 1.5`, `auraDamage: 18`).
* **`red-cap` (`redCapPrefab.ts`):** головорез в ярко-красной кепке (`hp: 150`); стреляет одиночными очередями, хорошо сочетается с триггером спавна отлетающей головы `red-cap-head` при смерти.
* **`bartender-enemy` (`bartenderEnemyPrefab.ts`):** усатый бармен в белой рубашке и жилетке с револьвером (`hp: 175–200`, `chaseSpeed: 3.1`).
* **`train-passenger` (`trainPassengerPrefab.ts`):** мирный NPC/пассажир для детективных сцен (`noShoot: true`, `chaseSpeed: 0`).
* **`xen-alien` (`xenAlienPrefab.ts`) / `hl-enemy` (`halfLifeEnemyPrefab.ts`):** инопланетные существа (включая звуковую волну `sonicAttack: true` у Хаундая: `sonicTriggerDist: 3.1`, `sonicRadius: 3.7`, `sonicDamage: 22`).

### Боссы (`meta.isBoss: true`):
* **`juggernaut` (`juggernautPrefab.ts`):** тяжёлый бронированный штурмовик с реактором на груди и искрящейся бронёй. Стреляет веером из **3 снарядов** (`14 HP`, `15 м`, `1.65 с`) + контактная аура (`auraRadius: 3.0`, `auraDamage: 18–22`).
* **`sheriff-boss` (`sheriffBossPrefab.ts`):** Шериф-ренегат в кожаном плаще, ковбойской шляпе, с золотой звездой, сигарой и двуручным винчестером. Стреляет веером из **3 снарядов** + аура `3.0 м`.
* **`fire-boss` (`fireBossPrefab.ts`):** Огненный пиромант / демонический босс. Выпускает **широкий конус огня из 4 снарядов** (`12 HP`, `12.5 м`, `1.9 с`, `ttl = 0.65 с`).
* **`hydra-boss` (`hydraBossPrefab.ts`):** Многоголовый орбитальный/биомеханический босс (`18 м`, `1.55 с`). Выпускает **веер из 5 плазменных снарядов** по `15 HP` (`0xa855f7`).
* **`chimera-boss` (`chimeraBossPrefab.ts`) / `pyramid-warden` (`pyramidWardenPrefab.ts`):** уникальные сюжетные боссы (Палач с Пирамидой и Химера).

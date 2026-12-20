import type { ScenarioDefinition } from '../scenario/ScenarioService'

export const MISSION_9C: ScenarioDefinition = {
  id: 'black-mesa-resonance',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  isForDebugMode: true,
  title: '[PRIMARY=Миссия 9C: Комплекс «Чёрная Скала»][SECONDARY=Каскадный резонанс]',
  nextMissionId: 'orbital-zenith',
  unlockPlasma: true,
  topDownCameraHeight: 17,
  fogColor: 0x0f172a,
  fogDensity: 0.012,
  ambientLightIntensity: 1.05,
  initialObjective: 'Поговорите с Охранником поста и Доктором Кляйнером в Секторе-Ц ([E])',
  timeLimitSec: 420,
  ambientMusicUrl: 'https://pravosleva.ru',
  ambientMusicVolume: 0.2,
  victoryScreen: {
    title: 'Стартовая шахта заряжена!',
    message: 'Вы пережили Каскадный резонанс и прорвались сквозь зачистку HECU. Ракета-носитель «Зенит» выводит вас на орбиту!',
    continueLabel: 'К финальной Миссии 10 («Зенит-9») →',
    victorySoundUrl: 'https://pravosleva.pro',
  },
  defeatScreen: {
    title: '☢️ Аномалия поглотила Сектор-Ц',
    message: 'После начала Каскадного резонанса используйте плазмоган ([2]) против Вортигонтов и спецназа HECU.',
    retryLabel: '↻ Повторить эксперимент в Секторе-Ц',
  },
  bounds: {
    width: 76,
    depth: 96,
    showBorder: true,
    borderColor: 0xf59e0b,
    walkableZones: [
      // 1. Входной шлюз и пост охраны Сектора-Ц (z от +30 до +44)
      { id: 'sector-c-reception', x: 0, z: 37, width: 16, depth: 14, color: 0x1e293b },
      // 2. Главная лаборатория и пультовая (z от +10 до +30, 28 x 20 м)
      { id: 'anomalous-lab', x: 0, z: 20, width: 28, depth: 20, color: 0x111827 },
      // 3. Тестовая камера C-33 с Антимасс-спектрометром (z от -14 до +10, 26 x 24 м)
      { id: 'test-chamber-c33', x: 0, z: -2, width: 26, depth: 24, color: 0x18181b },
      // 4. Восточный шлюз вторжения спецназа HECU (x от +13 до +29, z от -8 до +4)
      { id: 'hecu-breach-corridor', x: 21, z: -2, width: 16, depth: 12, color: 0x1e293b },
      // 5. Туннель к пусковой шахте ракеты «Зенит» (z от -38 до -14, 18 x 24 м)
      { id: 'launch-silo-bay', x: 0, z: -26, width: 18, depth: 24, color: 0x0f172a },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 41 },
      hp: 100,
      color: 0xf97316, // Оранжевый защитный костюм HEV!
    },

    // === ГАЛОГЕНОВЫЕ ЛАМПЫ КОМПЛЕКСА (ПРИ РЕЗОНАНСЕ ВСЕ СТАНУТ ОРАНЖЕВЫМИ АВАРИЙНЫМИ) ===
    {
      id: 'bm-lamp-1',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: 0, y: 0, z: 36 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'halogen-lamp', flicker: false },
    },
    {
      id: 'bm-lamp-2',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: -7, y: 0, z: 20 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'halogen-lamp', flicker: false },
    },
    {
      id: 'bm-lamp-3',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: 7, y: 0, z: 20 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'halogen-lamp', flicker: true },
    },
    {
      id: 'bm-lamp-4',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: 0, y: 0, z: -2 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'halogen-lamp', flicker: false },
    },
    {
      id: 'bm-lamp-5',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: 0, y: 0, z: -24 },
      collisionMode: 'passable',
      meta: { noBulletDamage: true, propStyle: 'halogen-lamp', flicker: true },
    },

    // === СЕКТОР 1: ПОСТ ОХРАНЫ (БАРНИ) ===
    {
      id: 'bm-guard-visual',
      kind: 'prop',
      prefab: 'train-passenger',
      position: { x: -4.2, y: 0, z: 36 },
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0x0284c7,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, characterStyle: 'conductor' },
    },
    {
      id: 'bm-guard-talk',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -3.0, y: 0, z: 36 },
      size: { x: 1.6, y: 1.5, z: 2.0 },
      collisionMode: 'passable',
      meta: {
        hidden: true,
        interactable: true,
        hackable: true,
        actionLabel: 'разговора с Охранником поста Барни',
      },
    },

    // === СЕКТОР 2: ЛАБОРАТОРИЯ С МОНИТОРАМИ И УЧЁНЫМИ ===
    {
      id: 'bm-monitors-desk',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: -7.5, y: 0, z: 21 },
      size: { x: 3.6, y: 2.1, z: 1.1 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'monitor-bank', rotY: Math.PI / 2 },
    },
    {
      id: 'bm-scientist-1-visual',
      kind: 'prop',
      prefab: 'train-passenger',
      position: { x: -9.2, y: 0, z: 21 },
      size: { x: 0.9, y: 1.7, z: 0.9 },
      color: 0x0ea5e9,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, characterStyle: 'scientist' },
    },
    {
      id: 'bm-scientist-1-talk',
      kind: 'door',
      prefab: 'terminal',
      position: { x: -5.6, y: 0, z: 21 },
      size: { x: 1.8, y: 1.5, z: 2.2 },
      collisionMode: 'passable',
      meta: {
        hidden: true,
        interactable: true,
        hackable: true,
        actionLabel: 'разговора с Доктором Кляйнером',
      },
    },

    // === СЕКТОР 3: ТЕСТОВАЯ КАМЕРА C-33 И ПУЛЬТ АНТИМАСС-СПЕКТРОМЕТРА ===
    // Центральный кристалл-резонатор (hazard-bot в мирном режиме до запуска теста)
    {
      id: 'spectrometer-core-visual',
      kind: 'prop',
      prefab: 'lab-prop',
      position: { x: 0, y: 0, z: -2 },
      size: { x: 2.0, y: 3.0, z: 2.0 },
      color: 0xf59e0b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'bio-tank' },
    },
    // Пульт запуска эксперимента с Крио-ключом
    {
      id: 'spectrometer-console',
      kind: 'door',
      prefab: 'pickup',
      position: { x: 0, y: 0, z: 4.5 },
      size: { x: 1.3, y: 1.4, z: 1.3 },
      color: 0xf59e0b,
      collisionMode: 'passable',
      meta: {
        pickupType: 'key',
        interactable: true,
        hackable: true,
        actionLabel: 'вставки Крио-ключа в Антимасс-спектрометр',
      },
    },

    // === СЕКТОР 4: ГЕРМОШЛЮЗ К ПУСКОВОЙ ШАХТЕ РАКЕТЫ «ЗЕНИТ-9» ===
    {
      id: 'silo-blast-door',
      kind: 'door',
      position: { x: 0, y: 0, z: -14.2 },
      size: { x: 18, y: 3.6, z: 0.8 },
      hp: 99999,
      color: 0xf59e0b,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: 'Шлюз пусковой шахты заблокирован! Запустите Антимасс-спектрометр и отразите угрозу.',
      },
    },
    {
      id: 'silo-rocket-lift-zone',
      kind: 'trigger',
      position: { x: 0, y: 0, z: -34.0 },
      size: { x: 10, y: 0.2, z: 3.0 },
      color: 0x38bdf8,
      meta: { zoneName: 'zenith-launch-lift' },
    },

    // Припасы в комплексе
    {
      id: 'bm-medkit-1',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 10, y: 0, z: 22 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 65 },
    },
    {
      id: 'bm-plasma-1',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -10, y: 0, z: -6 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 18 },
    },
    {
      id: 'bm-medkit-2',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 10, y: 0, z: -6 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 65 },
    },
  ],
  rules: [
    // 1. Повторяемые диалоги с Барни и Доктором Кляйнером в мирной фазе
    {
      id: 'bm-guard-dialog',
      name: 'Реплика Охранника поста Барни',
      once: false,
      logic: 'AND',
      conditions: [
        { id: 'c-bmg', source: 'entity.state', targetId: 'bm-guard-talk', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-bmg-dlg',
          type: 'showDialog',
          speaker: 'Охранник Барни',
          text: 'Доктор Кляйнер ждёт тебя в лаборатории Сектора-Ц. Говорит, без твоего Крио-ключа не запустить реактор ракеты на орбиту.',
        },
        { id: 'a-bmg-wait', type: 'wait', ms: 3800 },
        { id: 'a-bmg-clear', type: 'clearDialog' },
        { id: 'a-bmg-reset', type: 'setEntityState', targetId: 'bm-guard-talk', state: 'idle' },
      ],
    },
    {
      id: 'bm-scientist-dialog',
      name: 'Брифинг Доктора Кляйнера',
      once: false,
      logic: 'AND',
      conditions: [
        { id: 'c-bms', source: 'entity.state', targetId: 'bm-scientist-1-talk', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-bms-obj',
          type: 'setObjective',
          text: 'Пройдите в Тестовую камеру C-33 и вставьте Крио-ключ в Антимасс-спектрометр ([E])',
        },
        {
          id: 'a-bms-dlg',
          type: 'showDialog',
          speaker: 'Доктор Кляйнер',
          text: 'Ах, вот и вы! Образец «Альфа-0» уже отправили на орбитальную станцию «Зенит-9». Вставьте Крио-ключ в пульт спектрометра в зале C-33, чтобы запитать пусковую шахту!',
        },
        { id: 'a-bms-wait', type: 'wait', ms: 4400 },
        { id: 'a-bms-clear', type: 'clearDialog' },
        { id: 'a-bms-reset', type: 'setEntityState', targetId: 'bm-scientist-1-talk', state: 'idle' },
      ],
    },

    // 2. КАСКАДНЫЙ РЕЗОНАНС: активация пульта спектрометра -> сирена, оранжевые лампы, пришельцы Зена и отряд HECU!
    {
      id: 'cascade-resonance-event',
      name: 'Каскадный резонанс в Секторе-Ц',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-res', source: 'entity.state', targetId: 'spectrometer-console', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        { id: 'a-res-hide-console', type: 'despawnEntity', targetId: 'spectrometer-console' },
{ id: 'a-res-hide-core', type: 'despawnEntity', targetId: 'spectrometer-core-visual' },
{
id: 'a-res-siren',
type: 'playSound',
soundUrl: 'https://pravosleva.pro',
},
{
id: 'a-res-music',
type: 'changeMusic',
musicUrl: 'https://pravosleva.ru',
volume: 0.36,
},
// Переводим все лампы комплекса в мигающий оранжевый аварийный режим!
{ id: 'a-bml-1', type: 'setEntityState', targetId: 'bm-lamp-1', state: 'alarm' },
{ id: 'a-bml-2', type: 'setEntityState', targetId: 'bm-lamp-2', state: 'alarm' },
{ id: 'a-bml-3', type: 'setEntityState', targetId: 'bm-lamp-3', state: 'alarm' },
{ id: 'a-bml-4', type: 'setEntityState', targetId: 'bm-lamp-4', state: 'alarm' },
{ id: 'a-bml-5', type: 'setEntityState', targetId: 'bm-lamp-5', state: 'alarm' },
// Телепортируются пришельцы Зена: 3 быстрых Хедкраба и 2 Вортигонта
{
id: 'a-spawn-hc-1',
type: 'spawnEntity',
spec: {
id: 'xen-headcrab-1',
kind: 'enemy',
prefab: 'xen-alien',
position: { x: -5, y: 0, z: -4 },
hp: 55,
size: { x: 0.8, y: 0.8, z: 0.8 },
collisionMode: 'passable',
meta: { alienType: 'headcrab', noShoot: true, chaseSpeed: 6.4, aggroRange: 30, auraRadius: 1.0, auraDamage: 12, auraInterval: 0.65 },
},
},
{
id: 'a-spawn-hc-2',
type: 'spawnEntity',
spec: {
id: 'xen-headcrab-2',
kind: 'enemy',
prefab: 'xen-alien',
position: { x: 5, y: 0, z: -4 },
hp: 55,
size: { x: 0.8, y: 0.8, z: 0.8 },
collisionMode: 'passable',
meta: { alienType: 'headcrab', noShoot: true, chaseSpeed: 6.4, aggroRange: 30, auraRadius: 1.0, auraDamage: 12, auraInterval: 0.65 },
},
},
{
id: 'a-spawn-hc-3',
type: 'spawnEntity',
spec: {
id: 'xen-headcrab-3',
kind: 'enemy',
prefab: 'xen-alien',
position: { x: 0, y: 0, z: -8 },
hp: 55,
size: { x: 0.8, y: 0.8, z: 0.8 },
collisionMode: 'passable',
meta: { alienType: 'headcrab', noShoot: true, chaseSpeed: 6.6, aggroRange: 30, auraRadius: 1.0, auraDamage: 12, auraInterval: 0.65 },
},
},
{
id: 'a-spawn-vort-1',
type: 'spawnEntity',
spec: {
id: 'xen-vortigaunt-1',
kind: 'enemy',
prefab: 'xen-alien',
position: { x: -7, y: 0, z: -9 },
hp: 130,
size: { x: 1.0, y: 1.8, z: 1.0 },
collisionMode: 'solid',
meta: { alienType: 'vortigaunt', chaseSpeed: 3.2, aggroRange: 28, auraRadius: 1.6, auraDamage: 15, auraInterval: 0.8 },
},
},
{
id: 'a-spawn-vort-2',
type: 'spawnEntity',
spec: {
id: 'xen-vortigaunt-2',
kind: 'enemy',
prefab: 'xen-alien',
position: { x: 7, y: 0, z: -9 },
hp: 130,
size: { x: 1.0, y: 1.8, z: 1.0 },
collisionMode: 'solid',
meta: { alienType: 'vortigaunt', chaseSpeed: 3.2, aggroRange: 28, auraRadius: 1.6, auraDamage: 15, auraInterval: 0.8 },
},
},
// Из восточного коридора заходит отряд зачистки HECU во главе с Командиром!
{
id: 'a-spawn-hecu-boss',
type: 'spawnEntity',
spec: {
id: 'boss-hecu-commander',
kind: 'enemy',
prefab: 'juggernaut',
position: { x: 22, y: 0, z: -2 },
hp: 340,
maxHp: 340,
size: { x: 1.4, y: 2.1, z: 1.4 },
color: 0x15803d,
collisionMode: 'solid',
meta: {
isBoss: true,
bossTitle: 'КОМАНДИР ЗАЧИСТКИ HECU',
chaseSpeed: 2.4,
aggroRange: 34,
auraRadius: 2.2,
auraDamage: 16,
auraInterval: 0.85,
},
},
},
{
id: 'a-spawn-hecu-1',
type: 'spawnEntity',
spec: {
id: 'hecu-marine-1',
kind: 'enemy',
prefab: 'guard',
position: { x: 18, y: 0, z: -5 },
hp: 95,
size: { x: 0.9, y: 1.7, z: 0.9 },
color: 0x166534,
collisionMode: 'solid',
},
},
{
id: 'a-spawn-hecu-2',
type: 'spawnEntity',
spec: {
id: 'hecu-marine-2',
kind: 'enemy',
prefab: 'guard',
position: { x: 18, y: 0, z: 1 },
hp: 95,
size: { x: 0.9, y: 1.7, z: 0.9 },
color: 0x166534,
collisionMode: 'solid',
},
},
{
id: 'a-res-obj',
type: 'setObjective',
text: 'КАСКАДНЫЙ РЕЗОНАНС! Уничтожьте пришельцев и отряд зачистки HECU, чтобы открыть пусковую шахту!',
},
{
id: 'a-res-dlg',
type: 'showDialog',
speaker: 'ТРЕВОГА СЕКТОРА-Ц',
text: 'Произошёл каскадный резонанс! Пространственный разлом открыт, а в сектор вошёл спецназ HECU с приказом ликвидировать всех свидетелей!',
},
{ id: 'a-res-wait', type: 'wait', ms: 4000 },
{ id: 'a-res-clear', type: 'clearDialog' },
],
},
// 3. Все угрозы зачищены -> открывается шлюз пусковой шахты ракеты «Зенит-9»!
{
id: 'silo-gate-opens-after-clear',
name: 'Открытие пусковой шахты «Зенит-9»',
once: true,
logic: 'AND',
conditions: [
{ id: 'c-hc1', source: 'entity.isAlive', targetId: 'xen-headcrab-1', operator: 'eq', value: false },
{ id: 'c-hc2', source: 'entity.isAlive', targetId: 'xen-headcrab-2', operator: 'eq', value: false },
{ id: 'c-hc3', source: 'entity.isAlive', targetId: 'xen-headcrab-3', operator: 'eq', value: false },
{ id: 'c-vt1', source: 'entity.isAlive', targetId: 'xen-vortigaunt-1', operator: 'eq', value: false },
{ id: 'c-vt2', source: 'entity.isAlive', targetId: 'xen-vortigaunt-2', operator: 'eq', value: false },
{ id: 'c-hb', source: 'entity.isAlive', targetId: 'boss-hecu-commander', operator: 'eq', value: false },
{ id: 'c-hm1', source: 'entity.isAlive', targetId: 'hecu-marine-1', operator: 'eq', value: false },
{ id: 'c-hm2', source: 'entity.isAlive', targetId: 'hecu-marine-2', operator: 'eq', value: false },
],
actions: [
{
id: 'a-open-silo',
type: 'setEntityState',
targetId: 'silo-blast-door',
state: 'open',
soundUrl: 'https://pravosleva.pro',
},
{
id: 'a-silo-obj',
type: 'setObjective',
text: 'Пусковая шахта открыта! Пройдите в лифт ракеты-носителя к орбитальной станции «Зенит-9»!',
},
{
id: 'a-silo-dlg',
type: 'showDialog',
speaker: 'Доктор Кляйнер (Интерком)',
text: 'Путь в стартовую шахту свободен! Садитесь в капсулу ракеты-носителя — на станции «Зенит-9» уже началось заражение образцом «Альфа-0»!',
},
{ id: 'a-silo-wait', type: 'wait', ms: 3800 },
{ id: 'a-silo-clear', type: 'clearDialog' },
],
},
// 4. Победа при входе в лифт стартовой шахты -> переход к Миссии 10 (Орбита)
{
id: 'black-mesa-victory',
name: 'Старт на орбитальную станцию «Зенит-9»',
once: true,
logic: 'AND',
conditions: [
{ id: 'c-silo-open', source: 'entity.state', targetId: 'silo-blast-door', operator: 'eq', value: 'open' },
{ id: 'c-silo-zone', source: 'playerZone', operator: 'eq', value: 'zenith-launch-lift' },
],
actions: [{ id: 'a-bm-win', type: 'completeMission' }],
},
],
}
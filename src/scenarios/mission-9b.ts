import type { ScenarioDefinition } from '../scenario/ScenarioService'

export const MISSION_9B: ScenarioDefinition = {
  id: 'silent-ridge',
  previewBannerUrl: 'https://pravosleva.pro/static/img/blog/reactive-engine.habr.721299f528d0fb2f883bfffc55288641.webp',
  title: {
    ru: '[PRIMARY=Миссия 9B: Пепельный городок Сайлент-Ридж]',
    en: '[PRIMARY=Mission 9B: Ashen Town of Silent Ridge]',
  },
  nextMissionId: 'orbital-zenith',
  unlockPlasma: true,
  topDownCameraHeight: 18,
  skyPreset: 'sunrise',
  fogColor: 0x94a3b8,
  fogDensity: 0.013,
  ambientLightIntensity: 1.15,
  ashEffect: true,
  dayNightTransition: {
    startSec: 18,
    durationSec: 45,
    nightFogColor: 0x090b10,
    nightFogDensity: 0.032,
    nightAmbientIntensity: 0.35,
  },
  initialObjective: {
    ru: 'Обыщите переулки за домами Сайлент-Ридж и найдите 3 предохранителя ([E])',
    en: 'Search the alleys behind the buildings of Silent Ridge and find 3 fuses ([E])',
  },
  timeLimitSec: 360,
  ambientMusicUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/triller/audio/triller-15-visualize-the-atmosphere-of-horror-movie-sound-effects.mp3',
  ambientMusicLoop: false,
  ambientMusicVolume: 0.16,
  victoryScreen: {
    title: {
      ru: 'Космодром запущен!',
      en: 'Spaceport Powered Up!',
    },
    message: {
      ru: 'Предохранители установлены, Палач с Пирамидой повержен. Челнок «Зенит-Шаттл» уносит вас на орбиту!',
      en: 'Fuses installed, Pyramid Executioner defeated. The Zenith-Shuttle carries you into orbit!',
    },
    continueLabel: {
      ru: 'К следующей миссии',
      en: 'Proceed to Next Mission',
    },
    victorySoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/triller/audio/triller-11.mp3',
    bannerUrl: 'https://habrastorage.org/r/w1560/webt/f1/lq/ka/f1lqkaveikdfqkb_rip_4vq4s_8.png',
    bannerLinkUrl: 'https://habr.com/ru/articles/1108938/',
  },
  defeatScreen: {
    title: {
      ru: 'Тьма поглотила Сайлент-Ридж',
      en: 'Darkness Consumed Silent Ridge',
    },
    message: {
      ru: 'Обыщите задворки за отелем, клиникой и складом. Когда звучит сирена, используйте плазмоган ([2]) против Медсестёр и держите дистанцию от Палача.',
      en: 'Search the backyards behind the hotel, clinic, and warehouse. When the siren sounds, use the Plasma Rifle ([2]) against the Nurses and keep your distance from the Executioner.',
    },
    retryLabel: {
      ru: '↻ Вернуться в пепельный город',
      en: '↻ Return to the Ashen Town',
    },
    defeatSoundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/load/audio/load-20.mp3',
  },
  bounds: {
    width: 88,
    depth: 72,
    showBorder: true,
    borderColor: 0x64748b,
    walkableZones: [
      // 1. Южный въезд от остановившегося поезда (z от 14 до 28)
      { id: 'ash-station-road', x: 0, z: 21, width: 18, depth: 14, color: 0x1e293b },
      // 2. Задний дворик за Отелем «Лейквью» (тайник Предохранителя №3)
      { id: 'hotel-backyard', x: -20, z: 22.5, width: 22, depth: 7, color: 0x18181b },
      // 3. Главная туманная улица городка (x от -38 до +34, z от 4 до 14)
      { id: 'silent-main-street', x: -2, z: 9, width: 72, depth: 10, color: 0x1e293b },
      // 4. Западный квартал и переулок ЗА Клиникой Алхемилла (тайник Предохранителя №1)
      { id: 'hospital-alley', x: -27, z: -4, width: 22, depth: 16, color: 0x18181b },
      // 5. Восточный квартал у заправки и переулок ЗА складом (тайник Предохранителя №2)
      { id: 'ash-gas-yard', x: 24, z: -6, width: 16, depth: 20, color: 0x18181b },
      // 6. Широкий центральный проспект и площадь космодрома (единое пространство X: -16..+16, Z: -25..+4)
      { id: 'central-ash-avenue', x: 0, z: -10.5, width: 32, depth: 29, color: 0x131c2e },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: 0, y: 0, z: 24 },
      hp: 100,
      color: 0x38bdf8,
    },

    // === ЗАБРОШЕННЫЕ ЗДАНИЯ ГОРОДКА САЙЛЕНТ-РИДЖ В ПЕПЛЕ ===
    {
      id: 'ash-hospital-building',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -29.5, y: 0, z: -3 },
      size: { x: 6.2, y: 5.5, z: 11.5 },
      color: 0x334155,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'western-building', signText: 'ALCHEMILLA CLINIC', rotY: Math.PI / 2 },
    },
    {
      id: 'ash-hotel-building',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -21.5, y: 0, z: 16.5 },
      size: { x: 7.2, y: 5.8, z: 4.6 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'western-building', signText: 'LAKEVIEW HOTEL', rotY: Math.PI },
    },
    {
      id: 'ash-police-building',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: 22.5, y: 0, z: 16.5 },
      size: { x: 6.8, y: 5.2, z: 4.6 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'western-building', signText: 'SILENT POLICE', rotY: Math.PI },
    },
    {
      id: 'ash-post-building',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -21, y: 0, z: -15 },
      size: { x: 6.4, y: 4.8, z: 4.5 },
      color: 0x334155,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'western-building', signText: 'ASH POST OFFICE', rotY: 0 },
    },
    {
      id: 'ash-cafe-building',
      kind: 'prop',
      prefab: 'city-prop',
      position: { x: 28.5, y: 0, z: -1 },
      size: { x: 5.4, y: 3.6, z: 3.6 },
      color: 0x475569,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'closed-cafe', rotY: -Math.PI / 2 },
    },
    {
      id: 'ash-barn-storage',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: 21.5, y: 0, z: -11.5 },
      size: { x: 6.8, y: 4.6, z: 5.2 },
      color: 0x3f2312,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'barn', rotY: 0 },
    },
    {
      id: 'ash-wrecked-car-1',
      kind: 'prop',
      prefab: 'city-prop',
      position: { x: -11, y: 0, z: 11 },
      size: { x: 1.8, y: 1.3, z: 3.4 },
      color: 0x475569,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'wrecked-car', rotY: 1.2, smoking: true },
    },
    {
      id: 'ash-wrecked-car-2',
      kind: 'prop',
      prefab: 'city-prop',
      position: { x: 11.5, y: 0, z: -6 },
      size: { x: 1.8, y: 1.3, z: 3.4 },
      color: 0x334155,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'wrecked-car', rotY: -0.8 },
    },
    {
      id: 'ash-lamp-1',
      kind: 'prop',
      prefab: 'streetlight',
      position: { x: -13, y: 0, z: 5 },
      color: 0x94a3b8,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, rotY: 0, flicker: true },
    },
    {
      id: 'ash-lamp-2',
      kind: 'prop',
      prefab: 'streetlight',
      position: { x: 13, y: 0, z: 5 },
      color: 0x94a3b8,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, rotY: Math.PI, flicker: true },
    },
    {
      id: 'ash-lamp-3',
      kind: 'prop',
      prefab: 'streetlight',
      position: { x: -13, y: 0, z: -12 },
      color: 0x94a3b8,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, rotY: 0, flicker: true },
    },
    {
      id: 'ash-lamp-4',
      kind: 'prop',
      prefab: 'streetlight',
      position: { x: 13, y: 0, z: -12 },
      color: 0x94a3b8,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, rotY: Math.PI, flicker: true },
    },

    // === 3 ПРЕДОХРАНИТЕЛЯ В УКРОМНЫХ ТАЙНИКАХ ЗА ЗДАНИЯМИ ===
    // Тайник №1: В переулке ЗА зданием Клиники Алхемилла
    {
      id: 'fuse-hospital',
      kind: 'door',
      prefab: 'pickup',
      position: { x: -35.5, y: 0, z: -3.0 },
      size: { x: 1.1, y: 1.1, z: 1.1 },
      color: 0xfbbf24,
      collisionMode: 'passable',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'извлечения Предохранителя №1 (в переулке за клиникой)',
          en: 'retrieve Fuse #1 (alley behind the clinic)',
        },
        pickupType: 'fuse',
      },
    },
    // Тайник №2: За старым деревянным складом на северо-востоке
    {
      id: 'fuse-gas-station',
      kind: 'door',
      prefab: 'pickup',
      position: { x: 28.5, y: 0, z: -14.2 },
      size: { x: 1.1, y: 1.1, z: 1.1 },
      color: 0xfbbf24,
      collisionMode: 'passable',
      meta: {
        interactable: true,
        hackable: true,
         actionLabel: {
          ru: 'извлечения Предохранителя №2 (за старым складом)',
          en: 'retrieve Fuse #2 (behind the old warehouse)',
        },
        pickupType: 'fuse',
      },
    },
    // Тайник №3: Во внутреннем дворике ЗА Отелем «Лейквью»
    {
      id: 'fuse-square',
      kind: 'door',
      prefab: 'pickup',
      position: { x: -28.0, y: 0, z: 22.8 },
      size: { x: 1.1, y: 1.1, z: 1.1 },
      color: 0xfbbf24,
      collisionMode: 'passable',
      meta: {
        interactable: true,
        hackable: true,
        actionLabel: {
          ru: 'извлечения Предохранителя №3 (на заднем дворе отеля)',
          en: 'retrieve Fuse #3 (in the hotel backyard)',
        },
        pickupType: 'fuse',
      },
    },

    // === ГЕРМОВОРОТА ГОРНОГО КОСМОДРОМА «ЗЕНИТ-ШАТТЛ» (X от -16 до +16) ===
    {
      id: 'cosmodrome-wall-left',
      kind: 'prop',
      position: { x: -10.5, y: 0, z: -22 },
      size: { x: 11, y: 3.4, z: 0.8 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'cosmodrome-gate',
      kind: 'door',
      position: { x: 0, y: 0, z: -22 },
      size: { x: 10, y: 3.4, z: 0.7 },
      hp: 99999,
      color: 0x64748b,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: {
          ru: 'Гермоворота космодрома обесточены! Соберите все 3 предохранителя за зданиями города.',
          en: 'Spaceport blast gates have no power! Collect all 3 fuses behind the town buildings.',
        },
      },
    },
    {
      id: 'cosmodrome-wall-right',
      kind: 'prop',
      position: { x: 10.5, y: 0, z: -22 },
      size: { x: 11, y: 3.4, z: 0.8 },
      color: 0x1e293b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true },
    },
    {
      id: 'shuttle-boarding-zone',
      kind: 'trigger',
      position: { x: 0, y: 0, z: -24.0 },
      size: { x: 9, y: 0.2, z: 2.2 },
      color: 0x38bdf8,
      meta: { zoneName: 'cosmodrome-shuttle' },
    },

    // Припасы в переулках
    {
      id: 'ash-medkit-1',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: -18, y: 0, z: 1 },
      size: { x: 1, y: 1, z: 1 },
      color: 0x10b981,
      meta: { pickupType: 'medkit', healAmount: 55 },
    },
    {
      id: 'ash-plasma-1',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 18, y: 0, z: 1 },
      size: { x: 1, y: 1, z: 1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 16 },
    },
  ],
  rules: [
    // 1. Вступление (стартует только когда игрок начал движение, чтобы сирена не тикала на стартовом экране)
    {
      id: 'ash-town-intro',
      name: 'Вход в пепельный городок Сайлент-Ридж',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-ash-alive', source: 'entity.isAlive', targetId: 'player', operator: 'eq', value: true },
{ id: 'c-ash-started', source: 'entity.state', targetId: 'player', operator: 'eq', value: 'run' },
],
actions: [
{
id: 'a-ash-dlg1',
type: 'showDialog',
speaker: {
            ru: 'Навигатор',
            en: 'Navigator',
          },
          text: {
            ru: 'Поезд встал у заброшенного городка Сайлент-Ридж. Обыщите переулки за домами и найдите 3 предохранителя до наступления темноты!',
            en: 'The train stopped outside the abandoned town of Silent Ridge. Search the alleys behind the buildings and find 3 fuses before nightfall!',
          },
},
{ id: 'a-ash-wait1', type: 'wait', ms: 4600 },
{ id: 'a-ash-clear1', type: 'clearDialog' },
// За 10 секунд до полной темноты запускаем сирену через changeMusic (чтобы она останавливалась в конце игры)
{ id: 'a-ash-wait-siren', type: 'wait', ms: 38000 },
{
id: 'a-ash-siren-music',
type: 'changeMusic',
musicUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/triller/audio/triller-16-siren-sound-for-horror-movie-no-fx.mp3',
loop: false,
volume: 0.2,
},
// Через 10 секунд опускается полная тьма -> появляются Безликие Медсёстры!
{ id: 'a-ash-wait-night', type: 'wait', ms: 10000 },
{
id: 'a-spawn-nurse-1',
type: 'spawnEntity',
spec: {
id: 'ash-nurse-1',
kind: 'enemy',
prefab: 'ash-nurse',
position: { x: -20, y: 0, z: -2 },
hp: 95,
size: { x: 0.85, y: 1.75, z: 0.85 },
collisionMode: 'passable',
meta: { noShoot: true, chaseSpeed: 5.4, aggroRange: 26, auraRadius: 1.3, auraDamage: 15, auraInterval: 0.7 },
},
},
{
id: 'a-spawn-nurse-2',
type: 'spawnEntity',
spec: {
id: 'ash-nurse-2',
kind: 'enemy',
prefab: 'ash-nurse',
position: { x: 20, y: 0, z: -2 },
hp: 95,
size: { x: 0.85, y: 1.75, z: 0.85 },
collisionMode: 'passable',
meta: { noShoot: true, chaseSpeed: 5.4, aggroRange: 26, auraRadius: 1.3, auraDamage: 15, auraInterval: 0.7 },
},
},
{
id: 'a-spawn-nurse-3',
type: 'spawnEntity',
spec: {
id: 'ash-nurse-3',
kind: 'enemy',
prefab: 'ash-nurse',
position: { x: 0, y: 0, z: -8 },
hp: 100,
size: { x: 0.85, y: 1.75, z: 0.85 },
collisionMode: 'passable',
meta: { noShoot: true, chaseSpeed: 5.6, aggroRange: 28, auraRadius: 1.3, auraDamage: 16, auraInterval: 0.7 },
},
},
{
id: 'a-night-siren-dlg',
type: 'showDialog',
speaker: {
            ru: 'ТРЕВОГА',
            en: 'ALERT',
          },
          text: {
            ru: 'На город опустилась тьма! В тумане зашевелились силуэты — быстрее соберите предохранители!',
            en: 'Darkness has fallen over the town! Silhouettes are moving in the fog — gather the fuses quickly!',
          },
},
{ id: 'a-night-wait', type: 'wait', ms: 3400 },
{ id: 'a-night-clear', type: 'clearDialog' },
],
},
// 2. Сбор каждого из 3 предохранителей
{
id: 'collect-fuse-1',
name: 'Предохранитель №1 собран',
once: true,
logic: 'AND',
conditions: [{ id: 'c-f1', source: 'entity.state', targetId: 'fuse-hospital', operator: 'eq', value: 'hacked' }],
actions: [
{ id: 'a-f1-flag', type: 'setFlag', key: 'fuse1', value: true },
{ id: 'a-f1', type: 'despawnEntity', targetId: 'fuse-hospital' },
],
},
{
id: 'collect-fuse-2',
name: 'Предохранитель №2 собран',
once: true,
logic: 'AND',
conditions: [{ id: 'c-f2', source: 'entity.state', targetId: 'fuse-gas-station', operator: 'eq', value: 'hacked' }],
actions: [
{ id: 'a-f2-flag', type: 'setFlag', key: 'fuse2', value: true },
{ id: 'a-f2', type: 'despawnEntity', targetId: 'fuse-gas-station' },
],
},
{
id: 'collect-fuse-3',
name: 'Предохранитель №3 собран',
once: true,
logic: 'AND',
conditions: [{ id: 'c-f3', source: 'entity.state', targetId: 'fuse-square', operator: 'eq', value: 'hacked' }],
actions: [
{ id: 'a-f3-flag', type: 'setFlag', key: 'fuse3', value: true },
{ id: 'a-f3', type: 'despawnEntity', targetId: 'fuse-square' },
],
},
// 3. Все 3 флага предохранителей активны -> открываем гермоворота космодрома и выводим Палача!
{
id: 'cosmodrome-gate-opens-warden-appears',
name: 'Открытие ворот космодрома и появление Палача с Пирамидой',
once: true,
logic: 'AND',
conditions: [
{ id: 'c-all-f1', source: 'flag', targetId: 'fuse1', operator: 'eq', value: true },
{ id: 'c-all-f2', source: 'flag', targetId: 'fuse2', operator: 'eq', value: true },
{ id: 'c-all-f3', source: 'flag', targetId: 'fuse3', operator: 'eq', value: true },
],
actions: [
{
id: 'a-open-cosmo',
type: 'setEntityState',
targetId: 'cosmodrome-gate',
state: 'open',
soundUrl: 'https://pravosleva.pro/d/sounds-in-access-2025/static/projects/mechanisms/audio/mech-6.mp3',
},
{
id: 'a-spawn-warden',
type: 'spawnEntity',
spec: {
id: 'boss-pyramid-warden',
kind: 'enemy',
prefab: 'pyramid-warden',
position: { x: 0, y: 0, z: -17 },
hp: 340,
maxHp: 340,
size: { x: 1.5, y: 2.5, z: 1.5 },
color: 0x7c2d12,
collisionMode: 'solid',
meta: {
isBoss: true,
noShoot: true,
bossTitle: {
                ru: 'ПАЛАЧ С ПИРАМИДОЙ',
                en: 'PYRAMID EXECUTIONER',
              },
chaseSpeed: 3.1,
aggroRange: 28,
auraRadius: 2.3,
auraDamage: 22,
auraInterval: 0.75,
},
},
},
{
id: 'a-warden-obj',
type: 'setObjective',
text: {
            ru: 'Гермоворота открыты! Одолейте Палача с Пирамидой и войдите в шлюз шаттла «Зенит»!',
            en: 'Blast gates open! Defeat the Pyramid Executioner and board the Zenith-Shuttle airlock!',
          },
},
{
id: 'a-warden-dlg',
type: 'showDialog',
speaker: {
            ru: 'Навигатор',
            en: 'Navigator',
          },
          text: {
            ru: 'Питание подано, ворота космодрома открыты! Осторожно — перед шлюзом стоит Палач с гигантским тесаком!',
            en: 'Power restored, spaceport gates open! Watch out — the Executioner is standing before the airlock with a giant cleaver!',
          },
},
{ id: 'a-warden-wait', type: 'wait', ms: 3400 },
{ id: 'a-warden-clear', type: 'clearDialog' },
],
},
// 4. Победа: Палач повержен и игрок зашёл в шлюз шаттла на орбиту
{
id: 'silent-ridge-victory',
name: 'Посадка на шаттл к орбитальной станции «Зенит-9»',
once: true,
logic: 'AND',
conditions: [
{ id: 'c-sr-open', source: 'entity.state', targetId: 'cosmodrome-gate', operator: 'eq', value: 'open' },
{ id: 'c-sr-boss', source: 'entity.isAlive', targetId: 'boss-pyramid-warden', operator: 'eq', value: false },
{ id: 'c-sr-zone', source: 'playerZone', operator: 'eq', value: 'cosmodrome-shuttle' },
],
actions: [{ id: 'a-sr-win', type: 'completeMission' }],
},
],
}
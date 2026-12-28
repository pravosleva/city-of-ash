import type { ScenarioDefinition } from '../../../engine/scenario/ScenarioService'

/**
 * Демо-миссия для быстрого тестирования и демонстрации кинематографичной концовки «Пепельный Рассвет»
 */
export const DEMO_EPILOGUE_FINALE: ScenarioDefinition = {
  id: 'demo-epilogue-finale',
  isForDebugMode: false,
  nextMissionId: undefined,
  previewBannerUrl: 'https://pravosleva.pro',
  title: {
    ru: '[PRIMARY=ДЕМО: Финал Эпилога][SECONDARY=Штурм «Red Velvet» и концовка]',
    en: '[PRIMARY=DEMO: Epilogue Finale][SECONDARY="Red Velvet" Raid & Ending]',
  },
  initialObjective: {
    ru: 'Отключите электрощит гермошлюза чёрного хода «Red Velvet» ([E]) и ликвидируйте Маркуса',
    en: 'Shut down the "Red Velvet" backdoor electrical breaker ([E]) and eliminate Marcus',
  },
  showRadar: true,
  topDownCameraHeight: 17,
  skyPreset: 'night',
  fogColor: 0x0b0e14,
  fogDensity: 0.018,
  ambientLightIntensity: 0.72,
  ashEffect: true,
  unlockPlasma: true,
  unlockMinigun: true,
  ambientMusicUrl: 'https://pravosleva.pro',
  ambientMusicVolume: 0.25,
  ambientMusicLoop: true,

  victoryScreen: {
    title: {
      ru: 'ПЕПЕЛЬНЫЙ РАССВЕТ — ФИНАЛ ИСТОРИИ',
      en: 'ASHEN DAWN — END OF THE STORY',
    },
    message: {
      ru: 'Предатель Маркус ликвидирован в «Red Velvet», доказательства заговора переданы в эфир. Сектор-4 наконец свободен — вся кампания «Города пепла» пройдена!',
      en: 'Traitor Marcus is eliminated inside "Red Velvet", and proof of the conspiracy is broadcast citywide. Sector-4 is finally free—the entire "City of Ash" campaign is complete!',
    },
    continueLabel: {
      ru: 'К финальным титрам →',
      en: 'To End Credits →',
    },
  },

  bounds: {
    width: 60,
    depth: 60,
    showBorder: false,
    borderColor: 0xe11d48,
    walkableZones: [
      { id: 'demo-club-boulevard', x: 0, z: -18, width: 24, depth: 16, color: 0x162033 },
      { id: 'demo-red-velvet-interior', x: 0, z: -34, width: 16, depth: 16, color: 0x18181b, hasRoof: true },
      { id: 'demo-club-alley-west', x: -10.6, z: -36.5, width: 5.2, depth: 22.0, color: 0x111827 },
      { id: 'demo-club-alley-east', x: 10.6, z: -36.5, width: 5.2, depth: 22.0, color: 0x111827 },
      { id: 'demo-club-alley-back', x: 0, z: -45.0, width: 26.4, depth: 6.0, color: 0x0f172a },
    ],
  },

  entities: [
    // Игрок появляется сразу в заднем переулке рядом с электрощитом чёрного хода
    {
      id: 'player',
      kind: 'player',
      position: { x: -3.8, y: 0, z: -44.8 },
      hp: 100,
      maxHp: 100,
      size: { x: 0.9, y: 1.8, z: 0.9 },
      color: 0xe2e8f0,
      collisionMode: 'solid',
    },

    // Ночной клуб «Red Velvet»
    {
      id: 'red-velvet-club-building',
      kind: 'prop',
      prefab: 'nightclub',
      position: { x: 0, y: 0, z: -34 },
      size: { x: 16, y: 7.6, z: 16 },
      color: 0xe11d48,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, signText: 'RED VELVET', rotY: 0, hasBackdoor: true },
    },
    {
      id: 'club-entrance-gate',
      kind: 'door',
      position: { x: 0, y: 0, z: -26.2 },
      size: { x: 4.6, y: 3.1, z: 0.5 },
      hp: 99999,
      color: 0x881337,
      collisionMode: 'solid',
      meta: { unbreakable: true },
    },
    {
      id: 'club-back-door',
      kind: 'door',
      position: { x: 0, y: 0, z: -42.05 },
      size: { x: 4.4, y: 3.1, z: 0.9 },
      hp: 99999,
      color: 0xdc2626,
      collisionMode: 'solid',
      meta: {
        unbreakable: true,
        deniedMessage: {
          ru: 'Отключите электрощит слева от двери ([E]), чтобы открыть гермошлюз!',
          en: 'Shut down the electrical breaker to the left of the door ([E]) to open the airlock!',
        },
      },
    },
    {
      id: 'club-backdoor-breaker',
      kind: 'door',
      prefab: 'electrical-breaker',
      position: { x: -3.8, y: 0, z: -42.6 },
      size: { x: 1.0, y: 1.4, z: 0.7 },
      color: 0xe11d48,
      collisionMode: 'solid',
      meta: {
        rotY: 0,
        bulletPassable: true,
        interactable: true,
        hackable: true,
        interactRadius: 2.5,
        actionLabel: {
          ru: 'отключения уличного электрощита гермошлюза «Red Velvet»',
          en: 'shut down the "Red Velvet" backdoor airlock electrical breaker',
        },
      },
    },

    // Стены и барная стойка клуба
    {
      id: 'club-front-wall-left',
      kind: 'prop',
      position: { x: -5.1, y: 0, z: -26.2 },
      size: { x: 5.8, y: 4.5, z: 0.6 },
      collisionMode: 'solid',
      meta: { hidden: true, noBulletDamage: true },
    },
    {
      id: 'club-front-wall-right',
      kind: 'prop',
      position: { x: 5.1, y: 0, z: -26.2 },
      size: { x: 5.8, y: 4.5, z: 0.6 },
      collisionMode: 'solid',
      meta: { hidden: true, noBulletDamage: true },
    },
    {
      id: 'club-side-wall-left',
      kind: 'prop',
      position: { x: -7.9, y: 0, z: -34.0 },
      size: { x: 0.6, y: 4.5, z: 16.0 },
      collisionMode: 'solid',
      meta: { hidden: true, noBulletDamage: true },
    },
    {
      id: 'club-side-wall-right',
      kind: 'prop',
      position: { x: 7.9, y: 0, z: -34.0 },
      size: { x: 0.6, y: 4.5, z: 16.0 },
      collisionMode: 'solid',
      meta: { hidden: true, noBulletDamage: true },
    },
    {
      id: 'club-back-wall-left',
      kind: 'prop',
      position: { x: -5.1, y: 0, z: -41.8 },
      size: { x: 5.8, y: 4.5, z: 0.6 },
      collisionMode: 'solid',
      meta: { hidden: true, noBulletDamage: true },
    },
    {
      id: 'club-back-wall-right',
      kind: 'prop',
      position: { x: 5.1, y: 0, z: -41.8 },
      size: { x: 5.8, y: 4.5, z: 0.6 },
      collisionMode: 'solid',
      meta: { hidden: true, noBulletDamage: true },
    },
    {
      id: 'club-bar-collider',
      kind: 'prop',
      position: { x: -4.6, y: 0, z: -35.2 },
      size: { x: 1.65, y: 1.3, z: 6.4 },
      collisionMode: 'solid',
      meta: { hidden: true, noBulletDamage: true },
    },

    // Припасы в переулке для быстрого теста
    {
      id: 'demo-ammo-minigun',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 4.5, y: 0, z: -46.0 },
      size: { x: 1.1, y: 1.1, z: 1.1 },
      color: 0xf59e0b,
      meta: { pickupType: 'ammo-minigun', ammoAmount: 240 },
    },
    {
      id: 'demo-ammo-plasma',
      kind: 'trigger',
      prefab: 'pickup',
      position: { x: 6.2, y: 0, z: -46.0 },
      size: { x: 1.1, y: 1.1, z: 1.1 },
      color: 0xa855f7,
      meta: { pickupType: 'ammo-plasma', ammoAmount: 20 },
    },
  ],

  rules: [
    // Шаг 1: Активация оружия на старте демо
    {
      id: 'demo-ep-init',
      name: 'Старт демо-сцены финала Эпилога',
      once: true,
      logic: 'AND',
      conditions: [{ id: 'c-demo-start', source: 'elapsedSec', operator: 'gte', value: 0.05 }],
      actions: [{ id: 'a-demo-wep', type: 'setFlag', key: 'weaponsDisabled', value: false }],
    },

    // Шаг 2: Открытие гермошлюза, выдвижные уличные пулемёты и спавн Маркуса
    {
      id: 'demo-ep-backdoor-raid',
      name: 'Взлом электрощита и бой с Маркусом',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-demo-bd', source: 'entity.state', targetId: 'club-backdoor-breaker', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        { id: 'a-demo-raid', type: 'setFlag', key: 'marcusRaidStarted', value: true },
        {
          id: 'a-demo-open-bd',
          type: 'setEntityState',
          targetId: 'club-back-door',
          state: 'open',
          soundUrl: 'https://pravosleva.pro',
        },
        { id: 'a-demo-wait-bd', type: 'wait', ms: 650 },
        { id: 'a-demo-despawn-bd', type: 'despawnEntity', targetId: 'club-back-door' },

        {
          id: 'a-demo-turret-w',
          type: 'spawnEntity',
          spec: {
            id: 'club-alley-turret-w',
            kind: 'enemy',
            prefab: 'security-turret',
            position: { x: -4.2, y: 0, z: -44.2 },
            hp: 210,
            size: { x: 1.2, y: 1.8, z: 1.2 },
            color: 0xf59e0b,
            collisionMode: 'solid',
            meta: {
              turretMount: 'ground',
              minigunTurret: true,
              fireCooldown: 0.16,
              bulletDamage: 5,
              stationary: true,
              aggroRange: 24,
            },
          },
        },
        {
          id: 'a-demo-turret-e',
          type: 'spawnEntity',
          spec: {
            id: 'club-alley-turret-e',
            kind: 'enemy',
            prefab: 'security-turret',
            position: { x: 4.2, y: 0, z: -44.2 },
            hp: 210,
            size: { x: 1.2, y: 1.8, z: 1.2 },
            color: 0xf59e0b,
            collisionMode: 'solid',
            meta: {
              turretMount: 'ground',
              minigunTurret: true,
              fireCooldown: 0.16,
              bulletDamage: 5,
              stationary: true,
              aggroRange: 24,
            },
          },
        },
                {
          id: 'a-demo-marcus',
          type: 'spawnEntity',
          spec: {
            id: 'villain-marcus',
            kind: 'enemy',
            prefab: 'bartender-enemy',
            position: { x: 0, y: 0, z: -34.5 },
            hp: 260,
            maxHp: 260,
            size: { x: 0.85, y: 1.85, z: 0.85 },
            color: 0xe11d48,
            collisionMode: 'solid',
            meta: {
              isBoss: true,
              avoidRadiusPad: -0.15,
              zonePortalPad: 0.9,
              scriptedWaypoints: [
                { x: 0, z: -41.8 },
                { x: 0, z: -45.5 },
              ],
              scriptedSpeed: 3.8,
              bossTitle: {
                ru: 'МАРКУС — КООРДИНАТОР ЗАГОВОРА «ЭГИДЫ»',
                en: 'MARCUS — "AEGIS" CONSPIRACY COORDINATOR',
              },
              chaseSpeed: 3.5,
              aggroRange: 28,
              fireRate: 1.75,
              damage: 16,
              bulletDamage: 16,
            },
          },
        },

        {
          id: 'a-demo-obj',
          type: 'setObjective',
          text: {
            ru: 'Ликвидируйте Маркуса!',
            en: 'Eliminate Marcus!',
          },
        },
      ],
    },

    // Шаг 3: Кинематографичная гибель Маркуса и концовка кампании
    {
      id: 'demo-ep-cinematic-finale',
      name: 'Кинематографичная гибель Маркуса и финал',
      once: true,
      logic: 'AND',
conditions: [
{ id: 'c-demo-raid-on', source: 'flag', targetId: 'marcusRaidStarted', operator: 'eq', value: true },
{ id: 'c-demo-marcus-dead', source: 'entity.isAlive', targetId: 'villain-marcus', operator: 'eq', value: false },
],
actions: [
{ id: 'a-demo-wep-off', type: 'setFlag', key: 'weaponsDisabled', value: true },
{
id: 'a-demo-head',
type: 'spawnEntity',
spec: {
id: 'marcus-severed-head',
kind: 'prop',
prefab: 'bartender-head',
position: { x: -2.4, y: 0, z: -33.5 },
size: { x: 0.9, y: 1.8, z: 0.9 },
collisionMode: 'passable',
meta: { noBulletDamage: true, victimId: 'villain-marcus' },
},
},
{ id: 'a-demo-head-wait', type: 'wait', ms: 50 },
{ id: 'a-demo-despawn-marcus', type: 'despawnEntity', targetId: 'villain-marcus' },
{ id: 'a-demo-kill-tw', type: 'damageEntity', targetId: 'club-alley-turret-w', amount: 9999 },
{ id: 'a-demo-kill-te', type: 'damageEntity', targetId: 'club-alley-turret-e', amount: 9999 },
// {
// id: 'a-demo-cam',
// type: 'focusCamera',
// targetId: 'marcus-severed-head',
// x: 0,
// z: -38.5,
// durationMs: 3400,
// heightScale: 0.58,
// },
{
id: 'a-demo-slowmo',
type: 'setTimeScale',
scale: 0.4,
durationMs: 2500,
// fade: { fadeInBefore: true, fadeOutAfter: false, opacity: 0.36 },
},
{
id: 'a-demo-snd',
type: 'playSound',
soundUrl: 'https://pravosleva.pro',
},
{ id: 'a-demo-slowmo-hold', type: 'wait', ms: 3300 },
{
id: 'a-demo-atm',
type: 'setAtmosphere',
fogColor: 0x05070c,
fogDensity: 0.048,
ambientLightIntensity: 0.14,
transitionSec: 5,
},
{ id: 'a-demo-fade-1', type: 'fadeScreen', opacity: 0.28 },
{
id: 'a-demo-dlg-1',
type: 'showDialog',
speaker: { ru: 'Кай (в зале «Red Velvet»)', en: 'Kai (Inside "Red Velvet")' },
text: {
ru: '«Вот и всё, Маркус. За „Стекло“, за инженеров Сектора-4 и за каждого, кого ты продал „Эгиде“ за барной стойкой.»',
en: '«It’s over, Marcus. For "Glass", for the Sector-4 engineers, and for everyone you sold out to "Aegis" from behind this bar.»',
},
},
{ id: 'a-demo-w1', type: 'wait', ms: 4200 },
{ id: 'a-demo-fade-2', type: 'fadeScreen', opacity: 0.62 },
{
id: 'a-demo-dlg-2',
type: 'showDialog',
speaker: { ru: 'Мира (по открытой частоте связи)', en: 'Mira (Open Comms Channel)' },
text: {
ru: '«Кай, сигнал пошёл! Все записи прослушки из клуба, чёрная бухгалтерия Вэнса и коды проекта „Омега“ уже транслируются на всех частотах города. Корпорации больше негде спрятаться!»',
en: '«Kai, the signal is live! Every wiretap log from the club, Vance’s black ledgers, and the "Omega" project files are broadcasting on every city frequency. The corporation has nowhere left to hide!»',
},
},
{ id: 'a-demo-w2', type: 'wait', ms: 4800 },
{ id: 'a-demo-fade-3', type: 'fadeScreen', opacity: 0.88 },
{
id: 'a-demo-dlg-3',
type: 'showDialog',
speaker: { ru: 'Кай', en: 'Kai' },
text: {
ru: '«Пепел над Сектором-4 начинает оседать, Мира. Впервые за долгие годы над этим городом встаёт настоящий рассвет...»',
en: '«The ash over Sector-4 is finally settling, Mira. For the first time in years, a real dawn is rising over this city...»',
},
},
{ id: 'a-demo-w3', type: 'wait', ms: 4200 },
{ id: 'a-demo-fade-4', type: 'fadeScreen', opacity: 1 },
{ id: 'a-demo-w4', type: 'wait', ms: 1300 },
{ id: 'a-demo-clear', type: 'clearDialog' },
{ id: 'a-demo-complete', type: 'completeMission' },
],
},
],
}
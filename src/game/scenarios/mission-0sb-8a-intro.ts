import type { ScenarioDefinition } from '../../engine/scenario/ScenarioService'

export const MISSION_0SB_8A_INTRO: ScenarioDefinition = {
  id: 'demo-sb-8a-intro-payphone',
  nextMissionId: 'demo-sb-8a-green-gate',
  previewBannerUrl: 'https://pravosleva.pro',
  isForDebugMode: true,
  title: {
    ru: '[PRIMARY=Демо 0SB-8A (1/2): Старт у таксофона][SECONDARY=Кино-полосы и наезд на будку]',
    en: '[PRIMARY=Demo 0SB-8A (1/2): Payphone Intro][SECONDARY=Letterbox & Camera Focus]',
  },
  unlockPlasma: true,
  topDownCameraHeight: 18,
  ambientMusicUrl: 'https://pravosleva.pro',
  ambientMusicVolume: 0.14,
  fogColor: 0x0f1512,
  fogDensity: 0.022,
  ambientLightIntensity: 0.72,
  skyPreset: 'moonlight',
  initialObjective: {
    ru: 'Идея стенда: кинематографичное вступление Миссии 8A — появление во дворе у амбара с киношными полосами (focusCamera), выход из затемнения (fadeScreen) и звонок Фермеру Билли по таксофону ([E]).',
    en: 'Demo concept: cinematic intro for Mission 8A — arriving at the barn yard with letterbox bars (focusCamera), fading in from black (fadeScreen), and calling Farmer Billy on the payphone ([E]).',
  },
  bounds: {
    width: 48,
    depth: 76,
    showBorder: true,
    borderColor: 0xd97706,
    walkableZones: [
      { id: 'farm-yard', x: -6, z: 24, width: 32, depth: 16, color: 0x3f2312 },
    ],
  },
  entities: [
    {
      id: 'player',
      kind: 'player',
      position: { x: -6, y: 0, z: 30 },
      hp: 100,
      color: 0x38bdf8,
    },
    {
      id: 'main-red-barn',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: -14.5, y: 0, z: 24 },
      size: { x: 7.5, y: 4.5, z: 6.0 },
      color: 0x991b1b,
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'barn', rotY: 0.25 },
    },
    {
      id: 'farmer-quest-start',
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
        rotY: 0,
        actionLabel: {
          ru: 'звонка Фермеру Билли по таксофону',
          en: 'call Farmer Billy on payphone',
        },
      },
    },
    {
      id: 'yard-hay-1',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: 1.5, y: 0, z: 24 },
      size: { x: 2.6, y: 2.2, z: 1.6 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'hay-bale', rotY: -0.3 },
    },
    {
      id: 'yard-hay-2',
      kind: 'prop',
      prefab: 'farm-prop',
      position: { x: 3.5, y: 0, z: 19.5 },
      size: { x: 2.6, y: 2.2, z: 1.6 },
      collisionMode: 'solid',
      meta: { noBulletDamage: true, propStyle: 'hay-bale', rotY: 0.4 },
    },
    {
      id: 'yard-lamp',
      kind: 'prop',
      prefab: 'streetlight',
      position: { x: 6, y: 0, z: 27 },
      color: 0xf59e0b,
      collisionMode: 'passable',
      meta: { noBulletDamage: true, rotY: Math.PI },
    },
  ],
  rules: [
    // === [SYNC:MISSION_8A_INTRO_RULES:START] ===
    // Киношное вступление при появлении у таксофона (полосы + выход из затемнения + фокус на будку)
    {
      id: 'farm-cinematic-arrival',
      name: 'Кинематографичное появление у таксофона',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-farm-arrive', source: 'elapsedSec', operator: 'gte', value: 0.1 },
      ],
      actions: [
        { id: 'a-arr-fade-start', type: 'fadeScreen', opacity: 0.9 },
        {
          id: 'a-arr-focus-phone',
          type: 'focusCamera',
          x: -8.5,
          z: 26.8,
          durationMs: 2600,
          heightScale: 0.78,
        },
        { id: 'a-arr-w1', type: 'wait', ms: 250 },
        { id: 'a-arr-fade-clear', type: 'fadeScreen', opacity: 0 },
        {
          id: 'a-arr-dlg',
          type: 'showDialog',
          speaker: { ru: 'Навигатор', en: 'Navigator' },
          text: {
            ru: 'Вы прибыли на заброшенную ферму. Свяжитесь с Фермером Билли по таксофону у амбара ([E]).',
            en: 'You arrived at the abandoned farm. Contact Farmer Billy via the payphone by the barn ([E]).',
          },
        },
        { id: 'a-arr-w2', type: 'wait', ms: 2400 },
        { id: 'a-arr-clr', type: 'clearDialog' },
      ],
    },
    {
      id: 'farmer-gives-quest',
      name: 'Поручение Фермера Билли',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-farm-q', source: 'entity.state', targetId: 'farmer-quest-start', operator: 'eq', value: 'hacked' },
      ],
      actions: [
        {
          id: 'a-farm-obj',
          type: 'setObjective',
          text: {
            ru: 'Пройдите через кукурузное поле на восточную заправку и подберите ключ от ворот',
            en: 'Cross the cornfield to the eastern gas station and pick up the gate key',
          },
        },
        {
          id: 'a-farm-dlg',
          type: 'showDialog',
          speaker: {
            ru: 'Фермер Билли',
            en: 'Farmer Billy',
          },
          text: {
            ru: 'Сынок, в северном загоне засел Жнец Полей! Ключ от замка ворот я оставил у кафе на придорожной заправке за кукурузным полем.',
            en: 'Son, the Field Reaper has holed up in the north paddock! I left the gate key by the cafe at the roadside gas station across the cornfield.',
          },
        },
        { id: 'a-farm-wait', type: 'wait', ms: 4200 },
        { id: 'a-farm-clear', type: 'clearDialog' },
      ],
    },
    // === [SYNC:MISSION_8A_INTRO_RULES:END] ===
    {
      id: 'demo-0sb-8a-intro-win',
      name: 'Завершение демо вступления 8A',
      once: true,
      logic: 'AND',
      conditions: [
        { id: 'c-done', source: 'entity.state', targetId: 'farmer-quest-start', operator: 'eq', value: 'hacked' },
        { id: 'c-end-cutscene', source: 'elapsedSec', operator: 'gte', value: 4.5 },
      ],
      actions: [{ id: 'a-win', type: 'completeMission' }],
    },
  ],
}

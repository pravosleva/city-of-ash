import { Show, inject, useEngine, domEffect } from '@pravosleva/reactive-engine/dom'
import { LoopService } from '../core/LoopService'
import { WorldService } from '../core/WorldService'
import { ScenarioService } from '../scenario/ScenarioService'
import { ScenarioEditorService } from '../scenario/ScenarioEditorService'
import { ScenarioEditorDrawer } from './ScenarioEditorDrawer'
// import { DebugOverlay } from './DebugOverlay'
import { MenuService } from '../core/MenuService'
import { MainMenuOverlay } from './MainMenuOverlay'
import { SoundService } from '../core/SoundService'
import { InputService } from '~/core/InputService'
import { CombatService } from '~/core/CombatService'


export const GameHud = () => {
  const engine = useEngine()
  const loop = inject(LoopService)
  const world = inject(WorldService)
  const scenarios = inject(ScenarioService)
  const playerHp = () => world.getEntity('player')?.hp.value ?? 0
  const targetId = () => world.interactTargetId.value
  const editor = inject(ScenarioEditorService)
  const isPlayerDead = () => world.getEntity('player')?.isAlive.value === false
  const menu = inject(MenuService)
  const sound = inject(SoundService)
  const input = inject(InputService)
  const combat = inject(CombatService)

  const interactLabel = () => {
    const id = targetId()
    if (!id) return ''
    const entity = world.getEntity(id)
    if (!entity) return `взаимодействия с ${id}`

    if (typeof entity.meta.actionLabel === 'string') {
      return entity.meta.actionLabel
    }
    if (entity.id.includes('terminal')) {
      const side = entity.id.includes('left') ? ' (левый)' : entity.id.includes('right') ? ' (правый)' : ''
      return `взлома терминала${side}`
    }
    if (entity.kind === 'door') {
      return 'открытия шлюза'
    }
    if (entity.kind === 'enemy') {
      return 'ближней атаки'
    }
    if (entity.meta.unbreakable) {
      return 'проверки доступа к шлюзу'
    }
    return `взаимодействия с ${String(entity.meta.label ?? id)}`
  }

  const isDamagedFlash = engine.signal(false)
  let lastPlayerHp = 100

  engine.effect(() => {
    void world.entityIds.value
    const hp = world.getEntity('player')?.hp.value ?? 100
    if (lastPlayerHp > hp && hp > 0) {
      isDamagedFlash.value = true
      setTimeout(() => {
        isDamagedFlash.value = false
      }, 180)
    }
    lastPlayerHp = hp
  })

  // -- Critical HP
  const hitFlashActive = engine.signal(false)
  const screenFlashMode = engine.signal<'none' | 'hit' | 'heal' | 'overdrive'>('none')
  let prevPlayerHp: number | null = null
  let prevOverdriveSec = 0
  let flashTimer: ReturnType<typeof setTimeout> | null = null

  const triggerScreenFlash = (mode: 'hit' | 'heal' | 'overdrive', durationMs = 360) => {
    screenFlashMode.value = mode
    if (flashTimer) clearTimeout(flashTimer)
    flashTimer = setTimeout(() => {
      screenFlashMode.value = 'none'
    }, durationMs)
  }

  domEffect(() => {
    void world.entityIds.value
    const p = world.getEntity('player')
    if (!p || !p.isAlive.value || menu.screenMode.value !== 'playing') {
      prevPlayerHp = null
      screenFlashMode.value = 'none'
      return
    }

    const hp = p.hp.value
    if (prevPlayerHp !== null && hp !== prevPlayerHp) {
      triggerScreenFlash(hp < prevPlayerHp ? 'hit' : 'heal')
    }
    prevPlayerHp = hp
  })

  domEffect(() => {
    const remaining = combat.overdriveRemainingSec.value
    if (menu.screenMode.value === 'playing' && remaining > prevOverdriveSec + 0.5) {
      triggerScreenFlash('overdrive', 420)
    }
    prevOverdriveSec = remaining
  })

  const isCriticalHp = () => {
    void world.entityIds.value
    const p = world.getEntity('player')
    if (!p || !p.isAlive.value || menu.screenMode.value !== 'playing') return false
    return p.hp.value > 0 && p.hp.value / (p.maxHp || 100) <= 0.25
  }
  // --

  return (
    <div
      class="hud-overlay"
      style={{
        boxShadow: () =>
          isDamagedFlash.value ? 'inset 0 0 80px rgba(239, 68, 68, 0.7)' : 'none',
        transition: 'box-shadow 0.12s ease-out',
      }}
    >
      {/* Верхняя панель телеметрии и цели миссии */}
      <header class="hud-top">
        <div class="hud-panel">
          <div class="hud-title">{scenarios.activeScenarioTitle}</div>
          <div class="hud-objective">🎯 {scenarios.currentObjective}</div>
        </div>

        <div class="hud-panel hud-stats">
          <Show when={() => scenarios.remainingTimeSec.value !== null}>
            <span style={{ color: () => ((scenarios.remainingTimeSec.value ?? 99) <= 10 ? '#f87171' : '#fbbf24') }}>
              ⏱ <strong>{() => Math.ceil(scenarios.remainingTimeSec.value ?? 0)}с</strong>
            </span>
          </Show>
          <span>ZONE: <strong>{world.playerZone}</strong></span>
          <span>FPS: <strong>{loop.fps}</strong></span>
          <button
            type="button"
            class="hud-btn"
            onClick={() => {
              loop.isPaused.value = !loop.isPaused.value
            }}
          >
            {() => (loop.isPaused.value ? '▶ Продолжить' : '⏸ Пауза')}
          </button>
          <button
            type="button"
            class="hud-btn secondary"
            title="Включить / выключить звук"
            onClick={sound.toggleMute}
          >
            {() => (sound.isMuted.value ? '🔇 Звук выкл' : '🔊 Звук вкл')}
          </button>
          <button type="button" class="hud-btn" onClick={editor.toggleOpen}>
            🛠 Сценарий
          </button>

          <button type="button" class="hud-btn secondary" onClick={menu.startGame}>
            ↻ Рестарт
          </button>
        </div>
      </header>

      {/* Подсказка взаимодействия ближе к центру экрана */}
      <Show when={() => Boolean(targetId()) && menu.screenMode.value === 'playing' && !loop.isPaused.value}>
        <div class="interact-prompt">
          Нажмите <strong>[E]</strong> для {interactLabel}
        </div>
      </Show>

      {/* Диалоговое окно сценария */}
      <Show when={() => Boolean(scenarios.dialog.value)}>
        <div class="dialog-box">
          <div class="dialog-speaker">{() => scenarios.dialog.value?.speaker ?? ''}</div>
          <div class="dialog-text">{() => scenarios.dialog.value?.text ?? ''}</div>
        </div>
      </Show>

      {/* Промежуточный экран успеха между миссиями */}
      <Show when={() => Boolean(menu.pendingNextMissionId.value)}>
        <div class="pause-modal" style={{ background: 'rgba(11, 15, 23, 0.88)' }}>
          <div class="victory-card">
            <div class="menu-badge" style={{ color: '#34d399' }}>
              ✔ МИССИЯ ВЫПОЛНЕНА
            </div>

            <h2 style={{ fontSize: '26px', color: '#f0f6fc' }}>
              {() =>
                scenarios.activeVictoryScreen.value?.title ??
                `Этап «${scenarios.activeScenarioTitle.value}» завершён`
              }
            </h2>

            <Show when={() => Boolean(scenarios.activeVictoryScreen.value?.bannerUrl)}>
              <img
                class="victory-banner"
                src={() => scenarios.activeVictoryScreen.value?.bannerUrl ?? ''}
                alt="Mission Banner"
              />
            </Show>

            <p style={{ color: '#c9d1d9', fontSize: '14.5px', lineHeight: '1.5' }}>
              {() =>
                scenarios.activeVictoryScreen.value?.message ??
                'Периметр зачищен, данные переданы в штаб. Группа готова к высадке в следующий сектор.'
              }
            </p>

            <button
              type="button"
              class="menu-item-btn selected"
              style={{ textAlign: 'center', marginTop: '6px' }}
              onClick={menu.proceedToNextMission}
            >
              ▶ {() => scenarios.activeVictoryScreen.value?.continueLabel ?? 'Продолжить'}
            </button>

            <div class="menu-hint">Нажмите [Enter] или кнопку выше для перехода к следующей миссии</div>
          </div>
        </div>
      </Show>

      {/* Оверлей паузы (вызов по [Esc] или кнопке в шапке) */}
      <Show
        when={() =>
          loop.isPaused.value && menu.screenMode.value === 'playing'
          && !menu.isPlayerDead.value
          && !menu.pendingNextMissionId.value && !menu.isCampaignFinished.value
        }
      >
        <div class="pause-modal">
          <h2 style={{ fontSize: '26px' }}>⏸ Игра на паузе</h2>
          <p style={{ color: '#8b949e', fontSize: '13.5px' }}>
            WASD / Стрелки — движение • [Space] — выстрел • [E] — действие • [Esc] — пауза
          </p>

          <div class="menu-actions" style={{ width: '280px' }}>
            <button
              type="button"
              class={() => `menu-item-btn ${menu.pauseCursor.value === 0 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.pauseCursor.value = 0
              }}
              onClick={() => {
                loop.isPaused.value = false
                input.requestPointerLock()
              }}
            >
              {() => (menu.pauseCursor.value === 0 ? '▶ ' : '')}Вернуться в игру
            </button>

            <button
              type="button"
              class={() => `menu-item-btn ${menu.pauseCursor.value === 1 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.pauseCursor.value = 1
              }}
              onClick={menu.startGame}
            >
              {() => (menu.pauseCursor.value === 1 ? '▶ ' : '')}↻ Начать заново
            </button>

            <button
              type="button"
              class={() => `menu-item-btn ${menu.pauseCursor.value === 2 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.pauseCursor.value = 2
              }}
              onClick={menu.exitToMenu}
            >
              {() => (menu.pauseCursor.value === 2 ? '▶ ' : '')}🚪 Выйти в главное меню
            </button>
          </div>

          <div class="menu-hint">Используйте [↑ / ↓] и [Enter] или [Esc] для возврата</div>
        </div>
      </Show>

      {/* Экран поражения с выбором стрелками ↑ / ↓ и Enter */}
      <Show when={menu.isPlayerDead}>
        <div class="pause-modal" style={{ background: 'rgba(69, 10, 10, 0.86)' }}>
          <h2 style={{ color: '#f87171', fontSize: '28px' }}>
            {() => scenarios.activeDefeatScreen.value?.title ?? '💀 Миссия провалена'}
          </h2>
          <p style={{ color: '#fecaca' }}>
            {() =>
              scenarios.activeDefeatScreen.value?.message ??
              'Оперативник нейтрализован. Выберите действие:'
            }
          </p>

          <div class="menu-actions" style={{ width: '280px' }}>
            <button
              type="button"
              class={() => `menu-item-btn danger-opt ${menu.gameOverCursor.value === 0 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.gameOverCursor.value = 0
              }}
              onClick={menu.startGame}
            >
              {() => (menu.gameOverCursor.value === 0 ? '▶ ' : '')}↻ Попробовать снова
            </button>

            <button
              type="button"
              class={() => `menu-item-btn ${menu.gameOverCursor.value === 1 ? 'selected' : ''}`}
              onMouseEnter={() => {
                menu.gameOverCursor.value = 1
              }}
              onClick={menu.exitToMenu}
            >
              {() => (menu.gameOverCursor.value === 1 ? '▶ ' : '')}🚪 Выйти в главное меню
            </button>
          </div>
          <div class="menu-hint">Используйте [↑ / ↓] и [Enter]</div>
        </div>
      </Show>

      {/* Экран победы при завершении всех миссий кампании */}
      <Show when={menu.isCampaignFinished}>
        <div class="pause-modal" style={{ background: 'rgba(6, 78, 59, 0.86)' }}>
          <h2 style={{ color: '#34d399', fontSize: '28px' }}>🏆 Кампания завершена!</h2>
          <p style={{ color: '#a7f3d0' }}>Все сектора зачищены, периметр под полным контролем.</p>
          <button
            type="button"
            class="hud-btn"
            style={{ background: '#059669', padding: '10px 20px', fontSize: '15px' }}
            onClick={() => {
              menu.isCampaignFinished.value = false
              menu.exitToMenu()
            }}
          >
            🚪 Вернуться в главное меню
          </button>
        </div>
      </Show>

      <Show when={() => input.cameraMode.value === 'fps' && menu.screenMode.value === 'playing' && !loop.isPaused.value}>
        {/* Перекрестие прицела в стиле CS */}
        <div
          style={{
            position: 'fixed',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            width: '18px',
            height: '18px',
            pointerEvents: 'none',
          }}
        >
          <div style={{ position: 'absolute', left: '8px', top: '0', width: '2px', height: '6px', background: '#4ade80' }} />
          <div style={{ position: 'absolute', left: '8px', bottom: '0', width: '2px', height: '6px', background: '#4ade80' }} />
          <div style={{ position: 'absolute', top: '8px', left: '0', width: '6px', height: '2px', background: '#4ade80' }} />
          <div style={{ position: 'absolute', top: '8px', right: '0', width: '6px', height: '2px', background: '#4ade80' }} />
        </div>

        <Show when={() => !input.isPointerLocked.value}>
          <div
            class="dialog-box"
            style={{ bottom: '80px', cursor: 'pointer', pointerEvents: 'auto' }}
            onClick={() => input.requestPointerLock()}
          >
            🖱 Кликните по экрану, чтобы захватить мышь (ЛКМ — огонь, WASD — движение)
          </div>
        </Show>
      </Show>

      {/* Виджет здоровья игрока (HP) в левом нижнем углу */}
      <Show when={() => menu.screenMode.value === 'playing'}>
        {() => {
          const getHpState = () => {
            void world.entityIds.value
            const p = world.getEntity('player')
            const hp = p ? Math.max(0, Math.round(p.hp.value)) : 0
            const maxHp = p?.maxHp ?? 100
            const pct = Math.min(100, Math.round((hp / maxHp) * 100))
            const color = pct > 50 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444'
            return { hp, maxHp, pct, color }
          }

          return (
            <div class="hud-hp-corner">
              <div class="hud-hp-header">
                <span class="hud-hp-label">✚ ЗДОРОВЬЕ</span>
                <span
                  class="hud-hp-value"
                  style={{ color: () => getHpState().color }}
                >
                  {() => `${getHpState().hp} / ${getHpState().maxHp}`}
                </span>
              </div>
              <div class="hud-hp-bar-track">
                <div
                  class="hud-hp-bar-fill"
                  style={{
                    width: () => `${getHpState().pct}%`,
                    background: () => getHpState().color,
                  }}
                />
              </div>
            </div>
          )
        }}
      </Show>

      <MainMenuOverlay />

      <ScenarioEditorDrawer />

      {/* <DebugOverlay /> */}

      {/* Виньетка по краям экрана: урон, критическое HP, лечение или OVERDRIVE */}
      <div
        class={() => {
          const mode = screenFlashMode.value
          const crit = isCriticalHp()
          if (mode === 'none' && !crit) return 'damage-vignette'
          const classes = ['damage-vignette', 'active']
          if (mode === 'hit') classes.push('hit-flash')
          if (mode === 'heal') classes.push('heal-flash')
          if (mode === 'overdrive') classes.push('overdrive-flash')
          if (crit && mode !== 'heal' && mode !== 'overdrive') classes.push('critical')
          return classes.join(' ')
        }}
      />
    </div>
  )
}

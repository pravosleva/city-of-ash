import { Show, inject } from '@pravosleva/reactive-engine/dom'
import { WorldService } from '~/engine/core/WorldService'
import { MenuService } from '~/engine/core/MenuService'
import { InputService } from '~/engine/core/InputService'
import { CombatService } from '~/engine/core/CombatService'
import { I18nService } from '~/engine/core/I18nService'
import { ScenarioService } from '~/engine/scenario/ScenarioService'

export const HudStatusCard = () => {
  const world = inject(WorldService)
  const menu = inject(MenuService)
  const input = inject(InputService)
  const combat = inject(CombatService)
  const i18n = inject(I18nService)
  const scenarios = inject(ScenarioService)
  const isEn = () => i18n.isEnabled && i18n.locale.value === 'en'

  const getHpState = () => {
    void world.entityIds.value
    const p = world.getEntity('player')
    const hp = p ? Math.max(0, Math.round(p.hp.value)) : 0
    const maxHp = p?.maxHp ?? 100
    const pct = Math.min(100, Math.round((hp / maxHp) * 100))
    const color = pct > 50 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444'
    return { hp, maxHp, pct, color }
  }

  const getWeaponHudState = () => {
    const w = combat.currentWeapon.value
    const isPlasma = w === 'plasma'
    const isMinigun = w === 'minigun'
    const clip = isPlasma
      ? combat.plasmaClip.value
      : isMinigun
        ? combat.minigunClip.value
        : combat.blasterClip.value
    const reserve = isPlasma
      ? combat.plasmaReserve.value
      : isMinigun
        ? combat.minigunReserve.value
        : combat.blasterReserve.value
    const clipSize = combat.WEAPON_SPECS[w].clipSize
    const reloading = combat.isReloading.value
    const progressPct = Math.round(combat.reloadProgress.value * 100)
    const clipPct = Math.min(100, Math.round((clip / Math.max(1, clipSize)) * 100))
    const accent = isPlasma ? '#a855f7' : isMinigun ? '#f59e0b' : '#38bdf8'
    const isLow = !reloading && clip <= Math.ceil(clipSize * 0.25)

    const label = isEn()
      ? w === 'blaster'
        ? 'Carbine'
        : w === 'plasma'
          ? 'Plasma'
          : 'Minigun'
      : combat.WEAPON_SPECS[w].label

    return {
      label,
      clip,
      reserve,
      reloading,
      progressPct,
      clipPct,
      accent,
      isLow,
    }
  }

  const hasOtherAmmo = () => {
    const w = combat.currentWeapon.value
    return (
      (w !== 'blaster' &&
        combat.blasterClip.value + combat.blasterReserve.value > 0) ||
      (w !== 'plasma' &&
        combat.hasPlasmaWeapon.value &&
        combat.plasmaClip.value + combat.plasmaReserve.value > 0) ||
      (w !== 'minigun' &&
        combat.hasMinigunWeapon.value &&
        combat.minigunClip.value + combat.minigunReserve.value > 0)
    )
  }

  return (
    <Show when={() => menu.screenMode.value === 'playing' && !scenarios.isCutscene.value}>
      <div class="hud-status-card">
        <div class="hud-status-section">
          <div class="hud-hp-header">
            <span class="hud-hp-label">✚ HP</span>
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

        <div class="hud-status-divider" />

        <div class="hud-status-section">
          <Show when={() => !input.isTouchDevice.value}>
            <div class="hud-weapon-slots">
              <span
                class={() =>
                  `weapon-slot-pill${combat.currentWeapon.value === 'blaster' ? ' active blaster' : ''}`
                }
              >
                {() => (isEn() ? '[ 1 ] Carbine' : '[ 1 ] Карабин')}
              </span>
              <Show when={() => combat.hasPlasmaWeapon.value}>
                <span
                  class={() =>
                    `weapon-slot-pill${combat.currentWeapon.value === 'plasma' ? ' active plasma' : ''}`
                  }
                >
                  {() => (isEn() ? '[ 2 ] Plasma' : '[ 2 ] Плазма')}
                </span>
              </Show>
              <Show when={() => combat.hasMinigunWeapon.value}>
                <span
                  class={() =>
                    `weapon-slot-pill${combat.currentWeapon.value === 'minigun' ? ' active minigun' : ''}`
                  }
                >
                  [ 3 ] Minigun
                </span>
              </Show>
            </div>
          </Show>

          <Show
            when={() => combat.isWeaponDrawn.value}
            fallback={
              <div style={{ display: 'contents' }}>
                <div class="hud-weapon-main">
                  <span class="hud-weapon-title" style={{ color: '#94a3b8' }}>
                    🕊 WEAPON
                  </span>
                  <span class="hud-ammo-counter" style={{ color: '#64748b' }}>
                    HIDDEN
                  </span>
                </div>
                <div class="hud-hp-bar-track">
                  <div
                    class="hud-hp-bar-fill"
                    style={{
                      width: '100%',
                      background: 'rgba(148, 163, 184, 0.25)',
                    }}
                  />
                </div>
              </div>
            }
          >
            <div style={{ display: 'contents' }}>
              <div class="hud-weapon-main">
                <span
                  class="hud-weapon-title"
                  style={{ color: () => getWeaponHudState().accent }}
                >
                  {() => getWeaponHudState().label.toUpperCase()}
                </span>

                <span
                  class="hud-ammo-counter"
                  style={{
                    color: () => {
                      const st = getWeaponHudState()
                      if (st.reloading) return st.accent
                      if (st.clip === 0 && st.reserve === 0) {
                        return hasOtherAmmo() ? '#f59e0b' : '#ef4444'
                      }
                      if (st.isLow) return '#f59e0b'
                      return 'var(--hud-ammo-color, #f0f6fc)'
                    },
                  }}
                >
                  {() => {
                    const st = getWeaponHudState()
                    if (st.reloading) return `↻ ${st.progressPct}%`
                    if (st.clip === 0 && st.reserve === 0) {
                      return hasOtherAmmo()
                        ? isEn()
                          ? 'SWITCH [Q]'
                          : 'СМЕНА [Q]'
                        : isEn()
                          ? '0 / 0 (EMPTY)'
                          : '0 / 0 (ПУСТО)'
                    }
                    if (st.isLow && st.reserve > 0) {
                      return `${st.clip} / ${st.reserve} [R]`
                    }
                    return `${st.clip} / ${st.reserve}`
                  }}
                </span>
              </div>

              <div class="hud-hp-bar-track">
                <div
                  class="hud-hp-bar-fill"
                  style={{
                    width: () => {
                      const st = getWeaponHudState()
                      return `${st.reloading ? st.progressPct : st.clipPct}%`
                    },
                    background: () => {
                      const st = getWeaponHudState()
                      if (st.clip === 0 && st.reserve === 0) {
                        return hasOtherAmmo() ? '#f59e0b' : '#ef4444'
                      }
                      if (st.isLow && !st.reloading) return '#f59e0b'
                      return st.accent
                    },
                  }}
                />
              </div>
            </div>
          </Show>
        </div>
      </div>
    </Show>
  )
}

import { type UiThemeId } from '../engine/core/storageVersion'
import type { LocalizedString } from '../engine/core/I18nService'

const env: Record<string, unknown> =
  (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, unknown> }).env) ||
  (typeof process !== 'undefined' ? (process.env as Record<string, unknown>) : {})

const rawPrefix = typeof env.VITE_LS_PREFIX === 'string' ? env.VITE_LS_PREFIX.trim() : ''
const rawDefaultTheme =
  typeof env.VITE_DEFAULT_UI_THEME === 'string' ? env.VITE_DEFAULT_UI_THEME.trim() : ''

export const STORAGE_PREFIX = rawPrefix || 'reactive-3d-engine'

export interface CreditEntry {
  role: LocalizedString
  name: string
}

export interface LandingFeatureEntry {
  title: LocalizedString
  desc: LocalizedString
}

export const GAME_CONFIG = {
  // ... ваши существующие поля (storageNamespace, defaultTheme, victoryBannerUrl, credits)

  landing: {
    badge: 'CITY OF ASH // NOIR',
    description: {
      ru: 'Дождь здесь не смывает грязь — он только размазывает кровь по мокрому асфальту. Пройдите по следу убитого информатора через тёмные переулки промзоны, закрытые клубы синдиката и грозовые крыши Сектора-4, чтобы добраться до тех, кто дергает за ниточки в этом городе.',
      en: 'The rain here never washes the filth away—it only smears the blood across wet asphalt. Follow the trail of a murdered informant through dark industrial alleys, underground syndicate clubs, and stormy rooftops of Sector-4 to reach those pulling the strings in this city.',
    } satisfies LocalizedString,
    features: [
      {
        title: { ru: '🌧 Атмосфера Sin City', en: '🌧 Sin City Atmosphere' },
        desc: {
          ru: 'Жёсткий монохромный контраст, ночной дождь, монологи и кроваво-красные акценты.',
          en: 'Stark monochrome contrast, night rain, inner monologues, and blood-red highlights.',
        },
      },
      {
        title: { ru: '🕵️ Детективный сюжет', en: '🕵️ Detective Storyline' },
        desc: {
          ru: 'Три взаимосвязанные главы расследования: от холодного следа в доках до дуэли на крыше.',
          en: 'Three interconnected chapters: from a cold trail at the docks to a rooftop showdown.',
        },
      },
      {
        title: { ru: '🔫 Тактические перестрелки', en: '🔫 Tactical Gunfights' },
        desc: {
          ru: 'Переключение между видом от 1-го и 3-го лица, взлом терминалов и засады чистильщиков.',
          en: 'Switch between 1st- and 3rd-person views, hack terminals, and survive cleaner ambushes.',
        },
      },
      {
        title: { ru: '🎨 Стили комиксов', en: '🎨 Comic Book Skins' },
        desc: {
          ru: 'Мгновенная смена визуального стиля: Нуар, Классический Pop-Art, Spider-Verse и тёмный брутализм.',
          en: 'Instant visual skin switching: Dark Noir, Classic Pop-Art, Spider-Verse, and Dark Brutalism.',
        },
      },
    ] satisfies LandingFeatureEntry[],
  },
} as const

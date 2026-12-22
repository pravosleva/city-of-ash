import type { LocalizedString } from '../core/I18nService'

const normalizeTitle = (rawTitle: LocalizedString): string =>
  typeof rawTitle === 'string' ? rawTitle : rawTitle.ru ?? rawTitle.en ?? ''

export interface ParsedMissionTitle {
  main: string
  sub: string | null
}

export const parseMissionTitle = (rawTitle: LocalizedString): ParsedMissionTitle => {
  const str = normalizeTitle(rawTitle)
  const primaryMatch = str.match(/\[PRIMARY=([^\]]+)\]/)
  const secondaryMatch = str.match(/\[SECONDARY=([^\]]+)\]/)

  if (primaryMatch) {
    return {
      main: primaryMatch[1].trim(),
      sub: secondaryMatch ? secondaryMatch[1].trim() : null,
    }
  }

  // Обратная совместимость для миссий без тегов [PRIMARY=...]
  const parenMatch = str.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/)
  if (parenMatch) {
    return {
      main: parenMatch[1].trim(),
      sub: parenMatch[2].trim(),
    }
  }

  return { main: str.trim(), sub: null }
}

export const formatCleanMissionTitle = (rawTitle: LocalizedString): string => {
  const parsed = parseMissionTitle(rawTitle)
  return parsed.sub ? `${parsed.main} (${parsed.sub})` : parsed.main
}

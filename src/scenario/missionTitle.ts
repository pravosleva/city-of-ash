export interface ParsedMissionTitle {
  main: string
  sub: string | null
}

export const parseMissionTitle = (rawTitle: string): ParsedMissionTitle => {
  const primaryMatch = rawTitle.match(/\[PRIMARY=([^\]]+)\]/)
  const secondaryMatch = rawTitle.match(/\[SECONDARY=([^\]]+)\]/)

  if (primaryMatch) {
    return {
      main: primaryMatch[1].trim(),
      sub: secondaryMatch ? secondaryMatch[1].trim() : null,
    }
  }

  const parenMatch = rawTitle.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/)
  if (parenMatch) {
    return { main: parenMatch[1].trim(), sub: parenMatch[2].trim() }
  }

  return { main: rawTitle.trim(), sub: null }
}

export const formatCleanMissionTitle = (rawTitle: string): string => {
  const { main, sub } = parseMissionTitle(rawTitle)
  return sub ? `${main} (${sub})` : main
}

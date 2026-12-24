export function getGameTitle(lang: string): string {
  const env = import.meta.env as Record<string, unknown>
  const normalizedLang = lang.trim().toUpperCase().replace(/[^A-Z0-9]/g, '_')

  const candidates = [
    normalizedLang ? `VITE_GAME_TITLE_${normalizedLang}` : '',
    'VITE_GAME_TITLE_EN',
    'VITE_GAME_TITLE',
  ].filter(Boolean)

  for (const key of candidates) {
    const val = env[key]
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim()
    }
  }

  return 'TACTICAL 3D SHOOTER'
}

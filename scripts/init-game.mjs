import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'

const rootDir = process.cwd()
const rl = readline.createInterface({ input, output })

function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'my-3d-game'
}

function upsertEnvVar(content, key, value) {
  const line = `${key}=${value}`
  const regex = new RegExp(`^${key}=.*$`, 'm')
  if (regex.test(content)) {
    return content.replace(regex, line)
  }
  const trimmed = content.endsWith('\n') ? content : `${content}\n`
  return `${trimmed}${line}\n`
}

async function main() {
  console.log('\n=== Инициализация новой игры на базе Reactive 3D Engine ===\n')

  const titleEn = (await rl.question('Название игры (EN) [Sector 4: Black Rain]: ')).trim() || 'Sector 4: Black Rain'
  const titleRu = (await rl.question('Название игры (RU) [Сектор 4: Чёрный дождь]: ')).trim() || 'Сектор 4: Чёрный дождь'
  const defaultSlug = slugify(titleEn)
  const slug = slugify((await rl.question(`Slug пакета и префикс localStorage [${defaultSlug}]: `)).trim() || defaultSlug)
  const theme = (await rl.question('Тема оформления по умолчанию [noir]: ')).trim() || 'noir'
  const themesList = (await rl.question(`Доступные темы через запятую [${theme}]: `)).trim() || theme
  const author = (await rl.question('Имя автора для титров [Author]: ')).trim() || 'Author'

  rl.close()

  // 1. Обновляем package.json
  const pkgPath = path.join(rootDir, 'package.json')
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
    pkg.name = slug
    pkg.version = '0.1.0'
    fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8')
  }

  // 2. Обновляем .env файлы
  const envFiles = ['.env.example', '.env.development.local', '.env.production.local']
  for (const file of envFiles) {
    const filePath = path.join(rootDir, file)
    if (!fs.existsSync(filePath) && file !== '.env.development.local') continue
    let envText = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : ''
    envText = upsertEnvVar(envText, 'VITE_GAME_TITLE_EN', titleEn)
    envText = upsertEnvVar(envText, 'VITE_GAME_TITLE_RU', titleRu)
    envText = upsertEnvVar(envText, 'VITE_LS_PREFIX', slug)
    envText = upsertEnvVar(envText, 'VITE_DEFAULT_UI_THEME', theme)
    envText = upsertEnvVar(envText, 'VITE_UI_THEMES', themesList)
    fs.writeFileSync(filePath, envText, 'utf8')
  }

  // 3. Обновляем src/game/game.config.ts (если файл существует)
  const configPath = path.join(rootDir, 'src', 'game', 'game.config.ts')
  if (fs.existsSync(configPath)) {
    let cfg = fs.readFileSync(configPath, 'utf8')
    cfg = cfg.replace(/name:\s*'Author Name'/, `name: '${author.replace(/'/g, "\\'")}'`)
    fs.writeFileSync(configPath, cfg, 'utf8')
  }

  console.log(`\nГотово! Проект настроен как "${titleEn}" (${slug}), тема: ${theme}.`)
  console.log('Следующий шаг: добавьте миссии в src/game/scenarios/ и запустите yarn dev.\n')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

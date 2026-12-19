import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const SRC_SVG = path.resolve('public/rocket-thruster.svg')
const OUT_DIR = path.resolve('public/icons')

const BG_COLOR = { r: 8, g: 12, b: 20, alpha: 1 } // #080c14

async function renderIcon(size: number, innerRatio: number, outName: string) {
  const innerSize = Math.round(size * innerRatio)
  const logoBuf = await sharp(SRC_SVG)
    .resize(innerSize, innerSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: BG_COLOR,
    },
  })
    .composite([{ input: logoBuf, gravity: 'center' }])
    .png()
    .toFile(path.join(OUT_DIR, outName))
}

async function main() {
  if (!fs.existsSync(SRC_SVG)) {
    throw new Error(`Не найден исходный логотип: ${SRC_SVG}`)
  }
  fs.mkdirSync(OUT_DIR, { recursive: true })

  await renderIcon(180, 0.76, 'apple-touch-icon.png')
  await renderIcon(192, 0.78, 'icon-192.png')
  await renderIcon(512, 0.78, 'icon-512.png')
  await renderIcon(512, 0.62, 'icon-512-maskable.png') // увеличенный отступ для maskable safe-zone

  console.log('✅ PWA-иконки успешно сгенерированы в public/icons/')
}

main()

import sharp from 'sharp'
import { mkdir, copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
await mkdir(new URL('src/assets/originals/', root), { recursive: true })
for (let image = 1; image <= 4; image++) {
  const source = fileURLToPath(new URL(`design/assets/nft-${image}.png`, root))
  await copyFile(source, new URL(`src/assets/originals/nft-${image}.png`, root))
  for (const size of [400, 800, 1200]) {
    for (const format of ['webp', 'avif']) {
      await sharp(source).resize(size, size).toFormat(format, { quality: 78 }).toFile(
        fileURLToPath(new URL(`src/assets/nft-${image}-${size}.${format}`, root)),
      )
    }
  }
}
console.log('24 variantes WebP/AVIF prontas. Originais fora do grafo de imports.')

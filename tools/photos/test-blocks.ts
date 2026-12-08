// Generates the fixture site's test photograph: three equal vertical blocks of
// white (255), mid-grey (128) and black (0), 600 × 400, prepared like every
// other photograph. Its pixels are known, so tests can assert on them.
//
//   npx tsx tools/photos/test-blocks.ts   # writes tests/fixtures/public/photos/test-blocks.jpg
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { prepare } from './prepare'

const WIDTH = 600
const HEIGHT = 400
const LEVELS = [255, 128, 0]

export async function writeTestBlocks(output: string): Promise<void> {
  const pixels = Buffer.alloc(WIDTH * HEIGHT * 3)
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      pixels.fill(LEVELS[Math.floor((x * LEVELS.length) / WIDTH)]!, (y * WIDTH + x) * 3, (y * WIDTH + x + 1) * 3)
    }
  }
  const dir = mkdtempSync(join(tmpdir(), 'test-blocks-'))
  try {
    const lossless = join(dir, 'blocks.png')
    await sharp(pixels, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } }).png().toFile(lossless)
    await prepare(lossless, output, { longEdge: WIDTH })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const output = join(import.meta.dirname, '../../tests/fixtures/public/photos/test-blocks.jpg')
  await writeTestBlocks(output)
  console.log(output)
}

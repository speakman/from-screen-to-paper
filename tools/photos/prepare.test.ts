import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { prepare } from './prepare'
import { writeTestBlocks } from './test-blocks'

/** The description of an ICC profile, from its `desc` tag (ICC v2 `desc` or v4 `mluc`). */
function iccDescription(icc: Buffer): string {
  const count = icc.readUInt32BE(128)
  for (let i = 0; i < count; i++) {
    const entry = 132 + i * 12
    if (icc.toString('latin1', entry, entry + 4) !== 'desc') continue
    const at = icc.readUInt32BE(entry + 4)
    const type = icc.toString('latin1', at, at + 4)
    if (type === 'desc') return icc.toString('latin1', at + 12, at + 12 + icc.readUInt32BE(at + 8) - 1)
    if (type === 'mluc') {
      const length = icc.readUInt32BE(at + 20)
      const offset = icc.readUInt32BE(at + 24)
      const utf16 = icc.subarray(at + offset, at + offset + length)
      return Buffer.from(utf16).swap16().toString('utf16le')
    }
  }
  throw new Error('the profile has no description')
}

/** The decoded RGB of the pixel at (x, y). */
async function pixelAt(file: string, x: number, y: number): Promise<number[]> {
  const { data } = await sharp(file).extract({ left: x, top: y, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  return [...data]
}

let dir: string
let input: string

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'photos-'))
  input = join(dir, 'p3.jpg')
  // sRGB red (200, 0, 0), stored as the Display P3 values that show it, about (184, 38, 25).
  await sharp({ create: { width: 3000, height: 2000, channels: 3, background: { r: 200, g: 0, b: 0 } } })
    .withExif({ IFD0: { Copyright: 'test' } })
    .withIccProfile('p3')
    .jpeg({ quality: 95 })
    .toFile(input)
  const meta = await sharp(input).metadata()
  if (!meta.exif || !iccDescription(meta.icc!).includes('P3')) throw new Error('the test image lacks its P3 profile or Exif')
  const { data: stored } = await sharp(input).extract({ left: 0, top: 0, width: 1, height: 1 }).keepIccProfile().raw().toBuffer({ resolveWithObject: true })
  if (stored[0]! > 190 || stored[1]! < 20) throw new Error(`the test image does not hold P3 values: ${[...stored].join(', ')}`)
})

afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe('prepare', () => {
  it('resizes to the long edge, converts to sRGB, embeds the sRGB profile and drops all other metadata', async () => {
    const output = join(dir, 'out.jpg')
    expect(await prepare(input, output, { longEdge: 1600 })).toEqual({ width: 1600, height: 1067 })
    const meta = await sharp(output).metadata()
    expect([meta.format, meta.width, meta.height]).toEqual(['jpeg', 1600, 1067])
    expect(meta.icc).toBeDefined()
    expect(iccDescription(meta.icc!)).toContain('sRGB')
    expect(meta.exif).toBeUndefined()
    expect(meta.xmp).toBeUndefined()
    expect(meta.iptc).toBeUndefined()
    const [r, g, b] = await pixelAt(output, 800, 500)
    // Converted, not merely re-tagged: re-tagging would keep the P3 values (184, 38, 25).
    expect(Math.abs(r! - 200)).toBeLessThanOrEqual(3)
    expect(g).toBeLessThanOrEqual(3)
    expect(b).toBeLessThanOrEqual(3)
  })

  it('crops before it resizes', async () => {
    const output = join(dir, 'crop.jpg')
    const size = await prepare(input, output, { longEdge: 1600, crop: { left: 500, top: 500, width: 2000, height: 1000 } })
    expect(size).toEqual({ width: 1600, height: 800 })
    const meta = await sharp(output).metadata()
    expect([meta.width, meta.height]).toEqual([1600, 800])
  })

  it('does not enlarge a picture smaller than the long edge', async () => {
    const output = join(dir, 'small.jpg')
    const size = await prepare(input, output, { longEdge: 1600, crop: { left: 0, top: 0, width: 300, height: 200 } })
    expect(size).toEqual({ width: 300, height: 200 })
  })
})

describe('the test photograph of three blocks', () => {
  const committed = join(import.meta.dirname, '../../tests/fixtures/public/photos/test-blocks.jpg')

  it.each([
    ['the committed file', () => committed],
    ['a freshly generated file', async () => {
      const output = join(dir, 'blocks.jpg')
      await writeTestBlocks(output)
      return output
    }],
  ])('%s decodes to white, mid-grey and black at the block centres and carries the sRGB profile', async (_, file) => {
    const path = await file()
    const meta = await sharp(path).metadata()
    expect([meta.format, meta.width, meta.height]).toEqual(['jpeg', 600, 400])
    expect(iccDescription(meta.icc!)).toContain('sRGB')
    for (const [x, nominal] of [[100, 255], [300, 128], [500, 0]] as const) {
      for (const channel of await pixelAt(path, x, 200)) {
        expect(Math.abs(channel - nominal), `block at x ${x}`).toBeLessThanOrEqual(1)
      }
    }
  })
})

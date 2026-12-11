import sharp from 'sharp'
import { expect, it } from 'vitest'
import { makeReferencePrint } from './reference-print'

it('builds a 1200 by 1800 sRGB JPEG with distinct highlight and shadow rows', async () => {
  const file = await makeReferencePrint('public/photos/hands.jpg')
  const metadata = await sharp(file).metadata()
  expect(metadata).toMatchObject({ format: 'jpeg', width: 1200, height: 1800, hasProfile: true })
  expect(metadata.icc?.includes(Buffer.from('sRGB')) || metadata.icc?.includes(Buffer.from('s\0R\0G\0B', 'ascii'))).toBe(true)
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true })
  const at = (x: number, y: number) => data[(y * info.width + x) * info.channels]!
  for (const [y, start] of [[1150, 0], [1350, 223]] as const) {
    for (let i = 0; i < 9; i++) expect(Math.abs(at(120 + i * 120, y) - (start + 4 * i))).toBeLessThanOrEqual(1)
  }
})

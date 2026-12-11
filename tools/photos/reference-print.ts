// The downloadable print target is rendered locally from the same prepared skin-tone photograph as the lesson.
import sharp from 'sharp'

export async function makeReferencePrint(photo: string): Promise<Buffer> {
  const width = 1200
  const height = 1800
  const pixels = Buffer.alloc(width * height * 3, 119)
  const strip = (top: number, colours: readonly (readonly number[])[]) => {
    for (let x = 60; x < width - 60; x++) {
      const colour = colours[Math.floor((x - 60) * colours.length / (width - 120))]!
      for (let y = top; y < top + 145; y++) {
        const pos = (y * width + x) * 3
        pixels[pos] = colour[0]!
        pixels[pos + 1] = colour[1]!
        pixels[pos + 2] = colour[2]!
      }
    }
  }
  const grey = (v: number) => [v, v, v]
  strip(875, Array.from({ length: 17 }, (_, i) => grey(Math.round(i * 255 / 16))))
  strip(1080, Array.from({ length: 9 }, (_, i) => grey(i * 4)))
  strip(1285, Array.from({ length: 9 }, (_, i) => grey(223 + i * 4)))
  strip(1490, [[200, 36, 45], [238, 128, 30], [231, 210, 41], [40, 154, 82], [28, 166, 172], [49, 80, 190], [160, 53, 155]])
  const hands = await sharp(photo).resize(1080, 695, { fit: 'contain', background: '#777777' }).png().toBuffer()
  return sharp(pixels, { raw: { width, height, channels: 3 } })
    .composite([{ input: hands, left: 60, top: 100 }])
    .withIccProfile('srgb').jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer()
}

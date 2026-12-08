// Prepares a photograph for `public/photos/`, offline: turned upright, cropped,
// resized to a long edge, converted to sRGB and saved as JPEG quality 85 with
// the sRGB ICC profile embedded and every other piece of metadata removed.
// The site serves the result as a plain file; Astro's image pipeline would
// strip the profile.
//
//   npm run photos:prepare -- <input> <output> [--long-edge 1600] [--crop left,top,width,height]
//
// The original stays outside the repository (`originals/` is git-ignored).
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import sharp from 'sharp'

export interface Crop {
  left: number
  top: number
  width: number
  height: number
}

/**
 * Writes `input`, prepared, to `output` and returns the output's size. A crop is
 * in pixels of the upright original. A picture smaller than `longEdge` is not
 * enlarged.
 */
export async function prepare(
  input: string,
  output: string,
  o: { longEdge: number; crop?: Crop },
): Promise<{ width: number; height: number }> {
  let image = sharp(input).autoOrient()
  if (o.crop) image = image.extract(o.crop)
  const info = await image
    .resize({ width: o.longEdge, height: o.longEdge, fit: 'inside', withoutEnlargement: true })
    .toColourspace('srgb')
    .withIccProfile('srgb')
    .jpeg({ quality: 85 })
    .toFile(output)
  return { width: info.width, height: info.height }
}

function parseCrop(value: string): Crop {
  const parts = value.split(',').map(Number)
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0)) {
    throw new Error(`--crop needs four whole numbers left,top,width,height, got "${value}"`)
  }
  const [left, top, width, height] = parts as [number, number, number, number]
  return { left, top, width, height }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { 'long-edge': { type: 'string', default: '1600' }, crop: { type: 'string' } },
  })
  const [input, output] = positionals
  const longEdge = Number(values['long-edge'])
  if (!input || !output || positionals.length !== 2 || !Number.isInteger(longEdge) || longEdge <= 0) {
    console.error('usage: npm run photos:prepare -- <input> <output> [--long-edge 1600] [--crop left,top,width,height]')
    process.exit(1)
  }
  const size = await prepare(input, output, { longEdge, ...(values.crop && { crop: parseCrop(values.crop) }) })
  console.log(`${output}: ${size.width} × ${size.height}`)
}

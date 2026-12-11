import type { Vec3 } from '../../colour/spaces'
import { srgbDecode, srgbEncode } from '../../colour/transfer'
import { toneScaled } from '../../print/mapping'
import type { PaperId } from '../../print/model'
import type { Photo } from '../../ui/photo'

export interface Adjustments { shadows: number; brightness: number }
export interface Target { x: number; y: number; width: number; height: number }

const DECODED_BYTES = Array.from({ length: 256 }, (_, value) => srgbDecode(value / 255))

function gain(peak: number, shadows: number, brightnessGain: number): number {
  return brightnessGain * (1 + 3 * shadows * (1 - peak) ** 4)
}

function writeEncoded(out: Vec3, r: number, g: number, b: number, multiplier: number) {
  out[0] = srgbEncode(Math.min(1, r * multiplier))
  out[1] = srgbEncode(Math.min(1, g * multiplier))
  out[2] = srgbEncode(Math.min(1, b * multiplier))
}

/** A colour-preserving lift that tapers away in the highlights, then an exposure change. */
export function adjustment(settings: Adjustments) {
  const brightness = 2 ** settings.brightness
  return (r: number, g: number, b: number, out: Vec3) => {
    const rl = srgbDecode(r), gl = srgbDecode(g), bl = srgbDecode(b)
    writeEncoded(out, rl, gl, bl, gain(Math.max(rl, gl, bl), settings.shadows, brightness))
  }
}

export function assessAdjustment(
  photo: Photo,
  target: Target,
  paper: PaperId,
  settings: Adjustments,
  targetDetail: number,
) {
  const { width, height, encoded } = photo
  const left = Math.floor(target.x * width)
  const top = Math.floor(target.y * height)
  const right = Math.min(width, Math.ceil((target.x + target.width) * width))
  const bottom = Math.min(height, Math.ceil((target.y + target.height) * height))
  const lightness: number[] = []
  const out: Vec3 = [0, 0, 0]
  const brightness = 2 ** settings.brightness
  let whites = 0

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const r = DECODED_BYTES[encoded[i]!]!, g = DECODED_BYTES[encoded[i + 1]!]!, b = DECODED_BYTES[encoded[i + 2]!]!
      const multiplier = gain(Math.max(r, g, b), settings.shadows, brightness)
      if (Math.min(r, g, b) * multiplier >= 1) whites++
      if (x >= left && x < right && y >= top && y < bottom) {
        writeEncoded(out, r, g, b, multiplier)
        // Gamut mapping preserves this lightness, so its tone-scaled value is sufficient.
        lightness.push(toneScaled(paper, ...out)[0])
      }
    }
  }

  lightness.sort((a, b) => a - b)
  const last = lightness.length - 1
  const detail = last < 0 ? 0 : lightness[Math.ceil(last * 0.95)]! - lightness[Math.floor(last * 0.05)]!
  const whiteShare = whites / (width * height)
  return { detail, whiteShare, pass: detail >= targetDetail && whiteShare < 0.01 }
}

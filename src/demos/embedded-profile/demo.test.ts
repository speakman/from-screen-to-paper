import { expect, test } from 'vitest'
import { srgbEncode } from '../../colour/transfer'
import { xyzToLab } from '../../colour/lab'
import { WHITE_D65 } from '../../colour/adapt'
import { mul, SRGB_TO_XYZ, type Vec3 } from '../../colour/spaces'
import { fileChannels, interpretPixel } from '../profile-maps'

const pixels: Vec3[] = [[0.35, 0.3, 0.12], [0.8, 0.3, 0.35], [0.12, 0.35, 0.55], [0.75, 0.56, 0.45]]
const chroma = (rgb: Vec3): number => {
  const [, a, b] = xyzToLab(mul(SRGB_TO_XYZ, rgb), WHITE_D65)
  return Math.hypot(a, b)
}
const modes = ['correct', 'missing'] as const

test('reading Adobe RGB correctly round-trips the source within one byte', () => {
  pixels.forEach(pixel => {
    interpretPixel(pixel, 'correct').forEach((value, i) => {
      expect(Math.abs(srgbEncode(value) - pixel[i]!)).toBeLessThan(1 / 255)
    })
  })
})

test('the first two views use the same file values without clipping', () => {
  pixels.forEach(pixel => {
    expect(fileChannels(pixel, 'correct')).toEqual(fileChannels(pixel, 'missing'))
    for (const mode of modes) expect(interpretPixel(pixel, mode).every(channel => channel >= 0 && channel <= 1)).toBe(true)
  })
})

test('reading Adobe RGB as sRGB reduces mean chroma for the sample colours', () => {
  const mean = (mode: typeof modes[number]) => pixels.reduce((sum, pixel) => sum + chroma(interpretPixel(pixel, mode)), 0) / pixels.length
  expect(mean('missing')).toBeLessThan(mean('correct'))
})

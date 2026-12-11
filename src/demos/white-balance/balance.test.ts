import { expect, it } from 'vitest'
import { srgbEncode } from '../../colour/transfer'
import type { Vec3 } from '../../colour/spaces'
import { balanceMap, fitWhite, sampledWhite, whiteAt } from './balance'

const sample: Vec3 = [159 / 255, 110 / 255, 95 / 255]
const white = sampledWhite(sample)!
const applied = (temperature: number, tint: number) => {
  const result: Vec3 = [0, 0, 0]
  balanceMap(whiteAt(temperature, tint))(...sample, result)
  return result.map(srgbEncode)
}

it('neutralises the JPEG reference at the fitted temperature and tint', () => {
  const settings = fitWhite(white)!
  const rgb = applied(settings.temperature, settings.tint)
  expect(Math.max(...rgb) - Math.min(...rgb)).toBeLessThan(3 / 255)
})

it('higher source temperature makes the same sample warmer and lower makes it cooler', () => {
  const { tint } = fitWhite(white)!
  const hot = applied(10000, tint)
  const cold = applied(2000, tint)
  expect(hot[0]!).toBeGreaterThan(hot[2]!)
  expect(cold[2]!).toBeGreaterThan(cold[0]!)
})

it('rejects a saturated red patch the available settings cannot neutralise', () => {
  expect(fitWhite(sampledWhite([193 / 255, 4 / 255, 34 / 255])!)).toBeUndefined()
})

it('can select whites at the ends of the available controls', () => {
  expect(fitWhite(whiteAt(2000, -40))).toEqual({ temperature: 2000, tint: -40 })
  expect(fitWhite(whiteAt(10000, 40))).toEqual({ temperature: 10000, tint: 40 })
})

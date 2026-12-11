import { expect, test } from 'vitest'
import type { Photo } from '../../ui/photo'
import { assessAdjustment } from './adjust'

function blocks(darkest: number, lighter: number, white: number): Photo {
  const values = [darkest, darkest, lighter, lighter, white]
  return {
    width: 5, height: 1,
    encoded: Uint8ClampedArray.from(values.flatMap((v) => [v, v, v, 255])),
  }
}

test('retains the range of tones in the selected area without clipping the rest of the picture', () => {
  const image = blocks(6, 73, 165)
  const target = { x: 0, y: 0, width: 0.8, height: 1 }
  const starter = assessAdjustment(image, target, 'matte', { shadows: 0, brightness: 0 }, 17)
  const lifted = assessAdjustment(image, target, 'matte', { shadows: 1, brightness: 0 }, 17)
  const tooBright = assessAdjustment(image, target, 'matte', { shadows: 1, brightness: 2 }, 17)
  expect(starter.pass).toBe(false)
  expect(lifted.detail).toBeGreaterThanOrEqual(17)
  expect(lifted.whiteShare).toBe(0)
  expect(lifted.pass).toBe(true)
  expect(tooBright.whiteShare).toBe(0.2)
  expect(tooBright.pass).toBe(false)
})

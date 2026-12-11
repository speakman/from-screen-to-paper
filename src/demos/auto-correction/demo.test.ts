import { expect, test } from 'vitest'
import { luminance, type Vec3 } from '../../colour/spaces'
import { xyzToLab } from '../../colour/lab'
import { WHITE_D65 } from '../../colour/adapt'
import { correction, darken } from './demo'

const colours = Uint8ClampedArray.from([
  24, 42, 18, 255, 53, 65, 50, 255, 74, 91, 60, 255, 110, 125, 115, 255,
  34, 41, 28, 255, 80, 110, 66, 255, 134, 172, 115, 255, 182, 199, 183, 255,
])
const pixels = Array.from({ length: colours.length / 4 }, (_, i): Vec3 => [
  colours[i * 4]! / 255, colours[i * 4 + 1]! / 255, colours[i * 4 + 2]! / 255,
])

test('on a dark sample the illustrative correction is deterministic and increases mean lightness', () => {
  const results = (map: typeof darken) => pixels.map(([r, g, b]) => {
    const output: Vec3 = [0, 0, 0]
    map(r, g, b, output)
    return xyzToLab([0, luminance(output), 0], WHITE_D65)[0]
  })
  const corrected = results(correction(colours))
  expect(corrected).toEqual(results(correction(colours)))
  expect(corrected.reduce((sum, value) => sum + value, 0)).toBeGreaterThan(results(darken).reduce((sum, value) => sum + value, 0))
})

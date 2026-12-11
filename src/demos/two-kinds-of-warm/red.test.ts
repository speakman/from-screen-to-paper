import { expect, it } from 'vitest'
import { WHITE_D65 } from '../../colour/adapt'
import { labToLch, xyzToLab } from '../../colour/lab'
import { mul, SRGB_TO_XYZ } from '../../colour/spaces'
import { redAt } from './red'

it('varies hue without changing lightness or chroma, within sRGB', () => {
  for (const shift of [-20, -10, 0, 10, 20]) {
    const rgb = redAt(shift)
    expect(rgb.every((value) => value > 0 && value < 1)).toBe(true)
    const [l, c, h] = labToLch(xyzToLab(mul(SRGB_TO_XYZ, rgb), WHITE_D65))
    expect(l).toBeCloseTo(54, 6)
    expect(c).toBeCloseTo(52, 6)
    expect(h).toBeCloseTo(29 + shift, 6)
  }
})

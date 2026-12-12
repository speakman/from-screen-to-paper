import Color from 'colorjs.io'
import { expect, test } from 'vitest'
import { fixedRgb, spaceLab } from '../space-values'

test.each(['srgb', 'a98rgb', 'p3'] as const)('the %s dot agrees with Color.js within 0.01 Lab', (space) => {
  const oracle = new Color(space, fixedRgb).to('lab').coords
  spaceLab(space).forEach((value, i) => expect(Math.abs(value - Number(oracle[i]))).toBeLessThan(0.01))
})

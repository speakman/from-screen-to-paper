import { expect, test } from 'vitest'
import { decision } from './demo'

test.each([
  ['srgb', 'camera', 'srgb.camera'], ['srgb', 'phone', 'srgb.phone'],
  ['adobe', 'camera', 'adobe.camera'], ['adobe', 'phone', 'adobe.phone'],
  ['unspecified', 'camera', 'unspecified.camera'], ['unspecified', 'phone', 'unspecified.phone'],
] as const)('uses the documented outcome for %s / %s', (lab, source, answer) => {
  expect(decision(lab, source)).toBe(answer)
})

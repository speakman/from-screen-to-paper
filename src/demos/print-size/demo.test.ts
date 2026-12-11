import { expect, test } from 'vitest'
import { pixelsPerInch, meetsTarget } from './demo'

test('6000 pixels across 60 cm means 254 pixels per inch', () => {
  expect(pixelsPerInch(6000, 60)).toBe(254)
})

test('the rule changes verdict at the stated density', () => {
  expect(meetsTarget(299.9)).toBe(false)
  expect(meetsTarget(300)).toBe(true)
})

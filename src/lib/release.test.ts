import { describe, expect, it } from 'vitest'
import { isReleased } from './release'

describe('isReleased', () => {
  it('is true only for exactly "true"', () => {
    expect(isReleased('true')).toBe(true)
    for (const value of [undefined, '', 'TRUE', 'True', '1', 'yes', ' true', 'true ', 'false']) {
      expect(isReleased(value), String(value)).toBe(false)
    }
  })
})

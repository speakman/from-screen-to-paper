import { expect, test } from 'vitest'
import { channelBars } from './demo'

test('each bar carries one file channel alone', () => {
  expect(channelBars([200, 100, 50])).toEqual([[200, 0, 0], [0, 100, 0], [0, 0, 50]])
})

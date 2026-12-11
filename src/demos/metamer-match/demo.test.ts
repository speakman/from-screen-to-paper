import { expect, test } from 'vitest'
import { matchAmounts, mixedResponse, responsesMatch, targetResponse, broadPower, narrowPower } from './demo'

test('a different spectrum produces the same responses with non-negative amounts', () => {
  expect(matchAmounts.every(amount => amount >= 0)).toBe(true)
  const match = mixedResponse(matchAmounts)
  match.forEach((value, i) => expect(Math.abs(value - targetResponse[i]!)).toBeLessThan(1e-6))
  expect(responsesMatch(match)).toBe(true)
  expect(broadPower(580)).toBeGreaterThan(narrowPower(580, matchAmounts))
})

test('removing the fixed blue light breaks the match', () => {
  const match = mixedResponse([matchAmounts[0], matchAmounts[1], 0])
  expect(Math.abs(match[2] - targetResponse[2]) / targetResponse[2]).toBeGreaterThan(0.02)
  expect(responsesMatch(match)).toBe(false)
})

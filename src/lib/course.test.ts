import { describe, expect, it } from 'vitest'
import { neighbours, orderedSteps, symptomPath } from './course'

// fixtures, not the real content
const modules = [
  { id: 'light', part: 'A', order: 1 },
  { id: 'start', part: 'start', order: 0 },
]
const steps = [
  { id: 'b', module: 'light', order: 2 },
  { id: 's', module: 'start', order: 0 },
  { id: 'a', module: 'light', order: 1 },
]

describe('orderedSteps', () => {
  const ordered = orderedSteps(modules as any, steps as any)

  it('orders the steps by module, then by step', () => {
    expect(ordered.map((s) => s.id)).toEqual(['s', 'a', 'b'])
  })

  it('numbers the steps by module and step, and leaves the start step without a number', () => {
    expect(ordered.map((s) => s.number)).toEqual(['', '1.1', '1.2'])
  })

  it('refuses a step whose module does not exist', () => {
    expect(() => orderedSteps(modules as any, [{ id: 'x', module: 'nowhere', order: 1 }] as any)).toThrow(/nowhere/)
  })
})

describe('neighbours', () => {
  const ordered = orderedSteps(modules as any, steps as any)

  it('gives the previous and next step', () => {
    expect(neighbours(ordered, 's').previous).toBeUndefined()
    expect(neighbours(ordered, 'a')).toMatchObject({ previous: { id: 's' }, next: { id: 'b' } })
    expect(neighbours(ordered, 'b').next).toBeUndefined()
  })
})

describe('symptomPath', () => {
  it('lists the steps of every cause in order, without repeats', () => {
    expect(symptomPath({ causes: [{ steps: ['a', 'b'] }, { steps: ['b', 'c'] }] } as any)).toEqual(['a', 'b', 'c'])
  })
})

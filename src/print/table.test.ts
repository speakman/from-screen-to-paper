import { describe, expect, it } from 'vitest'
import type { Vec3 } from '../colour/spaces'
import { printColour } from './mapping'
import { printTable, sampleTable, type PrintTable } from './table'

const linear = (r: number, g: number, b: number): Vec3 => [0.2 + 0.5 * r - 0.1 * g + 0.3 * b, 0.7 * g + 0.05 * r, 0.1 + 0.9 * b - 0.2 * r]

function tableOf(f: (r: number, g: number, b: number) => Vec3, size: number): PrintTable {
  const data = new Float32Array(size ** 3 * 3)
  for (let bi = 0; bi < size; bi++)
    for (let gi = 0; gi < size; gi++)
      for (let ri = 0; ri < size; ri++) {
        const v = f(ri / (size - 1), gi / (size - 1), bi / (size - 1))
        data.set(v, ((bi * size + gi) * size + ri) * 3)
      }
  return { size, data }
}

describe('sampleTable', () => {
  const size = 5
  const table = tableOf(linear, size)
  const out: Vec3 = [0, 0, 0]

  it('is exact on a table that is a linear function of r, g and b', () => {
    for (const [r, g, b] of [[0.13, 0.77, 0.41], [0.9, 0.05, 0.6], [0.5, 0.5, 0.5], [0.33, 0.66, 0.99], [1, 0, 0.12]] as Vec3[]) {
      sampleTable(table, r, g, b, out)
      linear(r, g, b).forEach((v, i) => expect(out[i]).toBeCloseTo(v, 6))
    }
  })

  it('returns the node value at every node', () => {
    for (let bi = 0; bi < size; bi++)
      for (let gi = 0; gi < size; gi++)
        for (let ri = 0; ri < size; ri++) {
          sampleTable(table, ri / (size - 1), gi / (size - 1), bi / (size - 1), out)
          const at = ((bi * size + gi) * size + ri) * 3
          for (let i = 0; i < 3; i++) expect(out[i]).toBe(table.data[at + i])
        }
  })
})

describe('printTable', () => {
  it('holds printColour at its 17³ nodes, red varying fastest, and is built once', () => {
    const t = printTable('lustre', 'perceptual')
    expect(t.size).toBe(17)
    expect(t.data).toHaveLength(17 ** 3 * 3)
    const at = ((3 * 17 + 7) * 17 + 12) * 3
    const expected = printColour('lustre', 'perceptual', 12 / 16, 7 / 16, 3 / 16)
    for (let i = 0; i < 3; i++) expect(t.data[at + i]).toBeCloseTo(expected[i], 6)
    expect(printTable('lustre', 'perceptual')).toBe(t)
  })
})

// The mapping of a photograph onto a paper, held as a 17 × 17 × 17 table and
// applied to each pixel by tetrahedral interpolation.
import type { Vec3 } from '../colour/spaces'
import { printColour } from './mapping'
import type { IntentId, PaperId } from './model'

/** size³ nodes of XYZ, three values each; the red index varies fastest, then green, then blue. */
export interface PrintTable {
  size: number
  data: Float32Array
}

const SIZE = 17
const built = new Map<string, PrintTable>()

/** The table for a paper and intent, built on first use and reused after. */
export function printTable(paperId: PaperId, intent: IntentId): PrintTable {
  const key = `${paperId}/${intent}`
  let table = built.get(key)
  if (!table) {
    const data = new Float32Array(SIZE ** 3 * 3)
    for (let bi = 0; bi < SIZE; bi++) {
      for (let gi = 0; gi < SIZE; gi++) {
        for (let ri = 0; ri < SIZE; ri++) {
          const xyz = printColour(paperId, intent, ri / (SIZE - 1), gi / (SIZE - 1), bi / (SIZE - 1))
          data.set(xyz, ((bi * SIZE + gi) * SIZE + ri) * 3)
        }
      }
    }
    table = { size: SIZE, data }
    built.set(key, table)
  }
  return table
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/**
 * Samples the table at encoded sRGB 0..1 into `out`. The cell around the
 * colour is split into six tetrahedra along its neutral diagonal; the colour is
 * interpolated within the one that holds it.
 */
export function sampleTable(t: PrintTable, r: number, g: number, b: number, out: Vec3): void {
  const n = t.size - 1
  const fr = clamp01(r) * n
  const fg = clamp01(g) * n
  const fb = clamp01(b) * n
  const r0 = Math.min(Math.floor(fr), n - 1)
  const g0 = Math.min(Math.floor(fg), n - 1)
  const b0 = Math.min(Math.floor(fb), n - 1)
  const dr = fr - r0
  const dg = fg - g0
  const db = fb - b0

  const sr = 3
  const sg = t.size * 3
  const sb = t.size * t.size * 3
  const base = b0 * sb + g0 * sg + r0 * sr
  const c000 = base
  const c111 = base + sr + sg + sb

  // Walk from the cell's black corner to its white corner, adding one axis at
  // a time in order of decreasing fraction.
  let first: number, second: number, w0: number, w1: number, w2: number, w3: number
  if (dr >= dg) {
    if (dg >= db) [first, second, w1, w2, w3] = [sr, sr + sg, dr - dg, dg - db, db]
    else if (dr >= db) [first, second, w1, w2, w3] = [sr, sr + sb, dr - db, db - dg, dg]
    else [first, second, w1, w2, w3] = [sb, sb + sr, db - dr, dr - dg, dg]
  } else {
    if (db >= dg) [first, second, w1, w2, w3] = [sb, sb + sg, db - dg, dg - dr, dr]
    else if (db >= dr) [first, second, w1, w2, w3] = [sg, sg + sb, dg - db, db - dr, dr]
    else [first, second, w1, w2, w3] = [sg, sg + sr, dg - dr, dr - db, db]
  }
  w0 = 1 - w1 - w2 - w3
  const d = t.data
  for (let i = 0; i < 3; i++) {
    out[i] = w0 * d[c000 + i] + w1 * d[base + first + i] + w2 * d[base + second + i] + w3 * d[c111 + i]
  }
}

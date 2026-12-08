// The reach of a paper: how far its gamut extends from the paper's neutral
// axis at a lightness and hue, computed against the surface of its dye cube.
//
// The paper's gamut is the image of the unit cube of dye amounts. Each face
// of the cube is sampled on a regular grid and split into triangles in Lab,
// relative to the reference light's white. A query cuts the triangles that
// can cross its lightness with the plane of that lightness and follows the ray
// from the axis at its hue; the nearest crossing, where the ray first leaves
// the paper, is the reach. The triangles are filed by the lightness they span,
// so a query tests only a few of them.
//
// In the dark blue-violet and at the yellow cusp, a slice of the paper at one
// lightness folds back on itself: a ray from the axis leaves the paper, crosses
// a gap and meets a thin part of it again. The reach stops at the first exit;
// what lies beyond the gap is not counted, so every colour within the reach is
// printable. Where a ray turns tangent to the surface as the hue changes, the
// reach gains or loses the part beyond the gap at once. A reach without that
// step would have to give up printable chroma beside it.
import { xyzToLab } from '../colour/lab'
import { referenceLight } from '../colour/spectral'
import { printXyz, type PaperParams } from './model'
import { REFERENCE_WHITE } from './tone'

/**
 * Samples per edge of each cube face. Doubling the density changes no reach by
 * more than 0.5, except within about 0.01° of hue of a ray tangent to the
 * surface, where the two densities place the step at slightly different hues.
 */
export const MESH_SAMPLES = 33

/** Width in lightness of the bins the triangles are filed in. */
const BIN_WIDTH = 0.5
const BIN_COUNT = Math.round(100 / BIN_WIDTH) + 1

/** Triangles of a paper's surface, nine numbers each (L, a, b of three corners), filed by lightness. */
export interface Mesh {
  readonly bins: readonly Float64Array[]
}

/** Counts the triangles a query tests, so that the cost of a query can be checked. */
export interface ReachStats {
  triangles: number
}

export function buildMesh(p: PaperParams, samples = MESH_SAMPLES): Mesh {
  const light = referenceLight()
  const n = samples - 1
  const lists: number[][] = Array.from({ length: BIN_COUNT }, () => [])
  for (let axis = 0; axis < 3; axis++) {
    for (const fixed of [0, 1]) {
      const grid: number[][][] = []
      for (let i = 0; i <= n; i++) {
        const row: number[][] = []
        for (let j = 0; j <= n; j++) {
          const amounts: [number, number, number] = [0, 0, 0]
          amounts[axis] = fixed
          amounts[(axis + 1) % 3] = i / n
          amounts[(axis + 2) % 3] = j / n
          row.push(xyzToLab(printXyz(p, amounts, light), REFERENCE_WHITE))
        }
        grid.push(row)
      }
      const file = (a: number[], b: number[], c: number[]) => {
        const lo = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) / BIN_WIDTH))
        const hi = Math.min(BIN_COUNT - 1, Math.floor(Math.max(a[0], b[0], c[0]) / BIN_WIDTH))
        for (let k = lo; k <= hi; k++) lists[k].push(...a, ...b, ...c)
      }
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          file(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1])
          file(grid[i][j], grid[i + 1][j + 1], grid[i][j + 1])
        }
      }
    }
  }
  return { bins: lists.map((list) => Float64Array.from(list)) }
}

/** Where the ray from (ox, oy) along (dx, dy) meets the segment from (x0, y0) to (x1, y1), or 0. */
function hit(ox: number, oy: number, dx: number, dy: number, x0: number, y0: number, x1: number, y1: number): number {
  const px = x0 - ox
  const py = y0 - oy
  const ex = x1 - x0
  const ey = y1 - y0
  const denom = dx * ey - dy * ex
  if (denom === 0) return 0
  const t = (px * ey - py * ex) / denom
  const s = (px * dy - py * dx) / denom
  return s >= 0 && s <= 1 && t > 0 ? t : 0
}

/** The nearest point along the ray from `axis` at a lightness and hue where the ray meets the surface, or 0 if none. */
export function meshReach(mesh: Mesh, axis: [number, number], lightness: number, hue: number, stats?: ReachStats): number {
  const bin = Math.floor(lightness / BIN_WIDTH)
  if (!(bin >= 0 && bin < BIN_COUNT)) return 0
  const tris = mesh.bins[bin]
  const rad = (hue * Math.PI) / 180
  const dx = Math.cos(rad)
  const dy = Math.sin(rad)
  const [ox, oy] = axis
  let nearest = Infinity
  const cut = [0, 0, 0, 0]
  for (let t = 0; t < tris.length; t += 9) {
    let found = 0
    for (let k = 0; k < 3; k++) {
      const p = t + 3 * k
      const q = t + 3 * ((k + 1) % 3)
      if (tris[p] >= lightness === tris[q] >= lightness) continue
      const f = (lightness - tris[p]) / (tris[q] - tris[p])
      cut[2 * found] = tris[p + 1] + f * (tris[q + 1] - tris[p + 1])
      cut[2 * found + 1] = tris[p + 2] + f * (tris[q + 2] - tris[p + 2])
      if (++found === 2) break
    }
    if (found !== 2) continue
    const distance = hit(ox, oy, dx, dy, cut[0], cut[1], cut[2], cut[3])
    if (distance > 0 && distance < nearest) nearest = distance
  }
  if (stats) stats.triangles += tris.length / 9
  return nearest === Infinity ? 0 : nearest
}

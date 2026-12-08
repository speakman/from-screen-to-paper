// Bakes the boundary tables of the papers: the largest chroma C*ab at each
// lightness and hue angle, Lab relative to the reference light's white, with
// chroma and hue measured from the paper's own neutral axis.
//
// A paper's gamut is the image of the unit cube of dye amounts. Each face of
// the cube is sampled on a regular grid and split into triangles in Lab. For
// each lightness on the table's grid, the plane of that lightness cuts the
// triangles into segments; for each hue, a ray from the neutral axis at that
// hue meets the segments, and the farthest meeting point is the largest
// chroma. No randomness and no dependence on time or machine.
//
// Usage: tsx tools/print-model/bake.ts [output directory]
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { xyzToLab } from '../../src/colour/lab'
import type { Vec3 } from '../../src/colour/spaces'
import { referenceLight } from '../../src/colour/spectral'
import { paper, PAPER_IDS, printXyz, type PaperParams } from '../../src/print/model'
import { paperAxis, REFERENCE_WHITE } from '../../src/print/tone'

export const LIGHTNESS_STEP = 2.5
export const LIGHTNESS_COUNT = 41 // 0..100
export const HUE_STEP = 2.5
export const HUE_COUNT = 144 // 0..357.5

/** Samples per edge of each cube face. */
export const FACE_SAMPLES = 65

type LabAt = (u: number, v: number, w: number) => Vec3
type Segment = [number, number, number, number]

/** Lab triangles covering the surface of the image of the unit cube. */
function surface(labAt: LabAt, samples: number): Vec3[][] {
  const n = samples - 1
  const triangles: Vec3[][] = []
  for (let axis = 0; axis < 3; axis++) {
    for (const fixed of [0, 1]) {
      const point = (i: number, j: number): Vec3 => {
        const p = [0, 0, 0]
        p[axis] = fixed
        p[(axis + 1) % 3] = i / n
        p[(axis + 2) % 3] = j / n
        return labAt(p[0], p[1], p[2])
      }
      const grid = Array.from({ length: samples }, (_, i) => Array.from({ length: samples }, (_, j) => point(i, j)))
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          triangles.push([grid[i][j], grid[i + 1][j], grid[i + 1][j + 1]])
          triangles.push([grid[i][j], grid[i + 1][j + 1], grid[i][j + 1]])
        }
      }
    }
  }
  return triangles
}

/** The segments, in the a*b* plane, where the plane of `lightness` cuts the triangles. */
function crossSection(triangles: Vec3[][], lightness: number): Segment[] {
  const segments: Segment[] = []
  for (const tri of triangles) {
    const points: [number, number][] = []
    for (let k = 0; k < 3; k++) {
      const p = tri[k]
      const q = tri[(k + 1) % 3]
      if (p[0] >= lightness === q[0] >= lightness) continue
      const t = (lightness - p[0]) / (q[0] - p[0])
      points.push([p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])])
    }
    if (points.length === 2) segments.push([points[0][0], points[0][1], points[1][0], points[1][1]])
  }
  return segments
}

/** The farthest distance from (ox, oy) along the unit direction (dx, dy) at which the ray meets a segment. */
function farthestHit(segments: Segment[], ox: number, oy: number, dx: number, dy: number): number {
  let best = 0
  for (const [sx0, sy0, sx1, sy1] of segments) {
    const x0 = sx0 - ox
    const y0 = sy0 - oy
    const ex = sx1 - sx0
    const ey = sy1 - sy0
    const denom = dx * ey - dy * ex
    if (denom === 0) continue
    // Solve t·d = p0 + s·e for the distance t along the ray and the position s on the segment.
    const t = (x0 * ey - y0 * ex) / denom
    const s = (x0 * dy - y0 * dx) / denom
    if (s >= 0 && s <= 1 && t > best) best = t
  }
  return best
}

export function paperLab(p: PaperParams): LabAt {
  const light = referenceLight()
  return (c, m, y) => xyzToLab(printXyz(p, [c, m, y], light), REFERENCE_WHITE)
}

/**
 * The exact reach of a paper along the ray from its axis at any lightness and
 * hue, for the sampled surface. Triangles are filed by the whole lightness
 * units they span, so a query only cuts the triangles that can meet its plane.
 */
export function exactReach(p: PaperParams, samples = FACE_SAMPLES): (lightness: number, hue: number) => number {
  const buckets: Vec3[][][] = Array.from({ length: 101 }, () => [])
  for (const tri of surface(paperLab(p), samples)) {
    const lo = Math.max(0, Math.floor(Math.min(tri[0][0], tri[1][0], tri[2][0])))
    const hi = Math.min(100, Math.floor(Math.max(tri[0][0], tri[1][0], tri[2][0])))
    for (let k = lo; k <= hi; k++) buckets[k].push(tri)
  }
  return (lightness, hue) => {
    const bucket = buckets[Math.min(100, Math.max(0, Math.floor(lightness)))]
    const [ox, oy] = paperAxis(p, lightness)
    const rad = (hue * Math.PI) / 180
    return farthestHit(crossSection(bucket, lightness), ox, oy, Math.cos(rad), Math.sin(rad))
  }
}

const round2 = (v: number) => Math.round(v * 100) / 100

/** The largest chroma at each lightness (rows) and hue (columns), rounded to two decimals. */
export function boundary(p: PaperParams, samples = FACE_SAMPLES): number[][] {
  const triangles = surface(paperLab(p), samples)
  return Array.from({ length: LIGHTNESS_COUNT }, (_, li) => {
    const lightness = li * LIGHTNESS_STEP
    const segments = crossSection(triangles, lightness)
    const [ox, oy] = paperAxis(p, lightness)
    return Array.from({ length: HUE_COUNT }, (_, hi) => {
      const rad = (hi * HUE_STEP * Math.PI) / 180
      // Normalise -0 to 0 so the output does not depend on the sign of a zero.
      return round2(farthestHit(segments, ox, oy, Math.cos(rad), Math.sin(rad))) + 0
    })
  })
}

function serialise(chroma: number[][]): string {
  const rows = chroma.map((row) => `    ${JSON.stringify(row)}`).join(',\n')
  return `{\n  "lightnessStep": ${LIGHTNESS_STEP},\n  "hueStep": ${HUE_STEP},\n  "chroma": [\n${rows}\n  ]\n}\n`
}

/** The contents of every boundary file, by file name. */
export function bakeBoundaries(): Record<string, string> {
  return Object.fromEntries(PAPER_IDS.map((id) => [`${id}.json`, serialise(boundary(paper(id)))]))
}

export function writeBoundaries(directory: string): void {
  mkdirSync(directory, { recursive: true })
  for (const [name, contents] of Object.entries(bakeBoundaries())) writeFileSync(join(directory, name), contents)
}

const defaultDirectory = fileURLToPath(new URL('../../src/print/boundaries/', import.meta.url))

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeBoundaries(process.argv[2] ?? defaultDirectory)
}

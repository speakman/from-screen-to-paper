// The reach of each paper and the mapping onto it, checked against the dye
// model itself rather than against the sampled surface: a colour is inside a
// paper when some amounts of the three dyes, each in 0..1, print it under the
// reference light. The amounts are found by Newton's method on `printXyz`.
import { describe, expect, it } from 'vitest'
import { labToXyz, xyzToLab } from '../colour/lab'
import type { Vec3 } from '../colour/spaces'
import { referenceLight } from '../colour/spectral'
import { axisPoint, inside, maxChroma } from './gamut'
import { printColour, toneScaled } from './mapping'
import { paper, paperBlack, paperWhite, PAPER_IDS, printXyz, type PaperId, type PaperParams } from './model'
import { seeded } from './seeded'
import { REFERENCE_WHITE } from './tone'

const light = referenceLight()

/** How far outside 0..1 a dye amount may lie and still count as inside. */
const AMOUNT_TOLERANCE = 1e-7
/** The sampled surface lies inside the true one by up to this much in chroma. */
const MESH_ALLOWANCE = 0.5

const residual = (p: PaperParams, x: Vec3, target: Vec3): Vec3 => {
  const xyz = printXyz(p, x, light)
  return [xyz[0] - target[0], xyz[1] - target[1], xyz[2] - target[2]]
}
const norm = (v: Vec3) => Math.hypot(v[0], v[1], v[2])

/** Solves J·d = −f for a 3 × 3 matrix given by columns, or null when it is singular. */
function newtonStep(columns: Vec3[], f: Vec3): Vec3 | null {
  const [c0, c1, c2] = columns
  const det = (u: Vec3, v: Vec3, w: Vec3) =>
    u[0] * (v[1] * w[2] - v[2] * w[1]) - v[0] * (u[1] * w[2] - u[2] * w[1]) + w[0] * (u[1] * v[2] - u[2] * v[1])
  const d = det(c0, c1, c2)
  if (!(Math.abs(d) > 1e-300)) return null
  const rhs: Vec3 = [-f[0], -f[1], -f[2]]
  return [det(rhs, c1, c2) / d, det(c0, rhs, c2) / d, det(c0, c1, rhs) / d]
}

/** Dye amounts that print `target` (XYZ), by damped Newton's method from `start`, or null. */
function solve(p: PaperParams, target: Vec3, start: Vec3): Vec3 | null {
  let x: Vec3 = [...start]
  let f = residual(p, x, target)
  for (let iteration = 0; iteration < 40; iteration++) {
    if (norm(f) < 1e-12) return x
    const h = 1e-7
    const columns = [0, 1, 2].map((k) => {
      const moved: Vec3 = [...x]
      moved[k] += h
      const g = residual(p, moved, target)
      return [(g[0] - f[0]) / h, (g[1] - f[1]) / h, (g[2] - f[2]) / h] as Vec3
    })
    const d = newtonStep(columns, f)
    if (!d) return null
    let step = 1
    for (;;) {
      const next = x.map((v, k) => Math.min(3, Math.max(-2, v + step * d[k]))) as Vec3
      const g = residual(p, next, target)
      if (norm(g) < norm(f) || step < 1 / 256) {
        x = next
        f = g
        break
      }
      step /= 2
    }
  }
  return norm(f) < 1e-12 ? x : null
}

const inCube = (x: Vec3) => x.every((v) => v >= -AMOUNT_TOLERANCE && v <= 1 + AMOUNT_TOLERANCE)

/** Starting points spread over the cube, for colours with no nearby solution to start from. */
const STARTS: Vec3[] = [0.2, 0.8].flatMap((c) => [0.2, 0.8].flatMap((m) => [0.2, 0.8].map((y) => [c, m, y] as Vec3)))

/**
 * Dye amounts in 0..1 that print a Lab colour, or null when there are none.
 * `near`, when given, is tried first: a solution for a neighbouring colour.
 */
function dyesFor(p: PaperParams, lab: Vec3, near?: Vec3): Vec3 | null {
  const target = labToXyz(lab, REFERENCE_WHITE)
  for (const start of near ? [near, ...STARTS] : STARTS) {
    const x = solve(p, target, start)
    if (x && inCube(x)) return x
  }
  return null
}

const toRad = (h: number) => (h * Math.PI) / 180
const along = (id: PaperId, l: number, h: number, c: number): Vec3 => {
  const [a0, b0] = axisPoint(id, l)
  return [l, a0 + c * Math.cos(toRad(h)), b0 + c * Math.sin(toRad(h))]
}

/** Inside the paper by the dye model, with the colour moved towards the axis by the mesh's allowance. */
function insideByDyes(id: PaperId, lab: Vec3): boolean {
  const [l, a, b] = lab
  const [a0, b0] = axisPoint(id, l)
  const c = Math.hypot(a - a0, b - b0)
  const h = (Math.atan2(b - b0, a - a0) * 180) / Math.PI
  return dyesFor(paper(id), along(id, l, h, Math.max(0, c - MESH_ALLOWANCE))) !== null
}

/** How far outside the cube a set of dye amounts lies, in amount. */
const violation = (x: Vec3) => Math.max(0, ...x.map((v) => -v), ...x.map((v) => v - 1))

/**
 * An upper bound on the distance (ΔE*ab) from a Lab colour to the nearest
 * colour the dyes print; 0 when it is printed. A colour just outside the paper
 * is printed by amounts just outside the cube: the amount that lies furthest
 * outside is set to its bound, and the other two are fitted to the colour by
 * Gauss–Newton on that face of the cube. The result is the distance to a
 * colour the dyes print, so it never understates.
 *
 * `near`, when given, is tried first: a solution for a neighbouring colour.
 * When it converges, the cube is left or entered from there; otherwise every
 * start is tried. Infinity when no solve converges.
 */
function distanceOutside(id: PaperId, lab: Vec3, near?: Vec3): { distance: number; amounts: Vec3 | null } {
  const p = paper(id)
  const target = labToXyz(lab, REFERENCE_WHITE)
  const nearby = near ? solve(p, target, near) : null
  const solutions: Vec3[] = nearby ? [nearby] : []
  if (!nearby) {
    for (const start of STARTS) {
      const x = solve(p, target, start)
      if (!x) continue
      if (inCube(x)) return { distance: 0, amounts: x }
      solutions.push(x)
    }
  }
  if (solutions.length === 0) return { distance: Infinity, amounts: null }
  const x = solutions.reduce((best, s) => (violation(s) < violation(best) ? s : best))
  if (inCube(x)) return { distance: 0, amounts: x }
  const fixed = [0, 1, 2].reduce((worst, k) => (Math.max(-x[k], x[k] - 1) > Math.max(-x[worst], x[worst] - 1) ? k : worst), 0)
  const free = [0, 1, 2].filter((k) => k !== fixed)
  let y = x.map((v) => Math.min(1, Math.max(0, v))) as Vec3
  const labOf = (amounts: Vec3) => xyzToLab(printXyz(p, amounts, light), REFERENCE_WHITE)
  const gap = (amounts: Vec3) => {
    const q = labOf(amounts)
    return Math.hypot(q[0] - lab[0], q[1] - lab[1], q[2] - lab[2])
  }
  let best = gap(y)
  for (let iteration = 0; iteration < 30; iteration++) {
    const q = labOf(y)
    const r = [q[0] - lab[0], q[1] - lab[1], q[2] - lab[2]]
    const columns = free.map((k) => {
      const moved: Vec3 = [...y]
      moved[k] += 1e-7
      const m = labOf(moved)
      return [0, 1, 2].map((j) => (m[j] - q[j]) / 1e-7)
    })
    const dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
    const [a, b, c] = [dot(columns[0], columns[0]), dot(columns[0], columns[1]), dot(columns[1], columns[1])]
    const [g0, g1] = [dot(columns[0], r), dot(columns[1], r)]
    const det = a * c - b * b
    if (!(Math.abs(det) > 1e-300)) break
    const step = [-(c * g0 - b * g1) / det, -(a * g1 - b * g0) / det]
    let scale = 1
    let improved = false
    while (scale >= 1 / 1024) {
      const next: Vec3 = [...y]
      free.forEach((k, i) => (next[k] = Math.min(1, Math.max(0, next[k] + scale * step[i]))))
      const g = gap(next)
      if (g < best) {
        best = g
        y = next
        improved = true
        break
      }
      scale /= 2
    }
    if (!improved) break
  }
  return { distance: best, amounts: x }
}

/** How far outside the paper an output may lie: well within the mesh's own error. */
const OUTSIDE_LIMIT = 0.1

const WALK_STEP = 0.5

/**
 * Whether a colour on the ray is printed, following the dye amounts from a
 * neighbouring colour on the same ray. Where the amounts converge, the colour
 * is printed exactly when they lie in 0..1; only where they do not converge
 * are the other starts tried. The amounts found are returned as well.
 */
function printedFrom(p: PaperParams, lab: Vec3, near: Vec3): { printed: boolean; amounts: Vec3 } {
  const x = solve(p, labToXyz(lab, REFERENCE_WHITE), near)
  if (x) return { printed: inCube(x), amounts: x }
  const found = dyesFor(p, lab)
  return { printed: found !== null, amounts: found ?? near }
}

/**
 * The first chroma, walking outwards from the paper's axis at a lightness and
 * hue in steps of `WALK_STEP`, at which the dye amounts that print the colour
 * leave 0..1; found to within 0.01 by bisection in the last step.
 */
function firstExit(id: PaperId, l: number, h: number): number {
  const p = paper(id)
  let x = dyesFor(p, along(id, l, h, 0))
  if (!x) throw new Error(`${id}: no dye amounts print the axis at L ${l}`)
  let c = 0
  for (;;) {
    const next = printedFrom(p, along(id, l, h, c + WALK_STEP), x)
    if (!next.printed) break
    x = next.amounts
    c += WALK_STEP
  }
  let lo = c
  let hi = c + WALK_STEP
  while (hi - lo > 0.01) {
    const mid = (lo + hi) / 2
    const found = printedFrom(p, along(id, l, h, mid), x)
    if (found.printed) {
      lo = mid
      x = found.amounts
    } else hi = mid
  }
  return (lo + hi) / 2
}

const lightnessRange = (id: PaperId): [number, number] => {
  const p = paper(id)
  return [xyzToLab(paperBlack(p, light), REFERENCE_WHITE)[0], xyzToLab(paperWhite(p, light), REFERENCE_WHITE)[0]]
}

/**
 * The regions where a slice of the paper at one lightness folds back on
 * itself, so that a ray from the axis leaves the paper and meets it again:
 * the dark blue-violet, and the yellow cusp. Lightness, then hue, as ranges.
 */
const FOLDS: Record<PaperId, [[number, number], [number, number]][]> = {
  glossy: [
    [
      [6, 20],
      [281, 304],
    ],
    [
      [76, 86],
      [77, 87],
    ],
  ],
  lustre: [
    [
      [9, 22],
      [281, 304],
    ],
    [
      [76, 86],
      [77, 87],
    ],
  ],
  matte: [
    [
      [26, 32],
      [281, 304],
    ],
    [
      [76, 86],
      [77, 87],
    ],
  ],
}

/** Seeded lightness–hue pairs across the paper's range, and a grid over its folds. */
function queries(id: PaperId): [number, number][] {
  const [blackL, whiteL] = lightnessRange(id)
  const random = seeded(41)
  const points: [number, number][] = Array.from({ length: 60 }, () => [blackL + 0.5 + (whiteL - blackL - 1) * random(), 360 * random()])
  for (const [[l0, l1], [h0, h1]] of FOLDS[id]) {
    for (let l = l0; l <= l1; l += 2) {
      if (l <= blackL || l >= whiteL) continue
      for (let h = h0; h <= h1; h += 2.5) points.push([l, h])
    }
  }
  return points
}

describe.each(PAPER_IDS)('the reach of the %s paper, against the dye model', (id) => {
  const points = queries(id)

  it('is the first exit from the axis', () => {
    for (const [l, h] of points) {
      expect(Math.abs(maxChroma(id, l, h) - firstExit(id, l, h)), `L ${l}, hue ${h}`).toBeLessThanOrEqual(0.5)
    }
  }, 60_000)

  it('calls a colour inside only where the dye model prints it', () => {
    for (const [l, h] of points) {
      const reach = maxChroma(id, l, h)
      // Points out to well beyond the reach: those that inside() accepts must be printable.
      for (let c = 2; c <= reach + 60; c += 4) {
        const lab = along(id, l, h, c)
        if (inside(id, lab)) expect(insideByDyes(id, lab), `L ${l}, hue ${h}, chroma ${c}`).toBe(true)
      }
    }
  }, 60_000)
})

describe('the reach of the glossy paper where its dark blue-violet folds back', () => {
  it('ends at the first exit, about 45.7, at L 16 and hue 303.5', () => {
    const exit = firstExit('glossy', 16, 303.5)
    expect(Math.abs(exit - 45.7)).toBeLessThanOrEqual(0.5)
    expect(Math.abs(maxChroma('glossy', 16, 303.5) - exit)).toBeLessThanOrEqual(0.5)
  })

  it('calls chroma 70 at L 16 and hue 303.5 outside, as the dye model does', () => {
    const lab = along('glossy', 16, 303.5, 70)
    expect(insideByDyes('glossy', lab)).toBe(false)
    expect(inside('glossy', lab)).toBe(false)
  })

  it('changes by at most 1 per 0.1° of hue from 302° to 306° at L 16', () => {
    let previous = maxChroma('glossy', 16, 302)
    for (let tenths = 3021; tenths <= 3060; tenths++) {
      const reach = maxChroma('glossy', 16, tenths / 10)
      expect(Math.abs(reach - previous), `hue ${tenths / 10}`).toBeLessThanOrEqual(1)
      previous = reach
    }
  })
})

const RAMPS: [string, (v: number) => Vec3][] = [
  ['rgb(0, 0, B)', (v) => [0, 0, v]],
  ['rgb(R, 0, 110)', (v) => [v, 0, 110 / 255]],
]

describe.each(PAPER_IDS)('the mapping onto the %s paper, against the dye model', (id) => {
  /** Chroma about the paper's axis. */
  const chroma = ([l, a, b]: Vec3) => {
    const [a0, b0] = axisPoint(id, l)
    return Math.hypot(a - a0, b - b0)
  }

  // Measured as the distance to the nearest printable colour rather than along
  // the ray: where a ray from the axis meets the surface almost tangentially, a
  // tiny error of the sampled surface moves the exit far along the ray.
  // Both intents often give the same colour; its distance is computed once.
  const distances = new Map<string, number>()
  it.each(['relative', 'perceptual'] as const)("puts every 8-bit value of two blue ramps on the paper with '%s'", (intent) => {
    for (const [name, rgb] of RAMPS) {
      let near: Vec3 | undefined
      for (let v = 0; v <= 255; v++) {
        const before = toneScaled(id, ...rgb(v / 255))
        const after = xyzToLab(printColour(id, intent, ...rgb(v / 255)), REFERENCE_WHITE)
        const key = after.join()
        let distance = distances.get(key)
        if (distance === undefined) {
          const found = distanceOutside(id, after, near)
          distance = found.distance
          near = found.amounts ?? undefined
          distances.set(key, distance)
        }
        expect(distance, `${name}, ${v}`).toBeLessThanOrEqual(OUTSIDE_LIMIT)
        expect(chroma(after), `${name}, ${v}`).toBeLessThanOrEqual(chroma(before) + 1e-9)
      }
    }
  }, 60_000)

  it("prints rgb(R, 0, 110) without steps with 'relative'", () => {
    let previous = chroma(xyzToLab(printColour(id, 'relative', 0, 0, 110 / 255), REFERENCE_WHITE))
    for (let r = 1; r <= 255; r++) {
      const c = chroma(xyzToLab(printColour(id, 'relative', r / 255, 0, 110 / 255), REFERENCE_WHITE))
      expect(Math.abs(c - previous), `R ${r}`).toBeLessThanOrEqual(1)
      previous = c
    }
  })
})

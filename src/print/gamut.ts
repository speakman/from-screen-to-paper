// The largest chroma C*ab a gamut reaches at a lightness and hue angle, Lab
// relative to the reference light's white. Chroma and hue are measured from
// the gamut's neutral axis: for a paper, and for sRGB tone-scaled onto it, the
// paper's own axis (its tinted greys); for sRGB, the Lab origin.
//
// For the papers it is read from the committed boundary tables, baked by
// tools/print-model/bake.ts. For sRGB, plain or tone-scaled onto a paper, it
// is computed directly: both are a cube in linear light, so a colour is inside
// when its linear RGB lies in 0..1, and the tone scaling is an invertible
// affine map of XYZ.
//
// Values of `maxChroma` for different gamuts are measured about different
// centres, so they must not be subtracted from one another: at the same
// lightness and hue they lie on two different rays. To compare two gamuts use
// `reachBeyond`, which works in one frame.
import { bradford, WHITE_D65 } from '../colour/adapt'
import { labToXyz, xyzToLab } from '../colour/lab'
import { mul, mulMat, XYZ_TO_SRGB, type Vec3 } from '../colour/spaces'
import glossy from './boundaries/glossy.json'
import lustre from './boundaries/lustre.json'
import matte from './boundaries/matte.json'
import { paper, type PaperId } from './model'
import { paperAxis, paperEnds, REFERENCE_WHITE } from './tone'

export type GamutId = PaperId | 'srgb' | `screen-on-${PaperId}`

const LIGHTNESS_STEP = 2.5
const HUE_STEP = 2.5
const LIGHTNESS_COUNT = 41
const HUE_COUNT = 144

interface BoundaryFile {
  lightnessStep: number
  hueStep: number
  chroma: number[][]
}

/** Checks the shape of a boundary file, so that a malformed file fails on load rather than in a lookup. */
function parseBoundary(id: PaperId, data: BoundaryFile): number[][] {
  const ok =
    data.lightnessStep === LIGHTNESS_STEP &&
    data.hueStep === HUE_STEP &&
    data.chroma.length === LIGHTNESS_COUNT &&
    data.chroma.every((row) => row.length === HUE_COUNT && row.every((v) => Number.isFinite(v) && v >= 0))
  if (!ok) throw new Error(`Boundary file "${id}" does not hold a ${LIGHTNESS_COUNT} × ${HUE_COUNT} table of chroma`)
  return data.chroma
}

const TABLES: Record<PaperId, number[][]> = {
  glossy: parseBoundary('glossy', glossy),
  lustre: parseBoundary('lustre', lustre),
  matte: parseBoundary('matte', matte),
}

const isPaper = (of: GamutId): of is PaperId => of === 'glossy' || of === 'lustre' || of === 'matte'
const paperOf = (of: Exclude<GamutId, 'srgb'>): PaperId => (isPaper(of) ? of : (of.slice('screen-on-'.length) as PaperId))

/** The lightness of each paper's black and white. */
const RANGE: Record<PaperId, [number, number]> = Object.fromEntries(
  (['glossy', 'lustre', 'matte'] as const).map((id) => {
    const { black, white } = paperEnds(paper(id))
    return [id, [xyzToLab(black, REFERENCE_WHITE)[0], xyzToLab(white, REFERENCE_WHITE)[0]]]
  }),
) as Record<PaperId, [number, number]>

/** A grid position within rounding error of a node is taken as the node. */
function snap(position: number): number {
  const node = Math.round(position)
  return Math.abs(position - node) < 1e-9 ? node : position
}

/**
 * Between the nodes the value is conservative: it may fall short of the
 * boundary but does not overstate it, so a colour mapped to it stays on the
 * paper. In hue the smaller of the two neighbouring nodes is taken, because the
 * boundary has cliffs in hue. In lightness the two rows are blended linearly
 * only where the boundary bends outwards at both hue nodes, judged from the
 * rows above and below the cell: there a straight line between the rows lies
 * inside. Elsewhere (near the blue-violet cusp, for instance) and within one
 * step of the paper's black or white, where the solid narrows to a point, the
 * smaller row is taken. Beyond the black and the white the paper reaches
 * nothing.
 */
function fromTable(id: PaperId, lightness: number, hue: number): number {
  const [blackL, whiteL] = RANGE[id]
  if (!(lightness >= blackL && lightness <= whiteL)) return 0
  const table = TABLES[id]
  const lf = snap(lightness / LIGHTNESS_STEP)
  const l0 = Math.min(Math.floor(lf), LIGHTNESS_COUNT - 2)
  const l1 = l0 + 1
  const tl = lf - l0
  const hf = snap((((hue % 360) + 360) % 360) / HUE_STEP)
  const h0 = Math.floor(hf) % HUE_COUNT
  const h1 = hf === Math.floor(hf) ? h0 : (h0 + 1) % HUE_COUNT
  const row = (l: number) => Math.min(table[l][h0], table[l][h1])
  if (tl === 0) return row(l0)
  const smaller = Math.min(row(l0), row(l1))
  const nearEnd = l0 * LIGHTNESS_STEP < blackL + LIGHTNESS_STEP || l1 * LIGHTNESS_STEP > whiteL - LIGHTNESS_STEP
  if (nearEnd || l0 < 1 || l1 + 1 >= LIGHTNESS_COUNT) return smaller
  const bendsOutwards = (h: number) =>
    2 * table[l0][h] >= table[l0 - 1][h] + table[l1][h] && 2 * table[l1][h] >= table[l0][h] + table[l1 + 1][h]
  if (!bendsOutwards(h0) || !bendsOutwards(h1)) return smaller
  return (1 - tl) * row(l0) + tl * row(l1)
}

/** XYZ relative to the reference white to linear sRGB, adapting to D65. */
const REFERENCE_TO_SRGB = mulMat(XYZ_TO_SRGB, bradford(REFERENCE_WHITE, WHITE_D65))
const EPSILON = 1e-9

function inSrgb(xyz: Vec3): boolean {
  return mul(REFERENCE_TO_SRGB, xyz).every((v) => v >= -EPSILON && v <= 1 + EPSILON)
}

/** The inverse of the tone scaling onto a paper: paper XYZ back to the screen's XYZ. */
function untoneScaled(id: PaperId, xyz: Vec3): Vec3 {
  const { white, black } = paperEnds(paper(id))
  return [0, 1, 2].map((i) => ((xyz[i] - black[i]) * REFERENCE_WHITE[i]) / (white[i] - black[i])) as Vec3
}

/** The point of the gamut's neutral axis at a lightness, as a* and b*. */
export function axisPoint(of: GamutId, lightness: number): [number, number] {
  return of === 'srgb' ? [0, 0] : paperAxis(paper(paperOf(of)), lightness)
}

/**
 * Whether a Lab colour is inside the gamut. For sRGB, plain or tone-scaled,
 * the test is exact. For a paper it uses `maxChroma`, which is conservative
 * between the table's nodes: a colour near the boundary may be called outside,
 * and a colour called inside lies at most 1 beyond the paper's boundary (the
 * tests check every cell centre and 40,000 seeded points per paper).
 */
export function inside(of: GamutId, lab: Vec3): boolean {
  if (isPaper(of)) {
    const [l, a, b] = lab
    const [a0, b0] = axisPoint(of, l)
    const hue = (Math.atan2(b - b0, a - a0) * 180) / Math.PI
    const [blackL, whiteL] = RANGE[of]
    // The neutral axis itself is inside across the paper's range of lightness.
    return l >= blackL - EPSILON && l <= whiteL + EPSILON && Math.hypot(a - a0, b - b0) <= maxChroma(of, l, hue) + EPSILON
  }
  const xyz = labToXyz(lab, REFERENCE_WHITE)
  return inSrgb(of === 'srgb' ? xyz : untoneScaled(paperOf(of), xyz))
}

/** The coarse march starts beyond any chroma sRGB reaches and steps inwards. */
const MARCH_FROM = 180
const MARCH_STEP = 10
const BISECTIONS = 21

/**
 * The farthest chroma along the ray from `axis` at a lightness and hue that is
 * inside, found by a coarse march from outside inwards to the first inside
 * point and then by bisection: at most 40 inside tests.
 */
export function reachAlongRay(isInside: (lab: Vec3) => boolean, axis: [number, number], lightness: number, hue: number): number {
  if (!(lightness > 0 && lightness < 100)) return 0
  const rad = (hue * Math.PI) / 180
  const at = (c: number) => isInside([lightness, axis[0] + c * Math.cos(rad), axis[1] + c * Math.sin(rad)])
  let c = MARCH_FROM
  while (c >= 0 && !at(c)) c -= MARCH_STEP
  if (c < 0) return 0
  let lo = c
  let hi = c + MARCH_STEP
  for (let i = 0; i < BISECTIONS; i++) {
    const mid = (lo + hi) / 2
    if (at(mid)) lo = mid
    else hi = mid
  }
  return lo
}

/**
 * The largest chroma, measured from the gamut's axis, at a lightness and hue.
 * For a paper it is conservative between the table's nodes (see `fromTable`);
 * an outline drawn of a paper's gamut should use the node values only, at
 * multiples of 2.5 in lightness and in hue.
 */
export function maxChroma(of: GamutId, lightness: number, hueDegrees: number): number {
  if (isPaper(of)) return fromTable(of, lightness, hueDegrees)
  return reachAlongRay((lab) => inside(of, lab), axisPoint(of, lightness), lightness, hueDegrees)
}

/**
 * How far one gamut reaches beyond another, in one frame. The boundary point
 * of `of` at a lightness and at a hue about its own axis is taken as an
 * absolute Lab colour; the result is its distance from `over`'s axis point
 * minus `over`'s reach along the ray from that axis point through it. It is
 * positive when the point lies beyond `over`, and 0 or less when it is inside.
 * Where `of` has no colour at that lightness it reaches beyond nothing: 0.
 */
export function reachBeyond(of: GamutId, over: GamutId, lightness: number, hue: number): number {
  const [lowest, highest] = of === 'srgb' ? [0, 100] : RANGE[paperOf(of)]
  if (!(lightness >= lowest && lightness <= highest)) return 0
  const [a0, b0] = axisPoint(of, lightness)
  const reach = maxChroma(of, lightness, hue)
  const rad = (hue * Math.PI) / 180
  const [a1, b1] = axisPoint(over, lightness)
  const da = a0 + reach * Math.cos(rad) - a1
  const db = b0 + reach * Math.sin(rad) - b1
  const distance = Math.hypot(da, db)
  if (distance === 0) return -maxChroma(over, lightness, hue)
  let towards = (Math.atan2(db, da) * 180) / Math.PI
  if (towards < 0) towards += 360
  return distance - maxChroma(over, lightness, towards)
}

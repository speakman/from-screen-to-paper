// The largest chroma C*ab a gamut reaches at a lightness and hue angle, Lab
// relative to the reference light's white. Chroma and hue are measured from
// the gamut's neutral axis: for a paper, and for sRGB tone-scaled onto it, the
// paper's own axis (its tinted greys); for sRGB, the Lab origin.
//
// For the papers it is computed along the ray against the surface of the
// paper's dye cube (see reach.ts). For sRGB, plain or tone-scaled onto a paper, it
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
import { paper, type PaperId } from './model'
import { buildMesh, meshReach, type Mesh } from './reach'
import { paperAxis, paperEnds, REFERENCE_WHITE } from './tone'

export type GamutId = PaperId | 'srgb' | `screen-on-${PaperId}`

const isPaper = (of: GamutId): of is PaperId => of === 'glossy' || of === 'lustre' || of === 'matte'
const paperOf = (of: Exclude<GamutId, 'srgb'>): PaperId => (isPaper(of) ? of : (of.slice('screen-on-'.length) as PaperId))

/** The lightness of each paper's black and white. */
const RANGE: Record<PaperId, [number, number]> = Object.fromEntries(
  (['glossy', 'lustre', 'matte'] as const).map((id) => {
    const { black, white } = paperEnds(paper(id))
    return [id, [xyzToLab(black, REFERENCE_WHITE)[0], xyzToLab(white, REFERENCE_WHITE)[0]]]
  }),
) as Record<PaperId, [number, number]>

const meshes = new Map<PaperId, Mesh>()

/**
 * The surface of a paper's dye cube, built on first use and reused after. The
 * mesh and its list of bins are frozen; typed arrays cannot be, and the
 * triangles in them are only ever read, by `meshReach`.
 */
export function paperMesh(id: PaperId): Mesh {
  let mesh = meshes.get(id)
  if (!mesh) {
    const { bins } = buildMesh(paper(id))
    mesh = Object.freeze({ bins: Object.freeze(bins) })
    meshes.set(id, mesh)
  }
  return mesh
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
 * the test is exact. For a paper it compares the colour's distance from the
 * paper's axis with the paper's reach on the sampled surface of its dye cube.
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
 * Beyond a paper's black and white it is 0.
 */
export function maxChroma(of: GamutId, lightness: number, hueDegrees: number): number {
  if (isPaper(of)) {
    const [blackL, whiteL] = RANGE[of]
    if (!(lightness >= blackL && lightness <= whiteL)) return 0
    return meshReach(paperMesh(of), axisPoint(of, lightness), lightness, hueDegrees)
  }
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

// The largest chroma C*ab a gamut reaches at a lightness and hue angle, Lab
// relative to the reference light's white, measured along the ray from the
// neutral axis at that hue (the farthest point on the ray that is inside).
//
// For the papers it is read from the committed boundary tables, baked by
// tools/print-model/bake.ts, and interpolated bilinearly between the nodes.
// For sRGB, plain or tone-scaled onto a paper, it is computed directly: both
// are a cube in linear light, so a colour is inside when its linear RGB lies
// in 0..1, and the tone scaling is an invertible affine map of XYZ.
import { bradford, WHITE_D65 } from '../colour/adapt'
import { labToXyz, lchToLab } from '../colour/lab'
import { mul, mulMat, XYZ_TO_SRGB, type Vec3 } from '../colour/spaces'
import glossy from './boundaries/glossy.json'
import lustre from './boundaries/lustre.json'
import matte from './boundaries/matte.json'
import { paper, PAPER_IDS, type PaperId } from './model'
import { paperEnds, REFERENCE_WHITE } from './tone'

export type GamutId = PaperId | 'srgb' | `screen-on-${PaperId}`

const LIGHTNESS_STEP = 2.5
const HUE_STEP = 5
const LIGHTNESS_COUNT = 41
const HUE_COUNT = 72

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

function fromTable(table: number[][], lightness: number, hue: number): number {
  if (!(lightness >= 0 && lightness <= 100)) return 0
  const lf = Math.min(lightness / LIGHTNESS_STEP, LIGHTNESS_COUNT - 1)
  const l0 = Math.min(Math.floor(lf), LIGHTNESS_COUNT - 2)
  const tl = lf - l0
  const hf = (((hue % 360) + 360) % 360) / HUE_STEP
  const h0 = Math.floor(hf) % HUE_COUNT
  const h1 = (h0 + 1) % HUE_COUNT
  const th = hf - Math.floor(hf)
  const row = (l: number) => (1 - th) * table[l][h0] + th * table[l][h1]
  return (1 - tl) * row(l0) + tl * row(l0 + 1)
}

/** XYZ relative to the reference white to linear sRGB, adapting to D65. */
const REFERENCE_TO_SRGB = mulMat(XYZ_TO_SRGB, bradford(REFERENCE_WHITE, WHITE_D65))
const EPSILON = 1e-9

function inSrgb(xyz: Vec3): boolean {
  return mul(REFERENCE_TO_SRGB, xyz).every((v) => v >= -EPSILON && v <= 1 + EPSILON)
}

/** The inverse of the tone scaling onto a paper: paper XYZ back to the screen's XYZ. */
function untoneScaled(id: PaperId): (xyz: Vec3) => Vec3 {
  const { white, black } = paperEnds(paper(id))
  return (xyz) => [0, 1, 2].map((i) => ((xyz[i] - black[i]) * REFERENCE_WHITE[i]) / (white[i] - black[i])) as Vec3
}

const INSIDE: Record<Exclude<GamutId, PaperId>, (xyz: Vec3) => boolean> = {
  srgb: inSrgb,
  ...(Object.fromEntries(
    PAPER_IDS.map((id) => {
      const untone = untoneScaled(id)
      return [`screen-on-${id}`, (xyz: Vec3) => inSrgb(untone(xyz))]
    }),
  ) as Record<`screen-on-${PaperId}`, (xyz: Vec3) => boolean>),
}

/** Steps along the ray are fine enough not to step over a sliver of the gamut; bisection refines the last one. */
const MARCH_STEP = 0.5
const MARCH_LIMIT = 200

function alongRay(inside: (xyz: Vec3) => boolean, lightness: number, hue: number): number {
  if (!(lightness > 0 && lightness < 100)) return 0
  const at = (c: number) => inside(labToXyz(lchToLab([lightness, c, hue]), REFERENCE_WHITE))
  let last = -1
  for (let c = 0; c <= MARCH_LIMIT; c += MARCH_STEP) if (at(c)) last = c
  if (last < 0) return 0
  let lo = last
  let hi = last + MARCH_STEP
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (at(mid)) lo = mid
    else hi = mid
  }
  return lo
}

export function maxChroma(of: GamutId, lightness: number, hueDegrees: number): number {
  if (of === 'glossy' || of === 'lustre' || of === 'matte') return fromTable(TABLES[of], lightness, hueDegrees)
  return alongRay(INSIDE[of], lightness, hueDegrees)
}

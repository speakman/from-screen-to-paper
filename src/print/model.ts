// A generic print: three dyes on paper.
//
// The reflectance of a print at each wavelength is
//
//   R(λ) = surface + (1 − surface) · base(λ) · 10^−(c·Dc(λ) + m·Dm(λ) + y·Dy(λ))
//
// where `surface` is the light reflected at the top surface before it reaches
// any dye, `base` is the reflectance of the bare paper, and each D is the
// density of one dye at full amount, a sum of Gaussian lobes. Densities add.
// The surface term sets the floor that no amount of dye can go below.
import type { Vec3 } from '../colour/spaces'
import { GRID_SIZE, GRID_START, GRID_STEP, reflectedXyz, type Spectrum } from '../colour/spectral'
import glossy from './papers/glossy.json'
import lustre from './papers/lustre.json'
import matte from './papers/matte.json'

export type PaperId = 'glossy' | 'lustre' | 'matte'
export type IntentId = 'relative' | 'perceptual'

export const PAPER_IDS: readonly PaperId[] = ['glossy', 'lustre', 'matte']

/**
 * A Gaussian absorption band: centre and width (standard deviation) in nm,
 * peak density at full amount. `widthBelow`, when given, is the width on the
 * short-wavelength side, for a band that falls off more steeply on one side.
 */
export interface Lobe {
  centre: number
  width: number
  height: number
  widthBelow?: number
}

export interface PaperParams {
  id: PaperId
  /** Reflectance of the bare paper: overall level, warm/cool tilt, lift at short wavelengths. */
  base: { level: number; tilt: number; blueLift: number }
  /** Share of light reflected at the surface regardless of dye. */
  surface: number
  /** Each dye's main lobe and its unwanted absorptions. */
  dyes: { c: Lobe[]; m: Lobe[]; y: Lobe[] }
  /**
   * Values the parameters reproduce: the paper white (Lab relative to the
   * reference light's white), the lightness of the full black, and the
   * published maximum-density aims of the full black, Status A red, green and
   * blue, taken here near 620, 530 and 440 nm.
   */
  targets: { whiteLab: Vec3; blackL: number; density: Vec3 }
  sources: { claim: string; url: string }[]
  /** How the parameters were chosen, and which values are judgements. */
  notes: string[]
}

function fail(id: string, what: string): never {
  throw new Error(`Paper file "${id}": ${what}`)
}

function finite(id: string, what: string, value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(id, `${what} must be a finite number`)
  return value
}

function lobes(id: string, what: string, value: unknown): Lobe[] {
  if (!Array.isArray(value) || value.length === 0) fail(id, `${what} must be a non-empty list of lobes`)
  return value.map((lobe: { centre?: unknown; width?: unknown; height?: unknown; widthBelow?: unknown }, i) => {
    const width = finite(id, `${what}[${i}].width`, lobe.width)
    const widthBelow = lobe.widthBelow === undefined ? width : finite(id, `${what}[${i}].widthBelow`, lobe.widthBelow)
    const height = finite(id, `${what}[${i}].height`, lobe.height)
    if (width <= 0 || widthBelow <= 0 || height < 0) fail(id, `${what}[${i}] needs positive widths and a height of at least 0`)
    return { centre: finite(id, `${what}[${i}].centre`, lobe.centre), width, widthBelow, height }
  })
}

/** Checks the shape of a paper file, so that a malformed file fails on load rather than in a calculation. */
function parsePaper(expected: PaperId, data: typeof glossy): PaperParams {
  if (data.id !== expected) fail(expected, `id is "${data.id}"`)
  const surface = finite(expected, 'surface', data.surface)
  if (surface < 0 || surface >= 1) fail(expected, 'surface must lie in 0..1')
  const { whiteLab, density } = data.targets
  if (whiteLab.length !== 3) fail(expected, 'targets.whiteLab must have three values')
  if (density.length !== 3) fail(expected, 'targets.density must have three values')
  return {
    id: expected,
    base: {
      level: finite(expected, 'base.level', data.base.level),
      tilt: finite(expected, 'base.tilt', data.base.tilt),
      blueLift: finite(expected, 'base.blueLift', data.base.blueLift),
    },
    surface,
    dyes: { c: lobes(expected, 'dyes.c', data.dyes.c), m: lobes(expected, 'dyes.m', data.dyes.m), y: lobes(expected, 'dyes.y', data.dyes.y) },
    targets: {
      whiteLab: [0, 1, 2].map((i) => finite(expected, `targets.whiteLab[${i}]`, whiteLab[i])) as Vec3,
      blackL: finite(expected, 'targets.blackL', data.targets.blackL),
      density: [0, 1, 2].map((i) => finite(expected, `targets.density[${i}]`, density[i])) as Vec3,
    },
    sources: data.sources.map(({ claim, url }) => {
      if (!claim || !url.startsWith('https://')) fail(expected, 'each source needs a claim and an https address')
      return { claim, url }
    }),
    notes: data.notes.map((note) => {
      if (!note) fail(expected, 'a note must not be empty')
      return note
    }),
  }
}

/** Freezes an object and everything it holds, so that a shared value cannot be changed by one caller for all. */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const inner of Object.values(value)) deepFreeze(inner)
  }
  return value
}

const PAPERS: Record<PaperId, PaperParams> = deepFreeze({
  glossy: parsePaper('glossy', glossy),
  lustre: parsePaper('lustre', lustre),
  matte: parsePaper('matte', matte),
})

/** The parameters of a paper. The object is frozen: every caller shares it. */
export function paper(id: PaperId): PaperParams {
  return PAPERS[id]
}

const wavelengths = Array.from({ length: GRID_SIZE }, (_, i) => GRID_START + i * GRID_STEP)

/** The tilt pivots at 560 nm and is the change in relative level per 100 nm. */
const TILT_PIVOT = 560
/** The lift at short wavelengths is a Gaussian centred at 430 nm. */
const LIFT_CENTRE = 430
const LIFT_WIDTH = 25

function baseAt(p: PaperParams, nm: number): number {
  const { level, tilt, blueLift } = p.base
  const t = (nm - LIFT_CENTRE) / LIFT_WIDTH
  const value = level * (1 + (tilt * (nm - TILT_PIVOT)) / 100) + blueLift * Math.exp(-0.5 * t * t)
  return Math.min(1, Math.max(0, value))
}

function densityAt(lobes: Lobe[], nm: number): number {
  let d = 0
  for (const { centre, width, widthBelow = width, height } of lobes) {
    const t = (nm - centre) / (nm < centre ? widthBelow : width)
    d += height * Math.exp(-0.5 * t * t)
  }
  return d
}

/** Reflectance of the print for amounts of cyan, magenta and yellow, each 0..1. */
export function reflectance(p: PaperParams, amounts: Vec3): Spectrum {
  const [c, m, y] = amounts
  return Float64Array.from(wavelengths, (nm) => {
    const density = c * densityAt(p.dyes.c, nm) + m * densityAt(p.dyes.m, nm) + y * densityAt(p.dyes.y, nm)
    return p.surface + (1 - p.surface) * baseAt(p, nm) * 10 ** -density
  })
}

/** XYZ of the print under `light`, relative to a perfect white under that light (white Y = 1). */
export function printXyz(p: PaperParams, amounts: Vec3, light: Spectrum): Vec3 {
  return reflectedXyz(reflectance(p, amounts), light)
}

/** The bare paper: no dye. */
export function paperWhite(p: PaperParams, light: Spectrum): Vec3 {
  return printXyz(p, [0, 0, 0], light)
}

/** All three dyes at full amount. */
export function paperBlack(p: PaperParams, light: Spectrum): Vec3 {
  return printXyz(p, [1, 1, 1], light)
}

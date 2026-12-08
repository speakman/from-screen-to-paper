// Spectra on a fixed wavelength grid, and the colours they produce.
//
// The CIE 1931 2° colour-matching functions are not tabulated here. They come
// from the multi-lobe analytic fit in C. Wyman, P.-P. Sloan and P. Shirley,
// "Simple Analytic Approximations to the CIE XYZ Color Matching Functions",
// Journal of Computer Graphics Techniques 2(2), 1–11 (2013).
import { frozen, mul, type Mat3, type Vec3 } from './spaces'

/** The grid runs from 380 to 730 nm in 10 nm steps. */
export const GRID_START = 380
export const GRID_STEP = 10
export const GRID_SIZE = 36

/** Values at each grid wavelength, GRID_SIZE long. */
export type Spectrum = Float64Array

function wavelengthAt(index: number): number {
  return GRID_START + index * GRID_STEP
}

function sample(f: (nm: number) => number): Spectrum {
  return Float64Array.from({ length: GRID_SIZE }, (_, i) => f(wavelengthAt(i)))
}

/** A Gaussian lobe with a different width on each side of its mean. */
function lobe(nm: number, mean: number, widthBelow: number, widthAbove: number): number {
  const t = (nm - mean) / (nm < mean ? widthBelow : widthAbove)
  return Math.exp(-0.5 * t * t)
}

/**
 * CIE 1931 2° x̄, ȳ, z̄ at a wavelength in nm, from the analytic fit cited above.
 *
 * The fit is least accurate at the red end, which dominates the light of a
 * low-temperature radiator (warm light, low kelvin). The chromaticity of a
 * Planck radiator computed from its spectrum with this fit deviates from the
 * closed-form Planckian locus by up to 0.0047 at 1500 K, 0.0024 at 2000 K and
 * 0.0011 at 3000 K, and by 0.0006 or less from 4000 K upward.
 */
export function cmf(nm: number): Vec3 {
  return [
    1.056 * lobe(nm, 599.8, 37.9, 31.0) + 0.362 * lobe(nm, 442.0, 16.0, 26.7) - 0.065 * lobe(nm, 501.1, 20.4, 26.2),
    0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1),
    1.217 * lobe(nm, 437.0, 11.8, 36.0) + 0.681 * lobe(nm, 459.0, 26.0, 13.8),
  ]
}

const CMF_ON_GRID: readonly Vec3[] = Array.from({ length: GRID_SIZE }, (_, i) => cmf(wavelengthAt(i)))

/** Second radiation constant c₂ = hc/k, in nm·K. */
const C2 = 1.4388e7

/** Spectral power of a Planck radiator, relative to its power at 560 nm. */
export function planck(kelvin: number): Spectrum {
  if (!(kelvin > 0) || !Number.isFinite(kelvin)) throw new RangeError(`Temperature must be positive: ${kelvin}`)
  const radiance = (nm: number) => nm ** -5 / Math.expm1(C2 / (nm * kelvin))
  const at560 = radiance(560)
  return sample((nm) => radiance(nm) / at560)
}

const band = (nm: number, mean: number, width: number) => lobe(nm, mean, width, width)

export type LampId = 'led-blue-pump' | 'tri-band'

const LAMPS: Record<LampId, (nm: number) => number> = {
  'led-blue-pump': (nm: number) => 1.4 * band(nm, 450, 10) + band(nm, 570, 40),
  'tri-band': (nm: number) => band(nm, 450, 8) + 1.85 * band(nm, 540, 8) + 1.95 * band(nm, 610, 8),
}

/**
 * Schematic lamps, defined here as sums of Gaussian bands and not measured:
 * a white LED, whose blue pump at 450 nm excites a broad yellow phosphor, and
 * a tri-band fluorescent tube with narrow blue, green and red bands. The
 * weights put the LED near the Planckian locus at 5000 K and the tube near it
 * at 4000 K. Relative power, peak 1.
 */
export function schematicLamp(id: LampId): Spectrum {
  const lamp = sample(LAMPS[id])
  const peak = Math.max(...lamp)
  return lamp.map((v) => v / peak)
}

/** The reference light: a Planck radiator at 5000 K. */
export function referenceLight(): Spectrum {
  return planck(5000)
}

function checkGrid(spectrum: Spectrum): void {
  if (spectrum.length !== GRID_SIZE) {
    throw new RangeError(`A spectrum has ${GRID_SIZE} values, got ${spectrum.length}`)
  }
}

/** XYZ of light reflected by `reflectance` under `light`, before normalisation. */
function integrate(reflectance: Spectrum | null, light: Spectrum): Vec3 {
  checkGrid(light)
  if (reflectance) checkGrid(reflectance)
  const sum: Vec3 = [0, 0, 0]
  for (let i = 0; i < GRID_SIZE; i++) {
    const power = light[i] * (reflectance ? reflectance[i] : 1)
    const [x, y, z] = CMF_ON_GRID[i]
    sum[0] += power * x
    sum[1] += power * y
    sum[2] += power * z
  }
  return sum
}

/** XYZ of a perfect white under `light`, scaled to Y = 1. */
export function lightWhite(light: Spectrum): Vec3 {
  return reflectedXyz(sample(() => 1), light)
}

/** XYZ of a surface under `light`, relative to that light's white (white Y = 1). */
export function reflectedXyz(reflectance: Spectrum, light: Spectrum): Vec3 {
  const whiteY = integrate(null, light)[1]
  if (!(whiteY > 0)) throw new RangeError('The light has no visible power')
  const [x, y, z] = integrate(reflectance, light)
  return [x / whiteY, y / whiteY, z / whiteY]
}

/**
 * Hunt–Pointer–Estevez cone fundamentals, normalised so that the equal-energy
 * white gives equal L, M and S (the matrix used in CIECAM02, CIE 159:2004).
 */
const XYZ_TO_HPE: Mat3 = frozen([
  0.38971, 0.68898, -0.07868,
  -0.22981, 1.1834, 0.04641,
  0, 0, 1,
])

/** Cone responses L, M, S for an XYZ colour. */
export function xyzToLms(xyz: Vec3): Vec3 {
  return mul(XYZ_TO_HPE, xyz)
}

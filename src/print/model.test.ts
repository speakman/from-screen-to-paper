import { describe, expect, it } from 'vitest'
import { deltaE2000 } from '../colour/deltaE'
import { labToLch, xyzToLab } from '../colour/lab'
import type { Vec3 } from '../colour/spaces'
import { lightWhite, referenceLight } from '../colour/spectral'
import { paper, paperBlack, paperWhite, printXyz, reflectance } from './model'

describe.each(['glossy', 'lustre', 'matte'] as const)('the %s paper', (id) => {
  const p = paper(id)
  const light = referenceLight()
  const white = lightWhite(light)

  it('reproduces its published white and black', () => {
    expect(deltaE2000(xyzToLab(paperWhite(p, light), white), p.targets.whiteLab)).toBeLessThan(1.5)
    expect(Math.abs(xyzToLab(paperBlack(p, light), white)[0] - p.targets.blackL)).toBeLessThan(1.5)
  })

  it('never gets lighter at any wavelength with more dye', () => {
    const r0 = reflectance(p, [0.3, 0.3, 0.3])
    const r1 = reflectance(p, [0.6, 0.6, 0.6])
    r1.forEach((v, i) => expect(v).toBeLessThanOrEqual(r0[i]))
  })

  // Grid indices: 450 nm = 7, 540 nm = 16, 640 nm = 26.
  const bare = reflectance(p, [0, 0, 0])
  const share = (amounts: Vec3, index: number) => reflectance(p, amounts)[index] / bare[index]

  it('has each dye mainly remove its own third of the spectrum', () => {
    expect(share([1, 0, 0], 26)).toBeLessThan(0.15)
    expect(share([1, 0, 0], 7)).toBeGreaterThan(0.6)
    expect(share([0, 1, 0], 16)).toBeLessThan(0.15)
    expect(share([0, 0, 1], 7)).toBeLessThan(0.15)
    expect(share([0, 0, 1], 26)).toBeGreaterThan(0.9)
  })

  it('has the unwanted absorptions real dyes have', () => {
    expect(share([0, 1, 0], 7)).toBeLessThan(0.85) // magenta takes some blue
    expect(share([1, 0, 0], 16)).toBeLessThan(0.9) // cyan takes some green
  })

  // A plausibility limit, a judgement rather than a published figure: every
  // solid dye and every pair of solid dyes is clearly coloured but no more so
  // than a real print can be.
  it.each([
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 0],
    [1, 0, 1],
    [0, 1, 1],
  ] as Vec3[])('gives a plausible chroma for the dye amounts %j', (...amounts) => {
    const c = labToLch(xyzToLab(printXyz(p, amounts as Vec3, light), white))[1]
    expect(c).toBeGreaterThan(40)
    expect(c).toBeLessThan(120)
  })
})

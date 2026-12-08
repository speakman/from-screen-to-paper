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

  it('is shared frozen, down to its dye lobes', () => {
    expect(Object.isFrozen(p)).toBe(true)
    expect(Object.isFrozen(p.dyes.c[0])).toBe(true)
    expect(Object.isFrozen(p.targets.whiteLab)).toBe(true)
  })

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

  it('has the published maximum density in its black, within 0.15 near 620, 530 and 440 nm', () => {
    const black = reflectance(p, [1, 1, 1])
    // Grid indices: 620 nm = 24, 530 nm = 15, 440 nm = 6.
    ;[24, 15, 6].forEach((index, i) => expect(Math.abs(-Math.log10(black[index]) - p.targets.density[i])).toBeLessThanOrEqual(0.15))
  })

  // Plausibility limits for the solids of a photo paper's dyes. They are a
  // judgement, not a published figure.
  it.each([
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 0],
    [1, 0, 1],
    [0, 1, 1],
  ] as Vec3[])('gives the dye amounts %j a chroma between 40 and 120', (...amounts) => {
    const c = labToLch(xyzToLab(printXyz(p, amounts as Vec3, light), white))[1]
    expect(c).toBeGreaterThan(40)
    expect(c).toBeLessThan(120)
  })

  it('has plausible solids', () => {
    const lch = (amounts: Vec3) => labToLch(xyzToLab(printXyz(p, amounts, light), white))
    expect(lch([1, 1, 0])[0]).toBeGreaterThanOrEqual(15) // blue, cyan and magenta
    expect(lch([0, 1, 1])[1]).toBeLessThanOrEqual(90) // red, magenta and yellow
    expect(lch([0, 0, 1])[1]).toBeLessThanOrEqual(108) // yellow
  })
})

import Color from 'colorjs.io'
import { describe, expect, it } from 'vitest'
import { bradford, WHITE_D65 } from '../colour/adapt'
import { labToLch, labToXyz, lchToLab, xyzToLab } from '../colour/lab'
import { mul, type Vec3 } from '../colour/spaces'
import { referenceLight } from '../colour/spectral'
import { axisPoint, inside, maxChroma, paperMesh, reachAlongRay, reachBeyond, type GamutId } from './gamut'
import { paper, paperBlack, paperWhite, PAPER_IDS } from './model'
import { buildMesh, MESH_SAMPLES, meshReach } from './reach'
import { seeded } from './seeded'
import { REFERENCE_WHITE, screenXyz } from './tone'

const light = referenceLight()
const labOf = (xyz: Vec3) => xyzToLab(xyz, REFERENCE_WHITE)

/** The most triangles one query of a paper's reach may test. */
const TRIANGLES_PER_QUERY = 600

describe.each(PAPER_IDS)('the reach of the %s paper', (id) => {
  const p = paper(id)
  const black = labOf(paperBlack(p, light))
  const white = labOf(paperWhite(p, light))
  const random = seeded(7)
  const points: [number, number][] = Array.from({ length: 2000 }, () => [black[0] + (white[0] - black[0]) * random(), 360 * random()])

  it('has its neutral axis at the paper black and the paper white', () => {
    const [a0, b0] = axisPoint(id, black[0])
    const [a1, b1] = axisPoint(id, white[0])
    expect(Math.hypot(a0 - black[1], b0 - black[2])).toBeLessThan(1e-9)
    expect(Math.hypot(a1 - white[1], b1 - white[2])).toBeLessThan(1e-9)
  })

  it('is 0 at lightness below its black and above its white', () => {
    for (let hue = 0; hue < 360; hue += 1.25) {
      for (let l = 0; l < black[0]; l += 0.5) expect(maxChroma(id, l, hue)).toBe(0)
      for (let l = 100; l > white[0]; l -= 0.5) expect(maxChroma(id, l, hue)).toBe(0)
    }
  })

  it('is never 0 strictly inside its range of lightness', () => {
    for (let l = Math.ceil(black[0] * 4) / 4; l < white[0]; l += 0.25) {
      if (l <= black[0]) continue
      for (let hue = 0; hue < 360; hue += 2.5) expect(maxChroma(id, l, hue), `L ${l}, hue ${hue}`).toBeGreaterThan(0)
    }
  })

  it('changes by less than 0.5 at 2,000 seeded points when the surface is sampled twice as densely', () => {
    const fine = buildMesh(p, 2 * (MESH_SAMPLES - 1) + 1)
    for (const [l, h] of points) {
      expect(Math.abs(maxChroma(id, l, h) - meshReach(fine, axisPoint(id, l), l, h)), `L ${l}, hue ${h}`).toBeLessThan(0.5)
    }
  })

  it(`tests at most ${TRIANGLES_PER_QUERY} triangles per query`, () => {
    // A query tests the triangles of one bin, so no bin may hold more.
    for (const bin of paperMesh(id).bins) expect(bin.length / 9).toBeLessThanOrEqual(TRIANGLES_PER_QUERY)
    for (const [l, h] of points) {
      const stats = { triangles: 0 }
      expect(meshReach(paperMesh(id), axisPoint(id, l), l, h, stats)).toBe(maxChroma(id, l, h))
      expect(stats.triangles).toBeLessThanOrEqual(TRIANGLES_PER_QUERY)
    }
  })

  it('is computed against a mesh that callers cannot change', () => {
    expect(Object.isFrozen(paperMesh(id))).toBe(true)
    expect(Object.isFrozen(paperMesh(id).bins)).toBe(true)
  })

  it('calls its white and its black inside, and a colour beyond its reach outside', () => {
    expect(inside(id, white)).toBe(true)
    expect(inside(id, black)).toBe(true)
    const [a0, b0] = axisPoint(id, 50)
    expect(inside(id, [50, a0 + maxChroma(id, 50, 0) + 1, b0])).toBe(false)
  })
})

describe('the sRGB boundary', () => {
  it('passes through the red primary', () => {
    const [l, c, h] = labToLch(labOf(screenXyz(1, 0, 0)))
    expect(Math.abs(maxChroma('srgb', l, h) - c)).toBeLessThanOrEqual(0.5)
  })

  // An independent search: a fine scan along the chroma axis, with the sRGB
  // matrices taken from colorjs.io rather than from this project.
  const toD65 = bradford(REFERENCE_WHITE, WHITE_D65)
  const inSrgb = (l: number, c: number, h: number) => {
    const xyzD65 = mul(toD65, labToXyz(lchToLab([l, c, h]), REFERENCE_WHITE))
    const rgb = new Color('xyz-d65', xyzD65).to('srgb-linear').coords as number[]
    return rgb.every((v) => v >= -1e-9 && v <= 1 + 1e-9)
  }
  const scan = (l: number, h: number) => {
    let farthest = 0
    for (let c = 0.05; c <= 200; c += 0.05) if (inSrgb(l, c, h)) farthest = c
    return farthest
  }

  it('agrees within 0.5 with an independent search at 200 seeded lightness–hue pairs', () => {
    const random = seeded(11)
    for (let i = 0; i < 200; i++) {
      const l = 1 + 98 * random()
      const h = 360 * random()
      expect(Math.abs(maxChroma('srgb', l, h) - scan(l, h)), `L ${l}, hue ${h}`).toBeLessThanOrEqual(0.5)
    }
  }, 60_000)

  it.each(['srgb', 'screen-on-glossy', 'screen-on-matte'] as GamutId[])('makes at most 40 inside tests per call for %s', (of) => {
    const random = seeded(3)
    for (let i = 0; i < 300; i++) {
      const l = 100 * random()
      const h = 360 * random()
      let tests = 0
      const reach = reachAlongRay((lab) => (tests++, inside(of, lab)), axisPoint(of, l), l, h)
      expect(tests).toBeLessThanOrEqual(40)
      expect(reach).toBe(maxChroma(of, l, h))
    }
  })
})

describe('reachBeyond', () => {
  it.each(['glossy', 'lustre', 'matte', 'srgb', 'screen-on-lustre'] as GamutId[])('is 0 for %s over itself across lightness and hue', (of) => {
    for (let l = 10; l <= 90; l += 10) {
      for (let h = 0; h < 360; h += 12.5) expect(Math.abs(reachBeyond(of, of, l, h)), `L ${l}, hue ${h}`).toBeLessThanOrEqual(1e-6)
    }
  })

  it('finds a paper beyond nothing at a lightness where it has no colour', () => {
    for (const h of [0, 90, 180, 270]) {
      expect(reachBeyond('glossy', 'srgb', 100, h)).toBe(0)
      expect(reachBeyond('matte', 'srgb', 10, h)).toBe(0)
    }
  })

  it('finds glossy about 13 beyond sRGB in blue-cyan and level with it in orange at lightness 50', () => {
    expect(reachBeyond('glossy', 'srgb', 50, 252.5)).toBeGreaterThan(12.5)
    expect(reachBeyond('glossy', 'srgb', 50, 252.5)).toBeLessThan(14)
    expect(Math.abs(reachBeyond('glossy', 'srgb', 50, 52.5))).toBeLessThanOrEqual(0.5)
  })

  // An independent check in absolute Lab: from the paper's boundary point, a
  // fine scan along the ray from the Lab origin finds where sRGB ends, with
  // the sRGB matrices taken from colorjs.io.
  it('agrees within 0.2 with an independent check in absolute Lab at 200 seeded points', () => {
    const toD65 = bradford(REFERENCE_WHITE, WHITE_D65)
    const inSrgb = (lab: Vec3) => {
      const rgb = new Color('xyz-d65', mul(toD65, labToXyz(lab, REFERENCE_WHITE))).to('srgb-linear').coords as number[]
      return rgb.every((v) => v >= -1e-9 && v <= 1 + 1e-9)
    }
    const random = seeded(29)
    for (let i = 0; i < 200; i++) {
      const id = PAPER_IDS[i % 3]
      const blackL = labOf(paperBlack(paper(id), light))[0]
      const whiteL = labOf(paperWhite(paper(id), light))[0]
      const l = blackL + (whiteL - blackL) * random()
      const h = 360 * random()
      const [a0, b0] = axisPoint(id, l)
      const reach = maxChroma(id, l, h)
      const point = [a0 + reach * Math.cos((h * Math.PI) / 180), b0 + reach * Math.sin((h * Math.PI) / 180)]
      const distance = Math.hypot(point[0], point[1])
      const [ux, uy] = [point[0] / distance, point[1] / distance]
      let srgbReach = 0
      for (let c = 0.02; c <= 200; c += 0.02) if (inSrgb([l, c * ux, c * uy])) srgbReach = c
      expect(Math.abs(reachBeyond(id, 'srgb', l, h) - (distance - srgbReach)), `${id} L ${l}, hue ${h}`).toBeLessThanOrEqual(0.2)
    }
  }, 120_000)
})

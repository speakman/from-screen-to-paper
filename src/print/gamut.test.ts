import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Color from 'colorjs.io'
import { describe, expect, it } from 'vitest'
import { boundary, exactReach, FACE_SAMPLES, HUE_COUNT, HUE_STEP, LIGHTNESS_COUNT, LIGHTNESS_STEP, writeBoundaries } from '../../tools/print-model/bake'
import { bradford, WHITE_D65 } from '../colour/adapt'
import { labToLch, labToXyz, lchToLab, xyzToLab } from '../colour/lab'
import { mul, type Vec3 } from '../colour/spaces'
import { referenceLight } from '../colour/spectral'
import { axisPoint, inside, maxChroma, reachAlongRay, reachBeyond, type GamutId } from './gamut'
import { paper, paperBlack, paperWhite, PAPER_IDS } from './model'
import { seeded } from './seeded'
import { REFERENCE_WHITE, screenXyz } from './tone'

const light = referenceLight()
const labOf = (xyz: Vec3) => xyzToLab(xyz, REFERENCE_WHITE)

describe.each(PAPER_IDS)('the boundary of the %s paper', (id) => {
  const p = paper(id)
  const black = labOf(paperBlack(p, light))
  const white = labOf(paperWhite(p, light))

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

  it('has no hole: inside its lightness range no node is 0 between positive neighbours in hue', () => {
    for (let li = 0; li < LIGHTNESS_COUNT; li++) {
      const l = li * LIGHTNESS_STEP
      if (l <= black[0] || l >= white[0]) continue
      const at = (k: number) => maxChroma(id, l, ((k + HUE_COUNT) % HUE_COUNT) * HUE_STEP)
      for (let hi = 0; hi < HUE_COUNT; hi++) {
        if (at(hi - 1) > 0 && at(hi + 1) > 0) expect(at(hi), `L ${l}, hue ${hi * HUE_STEP}`).toBeGreaterThan(0)
      }
    }
  })

  it('changes no node by more than 0.5 when the surface is sampled twice as densely', () => {
    const coarse = boundary(p)
    const fine = boundary(p, 2 * (FACE_SAMPLES - 1) + 1)
    coarse.forEach((row, li) => row.forEach((v, hi) => expect(Math.abs(v - fine[li][hi])).toBeLessThanOrEqual(0.5)))
  }, 30_000)

  it('never reaches more than 1 beyond the exact boundary, at every cell centre and 20 seeds of 2,000 points', () => {
    const exact = exactReach(p)
    const points: [number, number][] = []
    for (let li = 0; li < LIGHTNESS_COUNT - 1; li++) {
      for (let hi = 0; hi < HUE_COUNT; hi++) points.push([(li + 0.5) * LIGHTNESS_STEP, (hi + 0.5) * HUE_STEP])
    }
    for (let seed = 1; seed <= 20; seed++) {
      const random = seeded(100 + seed)
      for (let i = 0; i < 2000; i++) points.push([100 * random(), 360 * random()])
    }
    let worst = { excess: -Infinity, l: 0, h: 0 }
    for (const [l, h] of points) {
      const excess = maxChroma(id, l, h) - exact(l, h)
      if (excess > worst.excess) worst = { excess, l, h }
    }
    expect(worst.excess, `L ${worst.l}, hue ${worst.h}`).toBeLessThanOrEqual(1)
  }, 30_000)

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
  it.each(['glossy', 'lustre', 'matte', 'srgb', 'screen-on-lustre'] as GamutId[])('is 0 for %s over itself at the nodes', (of) => {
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

describe('the bake', () => {
  it('reproduces every committed boundary file byte for byte', () => {
    const directory = mkdtempSync(join(tmpdir(), 'print-boundaries-'))
    try {
      writeBoundaries(directory)
      for (const id of PAPER_IDS) {
        const committed = readFileSync(new URL(`./boundaries/${id}.json`, import.meta.url))
        expect(readFileSync(join(directory, `${id}.json`)).equals(committed), id).toBe(true)
      }
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  }, 30_000)
})

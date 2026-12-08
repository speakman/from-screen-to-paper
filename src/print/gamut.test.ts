import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Color from 'colorjs.io'
import { describe, expect, it } from 'vitest'
import { boundary, FACE_SAMPLES, HUE_COUNT, HUE_STEP, LIGHTNESS_COUNT, LIGHTNESS_STEP, paperLab, writeBoundaries } from '../../tools/print-model/bake'
import { bradford, WHITE_D65 } from '../colour/adapt'
import { labToLch, labToXyz, lchToLab, xyzToLab } from '../colour/lab'
import { mul, type Vec3 } from '../colour/spaces'
import { referenceLight } from '../colour/spectral'
import { maxChroma } from './gamut'
import { paper, paperBlack, paperWhite, PAPER_IDS } from './model'
import { REFERENCE_WHITE, screenXyz } from './tone'

const light = referenceLight()
const lightnessOf = (xyz: Vec3) => xyzToLab(xyz, REFERENCE_WHITE)[0]

/** A small deterministic generator, so that seeded cases are the same on every run. */
function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe.each(PAPER_IDS)('the boundary of the %s paper', (id) => {
  const p = paper(id)
  const blackL = lightnessOf(paperBlack(p, light))
  const whiteL = lightnessOf(paperWhite(p, light))

  it('is 0 at lightness below its black and above its white', () => {
    for (let hue = 0; hue < 360; hue += 2.5) {
      for (let l = 0; l <= blackL - LIGHTNESS_STEP; l += 0.5) expect(maxChroma(id, l, hue)).toBe(0)
      for (let l = whiteL + LIGHTNESS_STEP; l <= 100; l += 0.5) expect(maxChroma(id, l, hue)).toBe(0)
    }
  })

  it('has no hole: inside its lightness range no node is 0 between positive neighbours in hue', () => {
    for (let li = 0; li < LIGHTNESS_COUNT; li++) {
      const l = li * LIGHTNESS_STEP
      if (l <= blackL || l >= whiteL) continue
      for (let hi = 0; hi < HUE_COUNT; hi++) {
        const at = (k: number) => maxChroma(id, l, ((k + HUE_COUNT) % HUE_COUNT) * HUE_STEP)
        if (at(hi - 1) > 0 && at(hi + 1) > 0) expect(at(hi), `L ${l}, hue ${hi * HUE_STEP}`).toBeGreaterThan(0)
      }
    }
  })

  it('changes no node by more than 0.5 when the surface is sampled twice as densely', () => {
    const coarse = boundary(paperLab(p))
    const fine = boundary(paperLab(p), 2 * (FACE_SAMPLES - 1) + 1)
    coarse.forEach((row, li) => row.forEach((v, hi) => expect(Math.abs(v - fine[li][hi])).toBeLessThanOrEqual(0.5)))
  }, 20_000)
})

describe('the sRGB boundary', () => {
  it('passes through the red primary', () => {
    const [l, c, h] = labToLch(xyzToLab(screenXyz(1, 0, 0), REFERENCE_WHITE))
    expect(Math.abs(maxChroma('srgb', l, h) - c)).toBeLessThanOrEqual(0.5)
  })

  // An independent search: a fine scan along the chroma axis, with the sRGB
  // matrices taken from colorjs.io rather than from this project.
  const toD65 = bradford(REFERENCE_WHITE, WHITE_D65)
  const inside = (l: number, c: number, h: number) => {
    const xyzD65 = mul(toD65, labToXyz(lchToLab([l, c, h]), REFERENCE_WHITE))
    const rgb = new Color('xyz-d65', xyzD65).to('srgb-linear').coords as number[]
    return rgb.every((v) => v >= -1e-9 && v <= 1 + 1e-9)
  }
  const scan = (l: number, h: number) => {
    let farthest = 0
    for (let c = 0.05; c <= 200; c += 0.05) if (inside(l, c, h)) farthest = c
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
  }, 20_000)
})

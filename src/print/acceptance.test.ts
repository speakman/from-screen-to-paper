// The qualitative shape the print model must have to be worth keeping: the
// screen reaches beyond every paper in saturated blue and green, matte paper
// reaches no further than glossy, and glossy paper reaches beyond sRGB
// somewhere between yellow and cyan.
import { describe, expect, it } from 'vitest'
import { labToLch, xyzToLab } from '../colour/lab'
import { referenceLight } from '../colour/spectral'
import { maxChroma } from './gamut'
import { toneScaled } from './mapping'
import { paper, paperBlack, PAPER_IDS } from './model'
import { REFERENCE_WHITE } from './tone'

describe('the print model', () => {
  it.each(PAPER_IDS)('puts saturated screen blue and green beyond the %s paper', (id) => {
    for (const [r, g, b] of [[0, 0, 1], [0, 1, 0]]) {
      const [l, c, h] = labToLch(toneScaled(id, r, g, b))
      expect(c - maxChroma(id, l, h), `${r}${g}${b}`).toBeGreaterThan(5)
    }
  })

  it('lets matte paper reach no further than glossy, plus 1, in the lightness range the papers share', () => {
    const light = referenceLight()
    const highestBlack = Math.max(...PAPER_IDS.map((id) => xyzToLab(paperBlack(paper(id), light), REFERENCE_WHITE)[0]))
    for (let l = highestBlack + 5; l <= 90; l += 10) {
      for (let h = 0; h < 360; h += 30) {
        expect(maxChroma('matte', l, h), `L ${l}, hue ${h}`).toBeLessThanOrEqual(maxChroma('glossy', l, h) + 1)
      }
    }
  })

  it('lets glossy paper reach beyond sRGB somewhere between 90° and 230°', () => {
    let widest = { excess: -Infinity, lightness: 0, hue: 0 }
    for (let l = 2.5; l < 100; l += 2.5) {
      for (let h = 90; h <= 230; h += 5) {
        const excess = maxChroma('glossy', l, h) - maxChroma('srgb', l, h)
        if (excess > widest.excess) widest = { excess, lightness: l, hue: h }
      }
    }
    console.info(`glossy beyond sRGB by ${widest.excess.toFixed(2)} at L ${widest.lightness}, hue ${widest.hue}`)
    expect(widest.excess).toBeGreaterThan(2)
  })
})

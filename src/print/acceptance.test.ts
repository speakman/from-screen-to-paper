// The qualitative shape the print model must have to be worth keeping: the
// screen reaches beyond every paper in saturated blue and green, matte paper
// reaches no further than glossy, and at lightness 50 and above glossy paper
// never reaches beyond sRGB in blue, violet, magenta and red (absolute hue from
// 275° through 0° to 45°) but does, by more than 2, somewhere between yellow
// and cyan. Each paper is measured about its own axis, and glossy is compared
// with sRGB in one frame.
import { describe, expect, it } from 'vitest'
import { xyzToLab } from '../colour/lab'
import type { Vec3 } from '../colour/spaces'
import { referenceLight } from '../colour/spectral'
import { axisPoint, inside, maxChroma, reachBeyond } from './gamut'
import { toneScaled } from './mapping'
import { paper, PAPER_IDS, printXyz } from './model'
import { REFERENCE_WHITE } from './tone'

const light = referenceLight()

/** Lab of points on the surface of a paper's dye cube, `n` per face edge. */
function surfaceLab(id: 'glossy' | 'matte', n: number): Vec3[] {
  const p = paper(id)
  const points: Vec3[] = []
  for (let axis = 0; axis < 3; axis++) {
    for (const fixed of [0, 1]) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const amounts = [0, 0, 0] as Vec3
          amounts[axis] = fixed
          amounts[(axis + 1) % 3] = i / (n - 1)
          amounts[(axis + 2) % 3] = j / (n - 1)
          points.push(xyzToLab(printXyz(p, amounts, light), REFERENCE_WHITE))
        }
      }
    }
  }
  return points
}

const nodeLightness = Array.from({ length: 41 }, (_, k) => k * 2.5)

describe('the print model', () => {
  it.each(PAPER_IDS)('puts saturated screen blue and green beyond the %s paper', (id) => {
    for (const [r, g, b] of [[0, 0, 1], [0, 1, 0]]) {
      const [l, a, bb] = toneScaled(id, r, g, b)
      const [a0, b0] = axisPoint(id, l)
      const h = (Math.atan2(bb - b0, a - a0) * 180) / Math.PI
      expect(Math.hypot(a - a0, bb - b0) - maxChroma(id, l, h), `${r}${g}${b}`).toBeGreaterThan(5)
    }
  })

  it("puts every sampled point of matte's surface inside glossy's solid or within 4 ΔE76 of it", () => {
    const glossy = surfaceLab('glossy', 65)
    for (const point of surfaceLab('matte', 17)) {
      if (inside('glossy', point)) continue
      let nearest = Infinity
      for (const q of glossy) nearest = Math.min(nearest, Math.hypot(point[0] - q[0], point[1] - q[1], point[2] - q[2]))
      expect(nearest, `matte point ${point.map((v) => v.toFixed(1)).join(', ')}`).toBeLessThanOrEqual(4)
    }
  }, 30_000)

  it("keeps matte's largest chroma at every 15° of hue at least 3 below glossy's", () => {
    for (let h = 0; h < 360; h += 15) {
      const largest = (id: 'glossy' | 'matte') => Math.max(...nodeLightness.map((l) => maxChroma(id, l, h)))
      expect(largest('matte'), `hue ${h}`).toBeLessThanOrEqual(largest('glossy') - 3)
    }
  })

  it('lets glossy paper reach beyond sRGB at lightness 50 and above never from 275° through 0° to 45°, and by more than 2 between 90° and 230°', () => {
    let widest = -Infinity
    for (let k = 0; k <= 18; k++) {
      const l = 50 + k * 2.5
      const [a0, b0] = axisPoint('glossy', l)
      for (let j = 0; j < 288; j++) {
        const h = j * 1.25
        const reach = maxChroma('glossy', l, h)
        const rad = (h * Math.PI) / 180
        let absolute = (Math.atan2(b0 + reach * Math.sin(rad), a0 + reach * Math.cos(rad)) * 180) / Math.PI
        if (absolute < 0) absolute += 360
        const excess = reachBeyond('glossy', 'srgb', l, h)
        if (absolute >= 275 || absolute <= 45) {
          expect(excess, `L ${l}, absolute hue ${absolute.toFixed(1)}`).toBeLessThanOrEqual(0)
        }
        if (absolute >= 90 && absolute <= 230) widest = Math.max(widest, excess)
      }
    }
    expect(widest).toBeGreaterThan(2)
  })
})

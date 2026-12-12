import { axisPoint } from '../print/gamut'
import type { PaperId } from '../print/model'
import { gamutOutline, mapPixel, type Ab, type PickedColour } from '../print/gamut-slice'

const SIZE = 260
const UNITS = 250
const SCALE = SIZE / UNITS
const toPixel = (a: number, b: number): Ab => [SIZE / 2 + a * SCALE, SIZE / 2 - b * SCALE]

/** Draw a Lab cross-section centred on the two axes. The coordinates and scale stay fixed when L* changes. */
export function createGamutPlot() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  canvas.className = 'lab-slice'
  canvas.setAttribute('role', 'img')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Missing 2D context')
  const fill = ctx.createImageData(SIZE, SIZE)
  let current: { lightness: number; paper: PaperId; highlight: boolean; paperPath: Ab[]; screenPath: Ab[]; hasPaper: boolean; hasHatching: boolean } | undefined

  const outline = (points: Ab[], dashed: boolean) => {
    ctx.beginPath()
    for (const [i, point] of points.entries()) {
      const [x, y] = toPixel(...point)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.setLineDash(dashed ? [5, 3] : [])
    ctx.strokeStyle = '#1a1a1a'
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.strokeStyle = '#f0f0f0'
    ctx.lineWidth = 1.15
    ctx.stroke()
    ctx.setLineDash([])
  }

  return {
    canvas,
    draw(lightness: number, paper: PaperId, highlight = false, picked?: PickedColour) {
      if (current?.lightness !== lightness || current.paper !== paper || current.highlight !== highlight) {
        const paperPath = gamutOutline(paper, lightness)
        const screenPath = gamutOutline('srgb', lightness)
        const [a0, b0] = axisPoint(paper, lightness)
        const radii = paperPath.map(([a, b]) => Math.hypot(a - a0, b - b0))
        const hasPaper = radii.some((r) => r > 0)
        let marked = 0
        for (let y = 0; y < SIZE; y++) {
          const b = (SIZE / 2 - y - 0.5) / SCALE
          for (let x = 0; x < SIZE; x++) {
            const a = (x + 0.5 - SIZE / 2) / SCALE
            let paperBeyond = false
            if (highlight && hasPaper) {
              const degrees = Math.atan2(b - b0, a - a0) * 180 / Math.PI
              // Adding 360 to a tiny negative angle can round to exactly 360.
              const hue = (degrees + 360) % 360
              const lower = Math.floor(hue)
              const radius = radii[lower]! + (radii[(lower + 1) % 360]! - radii[lower]!) * (hue - lower)
              paperBeyond = Math.hypot(a - a0, b - b0) <= radius
            }
            const { colour, hatched } = mapPixel(lightness, a, b, paperBeyond, (x + y) % 7 < 2)
            if (hatched) marked++
            const i = (y * SIZE + x) * 4
            fill.data[i] = colour[0]
            fill.data[i + 1] = colour[1]
            fill.data[i + 2] = colour[2]
            fill.data[i + 3] = 255
          }
        }
        canvas.dataset.hatchedPixels = String(marked)
        current = { lightness, paper, highlight, paperPath, screenPath, hasPaper, hasHatching: marked > 0 }
      }
      ctx.putImageData(fill, 0, 0)
      ctx.strokeStyle = '#777777'
      ctx.lineWidth = 0.5
      ctx.beginPath()
      ctx.moveTo(0, SIZE / 2)
      ctx.lineTo(SIZE, SIZE / 2)
      ctx.moveTo(SIZE / 2, 0)
      ctx.lineTo(SIZE / 2, SIZE)
      ctx.stroke()
      outline(current.screenPath, true)
      if (current.hasPaper) outline(current.paperPath, false)
      canvas.dataset.arrow = String(Boolean(picked?.destination))
      if (picked) {
        const [, a, b] = picked.source
        const [x, y] = toPixel(a, b)
        if (picked.destination) {
          const [toX, toY] = toPixel(picked.destination[1], picked.destination[2])
          const angle = Math.atan2(y - toY, x - toX)
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(toX, toY)
          ctx.lineTo(toX + 7 * Math.cos(angle - 0.55), toY + 7 * Math.sin(angle - 0.55))
          ctx.moveTo(toX, toY)
          ctx.lineTo(toX + 7 * Math.cos(angle + 0.55), toY + 7 * Math.sin(angle + 0.55))
          ctx.strokeStyle = '#1a1a1a'
          ctx.lineWidth = 4
          ctx.stroke()
          ctx.strokeStyle = '#f0f0f0'
          ctx.lineWidth = 1.5
          ctx.stroke()
        }
        ctx.beginPath()
        ctx.arc(x, y, 4, 0, 2 * Math.PI)
        ctx.fillStyle = '#1a1a1a'
        ctx.fill()
        ctx.strokeStyle = '#f0f0f0'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
      return { hasPaper: current.hasPaper, hasHatching: current.hasHatching }
    },
  }
}

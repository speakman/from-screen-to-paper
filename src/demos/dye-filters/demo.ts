import { GRID_START, GRID_STEP, type Spectrum } from '../../colour/spectral'
import type { Vec3 } from '../../colour/spaces'
import { paper, paperWhite } from '../../print/model'
import { illuminant, litPrint } from '../../print/patches'
import { spectrumRgb } from '../../ui/chromaticity'
import { paintColour, paintSurface } from '../../ui/illustration'
import { patchView } from '../print-view'
import type { Demo } from '../types'
import type { DyeFiltersParams } from './meta'
import { filteredLight } from './spectrum'

const dyes = ['cyan', 'magenta', 'yellow'] as const
const fills = ['#047f92', '#b63e86', '#e3b82f']
const index = (nm: number) => (nm - GRID_START) / GRID_STEP
const samples = [450, 640] as const
const colours = Array.from(illuminant, (_, i) => `rgb(${spectrumRgb(GRID_START + i * GRID_STEP).join(',')})`)

/** Two row-aligned spectra with the same scale, separated by the dye layers. */
function plot(ctx: CanvasRenderingContext2D, spectrum: Spectrum, max: number, floor: number, label: (nm: number) => string): void {
  const width = ctx.canvas.width / spectrum.length
  ctx.fillStyle = '#e8e8e8'
  ctx.fillRect(0, floor - 72, ctx.canvas.width, 102)
  for (const [i, value] of spectrum.entries()) {
    const height = 68 * value / max
    ctx.fillStyle = colours[i]!
    ctx.fillRect(Math.floor(i * width), floor - height, Math.ceil(width), height)
  }
  ctx.fillStyle = '#262626'
  ctx.fillRect(0, floor, ctx.canvas.width, 2)
  ctx.font = '18px system-ui'
  ctx.textAlign = 'center'
  for (const nm of samples) {
    const x = (index(nm) + 0.5) * width
    ctx.fillRect(x - 1, floor, 2, 8)
    ctx.fillText(label(nm), x, floor + 25)
  }
}

const dyeFilters: Demo<DyeFiltersParams> = {
  mount({ stage, controls, caption }, params, env) {
    const stock = paper(params.paper)
    const white = paperWhite(stock, illuminant)
    let level: number
    const amounts: Vec3 = [0, 0, 0]
    const graph = paintSurface(432, 307, () => env.t('diagram'))
    stage.append(graph.el)
    const plotKey = document.createElement('p')
    caption.append(plotKey)
    const result = env.readout(() => env.t('result'))
    const percent = (value: number) => env.format(Math.round(value * 100))
    const wavelength = (nm: number) => env.t('axis.value', { nm })
    const draw = (): void => {
      const { incoming, remaining, xyz } = filteredLight(stock, amounts)
      const { ctx } = graph
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      const max = Math.max(...incoming)
      plot(ctx, incoming, max, 72, wavelength)
      for (const [i, amount] of amounts.entries()) {
        ctx.fillStyle = '#ddd'
        ctx.fillRect(0, 111 + i * 15, ctx.canvas.width, 12)
        ctx.fillStyle = fills[i]!
        ctx.fillRect(0, 111 + i * 15, ctx.canvas.width * amount, 12)
      }
      plot(ctx, remaining, max, 229, wavelength)
      ctx.fillStyle = paintColour(litPrint(xyz, white, level))
      ctx.fillRect(0, 265, ctx.canvas.width, 42)
    }
    const report = (): void => {
      const { fractions } = filteredLight(stock, amounts)
      result.set(env.t('reflection', { blue: percent(fractions[index(450)]!), red: percent(fractions[index(640)]!) }))
    }
    for (const [i, dye] of dyes.entries()) {
      const slider = env.slider({
        visibleLabel: true,
        min: 0, max: 1, step: 0.05, value: 0,
        label: () => env.t(dye),
        decrease: () => env.t('decrease', { dye: env.t(dye) }),
        increase: () => env.t('increase', { dye: env.t(dye) }),
        format: (value) => env.t('percent', { value: percent(value) }),
        onInput(value) {
          amounts[i] = value
          env.interacted()
          draw()
        },
        onCommit: report,
      })
      controls.append(slider.el)
    }
    controls.append(result.el)
    level = patchView(env, controls)(white)
    env.setSimulation(true)
    const redraw = (): void => {
      graph.refresh()
      plotKey.textContent = `${env.t('incoming')} · ${env.t('remaining')}`
      draw()
      report()
    }
    redraw()
    return { redraw }
  },
}
export default dyeFilters

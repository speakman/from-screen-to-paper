import { GRID_START, GRID_STEP, type Spectrum } from '../../colour/spectral'
import type { Vec3 } from '../../colour/spaces'
import { paper } from '../../print/model'
import { printRgb } from '../paper-does-not-glow/light'
import { paintColour, paintSurface } from '../paper-does-not-glow/paint'
import type { Demo } from '../types'
import type { DyeFiltersParams } from './meta'
import { filteredLight } from './spectrum'

const dyes = ['cyan', 'magenta', 'yellow'] as const
const fills = ['#047f92', '#b63e86', '#e3b82f']
const index = (nm: number) => (nm - GRID_START) / GRID_STEP

/** Two row-aligned spectra with the same scale, separated by the dye layers. */
function plot(ctx: CanvasRenderingContext2D, spectrum: Spectrum, max: number, floor: number): void {
  const width = ctx.canvas.width / spectrum.length
  ctx.fillStyle = '#e8e8e8'
  ctx.fillRect(0, floor - 72, ctx.canvas.width, 72)
  ctx.fillStyle = '#262626'
  for (const [i, value] of spectrum.entries()) {
    const height = 68 * value / max
    ctx.fillRect(i * width, floor - height, width, height)
  }
}

const dyeFilters: Demo<DyeFiltersParams> = {
  mount({ stage, controls, caption }, params, env) {
    const stock = paper(params.paper)
    const amounts: Vec3 = [0, 0, 0]
    const graph = paintSurface(432, 256, () => env.t('diagram'))
    stage.append(graph.el)
    const plotKey = document.createElement('p')
    caption.append(plotKey)
    const result = env.readout(() => env.t('result'))
    const percent = (value: number) => env.format(Math.round(value * 100))
    const draw = (): void => {
      const { incoming, remaining, xyz } = filteredLight(stock, amounts)
      const { ctx } = graph
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      const max = Math.max(...incoming)
      plot(ctx, incoming, max, 72)
      for (const [i, amount] of amounts.entries()) {
        ctx.fillStyle = '#ddd'
        ctx.fillRect(0, 83 + i * 15, ctx.canvas.width, 12)
        ctx.fillStyle = fills[i]!
        ctx.fillRect(0, 83 + i * 15, ctx.canvas.width * amount, 12)
      }
      plot(ctx, remaining, max, 201)
      ctx.fillStyle = paintColour(printRgb(xyz))
      ctx.fillRect(0, 214, ctx.canvas.width, 42)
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

import { guardCallback } from '../callback'
import { paintSurface } from '../../ui/illustration'
import type { Demo } from '../types'
import type { LabPrintParams } from './meta'

const crossSections = [
  { title: 'photo-paper', alt: 'photo.alt', layers: ['cyan', 'magenta', 'yellow', 'photo-base'] },
  { title: 'inkjet-paper', alt: 'inkjet.alt', layers: ['ink', 'coating', 'inkjet-base'] },
] as const
const fills = {
  yellow: '#edc253', magenta: '#a93275', cyan: '#2a94a9', 'photo-base': '#eee',
  ink: '#d8d8d8', coating: '#b7b7b7', 'inkjet-base': '#eee',
}
type Layer = keyof typeof fills
const rowHeight = 48

const labPrint: Demo<LabPrintParams> = {
  mount({ stage, controls, caption }, _params, env) {
    let selected: Layer = crossSections[0].layers[0]
    const result = env.readout(() => env.t('result'))
    const frames = document.createElement('div')
    frames.className = 'frames'
    stage.append(frames)

    const diagrams = crossSections.map(({ title, alt, layers }) => {
      const surface = paintSurface(200, rowHeight * layers.length, () => env.t(alt))
      surface.el.style.cursor = 'pointer'
      surface.el.style.minHeight = `${rowHeight * layers.length}px`
      const label = document.createElement('p')
      frames.append(surface.el)
      caption.append(label)
      surface.el.addEventListener('click', guardCallback(env, (event: MouseEvent) => {
        const { top, height } = surface.el.getBoundingClientRect()
        const row = Math.min(layers.length - 1, Math.max(0, Math.floor(layers.length * (event.clientY - top) / height)))
        choice.value = layers[row]!
        choose(layers[row]!)
      }), { signal: env.signal })
      return { title, layers, surface, label }
    })

    const redraw = (): void => {
      for (const { title, layers, surface, label } of diagrams) {
        const { ctx } = surface
        surface.refresh()
        label.textContent = env.t(title)
        layers.forEach((layer, row) => {
          const y = rowHeight * row
          ctx.fillStyle = fills[layer]
          ctx.fillRect(0, y, ctx.canvas.width, rowHeight)
          if (layer === 'ink') {
            for (const [i, colour] of ['#a93275', '#2a94a9', '#1c1c1c', '#edc253', '#666', '#5450a0'].entries()) {
              ctx.beginPath()
              ctx.arc(20 + 32 * i, y + 22 + (i % 2) * 5, 6, 0, 2 * Math.PI)
              ctx.fillStyle = colour
              ctx.fill()
            }
          }
          if (layer === selected) {
            ctx.lineWidth = 5
            ctx.strokeStyle = '#191919'
            ctx.strokeRect(4, y + 4, ctx.canvas.width - 8, rowHeight - 8)
            ctx.lineWidth = 2
            ctx.strokeStyle = '#f0f0f0'
            ctx.strokeRect(8, y + 8, ctx.canvas.width - 16, rowHeight - 16)
          }
        })
      }
      result.set(env.t(`${selected}.detail`))
    }

    const choose = (layer: Layer): void => {
      selected = layer
      env.interacted()
      redraw()
    }
    const choices: Layer[] = crossSections.flatMap(({ layers }) => [...layers] as Layer[])
    const choice = env.segmented<Layer>({
      value: selected,
      label: () => env.t('layers'),
      options: choices.map((id) => ({ id, label: () => env.t(id) })),
      onChange: choose,
    })
    controls.append(choice.el, result.el)
    redraw()
    return { redraw }
  },
}
export default labPrint

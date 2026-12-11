import type { Demo } from '../types'
import { links, type ProfileChainParams } from './meta'

const papers = ['glossy', 'lustre', 'matte'] as const
type Link = typeof links[number]
type Stock = typeof papers[number]

const chartRows = [
  ['camera', 'camera', 'file'],
  ['file', 'screen', 'screen'],
  ['file', 'lab', 'paper'],
] as const

const demo: Demo<ProfileChainParams> = {
  mount({ stage, controls }, params, env) {
    const diagram = document.createElement('div')
    diagram.setAttribute('role', 'group')
    diagram.style.cssText = 'display:grid;gap:8px;font-size:clamp(.75rem,2vw,1rem);text-align:center'
    stage.append(diagram)
    const rows = chartRows.map(([source, link, destination]) => {
      const row = document.createElement('div')
      row.dataset.link = link
      row.style.cssText = 'display:grid;grid-template-columns:1fr 1.45fr 1fr;gap:3px;align-items:stretch'
      const cells = [source, link, destination].map((_, i) => {
        const cell = document.createElement('div')
        cell.style.cssText = 'padding:7px 3px;align-content:center;overflow-wrap:anywhere'
        cell.style.backgroundColor = i === 1 ? '#d2d2d2' : '#3a3a3a'
        cell.style.color = i === 1 ? '#1a1a1a' : '#eeeeee'
        row.append(cell)
        return cell
      })
      diagram.append(row)
      return { cells, row, source, link, destination }
    })

    let selected: Link = params.highlight
    let paper: Stock = 'glossy'
    const readout = env.readout(() => env.t('description'))
    const linkChoice = env.segmented({
      options: links.map(id => ({ id, label: () => env.t(`link.${id}`) })),
      label: () => env.t('link'),
      value: selected,
      onChange(id) {
        selected = id
        env.interacted()
        redraw()
      },
    })
    const paperChoice = params.choosePaper ? env.segmented({
      options: papers.map(id => ({ id, label: () => env.t(`paper.${id}`) })),
      label: () => env.t('paper.choice'),
      value: paper as Stock,
      onChange(id) {
        paper = id
        linkChoice.value = selected = 'lab'
        env.interacted()
        redraw()
      },
    }) : undefined
    const reset = env.reset(() => env.shared('reset'), () => {
      linkChoice.value = selected = params.highlight
      if (paperChoice) paperChoice.value = paper = 'glossy'
      env.interacted()
      redraw()
    })
    controls.append(linkChoice.el, ...(paperChoice ? [paperChoice.el] : []), readout.el, reset.el)

    function redraw(): void {
      diagram.setAttribute('aria-label', env.t('diagram'))
      for (const { cells, row, source, link, destination } of rows) {
        const active = selected === link
        row.toggleAttribute('data-highlighted', active)
        cells[0]!.textContent = env.t(source)
        cells[1]!.textContent = link === 'lab' && params.choosePaper
          ? env.t(`profile.${paper}`)
          : env.t(`link.${link}`)
        cells[1]!.style.outline = active ? '2px solid #1a1a1a' : ''
        cells[1]!.style.fontWeight = active ? '700' : ''
        cells[2]!.textContent = env.t(destination)
      }
      const result = selected === 'lab' && params.choosePaper
        ? env.t('description.stock', { profile: env.t(`profile.${paper}`) })
        : env.t(`description.${selected}`)
      readout.set(result)
    }
    redraw()
    return { redraw }
  },
}
export default demo

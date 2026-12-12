import { mul, SRGB_TO_XYZ, XYZ_TO_P3 } from '../../colour/spaces'
import { srgbDecode } from '../../colour/transfer'
import { createPhotoView, loadViewPhotos, type PixelMap } from '../../ui/photo'
import { profileMap } from '../profile-maps'
import type { Demo } from '../types'
import type { ExportDecisionParams } from './meta'

const labs = ['srgb', 'adobe', 'unspecified'] as const
const sources = ['camera', 'phone'] as const
type Lab = typeof labs[number]
type Source = typeof sources[number]

export function decision(lab: Lab, source: Source): `${Lab}.${Source}` {
  return `${lab}.${source}`
}

const p3AsSrgb: PixelMap = (r, g, b, out) => {
  const linear = mul(XYZ_TO_P3, mul(SRGB_TO_XYZ, [srgbDecode(r), srgbDecode(g), srgbDecode(b)]))
  linear.forEach((value, i) => { out[i] = value })
}

const demo: Demo<ExportDecisionParams> = {
  mount({ stage, controls, caption }, params, env) {
    const url = env.asset(`/photos/${params.photo}.jpg`)
    const photos = loadViewPhotos(url)
    let lab: Lab = 'srgb'
    let source: Source = 'camera'
    const picture = document.createElement('div')
    picture.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px'
    stage.append(picture)
    const labels = [document.createElement('span'), document.createElement('span')]
    caption.append(...labels)
    const assumed = () => source === 'phone' && lab !== 'adobe' ? 'photo.assumed-p3' : 'photo.assumed'
    const views = ['photo.correct', assumed].map(key => env.keep(createPhotoView({
      onError: env.fail,
      url,
      photos,
      alt: () => env.t('photo.alt', { state: env.t(typeof key === 'string' ? key : key()) }),
      failedText: () => env.shared('photo.failed'),
    })))
    picture.append(...views.map(view => view.el))
    const result = env.readout(() => env.t('answer'))
    const labChoice = env.segmented({
      options: labs.map(id => ({ id, label: () => env.t(`lab.${id}`) })),
      label: () => env.t('lab'),
      value: lab as Lab,
      onChange(id) {
        lab = id
        change()
      },
    })
    const sourceChoice = env.segmented({
      options: sources.map(id => ({ id, label: () => env.t(`source.${id}`) })),
      label: () => env.t('source'),
      value: source as Source,
      onChange(id) {
        source = id
        change()
      },
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      labChoice.value = lab = 'srgb'
      sourceChoice.value = source = 'camera'
      change()
    })
    controls.append(labChoice.el, sourceChoice.el, result.el, reset.el)

    function change(): void {
      env.interacted()
      const map = lab === 'adobe' ? profileMap('missing') : source === 'phone' ? p3AsSrgb : undefined
      views[1]!.setMap(map, true)
      redraw()
    }
    function redraw(): void {
      labels[0]!.textContent = env.t('photo.correct')
      labels[1]!.textContent = env.t(assumed())
      views.forEach(view => view.refresh())
      result.set(env.t(`answer.${decision(lab, source)}`))
    }
    redraw()
    return { redraw }
  },
}
export default demo

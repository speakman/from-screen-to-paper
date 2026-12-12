import { createPhotoView } from '../../ui/photo'
import type { Demo } from '../types'
import type { SurroundParams } from './meta'

const surrounds = { black: '#000', grey: '#777', white: '#fff' } as const
const options = ['black', 'grey', 'white'] as const

const surround: Demo<SurroundParams> = {
  mount({ stage, controls }, params, env) {
    const photo = env.keep(createPhotoView({
      onError: env.fail,
      url: env.asset(`/photos/${params.photo}.jpg`),
      alt: () => env.t('alt'),
      failedText: () => env.shared('photo.failed'),
    }))
    const field = document.createElement('div')
    field.dataset.photoSurround = ''
    field.style.padding = 'clamp(12px, 6vw, 56px)'
    field.style.borderRadius = 'var(--r-s)'
    field.append(photo.el)
    stage.append(field)

    let chosen: keyof typeof surrounds = 'grey'
    const readout = env.readout(() => env.t('result'))
    const redraw = (): void => {
      field.style.backgroundColor = surrounds[chosen]
      readout.set(env.t('unchanged', { surround: env.t(chosen) }))
    }
    const choice = env.segmented({
      label: () => env.t('surround'),
      value: chosen,
      options: options.map((id) => ({ id, label: () => env.t(id) })),
      onChange(id) {
        chosen = id
        env.interacted()
        redraw()
      },
    })
    controls.append(choice.el, readout.el)
    redraw()
    return { redraw }
  },
}
export default surround

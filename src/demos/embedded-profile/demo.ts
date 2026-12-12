import type { Vec3 } from '../../colour/spaces'
import { createPhotoView, loadViewPhotos } from '../../ui/photo'
import type { Demo } from '../types'
import type { EmbeddedProfileParams } from './meta'
import { fileChannels, modes, profileMap, type ProfileMode } from '../profile-maps'

const demo: Demo<EmbeddedProfileParams> = {
  mount({ stage, controls, caption }, params, env) {
    const url = env.asset(`/photos/${params.photo}.jpg`)
    const photos = loadViewPhotos(url)
    let selected: ProfileMode = 'correct'
    let sample: Vec3 | undefined
    const label = document.createElement('span')
    caption.append(label)
    const view = env.keep(createPhotoView({
      onError: env.fail,
      url,
      photos,
      alt: () => env.t('photo.alt', { state: env.t(`mode.${selected}`) }),
      failedText: () => env.shared('photo.failed'),
    }))
    stage.append(view.el)
    const numbers = env.readout(() => env.t('numbers'))
    numbers.el.hidden = true
    const choice = env.segmented({
      options: modes.map(id => ({ id, label: () => env.t(`mode.${id}`) })),
      value: selected,
      label: () => env.t('reading'),
      onChange(id) {
        env.interacted()
        choose(id)
      },
    })
    const reset = env.reset(() => env.shared('reset'), () => {
      env.interacted()
      choice.value = 'correct'
      choose('correct')
    })
    controls.append(choice.el, numbers.el, reset.el)
    function choose(mode: ProfileMode): void {
      selected = mode
      view.setMap(profileMap(mode), true)
      redraw()
      env.announce(env.t(`effect.${mode}`))
    }
    function redraw(): void {
      label.textContent = env.t(`effect.${selected}`)
      view.refresh()
      if (!sample) return
      const [r, g, b] = fileChannels(sample, selected).map(v => env.format(v * 255, 0))
      numbers.set(env.t('numbers.values', { r: r!, g: g!, b: b! }))
    }
    photos.then(({ full }) => {
      if (env.signal.aborted) return
      try {
        const i = (Math.floor(full.height / 2) * full.width + Math.floor(full.width / 2)) * 4
        sample = [full.encoded[i]! / 255, full.encoded[i + 1]! / 255, full.encoded[i + 2]! / 255]
        redraw()
        numbers.el.hidden = false
      } catch (error) {
        env.fail(error)
      }
    }, () => { label.hidden = true })
    redraw()
    return { redraw }
  },
}
export default demo

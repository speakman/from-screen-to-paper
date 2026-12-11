import type { Demo } from '../../../../../src/demos/types'

// Reads one shared text that exists, two that do not, and one whose key is built at run time.
const sharer: Demo<Record<string, never>> = {
  mount(_parts, _params, env) {
    const which = 'known'
    const texts = [env.shared('known'), env.shared('nope'), env.shared("print.gone"), env.shared(`demo-${which}`)]
    return { redraw: () => texts }
  },
}

export default sharer

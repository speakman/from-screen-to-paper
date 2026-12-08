// A choice of one among a few options, as a radio group of buttons: arrow keys
// move the choice and wrap, only the chosen option is in the tab order. Built
// on buttons rather than native radio inputs, which some browsers draw with a
// white inner background whatever the page asks for.
import type { Text } from './text'

export function createSegmented<T extends string>(o: {
  options: { id: T; label: Text }[]
  value: T
  label: Text
  onChange(id: T): void
}): { el: HTMLElement; value: T; refresh(): void } {
  const el = document.createElement('div')
  el.className = 'segmented'
  el.setAttribute('role', 'radiogroup')

  const buttons = o.options.map((option) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute('role', 'radio')
    button.dataset.option = option.id
    return button
  })
  el.append(...buttons)

  const known = (id: T): T => {
    if (!o.options.some((option) => option.id === id)) {
      throw new Error(`createSegmented: "${id}" is not one of the options`)
    }
    return id
  }

  let value = known(o.value)

  const show = (): void => {
    buttons.forEach((button, index) => {
      const checked = o.options[index]!.id === value
      button.setAttribute('aria-checked', String(checked))
      button.tabIndex = checked ? 0 : -1
    })
  }

  const choose = (index: number): void => {
    const id = o.options[index]!.id
    if (id === value) return
    value = id
    show()
    o.onChange(id)
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => choose(index))
  })

  el.addEventListener('keydown', (event) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (move === undefined) return
    event.preventDefault()
    const current = o.options.findIndex((option) => option.id === value)
    const next = (current + move + buttons.length) % buttons.length
    choose(next)
    buttons[next]!.focus()
  })

  const refresh = (): void => {
    el.setAttribute('aria-label', o.label())
    buttons.forEach((button, index) => {
      button.textContent = o.options[index]!.label()
    })
    show()
  }
  refresh()

  return {
    el,
    get value() {
      return value
    },
    /** Sets the choice without reporting it, for example on reset. */
    set value(id: T) {
      value = known(id)
      show()
    },
    refresh,
  }
}

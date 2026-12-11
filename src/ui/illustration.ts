// Fixed drawing coordinates keep diagrams and their hit tests on the same grid at every viewport size.
export function illustration(stage: HTMLElement, width: number, height: number, label: () => string) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.style.display = 'block'
  canvas.style.width = '100%'
  canvas.style.height = 'auto'
  canvas.setAttribute('role', 'img')
  const refresh = () => canvas.setAttribute('aria-label', label())
  refresh()
  stage.append(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  return { canvas, ctx, refresh }
}

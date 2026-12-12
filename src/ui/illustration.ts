import type { Vec3 } from '../colour/spaces'
import { srgbEncode } from '../colour/transfer'

// Fixed drawing coordinates keep diagrams and their hit tests on the same grid at every viewport size.
export function paintSurface(width: number, height: number, label: () => string) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  el.style.cssText = 'display:block;width:100%;height:auto;border-radius:var(--r-s);'
  el.setAttribute('role', 'img')
  const refresh = () => el.setAttribute('aria-label', label())
  refresh()
  const ctx = el.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  return { el, ctx, refresh }
}

export function paintColour(rgb: Vec3): string {
  const bytes = rgb.map((value) => Math.round(255 * srgbEncode(Math.min(1, Math.max(0, value)))))
  return `rgb(${bytes.join(',')})`
}

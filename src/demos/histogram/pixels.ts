import { srgbDecode, srgbEncode } from '../../colour/transfer'

export const byte = (value: number): number => Math.round(255 * value)
const decoded = Float64Array.from({ length: 256 }, (_, value) => srgbDecode(value / 255))

export function exposure(stops: number): { linear: Float64Array; bytes: Uint8Array } {
  const scale = 2 ** stops
  const linear = decoded.map((light) => Math.min(1, scale * light))
  return { linear, bytes: Uint8Array.from(linear, (light) => byte(srgbEncode(light))) }
}

/** Weight decoded RGB in linear light and encode the resulting luminance as one sRGB grey. */
export function toneBand(red: number, green: number, blue: number): number {
  return red === green && green === blue
    ? red
    : byte(srgbEncode(0.2126 * decoded[red]! + 0.7152 * decoded[green]! + 0.0722 * decoded[blue]!))
}

export function warnings(red: number, green: number, blue: number): 'black' | 'white' | undefined {
  if (red === green && green === blue) {
    if (red === 0) return 'black'
    if (red === 255) return 'white'
  }
  return undefined
}

export function histogram(encoded: Uint8ClampedArray, tones: Uint8Array) {
  const bins = new Uint32Array(256)
  let blocked = 0
  let blown = 0
  for (let i = 0; i < encoded.length; i += 4) {
    const red = tones[encoded[i]!]!
    const green = tones[encoded[i + 1]!]!
    const blue = tones[encoded[i + 2]!]!
    const level = toneBand(red, green, blue)
    bins[level] = bins[level]! + 1
    const clip = warnings(red, green, blue)
    if (clip === 'black') blocked++
    if (clip === 'white') blown++
  }
  return { bins, blocked, blown }
}

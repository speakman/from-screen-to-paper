import type { Vec3 } from '../../colour/spaces'

export function rgbReading(encoded: Vec3): {
  channels: Vec3
  dominant: 'neutral' | 'red' | 'green' | 'blue' | 'red-green' | 'red-blue' | 'green-blue'
} {
  const [red, green, blue] = encoded.map((channel) => Math.round(channel * 255)) as Vec3
  const channels: Vec3 = [red, green, blue]
  if (red === green && green === blue) return { channels, dominant: 'neutral' }
  const max = Math.max(...channels)
  if (red === max) return { channels, dominant: green === max ? 'red-green' : blue === max ? 'red-blue' : 'red' }
  return { channels, dominant: green === max ? blue === max ? 'green-blue' : 'green' : 'blue' }
}

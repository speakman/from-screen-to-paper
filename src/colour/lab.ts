// CIE 1976 L*a*b* and its polar form LCh, relative to a given white.
import type { Vec3 } from './spaces'

// Exact CIE constants: ε = (6/29)³ and κ = (29/3)³.
const EPSILON = 216 / 24389
const KAPPA = 24389 / 27

export function xyzToLab(xyz: Vec3, white: Vec3): Vec3 {
  const f = (t: number) => (t > EPSILON ? Math.cbrt(t) : (KAPPA * t + 16) / 116)
  const fx = f(xyz[0] / white[0])
  const fy = f(xyz[1] / white[1])
  const fz = f(xyz[2] / white[2])
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

export function labToXyz(lab: Vec3, white: Vec3): Vec3 {
  const fy = (lab[0] + 16) / 116
  const fx = fy + lab[1] / 500
  const fz = fy - lab[2] / 200
  const finv = (f: number) => (f ** 3 > EPSILON ? f ** 3 : (116 * f - 16) / KAPPA)
  const y = lab[0] > KAPPA * EPSILON ? fy ** 3 : lab[0] / KAPPA
  return [finv(fx) * white[0], y * white[1], finv(fz) * white[2]]
}

/** Lab to [L, chroma, hue], hue in degrees 0..360. */
export function labToLch(lab: Vec3): Vec3 {
  const [l, a, b] = lab
  let hue = (Math.atan2(b, a) * 180) / Math.PI
  if (hue < 0) hue += 360
  // A hue a hair below zero rounds to exactly 360 when 360 is added.
  if (hue >= 360) hue -= 360
  return [l, Math.hypot(a, b), hue]
}

export function lchToLab(lch: Vec3): Vec3 {
  const [l, c, h] = lch
  const rad = (h * Math.PI) / 180
  return [l, c * Math.cos(rad), c * Math.sin(rad)]
}

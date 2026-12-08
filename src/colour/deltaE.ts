// CIEDE2000 colour difference, following the implementation notes of Sharma,
// Wu and Dalal (2005), with the parametric factors kL = kC = kH = 1.
import type { Vec3 } from './spaces'

const DEG = Math.PI / 180
const POW25_7 = 25 ** 7

/** Hue angle in degrees 0..360, zero for a neutral. */
function hueOf(a: number, b: number): number {
  if (a === 0 && b === 0) return 0
  const h = Math.atan2(b, a) / DEG
  return h < 0 ? h + 360 : h
}

export function deltaE2000(lab1: Vec3, lab2: Vec3): number {
  const [l1, a1, b1] = lab1
  const [l2, a2, b2] = lab2

  const cBar = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2
  const cBar7 = cBar ** 7
  const g = 0.5 * (1 - Math.sqrt(cBar7 / (cBar7 + POW25_7)))
  const a1p = (1 + g) * a1
  const a2p = (1 + g) * a2
  const c1p = Math.hypot(a1p, b1)
  const c2p = Math.hypot(a2p, b2)
  const h1p = hueOf(a1p, b1)
  const h2p = hueOf(a2p, b2)

  const dLp = l2 - l1
  const dCp = c2p - c1p
  const chromaProduct = c1p * c2p
  let dhp = 0
  if (chromaProduct !== 0) {
    dhp = h2p - h1p
    if (dhp > 180) dhp -= 360
    else if (dhp < -180) dhp += 360
  }
  const dHp = 2 * Math.sqrt(chromaProduct) * Math.sin((dhp / 2) * DEG)

  const lBarP = (l1 + l2) / 2
  const cBarP = (c1p + c2p) / 2
  let hBarP = h1p + h2p
  if (chromaProduct !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hBarP /= 2
    else if (hBarP < 360) hBarP = (hBarP + 360) / 2
    else hBarP = (hBarP - 360) / 2
  }

  const t =
    1 -
    0.17 * Math.cos((hBarP - 30) * DEG) +
    0.24 * Math.cos(2 * hBarP * DEG) +
    0.32 * Math.cos((3 * hBarP + 6) * DEG) -
    0.2 * Math.cos((4 * hBarP - 63) * DEG)
  const dTheta = 30 * Math.exp(-(((hBarP - 275) / 25) ** 2))
  const cBarP7 = cBarP ** 7
  const rc = 2 * Math.sqrt(cBarP7 / (cBarP7 + POW25_7))
  const lOffset = (lBarP - 50) ** 2
  const sl = 1 + (0.015 * lOffset) / Math.sqrt(20 + lOffset)
  const sc = 1 + 0.045 * cBarP
  const sh = 1 + 0.015 * cBarP * t
  const rt = -Math.sin(2 * dTheta * DEG) * rc

  const lTerm = dLp / sl
  const cTerm = dCp / sc
  const hTerm = dHp / sh
  return Math.sqrt(lTerm ** 2 + cTerm ** 2 + hTerm ** 2 + rt * cTerm * hTerm)
}

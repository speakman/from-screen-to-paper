import { bradford, WHITE_D50, WHITE_D65 } from '../../colour/adapt'
import { xyzToLab } from '../../colour/lab'
import { A98_TO_XYZ, mul, P3_TO_XYZ, SRGB_TO_XYZ, type Vec3 } from '../../colour/spaces'
import { a98Decode, srgbDecode } from '../../colour/transfer'

export const spaces = ['srgb', 'a98rgb', 'p3'] as const
export type Space = typeof spaces[number]
export const fixedRgb: Vec3 = [200 / 255, 40 / 255, 40 / 255]
export const matrices = { srgb: SRGB_TO_XYZ, a98rgb: A98_TO_XYZ, p3: P3_TO_XYZ }
const toD50 = bradford(WHITE_D65, WHITE_D50)

export function spaceXyz(space: Space): Vec3 {
  const decode = space === 'a98rgb' ? a98Decode : srgbDecode
  return mul(matrices[space], fixedRgb.map(decode) as Vec3)
}

export function spaceLab(space: Space): Vec3 {
  return xyzToLab(mul(toD50, spaceXyz(space)), WHITE_D50)
}

import { WHITE_D65 } from '../../colour/adapt'
import { labToXyz, lchToLab } from '../../colour/lab'
import { mul, XYZ_TO_SRGB, type Vec3 } from '../../colour/spaces'

export function redAt(shift: number): Vec3 {
  return mul(XYZ_TO_SRGB, labToXyz(lchToLab([54, 52, 29 + shift]), WHITE_D65))
}

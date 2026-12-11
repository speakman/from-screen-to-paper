import type { PaperId } from '../../print/model'
import type { Photo } from '../../ui/photo'
import { hatchGamutWarning } from './mask'

self.onmessage = ({ data }: MessageEvent<{ photo: Photo; paper: PaperId }>) => {
  const result = hatchGamutWarning(data.photo, data.paper)
  self.postMessage(result, { transfer: [result.pixels.buffer] })
}

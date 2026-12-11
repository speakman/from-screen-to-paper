import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({})
export type LabPrintParams = z.infer<typeof params>

const meta: DemoMeta<LabPrintParams> = {
  kind: 'how-labs-print',
  params,
  messageKeys: [
    'photo-paper', 'inkjet-paper', 'photo.alt', 'inkjet.alt', 'layers', 'result',
    'yellow', 'magenta', 'cyan', 'photo-base', 'ink', 'coating', 'inkjet-base',
    'yellow.detail', 'magenta.detail', 'cyan.detail', 'photo-base.detail', 'ink.detail', 'coating.detail', 'inkjet-base.detail',
  ],
  truthBasis: 'numeric',
}
export default meta

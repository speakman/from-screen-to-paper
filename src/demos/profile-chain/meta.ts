import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

export const links = ['camera', 'screen', 'lab'] as const
const params = z.strictObject({
  highlight: z.enum(links).default('camera'),
  choosePaper: z.boolean().default(false),
})
export type ProfileChainParams = z.infer<typeof params>

export default {
  kind: 'profile-chain',
  params,
  messageKeys: ['diagram', 'camera', 'file', 'screen', 'paper', 'link', 'link.camera', 'link.screen',
    'link.lab', 'paper.choice', 'paper.glossy', 'paper.lustre', 'paper.matte',
    'profile.glossy', 'profile.lustre', 'profile.matte', 'description',
    'description.camera', 'description.screen', 'description.lab', 'description.stock'],
  truthBasis: 'numeric',
} satisfies DemoMeta<ProfileChainParams>

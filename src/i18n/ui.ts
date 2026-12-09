// Interface strings from `src/content/ui.yaml`, read at build time.
import { getEntry } from 'astro:content'
import type { Bilingual } from '../content/schemas'

/** The text under `key`; a missing key fails the build. */
export async function ui(key: string): Promise<Bilingual> {
  const entry = await getEntry('ui', key)
  if (!entry) throw new Error(`ui.yaml has no key "${key}"`)
  return entry.data
}

export { fill, type FillValue } from './fill'

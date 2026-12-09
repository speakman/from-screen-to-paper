// Interface strings from `src/content/ui.yaml`, read at build time.
import { getEntry } from 'astro:content'
import type { Bilingual } from '../content/schemas'
import { fill } from './fill'

/** The text under `key`; a missing key fails the build. */
export async function ui(key: string): Promise<Bilingual> {
  const entry = await getEntry('ui', key)
  if (!entry) throw new Error(`ui.yaml has no key "${key}"`)
  return entry.data
}

export { fill, type FillValue } from './fill'

/** The heading of a part of the course, such as "Del A · Grunderna", the same in the course map and on the start page. */
export async function partHeading(letter: string): Promise<Bilingual> {
  const label = fill(await ui('part.label'), { letter })
  const name = await ui(`part.${letter.toLowerCase()}`)
  return { sv: `${label.sv} · ${name.sv}`, en: `${label.en} · ${name.en}` }
}

// Placeholders such as `{title}` in the interface strings, filled in at build time.
import type { Bilingual } from '../content/schemas'

/** A value for a placeholder: the same in both languages, or one per language. */
export type FillValue = string | number | Bilingual

/**
 * `text` in both languages with each `{name}` replaced by `values[name]`; a
 * placeholder without a value stays as it is. The values are inserted
 * literally, so `$&` or `$1` in a title stay as written.
 */
export function fill(text: Bilingual, values: Record<string, FillValue>): Bilingual {
  const one = (template: string, lang: keyof Bilingual) =>
    template.replace(/\{(\w+)\}/g, (match, name: string) => {
      const value = values[name]
      if (value === undefined) return match
      return typeof value === 'object' ? value[lang] : String(value)
    })
  return { sv: one(text.sv, 'sv'), en: one(text.en, 'en') }
}

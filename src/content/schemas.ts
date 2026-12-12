// Schemas of the content files. Every visible text is a `{ sv, en }` pair;
// Swedish is the original and English its equal. The same schemas serve the
// Astro collections and the content check in `scripts/check-content.ts`.
import { z, type ZodType } from 'astro/zod'

export type Bilingual = { sv: string; en: string }

const text = z.string().trim().min(1)

/** A text in Swedish and English, both non-empty after trimming. */
export const bilingual: ZodType<Bilingual> = z.strictObject({ sv: text, en: text })

/** Word limits per language for the text slots of a step. */
export const LIMITS = { task: 25, body: 60, notice: 30, more: 150 } as const

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case')
const order = z.number().int().nonnegative()
// YAML reads an unquoted 2026-12-08 as a date; either way it ends up as the string.
const date = z.union([
  z.date().transform((day) => day.toISOString().slice(0, 10)),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date YYYY-MM-DD'),
])
const status = z.enum(['stub', 'ready'])

export const moduleSchema = z.strictObject({
  part: z.enum(['start', 'A', 'B', 'C']),
  order,
  title: bilingual,
  goal: bilingual,
})

export const stepSchema = z
  .strictObject({
    status,
    module: id,
    order,
    title: bilingual,
    task: bilingual.optional(),
    notice: bilingual.optional(),
    body: bilingual.optional(),
    practice: z.strictObject({ text: bilingual, step: id }).optional(),
    more: bilingual.optional(),
    moreSamples: z.literal('wide-gamut-reds').optional(),
    demo: z
      .strictObject({
        kind: id,
        params: z.record(z.string(), z.unknown()).default({}),
        messages: z.record(z.string(), bilingual).default({}),
      })
      .optional(),
    block: z
      .strictObject({ kind: z.enum(['checklist', 'editor-table']), ref: id.optional() })
      .optional(),
    // A path inside the public folder, starting with `/`, as `asset()` takes it.
    download: z.strictObject({ file: z.string().regex(/^\/\S+$/), label: bilingual }).optional(),
    introduces: z.array(id).default([]),
    facts: z.array(id).default([]),
  })
  .superRefine((step, ctx) => {
    if (step.moreSamples && !step.more) {
      ctx.addIssue({ code: 'custom', path: ['moreSamples'], message: 'samples require a more section' })
    }
    if (step.status === 'ready' && !step.body) {
      ctx.addIssue({ code: 'custom', path: ['body'], message: 'a ready step needs a body' })
    }
  })

export const termSchema = z
  .strictObject({
    status,
    term: bilingual,
    aliases: z.array(text).optional(),
    menuLabel: text.optional(),
    definition: bilingual.optional(),
    introducedIn: id,
  })
  .superRefine((term, ctx) => {
    if (term.status === 'ready' && !term.definition) {
      ctx.addIssue({ code: 'custom', path: ['definition'], message: 'a ready term needs a definition' })
    }
  })

export const symptomSchema = z.strictObject({
  order,
  title: bilingual,
  fix: bilingual,
  causes: z
    .array(z.strictObject({ title: bilingual, check: bilingual, steps: z.array(id).min(1) }))
    .min(1),
})

export const photoSchema = z.strictObject({
  file: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*\.jpg$/, 'must be a kebab-case .jpg file name'),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: bilingual,
  title: text,
  creator: text,
  sourcePage: z.url(),
  upstreamSource: z.url().optional(),
  licence: z.enum(['CC0-1.0', 'PDM-1.0', 'US-Gov-PD']),
  licenceEvidence: text,
  checkedOn: date,
  archiveSnapshot: z.url().optional(),
  people: z.enum(['none', 'unidentifiable', 'crowd', 'identifiable']),
  trademarks: text,
  modifications: text,
})

export const factSchema = z
  .strictObject({
    claim: bilingual,
    value: text.optional(),
    // A primary source: a page about the claim itself, never a site's front page.
    source: z.url().refine((url) => new URL(url).pathname !== '/', 'must not be a front page'),
    checkedOn: date.optional(),
    status: z.enum(['verified', 'to-verify']),
  })
  .superRefine((fact, ctx) => {
    if (fact.status === 'verified' && !fact.checkedOn) {
      ctx.addIssue({ code: 'custom', path: ['checkedOn'], message: 'a verified fact needs the date it was checked' })
    }
  })

export const checklistSchema = z.strictObject({
  groups: z
    .array(z.strictObject({ id, title: bilingual.optional(), items: z.array(bilingual).min(1) }))
    .min(1),
})

export const editorsSchema = z.strictObject({
  checked: z.string().regex(/^\d{4}-\d{2}$/, 'must be a month YYYY-MM'),
  editors: z
    .array(
      z.strictObject({
        name: text,
        rows: z.array(z.strictObject({ function: text, en: text, sv: text.optional() })).min(1),
        caveats: z.array(bilingual),
      }),
    )
    .min(1),
  without: z.array(z.strictObject({ name: text })),
})

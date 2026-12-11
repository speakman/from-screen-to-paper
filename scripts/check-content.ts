// Validates the content files: schemas, both languages, word limits,
// placeholders, cross-references between files, demonstrations, downloads and
// photographs; in a release also stubs and unverified facts.
//
//   npm run check:content     # CONTENT_ROOT and PUBLIC_DIR select another site
//   npm run check:release
//
// Prints one line per problem and exits 1 when there is any.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parse } from 'yaml'
import type { ZodType } from 'astro/zod'
import {
  bilingual,
  checklistSchema,
  editorsSchema,
  factSchema,
  LIMITS,
  moduleSchema,
  photoSchema,
  stepSchema,
  symptomSchema,
  termSchema,
  type Bilingual,
} from '../src/content/schemas'
import type { DemoMeta } from '../src/demos/types'
import { PLACEHOLDER } from '../src/i18n/fill'
import { countWords, strayMarkup, termIds } from '../src/lib/rich'

type Lang = 'sv' | 'en'
const LANGS: readonly Lang[] = ['sv', 'en']

export interface Problem {
  file: string
  field: string
  lang?: Lang
  message: string
}

interface Entry<T> {
  id: string
  file: string
  data: T
}

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/

function listFiles(dir: string, extension: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => name.endsWith(extension) && statSync(join(dir, name)).isFile())
    .sort()
}

function readYaml(contentDir: string, file: string, problems: Problem[]): unknown {
  try {
    // The same options as Astro's own YAML reading, so both see the same data.
    return parse(readFileSync(join(contentDir, file), 'utf8'), { customTags: ['timestamp'], merge: true, schema: 'core' })
  } catch (error) {
    problems.push({ file, field: '', message: `not readable as YAML: ${(error as Error).message.split('\n')[0]}` })
    return undefined
  }
}

/** Turns the schema's complaints into problems; a trailing `sv` or `en` becomes the language. */
function validate<T>(schema: ZodType<T>, raw: unknown, file: string, problems: Problem[], prefix = ''): T | undefined {
  const result = schema.safeParse(raw)
  if (result.success) return result.data
  for (const issue of result.error.issues) {
    const path = issue.path.map(String)
    const last = path.at(-1)
    const lang = last === 'sv' || last === 'en' ? last : undefined
    if (lang) path.pop()
    const field = [prefix, ...path].filter(Boolean).join('.')
    problems.push({ file, field, ...(lang && { lang }), message: issue.message })
  }
  return undefined
}

/** Loads every `<id>.yaml` of a folder; entries that fail their schema are left out. */
function loadFolder<T>(contentDir: string, folder: string, schema: ZodType<T>, problems: Problem[]): Entry<T>[] {
  const entries: Entry<T>[] = []
  for (const name of listFiles(join(contentDir, folder), '.yaml')) {
    const file = `${folder}/${name}`
    const id = name.slice(0, -'.yaml'.length)
    if (!ID.test(id)) problems.push({ file, field: '', message: `the file name "${id}" is not a kebab-case id` })
    const raw = readYaml(contentDir, file, problems)
    if (raw === undefined) continue
    const data = validate(schema, raw, file, problems)
    if (data !== undefined) entries.push({ id, file, data })
  }
  return entries
}

function isBilingual(value: unknown): value is Bilingual {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const keys = Object.keys(value)
  return keys.length === 2 && keys.includes('sv') && keys.includes('en')
}

/** Calls `visit` for every `{ sv, en }` text inside a value, with its dotted path. */
function eachText(value: unknown, path: string, visit: (text: Bilingual, field: string) => void): void {
  if (isBilingual(value)) {
    visit(value, path)
  } else if (Array.isArray(value)) {
    value.forEach((item, i) => eachText(item, path ? `${path}.${i}` : String(i), visit))
  } else if (typeof value === 'object' && value !== null) {
    for (const [key, item] of Object.entries(value)) eachText(item, path ? `${path}.${key}` : key, visit)
  }
}

function placeholders(text: string): string[] {
  return [...new Set([...text.matchAll(PLACEHOLDER)].map((match) => match[1]))].sort()
}

/** Placeholders, term markup and term references in every text of an entry. */
function checkTexts(file: string, data: unknown, termIdSet: Set<string>, problems: Problem[]): void {
  eachText(data, '', (text, field) => {
    const sv = placeholders(text.sv).join(', ')
    const en = placeholders(text.en).join(', ')
    if (sv !== en) {
      problems.push({ file, field, message: `placeholders differ: sv has {${sv}}, en has {${en}}` })
    }
    for (const lang of LANGS) {
      if (strayMarkup(text[lang])) {
        problems.push({ file, field, lang, message: 'term markup must be [[term-id|visible words]]' })
      }
      for (const id of termIds(text[lang])) {
        if (!termIdSet.has(id)) problems.push({ file, field, lang, message: `unknown term "${id}"` })
      }
    }
  })
}

const DEMO_FOLDER = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/

/**
 * Every demonstration's description, by folder name. A folder of `demosDir` must
 * be a kebab-case id that starts with a letter (the site finds a demonstration's
 * code by its folder, and skips any other folder), and its `meta.ts` must name
 * the folder as its kind. A demonstration whose kind differs is still known by
 * its folder, so that the steps using it are not also reported.
 */
async function loadDemos(demosDir: string, problems: Problem[]): Promise<Map<string, DemoMeta<unknown>>> {
  const demos = new Map<string, DemoMeta<unknown>>()
  if (!existsSync(demosDir)) return demos
  for (const name of readdirSync(demosDir).sort()) {
    if (!statSync(join(demosDir, name)).isDirectory()) continue
    const folder = `demos/${name}`
    if (!DEMO_FOLDER.test(name)) {
      problems.push({ file: folder, field: '', message: `the demonstration folder "${name}" is not a kebab-case id starting with a letter` })
      continue
    }
    const metaFile = join(demosDir, name, 'meta.ts')
    if (!existsSync(metaFile)) continue
    const meta = (await import(pathToFileURL(metaFile).href)).default as DemoMeta<unknown>
    if (meta.kind !== name) {
      problems.push({ file: `${folder}/meta.ts`, field: 'kind', message: `the kind "${meta.kind}" differs from its folder "${name}"` })
    }
    demos.set(name, meta)
  }
  return demos
}

/** A key given to `env.shared` as a plain string: in quotes, or in backticks without `${`. */
const SHARED_CALL = /\benv\.shared\(\s*(?:'([^'\\]*)'|"([^"\\]*)"|`([^`$\\]*)`)/g

/**
 * Every distinct key a demonstration's `demo.ts` gives `env.shared` as a
 * literal, by file. A key built at run time is not seen; its demonstration's
 * own tests must cover it.
 */
function sharedKeys(demosDir: string): { file: string; key: string }[] {
  if (!existsSync(demosDir)) return []
  const found: { file: string; key: string }[] = []
  for (const name of readdirSync(demosDir).sort()) {
    const source = join(demosDir, name, 'demo.ts')
    if (!existsSync(source)) continue
    const keys = new Set([...readFileSync(source, 'utf8').matchAll(SHARED_CALL)].map((match) => match[1] ?? match[2] ?? match[3]!))
    for (const key of [...keys].sort()) found.push({ file: `demos/${name}/demo.ts`, key })
  }
  return found
}

export async function checkContent(o: {
  contentDir: string
  demosDir: string
  publicDir: string
  release: boolean
}): Promise<Problem[]> {
  const { contentDir, publicDir, release } = o
  const problems: Problem[] = []
  const add = (file: string, field: string, message: string, lang?: Lang) =>
    problems.push({ file, field, ...(lang && { lang }), message })

  const modules = loadFolder(contentDir, 'modules', moduleSchema, problems)
  const steps = loadFolder(contentDir, 'steps', stepSchema, problems)
  const terms = loadFolder(contentDir, 'terms', termSchema, problems)
  const symptoms = loadFolder(contentDir, 'symptoms', symptomSchema, problems)
  const photos = loadFolder(contentDir, 'photos', photoSchema, problems)
  const facts = loadFolder(contentDir, 'facts', factSchema, problems)
  const checklists = loadFolder(contentDir, 'checklists', checklistSchema, problems)
  const editors = loadFolder(contentDir, 'editors', editorsSchema, problems)
  const demos = await loadDemos(o.demosDir, problems)

  // Ids of every file present, valid or not, so that one broken file does not
  // also show up as a dangling reference everywhere it is named.
  const ids = (folder: string) =>
    new Set(listFiles(join(contentDir, folder), '.yaml').map((name) => name.slice(0, -'.yaml'.length)))
  const moduleIds = ids('modules')
  const stepIds = ids('steps')
  const termIdSet = ids('terms')
  const factIds = ids('facts')
  const checklistIds = ids('checklists')
  const photoIds = ids('photos')

  const ui: Entry<unknown>[] = []
  // Every key of ui.yaml, valid or not; undefined when the content has no ui.yaml (the fixture site uses the real one).
  let uiKeys: Set<string> | undefined
  if (existsSync(join(contentDir, 'ui.yaml'))) {
    const raw = readYaml(contentDir, 'ui.yaml', problems)
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      if (raw !== undefined) add('ui.yaml', '', 'must map keys to texts')
    } else {
      uiKeys = new Set(Object.keys(raw))
      for (const [key, value] of Object.entries(raw)) {
        const data = validate(bilingual, value, 'ui.yaml', problems, key)
        if (data) ui.push({ id: key, file: 'ui.yaml', data: { [key]: data } })
      }
    }
  }

  if (uiKeys) {
    for (const { file, key } of sharedKeys(o.demosDir)) {
      if (!uiKeys.has(`demo.${key}`)) add(file, 'env.shared', `ui.yaml has no "demo.${key}"`)
    }
  }

  for (const entry of [...modules, ...steps, ...terms, ...symptoms, ...photos, ...facts, ...checklists, ...editors, ...ui]) {
    checkTexts(entry.file, entry.data, termIdSet, problems)
  }

  for (const { file, data: step } of steps) {
    if (!moduleIds.has(step.module)) add(file, 'module', `unknown module "${step.module}"`)

    for (const slot of ['task', 'body', 'notice', 'more'] as const) {
      const text = step[slot]
      if (!text) continue
      for (const lang of LANGS) {
        const words = countWords(text[lang])
        if (words > LIMITS[slot]) add(file, slot, `${words} words; the limit is ${LIMITS[slot]}`, lang)
      }
    }

    if (step.practice && !stepIds.has(step.practice.step)) {
      add(file, 'practice.step', `unknown step "${step.practice.step}"`)
    }

    if (step.demo) {
      const meta = demos.get(step.demo.kind)
      if (!meta) {
        add(file, 'demo.kind', `unknown demonstration "${step.demo.kind}"`)
      } else {
        const params = meta.params.safeParse(step.demo.params)
        for (const issue of params.success ? [] : params.error.issues) {
          const name = issue.path.join('.')
          add(file, 'demo.params', `${name ? `${name}: ` : ''}${issue.message}`)
        }
        // A demonstration loads its photograph as /photos/<photo>.jpg.
        const photo = params.success ? (params.data as { photo?: unknown }).photo : undefined
        if (typeof photo === 'string') {
          if (!photoIds.has(photo)) add(file, 'demo.params.photo', `no photo record "${photo}" in photos/`)
          else if (!existsSync(join(publicDir, 'photos', `${photo}.jpg`))) {
            add(file, 'demo.params.photo', `"${photo}.jpg" is not in the public folder's photos/`)
          }
        }
        for (const [param, value] of Object.entries(step.demo.params)) {
          if (value && typeof value === 'object' && 'fact' in value && typeof value.fact === 'string') {
            if (!step.facts.includes(value.fact)) {
              add(file, `demo.params.${param}.fact`, `"${value.fact}" must also be listed in the step's facts`)
            }
          }
        }
        for (const key of meta.messageKeys) {
          if (!(key in step.demo.messages)) add(file, `demo.messages.${key}`, `the demonstration "${meta.kind}" needs this message`)
        }
        for (const key of Object.keys(step.demo.messages)) {
          if (!meta.messageKeys.includes(key)) add(file, `demo.messages.${key}`, `the demonstration "${meta.kind}" has no such message`)
        }
      }
    }

    if (step.block?.kind === 'checklist') {
      if (!step.block.ref) add(file, 'block.ref', 'a checklist block names its checklist')
      else if (!checklistIds.has(step.block.ref)) add(file, 'block.ref', `unknown checklist "${step.block.ref}"`)
    }
    if (step.block?.kind === 'editor-table' && !editors.some((entry) => entry.id === 'table')) {
      add(file, 'block.kind', 'there is no editors/table.yaml')
    }

    if (step.download && !existsSync(join(publicDir, step.download.file))) {
      add(file, 'download.file', `"${step.download.file}" is not in the public folder`)
    }

    for (const id of step.introduces) {
      if (!termIdSet.has(id)) add(file, 'introduces', `unknown term "${id}"`)
    }
    for (const id of step.facts) {
      if (!factIds.has(id)) add(file, 'facts', `unknown fact "${id}"`)
    }

    if (release && step.status === 'stub') add(file, 'status', 'a release has no stub steps')
  }

  const byPosition = new Map<string, string>()
  for (const { file, data: step } of steps) {
    const position = `${step.module}.${step.order}`
    const other = byPosition.get(position)
    if (other) add(file, 'order', `same module and order as ${other}`)
    else byPosition.set(position, file)
  }

  const usedInBody = Object.fromEntries(LANGS.map(lang => [
    lang, new Set(steps.flatMap(({ data }) => data.status === 'ready' && data.body ? termIds(data.body[lang]) : [])),
  ]))
  for (const { id, file, data: term } of terms) {
    const introducers = steps.filter((step) => step.data.introduces.includes(id)).map((step) => step.id)
    if (!stepIds.has(term.introducedIn)) {
      add(file, 'introducedIn', `unknown step "${term.introducedIn}"`)
    } else if (introducers.length > 1) {
      add(file, 'introducedIn', `introduced by more than one step: ${introducers.join(', ')}`)
    } else if (introducers.length === 0 && term.status === 'ready') {
      add(file, 'introducedIn', 'no step introduces this term')
    } else if (introducers.length === 1 && introducers[0] !== term.introducedIn) {
      add(file, 'introducedIn', `introduced by step "${introducers[0]}", not "${term.introducedIn}"`)
    }
    if (term.status === 'ready' && introducers.length === 1 && introducers[0] === term.introducedIn) {
      for (const lang of LANGS) {
        if (!usedInBody[lang]!.has(id)) add(file, 'term', 'no ready step links this term in its body', lang)
      }
    }
    if (release && term.status === 'stub') add(file, 'status', 'a release has no stub terms')
  }

  for (const { file, data: symptom } of symptoms) {
    symptom.causes.forEach((cause, i) => {
      for (const id of cause.steps) {
        if (!stepIds.has(id)) add(file, `causes.${i}.steps`, `unknown step "${id}"`)
      }
    })
  }

  const photoDir = join(publicDir, 'photos')
  const recorded = new Set(photos.map((photo) => photo.data.file))
  for (const { file, data: photo } of photos) {
    if (!existsSync(join(photoDir, photo.file))) add(file, 'file', `"${photo.file}" is not in the public folder's photos/`)
  }
  for (const name of listFiles(photoDir, '').filter((name) => !name.startsWith('.'))) {
    if (!recorded.has(name)) {
      add(relative(publicDir, join(photoDir, name)), '', 'this photo in the public folder has no record in photos/')
    }
  }

  for (const { id, file } of editors) {
    if (id !== 'table') add(file, '', 'the editors folder holds only table.yaml')
  }

  if (release) {
    for (const { file, data: fact } of facts) {
      if (fact.status !== 'verified') add(file, 'status', 'a release has no unverified facts')
    }
  }

  return problems
}

function format(problem: Problem): string {
  const where = [problem.field, problem.lang && `[${problem.lang}]`].filter(Boolean).join(' ')
  return `${problem.file}${where ? `: ${where}` : ''}: ${problem.message}`
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = join(import.meta.dirname, '..')
  const problems = await checkContent({
    contentDir: join(root, process.env.CONTENT_ROOT ?? 'src/content'),
    demosDir: join(root, 'src/demos'),
    publicDir: join(root, process.env.PUBLIC_DIR ?? 'public'),
    release: process.argv.includes('--release') || process.env.RELEASED === 'true',
  })
  for (const problem of problems) console.log(format(problem))
  process.exitCode = problems.length > 0 ? 1 : 0
}

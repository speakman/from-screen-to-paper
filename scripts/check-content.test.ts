import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkContent, type Problem } from './check-content'

const root = join(import.meta.dirname, '..')
const demosDir = join(root, 'src/demos')

function check(fixture: string, release = false): Promise<Problem[]> {
  const dir = join(import.meta.dirname, 'fixtures', fixture)
  return checkContent({ contentDir: dir, demosDir, publicDir: join(dir, 'public'), release })
}

async function only(fixture: string, release = false): Promise<Problem> {
  const problems = await check(fixture, release)
  expect(problems).toHaveLength(1)
  return problems[0]
}

describe('checkContent finds exactly one problem per broken rule', () => {
  it('a text without one of its languages', async () => {
    expect(await only('missing-language')).toMatchObject({ file: 'steps/a.yaml', field: 'body', lang: 'en' })
  })

  it('a text over its word limit', async () => {
    const problem = await only('too-long')
    expect(problem).toMatchObject({ file: 'steps/a.yaml', field: 'body', lang: 'sv' })
    expect(problem.message).toContain('61')
    expect(problem.message).toContain('60')
  })

  it('a ready step without a body', async () => {
    expect(await only('ready-without-body')).toMatchObject({ file: 'steps/a.yaml', field: 'body' })
  })

  it('a reference to a term that does not exist', async () => {
    const problem = await only('unknown-term')
    expect(problem).toMatchObject({ file: 'steps/a.yaml', field: 'body' })
    expect(problem.message).toContain('nope')
  })

  it('a term introduced by two steps', async () => {
    expect(await only('term-twice')).toMatchObject({ file: 'terms/t.yaml' })
  })

  it('a ready term that no step introduces', async () => {
    expect(await only('term-never')).toMatchObject({ file: 'terms/t.yaml' })
  })

  it('two steps in the same position', async () => {
    const problem = await only('same-position')
    const named = `${problem.file} ${problem.message}`
    expect(named).toContain('steps/a.yaml')
    expect(named).toContain('steps/b.yaml')
  })

  it('an unknown demonstration', async () => {
    expect(await only('unknown-demo')).toMatchObject({ file: 'steps/a.yaml', field: 'demo.kind' })
  })

  it('a message the demonstration needs is missing', async () => {
    expect(await only('missing-message')).toMatchObject({ file: 'steps/a.yaml', field: 'demo.messages.value' })
  })

  it('a message the demonstration does not use, such as a text it now takes from ui.yaml', async () => {
    const problem = await only('unused-message')
    expect(problem).toMatchObject({ file: 'steps/a.yaml', field: 'demo.messages.assumed' })
    expect(problem.message).toContain('no such message')
  })

  it('parameters the demonstration rejects', async () => {
    expect(await only('bad-params')).toMatchObject({ file: 'steps/a.yaml', field: 'demo.params' })
  })

  it('a placeholder in one language only', async () => {
    expect(await only('placeholder-mismatch')).toMatchObject({ file: 'steps/a.yaml', field: 'demo.messages.value' })
  })

  it('a symptom that points to a missing step', async () => {
    expect(await only('dangling-step')).toMatchObject({ file: 'symptoms/s.yaml' })
  })

  it('a fact id without a fact file', async () => {
    expect(await only('unknown-fact')).toMatchObject({ file: 'steps/a.yaml', field: 'facts' })
  })

  it('a download that is not in the public folder', async () => {
    expect(await only('missing-download')).toMatchObject({ file: 'steps/a.yaml', field: 'download.file' })
  })

  it('a photo without a record', async () => {
    expect(await only('photo-without-record')).toMatchObject({ file: 'photos/p.jpg', field: '' })
  })

  it('a photo record without a photo', async () => {
    expect(await only('record-without-photo')).toMatchObject({ file: 'photos/p.yaml', field: 'file' })
  })

  it('a file name that is not a kebab-case id', async () => {
    expect(await only('bad-file-name')).toMatchObject({ file: 'steps/Step_A.yaml', field: '' })
  })

  it('demonstration folders that are not kebab-case ids starting with a letter', async () => {
    const dir = join(import.meta.dirname, 'fixtures', 'bad-demo-folder')
    const problems = await checkContent({ contentDir: dir, demosDir: join(dir, 'demos'), publicDir: join(dir, 'public'), release: false })
    expect(problems.map((problem) => `${problem.file}|${problem.field}`).sort()).toEqual(['demos/2d-light|', 'demos/Room_Light|'])
  })

  it('a demonstration whose kind differs from its folder, used by a step that is not also reported', async () => {
    const dir = join(import.meta.dirname, 'fixtures', 'demo-kind-mismatch')
    const problems = await checkContent({ contentDir: dir, demosDir: join(dir, 'demos'), publicDir: join(dir, 'public'), release: false })
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatchObject({ file: 'demos/room-light/meta.ts', field: 'kind' })
    expect(problems[0]!.message).toContain('room-lamp')
  })

  it('a photo param that names no photo record', async () => {
    const dir = join(import.meta.dirname, 'fixtures', 'unknown-photo')
    const problems = await checkContent({ contentDir: dir, demosDir: join(dir, 'demos'), publicDir: join(dir, 'public'), release: false })
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatchObject({ file: 'steps/a.yaml', field: 'demo.params.photo' })
    expect(problems[0]!.message).toContain('forest-pth')
  })

  it('a photo param whose record has no file in the public folder, reported for the step and for the record', async () => {
    const dir = join(import.meta.dirname, 'fixtures', 'photo-param-without-file')
    const problems = await checkContent({ contentDir: dir, demosDir: join(dir, 'demos'), publicDir: join(dir, 'public'), release: false })
    expect(problems.map((problem) => `${problem.file}|${problem.field}`).sort()).toEqual(['photos/p.yaml|file', 'steps/a.yaml|demo.params.photo'])
  })

  it('a key given to env.shared as a literal that ui.yaml has no demo.<key> for, one line each', async () => {
    const dir = join(import.meta.dirname, 'fixtures', 'unknown-shared-text')
    const problems = await checkContent({ contentDir: dir, demosDir: join(dir, 'demos'), publicDir: join(dir, 'public'), release: false })
    expect(problems.map((problem) => `${problem.file}|${problem.field}|${problem.message}`).sort()).toEqual([
      'demos/sharer/demo.ts|env.shared|ui.yaml has no "demo.nope"',
      'demos/sharer/demo.ts|env.shared|ui.yaml has no "demo.print.gone"',
    ])
  })

  it('a stub step in a release', async () => {
    expect(await only('release-with-stub', true)).toMatchObject({ file: 'steps/a.yaml', field: 'status' })
    expect(await check('release-with-stub', false)).toEqual([])
  })

  it('an unverified fact in a release', async () => {
    expect(await only('release-with-unverified-fact', true)).toMatchObject({ file: 'facts/f.yaml' })
    expect(await check('release-with-unverified-fact', false)).toEqual([])
  })
})

describe('checkContent accepts the real content and the fixture site', () => {
  it('src/content', async () => {
    const problems = await checkContent({
      contentDir: join(root, 'src/content'),
      demosDir,
      publicDir: join(root, 'public'),
      release: false,
    })
    expect(problems).toEqual([])
  })

  it('tests/fixtures/content', async () => {
    const problems = await checkContent({
      contentDir: join(root, 'tests/fixtures/content'),
      demosDir,
      publicDir: join(root, 'tests/fixtures/public'),
      release: false,
    })
    expect(problems).toEqual([])
  })
})

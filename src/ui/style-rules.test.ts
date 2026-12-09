// The interface does not move and nothing in it depends on hover: no style
// under `src/` may use `:hover`, `@keyframes`, or a transition or animation
// other than `none`.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Every `.css` and `.astro` file under `dir`, as paths from the repository root. */
function styleFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return styleFiles(path)
    return /\.(css|astro)$/.test(entry.name) ? [path] : []
  })
}

/** The CSS of a file without its comments: the whole of a `.css` file, the `<style>` blocks of an `.astro` file. */
function css(path: string): string {
  const source = readFileSync(path, 'utf8')
  const styles = path.endsWith('.css') ? source : [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
  return styles.replace(/\/\*[\s\S]*?\*\//g, '')
}

/** What breaks the rule in `text`, one line per problem. */
function motionProblems(text: string): string[] {
  const found: string[] = []
  if (/:hover\b/.test(text)) found.push(':hover')
  if (/@(-[a-z]+-)?keyframes\b/.test(text)) found.push('@keyframes')
  for (const [, property, value] of text.matchAll(/(?:^|[;{\s])((?:-[a-z]+-)?(?:transition|animation)(?:-[a-z-]+)?)\s*:\s*([^;}]*)/g)) {
    if (!/^none\s*(!important)?\s*$/.test(value!.trim())) found.push(`${property}: ${value!.trim()}`)
  }
  return found
}

describe('the style rules', () => {
  it('finds :hover, @keyframes and a transition or animation that is not none', () => {
    expect(motionProblems('a:hover { color: red }')).toEqual([':hover'])
    expect(motionProblems('@keyframes spin { to { rotate: 1turn } }')).toEqual(['@keyframes'])
    expect(motionProblems('a { transition: opacity 0.2s; }')).toEqual(['transition: opacity 0.2s'])
    expect(motionProblems('a { animation-name: spin }')).toEqual(['animation-name: spin'])
    expect(motionProblems('* { animation: none !important; transition: none }')).toEqual([])
  })

  const files = styleFiles('src')

  it('reads the style files of the site', () => {
    expect(files).toContain(join('src', 'ui', 'ui.css'))
    expect(files.filter((path) => path.endsWith('.astro')).length).toBeGreaterThan(5)
  })

  for (const path of files) {
    it(`${path} has no hover style and no motion`, () => {
      expect(motionProblems(css(path))).toEqual([])
    })
  }
})

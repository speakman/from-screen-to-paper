// The site is served under a base path (for example `/from-screen-to-paper/`).
// With `trailingSlash: 'always'`, `import.meta.env.BASE_URL` always ends in `/`.
const base = import.meta.env.BASE_URL

/** Base-prefixed link to a page of the site. `path` must start and end with `/`. */
export function href(path: string): string {
  if (!path.startsWith('/') || !path.endsWith('/')) {
    throw new Error(`href() needs a path that starts and ends with "/", got "${path}"`)
  }
  return base + path.slice(1)
}

/** Base-prefixed path to a file in `public/`. `path` must start with `/`. */
export function asset(path: string): string {
  if (!path.startsWith('/')) {
    throw new Error(`asset() needs a path that starts with "/", got "${path}"`)
  }
  return base + path.slice(1)
}

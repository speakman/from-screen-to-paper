import { defineConfig } from 'astro/config'

// The same source builds the real site and the test fixture site; the
// environment decides which content (CONTENT_ROOT, read by
// `src/content.config.ts`), which public files and which output directory are
// used, and under which base path the site is served.
export default defineConfig({
  site: process.env.SITE_URL ?? 'http://localhost:4321',
  base: process.env.BASE_PATH ?? '/',
  trailingSlash: 'always',
  compressHTML: true,
  outDir: process.env.OUT_DIR ?? 'dist',
  // Each content root keeps its own content cache, so that building one site
  // after the other never mixes their entries.
  cacheDir: `./node_modules/.astro/${(process.env.CONTENT_ROOT ?? 'src/content').replaceAll('/', '-')}/`,
  publicDir: process.env.PUBLIC_DIR ?? 'public',
})

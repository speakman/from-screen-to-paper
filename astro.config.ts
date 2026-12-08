import { defineConfig } from 'astro/config'

// The same source builds the real site and the test fixture site; the
// environment decides which content, which public files and which output
// directory are used, and under which base path the site is served.
const contentRoot = process.env.CONTENT_ROOT ?? 'src/content'

export default defineConfig({
  site: process.env.SITE_URL ?? 'http://localhost:4321',
  base: process.env.BASE_PATH ?? '/',
  trailingSlash: 'always',
  compressHTML: true,
  outDir: process.env.OUT_DIR ?? 'dist',
  publicDir: process.env.PUBLIC_DIR ?? 'public',
  vite: {
    define: {
      'import.meta.env.CONTENT_ROOT': JSON.stringify(contentRoot),
    },
  },
})

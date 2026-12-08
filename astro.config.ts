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
  vite: {
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: {
              // Every demonstration is a file named `demo.ts`; its chunk is
              // named after its kind (`demo-probe.<hash>.js`), so that what a
              // page loads can be told apart. Other chunks keep Astro's names.
              chunkFileNames(chunk) {
                const kind = /\/src\/demos\/([a-z0-9-]+)\/demo\.ts$/.exec(chunk.facadeModuleId ?? '')?.[1]
                const name = kind ? `demo-${kind}` : chunk.name.replace(/[^\w.\-/]/g, '_')
                return `_astro/${name}.[hash].js`
              },
            },
          },
        },
      },
    },
  },
})

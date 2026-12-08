# Från skärm till papper — project instructions

Review profile: hobby

A static, bilingual (SV/EN) course about colour on screens and in photo prints,
built with Astro and published with GitHub Pages from `speakman/from-screen-to-paper`.

## Read first

- The design: `docs/superpowers/specs/2026-12-08-screen-to-paper-design.md`
- The plan and its **Global Constraints**, which bind every change: `tasks/todo.md`
- Work packages for the modules: `tasks/module-packages.md`
- The frozen interfaces, once the first slice is done: `docs/contracts.md`

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server; its log is the terminal it runs in |
| `npm run check:content` | Validates all content files; prints one line per problem |
| `npm run check:release` | The same, and fails on stubs and unverified facts |
| `npm run check` | `astro check` (types and templates) |
| `npm test` | Unit tests (Vitest); output in the terminal |
| `npm run test:e2e` | Builds the real site and the fixture site under the base path, then runs Playwright; the report is written to `playwright-report/`, traces to `test-results/` |
| `npm run build` | Content check, then the production build into `dist/` |
| `npm run bake:print` | Regenerates the tables of reachable colours in `src/print/boundaries/` |
| `npm run photos:prepare` | Prepares a photograph for `public/photos/` (offline tool) |

Commands appear as the plan's tasks add them; a command missing from
`package.json` has not been built yet.

## Where things surface

- Test state: the terminal, `playwright-report/`, `test-results/`.
- There is no server, no database and no credentials in this project. The site
  stores only one `localStorage` key in the visitor's browser.
- CI: GitHub Actions, workflow `.github/workflows/pages.yml` (`gh run list`).

## Rules that are easy to break

- No visible text in components or demonstrations; all text lives in
  `src/content/`, in Swedish and English.
- No third-party JavaScript at runtime, no web fonts, no request to any third
  party.
- The interface is achromatic and never pure white; there is no dark theme.
- Photographs are CC0 or public domain, each with a complete record, and are
  served from `public/photos/` with the sRGB profile embedded — never through
  `astro:assets`.
- A number or a claim about standards, products or practice needs a fact file
  with a primary source.
- Nothing personal about the owner, and no local absolute paths, in any
  committed file: the repository is public.

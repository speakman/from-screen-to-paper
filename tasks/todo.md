# Från skärm till papper — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a public, bilingual (SV/EN), static, interactive course that takes a beginner from how colour works to predictable photo-lab prints.

**Architecture:** An Astro static site with one page per step. All text lives in bilingual YAML content files validated at build time; both languages are rendered into every page and switched without reload. Each step hosts at most one framework-free demonstration loaded on demand, drawing with a hand-written colour module and a physical model of a generic print.

**Tech Stack:** Astro 7, TypeScript (strict), Vitest, Playwright, GitHub Actions and GitHub Pages. No third-party JavaScript at runtime.

**Spec:** `docs/superpowers/specs/2026-12-08-screen-to-paper-design.md` (called "the spec" below). Executors read it before any task. Draft Swedish copy: `tasks/consults/opus-pedagogy.md` §3. Verified technical facts: `tasks/research/tech-facts.md`. Licences: `tasks/research/assets-licences.md`. The plan review and what it changed: `tasks/reviews/`.

**This file** holds phases 0–2 in full detail (repository, foundation, first slice). Phases 3–5 (the modules in parallel, the remaining pages, review and release) are in `tasks/module-packages.md`; they are specified as work packages and get their step-level detail only after the first slice has confirmed the interfaces.

**Who does the work:** each task is implemented by a fresh `opus` subagent at medium effort; the main session reads every diff and every git action before a task counts as done. Parallel tasks use separate git worktrees.

## Global Constraints

- Astro `7.4.x` pinned exactly in the lockfile; Node `>=22.23.4` (CI uses Node 24); TypeScript strict; Vitest 5; Playwright 1.65.
- Zero runtime dependencies. `colorjs.io@0.7.1` is a devDependency used only in tests as an independent oracle.
- `trailingSlash: 'always'`. Every internal link goes through `href()` and every public file path through `asset()`. A query or fragment is appended to the result of `href()`.
- No visible text is written in a component or a demonstration. All of it comes from content files, in `sv` and `en`.
- Word limits per language: task ≤ 25, body ≤ 60, notice ≤ 30, more ≤ 150.
- Identifiers (steps, terms, facts, demonstrations, symptoms, photos) are English kebab-case. URLs are language-neutral.
- Interface is achromatic: `--bg: #eeeeee`, `--surround: #777777`, `--text: #1a1a1a`, `--line: #c4c4c4`, `--control: #dcdcdc`. No pure white, no accent colour, no dark theme, no web fonts (system font stack, tabular figures in readouts).
- Nothing opens on hover. Touch targets ≥ 44 px, with one exception: a term inside running text stays inline, and its hit area is the full height of its line. Every drag has a tap and a key equivalent.
- Rendering is sRGB for everyone (default canvas colour space). Only the "more" text of step 7.1 uses CSS `color(display-p3 …)`.
- Photographs: CC0 or public domain only, each with a complete record; JPEG with the sRGB ICC profile embedded, served from `public/photos/`, never through `astro:assets`.
- No third-party data tables are committed. Spectra come from formulas and from lamp definitions in this repository.
- The reference light is a Planck radiator at 5000 K. Lightness, chroma and hue derived from spectra are taken relative to the white of the light in use.
- A simulated print view shows the label from `ui.yaml` key `simulation.label` while it is on view. Default adaptation is `lamp`.
- "Level" always means the luminance of the print's bare paper as a share of the screen's white.
- One `localStorage` key, `screen-to-paper:v1`. No cookies, no analytics, no request to any third party.
- Tone: neutral and factual; no anecdotes; no video or broadcast framing; correct terms introduced and explained. Swedish is the original.
- No number or standards claim appears in a text unless the step lists a fact file for it (`src/content/facts/`), with a primary source.
- Source files stand on their own: no task numbers, review references or process notes in code or comments.
- Git: feature branches, conventional commits, atomic commits, never `--no-verify`. Nothing is created on GitHub without the owner's go-ahead.
- A task is done only when its verification command and output are shown.

## Review Focus

Conditions the spec implies but that are easy to leave untested. Each has its test in the task named.

1. **Storage unavailable, or holding malformed or out-of-range data** (private browsing, hand-edited values): the site works without persistence; bad data is discarded, never thrown. → Task 5.
2. **Language switched while a control is mid-range, a term explanation is open, or focus is on a control — including on a page opened with `?lang=`:** value, open explanation and focus are unchanged, and a reload keeps the new language. → Tasks 6, 8, 9.
3. **Deep link with an unknown `?lang=` or `?via=` value:** the page behaves as if the parameter were absent. → Tasks 6, 19.
4. **Paper test at its limits** (paper brighter than full screen white; a match near the bottom of the slider): a clear message, a result kept as a lower bound through every later view, and no view that exceeds the screen without saying so. → Tasks 10, 15, 16, 18.
5. **Narrow (320 px) and wide (1600 px) windows, 200 % text zoom, JavaScript off, a photograph or a demonstration that fails to load:** no horizontal scroll, controls reachable, Swedish text readable, and a plain message instead of an empty stage. → Tasks 7, 9, 12.

## Phases and gates

| Phase | Content | Gate at the end |
|---|---|---|
| 0 | Repository | — |
| 1 | Foundation (Tasks 1–13) | All automated checks green |
| 2 | First slice: "the print is too dark" (Tasks 14–21) | **Owner gate 1:** the owner reviews on his phone and computer; interfaces corrected once if needed, then frozen |
| 3 | Preparation, then the modules in parallel | Each module merged with green checks and a fact and language review |
| 4 | Remaining pages | — |
| 5 | Review and release | **Owner gate 2**, then the merge review, then release |

## File map

```
astro.config.ts  package.json  tsconfig.json  .nvmrc  vitest.config.ts  playwright.config.ts
CLAUDE.md  README.md  CREDITS.md
.github/workflows/pages.yml
scripts/check-content.ts            build-time content validation
tools/photos/prepare.ts             offline: crop, resize, sRGB, embed profile
docs/device-checklist.md            the hand checklist for the two owner gates
docs/contracts.md                   the frozen interfaces, written at the end of phase 2
src/lib/        url.ts  store.ts  course.ts  rich.ts
src/i18n/       lang.ts  T.astro  LangSwitch.astro
src/colour/     transfer.ts  spaces.ts  adapt.ts  lab.ts  deltaE.ts  spectral.ts  cct.ts  display.ts
src/print/      model.ts  tone.ts  reach.ts  gamut.ts  mapping.ts  table.ts  seeded.ts  papers/{glossy,lustre,matte}.json
src/ui/         slider.ts  segmented.ts  readout.ts  reset.ts  canvas.ts  photo.ts  ui.css
src/components/ Stage.astro  Term.astro  More.astro  ModuleMap.astro  StepNav.astro  ViaBanner.astro  Checklist.astro  EditorTable.astro
src/layouts/    Base.astro  Step.astro
src/demos/      types.ts  host.ts  <kind>/{meta.ts,demo.ts,demo.test.ts}
src/content/    schemas.ts  modules/  steps/  terms/  symptoms/  photos/  facts/  checklists/  editors/table.yaml  ui.yaml
src/content.config.ts
src/pages/      index.astro  step/[id].astro  troubleshooting/index.astro  troubleshooting/[id].astro  glossary.astro  about.astro
public/photos/  prepared photographs
tests/fixtures/content/   a small fixture site: its own modules, steps, terms, symptom, checklist, editor table
tests/e2e/fixture/        tests of frame, navigation, controls and host, run against the fixture site
tests/e2e/site/           tests of real steps and pages
```

---

# Phase 0 — Repository

### Task 0: Local repository and project instructions

**Status:** done — commit `a0c79bb` on `main`; branch `foundation` cut from it.

**Files:**
- Create: `.gitignore`, `README.md`, `CLAUDE.md`, `CREDITS.md`

**Interfaces:**
- Produces: a git repository on branch `main` with the existing `docs/` and `tasks/` committed; branch `foundation` for phase 1.

- [ ] **Step 1:** `git init -b main`; write `.gitignore` (`node_modules/`, `dist/`, `dist-fixture/`, `.astro/`, `test-results/`, `playwright-report/`, `originals/`, `.ruff_cache/`).
- [ ] **Step 2:** Write `CLAUDE.md` for this project: the commands (`npm run dev`, `build`, `check:content`, `test`, `test:e2e`, `bake:print`), where test output and the dev server log appear, the review profile (**proposed: `hobby`; the owner confirms**), and the Global Constraints above by reference to this file.
- [ ] **Step 3:** Commit: `chore: initialise repository with design and plan`. Then `git switch -c foundation`.

Verify: `git log --oneline` shows one commit; `git status` is clean.

---

# Phase 1 — Foundation

### Task 1: Project scaffold, base-path helper, test runners

**Status:** done — commit `42ba11a`; reviewed, approved. As built: the fixture build also takes `PUBLIC_DIR=tests/fixtures/public`; Playwright has a project per browser for the real site and a twin named `<browser>-fixture` for the fixture site; Vitest sets `BASE_URL` through `test.env`.

**Files:**
- Create: `package.json`, `astro.config.ts`, `tsconfig.json`, `.nvmrc`, `vitest.config.ts`, `playwright.config.ts`, `src/lib/url.ts`, `src/lib/url.test.ts`, `src/pages/index.astro`, `tests/e2e/site/smoke.spec.ts`

**Interfaces:**
- Produces:
  - `href(path: string): string` — base-prefixed internal link; throws unless `path` starts and ends with `/`.
  - `asset(path: string): string` — base-prefixed public file path; throws unless `path` starts with `/`.
  - `astro.config.ts`: `site: process.env.SITE_URL ?? 'http://localhost:4321'`, `base: process.env.BASE_PATH ?? '/'`, `trailingSlash: 'always'`, `compressHTML: true`, `outDir` and the content root taken from `OUT_DIR` (default `dist`) and `CONTENT_ROOT` (default `src/content`).
  - npm scripts: `dev`, `build`, `preview`, `check` (`astro check`), `test` (`vitest run`), and `test:e2e`, which builds the real site and the fixture site with `BASE_PATH=/from-screen-to-paper/` and then runs Playwright.
  - Playwright starts two servers from those builds: the real site on port 4321 and the fixture site (`CONTENT_ROOT=tests/fixtures/content`, `OUT_DIR=dist-fixture`) on port 4322, both under `/from-screen-to-paper/`. Projects: `chromium`, `firefox`, `webkit`, and `phone` (WebKit, 390 × 844, touch). Tests in `tests/e2e/site/` use the first server, tests in `tests/e2e/fixture/` the second.
  - Vitest defines `import.meta.env.BASE_URL` as `/from-screen-to-paper/`; environment `happy-dom` for files matching `src/{ui,demos,i18n}/**`.

- [ ] **Step 1: Write the failing test** `src/lib/url.test.ts`

```ts
expect(href('/')).toBe('/from-screen-to-paper/')
expect(href('/step/paper-test/')).toBe('/from-screen-to-paper/step/paper-test/')
expect(() => href('step/paper-test/')).toThrow()
expect(() => href('/step/paper-test')).toThrow()
expect(href('/step/paper-test/') + '?via=too-dark').toBe('/from-screen-to-paper/step/paper-test/?via=too-dark')
expect(asset('/photos/a.jpg')).toBe('/from-screen-to-paper/photos/a.jpg')
expect(() => asset('photos/a.jpg')).toThrow()
```

- [ ] **Step 2:** Run `npx vitest run src/lib/url.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Scaffold the project by hand (no interactive wizard), pin versions, implement `href` and `asset` on `import.meta.env.BASE_URL`.
- [ ] **Step 4:** Run `npx vitest run src/lib/url.test.ts`. Expected: PASS.
- [ ] **Step 5:** Write `tests/e2e/site/smoke.spec.ts`: `page.goto('./')` returns 200 at `/from-screen-to-paper/`, `html` has a `lang` attribute, every stylesheet and script on the page was fetched from under `/from-screen-to-paper/`, and no console error is logged.
- [ ] **Step 6:** Run `npx playwright install --with-deps && npm run test:e2e`. Expected: PASS in all four projects. (Create an empty `tests/fixtures/content/` so the fixture build succeeds; its content arrives in Task 4.)
- [ ] **Step 7:** Commit: `feat: scaffold site with base-path helpers and test runners`.

### Task 2: Colour arithmetic

**Status:** done — commit `c060ec9`; reviewed, approved (arithmetic checked against the published formulas, all 34 reference pairs against the published table).

**Files:**
- Create: `src/colour/transfer.ts`, `spaces.ts`, `adapt.ts`, `lab.ts`, `deltaE.ts`, each with a `.test.ts`; `src/colour/oracle.test.ts`

**Interfaces:**
- Produces:

```ts
export type Vec3 = [number, number, number]
export type Mat3 = [number, number, number, number, number, number, number, number, number] // row-major
// transfer.ts — encoded and linear values on 0..1; negative input mirrors through zero
export function srgbDecode(v: number): number
export function srgbEncode(v: number): number
export function a98Decode(v: number): number      // exponent 563/256
export function a98Encode(v: number): number
// spaces.ts
export function mul(m: Mat3, v: Vec3): Vec3
export function mulMat(a: Mat3, b: Mat3): Mat3
export function invert(m: Mat3): Mat3
export const SRGB_TO_XYZ: Mat3; export const XYZ_TO_SRGB: Mat3      // linear RGB ↔ XYZ, D65
export const P3_TO_XYZ: Mat3;   export const XYZ_TO_P3: Mat3
export const A98_TO_XYZ: Mat3;  export const XYZ_TO_A98: Mat3
export function luminance(linearSrgb: Vec3): number                 // 0.2126 R + 0.7152 G + 0.0722 B
// adapt.ts
export const WHITE_D65: Vec3    // [0.3127/0.3290, 1, (1-0.3127-0.3290)/0.3290]
export const WHITE_D50: Vec3    // [0.3457/0.3585, 1, (1-0.3457-0.3585)/0.3585]
export function bradford(fromWhite: Vec3, toWhite: Vec3): Mat3
// lab.ts
export function xyzToLab(xyz: Vec3, white: Vec3): Vec3
export function labToXyz(lab: Vec3, white: Vec3): Vec3
export function labToLch(lab: Vec3): Vec3          // hue in degrees 0..360
export function lchToLab(lch: Vec3): Vec3
// deltaE.ts
export function deltaE2000(a: Vec3, b: Vec3): number
```

- [ ] **Step 1: Write the failing tests**

```ts
// transfer
expect(srgbDecode(0.5)).toBeCloseTo(0.21404114, 8)
expect(srgbEncode(0.5)).toBeCloseTo(0.73535698, 8)
expect(srgbDecode(128 / 255)).toBeCloseTo(0.21586050, 8)
expect(srgbDecode(0.04045)).toBeCloseTo(0.04045 / 12.92, 12)
expect(srgbEncode(srgbDecode(0.3))).toBeCloseTo(0.3, 12)
expect(srgbDecode(-0.5)).toBeCloseTo(-0.21404114, 8)
// spaces
const w = mul(SRGB_TO_XYZ, [1, 1, 1])
expect(w[0]).toBeCloseTo(0.9505, 4); expect(w[1]).toBeCloseTo(1, 6); expect(w[2]).toBeCloseTo(1.0891, 4)
expect(luminance([1, 1, 1])).toBeCloseTo(1, 6)
// adapt
const d50 = mul(bradford(WHITE_D65, WHITE_D50), WHITE_D65)
d50.forEach((v, i) => expect(v).toBeCloseTo(WHITE_D50[i], 6))
// lab: sRGB red, adapted to D50
const red = xyzToLab(mul(bradford(WHITE_D65, WHITE_D50), mul(SRGB_TO_XYZ, [1, 0, 0])), WHITE_D50)
expect(red[0]).toBeCloseTo(54.29, 1); expect(red[1]).toBeCloseTo(80.80, 1); expect(red[2]).toBeCloseTo(69.89, 1)
// deltaE2000: Sharma, Wu and Dalal test data — include all 34 pairs from the published table;
// these three anchor the transcription
expect(deltaE2000([50, 2.6772, -79.7751], [50, 0, -82.7485])).toBeCloseTo(2.0425, 4)
expect(deltaE2000([50, 3.1571, -77.2803], [50, 0, -82.7485])).toBeCloseTo(2.8615, 4)
expect(deltaE2000([50, 2.8361, -74.0200], [50, 0, -82.7485])).toBeCloseTo(3.4412, 4)
```

`oracle.test.ts`: for 1000 seeded random encoded sRGB triples, our sRGB → Lab (D50) agrees with `colorjs.io` within 1e-3 per component; the same for Display P3 and Adobe RGB → XYZ within 1e-5; `deltaE2000` agrees within 1e-4 on 1000 random Lab pairs.

- [ ] **Step 2:** Run `npx vitest run src/colour`. Expected: FAIL.
- [ ] **Step 3:** Implement. Matrices are derived in code from the primaries' chromaticities and the white, not pasted as literals.
- [ ] **Step 4:** Run `npx vitest run src/colour`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add colour arithmetic checked against reference data`.

### Task 3: Spectra, light sources, colour temperature

**Status:** done — commits `896d6cd`, `32bfabd`, `7c1a843`, `324c7f2`; reviewed, approved (every formula coefficient confirmed against its published source). As built: the Planck closed form is checked against the spectrum-derived chromaticity from 2000 K to 25000 K; below 2000 K the analytic colour-matching fit is not accurate enough for that check, and the tool uses no light below 2000 K.

**Files:**
- Create: `src/colour/spectral.ts`, `src/colour/cct.ts`, each with a `.test.ts`

**Interfaces:**
- Consumes: `Vec3`, `Mat3`, `mul` (Task 2).
- Produces:

```ts
export const GRID_START = 380, GRID_STEP = 10, GRID_SIZE = 36           // 380..730 nm
export type Spectrum = Float64Array                                     // length GRID_SIZE
export function cmf(nm: number): Vec3                                   // CIE 1931 2° x̄ ȳ z̄, published analytic approximation
export function planck(kelvin: number): Spectrum                        // relative power
export function schematicLamp(id: 'led-blue-pump' | 'tri-band'): Spectrum
export function referenceLight(): Spectrum                              // planck(5000)
export function lightWhite(light: Spectrum): Vec3                       // XYZ of a perfect white, Y = 1
export function reflectedXyz(reflectance: Spectrum, light: Spectrum): Vec3 // relative to that white
export function xyzToLms(xyz: Vec3): Vec3                               // Hunt–Pointer–Estevez
// cct.ts
export function planckianXy(kelvin: number): [number, number]           // closed form, 1000..25000 K
export function daylightXy(kelvin: number): [number, number]            // CIE daylight locus formula, 4000..25000 K
export function whiteXy(kelvin: number): [number, number]               // what a kelvin control shows: Planck up to 4000 K,
                                                                        // daylight from 5000 K, a straight blend between
export function xyToXyz(xy: [number, number]): Vec3                      // Y = 1
```

- The colour-matching functions are the multi-lobe analytic fit of Wyman, Sloan and Shirley (2013); cite it in the file header. No table is committed.

- [ ] **Step 1: Write the failing tests**

```ts
const [x65, y65] = planckianXy(6500); expect(x65).toBeCloseTo(0.3135, 2); expect(y65).toBeCloseTo(0.3237, 2)
const [xa, ya] = planckianXy(2856);   expect(xa).toBeCloseTo(0.4476, 2);  expect(ya).toBeCloseTo(0.4074, 2)
const [xd, yd] = daylightXy(6504);    expect(xd).toBeCloseTo(0.3127, 3);  expect(yd).toBeCloseTo(0.3290, 3)
const [x5, y5] = daylightXy(5003);    expect(x5).toBeCloseTo(0.3457, 3);  expect(y5).toBeCloseTo(0.3585, 3)
expect(() => daylightXy(3000)).toThrow()
expect(whiteXy(3000)).toEqual(planckianXy(3000))
expect(whiteXy(6504)).toEqual(daylightXy(6504))
const mid = whiteXy(4500), p = planckianXy(4500), d = daylightXy(4500)
expect(mid[0]).toBeCloseTo((p[0] + d[0]) / 2, 9); expect(mid[1]).toBeCloseTo((p[1] + d[1]) / 2, 9)
expect(lightWhite(planck(5000))[1]).toBeCloseTo(1, 9)
// a flat reflectance of 0.5 gives half the white, in every light
expect(reflectedXyz(new Float64Array(36).fill(0.5), planck(3000))[1]).toBeCloseTo(0.5, 9)
// cone responses to narrow bands
const lms450 = xyzToLms(cmf(450)); expect(lms450[2]).toBeGreaterThan(lms450[0]); expect(lms450[2]).toBeGreaterThan(lms450[1])
const lms620 = xyzToLms(cmf(620)); expect(lms620[0]).toBeGreaterThan(lms620[1]); expect(lms620[1]).toBeGreaterThan(lms620[2])
// the chromaticity computed from the spectrum agrees with the closed form
for (const k of [2700, 5000, 6500]) {
  const wp = lightWhite(planck(k)), s = wp[0] + wp[1] + wp[2], [px, py] = planckianXy(k)
  expect(Math.abs(wp[0] / s - px)).toBeLessThan(0.003); expect(Math.abs(wp[1] / s - py)).toBeLessThan(0.003)
}
```

- [ ] **Step 2:** Run `npx vitest run src/colour/spectral.test.ts src/colour/cct.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add spectra, light sources and colour temperature`.

### Task 4: Content model and build check

**Status:** done — commits `fac08e7`, `31b0bff`, `89f65ec`; reviewed, approved after one fix round. As built: the check script runs with `tsx`; each content root has its own Astro cache directory; the check also enforces kebab-case file names, known modules, known `practice` targets, declared message keys and a single `editors/table.yaml`. Seven fact files exist, two of them verified.

**Files:**
- Create: `src/content/schemas.ts`, `src/content.config.ts`, `src/lib/rich.ts`, `src/lib/rich.test.ts`, `scripts/check-content.ts`, `scripts/check-content.test.ts`, `scripts/fixtures/<case>/…`, `src/content/modules/*.yaml` (all twelve), `src/content/ui.yaml`, `src/content/facts/*.yaml` (for Tasks 2–3), `tests/fixtures/content/…`
- Modify: `package.json` (`check:content`, `check:release`; `build` becomes `npm run check:content && astro build`)

**Interfaces:**
- Produces:

```ts
// schemas.ts (zod from 'astro/zod')
export const bilingual: ZodType<{ sv: string; en: string }>      // both trimmed, non-empty
export type Bilingual = { sv: string; en: string }
export const LIMITS = { task: 25, body: 60, notice: 30, more: 150 } as const
export const moduleSchema   // { part: 'start'|'A'|'B'|'C', order: number, title: Bilingual, goal: Bilingual }
export const stepSchema     // { status: 'stub'|'ready', module: string, order: number, title: Bilingual,
                            //   task?: Bilingual, notice?: Bilingual, body?: Bilingual (required when ready),
                            //   practice?: { text: Bilingual, step: string }, more?: Bilingual,
                            //   demo?: { kind: string, params: Record<string, unknown>, messages: Record<string, Bilingual> },
                            //   block?: { kind: 'checklist'|'editor-table', ref?: string },
                            //   download?: { file: string, label: Bilingual },
                            //   introduces: string[], facts: string[] }
export const termSchema     // { status: 'stub'|'ready', term: Bilingual, menuLabel?: string, definition?: Bilingual (required when ready), introducedIn: string }
export const symptomSchema  // { order: number, title: Bilingual, fix: Bilingual, causes: { title: Bilingual, check: Bilingual, steps: string[] }[] }
export const photoSchema    // { file, width, height, alt: Bilingual, title, creator, sourcePage, upstreamSource?,
                            //   licence: 'CC0-1.0'|'PDM-1.0'|'US-Gov-PD', licenceEvidence, checkedOn, archiveSnapshot?,
                            //   people: 'none'|'unidentifiable'|'crowd'|'identifiable', trademarks: string, modifications: string }
export const factSchema     // { claim: Bilingual, value?: string, source: string /* URL of a primary source */, checkedOn?: string, status: 'verified'|'to-verify' }
export const checklistSchema // { groups: { id: string, title?: Bilingual, items: Bilingual[] }[] }
export const editorsSchema   // { checked: string /* YYYY-MM */, editors: { name: string, rows: { function: string, en: string, sv?: string }[], caveats: Bilingual[] }[], without: { name: string }[] }
// rich.ts — the only markup in text is [[term-id|visible words]] and blank-line paragraphs
export function countWords(text: string): number
export function termIds(text: string): string[]
export function renderRich(text: string, lang: 'sv' | 'en'): string  // HTML-escaped; a term becomes
                                                                     // <button type="button" class="term" data-term="id" data-l-term="sv|en">
// check-content.ts
export interface Problem { file: string; field: string; lang?: 'sv' | 'en'; message: string }
export function checkContent(o: { contentDir: string; demosDir: string; publicDir: string; release: boolean }): Promise<Problem[]>
```

- Collections use one `glob` loader per folder. `editors/` is a folder with the single entry `table.yaml`, so the whole table is one entry; `ui.yaml` uses the `file` loader, whose top-level keys are the entries.
- The module ids, in order: `start` (part `start`, order 0), `light` 1, `screen` 2, `paper` 3 (part A), `brightness` 4, `white-light` 5, `gamut` 6, `colour-spaces` 7 (part B), `read-the-image` 8, `your-screen` 9, `preview` 10, `order` 11 (part C). Titles and goals come from the spec §7.
- A step's number is `<module order>.<step order>`; the step in `start` is shown without a number.
- A `stub` step needs only `status`, `module`, `order` and `title`; it renders as a page that says the step is not written yet.
- The fixture site `tests/fixtures/content/` has modules `start` and `alpha`; steps `intro` (block `checklist`), `one` (demonstration `probe`, a body with one term), `two` (demonstration `probe`), `three` (a `download`); one term; one symptom `sample` with path `one`, `two`; one checklist; `editors/table.yaml` with two editors, one caveat and one tool without soft proofing.

- [ ] **Step 1: Write the failing tests.** One fixture directory per rule under `scripts/fixtures/`, each expecting exactly one `Problem`:

| Fixture | Expected problem |
|---|---|
| `missing-language` — a step body with no `en` | `{ file: 'steps/a.yaml', field: 'body', lang: 'en' }` |
| `too-long` — a 61-word Swedish body | `field: 'body', lang: 'sv'`, message contains `61` and `60` |
| `ready-without-body` — `status: ready` and no body | `field: 'body'` |
| `unknown-term` — body contains `[[nope\|x]]` | `field: 'body'`, message contains `nope` |
| `term-twice` — two steps list the same id in `introduces` | `file: 'terms/t.yaml'` |
| `term-never` — a ready term no step introduces | `file: 'terms/t.yaml'` |
| `same-position` — two steps with equal module and order | names both files |
| `unknown-demo` — `demo.kind: nope` | `field: 'demo.kind'` |
| `missing-message` — a message key the demonstration requires is absent | `field: 'demo.messages.<key>'` |
| `bad-params` — parameters rejected by the demonstration's schema | `field: 'demo.params'` |
| `placeholder-mismatch` — `{n}` in `sv` but not in `en` | `field` names the message |
| `dangling-step` — a symptom cause names a step that does not exist | `file: 'symptoms/s.yaml'` |
| `unknown-fact` — a step lists a fact id with no file | `field: 'facts'` |
| `missing-download` — `download.file` not present in `publicDir` | `field: 'download.file'` |
| `photo-without-record` / `record-without-photo` | names the file |
| `release-with-stub` — a stub step, checked with `release: true` | `field: 'status'`; and no problem with `release: false` |
| `release-with-unverified-fact` — a `to-verify` fact, `release: true` | `file: 'facts/f.yaml'`; and no problem with `release: false` |

Plus: `countWords('Ett [[paper-white|vitt papper]] här')` is `4`; `termIds` of the same is `['paper-white']`; `renderRich('<b>', 'sv')` contains `&lt;b&gt;`; `checkContent` on the real `src/content` and on `tests/fixtures/content` returns `[]` with `release: false`.

- [ ] **Step 2:** Run `npx vitest run scripts src/lib/rich.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the schemas, the collections, `rich.ts`, and `checkContent`, which loads each `src/demos/*/meta.ts` to validate parameters and message keys. The CLI prints one line per problem and exits 1 when there is any; `check:release` passes `release: true`.
- [ ] **Step 4:** Write the twelve module files; the fixture content; an initial `ui.yaml` (keys: `site.name` — proposed "Från skärm till papper" / "From Screen to Paper", the owner confirms — `nav.next`, `nav.previous`, `nav.map`, `nav.course`, `nav.troubleshooting`, `nav.glossary`, `lang.switch`, `simulation.label`, `more.label`, `notice.label`, `practice.label`, `noscript.note`, `photo.failed`, `demo.failed`, `reset.label`, `stub.note`, `work-in-progress.note`); and fact files for what Tasks 2–3 rely on (the sRGB transfer function, the D50 and D65 chromaticities, the ΔE2000 test data, the analytic colour-matching functions), each with its primary source.
- [ ] **Step 5:** Run `npx vitest run scripts src/lib/rich.test.ts && npm run check:content && CONTENT_ROOT=tests/fixtures/content OUT_DIR=dist-fixture npx astro build`. Expected: tests PASS; the content check prints nothing and exits 0; the fixture build succeeds, which proves that the collections — including the single-entry editor table, the checklist and the download — load in a real Astro build.
- [ ] **Step 6:** Commit: `feat: add bilingual content model with build-time validation`.

### Task 5: Learner state

**Status:** done — commits `aac6bb1`, `de60486`; reviewed, approved. As built: when stored state cannot be read, or saving fails, one warning naming the storage key is written to the developer console, without any stored value.

**Files:**
- Create: `src/lib/store.ts`, `src/lib/store.test.ts`

**Interfaces:**
- Produces:

```ts
// level: luminance of white paper as a share of screen white, linear, 0 < level <= 1
export interface PaperTest { level: number; brighterThanScreen: boolean; takenAt: string }
export interface LearnerState { lang?: 'sv' | 'en'; lastStep?: string; visited: string[]; paperTest?: PaperTest }
export interface LearnerStore { get(): LearnerState; update(patch: Partial<LearnerState>): void; markVisited(stepId: string): void }
export const STORAGE_KEY = 'screen-to-paper:v1'
export function createStore(storage?: Pick<Storage, 'getItem' | 'setItem'> | null): LearnerStore
```

- [ ] **Step 1: Write the failing tests**

```ts
// persists
const mem = fakeStorage(); createStore(mem).update({ lastStep: 'paper-test' })
expect(createStore(mem).get().lastStep).toBe('paper-test')
// storage that throws on every call: still works in memory
const s = createStore(throwingStorage()); s.update({ lastStep: 'x' }); expect(s.get().lastStep).toBe('x')
// no storage at all
expect(createStore(null).get()).toEqual({ visited: [] })
// malformed JSON is discarded, then overwritten
const bad = fakeStorage({ [STORAGE_KEY]: 'not json' }); expect(createStore(bad).get()).toEqual({ visited: [] })
// out-of-range values are dropped field by field
const odd = fakeStorage({ [STORAGE_KEY]: JSON.stringify({ lang: 'zz', visited: 'no', paperTest: { level: 7 } }) })
expect(createStore(odd).get()).toEqual({ visited: [] })
// visiting twice records once
const v = createStore(fakeStorage()); v.markVisited('a'); v.markVisited('a'); expect(v.get().visited).toEqual(['a'])
```

- [ ] **Step 2:** Run `npx vitest run src/lib/store.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add learner state that tolerates missing or bad storage`.

### Task 6: Two languages in one page

**Status:** done — commits `2fe3c52`, `b1d5bb6`, `6f4c338`; reviewed, approved after one fix round. As built: `applyLang(lang)` shows a language without storing it, so a shared `?lang=` link does not change the visitor's own stored choice; a unit test evaluates the inline head script against the same table as `resolveInitialLang`; the store now re-reads storage on every call, so several stores on one page keep each other's fields.

**Files:**
- Create: `src/i18n/lang.ts`, `src/i18n/lang.test.ts`, `src/i18n/T.astro`, `src/i18n/LangSwitch.astro`, `src/layouts/Base.astro`, `tests/e2e/fixture/language.spec.ts`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `createStore` (Task 5), `Bilingual` (Task 4).
- Produces:

```ts
export type Lang = 'sv' | 'en'
export function resolveInitialLang(i: { query: string | null; stored: string | null; navigator: readonly string[] }): Lang
export function getLang(): Lang
export function setLang(lang: Lang): void    // sets <html lang>, title and labels; stores the choice; if the URL has a
                                             // lang parameter, replaces it with history.replaceState, keeping every other
                                             // parameter and the fragment; dispatches 'langchange' on document
export function onLangChange(cb: (lang: Lang) => void, signal?: AbortSignal): void
```

- `T.astro` props `{ text: Bilingual; as?: string; rich?: boolean }` renders the element twice, `data-l="sv" lang="sv"` and `data-l="en" lang="en"`. CSS hides the one that does not match `html[lang]`.
- Attributes: an element with `data-label-sv` and `data-label-en` gets its `aria-label` set by `setLang`. `<html data-title-sv data-title-en>` drives `document.title`.
- `Base.astro` ships `<html lang="sv">` and a small inline head script that applies `resolveInitialLang`'s rule before first paint.

- [ ] **Step 1: Write the failing unit tests**

```ts
expect(resolveInitialLang({ query: 'en', stored: 'sv', navigator: ['sv-SE'] })).toBe('en')
expect(resolveInitialLang({ query: 'xx', stored: 'sv', navigator: ['en'] })).toBe('sv')
expect(resolveInitialLang({ query: null, stored: 'zz', navigator: ['sv'] })).toBe('sv')
expect(resolveInitialLang({ query: null, stored: null, navigator: ['en-GB', 'sv-SE'] })).toBe('sv')
expect(resolveInitialLang({ query: null, stored: null, navigator: ['de-DE'] })).toBe('en')
expect(resolveInitialLang({ query: null, stored: null, navigator: [] })).toBe('en')
// setLang on '…/step/one/?via=sample&lang=en#x' leaves '…/step/one/?via=sample&lang=sv#x'
// setLang on a URL without a lang parameter leaves the URL unchanged
```

- [ ] **Step 2:** Run `npx vitest run src/i18n/lang.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `lang.ts`, `T.astro`, `LangSwitch.astro`, `Base.astro`.
- [ ] **Step 4:** Write `tests/e2e/fixture/language.spec.ts`:
  - `./?lang=en` → `html[lang="en"]`; no `[data-l="sv"]` element is visible; `document.title` is the English title.
  - `./?lang=xx` behaves like `./`.
  - On `./`, using the switch changes `html[lang]` without a navigation and survives a reload.
  - On `./?lang=en`, switching to Swedish changes the parameter to `lang=sv`, and a reload shows Swedish.
  - The switch works by pointer and by keyboard.
  - With `localStorage` blocked (`context.addInitScript` making `setItem` throw) the switch still works for the page's lifetime.
- [ ] **Step 5:** Run `npx vitest run src/i18n && npm run test:e2e -- tests/e2e/fixture/language.spec.ts`. Expected: PASS.
- [ ] **Step 6:** Commit: `feat: render both languages and switch without reload`.

### Task 7: Page frame and navigation

**Status:** done — commits `2540ca6`, `c4edf76`, `a8ff1bb`, `0c99e18`, `6d61d9e`; reviewed, approved after one fix round. As built: every page starts with a skip link to the main content; the browser's accent colour, text selection, scrollbars and tap highlight are grey; the note for readers without JavaScript is an element hidden once a small head script has run; fixture step `two` is a stub, which tests that a stub shows only its title and a note; `learnerStore()` gives one shared store per page; `isReleased()` decides the work-in-progress note and `noindex`.

**Files:**
- Create: `src/lib/course.ts`, `src/lib/course.test.ts`, `src/layouts/Step.astro`, `src/components/ModuleMap.astro`, `StepNav.astro`, `More.astro`, `Checklist.astro`, `src/ui/ui.css`, `src/pages/step/[id].astro`, `tests/e2e/fixture/frame.spec.ts`
- Modify: `src/layouts/Base.astro`, `src/pages/index.astro`

**Interfaces:**
- Consumes: content collections (Task 4), `T.astro`, `href`.
- Produces:

```ts
export interface StepRef { id: string; module: string; number: string; title: Bilingual }   // number '' for the start step
export function orderedSteps(modules: ModuleEntry[], steps: StepEntry[]): StepRef[]
export function neighbours(ordered: StepRef[], id: string): { previous?: StepRef; next?: StepRef }
export function symptomPath(symptom: SymptomEntry): string[]      // step ids in order, without repeats
```

- `Step.astro` renders, in this order: sticky top bar (map button, `<module number> <module title> · <n>/<m>`, language switch), progress dots, title, task, a slot for the stage, a slot for controls, notice (hidden until the step container has `data-interacted`), body, practice line, `More`, any `block`, any `download`, sticky bottom bar with Previous and "Next: <title of next step>".
- The step container is `<article data-step="<id>">`. Visiting a step calls `markVisited` and sets `lastStep`.
- Arrow keys ← → go to the previous and next step unless focus is in an `input`, `select`, `textarea` or `[role="slider"]`.
- `Checklist.astro` props `{ id: string }` renders one `<details>` per group with its items in both languages.
- `index.astro`: the two entrances and, when `lastStep` is stored, a primary "Fortsätt där du var" link.
- When the build variable `RELEASED` is not `true`, every page shows `work-in-progress.note` and carries `<meta name="robots" content="noindex">`.

- [ ] **Step 1: Write the failing unit tests**

```ts
// fixtures, not the real content
const modules = [{ id: 'light', part: 'A', order: 1 }, { id: 'start', part: 'start', order: 0 }]
const steps = [{ id: 'b', module: 'light', order: 2 }, { id: 's', module: 'start', order: 0 }, { id: 'a', module: 'light', order: 1 }]
const ordered = orderedSteps(modules as any, steps as any)
expect(ordered.map(s => s.id)).toEqual(['s', 'a', 'b'])
expect(ordered.map(s => s.number)).toEqual(['', '1.1', '1.2'])
expect(neighbours(ordered, 's').previous).toBeUndefined()
expect(neighbours(ordered, 'a')).toMatchObject({ previous: { id: 's' }, next: { id: 'b' } })
expect(neighbours(ordered, 'b').next).toBeUndefined()
expect(symptomPath({ causes: [{ steps: ['a', 'b'] }, { steps: ['b', 'c'] }] } as any)).toEqual(['a', 'b', 'c'])
```

- [ ] **Step 2:** Run `npx vitest run src/lib/course.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `course.ts`, the layout and components, and `ui.css` with the colour tokens from Global Constraints.
- [ ] **Step 4:** Write `tests/e2e/fixture/frame.spec.ts` against the fixture site's four steps:
  - From `intro`, Next's text contains the title of `one` and leads there; three Next presses reach `three`, where there is no Next; Previous returns.
  - ArrowRight on the body navigates; ArrowRight with focus in a range input does not.
  - At 320 px and at 1600 px width, and at 390 px with the root font size doubled, `document.documentElement.scrollWidth <= window.innerWidth`.
  - With JavaScript disabled the Swedish body text is visible and the element with `ui.yaml` key `noscript.note` is shown.
  - After visiting `two`, `./` shows the continue link pointing to it.
  - `intro` shows its checklist with exactly the fixture's groups; `three` shows a download link that resolves (200) under the base path.
  - Computed `background-color` of `body` is `rgb(238, 238, 238)`; no element on the page has `rgb(255, 255, 255)` as background.
  - Without `RELEASED`, the work-in-progress note is visible and the `robots` meta is `noindex`.
- [ ] **Step 5:** Run `npx vitest run src/lib/course.test.ts && npm run test:e2e -- tests/e2e/fixture/frame.spec.ts`. Expected: PASS.
- [ ] **Step 6:** Commit: `feat: add step page frame and navigation`.

### Task 8: Shared controls and term explanations

**Status:** done — commits `5c7be31`, `2273b17`, `a41935c`, `0349e7d`, `41a7fdd`, `db6b2b8`; reviewed, approved after one fix round. As built, differing from the interface below: `SliderOptions` also requires `decrease: Text` and `increase: Text`, the accessible names of the "−" and "+" buttons; the slider and the segmented control have value setters; a segmented control throws on a value that is not one of its options; the term explanation has a Close button and closes on a second tap of the same term; a term that occurs several times keeps its explanation at the occurrence the learner opened, also across a language switch; `src/ui/text.ts` holds the shared `Text` type.

**Files:**
- Create: `src/ui/slider.ts`, `segmented.ts`, `readout.ts`, `reset.ts`, `canvas.ts`, each with a `.test.ts` where it has logic; `src/components/Stage.astro`, `Term.astro`; `tests/e2e/fixture/terms.spec.ts`
- Modify: `src/ui/ui.css`, `src/layouts/Step.astro`

**Interfaces:**
- Produces:

```ts
type Text = () => string   // re-read on refresh(), so labels follow the language
export interface SliderOptions { min: number; max: number; step: number; value: number; label: Text;
  format?: (v: number) => string; stops?: { value: number; label: Text }[]; onInput(v: number): void; onCommit?(v: number): void }
export function createSlider(o: SliderOptions): { el: HTMLElement; value: number; refresh(): void }
export function createSegmented<T extends string>(o: { options: { id: T; label: Text }[]; value: T; label: Text; onChange(id: T): void }):
  { el: HTMLElement; value: T; refresh(): void }
export function createReadout(label: Text): { el: HTMLElement; set(text: string): void; refresh(): void }
export function createReset(label: Text, onReset: () => void): { el: HTMLButtonElement; refresh(): void }
export function fitCanvas(canvas: HTMLCanvasElement, maxDpr?: number): CanvasRenderingContext2D   // maxDpr default 2
```

- A slider is a native `<input type="range">` between a "−" and a "+" button; stops render as buttons under it. `onCommit` fires on release.
- `Stage.astro`: a `--surround` box with at least 12 px padding and a place for the simulation label, hidden until the demonstration asks for it.
- `Term.astro`: for each term on the page, one `popover="manual"` element holding the term in both languages, the English menu label, the definition and a link to the introducing step. A tap or click on a `.term` button opens it and records the term id. Escape, a tap outside the explanation (other than on the language switch), or a tap on another term closes it. Focus returns to the visible `.term` button with that term id — the one in the current language. Below 640 px it is fixed to the bottom of the viewport; above, it is positioned next to the term by a small script.

- [ ] **Step 1: Write the failing unit tests**

```ts
const seen: number[] = []
const s = createSlider({ min: 0, max: 1, step: 0.25, value: 0.5, label: () => 'L', onInput: v => seen.push(v) })
click(s.el.querySelector('[data-step="up"]')!);   expect(s.value).toBe(0.75)
click(s.el.querySelector('[data-step="up"]')!); click(s.el.querySelector('[data-step="up"]')!); expect(s.value).toBe(1) // clamps
click(s.el.querySelector('[data-step="down"]')!); expect(s.value).toBe(0.75)
expect(seen).toEqual([0.75, 1, 0.75])
let name = 'A'; const r = createSlider({ min: 0, max: 1, step: 1, value: 0, label: () => name, onInput() {} })
name = 'B'; r.refresh(); expect(r.el.querySelector('input')!.getAttribute('aria-label')).toBe('B')
// segmented: arrow keys move the choice and wrap; exactly one option is checked
```

- [ ] **Step 2:** Run `npx vitest run src/ui`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Write `tests/e2e/fixture/terms.spec.ts` on fixture step `one`, which has exactly one term:
  - Exactly one `.term` button is visible. Hovering it does not open the explanation; clicking does; Escape closes it and focus is on that button.
  - In the `phone` project the open explanation's bounding box touches the bottom of the viewport.
  - With the explanation open, using the language switch — by pointer and by keyboard — leaves it open, shows the other language, and a following Escape puts focus on the visible term button of the new language.
  - A tap outside closes it.
- [ ] **Step 5:** Run `npx vitest run src/ui && npm run test:e2e -- tests/e2e/fixture/terms.spec.ts`. Expected: PASS.
- [ ] **Step 6:** Commit: `feat: add shared controls and term explanations`.

### Task 9: Demonstration host and contract

**Status:** done — commits `16fc7e1`, `f4baf80`, `9f67b38`, `9e6a41d`, `20479f1`; reviewed, approved after two fix rounds. **The contract as built differs from the interface below, and the built one binds every later task:** `mount(parts: { stage, controls }, params, env)` — the picture goes in `parts.stage`, on the grey surround; controls and readouts go in `parts.controls`, under the stage on the page background. A demonstration makes its controls with `env.slider`, `env.segmented`, `env.readout` and `env.reset` and hands any other refreshable part to `env.keep`; the host refreshes them on a language change before `redraw()`. Their callbacks run under the same guard as `redraw()`. `env` also has `fail(error)` and `stepHref(stepId)`; `t()` throws on a missing placeholder value; `format()` uses the language's number notation. The source of truth is `src/demos/types.ts`. End-to-end specs of demonstrations use the shared helpers `tests/e2e/fixture/colours.ts` (only greys) and `tests/e2e/fixture/languages.ts` (no text of the other language left after a switch).

**Files:**
- Create: `src/demos/types.ts`, `src/demos/host.ts`, `src/demos/host.test.ts`, `src/demos/probe/meta.ts`, `src/demos/probe/demo.ts`, `tests/e2e/fixture/host.spec.ts`
- Modify: `src/layouts/Step.astro`, `src/pages/step/[id].astro`

**Interfaces:**
- Consumes: `LearnerStore`, `Lang`, `onLangChange`, `asset`.
- Produces:

```ts
export type TruthBasis = 'real-world' | 'perceptual-live' | 'numeric' | 'relative'
export interface DemoMeta<P> { kind: string; params: ZodType<P>; messageKeys: readonly string[]; truthBasis: TruthBasis }
export interface DemoEnv {
  readonly lang: Lang
  t(key: string, vars?: Record<string, string | number>): string   // throws, naming kind and key, when the key is missing
  format(n: number, digits?: number): string                        // decimal comma in sv, point in en
  readonly reducedMotion: boolean
  readonly store: LearnerStore
  asset(path: string): string
  interacted(): void                                                // first call reveals the notice line
  setSimulation(on: boolean): void                                  // shows or hides the stage's simulation label
  announce(text: string): void                                      // polite live region
  readonly signal: AbortSignal                                      // aborted when the element leaves the page
}
export interface Demo<P> { mount(root: HTMLElement, params: P, env: DemoEnv): { redraw(): void } }
export function kindOf(globKey: string): string                    // './room-light/demo.ts' → 'room-light'
export function defineHost(loaders: Record<string, () => Promise<{ default: Demo<any> }>>): void   // keys are kinds; registers <demo-host>
```

- A demonstration is `src/demos/<kind>/meta.ts` (default export `DemoMeta`, loadable without a DOM) and `src/demos/<kind>/demo.ts` (default export `Demo`).
- The page contains `<demo-host data-kind="…"><script type="application/json">{ "params": …, "messages": … }</script></demo-host>` inside `Stage`.
- `host.ts` builds `loaders` from `import.meta.glob('./[a-z]*/demo.ts')`, re-keyed with `kindOf`, so each demonstration is its own chunk.
- A language change and a resize (at most once per animation frame) call `redraw()`. They never call `mount` again.
- `probe` is a minimal demonstration used by the fixture site: one slider, one readout showing its value, and a segmented choice between a plain and a "simulated" view that calls `setSimulation`.

- [ ] **Step 1: Write the failing unit tests** (happy-dom, a fake demonstration passed through `defineHost`)

```ts
expect(kindOf('./room-light/demo.ts')).toBe('room-light')
// mounts once with parsed params and messages
// 'langchange' → redraw called once more; mount still called once
// removing the element aborts env.signal
// env.t('title') returns the current language's text; env.t('count', { n: 3 }) fills '{n}'
// env.t('nope') throws an Error whose message contains the kind and 'nope'
// env.format(0.5, 1) is '0,5' in sv and '0.5' in en
// env.interacted() sets data-interacted on the closest [data-step]; a second call changes nothing
// env.setSimulation(true) shows the simulation label of the closest stage; setSimulation(false) hides it
// an unknown kind, or a loader that rejects, shows the ui.yaml 'demo.failed' text in the stage and logs the error once
```

- [ ] **Step 2:** Run `npx vitest run src/demos/host.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the host and `probe`.
- [ ] **Step 4:** Write `tests/e2e/fixture/host.spec.ts` on the production build of the fixture site:
  - On step `one` the probe mounts: exactly one range input and one readout are present, each control at least 44 px high.
  - Among the JavaScript files requested, exactly one has `probe` in its name, and it was fetched from under `/from-screen-to-paper/`.
  - Moving the slider to a value, focusing it, then switching language keeps the value and the focus, and the readout's label is in the new language.
  - Choosing the simulated view shows the simulation label; choosing the plain view hides it.
  - Step `intro`, which has no demonstration, requests no file with `probe` in its name.
- [ ] **Step 5:** Run `npx vitest run src/demos && npm run test:e2e -- tests/e2e/fixture/host.spec.ts`. Expected: PASS.
- [ ] **Step 6:** Commit: `feat: add demonstration host and contract`.

### Task 10: From print colour to screen colour

**Status:** done — commits `8d4a505`, `a075f1b`, `22afc1f`; reviewed, approved after one fix round (the reviewer recomputed all three adaptation modes independently: agreement to 1e-4). As built: `ASSUMED_LEVEL` is 0.4 and is documented as an assumption, not a fact — it follows from the measured illuminance on office desks (fact `office-desk-illuminance`, verified), an assumed paper reflectance of 0.88, and an assumed screen white of about 330 cd/m² (fact `typical-screen-white`, still to verify; a release is blocked until it is). Non-finite inputs and an unknown adaptation value throw.

**Files:**
- Create: `src/colour/display.ts`, `src/colour/display.test.ts`, `src/content/facts/assumed-level.yaml`

**Interfaces:**
- Consumes: `Vec3`, `mul`, `XYZ_TO_SRGB`, `bradford`, `WHITE_D65`, `luminance` (Task 2); `lightWhite`, `planck` (Task 3); `PaperTest` (Task 5).
- Produces:

```ts
export type Adaptation = 'lamp' | 'screen' | 'paper'
export interface View { adaptation: Adaptation; level: number }   // level: luminance of the bare paper as a share of screen white; > 0
// xyz and paperWhite: colours relative to a perfect white under the lamp (that white has Y = 1). lampWhite: XYZ of that white.
// Returns linear sRGB, possibly above 1, scaled so that the bare paper's luminance on screen equals view.level.
export function printToDisplay(xyz: Vec3, lampWhite: Vec3, paperWhite: Vec3, view: View): Vec3
export function overRange(rgb: Vec3): boolean                      // any channel above 1
export const ASSUMED_LEVEL = 0.4                                    // used, and labelled, when no paper test is stored
export function levelFromPaperTest(stored: PaperTest | undefined): { level: number; assumed: boolean; lowerBound: boolean }
```

- `lamp`: adapt from the lamp's white to `WHITE_D65`. `screen`: no adaptation. `paper`: adapt from the paper's white to `WHITE_D65`, so bare paper is exactly neutral.
- `levelFromPaperTest`: no test → `{ ASSUMED_LEVEL, assumed: true, lowerBound: false }`; `brighterThanScreen` → `{ level: 1, assumed: false, lowerBound: true }`; otherwise the stored level.

- [ ] **Step 1: Write the failing tests**

```ts
const lw = lightWhite(planck(5000))
const paperW: Vec3 = [lw[0] * 0.86, 0.88, lw[2] * 0.93]        // a slightly bluish paper
// 'paper': bare paper is exactly screen white
printToDisplay(paperW, lw, paperW, { adaptation: 'paper', level: 1 }).forEach(v => expect(v).toBeCloseTo(1, 6))
// 'lamp': the paper's luminance is the level, and its tint shows
const p = printToDisplay(paperW, lw, paperW, { adaptation: 'lamp', level: 0.4 })
expect(luminance(p)).toBeCloseTo(0.4, 6); expect(p[2]).toBeGreaterThan(p[0])
// 'lamp': a perfect white is neutral under any lamp, and lighter than the paper
const warm = lightWhite(planck(2700)), paperWarm: Vec3 = [warm[0] * 0.88, 0.88, warm[2] * 0.88]
const w = printToDisplay(warm, warm, paperWarm, { adaptation: 'lamp', level: 0.4 })
expect(w[0]).toBeCloseTo(w[1], 6); expect(w[1]).toBeCloseTo(w[2], 6); expect(luminance(w)).toBeGreaterThan(0.4)
// 'screen': the lamp's colour shows
const [r, g, b] = printToDisplay(paperWarm, warm, paperWarm, { adaptation: 'screen', level: 0.4 })
expect(r).toBeGreaterThan(g); expect(g).toBeGreaterThan(b)
// under a lamp with the screen's own white, 'lamp' and 'screen' agree
const paper65: Vec3 = [WHITE_D65[0] * 0.9, 0.9, WHITE_D65[2] * 0.9]
const a = printToDisplay([0.2, 0.2, 0.2], WHITE_D65, paper65, { adaptation: 'lamp', level: 1 })
const c = printToDisplay([0.2, 0.2, 0.2], WHITE_D65, paper65, { adaptation: 'screen', level: 1 })
a.forEach((v, i) => expect(v).toBeCloseTo(c[i], 6))
expect(overRange(printToDisplay(paperW, lw, paperW, { adaptation: 'lamp', level: 1.3 }))).toBe(true)
expect(() => printToDisplay(paperW, lw, paperW, { adaptation: 'lamp', level: 0 })).toThrow()
expect(levelFromPaperTest(undefined)).toEqual({ level: ASSUMED_LEVEL, assumed: true, lowerBound: false })
expect(levelFromPaperTest({ level: 0.3, brighterThanScreen: false, takenAt: '' })).toEqual({ level: 0.3, assumed: false, lowerBound: false })
expect(levelFromPaperTest({ level: 1, brighterThanScreen: true, takenAt: '' })).toEqual({ level: 1, assumed: false, lowerBound: true })
```

- [ ] **Step 2:** Run `npx vitest run src/colour/display.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Write the fact file for `ASSUMED_LEVEL`: typical screen luminance and typical luminance of white paper indoors, from primary sources; set the constant to what they support. Commit: `feat: add print-to-screen conversion with explicit adaptation`.

### Task 11: The print model

**Status:** done — commits `3d06223` to `9f6ea87`, and `4c00bd4`; reviewed, approved after four fix rounds. **The model as built differs from the text below, and the built one binds every later task.** The three papers are three surfaces of one lab paper base: they share its white (95.1, 0.6, −4.6) and differ in the surface term; each dye is fitted to published density aims, which put the blacks at about L\* 4 (glossy), 6 (lustre) and 24.6 (matte). A paper's reach is computed at run time against the surface of its dye cube (`src/print/reach.ts`) and measured from the paper's own neutral axis: there are no boundary files, no bake tool and no `bake:print` script. `maxChroma(paper, …)` is the first exit along the ray from the axis; `gamut.ts` also exports `axisPoint`, `inside` and `reachBeyond(of, over, lightness, hue)`, and reaches of two gamuts are never subtracted from each other. The mapping keeps lightness and hue about the paper's axis. The tests check the reach against a direct inversion of the dye model, not against the sampled surface. Known limits, recorded for the final review: where a paper's surface folds back (its darkest saturated blue-violets) the reach steps, and printed chroma steps by up to 18 between neighbouring 8-bit colours; `perceptual` steps by up to 9 in light yellows. The acceptance test states the shape as the owner decided on 2026-12-08: at lightness 50 and above glossy never reaches beyond sRGB from 275° through 0° to 45°, and reaches beyond it by more than 2 somewhere between 90° and 230°, measured in one frame; matte against glossy as in spec §9.3 item 5.

This task carries the largest technical risk in the project. It has three parts that can be replaced separately (spec §9.3): the dye model, the table of reachable colours, and the mapping of a photograph onto a paper. No dye amounts are solved for.

**Files:**
- Create: `src/print/model.ts`, `gamut.ts`, `mapping.ts`, `table.ts`, each with a `.test.ts`; `src/print/acceptance.test.ts`; `src/print/papers/glossy.json`, `lustre.json`, `matte.json`; `tools/print-model/bake.ts`; `src/print/boundaries/glossy.json`, `lustre.json`, `matte.json`, `srgb.json`; fact files for every paper target
- Modify: `package.json` (`bake:print`)

**Interfaces:**
- Consumes: Tasks 2 and 3.
- Produces:

```ts
// model.ts
export type PaperId = 'glossy' | 'lustre' | 'matte'
export type IntentId = 'relative' | 'perceptual'
export interface Lobe { centre: number; width: number; height: number }     // nm, nm, density at full amount
export interface PaperParams {
  id: PaperId
  base: { level: number; tilt: number; blueLift: number }     // reflectance of bare paper: overall level, warm/cool tilt, lift at short wavelengths
  surface: number                                             // share of light reflected at the surface regardless of dye
  dyes: { c: Lobe[]; m: Lobe[]; y: Lobe[] }                   // each with its main lobe and its unwanted absorption
  targets: { whiteLab: Vec3; blackL: number }                 // published values the parameters must reproduce
  sources: { claim: string; url: string }[]
}
export function paper(id: PaperId): PaperParams
export function reflectance(p: PaperParams, amounts: Vec3): Spectrum          // amounts of c, m, y, each 0..1
export function printXyz(p: PaperParams, amounts: Vec3, light: Spectrum): Vec3 // relative to a perfect white under that light
export function paperWhite(p: PaperParams, light: Spectrum): Vec3             // printXyz at [0, 0, 0]
export function paperBlack(p: PaperParams, light: Spectrum): Vec3             // printXyz at [1, 1, 1]
// gamut.ts — largest chroma (C*ab) at a lightness and hue angle, Lab relative to the reference light's white
export type GamutId = PaperId | 'srgb' | `screen-on-${PaperId}`               // the last: sRGB after tone scaling onto that paper
export function maxChroma(of: GamutId, lightness: number, hueDegrees: number): number   // bilinear in the committed table
// mapping.ts
export function toneScaled(paperId: PaperId, r: number, g: number, b: number): Vec3    // encoded sRGB → Lab after tone scaling only
export function compressChroma(c: number, paperMax: number, screenMax: number): number // the 'perceptual' rule
export function printColour(paperId: PaperId, intent: IntentId, r: number, g: number, b: number): Vec3
//   encoded sRGB → XYZ of the print under the reference light, relative to that light's white
// table.ts
export interface PrintTable { size: number; data: Float32Array }              // size³ × 3 XYZ; red index varies fastest
export function printTable(paperId: PaperId, intent: IntentId): PrintTable    // 17³ nodes of printColour; built once, then reused
export function sampleTable(t: PrintTable, r: number, g: number, b: number, out: Vec3): void  // encoded sRGB 0..1; tetrahedral interpolation
```

- Dye model: `R(λ) = surface + (1 − surface) · base(λ) · 10^−(c·Dc(λ) + m·Dm(λ) + y·Dy(λ))`, where each `D` is a sum of Gaussian lobes.
- Tone scaling, in linear light: `XYZ' = black + (white − black) · XYZ / referenceWhite`, component by component, with `white = paperWhite` and `black = paperBlack` under the reference light, after adapting the sRGB colour to the reference light's white.
- `relative`: chroma becomes `min(c, paperMax)`. `perceptual`: `compressChroma` returns `c` when `screenMax <= paperMax` or `c <= 0.6 · paperMax`; otherwise it maps the range `[0.6 · paperMax, screenMax]` linearly onto `[0.6 · paperMax, paperMax]`. Lightness and hue are unchanged in both.
- Paper targets, starting values from `tasks/research/assets-licences.md` §2.3. Each is confirmed against its primary data sheet and written as a fact file before it is committed; a value the sheets do not support is replaced by the one they do.

| Paper | White L\*a\*b\* | Black L\* |
|---|---|---|
| glossy | 96.0, 0.7, −4.5 | 3 |
| lustre | 95.1, 0.6, −4.6 | 6 |
| matte | 95.1, 0.6, −4.6 | 23.5 |

**Corrected during the build (2026-12-08), after the implementer stopped at the decision point with measurements:**

- The three papers are three surfaces of one kind of lab photo paper. They share the paper base and differ in the surface term, which sets the black level. The matte target above replaces the first draft's 98.0, 0.0, 2.2 and black 20, which mixed the white of a cotton fine-art inkjet paper with the density of a lab paper; a maximum density of 1.38 gives a black lightness of about 23.5, not 20. A warm, very light paper white makes light yellows more saturated than on glossy paper, which is true of that paper and not what "matte" means here.
- `maxChroma` is the exact boundary along the ray at a fixed lightness and hue. For the three papers it is tabulated at the grid nodes by intersecting that ray with the sampled surface of the dye cube, and interpolated bilinearly between nodes. For `srgb` and `screen-on-<paper>` it is computed directly, by bisection with an inside test (the tone scaling is an invertible affine map of XYZ), and no table is stored for them. Only three boundary files are committed.
- The test "neighbouring hues on the grid differ by less than 15" is withdrawn: a gamut has cusps, and sRGB itself differs by 78 between neighbouring hues near yellow. It is replaced by two tests of what it was meant to guard: no holes (inside a paper's lightness range, no node is 0 between positive neighbours in hue), and stability under refinement (doubling the density of the surface sampling changes no node by more than 0.5).

- `tools/print-model/bake.ts` samples the surface of the dye cube (and of the sRGB cube, plain and tone-scaled) under the reference light, and writes, per gamut, the largest chroma on a grid of lightness 0–100 in steps of 2.5 and hue 0–355° in steps of 5°, rounded to two decimals. It is deterministic: no randomness, no dependence on time or machine.

- [ ] **Step 1: Write the failing model tests** `model.test.ts`

```ts
for (const id of ['glossy', 'lustre', 'matte'] as const) {
  const p = paper(id), light = referenceLight(), white = lightWhite(light)
  expect(deltaE2000(xyzToLab(paperWhite(p, light), white), p.targets.whiteLab)).toBeLessThan(1.5)
  expect(Math.abs(xyzToLab(paperBlack(p, light), white)[0] - p.targets.blackL)).toBeLessThan(1.5)
  // more dye never makes any wavelength lighter
  const r0 = reflectance(p, [0.3, 0.3, 0.3]), r1 = reflectance(p, [0.6, 0.6, 0.6])
  r1.forEach((v, i) => expect(v).toBeLessThanOrEqual(r0[i]))
  const bare = reflectance(p, [0, 0, 0])
  const share = (amounts: Vec3, index: number) => reflectance(p, amounts)[index] / bare[index]
  // each dye mainly removes its own third (index: 450 nm = 7, 540 nm = 16, 640 nm = 26)
  expect(share([1, 0, 0], 26)).toBeLessThan(0.15); expect(share([1, 0, 0], 7)).toBeGreaterThan(0.6)
  expect(share([0, 1, 0], 16)).toBeLessThan(0.15)
  expect(share([0, 0, 1], 7)).toBeLessThan(0.15);  expect(share([0, 0, 1], 26)).toBeGreaterThan(0.9)
  // and has the unwanted absorption real dyes have
  expect(share([0, 1, 0], 7)).toBeLessThan(0.85)    // magenta takes some blue
  expect(share([1, 0, 0], 16)).toBeLessThan(0.90)   // cyan takes some green
  // plausibility limits (a documented judgement, not a published figure): chroma of each solid dye and each pair
  for (const amounts of [[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,0,1],[0,1,1]] as Vec3[]) {
    const c = labToLch(xyzToLab(printXyz(p, amounts, light), white))[1]
    expect(c).toBeGreaterThan(40); expect(c).toBeLessThan(120)
  }
}
```

- [ ] **Step 2:** Run `npx vitest run src/print/model.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `model.ts` and choose the parameters of the three papers so the tests pass. Write the fact files and each JSON file's `sources`.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5: Write the failing tests for the rest**

```ts
// gamut.test.ts
// - for each paper: maxChroma is 0 at lightness below its black and above its white
// - for each paper: no hole — inside its lightness range no node is 0 between positive neighbours in hue
// - for each paper: doubling the density of the surface sampling changes no node by more than 0.5
// - maxChroma('srgb', L, h) at the lightness and hue of encoded sRGB (1,0,0) is within 0.5 of that colour's own chroma
// - maxChroma('srgb', …) agrees within 0.5 with an independent bisection at 200 seeded lightness–hue pairs
// - running the bake into a temp directory reproduces every committed boundary file byte for byte
// mapping.test.ts, for each paper
// - toneScaled(id, 1,1,1) is the Lab of paperWhite and toneScaled(id, 0,0,0) the Lab of paperBlack (1e-6)
// - for v in 0.1 … 0.9: the XYZ behind toneScaled(id, v,v,v) equals black + (white − black) · srgbDecode(v) (1e-9)
// - compressChroma(c, 50, 40) === c for any c (never expands); compressChroma(20, 50, 80) === 20 (below the knee);
//   compressChroma(80, 50, 80) === 50; it is strictly increasing in c on [30, 80]
// - 'relative', 500 seeded colours: lightness and hue of printColour equal those of toneScaled (1e-6),
//   and chroma equals min(chroma of toneScaled, maxChroma(id, L, h)) (1e-6)
// - 'perceptual', the same colours: chroma never exceeds that of toneScaled, and never exceeds maxChroma(id, L, h)
// table.test.ts
// - sampleTable is exact on a table that is a linear function of r, g, b, and returns the node value at every node
// acceptance.test.ts — the qualitative shape, spec §9.3 item 5
// - for each paper, toneScaled of encoded (0,0,1) and of (0,1,0) has chroma more than 5 above maxChroma at its lightness and hue
// - for lightness from (the highest paper black + 5) to 90 in steps of 10, at 12 hues: maxChroma('matte') <= maxChroma('glossy') + 1
// - reported, and expected to hold: at some lightness and some hue between 90° and 230°, maxChroma('glossy') exceeds maxChroma('srgb') by more than 2
```

- [ ] **Step 6:** Run `npx vitest run src/print`. Expected: FAIL.
- [ ] **Step 7:** Implement `gamut.ts`, `mapping.ts`, `table.ts` and `tools/print-model/bake.ts`; run `npm run bake:print`; commit the boundary files.
- [ ] **Step 8:** Run `npx vitest run src/print`. Expected: PASS.
- [ ] **Step 9: Decision point.** Do not adjust a parameter merely to make the last acceptance line pass, and do not loosen a tolerance. If the dye model cannot meet the shape tests with defensible parameters, stop and report with the numbers. The fallback is narrow: the boundary files are replaced by hand-specified ones in the same format, with their numbers documented as fact files; nothing else changes. If glossy does not reach beyond sRGB anywhere, report it: step 6.3 is then checked against a primary source or cut.
- [ ] **Step 10:** Commit: `feat: add print model with tables of reachable colours`.

### Task 12: Photographs

**Status:** done — commits `397756b`, `5baa5f3`, `a067fd4`, `9377e6f`, `06da79e`; reviewed, approved after one fix round (the view was run in Chromium, Firefox and WebKit by the reviewer). As built, differing from the interface below: `createPhotoView` also takes `onDraw?(result: { overRange })`, called after every draw — the view sets no attribute itself, and a demonstration sets `data-over-range` on its stage from it. With `onPick` the caller must also give `pickLabel`; the picture is then one tab stop, where the arrow keys move a marker by 2 % of the picture and Enter or Space picks, and a tap picks and moves the marker. The file is fetched and decoded once per view. `tools/photos/test-blocks.ts` generates `tests/fixtures/public/photos/test-blocks.jpg` (white, mid-grey and black blocks), the photograph on which Tasks 16–18 assert pixels. The photograph is "Path and footbridge in Gullmarsskogen ravine" by W.carter (CC0); `sharp` 0.35.6 is a devDependency used only under `tools/`. Open before release: the reverse-image search of spec §9.5, which a person has to do.

**Files:**
- Create: `tools/photos/prepare.ts`, `tools/photos/prepare.test.ts`, `src/ui/photo.ts`, `src/ui/photo.test.ts`, `src/content/photos/forest-path.yaml`, `public/photos/forest-path.jpg`
- Modify: `package.json` (`photos:prepare`; `sharp` as a devDependency), `CREDITS.md`

**Interfaces:**
- Produces:

```ts
// tools/photos/prepare.ts — offline only
export function prepare(input: string, output: string, o: { longEdge: number; crop?: { left: number; top: number; width: number; height: number } }): Promise<{ width: number; height: number }>
//   output is JPEG quality 85, converted to sRGB, sRGB ICC profile embedded, all other metadata removed
// src/ui/photo.ts
export interface Photo { width: number; height: number; encoded: Uint8ClampedArray }   // RGBA, sRGB-encoded
export function loadPhoto(url: string, longEdge: number): Promise<Photo>               // rejects when the image cannot be loaded or decoded
export type PixelMap = (r: number, g: number, b: number, out: Vec3) => void            // encoded 0..1 in, linear sRGB out
export function drawPhoto(ctx: CanvasRenderingContext2D, photo: Photo, map?: PixelMap): { overRange: boolean }
export function createPhotoView(o: { url: string; alt: () => string; map?: PixelMap; onPick?(x: number, y: number, rgb: Vec3): void; failedText: () => string }):
  { el: HTMLElement; setMap(map: PixelMap | undefined, settled: boolean): void; refresh(): void }
```

- `setMap(…, false)` draws at 480 px on the long edge while a control is being dragged; `setMap(…, true)` draws at full size. Pixels above the screen's range are drawn hatched and reported.
- A failed load replaces the canvas with `failedText()`.
- First photograph: a dark woodland scene with shadow detail. Starting candidate: `File:Path_and_footbridge_in_Gullmarsskogen_ravine.jpg` on Wikimedia Commons. Follow the procedure in spec §9.5 and write the complete record; if the page does not show CC0 or the reverse-image search finds an earlier copyrighted original, take the next candidate from `tasks/research/assets-licences.md` §1.4.

- [ ] **Step 1: Write the failing tests**

```ts
// prepare.test.ts — on a generated 3000×2000 Display-P3-tagged test image:
// output long edge is 1600; sharp(output).metadata().icc is defined and its description contains 'sRGB';
// metadata().exif is undefined
// photo.test.ts — drawPhoto with a map that multiplies by 2 reports overRange for a white pixel and not for a black one;
// drawPhoto without a map reproduces the encoded input exactly;
// loadPhoto rejects for a URL that cannot be loaded;
// createPhotoView given such a URL shows failedText() in place of the canvas, and refresh() re-reads it
```

- [ ] **Step 2:** Run `npx vitest run tools/photos src/ui/photo.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement; prepare the first photograph; write its record and its line in `CREDITS.md`.
- [ ] **Step 4:** Run the tests and `npm run check:content`. Expected: PASS, and the content check finds the file and its record.
- [ ] **Step 5:** Commit: `feat: add photograph pipeline and first recorded photograph`.

### Task 13: Continuous integration, and the question of publication

**Status:** done — commits `7c78fc2`, `4533fdf`, `760b9f7`, `47f782d`, `ccc329d`, `ebda434`; reviewed, approved after two fix rounds. The repository `speakman/from-screen-to-paper` was created and pushed on the owner's go on 2026-12-08, and the site is published at <https://speakman.github.io/from-screen-to-paper/> with the work-in-progress note and `noindex`. As built: `.github/workflows/pages.yml` runs `check`, `unit` and `e2e` on every push and pull request; after all three, on pushes to `main` and — until that branch is merged — to `foundation`, a job `build` builds the site and uploads it, and a job `deploy` publishes it. They are two jobs because a single job that uploaded and deployed lost a race with GitHub's list of artifacts and could not be re-run; a failed deployment is retried with "re-run failed jobs", never "re-run all jobs". The Pages environment allows both branches. The repository variables are `SITE_URL`, `BASE_PATH` and `RELEASED=false`. `LICENSE` (MIT) and `LICENSE-CONTENT.md` (CC BY 4.0) exist. The first run on Linux found two tests that depended on macOS: the Chromium projects now run with grey text antialiasing (`--disable-lcd-text`), and the module map moves focus to its close button when it opens as a sheet and back to the map button when it closes, unless focus is already elsewhere. This task ran after Task 14.

**Files:**
- Create: `.github/workflows/pages.yml`

**Interfaces:**
- Produces: on every push, jobs `check` (`npm run check:content`, `npm run check`), `unit` (`npm test`), `e2e` (`npm run test:e2e`, four Playwright projects, both sites). A `deploy` job with `withastro/action@v6` and `actions/deploy-pages@v5`, permissions `pages: write` and `id-token: write`, whose trigger depends on the owner's choice below. `SITE_URL`, `BASE_PATH` and `RELEASED` come from repository variables.

- [ ] **Step 1:** Write the workflow with the three checking jobs.
- [ ] **Step 2:** Run locally what the workflow runs: `npm ci && npm run check:content && npm run check && npm test && npm run test:e2e`. Expected: every command exits 0.
- [ ] **Step 3:** Commit: `ci: check and test on every push`.
- [ ] **Step 4 — decided by the owner on 2026-12-08:** a public repository named `from-screen-to-paper` under the account `speakman` (the `gh` CLI is signed in as that account); MIT for code and CC BY 4.0 for text and graphics; and the unfinished site is public while it is built: `deploy` runs on every push to `main`, and every page shows the work-in-progress note and is hidden from search engines until `RELEASED` is set at release.
- [ ] **Step 5 — decided by the owner on 2026-12-08:** the commits keep the e-mail address of his git identity. Nothing is rewritten before the first push.
- [ ] **Step 6:** Check that no committed file contains a local absolute path or other personal detail (`git grep -nE '/(Users|home)/[a-z]'` prints nothing); create the repository (`gh repo create speakman/from-screen-to-paper --public --source . --remote origin`); add the licence file; set the variables (`SITE_URL=https://speakman.github.io`, `BASE_PATH=/from-screen-to-paper/`, `RELEASED=false`); enable Pages with GitHub Actions as source; add the `deploy` job as chosen; push. Verify with `gh run list` that the run is green and, if published, that the address returns 200 and shows the work-in-progress note.

---

# Phase 2 — First slice: "the print is too dark"

Every task in this phase also writes the term files for the terms its steps introduce and the fact files its text relies on. Copy starts from `tasks/consults/opus-pedagogy.md` and is corrected against the spec. End-to-end tests of real steps live in `tests/e2e/site/`.

### Task 14: The preliminary step

**Status:** done — commits `b495e94`, `ab71598`, `aa1da1c`, `8c2ce2b`; reviewed, approved after two fix rounds (the reviewers opened every source in English and in Swedish). As built: the step introduces no term; its checklist has thirteen items in the four groups, and every night-mode item also has the learner switch off the schedule, so that the feature does not come back on; thirteen fact files, each verified against the vendor's own help page on 2026-12-08. The interface string `simulation.label` was brought to the design's wording in `d6880e6`. For the owner at the first gate: whether Windows in Swedish says "Nattljus" (Microsoft's settings path) or "nattläge" (its running text).

**Files:**
- Create: `src/content/steps/before-you-start.yaml`, `src/content/checklists/display-features.yaml`, `tests/e2e/site/before-you-start.spec.ts`

**Interfaces:**
- Consumes: `stepSchema` `block: { kind: 'checklist', ref: 'display-features' }`; `Checklist.astro` (Task 7).

- [ ] **Step 1:** Write the e2e test: the page shows exactly four groups (macOS, Windows, iOS, Android); opening one shows at least two items; the body contains the simulation statement; the page has no `demo-host`.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Write the content. Each checklist item names the feature and where it is switched off (automatic brightness, True Tone, Night Shift, Night light, HDR, content-adaptive brightness), each verified against the vendor's current help page and written as a fact file.
- [ ] **Step 4:** Run `npm run check:content && npm run test:e2e -- tests/e2e/site/before-you-start.spec.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add the preliminary step`.

### Task 15: The paper test (step 4.1)

**Status:** done — commits `9294be0`, `8996c64`, `1325711`, `d745ce9`; reviewed, approved (the reviewer drove the built page in Chromium, Firefox and WebKit at three widths and three pixel ratios). As built, differing from the text below: the demonstration follows the contract of `src/demos/types.ts` — the patch in the stage, the controls made through the environment. Its message keys are `slider`, `slider.decrease`, `slider.increase`, `brighter`, `result`, `result.close`, `result.times`, `result.many-times`, `result.screen-dimmer` and `conditions`. The result is said to screen readers by the readout itself, which is a live region, so `env.announce` is not used; the readout appears with the first result. There is no reset: a new match replaces the stored one. The step introduces the term `luminance` and lists the fact `srgb-transfer-function`. Added to the shared code with this task: a plain action button, `createButton` in `src/ui/button.ts`, handed to demonstrations as `env.button(label, onClick)`; and the start page now offers an entrance only when its page exists, with a test that every internal link of the start page answers. For the task that builds step 4.2: add the `practice` line that links this step forward.

**Files:**
- Create: `src/demos/paper-test/meta.ts`, `demo.ts`, `demo.test.ts`, `src/content/steps/paper-test.yaml`, `tests/e2e/site/paper-test.spec.ts`

**Interfaces:**
- Consumes: `Demo`, `DemoEnv`, `createSlider`, `createReset`, `createReadout`, `fitCanvas`, `srgbDecode`, `LearnerStore`.
- Produces:
  - meta: `kind: 'paper-test'`, params `{ start: number }` (encoded grey of the patch, default `1`), `truthBasis: 'real-world'`, messageKeys `['slider', 'brighter', 'result.close', 'result.times', 'result.many-times', 'result.screen-dimmer', 'conditions']`.
  - Pure helpers exported for tests: `matchLevel(encoded: number): number` (= `srgbDecode`) and
    `describeMatch(level: number, brighterThanScreen: boolean): { key: 'result.close' | 'result.times' | 'result.many-times' | 'result.screen-dimmer'; times?: number }`.

- Behaviour: a patch of one grey, at most 40 % of the stage's width, inside the surround. The slider runs over the encoded value 0.2–1.0 in steps of 0.01. The `conditions` line is always visible under the stage (spec §8). A button with the `brighter` text ("the paper is brighter even at the top") sets `brighterThanScreen`. On release the result is stored: `{ level, brighterThanScreen, takenAt }`.
- Result, always worded as an estimate: `brighterThanScreen` → `result.screen-dimmer`; with `ratio = 1 / level`: `ratio < 1.5` → `result.close`; `ratio >= 8` → `result.many-times`; otherwise `result.times` with `times = Math.round(ratio)` ("ungefär {times} gånger ljusare"). No decimals are ever shown.

- [ ] **Step 1: Write the failing tests**

```ts
expect(matchLevel(0.5)).toBeCloseTo(0.21404114, 8)
expect(describeMatch(0.3931, false)).toEqual({ key: 'result.times', times: 3 })   // ratio 2.54
expect(describeMatch(0.5, false)).toEqual({ key: 'result.times', times: 2 })
expect(describeMatch(0.7, false)).toEqual({ key: 'result.close' })                // ratio 1.43
expect(describeMatch(0.1, false)).toEqual({ key: 'result.many-times' })
expect(describeMatch(1, true)).toEqual({ key: 'result.screen-dimmer' })
// mounted with a fake env: moving the slider to 0.66 and committing stores level ≈ 0.3931 (4 decimals),
// brighterThanScreen false, and the readout text is t('result.times', { times: 3 })
// pressing the 'brighter' button stores { level: 1, brighterThanScreen: true } and shows t('result.screen-dimmer')
// redraw() after a language change keeps the slider value
```

e2e: the centre pixel of the patch equals `round(v × 255)` in all three channels for `v` = 1, 0.66, 0.2; the patch is no wider than 40 % of the stage; the `conditions` line is visible before any interaction; after reload the stored result is shown again; switching language with focus on the range input keeps focus and value.

- [ ] **Step 2:** Run `npx vitest run src/demos/paper-test`. Expected: FAIL.
- [ ] **Step 3:** Implement the demonstration and write the step content, terms and facts.
- [ ] **Step 4:** Run `npx vitest run src/demos/paper-test && npm run check:content && npm run test:e2e -- tests/e2e/site/paper-test.spec.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add the paper test`.

### Task 16: Room light (step 4.2)

**Files:**
- Create: `src/demos/room-light/meta.ts`, `demo.ts`, `demo.test.ts`, `src/content/steps/room-light.yaml`, `tests/e2e/site/room-light.spec.ts`

**Interfaces:**
- Consumes: `createPhotoView`, `createSlider`, `paper`, `paperWhite`, `printTable`, `sampleTable`, `referenceLight`, `lightWhite`, `printToDisplay`, `levelFromPaperTest`.
- Produces:
  - meta: `kind: 'room-light'`, params `{ photo: string; paper: PaperId }`, `truthBasis: 'relative'`, messageKeys `['slider', 'stop.quarter', 'stop.half', 'stop.now', 'stop.double', 'stop.four', 'stop.eight', 'frame.screen', 'frame.print', 'assumed', 'lower-bound', 'too-bright']`.
  - Pure helper: `viewLevel(stored: PaperTest | undefined, stops: number): { level: number; assumed: boolean; lowerBound: boolean }` = `levelFromPaperTest(stored)` with its level multiplied by `2^stops`.

- Behaviour: two frames side by side (stacked on a phone), "Skärm" showing the photograph unchanged and "Utskrift" showing it through `printTable(paper, 'relative')`, adaptation `lamp`, at `viewLevel`. One slider in stops from −2 to +3, step 0.25, with the six labelled stops. The simulation label is on. Where the print would exceed the screen, those pixels are hatched and `too-bright` is shown. Without a stored paper test, `assumed` is shown with a link to step 4.1; with a `brighterThanScreen` result, `lower-bound` is shown.

- [ ] **Step 1: Write the failing tests**

```ts
expect(viewLevel(undefined, 0)).toEqual({ level: ASSUMED_LEVEL, assumed: true, lowerBound: false })
expect(viewLevel({ level: 0.25, brighterThanScreen: false, takenAt: '' }, 1)).toEqual({ level: 0.5, assumed: false, lowerBound: false })
expect(viewLevel({ level: 0.25, brighterThanScreen: false, takenAt: '' }, -2).level).toBeCloseTo(0.0625, 10)
expect(viewLevel({ level: 1, brighterThanScreen: true, takenAt: '' }, 0)).toEqual({ level: 1, assumed: false, lowerBound: true })
```

e2e, reading canvas pixels: the "Skärm" frame's pixels are identical at −2, 0 and +3 stops; a mid-grey area of the "Utskrift" frame is, in linear light, a quarter as bright at −2 stops as at 0 (±2 %); at +3 stops with a stored level of 0.4 the stage has `data-over-range="true"` and the `too-bright` text is visible; with no stored test the `assumed` text is visible; with a stored `brighterThanScreen` result the `lower-bound` text is visible and, at 0 stops, a white area of the photograph has a luminance of 1 (±0.02).

- [ ] **Step 2:** Run `npx vitest run src/demos/room-light`. Expected: FAIL.
- [ ] **Step 3:** Implement and write the step content, terms and facts.
- [ ] **Step 4:** Run the unit tests, `npm run check:content`, and `npm run test:e2e -- tests/e2e/site/room-light.spec.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add the room-light step`.

### Task 17: Contrast range (step 4.3)

**Files:**
- Create: `src/demos/contrast-range/meta.ts`, `demo.ts`, `demo.test.ts`, `src/content/steps/contrast-range.yaml`, `tests/e2e/site/contrast-range.spec.ts`

**Interfaces:**
- Consumes: `toneScaled`, `printTable`, `createSegmented`, `createPhotoView`, `xyzToLab`, `srgbDecode`.
- Produces:
  - meta: `kind: 'contrast-range'`, params `{ photo: string }`, `truthBasis: 'relative'`, messageKeys `['choice', 'choice.screen', 'choice.glossy', 'choice.matte', 'wedge', 'steps-distinct']`.
  - Pure helper: `wedgeLightness(view: 'screen' | PaperId): number[]` — L\* of an 11-step wedge of encoded greys 0, 0.02, … 0.20: for `screen`, the lightness of the grey itself; for a paper, the lightness of `toneScaled`.
  - Pure helper: `distinctSteps(lightness: number[]): number` — neighbours whose L\* differ by at least 1.

- Behaviour: one segmented choice (screen, glossy, matte) switches both the photograph and the wedge under it. A readout gives `steps-distinct` with the count. The simulation label is on for the two papers and off for the screen.

- [ ] **Step 1: Write the failing tests**

```ts
const s = distinctSteps(wedgeLightness('screen')), g = distinctSteps(wedgeLightness('glossy')), m = distinctSteps(wedgeLightness('matte'))
expect(s).toBe(10); expect(g).toBeLessThanOrEqual(s); expect(m).toBeLessThan(g)
expect(wedgeLightness('matte')[0]).toBeGreaterThan(wedgeLightness('glossy')[0])   // matte black is lighter
expect(distinctSteps([0, 0.5, 2, 2.2, 5])).toBe(2)
```

e2e: choosing "matte" makes the darkest wedge patch lighter (higher pixel value) than choosing "glossy"; the simulation label is visible for both papers and absent for "screen".

- [ ] **Step 2:** Run `npx vitest run src/demos/contrast-range`. Expected: FAIL.
- [ ] **Step 3:** Implement and write the step content, terms and facts.
- [ ] **Step 4:** Run the unit tests, `npm run check:content`, and `npm run test:e2e -- tests/e2e/site/contrast-range.spec.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add the contrast-range step`.

### Task 18: Soft proof (step 10.1)

**Files:**
- Create: `src/demos/soft-proof/meta.ts`, `demo.ts`, `demo.test.ts`, `src/content/steps/soft-proof.yaml`, `tests/e2e/site/soft-proof.spec.ts`

**Interfaces:**
- Consumes: `printTable`, `sampleTable`, `paper`, `paperWhite`, `printToDisplay`, `levelFromPaperTest`, `View`.
- Produces:
  - meta: `kind: 'soft-proof'`, params `{ photo: string; paper: PaperId; intent: IntentId }`, `truthBasis: 'relative'`, messageKeys `['view', 'view.screen', 'view.print', 'paper-white', 'assumed', 'lower-bound']`.
  - Pure helper: `proofView(simulatePaperWhite: boolean, stored: PaperTest | undefined): View & { assumed: boolean; lowerBound: boolean }` — with simulation off, `{ adaptation: 'paper', level: 1, assumed: false, lowerBound: false }`; with it on, adaptation `lamp` and the fields of `levelFromPaperTest(stored)`.

- Behaviour: two controls. A segmented choice between the screen view and the simulated print; a switch "Simulera papperets vithet", on by default. The paper is fixed by the step (`lustre`); choosing papers belongs to step 10.2. The simulation label is on only while the print view is showing.

- [ ] **Step 1: Write the failing tests**

```ts
expect(proofView(false, undefined)).toEqual({ adaptation: 'paper', level: 1, assumed: false, lowerBound: false })
expect(proofView(true, undefined)).toEqual({ adaptation: 'lamp', level: ASSUMED_LEVEL, assumed: true, lowerBound: false })
expect(proofView(true, { level: 0.3, brighterThanScreen: false, takenAt: '' })).toEqual({ adaptation: 'lamp', level: 0.3, assumed: false, lowerBound: false })
expect(proofView(true, { level: 1, brighterThanScreen: true, takenAt: '' })).toEqual({ adaptation: 'lamp', level: 1, assumed: false, lowerBound: true })
```

e2e: in the screen view the canvas equals the photograph's pixels; in the print view with paper-white simulation off, a pixel that is white in the photograph is (255, 255, 255) within 1 per channel; with it on and a stored level of 0.4, the same pixel's luminance in linear light is 0.4 (±0.02) and its blue channel is at least as high as its red; the simulation label is visible in the print view only; with no stored test the `assumed` text is visible in the print view; with a `brighterThanScreen` result the `lower-bound` text is visible.

- [ ] **Step 2:** Run `npx vitest run src/demos/soft-proof`. Expected: FAIL.
- [ ] **Step 3:** Implement and write the step content, terms and facts.
- [ ] **Step 4:** Run the unit tests, `npm run check:content`, and `npm run test:e2e -- tests/e2e/site/soft-proof.spec.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add the soft-proof step`.

### Task 19: Troubleshooting — "the print is too dark"

**Files:**
- Create: `src/content/symptoms/too-dark.yaml`, `src/pages/troubleshooting/index.astro`, `src/pages/troubleshooting/[id].astro`, `src/components/ViaBanner.astro`, `tests/e2e/fixture/troubleshooting.spec.ts`, `tests/e2e/site/too-dark.spec.ts`
- Modify: `src/layouts/Step.astro`

**Interfaces:**
- Consumes: `symptomPath`, `neighbours`, `href`.
- Produces: each step page embeds, for every symptom whose path contains it, `{ id, title, path: { id, title }[] }` as JSON. With `?via=<id>` matching one of them, the banner replaces the place indicator ("Felsökning: <title> · n av m · Tillbaka till listan"), Previous and Next follow the path and keep `?via` (appended to `href()`'s result), and a link offers to continue the course from here.

- In this phase the `too-dark` symptom's causes list only steps that exist (4.1, 4.2, 4.3, 10.1). Phase 4 completes the path.

- [ ] **Step 1:** Write the tests. Fixture site, symptom `sample`: the symptom page shows the fix above the causes; "Visa stegen" opens step `one` with `?via=sample` and the banner reading 1 of 2; Next goes to `two` keeping `?via`; on `two` Next returns to the symptom page; `?via=nope` on a step shows the ordinary place indicator and ordinary neighbours; `?via=sample&lang=en` keeps both parameters after a language switch. Real site: the `too-dark` page's path is 4.1 → 4.2 → 4.3 → 10.1.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement and write the content.
- [ ] **Step 4:** Run `npm run check:content && npm run test:e2e -- tests/e2e/fixture/troubleshooting.spec.ts tests/e2e/site/too-dark.spec.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add troubleshooting entrance with symptom paths`.

### Task 20: Start, glossary and about pages

**Files:**
- Create: `src/pages/glossary.astro`, `src/pages/about.astro`, `tests/e2e/site/pages.spec.ts`
- Modify: `src/pages/index.astro`, `src/content/ui.yaml`

- Glossary: all ready terms, sorted by the current language's collation (re-sorted on language change), each with `id` as anchor, the English menu label where present, and a link to the introducing step.
- About: what the tool is; the simulation statement, including that the papers are a model of typical papers and not named products; that nothing is collected and nothing leaves the browser; image credits generated from the photo records; how to ask for an image to be removed (a link to the repository's issues).

- [ ] **Step 1:** Write the e2e test: the start page has both entrances; the glossary lists every ready term file, and its order differs correctly between `sv` and `en` for a pair chosen in the test; `glossary/#paper-white` scrolls to that term; the about page lists the photograph with creator and licence; no request leaves the site's origin while visiting all pages (`page.on('request')`).
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run check:content && npm run test:e2e -- tests/e2e/site/pages.spec.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add start, glossary and about pages`.

### Task 21: Slice verification and owner gate 1

**Files:**
- Create: `docs/device-checklist.md`, `docs/contracts.md`

- [ ] **Step 1:** Run the full pipeline fresh and keep the output: `npm ci && npm run check:content && npm run check && npm test && npm run test:e2e`.
- [ ] **Step 2:** Check this plan's phases 0–2 off item by item against the spec's §10 items 1–2 and list any gap.
- [ ] **Step 3:** Write `docs/device-checklist.md`: for the owner's phone and computer — every control operated with a thumb; the paper test in a dim and in a bright room, with the result it gave and whether that result seemed right; language switched mid-adjustment; each term opened; whether any sentence on a page was untrue on that screen; the Swedish text read for tone.
- [ ] **Step 4:** Write `docs/contracts.md`: the interfaces from Tasks 1–12 as they are in the code, as the single reference for the module agents.
- [ ] **Step 5 — owner gate 1:** give the owner the address (the published site, or his own network if nothing is public) and the checklist. Record his corrections. Apply corrections to shared interfaces now, in one change, and update `docs/contracts.md`. After this the interfaces are frozen.
- [ ] **Step 6:** Merge `foundation` into `main` through the merge review the project's `CLAUDE.md` prescribes.

Phases 3–5 continue in `tasks/module-packages.md`.

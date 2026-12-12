# Contracts: the shared interfaces of the course

This is the reference for building a step of the course: its content file,
its terms and facts, its demonstration with its description, its unit tests,
its end-to-end specs and its fixture step. It describes the shared code **as
it is with the first steps built** (the preliminary step, steps 4.1, 4.2,
4.3 and 10.1, the start page, the glossary and the about page).

**The code is the source of truth.** Where this document and the code
disagree, the code wins, and the document is wrong. A change to a shared
interface (anything under `src/lib`, `src/i18n`, `src/colour`, `src/print`,
`src/ui`, `src/demos/host.ts`, `src/demos/types.ts`, `src/demos/print-view.ts`,
the layouts, the components, the schemas, `ui.yaml`, the shared test helpers
or the fixture site) updates this document in the same change.

Read it whole before building a step. The three built print steps
(`room-light`, `contrast-range`, `soft-proof`) and the paper test are the
worked examples; copy their shape.

---

## 1. Content

### 1.1 Files and schemas

All schemas are in `src/content/schemas.ts`; the same schemas serve Astro's
collections (`src/content.config.ts`) and the content check
(`scripts/check-content.ts`). Every visible text is a `{ sv, en }` pair
(`bilingual`), both non-empty after trimming. Swedish is the original.
Identifiers and file names are English kebab-case (`^[a-z0-9]+(-[a-z0-9]+)*$`);
a file's id is its name without `.yaml`.

| Folder | Schema | Fields |
|---|---|---|
| `modules/<id>.yaml` | `moduleSchema` | `part` (`start`, `A`, `B`, `C`), `order`, `title`, `goal` |
| `steps/<id>.yaml` | `stepSchema` | see 1.2 |
| `terms/<id>.yaml` | `termSchema` | `status`, `term` {sv,en}, `aliases?` (search names such as abbreviations), `menuLabel?` (plain string: the English menu name), `definition?`, `introducedIn` (step id); a `ready` term needs a `definition` |
| `facts/<id>.yaml` | `factSchema` | `claim`, `value?`, `source` (URL, never a site's front page), `checkedOn?` (YYYY-MM-DD), `status` (`verified` needs `checkedOn`, or `to-verify`) |
| `photos/<id>.yaml` | `photoSchema` | see section 6 |
| `checklists/<id>.yaml` | `checklistSchema` | `groups: [{ id, title?, items: [bilingual, …] }]` |
| `editors/table.yaml` | `editorsSchema` | the menu table; only this one file may exist in the folder. `EditorTable.astro` renders its paths, caveats, date and list of tools without proofing |
| `symptoms/<id>.yaml` | `symptomSchema` | troubleshooting index, symptom pages and step navigation (§11) |
| `ui.yaml` | `bilingual` per top-level key | interface strings shared by every page (section 3.2) |

The real site reads `src/content/`; the fixture site sets `CONTENT_ROOT` to
`tests/fixtures/content/` (and `PUBLIC_DIR` to `tests/fixtures/public/`).
`ui.yaml` always comes from `src/content/`.

### 1.2 A step file

```yaml
status: ready            # stub | ready; a ready step needs a body
module: brightness       # a module id
order: 2                 # unique within the module; the step number is <module order>.<order>
title:   { sv: …, en: … }
task:    { sv: …, en: … }   # ≤ 25 words per language; one line, verb first
notice:  { sv: …, en: … }   # ≤ 30 words; shown only after the first use of the demonstration
body:    { sv: …, en: … }   # ≤ 60 words
practice:                   # optional: a link forward to a step that practises this one
  text: { sv: …, en: … }
  step: room-light
more:    { sv: …, en: … }   # ≤ 150 words; "Mer om detta", expands in place, never a control
moreSamples: wide-gamut-reds  # optional swatches inside the disclosure (§11)
demo:
  kind: room-light          # a demonstration folder under src/demos/
  params: { photo: forest-path, paper: glossy }
  messages:                 # exactly the demonstration's messageKeys, no more, no fewer
    slider: { sv: …, en: … }
block: { kind: checklist, ref: display-features }   # or { kind: editor-table }
download: { file: /downloads/x.jpg, label: { sv: …, en: … } }  # a path in public/
introduces: [illuminance]   # term ids this step introduces
facts: [srgb-transfer-function]  # fact ids its texts rely on
```

Word limits are `LIMITS` in `schemas.ts` (`task 25, body 60, notice 30,
more 150`), counted per language by `countWords` in `src/lib/rich.ts`: a word
is a whitespace-separated token with a letter or digit; a marked term counts
as its visible words.

A `stub` step shows only its title and the note `stub.note`; its demonstration,
task and texts are not rendered (but its demo block is still checked).

### 1.3 Rich text

`src/lib/rich.ts` knows exactly two marks, in `task`, `notice`, `body`,
`practice.text` and `more`:

- `[[term-id|visible words]]` — a term, rendered as a button that opens the
  term's explanation; each language inflects the visible words freely.
- A blank line separates paragraphs.

Everything else is plain text and is HTML-escaped. **Demonstration messages
are not rich text**: `env.t` returns them as plain strings, so a `[[…]]` in a
message is shown raw. The check still validates every term id it finds in
any text.

Placeholders `{name}` may appear in any text that code fills (demonstration
messages, `ui.yaml`). A name is anything without a space or a brace
(`{step-title}`, `{n}`): one pattern, `PLACEHOLDER` in `src/i18n/fill.ts`,
serves `fill`, the host's `env.t` and `env.shared`, and the content check.
The Swedish and English text of one entry must use the same set of
placeholders.

### 1.4 The content check

`npm run check:content` (`tsx scripts/check-content.ts`) prints one line per
problem as `file: field [lang]: message` and exits 1 on any. It checks the
real content only; the fixture content is checked with
`CONTENT_ROOT=tests/fixtures/content PUBLIC_DIR=tests/fixtures/public npm run check:content`,
and `npm test` checks both (`scripts/check-content.test.ts`). The fixture
content has no `ui.yaml`, so its check leaves `ui.yaml` out. It checks:

- every file against its schema; kebab-case file names; YAML readable;
- placeholders equal in `sv` and `en` of every text; term markup well formed
  and naming an existing term (in every text of every file, `ui.yaml` included);
- per step: known `module`; word limits; `practice.step` exists; for `demo`:
  the kind exists, `params` pass the demonstration's `meta.params` schema,
  every key of `meta.messageKeys` is in `messages` and every key of
  `messages` is in `meta.messageKeys`; a top-level param named exactly
  `photo` with a string value (in any demonstration's parsed params) names a
  record in `photos/` and its `<photo>.jpg` is in the public folder's
  `photos/`; a checklist block names an existing
  checklist; an editor-table block needs `editors/table.yaml`; a `download`
  file exists in the public folder; `introduces` and `facts` ids exist;
- no two steps share `module` and `order`;
- each term is introduced by exactly the step named in `introducedIn` (a
  `ready` term must be introduced by one step; a stub term may be introduced
  by none);
- every photo record has its file in `public/photos/`, and every file there
  has a record;
- every folder under `src/demos/` is kebab-case starting with a letter, and
  its `meta.ts` declares `kind` equal to the folder name;
- every key a `demo.ts` gives `env.shared` as a string literal exists as
  `demo.<key>` in `ui.yaml` (checked where the content folder has its
  `ui.yaml`, that is on the real content; the check scans literal calls in that file, including comments.
  Calls through aliases, destructuring, variables or outside that file require
  tests. Unused `demo.*` keys are not reported).

It does not check that a key listed in `messageKeys` is ever passed to
`env.t`: an unused one passes.

`npm run check:release` adds: no `stub` step, no `stub` term, no `to-verify`
fact. A build with the variable `RELEASED=true` (`isReleased()` in
`src/lib/release.ts`, true only for the exact string `true`) drops the
work-in-progress note and `noindex`, and the glossary leaves out stub terms.
`npm run build` runs the content check (not the release check) first.

---

## 2. Course structure and addresses

### 2.1 Order — `src/lib/course.ts`

```ts
export function moduleNumber(module: Pick<ModuleEntry, 'part' | 'order'>): string
export function orderedSteps(modules: ModuleEntry[], steps: StepEntry[]): StepRef[]
export function neighbours(ordered: StepRef[], id: string): { previous?: StepRef; next?: StepRef }
export function symptomPath(symptom: Pick<SymptomEntry, 'causes'>): string[]
```

Modules sort by `order`, steps by `order` within their module. A step's
number is `<module order>.<step order>` (`''` in the `start` module); a
module's label is `<part><order>`, such as `B4`. Previous and Next, the map
and the marks in the top bar follow this order; Next is named after the next
step.

### 2.2 Addresses — `src/lib/url.ts`

```ts
export function href(path: string): string   // path starts and ends with "/"
export function asset(path: string): string  // path starts with "/"
```

The site is served under a base path (`/from-screen-to-paper/` in CI and on
GitHub Pages) with `trailingSlash: 'always'`. Every internal link goes through
`href()` and every file in `public/` through `asset()`; both throw on a path
of the wrong shape. A query or fragment is appended to the result of `href()`.
Pages: `/`, `/step/<id>/`, `/glossary/` (a term is `/glossary/#<term-id>`),
`/about/`. URLs are language-neutral; `?lang=sv|en` selects a language.

### 2.3 The learner's store — `src/lib/store.ts`

One `localStorage` key, `STORAGE_KEY = 'screen-to-paper:v1'`. Nothing else is
stored, no cookies, nothing leaves the browser.

```ts
export interface PaperTest {
  level: number
  brighterThanScreen: boolean
  takenAt: string
}

export interface LearnerState {
  lang?: 'sv' | 'en'
  lastStep?: string
  visited: string[]
  paperTest?: PaperTest
}

export interface LearnerStore {
  get(): LearnerState
  update(patch: Partial<LearnerState>): void
  markVisited(stepId: string): void
}

export function createStore(storage: StorageLike | null = browserStorage()): LearnerStore
export function learnerStore(): LearnerStore
```

- `level` is the luminance of the white paper as a share of the screen's
  white, linear light, `0 < level <= 1`. "Level" means this everywhere.
- The paper test stores a match as `{ level: srgbDecode(slider), brighterThanScreen: false }`
  and the "paper is brighter" button as `{ level: 1, brighterThanScreen: true }`;
  a new match replaces the stored one. No control forgets a result.
- Every call re-reads storage and validates field by field; bad or blocked
  storage falls back to memory with one console warning that names the key
  and never the stored value. `learnerStore()` is the page's one shared store;
  a demonstration gets it as `env.store`. Unit tests use `createStore(null)`.
- A demonstration may add a field only by changing `LearnerState` and
  `sanitize` (shared code) and the about page's text on what is stored.

---

## 3. Languages

### 3.1 How a page carries both languages

Every page holds both languages; `<html lang>` decides which is shown, and
changing it never reloads. `src/i18n/lang.ts`:

```ts
export type Lang = 'sv' | 'en'
export function resolveInitialLang(i: { query: string | null; stored: string | null; navigator: readonly string[] }): Lang
export function getLang(): Lang
export function applyLang(lang: Lang): void
export function setLang(lang: Lang): void
export function onLangChange(cb: (lang: Lang) => void, signal?: AbortSignal): void
```

- The first language is `?lang=`, then the stored choice, then Swedish when a
  browser language starts with `sv`, otherwise English. An inline script in
  `src/layouts/Base.astro` repeats this rule before first paint; change both
  together. `applyLang` shows a language without storing it; `setLang` (the
  language switch) stores it, rewrites an existing `lang` parameter and
  dispatches `langchange`, which `onLangChange` listens to. On a shared URL
  with a valid `lang`, the links to course pages carry the language shown.
- **Static texts** are rendered by `src/i18n/T.astro` (`<T text={…} as="p" rich?>`)
  once per language with `data-l="sv"|"en"` and `lang`; `ui.css` hides the one
  not shown. `rich` inserts pre-rendered HTML (`renderRich`), only for content
  from this repository.
- **Static attributes**: an element with `data-label-sv` and `data-label-en`
  gets its `aria-label` from them on every `applyLang`; the document title
  comes from `<html data-title-sv data-title-en>`.
- **Demonstration texts** are functions (`Text = () => string`, `src/ui/text.ts`)
  that call `env.t`; the host refreshes them on a language change (4.3).

### 3.2 Interface strings — `src/i18n/ui.ts`, `src/i18n/fill.ts`

```ts
export async function ui(key: string): Promise<Bilingual>            // build time; a missing key fails the build
export const PLACEHOLDER = /\{([^{}\s]+)\}/g                       // fill.ts
export function fill(text: Bilingual, values: Record<string, FillValue>): Bilingual
export async function partHeading(letter: string): Promise<Bilingual>
```

`ui()` reads `ui.yaml` through `astro:content` and is available only in
`.astro` files at build time. **A demonstration reads only two kinds of
text**: its step's messages (`env.t`), and the shared demonstration texts,
the keys `demo.<key>` of `ui.yaml` (`env.shared('<key>')`), which the step
page hands the host with the messages. The shared texts are:

| `env.shared(…)` | Text |
|---|---|
| `photo.failed` | A picture's failure text, for every photo view |
| `paper-test.link` | The label of the link to the paper test in the `assumed` note |
| `print.assumed`, `print.lower-bound`, `print.too-bright` | The three notes of a print view, as worded for "the print" (section 7.4) |
| `reset` | The label of `env.reset` |
| `failed` | Not for demonstrations: the step page renders `demo.failed` itself as the failure text of a demonstration that cannot start; it reaches `env.shared` only because every `demo.*` key is handed over |

A text many demonstrations show in the same words is added here (a shared
change), not copied into each step. A step whose truth differs keeps its own
message under its own key (`soft-proof`'s notes speak of the paper's white, so
it keeps `assumed`, `lower-bound` and `too-bright` as messages).

### 3.3 The rule

No visible text and no `aria-label`, `alt`, `title` or `aria-valuetext`
literal is written in a component, a page or a demonstration. Every such text
comes from a content file, in Swedish and English. Marks that carry no words
(the slider's `−` and `+`, chevrons, the information ring) are hidden from
assistive technology. The end-to-end helpers `untaggedTexts` and
`otherLanguageTexts` (section 8.4) catch a text that breaks this.

---

## 4. Demonstrations

### 4.1 The contract — `src/demos/types.ts`

```ts
/** What a demonstration's picture can be trusted for. */
export type TruthBasis = 'real-world' | 'perceptual-live' | 'numeric' | 'relative'

/** What a demonstration declares about itself (which of its fields are read, and by what: in the file). */
export interface DemoMeta<P> {
  kind: string
  params: ZodType<P>
  messageKeys: readonly string[]
  truthBasis: TruthBasis
}

export interface DemoEnv {
  slider(options: SliderOptions): ReturnType<typeof createSlider>
  segmented<T extends string>(options: Parameters<typeof createSegmented<T>>[0]): ReturnType<typeof createSegmented<T>>
  readout(label: Text): ReturnType<typeof createReadout>
  reset(label: Text, onReset: () => void): ReturnType<typeof createReset>
  toggle(options: Parameters<typeof createSwitch>[0]): ReturnType<typeof createSwitch>
  button(label: Text, onClick: () => void): ReturnType<typeof createButton>
  note(text: Text, link?: NoteLink): ReturnType<typeof createNote>
  keep<C extends { refresh(): void }>(part: C): C
  fail(error: unknown): void
  stepHref(stepId: string): string
  readonly lang: Lang
  t(key: string, vars?: Record<string, string | number>): string
  shared(key: string, vars?: Record<string, string | number>): string
  format(n: number, digits?: number): string
  readonly reducedMotion: boolean
  readonly store: LearnerStore
  asset(path: string): string
  interacted(): void
  setSimulation(on: boolean): void
  announce(text: string): void
  readonly signal: AbortSignal
}

export interface DemoParts {
  stage: HTMLElement
  controls: HTMLElement
  caption: HTMLElement
}

export interface Demo<P> {
  mount(parts: DemoParts, params: P, env: DemoEnv): { redraw(): void }
}
```

(Doc comments left out here; read them in the file.)

| Member | What it does |
|---|---|
| `slider`, `segmented`, `readout`, `reset`, `toggle`, `button`, `note` | Make the shared controls of `src/ui/` (section 5). The host keeps each one and calls its `refresh()` on a language change, before `redraw()`. Callbacks given to them run under the host's guard: one that throws stops the demonstration as `fail()` does. The host guard ends at the callback boundary. Pass `onError: env.fail` to a photo view. Guard canvas handlers and animation frames with `guardCallback` and route promise rejections to `env.fail`. A demonstration puts their `el` into `parts.controls` itself, in the order it wants. |
| `keep(part)` | Hands the host any other part with `refresh()` (a photo view, for its alt and failure texts). Controls and kept parts are made once, during `mount`. A photo view reads its `alt` again only on `refresh()`: where the alt text depends on the state, call `view.refresh()` when the state changes, as `contrast-range` and `soft-proof` do. |
| `fail(error)` | For a failure found after `mount`: logs once, aborts `signal`, removes the stage, the live region, the controls and the caption, clears the simulation label, and shows the step's `demo.failed` text. |
| `stepHref(id)` | `href('/step/<id>/')`. |
| `lang` | The language shown now (a getter). |
| `t(key, vars?)` | The step's message in the current language with `{name}` filled; **throws** on a missing key or a placeholder without a value. |
| `shared(key, vars?)` | `ui.yaml`'s `demo.<key>` in the current language, filled as `t` fills; **throws** on a missing key or a placeholder without a value (section 3.2). Not a step message: it is not in `messageKeys`. |
| `format(n, digits?)` | `Intl.NumberFormat` of `sv-SE` or `en-GB`: exactly `digits` decimals, or at most three; a minus sign only for negatives. |
| `reducedMotion` | `prefers-reduced-motion: reduce`, read when asked. Nothing else handles motion: a demonstration that animates must check it. |
| `store` | The page's `learnerStore()`. |
| `asset(path)` | Base-prefixed path in `public/`, such as `env.asset('/photos/forest-path.jpg')`. |
| `interacted()` | Sets `data-interacted` on the step's `article`; the notice line shows from then on. Call it on every user action. |
| `setSimulation(on)` | Toggles `data-simulated` on the stage's `.surround`, which shows the label `simulation.label` under the stage. Call it with `true` exactly while a simulated print is on view. The first call, on or off, also sets `data-simulation-room`: from then on the label keeps its room under the stage while hidden (from sight and from assistive technology), so nothing moves when it shows. **A demonstration that can show a simulated print calls it during `mount`** (`false` for a view that starts unchanged); one that never does reserves nothing. The fixture-only `probe` calls it only on a change: do not copy `probe` here. |
| `announce(text)` | Writes to the host's polite live region. Cleared on a language change, so nothing is left in the other language. A readout announces itself; do not announce what a readout already says. |
| `signal` | Aborted when the host leaves the page or the demonstration fails. Check it in an asynchronous callback (`requestAnimationFrame`, a `then`). |

`DemoParts`: `stage` is the demonstration's own `div.demo-stage`, inside the
page's stage (`[data-stage]` on the mid-grey surround), which is a different
element; an attribute about the picture, such as `data-over-range`, goes on
`stage`. `controls` is the empty panel under the stage, on the page.
`caption` is under the surround: one child per picture, laid out in equal
columns (`.stage-caption`), for labels such as "Skärm" and "Utskrift" — no
text goes on the surround itself.

`redraw()` updates the picture and the demonstration's own texts (caption
labels, a canvas `aria-label`, a readout's sentence); controls, focus and
values stay as they are. The host does not call it after `mount`: a
demonstration draws its first state in `mount` (`room-light`,
`contrast-range` and `paper-test` end `mount` with `redraw()`; `soft-proof`
draws through its own `show()` and returns an empty `redraw`).

`truthBasis` is declared in every `meta.ts` (what the step's picture can be
trusted for) but nothing reads it yet.

### 4.2 The description — `src/demos/<kind>/meta.ts`

```ts
import { z } from 'astro/zod'
import type { DemoMeta } from '../types'

const params = z.strictObject({
  photo: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be the kebab-case name of a photo'),
  paper: z.enum(PAPER_IDS as [PaperId, ...PaperId[]]),
})

export type RoomLightParams = z.infer<typeof params>

const meta: DemoMeta<RoomLightParams> = {
  kind: 'room-light',
  params,
  messageKeys: ['slider', 'slider.decrease', /* … */],
  truthBasis: 'relative',
}

export default meta
```

- The folder name equals `kind`, kebab-case, starting with a letter. The file
  is loaded without a browser (by the content check under `tsx`, and by the
  step page at build time): no DOM, no `import.meta.env`, nothing heavy.
- `params` is a strict object; give defaults with `.default()`. The step page
  parses the step's `params` with it (defaults filled) and hands the result to
  `mount`; the content check rejects params the schema rejects.
- `messageKeys` lists every key `env.t` is called with, and only those; dotted
  keys group (`slider.decrease`, `photo.screen.alt`). A key built at run time
  (`` `choice.${id}` ``) must still be listed for every value.
- `demo.ts` imports its params type from `meta.ts`.

### 4.3 The host — `src/demos/host.ts`

The step page (`src/pages/step/[id].astro`) renders, for a non-stub step with
`demo`:

```html
<div class="work">                          <!-- Stage.astro -->
  <div class="surround">
    <div class="stage" data-stage data-demo="<kind>">
      <demo-host data-kind="<kind>">
        <script type="application/json">{ "params": …, "messages": …, "shared": … }</script>
        <p class="demo-failed" data-demo-failed hidden>…demo.failed in both languages…</p>
        <!-- added by the host: -->
        <div class="demo-stage"></div>            <!-- parts.stage -->
        <p class="visually-hidden" aria-live="polite"></p>
      </demo-host>
    </div>
  </div>
  <div class="stage-caption" data-stage-caption></div>   <!-- parts.caption -->
  <p class="simulation-label">…</p>
</div>
<div class="controls"><div data-demo-controls></div></div>  <!-- parts.controls -->
```

What the host does, in order:

1. **Loads by kind.** `demoLoaders` is built from
   `import.meta.glob('./[a-z]*/demo.ts')`; each demonstration is its own chunk,
   fetched only on a page that names it. **Registering a new kind is creating
   `src/demos/<kind>/meta.ts` and `demo.ts`** with a default export; nothing
   else is edited.
2. **Mounts once**, after reading the data script and finding the controls
   and caption areas; a host element that leaves the page stays stopped.
   Once `mount` has returned, the readouts made during it start announcing
   their changes (section 5).
3. **On a language change** (`onLangChange`): clears the live region, calls
   `refresh()` on every control and kept part, then `redraw()` — all under
   the guard.
4. **On a resize** of the host's width (not on the first observation, and not
   on a change of device pixel ratio alone): `redraw()`, at most once per
   animation frame.
5. **On failure** — an unknown kind, a missing area, `mount`, `redraw` or a
   control callback throwing, or `env.fail()` — logs
   `Demonstration "<kind>" failed:` once, removes what was built and shows
   the failure text.

`src/demos/probe/` is a minimal demonstration (a slider, a readout, a plain
and a simulated view) used only by the fixture site. It calls
`setSimulation` only on a change; a print view does not copy that (4.1).

### 4.4 The page around a demonstration

`src/components/Stage.astro`: the surround (`--surround`, `#777777`) with
`--surround-pad` (at least 12 px) around what it holds, rounded corners, a
hanging shadow (`--shadow-hang`), no text or separate controls on the grey surround. A picture may itself be
interactive. The histogram uses a keyboard-operable slider and the primaries
diagram and photo pickers handle focus and keyboard input on the canvas.
Keep their instructions and readouts outside the picture. The caption area is
empty and takes no room until a demonstration fills it. The simulation label
is a tab under the stage's lower left edge, shown by `.surround[data-simulated]`;
with `.surround[data-simulation-room]` it keeps its room while hidden
(`visibility: hidden`).

`src/layouts/Step.astro`, "do first, read second":

- **Phone order:** top bar (map button, the module and position, the
  language switch; the marks of the module's steps), title, task, stage,
  caption, simulation label, the panel (`[data-demo-controls]`: one raised
  card, children in a column with equal gaps, `margin: 0`), then the text:
  notice (after first use), body, practice link, "more", checklist, download;
  the work-in-progress note; the bar of Previous and Next.
- The bottom bar is sticky below 64em on a window at least 32rem high.
  A `scroll-margin` on `main` itself (the skip link's target) and on every
  element in it (top always; bottom where the bottom bar is sticky, except on
  the bottom bar's own controls) keeps the step's title after the skip link,
  and a control focused by Tab, clear of both bars, a demonstration's
  controls included. The margins use the bars' heights as measured by the
  step page's script (`--top-bar-height`, `--step-nav-height` on the root,
  updated when the viewport or a bar resizes; the tokens before it runs), since in large or
  wide text the place in the top bar, and a long title in the bottom bar,
  take more lines. If the sticky bars together exceed half the viewport height,
  both scroll with the page and only the 12 px clearance remains. The glossary
  measures its own sticky header. It is not the page's `scroll-padding`: with that, Chromium and
  WebKit scroll the page when a control in the sticky top bar takes focus.
- **From 64em** the map is a sidebar (300 px) and the step one column beside it.
- **From 75em**, for a step with a stage (`.step.has-stage`): title and task
  across the top; the stage (`.work`) alone in the left column; the right
  column, `min(22rem, 45%)`, is the phone's column — panel, then text. On a
  window at least 40rem high the stage is sticky at `--stage-top` (the top
  bar's height plus 24 px).
- **The panel order** is the demonstration's: the control that changes the
  picture first, directly under the stage; then a readout; then notes.
- ← and → go to the previous and next step unless the event comes from an
  input, a `radiogroup`, `slider`, `listbox` or similar role, or was
  `preventDefault()`ed. A custom control that uses arrow keys must call
  `preventDefault()` (the photo picker does).

---

## 5. Shared controls and views — `src/ui/`

Every control has no text of its own: its texts are `Text` functions, read
again on `refresh()`. Each returns `{ el, …, refresh() }`. Through `env`, the
host keeps and refreshes them; in a unit test, call the `create…` function.

| File | Created element | Options and members | Accessibility |
|---|---|---|---|
| `slider.ts` `createSlider(o: SliderOptions)` | `div.slider`: a row `−` button, `input[type=range]`, `+` button; optional `div.slider-stops` of buttons | `min, max, step, value, label, visibleLabel?, decrease, increase, format?, stops?: { value, label }[], onInput(v), onCommit?(v)`; `value` get/set (set does not report) | The input is named by `label`, `aria-valuetext` from `format`; the step buttons are named by `decrease`/`increase` (glyphs hidden); a stop has `aria-pressed`; values snap to `step` |
| `segmented.ts` `createSegmented<T>(o)` | `div.segmented[role=radiogroup]` of buttons `[role=radio][data-option=<id>]` | `options: { id, label }[], value, label, onChange(id)`; `value` get/set; throws on an unknown id | Arrow keys move and wrap; only the chosen option is in the tab order |
| `switch.ts` `createSwitch(o)` | `button.switch[role=switch]`: label, then track and knob | `label, value, onChange(on)`; `value` and `disabled` get/set; disabled keeps its state | `aria-checked`; Space/Enter as a button; the whole row is the target |
| `readout.ts` `createReadout(label)` | `p.readout`: small label, optional large figure, `output` | `set(text, figure?)`, `announceChanges()` | The output is named by the label; the figure is `aria-hidden`; setting the same text again announces nothing. **Silent while the demonstration mounts**: the output, a live region by its role (`status`), starts as `aria-live="off"`; the host calls `announceChanges()` (which makes it `aria-live="polite"`) once `mount` has returned. Set the initial text synchronously in `mount`. A later asynchronous update can be announced even during page load, so defer it until interaction if it should stay silent. A readout made with `createReadout` outside the host stays silent until `announceChanges()` is called |
| `reset.ts` `createReset(label, onReset)` | `button.reset` with a circular arrow | — | Named by its label |
| `button.ts` `createButton(label, onClick)` | `button.action`, full width | — | Named by its label |
| `note.ts` `createNote(text, link?)` | `p.note` with an information ring; with `link: { href, label }` an `a.note-link` pill after the text | hide with `el.hidden` | The link is a full 44 px target |
| `canvas.ts` `fitCanvas(canvas, maxDpr = 2)` | — | Sizes the backing store to the shown size × device pixel ratio (at most 2), scales the context to CSS pixels and returns the 2D context | — |
| `photo.ts` | see 5.1 | | |

Shared drawing helpers live in `illustration.ts` (fixed canvas coordinates and
linear sRGB paint), `chromaticity.ts` (xy coordinates and presets) and
`gamut-plot.ts` (Lab sections and outlines). Neutral print patches and
their illumination are in `src/print/patches.ts`.

Rules for using them:

- For a group of sliders, pass `visibleLabel: true` to each slider. Its
  translated name appears above the track and remains its accessible name.
- A range tap may omit the native change and click events. On release the
  slider checks the settled value and commits any pending change once.
  A later event for the same value does not repeat the announcement.
- A slider reports every drag event through `onInput` and a release, a step
  button, a stop or a key through `onCommit` (keys report both). Update a
  readout on commit, not on every input; the range input announces its own
  value.
- One control per step, two at most (a choice and a switch, or a slider and a
  button). Use `env.button` for a one-off action, `env.note` for conditions
  and assumptions, `env.reset` only if a step has a state to go back to.
- Every target is at least 44 × 44 px; the main controls are 56 px. The
  shared controls already are.

### 5.1 The photo view — `src/ui/photo.ts`

```ts
export const NOTICEABLE_BEYOND_ONE_IN = 1000
export interface Photo { width: number; height: number; encoded: Uint8ClampedArray }
export type PixelMap = (r: number, g: number, b: number, out: Vec3) => void
export async function loadPhoto(url: string, longEdge: number): Promise<Photo>
export function drawPhoto(ctx: CanvasRenderingContext2D, photo: Photo, map?: PixelMap): { overRange: boolean }
export interface ViewPhotos { drag: Photo; full: Photo }
export async function loadViewPhotos(url: string): Promise<ViewPhotos>
export function createPhotoView(o: {
  url: string
  photos?: Promise<ViewPhotos>
  alt: Text
  map?: PixelMap
  onDraw?(result: { overRange: boolean }): void
  onPick?(x: number, y: number, rgb: Vec3): void
  pickLabel?: Text
  failedText: Text
}): {
  el: HTMLElement
  setMap(map: PixelMap | undefined, settled: boolean): void
  movePickerTo(x: number, y: number): Vec3 | undefined
  refresh(): void
}
```

- **`PixelMap`: encoded sRGB in (0..1), linear sRGB out**, which may leave
  0..1. No map draws the file's bytes unchanged.
- The view fetches and decodes the file once (the browser converts it to
  sRGB) into two sizes: the full file and a copy at most **480 px** on its long
  edge. `setMap(map, false)` draws the copy (during a drag);
  `setMap(map, true)` draws the full file (once settled). Two views of one
  photograph share one decode through `photos: loadViewPhotos(url)`.
- A channel above `SCREEN_MAX` (`1 + 1e-6`, from `src/colour/display.ts`) is
  beyond the screen: such a pixel is capped and **hatched** with diagonal dark
  stripes, always. A draw reports `overRange: true` only when at least one
  pixel in `NOTICEABLE_BEYOND_ONE_IN` (1000) of those drawn is beyond: a note
  must point at something a learner can find. `onDraw` is called after every
  draw (the first after loading, then one per `setMap`) with **the full
  file's report**: a settled draw reports its own result; a draw of the 480 px
  copy (whose share can differ, since downscaling averages bright specks
  away) repeats what the last settled draw reported, `false` before there was
  one, so nothing flickers during a drag. The copy's hatching still follows
  the copy. The view sets no attribute; the demonstration sets
  `stage.dataset.overRange` and shows its `too-bright` note from it.
- With `onPick` (which requires `pickLabel`), a layer over the picture is one
  tab stop: a tap moves the marker there and picks; arrow keys move it by 2 %
  of the picture; Enter or Space picks. `onPick` receives the full file's
  pixel: column, row and encoded values. `movePickerTo(x, y)` places the
  marker at the centre of a full-file pixel and returns its encoded RGB
  without calling `onPick`. Before the photo loads, without a picker, or
  for coordinates outside the image, it returns `undefined`.
- A failed load replaces the picture with `failedText()`, logs the error and
  ignores later maps; it does not stop the demonstration.
- The canvas fills its container's width and keeps its proportions; it has
  `role="img"` and `aria-label` from `alt`.

### 5.2 Shared styles — `src/ui/ui.css`

A step's demonstration may use these and nothing outside them that is not its
own; a new shared rule is a shared change.

- **The ten greys** (red, green and blue equal; nothing lighter than `#f2f2f2`):
  `--wall #e8e8e8` (page), `--paper #f0f0f0` (raised), `--hollow #dedede`
  (sunk, quiet controls), `--line #cdcdcd`, `--surround #777777`,
  `--ink #1a1a1a`, `--ink-2 #3d3d3d` (body text), `--ink-3 #5c5c5c`
  (secondary), `--on-ink #f0f0f0`, `--on-ink-2 #b4b4b4`. Shadows
  `--shadow-soft`, `--shadow-hang` are black at low opacity. All chromatic
  colour on a page belongs to a picture inside the stage.
- **Tokens:** type `--t-xs … --t-3xl`; space `--s-1` (4 px) … `--s-9` (96 px),
  `--gutter`, `--surround-pad` (12–24 px), `--page-width`; corners `--r-s` 12,
  `--r-m` 20, `--r-l` 28, `--r-pill`; targets `--tap` 44 px, `--tap-l` 56 px;
  `--bar-row`, `--bar-marks`, `--bar-height`, `--stage-top`.
- **Classes:** `.note` (quiet line with an information ring), `.readout`,
  `.chip` (dashed state mark), `.round` (dark disc with a chevron),
  `.chevron`, `.disc`, `.primary`, `.visually-hidden`, `.stage-caption`,
  `.frames` (pictures side by side in equal columns with the surround between,
  matching the caption's columns), `.photo-view`, `.photo-and-wedge .wedge` (a
  canvas as wide as the photograph above it; `.wedge` has no rule of its own). The slider's stops stand in one row where the slider is at
  least 20rem wide, otherwise in rows of up to three; a stop's label never
  breaks.
- **The picture-fit rule.** From 75em, a picture container with
  `--picture-ratio` (height ÷ width) and `--picture-gap` (surround inside it,
  default 0) gets `max-width: max(20rem, (100vh − --stage-top − 12 px −
  2 × --surround-pad − --picture-gap − room for a two-line simulation label)
  ÷ --picture-ratio)`, centred. So **while the stage is stuck**, the whole
  stage with its label fits the window; on the first screenful, under the
  title and task, it may reach below a low window. Classes using it:
  `.photo-and-wedge` (ratio `calc(1 / 1.15)`, gap `--surround-pad`) and
  `.photo-alone` (ratio 0.72). A new picture shape adds its class to that
  rule's selector with its own ratio (a shared change). `.frames` is not
  capped.
- `.lab-slice` and `.slice-legend` show the gamut plot and its key.
  `.slice-sample` groups the selected sample, its grey `.slice-sample-frame`
  and its label. `.paper-comparison` pairs the plot with the photograph and
  wedge. `.chromaticity-diagram` sizes an xy plot to the available room.
- No animation, no transition, nothing on hover, no dark theme.

---

## 6. Photographs

- Only CC0 or public domain, each with a complete record in
  `src/content/photos/<id>.yaml`: `file` (`<id>.jpg`), `width`, `height`,
  `alt` {sv,en}, `title`, `creator`, `sourcePage`, `upstreamSource?`,
  `licence` (`CC0-1.0`, `PDM-1.0`, `US-Gov-PD`), `licenceEvidence`,
  `checkedOn`, `archiveSnapshot?`, `people` (`none`, `unidentifiable`,
  `crowd`, `identifiable`), `trademarks`, `modifications`. The about page
  credits every record.
- The file is a JPEG with the sRGB ICC profile embedded, in `public/photos/`,
  served as a plain file through `asset()`. **Never through `astro:assets`**:
  it strips the profile, and Firefox on Windows and Linux colour-manages only
  images that carry one.
- For the chart RAF and sky EXR, first run `tools/photos/prepare-high-bit.py`
  with the example arguments in its docstring to make 16-bit sRGB TIFFs.
- Prepared offline: `npm run photos:prepare -- <input> <output> [--long-edge 1600] [--crop left,top,width,height]`
  (`tools/photos/prepare.ts`: upright, cropped, resized, sRGB, JPEG quality
  85, profile embedded, other metadata removed). Originals stay outside the
  repository (`originals/` is ignored).
- A demonstration takes the photograph's name as a param (`photo: forest-path`)
  and loads `env.asset(`/photos/${params.photo}.jpg`)`. Its alt texts are
  the step's messages, one per view (`photo.screen.alt`, `photo.print.alt`, …),
  each true for that view; the record's `alt` is used outside demonstrations.
  Its failure text is the shared one: `failedText: () => env.shared('photo.failed')`.
- `forest-path` (1600 × 1133) is the photograph of the built print steps.
- Test pictures for pixel assertions are generated, not photographed:
  `tools/photos/test-blocks.ts` writes `tests/fixtures/public/photos/test-blocks.jpg`
  (600 × 400: white, mid-grey and black blocks, each a third of the width),
  recorded in `tests/fixtures/content/photos/test-blocks.yaml`. Regenerate it
  with `npx tsx tools/photos/test-blocks.ts`.

---

## 7. Colour and print

### 7.1 Colour — `src/colour/`

| File | Exports |
|---|---|
| `spaces.ts` | `Vec3`, `Mat3` (row-major), `mul`, `mulMat`, `invert`, `frozen`, `fromChromaticity`, `Xy`, `D65_XY`, `D50_XY`, `SRGB_TO_XYZ`, `XYZ_TO_SRGB`, `P3_TO_XYZ`, `XYZ_TO_P3`, `A98_TO_XYZ`, `XYZ_TO_A98`, `luminance(linearSrgb)` (Rec. 709 weights) |
| `transfer.ts` | `srgbDecode`, `srgbEncode`, `a98Decode`, `a98Encode` |
| `lab.ts` | `xyzToLab(xyz, white)`, `labToXyz(lab, white)`, `labToLch` (hue 0..360), `lchToLab` |
| `adapt.ts` | `WHITE_D65`, `WHITE_D50`, `bradford(fromWhite, toWhite): Mat3` |
| `cct.ts` | `planckianXy(kelvin)` (1000–25000 K), `daylightXy(kelvin)` (4000–25000 K), `whiteXy(kelvin)` (Planck to 4000 K, daylight from 5000 K, blended between), `xyToXyz` |
| `deltaE.ts` | `deltaE2000(lab1, lab2)` |
| `spectral.ts` | 380–730 nm in 10 nm steps (`GRID_START`, `GRID_STEP`, `GRID_SIZE = 36`, `Spectrum = Float64Array`); `cmf(nm)` (analytic CIE 1931 fit; least accurate below 2000 K, not used there); `planck(kelvin)`; `schematicLamp('led-blue-pump' \| 'tri-band')`; `referenceLight()` (Planck 5000 K); `lightWhite(light)` (XYZ of a perfect white, Y = 1); `reflectedXyz(reflectance, light)`; `xyzToLms` (Hunt–Pointer–Estevez) |
| `display.ts` | see below |

Lightness, chroma and hue from spectra are relative to the white of the light
in use. Rendering is sRGB for everyone (the default canvas colour space).
The contrast-range readout instead measures L* for the colours actually
drawn in its canvas, relative to screen white. The paper-test level can
change how many neighbouring patches differ by at least 1 L*.

`src/colour/display.ts`, from a print under a lamp to the screen:

```ts
export type Adaptation = 'lamp' | 'screen' | 'paper'
export interface View { adaptation: Adaptation; level: number }
export const ASSUMED_LEVEL = 0.4
export function printToDisplay(xyz: Vec3, lampWhite: Vec3, paperWhite: Vec3, view: View): Vec3
export const SCREEN_MAX = 1 + 1e-6
export function overRange(rgb: Vec3): boolean
export function whiteFitLevel(lampWhite: Vec3, paperWhite: Vec3, adaptation: Adaptation): number
export function levelFromPaperTest(
  stored: PaperTest | undefined,
  white: { lampWhite: Vec3; paperWhite: Vec3; adaptation: Adaptation },
): { level: number; assumed: boolean; lowerBound: boolean }
```

- The three adaptations: `lamp` — the eye adapted to the light the print is
  in (a perfect white is neutral; the paper shows its tint; the default for
  every print view); `screen` — adapted to the screen's white (the lamp's
  colour is a cast over the whole print); `paper` — adapted to the paper's
  white (bare paper is exactly neutral).
- `printToDisplay` returns linear sRGB scaled so the bare paper's luminance
  equals `view.level`; channels may exceed 1. It throws on a non-finite input,
  a level not above 0 or an unknown adaptation.
- `ASSUMED_LEVEL` (0.4) is an **assumption, not a fact** (an office desk's
  measured light, an assumed paper reflectance and an assumed screen white;
  the illustrative bright screen is documented in `typical-screen-white`). A view that uses it
  says so with a note and a link to the paper test.
- `whiteFitLevel` is the largest level at which the paper's white fits the
  screen (about 0.92 for these papers under `lamp`, because their tint puts
  blue above 1 first).
- `levelFromPaperTest`: no test → `ASSUMED_LEVEL`, `assumed: true`; paper
  brighter than the screen → `whiteFitLevel(…)`, `lowerBound: true`; otherwise
  the stored `level`.

### 7.2 Print — `src/print/`

**Model (`model.ts`).** A print is three dyes on paper:
`R(λ) = surface + (1 − surface) · base(λ) · 10^−(c·Dc(λ) + m·Dm(λ) + y·Dy(λ))`.

```ts
export type PaperId = 'glossy' | 'lustre' | 'matte'
export type IntentId = 'relative' | 'perceptual'
export const PAPER_IDS: readonly PaperId[]
export function paper(id: PaperId): PaperParams          // frozen, shared
export function reflectance(p: PaperParams, amounts: Vec3): Spectrum
export function printXyz(p: PaperParams, amounts: Vec3, light: Spectrum): Vec3
export function paperWhite(p: PaperParams, light: Spectrum): Vec3
export function paperBlack(p: PaperParams, light: Spectrum): Vec3
```

Amounts are cyan, magenta, yellow, each 0..1. XYZ is relative to a perfect
white under the same light (Y = 1). Parameters live in
`src/print/papers/<id>.json` with their sources and notes.

**Tone (`tone.ts`).** `REFERENCE_WHITE`, `screenXyz(r, g, b)` (encoded sRGB to
XYZ adapted to the reference light), `paperEnds(p)`, `paperAxis(p, lightness)`
(the paper's neutral axis: its tone-scaled greys, tint included),
`toneScaleXyz(p, xyz)` (black point compensation: reference white → paper
white, zero → paper black, per component).

**Mapping (`mapping.ts`).**

```ts
export function toneScaled(paperId: PaperId, r: number, g: number, b: number): Vec3        // Lab after tone scaling only
export function compressChroma(c: number, paperMax: number, screenMax: number): number
export function printColour(paperId: PaperId, intent: IntentId, r: number, g: number, b: number): Vec3  // XYZ of the print
```

Lightness and hue are kept, measured about the paper's axis; neutrals are
never changed; screen white and black land exactly on paper white and black.
`relative` clips chroma at the paper's reach. `perceptual` leaves chroma below
0.6 of the paper's reach unchanged and maps the rest of the screen's reach
linearly onto the rest of the paper's; it never raises chroma.

**Gamut (`gamut.ts`).**

```ts
export type GamutId = PaperId | 'srgb' | `screen-on-${PaperId}`
export function axisPoint(of: GamutId, lightness: number): [number, number]
export function inside(of: GamutId, lab: Vec3): boolean
export function maxChroma(of: GamutId, lightness: number, hueDegrees: number): number
export function reachBeyond(of: GamutId, over: GamutId, lightness: number, hue: number): number
```

- A paper's reach, `maxChroma(paper, L, h)`, is measured from the paper's own
  axis, `axisPoint(paper, L)`, along the ray at hue `h`, to the **first exit**
  from the surface of its dye cube (`reach.ts`, sampled once per paper on
  first use and kept in memory). `srgb`'s reach is measured from the Lab
  origin; `screen-on-<paper>` (sRGB tone-scaled onto a paper) from the
  paper's axis. All in Lab relative to the reference white.
- **Reaches of two gamuts are never subtracted from each other**: they lie on
  different rays. `reachBeyond(of, over, L, h)` compares two gamuts in one
  frame (positive where `of`'s boundary point lies beyond `over`), and
  `inside(of, lab)` tests one colour.
- An outline is drawn from the exact reach at each hue, as the absolute point
  `axisPoint + reach · (cos h, sin h)`.
- A paper has no colour below its black or above its white: `maxChroma` is 0
  there and `reachBeyond` is 0 for it (matte's black is near L\* 25). A view
  says so instead of drawing an empty outline.

**Table (`table.ts`).** `printTable(paperId, intent)` holds `printColour` on a
17 × 17 × 17 grid (built synchronously on first use per paper and intent,
then kept); `sampleTable(table, r, g, b, out)` interpolates it tetrahedrally.
The first use of a paper costs a noticeable fraction of a second; build it
when the learner first chooses that paper, as `contrast-range` and
`soft-proof` do.

### 7.3 Cautions about the print model

- **Where the mapping steps.** A slice of a paper at one lightness folds back
  on itself in two regions (listed in `src/print/reach.test.ts`): the darkest
  saturated blue-violets (hue about 281–304° from the paper's axis, at L\*
  about 6–20 on glossy, 9–22 on lustre, 26–32 on matte) and the yellow cusp
  (hue about 77–87°, L\* about 76–86, all three papers). There the reach gains
  or loses the part beyond the gap at once as the hue changes, so printed
  chroma can jump between neighbouring 8-bit colours (by up to about 18
  units, measured when the model was built). `perceptual` also steps by up to
  about 9 in light yellows (hue about 96–101°, L\* 89–94), where the screen's
  reach folds. A ramp or strip meant to look smooth is placed elsewhere. The
  tests do assert that `relative` rises without jumps along chroma ramps at
  L\* 20, 50 and 80 every 15°, and along `rgb(R, 0, 110)`.
- **What may be said about the papers.** The three papers are three surfaces
  of one lab paper: they share its white and differ in how dark their black
  is (about L\* 4 glossy, 6 lustre, 24.6 matte). Matte reaches less far than
  glossy in dark and saturated colours and nearly as far in light tints (every
  sampled point of matte's surface is inside glossy's solid or within 4 ΔE of
  it; at every 15° of hue matte's largest chroma is at least 3 below
  glossy's). It is **never** said that every matte colour can be printed on
  glossy. At L\* 50 and above glossy never reaches beyond sRGB from 275°
  through 0° to 45°, and does by more than 2 somewhere between 90° and 230°
  (`src/print/acceptance.test.ts`). Optical brighteners are not modelled.
- The papers are schematic, not named products; a text says so where it
  matters.

### 7.4 Print views — `src/demos/print-view.ts`

```ts
export function viewLevel(
  stored: PaperTest | undefined,
  stops: number,
  paperId: PaperId,
): { level: number; assumed: boolean; lowerBound: boolean }

export function printMap(paperId: PaperId, level: number, intent: IntentId = 'relative', adaptation: Adaptation = 'lamp'): PixelMap
```

`viewLevel` is `levelFromPaperTest` under the reference light with adaptation
`lamp`, times `2 ** stops`. `printMap` returns a `PixelMap` for the photo view:
the print table under the reference light, then to linear screen sRGB at
`level` with `adaptation`.

**The pattern every view of a simulated print follows** (copy it from
`soft-proof`, `contrast-range` or `room-light`):

1. `const stored = env.store.get().paperTest`; the level is
   `viewLevel(stored, 0, paper)` unless the lesson says otherwise. The level is
   always the paper test's, or the assumed one, or the white-fit level.
2. Three notes, made once with `env.note` and placed after the control (and
   readout) in the panel, with the shared texts (`env.shared`), or with the
   step's own messages where their words would not be true for this view:
   - `print.assumed` (with `{ href: env.stepHref('paper-test'), label: () => env.shared('paper-test.link') }`):
     shown when `assumed` is true **and the print is on view**;
   - `print.lower-bound`: shown when `lowerBound` is true and the print is on view;
   - `print.too-bright`: shown while the view reports `overRange`. Set
     `stage.dataset.overRange = String(overRange)` in `onDraw`; announce
     the note once when a settled draw first goes beyond the screen. For a
     choice (`contrast-range`, `soft-proof`), before switching to a new map,
     set `data-over-range="false"` and hide the note; for a slider, copy
     `room-light`, which keeps the last settled result and announces only on
     settled draws.
   In `soft-proof` the first two show only with paper white simulated, since
   only then is the level the paper test's.
3. `env.setSimulation(true)` exactly while a print is on view;
   `setSimulation(false)` for the unchanged screen view. Call it once in
   `mount` for the starting view, so that the label's room is kept from the
   start and choosing a print moves nothing.
4. Each note's wording must be true in every state in which it shows (for
   example `soft-proof`'s `too-bright` says "lie beyond what the screen can
   show", true with paper white on and off).
5. On `forest-path` with an ordinary match, `contrast-range` and `soft-proof`
   never reach the one-in-a-thousand share, so their `too-bright` note is
   exercised on the fixture's test blocks; `room-light` reaches it at 8×.

---

## 8. Tests

### 8.1 Unit tests (Vitest)

`vitest.config.ts` runs two projects: `node` for most files and `dom`
(happy-dom) for `src/{ui,demos,i18n}/**/*.test.ts`. `BASE_URL` is
`/from-screen-to-paper/`. Put a demonstration's pure helpers in `demo.ts` (or
beside it in its folder) as named exports and test them with the numbers of
the step's assertions (`describeMatch`, `distinctSteps`,
`proofView` are examples).

Testing a mounted demonstration (see `soft-proof/demo.test.ts`,
`room-light/demo.test.ts`, `contrast-range/demo.test.ts`,
`paper-test/demo.test.ts`):

- Build a fake `env` from the real controls: `{ slider: (o) => createSlider(o), segmented: …, toggle: …, note: (t, l) => createNote(t, l), keep: (p) => p, stepHref: (id) => `/step/${id}/`, t, format: (n, d) => n.toFixed(d ?? 3), store: createStore(null), asset: (p) => p, interacted: vi.fn(), setSimulation: vi.fn(), announce: vi.fn(), signal: new AbortController().signal } as Partial<DemoEnv> as DemoEnv`.
  `paper-test`'s `harness()` is a fuller one that keeps the controls and
  switches the language as the host does (refresh, then `redraw`).
- `t` reads the step's real messages from its YAML (`parse(readFileSync('src/content/steps/<id>.yaml'))`)
  and throws on a missing key, as the host does; `shared` reads `demo.<key>`
  from `src/content/ui.yaml` the same way. Fill placeholders with
  `PLACEHOLDER` from `src/i18n/fill.ts` and throw on a placeholder without a
  value, as the host does and as `paper-test/demo.test.ts` does (the fake `t`
  and `shared` of `room-light/demo.test.ts` use their own pattern and do not
  throw there; do not copy that part).
- Mount with `meta.params.parse(...)` and three fresh `div`s for
  `stage`, `controls` and `caption`.
- Replace the photo view with `vi.mock('../../ui/photo', …)`: a stand-in that
  records each `setMap` (map and `settled`) and calls `onDraw` with
  `overRange` computed from what the map gives for white. Compare maps by
  sampling them against `printMap(...)`: `expectSameMap` is a local function
  of `soft-proof/demo.test.ts`; copy it.
- happy-dom draws nothing: stub `HTMLCanvasElement.prototype.getContext` with a
  recording context where a test needs fills.
- Drive controls through the DOM: click `[data-option="<id>"]`,
  `[role="switch"]`, `[data-stop="<value>"]`, `[data-step="up"]`; for a drag,
  set `input.value` and dispatch `input`, then `change`.

### 8.2 End-to-end projects (Playwright)

`npm run test:e2e` builds the real site and the fixture site, both under
`/from-screen-to-paper/`, then runs every browser twice:

| Project | Test folder | Site |
|---|---|---|
| `chromium`, `firefox`, `webkit`, `phone` | `tests/e2e/site/` | real content, port 4321 |
| `chromium-fixture`, `firefox-fixture`, `webkit-fixture`, `phone-fixture` | `tests/e2e/fixture/` | `tests/fixtures/content/`, port 4322 |

`phone` is WebKit at 390 × 844 with touch (iPhone 15 profile). Chromium runs
with grey text antialiasing (`--disable-lcd-text`). In CI: one worker, one
retry, `forbidOnly`. Tests set `test.use({ locale: 'sv-SE' })`, open a step
with a relative path (`./step/<id>/`), store a paper test with
`page.addInitScript` writing `STORAGE_KEY`, and wait until a canvas has the
full file's width before reading pixels. Pixels are read from canvases and
readouts, never compared as screenshots.

### 8.3 The fixture site

Content in `tests/fixtures/content/` (modules `start`, `alpha`, `demos`; steps
`intro`, `one`, `two` (a stub), `three`; terms, a checklist, an editor table, a
symptom) and files in `tests/fixtures/public/` (`photos/test-blocks.jpg`,
`downloads/reference.txt`). It tests the frame, the controls and the host
independently of the real content. Module `demos` holds steps that use **real
demonstrations on `test-blocks`** (orders 1 `room-light`, 2 `contrast-range`,
3 `soft-proof`), whose pixels are known; that is where a demonstration's
pixel assertions run. Expected print values come from the model, not from
copied numbers: `tests/e2e/fixture/print-ends.ts` is run with
`execFileSync('node_modules/.bin/tsx', ['tests/e2e/fixture/print-ends.ts', String(level), adaptation])`
(the arguments are strings; the adaptation may be left out and is then
`lamp`) and prints, as JSON, each paper's bare white and full black in linear
sRGB at that level and adaptation (the Playwright loader cannot import the
paper JSON files). Compare bytes within 1.

### 8.4 Shared end-to-end helpers — `tests/e2e/fixture/*.ts`

| Helper | Returns |
|---|---|
| `greyProblems(page, backdropOf?)` (`colours.ts`) | Every computed colour of every element, `::before` and `::after` (text, decoration, background, borders, outline, shadows, gradients, SVG fill and stroke; an open popover's backdrop if named) that is not grey or is lighter than 242 in a channel. Pictures are pixels and are not read. |
| `pixelProblems(page, mask)` and `pngProblems(page, png, skip?)` (`pixels.ts`) | Chromatic pixels or pixels lighter than 242 in a viewport screenshot, leaving out the boxes of `mask` (the stage). Used in Chromium only. |
| `overflowProblems(page)`, `widerGlyphs`, `widestGlyphs` (`overflow.ts`) | "document" if the page is wider than the window, and every element whose content is wider than its box. `widerGlyphs` is a style (`letter-spacing: 0.08em`) to add with `page.addStyleTag`; `widestGlyphs` (`0.16em`) is for the tightest layouts, at 320 px with the root font size doubled, where GitHub's Linux runner already draws text wider than `widerGlyphs` assumes. |
| `otherLanguageTexts(page, messages)` (`languages.ts`) | Every `aria-label`, `aria-valuetext`, `alt`, `title` and visible text inside the host, the panel and the caption that equals a message in the language not shown (a placeholder matches anything). |
| `demoTexts(stepFile)` (`languages.ts`) | Every text a step's demonstration can show: the shared `demo.*` texts under the keys `env.shared` uses, and the step's messages. Specs look notes up in it and hand it to `otherLanguageTexts`. |
| `untaggedTexts(page)` (`languages.ts`) | Visible text with two letters or more outside any `data-l`, the language switch, a host, a panel and a stage's caption (whose texts a demonstration sets in the language shown): text written into a template. |
| `sliderHidden(page)` (`geometry.ts`) | What keeps the demonstration's range input from being seen without scrolling: outside the window or covered. |
| `positionKeepsToTitle(page)` (`geometry.ts`) | Whether the top bar's position, both its dot and the first box of its numbers, stays on the line of the module title's last word. |
| `splitWords(page, selector)` (`geometry.ts`) | Every word inside the matched elements broken across lines although it had room. |
| `focusUnderBars(page, key, wholly?)` (`geometry.ts`) | Tabs through the page with `key` and returns each focused control covered by a sticky bar, reading a covered one again for up to 2 s. The caller passes `'Alt+Tab'` in WebKit (where plain Tab skips links) and `'Tab'` elsewhere, and `wholly = browserName === 'firefox'`: Firefox leaves a partly visible control where it is, so there only a control wholly under a bar counts. Every built call does both; without them a new spec fails in WebKit or Firefox. |
| `minTarget` (`geometry.ts`) | `44 − 1/60`: the least size a 44 px target may be measured at (Firefox lays out in sixtieths of a pixel). Every built spec compares target sizes with it, never with 44. |
| `countLiveTexts(page)` (`live.ts`) | Call before opening the page; returns a reader of how many texts were written into a live region while it was live (what a screen reader announces) since the page began to load. |
| `barFocusScrolls(page, key)` (`geometry.ts`) | On a page scrolled part-way down, Tab and Shift+Tab into and through the controls of each sticky bar (the top bar, and the bottom bar where it is sticky); every move that scrolled the page (read once settled). |
| `brokenInternalLinks(page, base)` (`links.ts`) | Every link inside the site that does not answer 200. |
| `smallTargets(page)`, `startPageChecks()`, `ui`, `shown`, `langButton` (`start-checks.ts`) | Visible links and buttons under 44 × 44 px; the start page's checks run on both sites; the parsed `ui.yaml`. |

### 8.5 Checks a new step carries

From the specs of `room-light`, `contrast-range` and `soft-proof`; an item
that names a condition applies where it holds.

**`tests/e2e/site/<step-id>.spec.ts`**
- [ ] Opens with no page error; the picture(s) on the surround with their
      alt texts; caption labels if any; the photograph fetched once.
- [ ] For a photograph: when it cannot be loaded, the picture's failure text
      in the language shown, and after a language switch.
- [ ] The control's range, step, start value and accessible name; stops or
      options in order; the first use reveals the notice.
- [ ] The simulation label shows exactly while a print is on view; choosing
      a print does not move the panel at 320 and 390 px, also with the root
      font size doubled and `widerGlyphs` or `widestGlyphs`, in both languages.
- [ ] Each note in each paper-test state (none stored, an ordinary match,
      brighter than the screen), with the assumed note's link reaching the
      paper test; `data-over-range` where the photograph can reach it.
- [ ] For a step with a readout or a note it announces: nothing is announced
      when the step opens, with or without a stored paper test
      (`countLiveTexts`), and a readout's first change after that is
      (`soft-proof`'s spec does not carry this check).
- [ ] For a slider over a photograph that can go beyond the screen: the
      beyond-the-screen state does not change while the slider is dragged,
      and is right after release.
- [ ] The step it follows (or practises) links to it.
- [ ] A language switch mid-adjustment keeps focus and value and leaves no
      text of the other language (`otherLanguageTexts`), also after an
      announcement; the step opened with `?lang=en` shows English.
- [ ] Every control at least 44 px each way, all of them under the stage (none
      on the surround), the picture-changing control first in the panel. Compare
      dimensions with `minTarget` to allow for subpixel rounding.
- [ ] No label broken inside a word at 320, 390 and 1280 px in both languages
      (`splitWords`), also with `widerGlyphs`.
- [ ] Only greys outside the stage at 390 and 1280 px (`greyProblems`;
      `pixelProblems` masking `.surround`, Chromium only), in a print state.
- [ ] At 1280 × 720 the stage is left of the panel and the control in view
      (`sliderHidden` for a slider); for a capped picture, at the stuck
      position the whole stage with its label is in the window at several
      desktop sizes, with and without widened glyphs, both languages,
      including a size where the cap bites (1920 × 640 or 1920 × 720).
- [ ] No focused control under a sticky bar at 390 × 844 and 1000 × 800
      (`focusUnderBars`, every `details` opened).
- [ ] A control of a sticky bar taking focus does not move the page
      (`barFocusScrolls`, at a phone width where both bars are sticky).
- [ ] No overflow at 320 and 390 px with the root font size doubled and
      `widerGlyphs`, in both languages (`overflowProblems`).

**`tests/e2e/fixture/<step>.spec.ts`, on `test-blocks`**
- [ ] The unchanged view is the file's own pixels.
- [ ] Each print state's white and black blocks equal the model's values from
      `print-ends.ts` within 1 byte (and a lesson-specific value, such as a
      quarter of the light at −2 stops), or, where the lesson is a ratio,
      their luminances in that ratio (`room-light`'s fixture spec compares
      luminance ratios).
- [ ] A state beyond the screen is hatched, noted and said once.
- [ ] The simulation label and the notes in each state.
- [ ] The picture(s) with at least 12 px of surround around; nothing wider
      than the window at 320 px with the label showing, in both languages.

**Unit tests**: the helpers with the step's numbers; each view's map;
announcements once; and, where the demonstration has them, the panel order,
the notes per paper-test state and the values kept across a language change
(only some of the built demonstrations' unit tests carry these three).

---

## 9. Lessons from the built steps

- **Text is wider on GitHub's Linux runner than on macOS.** A width, fit or
  overflow test must also pass with every glyph widened (`widerGlyphs`), and a
  layout promise must not rest on how a text wraps: the picture-fit rule
  leaves the head's height out for that reason, and fixes only the stuck
  position.
- **WebKit on Linux scrolls a focused or targeted element into view a moment
  after the event.** Read positions with polling (`expect.poll`, or a re-read
  as `focusUnderBars` does), never once right after a key press or a
  navigation to a fragment.
- **Every sentence of a step must be true in every state of its
  demonstration**: with no paper test, an ordinary match, a match near screen
  white and paper brighter than the screen; on every choice; with every
  switch on and off. A note shows only in the states where its words hold.
- **A note must point at something the learner can find.** Hence the
  one-in-a-thousand rule for "beyond the screen".
- **One heavy command at a time**: a build, the end-to-end suite or a browser
  run alongside another starves both.
- **Commands**: `npm run dev`,
  `npm run check:content`, `npm run check:release`, `npm run check`
  (`astro check`), `npm test`, `npm run test:e2e`, `npm run build`,
  `npm run photos:prepare`. The full chain, in this order, before a push:

  ```sh
  npx tsc --noEmit && npm run check:content && npm run check && npx vitest run && CI=true npm run test:e2e
  ```

  `CI=true` runs the end-to-end suite as the workflow does (one worker).
  Reports go to `playwright-report/`, traces to `test-results/`.

---

## 10. Adding a step

1. **Content.** If a stub `src/content/steps/<step-id>.yaml` exists, turn it
   into a ready step; otherwise create the file (`status`, `module`, `order`,
   `title`). A ready step has task, notice, body, `more`, `practice` if it leads on, `demo` with
   `kind`, `params` and every message, `introduces`, `facts`. Keep the word
   limits. Write Swedish first, then English with the same meaning.
2. **Terms.** For each term the step introduces, make
   `src/content/terms/<term-id>.yaml` ready if it exists as a stub, or create
   it (`status: ready`, both names, definition, `introducedIn: <step-id>`),
   and mark it in the text as `[[term-id|ord]]`.
3. **Facts.** For each number or claim about standards, products or
   practice, a `src/content/facts/<fact-id>.yaml` with a primary source,
   listed in the step's `facts`.
4. **Demonstration.** `src/demos/<kind>/meta.ts` (params schema with its
   exported type, `messageKeys`, `truthBasis`) and `src/demos/<kind>/demo.ts`
   (default export `Demo<Params>`; helpers as named exports). Picture in
   `parts.stage`, controls through `env`, appended to `parts.controls` with
   the picture-changing control first; labels of pictures in `parts.caption`.
   Call `env.interacted()` on every use. A print view follows section 7.4.
   Copy from `paper-test` (a canvas and a slider), `room-light` (two views, a
   slider with stops, drag and commit), `contrast-range` (a choice, a readout,
   a second canvas through the same map) or `soft-proof` (a choice and a
   switch).
5. **Unit tests** in `src/demos/<kind>/demo.test.ts` (section 8.1).
6. **Fixture step** for pixel assertions: a step in the fixture's `demos`
   module using the real demonstration on a generated test picture, and
   `tests/e2e/fixture/<step-id>.spec.ts`. The built fixture steps have an id
   equal to the demonstration's kind, `status: ready` with a body, every
   message, and `photo: test-blocks`. A new fixture step changes the shared
   fixture specs that list the fixture's steps: `tests/e2e/fixture/frame.spec.ts`
   (the order, the chain of Next links, the count of the map's entries) and
   `tests/e2e/fixture/layout.spec.ts` (`steps`, with the per-step setup that
   shows the simulation label).
7. **Site spec** `tests/e2e/site/<step-id>.spec.ts` with the checklist of 8.5.
   A new ready step also changes real-site specs that state today's
   contents: `tests/e2e/site/start.spec.ts` (which modules have links, and
   how many) and the neighbour checks of the steps before and after it.
8. Run `npm run check:content` after each content file (and the fixture's
   check, 1.4, after a fixture file), then the full chain.
   Look at the step in both languages on a phone width and at 1280 px.

## 11. Course navigation and reference material

The troubleshooting index lists symptom records in order. Each symptom page shows
the fix first. Its walk follows the unique step IDs in cause order. A recognised
`?via=` on a step selects the matching navigation, with a way back to the
symptom and a link into ordinary course order. An unknown ID leaves ordinary
navigation in place. `ViaBanner.astro` clones the matching `template[data-via]`,
replaces the contents of `.place` and `.step-nav` and appends route links
to `.head`. The same step and its controls serve both routes. Links to other lessons on
the active route retain its ID unless they explicitly leave the route.

The glossary filters the current language’s term names and shared aliases. An
exact alias takes precedence over substring matches. Clearing the search restores
the full list. The editor-table block reads its dated paths and caveats
from `editors/table.yaml`. The optional `moreSamples: wide-gamut-reds` field
places sRGB and Display P3 samples inside the disclosure in `same-numbers`.
These samples are the only chromatic lesson content outside a demonstration.
The last step serves the committed reference JPEG unchanged. Regenerate it
explicitly with `npm run photos:reference` when its source changes.

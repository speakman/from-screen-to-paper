# Från skärm till papper — work packages for phases 3–5

Continues `tasks/todo.md`. Read that file's header, Global Constraints and Review Focus first; they apply here unchanged. The spec is `docs/superpowers/specs/2026-12-08-screen-to-paper-design.md`.

These packages are specifications, not step-level plans. After owner gate 1 has frozen the interfaces (`docs/contracts.md`), the main session turns each package into a short step-level plan with the same task shape as Tasks 15–18 in `tasks/todo.md`, using the assertions below. Writing that detail before the first slice has tested the interfaces would be guesswork.

## Local review status, 11 December 2026

All 50 numbered lessons and the introductory step have bilingual content on the recovery branch. The owner asked for the modules to proceed before the first physical device review. Contributors worked on separate packages in the shared checkout. The package tables below supplied the per-step requirements and assertions. Separate branch-per-module plans were not produced.

See the [build and interaction results](reviews/release.md), [fact review](reviews/facts.md), [language review](reviews/language.md) and [photograph review](reviews/photos.md). All seven image searches are documented in the photograph review. The owner approved final publication on 11 December 2026 and deferred the practical checks.

## Rules for every package

- **Ownership.** A package owns its step files, the term files for the terms its steps introduce, the fact files its texts rely on, its demonstration folders, and `tests/e2e/site/<module>.spec.ts`. It changes nothing else. A need in shared code (`src/lib`, `src/i18n`, `src/colour`, `src/print`, `src/ui`, `src/demos/host.ts`, layouts, components, schemas, `ui.yaml`) or in a shared photograph is raised with the main session, which makes the change separately and first. A helper needed by one module lives in that module's demonstration folder.
- **Isolation.** One agent per package, in its own git worktree, on branch `module/<id>` cut from `main` after the preparation below.
- **Cycle per step,** as in Tasks 15–18: pure helpers with unit tests carrying the numbers below; then the demonstration; then the step's content, terms and facts in both languages, turning the stub into a ready step; then an end-to-end test that reads canvas pixels and readouts; one commit per step.
- **Controls.** One per step, two at most. The only exceptions are `light-mixing` and `dye-filters`, which have three sliders of one kind.
- **Honesty.** Each demonstration's `meta.ts` states its truth basis as given in the spec §7. A view that simulates a print calls `setSimulation(true)` while it is showing. None may depend on the learner's screen being correct.
- **Facts.** Every number or claim about standards, products or practice in a text has a fact file with a primary source, listed in the step's `facts`. The "to verify" lists below name what each package must settle.
- **Copy.** Start from `tasks/consults/opus-pedagogy.md` §3 (older step numbering), correct it against the spec, keep the word limits. Swedish terms follow the glossary; where an editor has a Swedish interface, the term matches it and the vendor's Swedish help page is the source.
- **Done** when: unit tests, content check and end-to-end tests are green with output shown; a second agent has reviewed facts and both languages and its notes are in `tasks/reviews/<module>.md`; the branch has passed the merge review the project's `CLAUDE.md` prescribes.

## The contracts as built

What phases 1–2 built differs in places from what the tables below were first written against. The code is the source of truth (`src/demos/types.ts`, `src/ui/`, `src/print/gamut.ts`); `docs/contracts.md` takes over when the first slice is done. Every package follows these points.

- **A demonstration** is `mount(parts: { stage, controls }, params, env)`. The picture goes in `parts.stage`, inside the page's mid-grey surround; controls and readouts go in `parts.controls`, under the stage on the page background. `redraw()` updates the picture and the demonstration's own texts, never the controls.
- **Controls** are made only through `env.slider`, `env.segmented`, `env.readout` and `env.reset`. Any other part with a `refresh()`, such as a photograph view, is handed to `env.keep`. The host refreshes all of them on a language change. A slider needs `decrease` and `increase` texts for its two step buttons, besides its label. A readout is updated on commit (release, step button, stop), not on every drag event.
- **Failures and links.** `env.fail(error)` stops the demonstration for a failure found after `mount`. `env.stepHref(stepId)` gives the address of another step. `env.t` throws on a missing key or a placeholder without a value; `env.format` writes numbers in the language's notation.
- **Files.** Each `meta.ts` exports the type of its params, which `demo.ts` uses. A demonstration's folder is kebab-case and equals `meta.kind`; the content check enforces it.
- **End-to-end specs** call the shared helpers: `greyProblems` in `tests/e2e/fixture/colours.ts` (the interface shows only greys) and `otherLanguageTexts` in `tests/e2e/fixture/languages.ts` (no text of the other language is left after a switch). An assertion on known pixels of a photograph runs on a generated test photograph through a fixture step that uses the real demonstration.
- **Gamuts** (`src/print/gamut.ts`). A paper's reach, `maxChroma(paper, lightness, hue)`, is measured from the paper's own neutral axis, `axisPoint(paper, lightness)`; the reach of `srgb` is measured from the Lab origin. Reaches of two gamuts are therefore never subtracted from each other. `reachBeyond(of, over, lightness, hue)` compares two gamuts in one frame, and `inside(of, lab)` tests one colour. An outline is drawn from the exact reach at each hue, as the absolute point the axis point plus the reach gives. A paper has no colour below its black or above its white (matte's black is near L\* 25), and a view says so instead of drawing an empty outline. Nothing is stored: a paper's reach is computed on first use, in some tens of milliseconds.
- **Where the mapping steps.** In a paper's darkest saturated blue-violets (about hue 281–304° from its axis, below L\* 22 on glossy and lustre and L\* 32 on matte) the paper's surface folds back, and the reach gains or loses the part beyond the gap at once as the hue changes: printed chroma steps by up to 18 between neighbouring 8-bit colours. With `perceptual` there are also steps of up to 9 in light yellows (about hue 96–101°, L\* 89–94), where the screen's range folds back. A ramp or a strip that is meant to look smooth is placed elsewhere.
- **What may be said about the papers.** The three papers are three surfaces of one lab paper: they share its white and differ in how dark their black is. Matte reaches less far than glossy in dark and saturated colours and nearly as far in light tints. It is never said that every matte colour can be printed on glossy.

## Preparation — once, by the main session, before wave 1

- [x] **Step inventory.** All 46 missing steps were declared and then filled. Terms were added with the relevant lessons. The completed course passes the release content check.
- [ ] **Shared photographs.** Source, prepare and record the photographs in the table below, following spec §9.5, so that no package waits for another's photograph. Verify: `npm run check:content` exits 0 and `CREDITS.md` lists each one.
- [x] **Shared component for step 10.5.** Add `src/components/EditorTable.astro`, which renders an `editor-table` block from `editors/table.yaml`; no task in phases 1–2 creates it, and until it exists such a block renders nothing. Verify: the fixture site's editor table shows its rows, caveats and date in both languages.
- [ ] **Step-level plans.** Write one for each package from this file and `docs/contracts.md`.

| Id | Need | Used by | Starting candidate |
|---|---|---|---|
| `flowers` | Very saturated colours | 2.1, 6.1, 6.2 | Commons, "Field of red tulips in bloom" |
| `still-life` | Moderately colourful, every colour well inside sRGB | 7.3, 11.2 | to be searched |
| `chart-evening` | Real scene with a colour chart in warm light | 5.3 | Poly Haven colour-chart export (evening road) |
| `snow` | Bright highlights with detail | 8.1, 8.2 | Commons, "Laklouk mountain snow" |
| `hands` | Skin tones without an identifiable person | 8.4, 11.5 | to be searched; portraits only under the rule in spec §9.5 |
| `sky` | Smooth gradient from a high-bit source | 11.1 | Poly Haven export |

`forest-path` (phase 1) also serves 4.4, 8.3, 10.2, 10.4 and 11.3.

## Order

- **Wave 1, in parallel:** `light`, `screen`, `paper`, `brightness` (rest), `white-light`, `gamut`, `colour-spaces`, `read-the-image`, `your-screen`.
- **Wave 2, in parallel:** `preview` (rest) and `order`, which reuse demonstrations from `gamut` and `colour-spaces`.
- **Then** phase 4 and phase 5.

---

# Phase 3 — the modules

## Package `light` — module 1

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 1.1 `spectrum` | `spectrum-band` | Slider 380–700 nm; a drawn spectrum with a marker; a patch with the nearest sRGB colour, labelled approximate. | At 580 nm the patch has R ≥ G > B; at 470 nm B is the largest channel; the readout shows the wavelength in nm. |
| 1.2 `three-cones` | `cone-response` | The same slider; three bars L, M, S from `xyzToLms(cmf(λ))`, each normalised to its own maximum. | At 450 nm S is the tallest; at 540 nm M ≥ L > S; at 620 nm L is the tallest. |
| 1.3 `metamers` | `metamer-match` | Left: a broad yellowish light (a documented smooth spectrum). Right: a mix of three narrow lights at 630, 540 and 450 nm; the blue is fixed at the amount the match needs and the learner balances red and green with two sliders. Cone bars for both sides; a spectrum plot under each. A ✓ when all three cone signals agree within 2 %. | Unit: a solver finds non-negative amounts of the three lights whose L, M and S equal the target's within 1e-6; with those amounts the ✓ is shown; with the blue light removed the S signals differ by more than 2 % and no ✓ is shown; the two plotted spectra differ. |
| 1.4 `almost-all` | `primaries-triangle` | The outline of all visible colours with a triangle; corners movable by drag, tap-to-place and arrow keys; presets "vanlig skärm (sRGB)" and "bred skärm (P3)"; a readout of the share covered. | sRGB preset covers between 30 % and 40 % of the outline's area in the diagram used; for 200 seeded random triangles with corners on or inside the outline the share is below 100 %. |

To verify: the visible range quoted (380–700 nm); the share of people with colour vision deficiency if it is mentioned.

## Package `screen` — module 2

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 2.1 `subpixels` | `subpixel-zoom` | The `flowers` photograph with four zoom levels by button; at the deepest, each pixel drawn as three vertical bars whose brightness follows its R, G, B. | At the deepest level a pixel (200, 100, 50) is drawn with bars of exactly those channel values in their own channel and 0 in the others. |
| 2.2 `light-mixing` ★ | `light-mixing` | Three overlapping discs on black; sliders R, G, B (0–255); a readout of the numbers. Starts at R 255, G 0, B 0. | With R = G = 255 the overlap of the red and green discs is (255, 255, 0); the centre with all three at 255 is (255, 255, 255); with all at 0 the stage shows the "no light" text. |
| 2.3 `numbers-not-brightness` | `light-mixing` with `brightness: true` | The scene of 2.2 fixed at one colour; one slider "skärmens ljusstyrka" scales the emitted light; the file's numbers stay in the readout. | At half brightness a channel of 200 is drawn as `round(255 · srgbEncode(0.5 · srgbDecode(200/255)))` = 146; the readout still says 200. |
| 2.4 `tone-curve` | `tone-curve` | A grey ramp 0–255 with a movable marker; a bar and readout of the light emitted. | At 128 the readout says 22 %; at 188, 50 %; at 255, 100 %; at 0, 0 %. |

To verify: nothing beyond the sRGB transfer function already recorded.

## Package `paper` — module 3

All five use `src/print/model.ts` with the reference light.

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 3.1 `paper-does-not-glow` | `lamp-on-print` | A drawn print and a lamp slider 0–100 %; a small screen beside it that does not change. | Print pixels scale linearly with the lamp (25 % lamp → a quarter of the linear value, ±2 %); at 0 the print is black; the screen's pixels never change. |
| 3.2 `dye-filters` ★ | `dye-filters` | The light's spectrum as a strip; three sliders for cyan, magenta and yellow dye; the spectrum that remains; the resulting patch from `printXyz`. | Cyan at full leaves less than 15 % at 640 nm and more than 60 % at 450 nm; all three at full give the paper's black; all at zero give the paper's white. |
| 3.3 `paper-white` | `paper-white` | A highlight patch with one dye-amount slider; a choice of three paper tints. The tints are parameters of the demonstration (variations of the paper base): the three papers of the print model share one white and cannot show this. The "more" text says that the glow of optical brighteners under different lamps is not modelled. | At amount 0 the patch equals that tint's white; for no amount is any channel lighter than at amount 0. |
| 3.4 `black-is-not-black` | `max-density` | A button adds dye in steps up to the maximum; a readout "reflekterar ca X %". | X equals 100 × Y of the paper's black to one significant figure; density shown equals −log₁₀ of that share. |
| 3.5 `how-labs-print` | `paper-cross-section` | Two drawn cross-sections, photographic paper with three dye layers and an inkjet print; tapping a layer names it. | Every layer is reachable by keyboard and has a name in both languages. |

To verify: the mix of print technologies labs use today; the maximum densities quoted; what optical brighteners do.

## Package `brightness` — rest of module 4

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 4.4 `surround` | `surround` | One photograph; a choice of black, grey and white surround. | The photograph's pixels are identical for all three choices; only the surround's pixels change. |
| 4.5 `why-dark` | `why-dark` | Two vertical bars on one scale of brightness, each drawn from its darkest to its lightest tone: "skärm" and "utskrift". Three switches, each linking to its step: a bright screen raises the top of the screen bar; a dim room lowers the whole print bar; matte paper raises the bottom of the print bar. | With all switches off the two bars are equal. "Bright screen" changes only the screen bar's top. "Dim room" multiplies both ends of the print bar by the same factor. "Matte paper" changes only the print bar's bottom, and never lowers its top. All factors are parameters with fact ids. |

To verify: the direction and rough size of the surround effect, for the "more" text.

## Package `white-light` — module 5

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 5.1 `kelvin` | `kelvin` | Slider 2000–10000 K tints a drawn sheet of paper using `whiteXy`, shown relative to a typical screen's white; the text says so. Marks at 2700, 5000 and 6500 K. | Before any clipping, the chromaticity shown at 6504 K equals the screen white's; the sheet's pixel there is within 1/255 of neutral; at 2700 K R > G > B; at 10000 K B > R. |
| 5.2 `eye-adapts` | `eye-adapts` | A tinted field with a fixation dot and a countdown, then neutral grey. With reduced motion: a button instead of the timer. A second view shows one grey patch on a warm and on a cool surround. | The two grey patches have identical pixels; with reduced motion set, nothing changes without a press. |
| 5.3 `white-balance` ★ | `white-balance` | The `chart-evening` photograph; sliders "Temperatur" (2000–10000 K) and "Nyans"; tap a neutral patch to neutralise; a readout of R, G, B on that patch. The adjustment is applied in linear light as an adaptation from the stated light to the screen's white. | At the scene's own temperature and tint (parameters) the neutral patch has R, G, B within 3/255 of each other; at 10000 K R > B on that patch; at 2000 K B > R; tapping the patch brings R, G, B within 3/255. |
| 5.4 `two-kinds-of-warm` | `two-kinds-of-warm` | Left: one red with a slider that moves its hue angle from 20° cooler to 20° warmer at constant lightness and chroma. Right: the sheet from 5.1 at 3000 K and 8000 K. | Lightness and chroma are constant along the slider within 0.5; every colour shown is inside sRGB (no channel clipped). |
| 5.5 `viewing-light` | `viewing-light` | A printed chart drawn from dye amounts with `printXyz`: bare paper, a perfect white reference, grey, a skin-like tone, red, green, blue, yellow. A choice of lamps (2700 K, 4000 K, the reference light, a schematic blue-pumped LED), each with its spectrum plotted; and a choice between "bredvid skärmen" (adaptation `screen`, fixed level 0.4) and "ensam i rummet" (adaptation `lamp`). The "more" text says that the eye's adaptation to warm light is not quite complete and that brightener glow is not modelled. | "Ensam i rummet": the perfect white patch is within 1/255 of neutral under every lamp; the bare-paper patch shows the tint the model computes; the blue patch has lower chroma at 2700 K than under the reference light. "Bredvid skärmen" at 2700 K: the perfect white patch has R > G > B and no channel of any patch exceeds 1. |

To verify: the temperatures quoted for household lamps and daylight; what colour rendering index means and typical values; how complete adaptation to warm light is.

## Package `gamut` — module 6

Uses `toneScaled`, `printColour`, `maxChroma`, `axisPoint`, `inside` and `reachBeyond` from `src/print`, as "The contracts as built" describes them.

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 6.1 `out-of-gamut` | `out-of-gamut` | The `flowers` photograph; a switch that hatches every pixel whose tone-scaled colour lies more than 2 beyond the paper's reach, with chroma and hue measured from the paper's neutral axis. The text says a marked pixel is a warning, not an error to remove. | On a generated test image, a block of (0, 0, 255) is hatched and a block of mid-grey is not. |
| 6.2 `gamut-map` ★ | `gamut-map` | A map of colours at one lightness, with a lightness slider (5–95); the outlines of `srgb` and of the paper, each drawn from its own axis point and its exact reach; the fill shows only sRGB colours; tapping a pixel of the photograph places a dot at its tone-scaled colour and, when that is outside the paper, an arrow to its `printColour`. | At lightness 40 the paper's outline is inside sRGB's in blue-violet (`reachBeyond(paper, 'srgb', 40, 300)` is negative); at lightness 95 both outlines are smaller than at 60; a tapped pixel of (0, 0, 255) gets an arrow, a mid-grey one does not. |
| 6.3 `and-vice-versa` | `gamut-map` with `highlight: 'paper-beyond-screen'` | The same map with the regions where the paper reaches beyond sRGB (`reachBeyond(paper, 'srgb', lightness, hue)` is positive), hatched in neutral grey and labelled "kan inte visas här". The print model has such a region on glossy paper: from yellow to cyan, with narrow edges towards orange and blue-cyan (absolute hue about 52° to 269° at lightness 50 and above), and never in blue, violet, magenta or red. | For glossy paper, at some lightness the hatched region is not empty; at lightness 50 and above nothing is hatched from 275° through 0° to 45°; no pixel inside a hatched region is drawn with a chromatic colour. |
| 6.4 `rendering-intents` | `rendering-intents` | A strip of rising chroma at one lightness and one hue (parameters, measured from the paper's neutral axis and chosen away from where the paper's reach steps), from grey to the edge of sRGB; a choice between the two intents; the printed strip under it. The "more" text names black point compensation and what it does. | With `relative`, every sample whose tone-scaled chroma is above the paper's boundary prints identically; with `perceptual`, printed chroma increases strictly along the strip, never exceeds the boundary, and is lower than `relative`'s above the knee. |

To verify: which kinds of colours typically fall outside photo papers; the names of the intents and of black point compensation in the Swedish interfaces.

## Package `colour-spaces` — module 7

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 7.1 `same-numbers` | `same-numbers` | The triple (200, 40, 40) placed on the colour map for three devices defined in the parameters. In the "more" text: two CSS patches, `rgb(255 0 0)` and `color(display-p3 1 0 0)`, with the explanation that a difference means this screen and browser show more than sRGB, and that no difference can be the screen or the browser. | The three dots are at the Lab positions computed for each device's primaries; both CSS values are present inside the "more" block; the text makes no claim about the learner's screen. |
| 7.2 `colour-space` | `colour-space` | A choice of sRGB, Adobe RGB (1998) and Display P3; their outlines; the dot for the same triple moves. | The dot's Lab value in each space agrees with `colorjs.io` within 0.01. |
| 7.3 `embedded-profile` ★ | `embedded-profile` | The `still-life` photograph. A three-way choice: an Adobe RGB file read with its profile; the same file with the profile missing, read as sRGB; and, labelled as a different file, an sRGB file read as Adobe RGB. A readout of one pixel's numbers in the file on view. | The first view equals the source within 1/255; the second view's mean chroma is lower than the source's; the readout is identical in the first two views; no channel clips in the first two views. |
| 7.4 `profile-chain` | `profile-chain` | A drawn chain from camera to screen and from file to paper; tapping a link names what it translates. Takes a parameter for a highlighted link. | Every link is reachable by keyboard; the highlighted link from the parameter is marked. |

To verify: what each named colour space is used for; what labs and browsers do with a file that has no profile; which colour space phones save in.

## Package `read-the-image` — module 8

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 8.1 `histogram` | `histogram` | The `snow` photograph; an exposure slider (−3 to +3 stops, applied in linear light); a histogram of 256 bins; tapping a part of the histogram marks those pixels and tapping the photograph marks its bin. | For a generated image with known values the bin counts are exact; +1 stop doubles every unclipped linear value. |
| 8.2 `clipping` | `histogram` with `warning: true` | The same, with a switch for the clipping warning in the convention of common editors. | In a generated image, pixels at 255 in all channels are marked as blown and pixels at 0 in all channels as blocked; none other is marked. |
| 8.3 `shadows-in-print` | `shadows-in-print` | The `forest-path` histogram with a shaded band: the tones whose printed lightness on matte paper is within 3 L\* of that paper's black. A slider lifts the shadows. | Unit: the band's upper edge is the highest 8-bit value `v` with `toneScaled('matte', v, v, v)` less than 3 L\* above matte black (28 with the papers as built, where matte black is L\* 24.6), while the same value on screen is more than 7 L\* above black. In a generated image with pixels at values 10 and 60, the value-10 pixels are inside the band before the lift and outside it at full lift. |
| 8.4 `eyedropper` | `eyedropper` | The `hands` photograph; tapping reads R, G, B and says which channel dominates. | (120, 120, 120) reads as neutral; (130, 120, 110) names red as dominant. |

To verify: the overlay colours common editors use for clipping.

## Package `your-screen` — module 9

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 9.1 `brightness-for-print` | `paper-test` + block `checklist` | The paper test again, with the display-features checklist under it. | The stored result is the one from 4.1 and a new match replaces it. |
| 9.2 `test-your-screen` | `tone-patches` | Dark patches 0, 4, 8 … 32 inside a wide black field, and light patches 223, 227 … 255 inside a wide white field; the learner taps the first one they can tell from its neighbour. The task and the verdict speak of the screen in this room's light, and name glare from the room as a cause alongside the screen. | Patch pixels have exactly the stated values; each field extends at least one patch width beyond the patches; the verdict text follows documented thresholds. |
| 9.3 `calibration` | `calibration-diagram` | A drawn instrument on a screen; two tappable stages, "kalibrera" and "profilera". No before-and-after picture. | Both stages are reachable by keyboard and named in both languages. |
| 9.4 `the-room` | `room-toggles` | A drawn room with switches for window position, lamp colour and wall colour; each shows one consequence line. | Each switch changes exactly its own line. |
| 9.5 `phones-and-hdr` | `brightness-bars` | Bars for a print in a living room, a laptop, a phone at full brightness and an HDR highlight, labelled approximate. | Every value shown is a parameter with a fact id. |

To verify: the brightness usually recommended for print work; typical brightness of laptops and phones; how HDR photographs are displayed.

## Package `preview` — rest of module 10 (wave 2)

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 10.2 `paper-types` | `paper-types` | A choice of glossy, lustre and matte; the simulated print, the paper's outline on the colour map and the dark wedge all follow. | At every 15° of hue, matte's largest chroma over lightness is at least 3 below glossy's; the wedge's darkest patch is lightest on matte; the text keeps to "What may be said about the papers". |
| 10.3 `lab-profile` | `profile-chain` with the lab link highlighted | The chain; choosing another paper swaps the profile's name. The text says the lab's profile is for previewing and is not embedded in the file sent, unless the lab asks. | The highlighted link is the lab's; the profile label follows the paper choice. |
| 10.4 `adjust-for-print` | `adjust-for-print` | A task: keep the detail in a marked dark area of `forest-path` in the simulated print. Two sliders, shadows and brightness. A ✓ when the code's test passes. The text says the aim is to keep what matters, not to clear every warning. | Unit: the success test is true when the marked area's printed lightness spans at least the threshold and fewer than 1 % of pixels reach paper white, false at the starting position. |
| 10.5 `in-your-editor` | block `editor-table` | The table from `editors/table.yaml` with its "checked" date, per-editor caveats, and the list of common tools without soft proofing. | Every row has an English menu path; rows for editors with a Swedish interface have the Swedish name; each caveat is shown in both languages; the date is shown. |

To verify, all from the vendors' current documentation: which editors to list and their current names; every menu path and Swedish menu name; each editor's caveats (for example a proof that must be switched off before export, or no simulation of paper colour); which common tools have no soft proofing; what labs say about using their profiles.

## Package `order` — module 11 (wave 2)

| Step | Kind | Shows | Assertions |
|---|---|---|---|
| 11.1 `file-format` | `jpeg-quality` | A crop of `sky` magnified four times; a quality slider; the crop is really encoded as JPEG by the browser at that quality and decoded again. The text separates the two things beginners call banding: blocks and broken gradients from low JPEG quality, shown here, and steps from heavy editing of an 8-bit file, explained in the "more" text. | Within one test run, the mean error against the source at quality 95 is lower than at quality 20. No assertion compares file sizes or pixels between browsers. |
| 11.2 `export-colour` | `export-decision` | Two questions: what the lab says (sRGB, Adobe RGB, nothing), and whether the file comes straight from a phone (which may save in Display P3). The outcome and the matching view from 7.3. | Each of the six combinations gives its documented outcome text. |
| 11.3 `auto-correction` | `auto-correction` | `forest-path`, deliberately dark; a switch applies a documented automatic adjustment (levels stretched between two percentiles, half a grey-world correction). Labelled as an illustration. The text says that such correction is commonly on unless switched off. | The adjustment is deterministic; mean lightness rises; the simulation label is not used and the illustration label is present. |
| 11.4 `size-and-resolution` | `print-size` | A choice of camera resolutions and a slider for the print's long edge in cm; a readout of pixels per inch and a verdict for a stated viewing distance. | 6000 pixels over 60 cm reads 254 pixels per inch; the verdict follows the documented rule. |
| 11.5 `test-print` | block `checklist` + `download` | A reference image drawn by code (grey wedge, near-black and near-white patches, saturated patches) with the `hands` photograph, as a 1200 × 1800 JPEG with the sRGB profile embedded, generated at build time; a comparison checklist. | The file exists in the build, has the stated size and an embedded profile; the download link resolves under the base path. |

To verify: file formats and colour spaces labs accept; whether their automatic correction is on by default and how it is switched off; what labs do with Display P3 files; the viewing-distance rule and the pixel density it implies.

---

# Phase 4 — the remaining pages

- [x] **All nine symptoms** (spec §7.1), each with its fix, causes most-common-first and full path of steps; the `too-dark` path is completed with 4.4 and 9.1. End-to-end: every symptom's path can be walked with `?via` from first step back to the symptom page.
- [x] **Glossary complete:** every term from every module; a filter field that narrows the list as the learner types, in the current language. End-to-end: typing part of a term leaves only matches; clearing restores all.
- [x] **About and credits complete:** generated from all photo records; the list of phone platforms not tested by hand.
- [x] **Start page:** final wording of the two entrances.
- [x] **Cross-checks in the content build:** every step is reachable from the module map and every ready term is used in at least one body text.

# Phase 5 — review and release

- [x] **Fact review.** An agent with web access, other than the authors, opens the primary source of every fact file and confirms the claim as worded in the tool. No fact cites a site's front page. Output: `tasks/reviews/facts.md` with each fact's verdict; each confirmed fact is set to `verified` with its date.
- [x] **Language review.** An agent other than the authors reads all 51 steps, the symptoms and the glossary in both languages for plain language, consistent terms and equivalence. Output: `tasks/reviews/language.md`.
- [ ] **Accessibility pass.** Keyboard-only walk through every step in the end-to-end suite; automated checks with `@axe-core/playwright` (a devDependency) on every page; every demonstration's text result is announced. The corrected build passed a one-tab keyboard walkthrough and axe-core checks on all 64 pages in two language states. Native browser checks follow the owner’s instruction to avoid Playwright. Listening with an actual screen reader remains on the [device checklist](../docs/device-checklist.md).
- [x] **Weight.** A step page's JavaScript is at most 60 kB gzipped, not counting photographs; reported per page from the build.
- [x] **Release check.** `npm run check:release` exits 0: no stub and no unverified fact remains.
- [x] **Owner approval.** The owner approved the complete Pages course on 11 December 2026. Hands-on device checks, screen-reader listening and the physical print comparison remain on the [follow-up checklist](../docs/device-checklist.md).
- [x] **Merge review.** The [Astra review](reviews/astra-course.md) and correction pass preceded integration into `main`. The public release uses the course content approved on `foundation`.
- [x] **Release.** GitHub Pages serves the approved course from `main` with `RELEASED=true`. All 64 public routes and all four live browser profiles passed the [release checks](reviews/release.md#publication-approval).
- [x] **Check the plan off** item by item against the spec's goals and anti-goals (§2) and report gaps.

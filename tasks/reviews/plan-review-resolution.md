# Plan review — what each finding led to

Date: 2026-12-08. Reviewers: Codex (`gpt-6.2-astra`, effort high, 36 web
searches) and Gemini (Gemini 4 Neon, effort high, 20 web searches). Raw reports:
`plan-review-codex.md` and `plan-review-gemini.md` in this folder. Both verdicts
were "fix first".

The disputed numbers were recomputed independently before anything was changed
(see "Recomputed" below). Every finding below was accepted unless it says
otherwise. This was one round; the changes are not re-reviewed, and are proven
by the tests the plan now carries.

Files changed: the spec, `tasks/todo.md`, `tasks/module-packages.md`.

## Recomputed

| Claim | Result |
|---|---|
| Largest lightness step between neighbouring 8-bit greys | 0.509 L\* on screen, 0.347 on matte — the old shadow criterion (a step under 1 L\*) matched every tone |
| A 6500 K Planck radiator on a D65 screen | (255, 249, 254) — not neutral within 3/255 |
| A 2700 K white shown unadapted | linear red 1.91 — exceeds the screen above a level of about 0.52 |
| Red 630 nm + green 540 nm matched to 580 nm on L and M | S signal 0.0120 against the target's 0.0005 — not a match |
| Wedge of greys 0–0.20, distinct steps | screen 10, glossy 10, matte 5 with tone scaling in linear light |
| Matte: tones within 3 L\* of paper black | 8-bit values 0–23, which span 7.7 L\* on screen |
| Planck chromaticities with the analytic colour-matching functions on the planned grid | 2856 K (0.4463, 0.4087); 5000 K (0.3448, 0.3520); 6500 K (0.3135, 0.3239) |

The reviewers also confirmed these literals as correct: sRGB red in Lab, all 34
ΔE2000 reference pairs, 146 for half-light of value 200, 22 % and 50 % on the
tone curve, 254 pixels per inch.

## The print model

| Finding | Change |
|---|---|
| Codex 1, Gemini 1: the acceptance tests contradicted the paper targets (tinted paper white against "every grey neutral"), and mixed up inversion error with deliberate tone mapping | Acceptance test rewritten. Neutrals are tested against the paper's own neutral axis; the mapping is tested against its own definition. |
| Gemini 1: tone mapping was not defined precisely; `perceptual` could increase chroma | Tone scaling is now defined in linear light, between paper black and paper white. `perceptual` compresses only where the screen's range exceeds the paper's, and never increases chroma. |
| Codex 5: gamut tests could pass or fail for reasons unrelated to gamut | Out-of-reach is now tested against the table of reachable colours at a stated lightness and hue; intents are tested on a ramp of rising chroma at fixed lightness and hue. |
| Codex 5, Gemini 5: matte white is lighter than glossy white, so "matte inside glossy everywhere" is false | The comparison is limited to the lightness range the papers share. Targets stay as published, to be confirmed against the data sheets. |
| Codex 6: the fallback could not replace the model through the published interface | **The model was simplified.** Solving for dye amounts behind every photograph colour is dropped. The dye model now supplies paper white, black and the table of reachable colours; photographs are mapped onto that range in a colour space. The fallback is narrow: only that table is replaced. |
| Gemini 5: dyes without realistic unwanted absorptions; no upper limit on the gamut | The dye tests now require the unwanted absorptions and plausibility limits on the chroma of solid colours. The limits are a stated judgement, since no open source for photo-paper primaries was found. |
| Gemini 5: brightener fluorescence behaves differently under lamps without ultraviolet | Not modelled, and now said so in steps 3.3 and 5.5 and on the about page. |
| Gemini 10: the CIE data tables are share-alike licensed; a 5000 K Planck radiator is not D50 | Decided now: no third-party tables are committed. Colour-matching functions come from a published analytic fit, lamps from Planck's law and schematic spectra. The reference light is declared to be a 5000 K Planck radiator, and every value is taken relative to the white of the light in use. |

## The paper test and what a print view shows

| Finding | Change |
|---|---|
| Codex 3, Gemini 4: "level" was defined two ways, so paper reflectance was counted twice | Level now means one thing everywhere: the luminance of the print's bare paper as a share of screen white. It is used as measured. |
| Codex 3: "the paper is brighter than my screen" was lost in later steps | Kept as a lower bound through every later view, shown at screen white and labelled; tested end to end. |
| Codex 3, Gemini 6: a visual match was reported with false precision | The result is worded as an estimate, as a rounded whole number ("ungefär 3 gånger"), never a decimal. |
| Gemini 6: confounders not stated (paper lit by the screen, angle, tint, HDR, screens that dim large bright areas) | The step shows its conditions in one line, and the patch is kept small. |
| Gemini 4: with paper-white simulation off, bluish paper clipped instead of becoming white | A third way of showing a print was added: the paper's white mapped to the screen's white. |
| Gemini 4: "beside the screen" under a warm lamp exceeded the screen | That mode uses a fixed moderate level. |
| Codex 7, Gemini 4, Gemini 12: neutrality tests confused a Planck radiator, daylight, and tinted paper | The kelvin control uses Planck below 4000 K and the daylight formula above 5000 K. Neutrality under a lamp is asserted on a perfect white patch; bare paper is asserted against its computed tint. The text says "relative to a typical screen's white". |

## Demonstrations that taught something false or meaningless

| Finding | Change |
|---|---|
| Codex 2: the metamer step declared two different colours a match | Redesigned: a broad light against a mix of three narrow lights; all three cone signals must agree. |
| Gemini 3: "why dark" multiplied one bar, implying matte paper makes a print darker overall | Redesigned as two ranges from darkest to lightest. Matte raises the bottom of the print's range and nothing else. |
| Codex 4, Gemini 2: the shadow band in step 8.3 covered every tone | Redefined: the tones that land within 3 L\* of matte paper's black. |
| Gemini 8: the tone-patch test blamed the screen for what the room's glare does | Framed as the screen in this room's light; coarser steps inside wide fields; the verdict names glare. |
| Gemini 9: JPEG artefacts conflated with banding from 8-bit editing | Step 11.1 separates the two. The `banding` symptom now also leads to the histogram step. |
| Gemini 11: the live wide-gamut patches fail silently in one browser | Moved to the "more" text of 7.1 with that caveat; the tool makes no claim about the learner's screen from them. |
| Gemini 12: step 7.3 used a photograph so saturated that the error views clip | A moderately saturated photograph; the third view is labelled as a different file. |

## Content gaps

| Finding | Change |
|---|---|
| Gemini 11: black point compensation and over-trusting gamut warnings were missing | Black point compensation is named in 6.4. Steps 6.1 and 10.4 say a warning is not an error to remove. |
| Gemini 9: phones save in Display P3; lab correction is usually on by default | Step 11.2's decision now asks whether the file comes from a phone. Step 11.3 says correction is commonly on unless switched off (to be confirmed per source). |
| Gemini 7: the editor table was already out of date and lacked per-editor traps | The design no longer names editors. The table has caveats and a list of tools without soft proofing, and everything in it is taken from vendor documentation when written. |
| Gemini 11: the spec and the plan disagreed on step 10.1's controls | Spec corrected: two controls. |

## Engineering

| Finding | Change |
|---|---|
| Codex 8: after opening a page with `?lang=`, switching language did not survive a reload | Switching updates the parameter in place. |
| Codex 8: the language switch closed an open term explanation, and focus could return to a hidden button | Explanations are dismissed by the tool's own rules, the language switch excepted; focus returns to the visible button of the current language. |
| Codex 9: the editor table could not be loaded as one entry; no general checklist; no download field | Single-entry collection for the table; checklists are general groups; steps have a download field. A real build of fixture content proves the two stage-less pages load. |
| Codex 10: demonstration loading, the base path and the simulation label were only tested with fakes | File names are mapped to kinds in one tested function; the label follows the view on show; end-to-end tests run against a production build under the real base path and assert that only the needed demonstration is fetched. |
| Codex 11: tests of navigation depended on real content that later tasks removed; some assertions could pass with nothing on the page | A permanent fixture site with fixed, counted content. |
| Codex 11: packages in the first wave shared a photograph, a fact register and forward links | A preparation step creates every step and term as a stub and sources shared photographs first. Facts are one file each. A release build fails while a stub or an unverified fact remains. |
| Codex 12: the site would be public before the owner's release gate | Made the owner's explicit choice (spec §12 item 4). Proposed: public from the start, marked as work in progress and hidden from search engines until release. |

## Not adopted

- Gemini 5 proposed lowering the matte paper's white target to sit under glossy.
  Published values are kept; the comparison between papers was limited instead.
- Gemini 12 proposed partial adaptation (about 80 %) in the "alone in the room"
  view. The view stays fully adapted, which is simpler and consistent with
  step 5.2; the incompleteness is stated in the "more" text.
- Gemini 11 proposed splitting step 5.5 into two. It keeps two controls, which
  the principles allow.

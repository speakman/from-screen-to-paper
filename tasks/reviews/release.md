# Release verification

## Publication approval

On 11 December 2026 the owner approved the complete course for GitHub Pages after reviewing the public preview at `adf1d70`. The [preview workflow](https://github.com/speakman/from-screen-to-paper/actions/runs/48767852751) passed on all four browser profiles. Physical device checks, listening with a screen reader and comparing a physical print remain on the [follow-up checklist](../../docs/device-checklist.md).

GitHub Pages deployed commit `e821c19` from `main` with `RELEASED=true`. All 64 public pages returned HTTP 200 with the expected content and no preview notice or indexing restriction. The seven photographs, test print and 83 JavaScript and CSS resources matched the release build. [Published course](https://speakman.github.io/from-screen-to-paper/) · [Release workflow](https://github.com/speakman/from-screen-to-paper/actions/runs/48810130193)

All 12 jobs in the release workflow passed. Against the public Pages URL, 1,489 browser tests passed across Chromium, Firefox, desktop WebKit and mobile WebKit. Chromium ran the keyboard walk on every lesson and the accessibility and same-origin request checks on all 64 pages.

## Corrections after the 12 December review

On 12 December 2026 the owner approved merging the corrections from
`fix/course-review-december` into `main` and publishing them on GitHub Pages.
The table below records the checks before integration. The [Pages workflow](https://github.com/speakman/from-screen-to-paper/actions/workflows/pages.yml) records the deployment and browser results for each commit.

- The bilingual corrections cover rendering intents, P3 displays, the shape of the model paper gamut, terminology, model assumptions and editor instructions. The [fact review](facts.md) distinguishes direct and indirect evidence. Direct inspection of all originals and comparison with installed editors remain incomplete.
- The exercises now use the paper-test level or explain the assumption. The dye plot has a wavelength scale, the selected grey patch has a marker, and the print comparisons have a screen view. A range tap can complete a pending change even if the native change event is missing.
- The [photograph review](photos.md) records the earlier image searches. The chart retains the maker's marks. An archive snapshot for the sky source is still missing.
- The browser suite now covers narrow layouts across the course, missing photographs and a touch interaction. The workflow adds a Chromium check on the packaged release before deployment. GitHub Actions runs Playwright on Linux. The local browser exercises below were separate checks.

| Local check | Observed result |
|---|---|
| `npm run check:content` and `npm run check:release` | Both exited 0. The course contains 51 steps, 55 terms and 84 fact records. |
| `npm run check` and `npx tsc --noEmit` | Both exited 0. Astro checked 309 files with zero errors, warnings or hints. |
| `npm test -- --maxWorkers=1` | 607 tests passed in 74 files. |
| `RELEASED=true npm run build` and the fixture build under the Pages base path | 64 and 12 pages. The fixture loader warned about its absent facts directory. All 3,771 local course references and 207 fixture references resolved, including fragments. |
| Chrome, one isolated tab | Axe checks on 64 pages, keyboard walkthrough on 51 steps and all nine troubleshooting routes completed without reported errors. Checked 320 and 390 px with doubled type and wider lettering in both languages on the lessons and troubleshooting pages. Simulated missing photo responses in all 19 photo lessons and checked both languages. |
| Firefox, one isolated window | Checked 51 steps at 390 × 844 with Tab, and internal overflow at 320 px with double type and extra spacing in both languages. No remaining overlaps with sticky bars or internal overflow were observed in that pass. |
| Simulated touch in Chrome | A tap changed both the spectrum value and the visible readout from 545 to 422 nm. WebKit and the [physical iPhone check](../../docs/device-checklist.md) remain open. |

## Local candidate for the 11 December publication

The complete Astra correction pass was integrated on `foundation` at `bfc9e81`. The [Astra report](astra-course.md#omprov-efter-rättningarna) records the findings, their retests and a mobile screenshot. The [photo review](photos.md) records visual-search comparisons and licensing evidence for all seven photographs.

| Verification | Result |
|---|---|
| Release content validation | 51 steps, 54 terms, 83 verified fact files |
| Astro and TypeScript | 308 files checked by Astro with zero errors, warnings or hints. Standalone TypeScript passed. |
| Vitest with one worker | 593 tests passed in 73 files |
| Release and fixture builds under the Pages base path | 64 and 12 pages. The link checker followed 3,781 and 210 references respectively and found zero missing local pages, assets or fragments. The fixture site has no facts collection directory. Astro’s loader logged a warning for it. |
| Standalone hosting and print JPEG | The root-path production build also produced 64 pages and passed the same 3,781 reference checks. All seven photographs and the 1200 × 1800 test print retained their embedded RGB ICC profiles. |
| Chrome keyboard, accessibility and layout | All 51 steps were reachable by keyboard. axe-core found zero WCAG 2 A/AA or 2.1 A/AA violations on all 64 pages in each of two states: Swedish on arrival and English after exercising an available control. Checked 320 px at double text size, 390 px and desktop. |
| Firefox and WebKit | In each engine all 64 pages loaded, switched language and fit a 390 px window. Firefox followed all nine troubleshooting paths in both languages and verified a return to the correct symptom after 68 lesson visits. WebKit exercised the real tulip mask three times. The first click took 0–1 ms of main-thread time while the mask was calculated in the background. The subsequent result identified the red petals. |
| Chart and controls | At 390 × 844 the 334 px map and lightness control fit above navigation together. The 1440 × 720 check kept the colour diagrams in view while pinned and scrolled the active entry inside the course sidebar. |
| External requests and JavaScript | No off-origin HTTP request in the course walkthrough. Largest step loaded 31,298 bytes of gzipped JS. The gamut warning check includes its worker. |
| Print workflow | In the browser, confirmed an initial white match without moving the slider, saved an encoded 0.50 patch as 0.214 in linear light and revisited the separate white reference without changing that match. Lessons 10.5 and 11.5 downloaded the same file. |

The browser checks used isolated sessions, one browser at a time, without Playwright. Listening with an actual screen reader, the owner’s read-through on a physical phone and the print comparison remain open. These local results preceded the owner’s Pages review.

## Earlier verification

Verified on 11 December 2026 against course commit `922bce5`. The branch contains the introductory step, 50 numbered lessons, 48 interactive steps using 43 types of demonstration, 54 glossary entries, 9 troubleshooting paths and 7 credited photographs.

## Build and tests

| Check | Result |
|---|---|
| Clean checkout, Node 24.24.0, `npm ci` | 301 packages installed from the lock file |
| `npm run check:release` | Passed with all 51 steps, 54 terms and 80 fact records ready or verified |
| `npm run check` and `npx tsc --noEmit` | Passed. Astro reported zero errors, warnings and hints |
| `npm test -- --maxWorkers=1` | 580 tests passed in 71 files |
| Fixture content check and static build | 12 pages, 205 internal and external references inspected, zero broken local links, assets or fragments |
| `BASE_PATH=/from-screen-to-paper/ RELEASED=true npm run build` | 64 pages, 3,733 references inspected, zero broken local links, assets or fragments. No preview banner or noindex on the release pages |
| Browser interaction | One isolated Chrome tab, one page at a time. All 51 steps were reachable from each course map. Both languages, keyboard traversal, mobile and desktop layout, the glossary and all nine symptom walks passed |
| Accessibility | axe-core WCAG 2 A/AA and 2.1 A/AA reported zero violations on all 64 pages in the Swedish initial state at 390 px. At 320 px with double text size all pages fit. The narrow sticky-navigation regression was checked with an actual pointer click and extra letter spacing |
| Targeted interactions | Checked the editor fixture in both languages, the glossary’s no-match and clear feedback, and the print-adjustment verdict after a shadow lift and highlight clipping |
| Network and page weight | No off-origin HTTP requests during the course walkthrough. Largest step loaded 30,621 bytes of gzipped JavaScript against a 60,000-byte budget |

The browser check used Chrome’s debugging interface. The owner asked to avoid running Playwright on the Mac after a crash. This local pass used a single browser. GitHub Actions subsequently ran the full browser matrix on Linux before deployment and repeated the course tests on Pages. The automated accessibility pass does not substitute for hands-on testing with a screen reader.

## Scope against the design

1. **Learning and ordering.** All eleven modules lead from the behaviour of light to a lab order and a downloadable 1200 × 1800 sRGB test image. Judging an actual print remains on the device checklist.
2. **Troubleshooting.** Each symptom opens with an immediate action, followed by possible causes and its linked lesson walk. Resolution time with a new learner remains unmeasured.
3. **Thumb and keyboard operation.** Mobile-width controls and keyboard access were exercised. Physical thumb use and room lighting still require the owner’s review.
4. **Sources.** All fact IDs have individual verdicts. The bilingual review corrected claims about soft proofing, display brightness and the meaning of the Display P3 comparison. [Facts](facts.md) · [Language](language.md)
5. **Different screens and colour vision.** Text results, numerical readouts and labels supplement colour. The full release retains the simulation label, colour-neutral interface and compact bilingual copy. Actual device and screen-reader behaviour remains an owner check.

The course uses predefined photos and model papers, keeps a single local storage key, and has no learner accounts, upload path, analytics or scored quizzes. It teaches previewing in the learner’s editor and distinguishes a proofing profile from the delivery colour space. The 7.1 swatches are an illustration of colour encoding.

## Gates recorded on the earlier build

- Complete the [device checklist](../../docs/device-checklist.md) and approve the photos. All seven original source pages were reopened successfully. The [photo review](photos.md) gives the later visual-search results.
- Cross-browser verification was pending at that point. The final candidate results above cover Chrome, WebKit and Firefox. The publication decision and deployment are recorded above.

## JavaScript by step on the corrected build

Compressed size includes the distinct script resources loaded by the lesson and its executable inline scripts. It excludes photos, sample data embedded as JSON, styles and the externally injected accessibility auditor. The gamut-warning lesson includes its worker.

| Step | Gzipped bytes |
|---|---|
| `adjust-for-print` | 21,846 |
| `almost-all` | 14,882 |
| `and-vice-versa` | 21,550 |
| `auto-correction` | 16,342 |
| `before-you-start` | 10,885 |
| `black-is-not-black` | 18,054 |
| `brightness-for-print` | 12,049 |
| `calibration` | 12,900 |
| `clipping` | 18,054 |
| `colour-space` | 15,285 |
| `contrast-range` | 22,650 |
| `dye-filters` | 18,196 |
| `embedded-profile` | 16,425 |
| `export-colour` | 16,606 |
| `eye-adapts` | 13,418 |
| `eyedropper` | 15,919 |
| `file-format` | 16,718 |
| `gamut-map` | 22,698 |
| `histogram` | 18,054 |
| `how-labs-print` | 13,580 |
| `in-your-editor` | 10,885 |
| `kelvin` | 14,447 |
| `lab-profile` | 31,298 |
| `light-mixing` | 13,312 |
| `metamers` | 15,609 |
| `numbers-not-brightness` | 12,164 |
| `out-of-gamut` | 21,120 |
| `paper-does-not-glow` | 18,104 |
| `paper-test` | 13,197 |
| `paper-types` | 22,534 |
| `paper-white` | 18,137 |
| `phones-and-hdr` | 12,930 |
| `profile-chain` | 30,150 |
| `rendering-intents` | 21,021 |
| `room-light` | 22,422 |
| `same-numbers` | 13,366 |
| `shadows-in-print` | 22,619 |
| `size-and-resolution` | 12,911 |
| `soft-proof` | 22,217 |
| `spectrum` | 14,660 |
| `subpixels` | 16,627 |
| `surround` | 15,933 |
| `test-print` | 10,885 |
| `test-your-screen` | 11,892 |
| `the-room` | 11,829 |
| `three-cones` | 15,209 |
| `tone-curve` | 12,987 |
| `two-kinds-of-warm` | 15,183 |
| `viewing-light` | 18,424 |
| `white-balance` | 17,481 |
| `why-dark` | 13,043 |

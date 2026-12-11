# Local release verification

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

The browser check used Chrome’s debugging interface. The full Playwright matrix was omitted at the owner’s request. Windows, Safari/WebKit, Firefox, and physical phones have not been independently retested on this completed version. The automated accessibility pass does not substitute for hands-on testing with a screen reader.

## Scope against the design

1. **Learning and ordering.** All eleven modules lead from the behaviour of light to a lab order and a downloadable 1200 × 1800 sRGB test image. Judging an actual print remains on the device checklist.
2. **Troubleshooting.** Each symptom opens with an immediate action, followed by possible causes and its linked lesson walk. Resolution time with a new learner remains unmeasured.
3. **Thumb and keyboard operation.** Mobile-width controls and keyboard access were exercised. Physical thumb use and room lighting still require the owner’s review.
4. **Sources.** All fact IDs have individual verdicts. The bilingual review corrected claims about soft proofing, display brightness and the meaning of the Display P3 comparison. [Facts](facts.md) · [Language](language.md)
5. **Different screens and colour vision.** Text results, numerical readouts and labels supplement colour. The full release retains the simulation label, colour-neutral interface and compact bilingual copy. Actual device and screen-reader behaviour remains an owner check.

The course uses predefined photos and model papers, keeps a single local storage key, and has no learner accounts, upload path, analytics or scored quizzes. It teaches previewing in the learner’s editor and distinguishes a proofing profile from the delivery colour space. The 7.1 swatches are an illustration of colour encoding.

## Before publishing

- Complete the [device checklist](../../docs/device-checklist.md) and approve the photos. All seven original source pages were reopened successfully. The six remaining exact-image searches are documented in the [photo review](photos.md).
- Complete the pending cross-browser verification with the owner’s agreement on where and how to run it. Obtain release and merge approval before changing GitHub Pages.

## JavaScript by step

Compressed size includes the distinct script resources loaded by the step plus its executable inline scripts. It excludes photos, sample data embedded as JSON, styles and the externally injected accessibility auditor. Each file was gzip-compressed independently.

| Step | Gzipped bytes |
|---|---:|
| `adjust-for-print` | 21,064 |
| `almost-all` | 14,889 |
| `and-vice-versa` | 20,698 |
| `auto-correction` | 15,523 |
| `before-you-start` | 10,208 |
| `black-is-not-black` | 17,377 |
| `brightness-for-print` | 11,342 |
| `calibration` | 12,223 |
| `clipping` | 17,272 |
| `colour-space` | 15,289 |
| `contrast-range` | 21,860 |
| `dye-filters` | 17,519 |
| `embedded-profile` | 15,626 |
| `export-colour` | 15,824 |
| `eye-adapts` | 12,741 |
| `eyedropper` | 15,136 |
| `file-format` | 15,937 |
| `gamut-map` | 21,846 |
| `histogram` | 17,272 |
| `how-labs-print` | 12,895 |
| `in-your-editor` | 10,208 |
| `kelvin` | 13,770 |
| `lab-profile` | 30,621 |
| `light-mixing` | 12,635 |
| `metamers` | 14,813 |
| `numbers-not-brightness` | 11,487 |
| `out-of-gamut` | 20,564 |
| `paper-does-not-glow` | 17,427 |
| `paper-test` | 12,490 |
| `paper-types` | 21,821 |
| `paper-white` | 17,460 |
| `phones-and-hdr` | 12,253 |
| `profile-chain` | 29,473 |
| `rendering-intents` | 20,328 |
| `room-light` | 21,447 |
| `same-numbers` | 12,689 |
| `shadows-in-print` | 21,838 |
| `size-and-resolution` | 12,234 |
| `soft-proof` | 21,341 |
| `spectrum` | 14,708 |
| `subpixels` | 15,771 |
| `surround` | 15,151 |
| `test-print` | 10,208 |
| `test-your-screen` | 11,215 |
| `the-room` | 11,152 |
| `three-cones` | 14,413 |
| `tone-curve` | 12,310 |
| `two-kinds-of-warm` | 14,506 |
| `viewing-light` | 17,747 |
| `white-balance` | 16,625 |
| `why-dark` | 12,366 |

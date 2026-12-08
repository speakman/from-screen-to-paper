# Architecture proposal

Use **Astro 7** to generate one static URL per step. As of **8 December 2026**, the stable release is **7.4.14**, published 1 December. Build one bilingual page around one persistent set of controls. Start with the “my print is too dark” journey as the first complete slice. It exercises photography, print simulation, troubleshooting and translation before the team commits to 50–60 steps. [Release](https://github.com/withastro/astro/releases/tag/astro%407.4.14) · [npm stable tag](https://www.npmjs.com/package/astro?activeTab=versions)

## 1. Repository and content

| Path | Responsibility |
|---|---|
| `src/content/steps/<id>.yaml` | One stable ID, module, order, bilingual copy and demo configuration |
| `src/content/{modules,terms,symptoms}/<id>.yaml` | Navigation, glossary definitions and diagnostic routes |
| `src/content.config.ts`, `scripts/check-content.ts` | Collection schemas and cross-collection validation |
| `src/pages/{index,glossary,troubleshooting}.astro`, `src/pages/step/[id].astro` | Entry points and `getStaticPaths()` for every step |
| `src/layouts/Step.astro`, `src/ui/`, `src/i18n/` | Page shell, accessible controls, shared messages and language controller |
| `src/demos/<id>/`, `src/colour/`, `tools/proof/` | Demo implementations, numerical kernels and offline LUT generator |
| `src/assets/photos/`, `public/luts/`, `CREDITS.md` | Tagged, web-sized real photographs, downloadable tables and per-asset provenance |

Use Astro’s YAML collection loader. Author Swedish and English together, field by field. A step might contain `title: {sv: Papprets vitpunkt, en: Paper white}`, `demo: {kind: paper-white, initial: 0.9}`, and paired `lead`, `detail`, `alt` and `messages` fields. Demo kinds declare their required message keys and parameter ranges. Rich text accepts a small term syntax such as `[[white-point|vitpunkt]]`, allowing each language its own inflection and word order. [Astro collections](https://docs.astro.build/en/guides/content-collections/)

Make validation part of the production build. Reject missing, blank or extra locale keys, mismatched placeholders or term IDs, invalid demo inputs, duplicate step positions and unresolved references. Report the file, field and locale. Fluent review owns semantic equivalence. Terms carry paired names, definitions and optional English software labels. A symptom stores an ordered list of `{check: BilingualText, stepId}` entries, so “too dark” can lead to different checks. Generate glossary anchors and step links from IDs.

Render both languages of all prose and labels into the HTML, with one control per value. Default to Swedish. A head script restores the language before paint. The switch updates `html.lang`, visible language spans, document title and accessible names. Store `{lang,lastStepId}` under a project-specific `localStorage` key, tolerating storage denial. A shared URL always opens the requested step. Put **Resume** on the home page.

## 2. Interactive component contract

```ts
type Demo<P, K extends string> = (
  root: HTMLElement, config: Readonly<P>, env: DemoEnv<K>
) => { redraw(): void; dispose(): void }
```

The custom-element host mounts once on connection. `env` supplies `t(key,args)`, locale-aware number formatting, viewport dimensions, reduced-motion preference and an abort signal. Each instance owns its numeric state. Language changes redraw SVG text, canvas labels and the adjacent accessible text result from the same message catalogue. Keep controls, focus, disclosure state and slider values in place. `ResizeObserver` schedules one redraw per frame with capped device-pixel ratio. Reduced motion draws the final state immediately. Disconnection aborts listeners, disconnects observers, cancels frames and releases workers.

`src/ui/` wraps labelled native range inputs with visible values, checkbox toggles and `details/summary` reveals. Give every drag interaction a keyboard and tap equivalent, with generous targets. A term starts as a glossary link and upgrades to a button opening `popover="auto"` when available. Test Escape, outside tap and focus return. Native disclosure and popover suffice here. A modal `dialog` would interrupt reading for a definition. [HTML disclosure](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details) · [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API)

## 3. Colour and mobile rendering

Use small hand-written runtime kernels for transfer functions, matrix multiplication and LUT sampling. Use **Color.js 0.7.1, MIT**, as an independent development oracle. **Culori 4.0.2, MIT**, overlaps that role. This ships **zero third-party colour-library bytes**. Set a 6 KiB gzip budget for our kernels and measure the production chunk in CI. Actual size and handset performance are **unverified**. [Color.js](https://www.npmjs.com/package/colorjs.io?activeTab=versions) · [Culori](https://www.npmjs.com/package/culori?activeTab=versions)

Expose `decode(rgb,space)`, `toXYZD65(linear,space)` and `encodeForDisplay(xyz,target)`. Decode sRGB or Display P3 before adding lights, mixing intensities or scaling exposure. They share a transfer curve and have different primary matrices. Keep signed out-of-range values until output. Flag excursions before explicitly mapping them for display. Use JS doubles for reference calculations, reusable `Float32Array` photo buffers and one final encoding. Apply deterministic sub-code-value dithering to 8-bit photographic gradients, keeping numerical swatches undithered. [CSS Color conversion equations](https://www.w3.org/TR/css-color-4/#color-conversion-code)

Emit sRGB CSS first. Enable P3 swatches with both `CSS.supports("color","color(display-p3 1 0 0)")` and `matchMedia("(color-gamut: p3)")`. For canvas, separately request a P3 2D context, verify `getContextAttributes()?.colorSpace` and test P3 `ImageData` tagging. Fall back per rendering surface. These probes indicate approximate capability; calibration and actual luminance remain unknown. On sRGB, show a gamut boundary, hatched out-of-range regions and numerical coordinates so the learner can identify the missing colours. [Gamut query](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/color-gamut) · [Canvas attributes](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/getContextAttributes) · [ImageData colour space](https://developer.mozilla.org/en-US/docs/Web/API/ImageData/colorSpace)

Start with Canvas 2D. Read each tagged sRGB teaching photo once, process transferable buffers in a worker and discard stale frames. Preview at 480 px on the long edge during dragging, refine on release. Benchmark a midrange phone against 33 ms per preview. Introduce WebGL only if this misses budget after downsampling, retaining the CPU kernel as reference and fallback.

## 4. Print simulation

`tools/proof/bake.c` uses Little CMS offline. Sample a regular **encoded sRGB** cube. First transform into the printer/paper/process profile’s device channels using relative colorimetric intent with black-point compensation. Bake a separate perceptual variant only where supported and pedagogically relevant. Transform those device values back to D50 Lab using absolute colorimetric intent with compensation off. This preserves the profile’s predicted paper white and darkest printable tone. Check both endpoints against direct transforms before publication. [Little CMS proofing guide](https://www.littlecms.com/LittleCMS2.18%20tutorial.pdf#page=25) · [ICC specification](https://www.color.org/specifications/ICC.1-2022-05.pdf)

Store 17³ nodes as three little-endian 16-bit Lab channels, **29,478 bytes** per table. A JSON manifest specifies Lab scaling, axis order, source domain, profile hash, process, intents, generator version and rights. Tetrahedrally interpolate in encoded source coordinates. Compare held-out colours, shadow ramps and saturated edges with direct Little CMS output. Proposed acceptance limits are 95th-percentile ΔE00 ≤1 and maximum ≤3. Try 33³ on failure. Convert interpolated Lab through XYZ D50, then Bradford-adapt to D65 for output.

For room brightness, scale linear XYZ by relative illuminance against a fixed surround. For lamp colour, offer a labelled white-point approximation. Ordinary D50 tristimulus data cannot uniquely predict spectral relighting, metamerism or fluorescent brighteners. A suitable lab profile with verified publication rights is **unverified**. Record permission covering the distributed LUT and any bundled profile separately. Otherwise publish a labelled generic model with explicit paper reflectance, black floor and chroma compression. [ICC spectral estimation](https://www.color.org/resources/spectral/spectral_estimation/) · [Registry rights](https://registry.color.org/profile-registry/profile-registration)

## 5. Verification and deployment

Unit-test encoded sRGB `0.5 → 0.21404114` linear, equal black/white light mixing `→ 0.735357` encoded, P3 primary matrices, D50/D65 adaptation, LUT corners and interpolation of an affine cube. Validate the ΔE00 evaluator against Sharma, Wu and Dalal’s supplementary pairs. [Conversion reference](https://www.w3.org/TR/css-color-4/#color-conversion-code) · [ΔE00 dataset](https://hajim.rochester.edu/ece/sites/gsharma/ciede2000/ciede2000noteCRNA.pdf#page=3)

In `.github/workflows/pages.yml`, run locked installation, content checks, unit tests and static build. Serve `dist/` under `/printing-and-colors/`. Playwright exercises Chromium, Firefox and WebKit for deep links, storage denial, keyboard/touch, language changes mid-adjustment, popovers, reduced motion and resize. Snapshot bilingual layouts and deterministic sRGB output. Check P3 on physical hardware. Set `site` to the Pages origin and `base` to the repository path. Resolve links, workers and LUTs through the build or `BASE_URL`. Deploy the tested artifact on successful `main` builds. [Astro Pages deployment](https://docs.astro.build/en/guides/deploy/github/)

## 6. Parallel delivery

Merge the first complete symptom journey before splitting work. Freeze content schemas, IDs, demo lifecycle, message keys, colour units, LUT format and fixtures. Assign each agent a module with reserved step IDs, its demo directories and colocated tests. Discover entries by glob. One maintainer owns shared schemas, UI and numerical kernels. Interface changes land separately before dependent lessons.

## 7. Ranked risks

| Rank | Risk | Likelihood / impact | Mitigation |
|---|---|---|---|
| 1 | Learner trusts monitor as physical proof | High / high | Show viewing assumptions beside the control and connect the lesson to a test print. |
| 2 | Profile rights or process mismatch | High / high | Verify provenance or ship the generic model. |
| 3 | Convincing but incorrect colour output | Medium / high | Independent vectors, endpoint checks and direct-transform comparisons. |
| 4 | Bilingual drift across modules | Medium / high | Pair fields, validate references and review each lesson in both languages. |
| 5 | Phone interaction lags | Medium / medium | Budget preview latency and test a physical handset early. |

## Curriculum corrections

- **A1/B5.** Three coordinates describe standard-observer colour matches. Three physical primaries span a limited gamut. Screen and print gamuts can cross, and individual patches can visually match under specified conditions.
- **A3.** Teach selective absorption first. Chromogenic lab paper forms dye images; other processes use ink, sometimes with more than four colorants. [Fujifilm paper structure](https://asset.fujifilm.com/www/ca/files/2020-02/0f6dce2af5d305cf5fa6cbe6b0ca6e44/Fujicolor_Crystal_Archive_Supreme.pdf#page=4)
- **B4/C8–9.** “Mostly” is an unverified diagnosis. Compare viewing light, monitor luminance, editing and lab corrections. A histogram measures image values; it cannot measure the room. Distinguish visual adjustment, instrument calibration and profiling.
- **B6.** Higher correlated colour temperature describes bluer near-white illumination. Raising a raw editor’s Kelvin setting generally warms the correction. Teach tint separately. [Adobe white balance](https://helpx.adobe.com/lightroom-classic/desktop/process-and-develop-photos/image-tone-color.html)
- **C10–11.** Distinguish the proof profile from the embedded delivery profile. Follow the specific lab’s export and auto-correction instructions. [WhiteWall workflow](https://service.whitewall.com/hc/en-us/articles/213813645-Does-WhiteWall-offer-ICC-color-profiles)
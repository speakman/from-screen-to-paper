# Technical fact sheet (checked 2026-12-08)

Every fact below was checked on 2026-12-08 unless it is marked otherwise. The verification methods are:

- **npm registry**: `npm view` (versions, dates, licences, engines).
- **package source**: `npm pack` of the published package, then reading the shipped code. Nothing was installed.
- **BCD**: `@mdn/browser-compat-data` 8.1.12 (modified 2026-12-03), read from its `data.json`.
- **web-features**: `web-features` 3.49.0, which gives Baseline status.
- **doc fetch**: the official page was fetched and read today.

Browser versions current today, according to BCD: Chrome 158 (Chrome 159 ships 2026-12-08), Firefox 161 (Firefox 162 ships 2026-12-08), Safari and iOS Safari 27.2 (released 2026-10-26).

## 1. Astro

- **Current stable: astro 7.4.14**, published 2026-12-01. 7.0.0 was published 2026-06-22, which is also the date of the blog post. 6.0.0 came out 2026-03-10. Licence MIT. Source: https://www.npmjs.com/package/astro and https://astro.build/blog/astro-7/. Verified: npm registry and doc fetch.
- **Node: `>=22.23.4`.** Odd-numbered versions such as v23 are not supported. `engines.node` in 7.4.14 says `>=22.23.4`, and the docs say "v22.23.4 or higher … Odd-numbered versions like v23 are not supported". The floor rose during 7.x; third-party articles still say "22.12". withastro/action builds with Node 24 by default. Source: https://docs.astro.build/en/install-and-setup/. Verified: npm registry and doc fetch.
- **What Astro 7 changed** (blog and upgrade guide):
  - Vite 8 with Rolldown.
  - A Rust `.astro` compiler. Unclosed tags are now an error, and invalid HTML is no longer auto-corrected.
  - The Rust Markdown processor "Sätteri" is the default. remark/rehype plugins need `@astrojs/markdown-remark` plus `unified()`.
  - `compressHTML` now defaults to `'jsx'`, so whitespace between inline elements can disappear. Set `compressHTML: true` to get the old behaviour.
  - `astro:transitions` internals were removed.
  - `src/fetch.ts` is now a reserved filename.
  - Zod 4: astro depends on `zod ^4.6.7`.

  Source: https://docs.astro.build/en/guides/upgrade-to/v7/. Verified: doc fetch and npm registry (dependencies).
- **Content collections API:**
  - Config lives in `src/content.config.ts`.
  - `defineCollection({ loader, schema })` from `astro:content`. Loaders come from `astro/loaders`: `glob({ base, pattern })` for many files and `file(path, { parser? })` for one file. `z` comes from `astro/zod`, with Zod 4 features.
  - Content can live anywhere, because `glob`'s `base` decides where. It does not have to sit in `src/content/`.
  - `glob` reads md, mdx, markdoc, json, yaml and toml, one entry per file. The id is the filename, or a `slug` field if one is set.
  - `file()` reads a single JSON or YAML file that holds an array of objects with `id`, or an object keyed by id. TOML uses one top-level table per entry. CSV needs a custom `parser`.
  - Querying uses `getCollection(name, filter?)`, whose order is non-deterministic so you must sort, plus `getEntry` and `render(entry)`. `reference()` links collections to each other.
  - Live collections (`src/live.config.ts`) need SSR, so they do not apply to this static site.

  Source: https://docs.astro.build/en/guides/content-collections/. Verified: doc fetch.
- **GitHub Pages deployment:**
  - The workflow uses `withastro/action@v6` (latest tag v6.1.4, released 2026-10-23) and `actions/deploy-pages@v5` (latest v5.0.1, released 2026-09-01). The docs example also uses `actions/checkout@v7`.
  - It needs the permissions `pages: write` and `id-token: write`.
  - Commit the lockfile, because the action detects the package manager from it.

  Sources: https://docs.astro.build/en/guides/deploy/github/ and https://github.com/withastro/action. Verified: doc fetch and `gh api` (release tags).
- **Config for a project site:** `site: 'https://USER.github.io'`, `base: '/REPO'`. The docs warn that "all of your internal page links must be prefixed with your `base` value". Build links from `import.meta.env.BASE_URL`. Source: https://docs.astro.build/en/guides/deploy/github/. Verified: doc fetch.
- **Trailing slashes and base:**
  - `trailingSlash` defaults to `'ignore'`, and `build.format` defaults to `'directory'`, so each page is written as `/step/index.html`.
  - Whether `BASE_URL` ends in a slash depends on `trailingSlash`, not on how you wrote `base`. With `'always'` it always ends in `/`; with `'never'` it never does.
  - For prerendered pages, the host decides redirects. GitHub Pages 301-redirects `/REPO/step` to `/REPO/step/`. That redirect was not tested in this session.
  - Recommendation: `trailingSlash: 'always'` and write every internal link with a trailing slash.
  - `public/` assets and raw `<img src>` are not processed and not rebased. Prefix them with `BASE_URL` by hand.

  Source: https://docs.astro.build/en/reference/configuration-reference/. Verified: doc fetch. The GitHub Pages redirect itself is **unverified** (high confidence).
- **Client `<script>` in `.astro`:** A script is processed if its only attribute is `src`, or it has none:
  - It is TypeScript, imports are bundled, and it is emitted as `type="module"`.
  - It is included **once per page**, however many times the component is used. Small scripts are inlined.
  - `is:inline`, or any other attribute, turns processing off, and the script is then duplicated for each instance.

  Source: https://docs.astro.build/en/guides/client-side-scripts/. Verified: doc fetch.
- **Custom elements are the recommended framework-free pattern.** The docs say "using a custom element is recommended" for interactive components "without needing a UI framework library". Source: same page. Verified: doc fetch.
- **Image pipeline (astro:assets with sharp) and ICC: this matters for the example photos.**
  - sharp is an **optionalDependency** of astro (`^0.35.4`). The current sharp version is 0.35.6.
  - Astro 7.4.14's sharp service (`dist/assets/services/sharp.js`) runs: `rotate()` (EXIF orientation), then resize, then an encoder. **It never calls `keepIccProfile`, `withIccProfile`, `withMetadata` or `keepMetadata`.**
  - The default output format is **webp** (`DEFAULT_OUTPUT_FORMAT = "webp"`). The quality presets are low 25, mid 50, high 80 and max 100. When no quality is given, sharp's encoder default applies.
  - sharp's documented default: "convert to the device-independent sRGB colour space and strip all metadata, including the removal of any ICC profile".
  - **Result:** a P3- or Adobe RGB-tagged source is converted to sRGB (the gamut is clipped), and the output is **untagged** webp. An sRGB source stays sRGB but loses its tag. Browsers treat untagged as sRGB, except Firefox on Windows and Linux (see section 2).
  - The image service config in Astro exposes only `limitInputPixels`, `kernel` and per-format encoder options. It has **no ICC option**.
  - To get tagged output, choose one of these:
    - (a) Prepare the files offline (sRGB, ICC embedded) and serve them from `public/` with plain `<img>`. They are copied byte-for-byte.
    - (b) Write a custom image service that calls `.withIccProfile('srgb')`, or `'p3'` for wide-gamut demonstrations.
    - (c) Use `<Image format="…">`. It still strips the profile.

  Sources: https://sharp.pixelplumbing.com/api-output, https://docs.astro.build/en/guides/images/, and https://docs.astro.build/en/reference/configuration-reference/. Verified: package source of astro 7.4.14 and doc fetch.
- **i18n routing:** The keys are `locales`, `defaultLocale`, `routing` and `fallback`. `prefixDefaultLocale` defaults to false. The docs say nothing about rendering both languages on one page. The brief's SV and EN text, both rendered into the page and switched client-side, is a pattern of our own; Astro's i18n routing is optional for it. Source: https://docs.astro.build/en/guides/internationalization/. Verified: doc fetch.

## 2. Wide colour gamut on the web

Versions show when each feature arrived (Chrome / Firefox / Safari). Android Chrome matches desktop Chrome and iOS Safari matches Safari unless stated.

- **CSS `color()` including `display-p3`:** Chrome 111, Firefox 113, Safari 15. Baseline widely available since 2025-11-09. Source: https://developer.mozilla.org/docs/Web/CSS/color_value/color. Verified: BCD and web-features. Out-of-gamut values are mapped or clamped to the display. Chrome's docs do not say which method; DevTools flags clipped values. Source: https://developer.chrome.com/docs/css-ui/migrate-hd-color. Verified: doc fetch.
- **`@media (color-gamut: p3)`:** Chrome 58, Firefox 110, Safari 10. Baseline widely available (2025-08-14). Chrome deliberately exposes only the gamut bucket (srgb, p3 or rec2020), "not the exact gamut". Verified: BCD, web-features and doc fetch.
- **`@media (dynamic-range: high)`:** Chrome 98, Firefox 100, Safari 13.1 (iOS 13.4). Baseline widely available. `video-dynamic-range` needs a flag in Chrome and does not exist in Safari. `dynamic-range-limit` exists in Chrome 136+ and Safari 26, but not Firefox. Verified: BCD and web-features.
- **Canvas 2D `getContext('2d', { colorSpace: 'display-p3' })` and `ImageData.colorSpace`:** Chrome 92 and Safari 15.2. **Firefox: behind a flag only** (`gfx.canvas.colorspace.enabled`, from Firefox 160, partial: "Colors aren't converted between color spaces when drawing or when reading pixels with getImageData()"). It is **not Baseline**. A P3 canvas falls back to sRGB in Firefox, so read `ctx.getContextAttributes().colorSpace` to find out what you actually got. Verified: BCD and web-features.
- **WebGL and WebGL2 `drawingBufferColorSpace`:** Chrome 104, Firefox 132, Safari 16.4. Baseline newly available since 2024-10-29. **`unpackColorSpace`:** Chrome 104, Firefox 132, **Safari: no**. Verified: BCD and web-features.
- **How each browser colour-manages content:**
  - **Chrome and Edge:** treat untagged images and CSS colours as sRGB, and colour-manage tagged images. Verified by source: https://developer.chrome.com/docs/css-ui/migrate-hd-color (CSS spaces). The claim about untagged images is **unverified** (high confidence).
  - **Safari:** colour-manages everything and treats untagged content as sRGB. **Unverified** (high confidence); this has been WebKit's behaviour since 2016, https://webkit.org/blog/10042/.
  - **Firefox** (main branch source, `modules/libpref/init/StaticPrefList.yaml`):
    - `gfx.color_management.mode = 2`, which means "Tagged Images Only".
    - `gfx.color_management.native_srgb` is true on macOS only.
    - **Result:** on macOS, the OS converts the sRGB-tagged window, so untagged images and CSS colours render correctly. **On Windows and Linux, untagged images and CSS colours are sent to the display unconverted, so they look oversaturated on wide-gamut monitors. Tagged images are correct.**
    - The patch to make mode 1 the default (Bugzilla 1834978) is still open and in review.

    Sources: https://github.com/mozilla-firefox/firefox/blob/main/modules/libpref/init/StaticPrefList.yaml and https://bugzilla.mozilla.org/show_bug.cgi?id=1834978. Verified: read the source with `gh api`, and doc fetch of the bug.
  - Consequence for this site: **embed an sRGB profile in every example photo.** That makes Firefox on Windows match CSS-drawn swatches less well, but match reality better.
- **Firefox and P3 CSS on macOS:** because `native_srgb` makes the compositor sRGB, P3 CSS colours are probably clipped to sRGB in Firefox even on P3 screens. **Unverified** (medium confidence). Sources: https://bugzilla.mozilla.org/show_bug.cgi?id=1686431 and https://zidhuss.tech/posts/p3-firefox-mac/.
- **Android:** Chrome supports `color-gamut: p3` and `color(display-p3)` in its feature tables. Whether P3 is actually shown depends on the device and OS. **Unverified.**
- **No web API reads the display's brightness, white point or ICC profile.** `Screen` has only geometry plus `colorDepth`/`pixelDepth`. `ScreenDetailed` (Window Management API, Chromium only, needs a permission) adds `label`, `isInternal`, `isPrimary` and `devicePixelRatio`, with no colour data. HDR headroom on `ScreenDetailed` is only a proposal or behind a flag (public-colorweb thread, July and November 2025). Sources: https://lists.w3.org/Archives/Public/public-colorweb/2025Jul/0001.html and https://developer.chrome.com/docs/css-ui/migrate-hd-color. Verified: BCD member lists and doc fetch. The only signals available are the media queries `color-gamut`, `dynamic-range`, `prefers-color-scheme` and `prefers-contrast`.

## 3. Colour libraries

- **colorjs.io 0.7.1** (2026-07-24; 0.7.0 came 2026-07-11). Still pre-1.0. Verified: npm registry and package source.
  - Licence MIT. ESM (`"type":"module"`), with a procedural, tree-shakeable entry point `colorjs.io/fn`. `sideEffects` lists only `src/index.js`, `spaces/index.js`, `CATs.js` and `space-accessors.js`.
  - Minified full bundle: ~79 kB, **~31 kB gzipped**. The `fn` entry is ~30 kB gzipped before tree-shaking, and tree-shaking cuts it a lot.
  - Colour spaces: sRGB, `p3`, `a98rgb` (Adobe RGB), `prophoto`, XYZ D50 and D65, `xyz-abs-d65`, Lab (D50) and `lab-d65`, OKLab and OKLCh, Rec.2020/2100, CAM16, HCT, ICtCp and Jzazbz.
  - Chromatic adaptation: Bradford D50 to D65 is built in. Importing `CATs.js` adds **Bradford, CAT02, CAT16 and von Kries** between any white points, including A, C, D55, D75, E and F2/F7/F11. You can register your own whites.
  - Gamut mapping: `toGamut` with the methods `css` (the CSS Color 4 algorithm), `raytrace`, `clip`, or a chroma reduction in a chosen space.
  - ΔE: **2000**, 76, CMC, OK, ITP, Jz and HCT.
  - Chromaticity: `xy()` and `uv()`.
  - **No CCT-to-chromaticity conversion, no Planckian or daylight locus, no CMFs or spectral data.**

  Source: https://colorjs.io / https://www.npmjs.com/package/colorjs.io.
- **culori 4.0.2** (2025-06-27, no release since). Verified: npm registry and package source.
  - Licence MIT. ESM, tree-shakeable via `culori/fn`, with `sideEffects` listed.
  - `bundled/culori.min.mjs` is 64 kB, **~23.5 kB gzipped**.
  - Colour spaces: sRGB, linear RGB, p3, a98, prophoto, rec2020, xyz50, xyz65, Lab (D50), lab65, OKLab, OKLCh and okhsl, among others.
  - Chromatic adaptation: **only a fixed Bradford D65↔D50 matrix.** There is no general CAT and no CAT16.
  - Gamut handling: `toGamut` (CSS Color 4 style), `clampChroma` and `clampGamut`.
  - ΔE: `differenceCiede2000`, among others.
  - **No CCT, locus, CMF or spectral data.**

  Source: https://culori.js.org.
- **Alternatives:**
  - **@texel/color 1.1.11** (MIT, ~3.5 kB minified when tree-shaken): fast sRGB, P3, A98, ProPhoto, Rec2020, XYZ and OKLab conversion plus OKLCh gamut mapping. It has no Lab, no ΔE2000 and no CAT. Source: https://github.com/texel-org/color. Verified: npm registry and doc fetch.
  - **spectral.js 3.0.0** (MIT) does Kubelka–Munk paint mixing. That is pigment mixing, not colorimetry, so it is optional for the subtractive module.
  - No JavaScript library covers CCT plus CMF/spectral colorimetry.
  - **Recommendation:** colorjs.io (because it has CATs and ΔE2000), plus a small, tested module of our own:
    - the CIE daylight locus (CIE 15 closed-form polynomial, 4000–25000 K);
    - the Planckian locus by integrating Planck's law against tabulated CMFs, or by a published approximation;
    - CMF tables generated offline.
- **CIE CMF data:** "CIE 1931 colour-matching functions, 2° observer", 1 nm steps, `CIE_xyz_1931_2deg.csv`, DOI 10.25039/CIE.DS.xvudnb9b. Source: https://cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer. Verified: doc fetch. The **licence was not stated** on the page; I recall CC BY-SA 4.0, but that is **unverified**. Check it before committing the data.

## 4. Native interface building blocks

- **`popover` attribute:** Chrome 114 (web-features says 116 for full support), Firefox 125, Safari 17. The `HTMLElement.popover` property on iOS came only in 18.3. Baseline newly available since 2025-01-27. **Safe to rely on.** Verified: BCD and web-features. Related: invoker commands (`command`/`commandfor`) are Baseline newly available since 2025-12-12 (Chrome 135, Firefox 144, Safari 26.2). Verified: web-features.
- **CSS anchor positioning:** `anchor-name`, `position-area` and `position-try-fallbacks` are in Chrome 125–129, Firefox 147 and Safari 26. Fully spec-conformant `position-anchor` arrived only in Chrome 151, Firefox 151 and Safari 27. web-features 3.49 still lists the feature as **not Baseline**. **Use as an enhancement only**, with a fallback position for the popover (for example a centred or bottom sheet). Verified: BCD and web-features.
- **`<details>`/`<summary>` and `<dialog>`:**
  - Both are Baseline widely available, `<dialog>` since 2024-09-14.
  - `<details name>` (exclusive accordion) is Baseline newly available since 2024-09-03.
  - `dialog closedby` (light dismiss) is Chrome 134 and Firefox 141, with **Safari only in 27.3**, which is not yet released. It is not Baseline, so do not rely on it.
  - `interpolate-size` (animating `<details>` height) works only in Chromium.

  Verified: BCD and web-features.
- **`input type=range`:**
  - Styling needs vendor pseudo-elements: `::-webkit-slider-thumb`/`-runnable-track` for Chromium and WebKit, and `::-moz-range-thumb`/`-track` for Firefox. There is no standard pseudo-element yet.
  - `accent-color` works in Chrome 93, Firefox 92 and Safari 26.2 (partial on Chrome Android), and is not Baseline.

  Verified: BCD and web-features. Touch behaviour: on iOS a range input is dragged by its thumb, and tapping the track does not jump. **Unverified** (medium confidence). For precise touch, a custom Pointer Events slider with `touch-action` is the robust option.
- **Pointer Events:** Baseline widely available since 2023-01-28. **`touch-action`** is also widely available. Verified: web-features.
- **`prefers-reduced-motion`:** Baseline widely available since 2022-07-15. Verified: web-features.
- **Cross-document View Transitions (`@view-transition`):** Chrome 126 and Safari 18.2. **Firefox 162 is listed and releases today (2026-12-08)**, but web-features 3.49 still says not Baseline. Same-document view transitions are Baseline newly available since 2025-10-14. **This is a safe progressive enhancement**: browsers without it simply navigate normally. Verified: BCD and web-features.

## 5. Testing and CI

- **Vitest 5.1.2** (2026-11-25). 5.0.0 came out 2026-09-03. Node `^22.12 || ^24 || >=26`. Licence MIT. Verified: npm registry.
- **@playwright/test 1.65.2** (2026-12-01). Node >=20, licence Apache-2.0. It bundles Chromium 159.0.8154.6, Firefox 159.0 and WebKit 27.2. Verified: npm registry and package source (`browsers.json`).
- **Playwright CI docs:**
  - The GitHub Actions example uses `actions/checkout@v6`, `setup-node@v6` (with `lts/*`), `npx playwright install --with-deps` and `upload-artifact@v5`.
  - It recommends `workers: 1` in CI.
  - The Docker image in the docs is `mcr.microsoft.com/playwright:v1.64.1-noble`. The docs lag one minor version behind.

  Source: https://playwright.dev/docs/ci. Verified: doc fetch.
- **Screenshot comparison:**
  - Baseline file names carry the browser and platform (`-chromium-linux.png`).
  - The docs say rendering varies with "host OS, version, settings, hardware, power source", including headless mode. Comparison uses pixelmatch, with `threshold` defaulting to 0.2, and with `maxDiffPixels`.
  - **Generate baselines on CI (Linux) or in the Playwright Docker image, never on a Mac.**

  Source: https://playwright.dev/docs/test-snapshots. Verified: doc fetch.
- **Reading canvas pixels:** use `page.evaluate(() => ctx.getImageData(...))`. Under test this is deterministic and independent of the display. **Unverified** by a run here (high confidence). For P3 canvases, pass `getImageData(x, y, w, h, { colorSpace: 'display-p3' })` in Chromium and WebKit.
- **Colour profile in headless runs:** Playwright starts Chromium with **`--force-color-profile=srgb`** (in the `playwright-core` 1.65.2 `coreBundle.js` default switches). Screenshots are therefore sRGB, and `color-gamut: p3` does not match by default. Verified: package source.
  - `page.emulateMedia` supports only `media`, `colorScheme`, `reducedMotion`, `forcedColors` and `contrast`. It has **no colorGamut or dynamicRange**. Source: https://playwright.dev/docs/api/class-page#page-emulate-media. Verified: doc fetch.
  - To test the P3 branch, emulate `color-gamut` through CDP with `Emulation.setEmulatedMedia({ features: [{ name: 'color-gamut', value: 'p3' }] })`, in Chromium only. DevTools offers this emulation in its Rendering panel (https://developer.chrome.com/docs/devtools/rendering/emulate-css). The exact CDP call is **unverified** (medium confidence).
  - P3 colours in screenshots are clipped to sRGB, so test the colour maths by numbers, not by screenshot.
  - Headless WebGL on GitHub runners uses software rendering. **Unverified.**

## 6. Fonts

- **Atkinson Hyperlegible Next**: OFL-1.1, variable, `@fontsource-variable/atkinson-hyperlegible-next` 5.3.1. Designed for legibility, which suits a beginner audience. Includes å, ä and ö (unverified for the full Swedish set; high confidence). Verified: npm registry for the licence.
- **Inter**: OFL-1.1, variable, `@fontsource-variable/inter` 5.3.1. A neutral UI face with tabular figures, which suits numeric readouts. Verified: npm registry.
- **System font stack** (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`): zero bytes and native feel. Rendering and metrics differ per OS, which makes Playwright screenshot baselines OS-dependent anyway. No licence questions.
- Astro also has a built-in Fonts API. Its status in 7.x was **not checked**.

## Changed recently or contrary to common assumptions

- **Astro is at 7.x** (7.0 came 2026-06-22), not 4 or 5. It needs Node ≥22.23.4. Astro 7 brings a Rust compiler (unclosed tags now error), Sätteri Markdown, `compressHTML: 'jsx'` and Zod 4. Content collections use loaders in `src/content.config.ts`.
- **Astro's image pipeline strips ICC profiles and converts to sRGB.** It outputs untagged webp, and there is no config switch to change that. Tagged photos must go through `public/` or a custom image service.
- **Firefox still defaults to colour-managing tagged images only** (`mode = 2`). On Windows and Linux, untagged images and CSS colours are not converted and look oversaturated on wide-gamut monitors. macOS is fine because of `native_srgb`.
- **A Display P3 canvas does not work in Firefox** (behind a flag since Firefox 160) and is not Baseline. WebGL `unpackColorSpace` is missing in Safari.
- **No API exposes display brightness, white point or profile.** Only coarse media queries exist.
- **Anchor positioning works in all three engines but is not yet Baseline**, because its conformant `position-anchor` arrived in Chrome and Firefox 151 and Safari 27. `dialog closedby` is missing in released Safari.
- **Cross-document View Transitions reach Firefox in 162**, released today.
- **Playwright's Chromium forces an sRGB colour profile** and cannot emulate `color-gamut` through its API. Testing P3 needs CDP, or numeric tests.
- **colorjs.io and culori both lack CCT and spectral data.** culori lacks general chromatic adaptation. colorjs.io is still pre-1.0 (0.7.x), so pin the version.

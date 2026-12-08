# Colour Management for Print: Expert Fact Sheet, Curriculum Critique & Swedish Terminology

Reviewed input: [tasks/brief.md](tasks/brief.md). All claims below reflect current standards and photographic print practice; items not directly verifiable from a primary specification are marked `unverified`.

---

## A. Fact Sheet

### 1. Display Luminance, White Point & Out-of-the-Box Brightness
* **Recommended editing targets:** **80–120 cd/m² (nits)** (sweet spot **90–100 cd/m²** in a dim room; up to **120 cd/m²** in a moderately lit room) and **gamma 2.2** ([Image Science](https://www.imagescience.com.au), [X-Rite](https://www.xrite.com)).
* **White point:** **D65 (6500 K)** is the practical standard for hybrid print/web workflows in normal rooms (and pairs well with optical brighteners in modern papers); **D50 (5000 K)** is used when matching a strict ISO 3664 viewing booth ([X-Rite](https://www.xrite.com), [Cambridge in Colour](https://www.cambridgeincolour.com/tutorials/color-management.htm)).
* **Why prints look too dark:** Displays emit backlight; paper only reflects ambient light. On a bright screen, shadows look open and detailed, so the editor lowers exposure; once printed and viewed under indoor light, midtones and shadows collapse ([Cambridge in Colour](https://www.cambridgeincolour.com/tutorials/color-management.htm)).
* **Typical out-of-the-box brightness:** Consumer desktop monitors **250–350 nits** (creator displays up to **600 nits**, e.g. Apple Studio Display); laptops/MacBook Pro **400–600 nits** indoor SDR (up to **1,000 nits** outdoor SDR / **1,600+ nits** HDR peak); smartphones **800–1,000 nits** indoor manual max, **2,000–3,000+ nits** outdoor peak ([Apple](https://www.apple.com)).
* **Confidence:** High.

### 2. Print Viewing Conditions (ISO 3664) & Room Light
* **Standard:** **ISO 3664:2009** specifies **CIE Illuminant D50 (~5000 K)**, **CRI ≥ 90** ($R_i \ge 80$), controlled UV content to excite optical brightening agents (OBAs) consistently, and a neutral matte grey surround (<60% reflectance) ([ISO](https://www.iso.org), [GTI](https://www.gtilite.com), [JUST Normlicht](https://www.just-normlicht.com)).
  * **P1** (critical side-by-side comparison): **~2000 lux** (exact tolerance `unverified` directly from ISO text).
  * **P2** (practical appraisal): **500 lux** (exact tolerance `unverified` directly from ISO text; cited inconsistently across secondary guides).
* **Practical home equivalent:** Indirect window daylight (out of direct sun), a high-CRI (≥95) 5000 K LED lamp giving ~500 lux against neutral surroundings, or judging the print in the actual room where it will hang.
* **Effect of room light colour:** Paper reflects only wavelengths present in the room light. Warm 2700 K domestic LEDs make prints look noticeably warmer/yellower and mute blues; low-CRI bulbs skew skin tones; differing UV levels shift OBA-brightened papers (metamerism) ([JUST Normlicht](https://www.just-normlicht.com)).
* **Confidence:** High (P1/P2 lux tolerances: Medium).

### 3. Contrast Range: Photo Paper vs. Displays
* **Displays (emissive):** IPS LCD typically **1,000:1–2,000:1** (~0.1–0.2 nit black); OLED effectively **∞:1** (~0 nit black).
* **Photo paper (reflective; $\text{Dmax} = -\log_{10}(R_{\min})$):**
  * **Glossy:** Dmax **2.0–2.5+**, contrast ratio **~200:1–400:1**.
  * **Lustre / semi-gloss:** Dmax **1.9–2.3**, contrast ratio **~150:1–300:1**.
  * **Matte / cotton rag:** Dmax **1.5–1.7** (rarely >1.8; black $L^* \approx 14\text{–}20$ vs. $<8$ on glossy), contrast ratio **~50:1–150:1** ([Imatest](https://www.imatest.com)).
* **Practical implication:** Even top glossy prints offer a fraction of a display's contrast; matte paper lifts the black floor visibly due to surface light scattering.
* **Confidence:** High.

### 4. Photo Lab File Expectations & Print Technologies
* **Colour space & format:** **sRGB (sRGB IEC61966-2.1)** JPEG (8-bit) is the universal safe default; professional labs also accept **Adobe RGB (1998)** and TIFF on colour-managed workflows (e.g., [Crimson](https://crimson.se/), [Bay Photo](https://www.bayphoto.com/), [WhiteWall](https://www.whitewall.com/)).
* **Embedded profiles:** Pro labs read and honour embedded working-space profiles and require them to be embedded; budget consumer workflows may ignore profiles and assume sRGB ([WhiteWall](https://www.whitewall.com/), [Crimson](https://crimson.se/)).
* **Lab ICC profiles:** Many pro/semi-pro labs publish paper-specific ICC profiles (e.g., [Crimson](https://crimson.se/), [Saal Digital](https://www.saal-digital.eu/), [WhiteWall](https://www.whitewall.com/), [Bay Photo](https://www.bayphoto.com/)) strictly for **soft proofing** — users should **not** convert/embed the printer profile into the upload file unless a lab explicitly specifies it ([Saal Digital](https://www.saal-digital.eu/), [Bay Photo](https://www.bayphoto.com/)).
* **Auto-correction:** Often enabled by default on consumer tiers (boosting brightness/contrast/skin tones); colour-managed users must explicitly turn it off (e.g., [Crimson](https://crimson.se/), [Saal Digital](https://www.saal-digital.eu/)).
* **Technologies:**
  * **Silver-halide C-type (chromogenic):** RGB laser/LED exposes light-sensitive RC photo paper, developed chemically (RA-4). Continuous tone (no ink dots), classic gloss/lustre/metallic finishes, typically **30–60 yr** display stability ([Metro Imaging](https://www.metroimaging.co.uk)).
  * **Pigment inkjet (giclée):** Multi-ink wide-format printers spray archival pigments onto cotton rag, baryta, matte, or gloss papers. Wider gamut, tactile fine-art substrates, **100–200+ yr** archival ratings ([Metro Imaging](https://www.metroimaging.co.uk)).
* **Confidence:** High.

### 5. Soft Proofing, Gamut Warning & Rendering Intents
* **Lightroom Classic** ([Adobe EN](https://helpx.adobe.com/lightroom-classic/), [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html)): In **Develop** (`Framkalla`), enable toolbar checkbox **Soft Proofing** (`S`) / SV: **Korrektur på skärmen**. Gamut warnings sit at the upper corners of the Histogram: right icon = destination/paper gamut (`Shift+S`), SV: **Varning gällande målfilens färgomfång**; left = monitor gamut.
* **Photoshop** ([Adobe EN](https://helpx.adobe.com/photoshop/using/proofing-colors.html), [Adobe SE](https://helpx.adobe.com/se/photoshop/using/proofing-colors.html)): `View > Proof Setup > Custom...` (SV: `Visa > Korrekturinställning > Anpassa...`); toggle `View > Proof Colors` (`Cmd/Ctrl+Y`, SV: `Visa > Korrekturfärger` / `Provtrycksfärger` — both labels appear in Adobe SE help); gamut warning `View > Gamut Warning` (`Shift+Cmd/Ctrl+Y`, SV: `Visa > Färgomfångsvarning`).
* **Capture One** ([Capture One Support](https://support.captureone.com)): No Swedish UI. `View > Proof Profile` (plus `View > Recipe Proofing` for export scaling/sharpening). **No built-in gamut warning overlay** — users inspect visually.
* **Affinity Photo** ([Affinity Help](https://affinity.help/photo/en-US.lproj/pages/Adjustments/adjustment_softProof.html), [Serif](https://www.serif.com)): No Swedish UI. Non-destructive layer via `Layer > New Adjustment Layer > Soft Proof Adjustment`; enable **Gamut check** inside the dialog (must be hidden/disabled before export).
* **Rendering intents for beginners:** When a colour cannot be printed, **Relative Colorimetric** keeps all printable colours unchanged and clips out-of-gamut colours to the nearest printable edge (best default, with Black Point Compensation on); **Perceptual** gently compresses the entire range inward to preserve smooth transitions at the cost of slight overall desaturation (useful for heavily saturated out-of-gamut scenes) ([Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html), [Cambridge in Colour](https://www.cambridgeincolour.com/tutorials/color-management.htm)). *(Saturation and Absolute Colorimetric are rarely needed for photo prints.)*
* **Confidence:** High (Photoshop SE `Korrekturfärger` vs. `Provtrycksfärger` current build string: Medium).

### 6. Colour Temperature, White Balance & Display Shift Features
* **Kelvin scale:** Physical black-body temperature — lower K is orange/yellow (candle ~1800–2000 K, warm bulb ~2700–3200 K); higher K is blue (daylight ~5000–5600 K, overcast/shade ~6500–8000+ K). **D50** (~5000 K) anchors print evaluation; **D65** (~6500 K) anchors sRGB/monitors ([Kelvin Visualizer](https://kelvinvisualizer.com/), [Cambridge in Colour](https://www.cambridgeincolour.com/tutorials/color-management.htm)).
* **Two "warm/cool" meanings:** (1) *Light colour:* warm = low Kelvin (yellow/orange), cool = high Kelvin (blue) — opposite to physical temperature. (2) *Single-colour hue direction:* a warm red leans toward orange; a cool red leans toward blue/magenta.
* **Display features to turn off for print editing:** Apple **True Tone** (shifts white point to room light), **Night Shift** & Windows **Night light** (strip blue light, causing editors to over-cool images), **Auto-brightness** (drifts luminance), and **HDR modes** (Windows HDR / Lightroom HDR add stops of emissive highlight headroom above SDR white that paper cannot reproduce; prepare prints in SDR / via an SDR virtual copy) ([Apple Support HT212715](https://support.apple.com/HT212715), [Microsoft](https://www.microsoft.com), [Adobe](https://helpx.adobe.com/lightroom-classic/)).
* **Confidence:** High.

### 7. Calibration: With vs. Without a Colorimeter
* **With a colorimeter** (e.g., Calibrite, Datacolor Spyder): Objectively measures luminance, white point, gamma, and primaries, generating an ICC display profile (or hardware LUT) immune to eye adaptation — essential for reliable soft proofing ([Datacolor](https://www.datacolor.com)).
* **Without a colorimeter:** Eyeball colour calibration fails because human **chromatic adaptation** constantly normalizes whatever cast is on screen. Realistically, a beginner can still eliminate ~80% of print surprises (`unverified` exact share — practical rule of thumb) by: disabling adaptive/night/HDR display modes, lowering screen brightness until white roughly matches a blank sheet of paper beside the screen, verifying shadow/highlight separation on test patterns ([Lagom LCD Test](https://www.lagom.nl/lcd-test/)), reading histograms, and ordering a small test print.
* **Confidence:** High.

### 8. Histogram & Clipping Warnings
* **Screen-independent measurement:** Histograms and clipping warnings compute directly from image pixel values in the working space (0 = pure black on left; 255 in 8-bit = pure white on right), unaffected by monitor brightness or colour cast ([Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html)).
* **Clipping overlays** (e.g., `J` in Lightroom Classic: blue = crushed shadows, red = blown highlights) reveal lost detail even on miscalibrated displays; per-channel RGB histograms also catch single-channel saturation clipping. Under soft proofing, the histogram updates to show clipping introduced by the target paper profile ([Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html)).
* **Confidence:** High.

---

## B. Curriculum Critique of [tasks/brief.md](tasks/brief.md)

### Factual Errors & Misleading Simplifications
1. **Step 1 ("why three primaries are enough"):** Factually imprecise. Human trichromacy (three cone types) explains why *three numbers* encode perceived colour, **not** that three physical primaries can reproduce every visible colour — any three real primaries form a triangle missing deep spectral greens/cyans. Rephrase to *"why three channels describe colour (and their limits)"*.
2. **Step 3 ("The paper – colour from ink (subtractive, CMYK)"):** Conflates *subtractive light absorption* with *CMYK ink*. Most lab photo prints are silver-halide C-type (CMY dyes formed chemically by RGB lasers, no ink and no K), while pigment inkjets use 8–12 inks and still take RGB files. Framing paper as "CMYK" strongly triggers the beginner mistake of converting photos to CMYK before uploading. Teach **subtractive absorption** (dyes/pigments absorb light; paper reflects the rest) and note CMYK briefly as one printing model, not the lab delivery format.
3. **Step 5 ("and vice versa"):** True mainly when comparing wide-gamut pigment inkjets against *sRGB* (deep cyans/yellows), not against modern P3/OLED displays; also ensure gamut is shown as luminance-dependent (3D volume), not just a flat 2D triangle.

### Omissions
* **Adaptive display features (True Tone, Night Shift, Night light, auto-brightness, HDR):** Missing from Step 8; today these ruin more home edits than panel inaccuracy.
* **Paper finishes, OBAs & metamerism:** Glossy vs. lustre vs. matte drastically change black depth (Dmax) and viewing-light sensitivity; belongs in Step 4 or Step 10.
* **Rendering intents (Perceptual vs. Relative Colorimetric):** Needed to connect Step 5 (Gamut) to Step 10 (Soft proofing).
* **The "never embed the printer ICC profile" trap:** Essential safeguard in Step 10–11.
* **Resolution / pixel count vs. viewing distance:** Crucial at ordering time (Step 11), currently absent.
* **Chromatic adaptation & UI surround:** Explains *why* eyeball calibration fails and why bright white software borders skew shadow judgment.

### Order of Topics
* **Theory-heavy start:** Putting three physics lessons (Steps 1–3) before *"why is my print dark?"* (Step 4) risks losing impatient beginners who enter from the start. Keep Steps 1–3 ultra-short, or hook learners in Step 1 with the emissive-vs-reflective gap.
* **Step 6 (White light) interrupts Gamut (5) and Colour spaces (7):** Gamut and colour spaces/profiles belong together. Move **White light & viewing light** immediately after **Brightness & contrast** (Steps 4 → 5, since room light drives both brightness and colour cast), followed by **Gamut → Colour spaces & profiles**.
* **Step 9 (Histogram & clipping) before or paired with Step 8 (Trust your screen):** Uncalibrated learners need screen-independent verification immediately.

### Typical Beginner Misconceptions by Module
* **Module A:** "Printing means converting to CMYK"; "RGB displays can show all colours."
* **Module B:** "The lab printed my photo too dark" (blaming the lab instead of a 400-nit screen); "Adobe RGB makes lab prints more vibrant" (actually causes dullness if the profile is stripped); "Higher Kelvin = warmer"; "A calibrated screen makes paper glow like OLED."
* **Module C:** "Soft proofing means saving in the lab's ICC profile"; "Every gamut-warning pixel must be fixed"; "Setting brightness to 50% or tweaking RGB sliders by eye calibrates colour"; "A centred bell-curve histogram is always right"; "Lab auto-correction is harmless on edited files."
* **Module D:** Assuming a single cause when bright display + dim room + warm bulbs compound.

### What to Cut
* **Detailed CMYK separation / press mechanics:** Keep subtractive colour strictly conceptual.
* **Absolute Colorimetric & Saturation intents:** Omit from the main path (glossary-only).
* **Eyeball RGB colour-calibration guides:** Do not teach adjusting RGB gain by eye — teach disabling adaptive modes, setting brightness, and using histograms + test prints.
* **In-line app menu walkthroughs in core lessons:** Isolate editor-specific menus into a collapsible/maintainable reference appendix so core steps do not rot with software updates.

---

## C. Prior Art

| Resource | URL | What it does well |
| :--- | :--- | :--- |
| **Bartosz Ciechanowski — Color Spaces** | https://ciechanow.ski/color-spaces | Gold-standard interactive 3D widgets for cones, spectra, RGB cubes, chromaticity, and white points. |
| **Jamie Wong — Color: From Hexcodes to Eyeballs** | https://jamie-wong.com/post/color/ | Clear progression from wavelengths and cone responses to CIE matching and subpixels. |
| **PhET — Color Vision** | https://phet.colorado.edu/en/simulations/color-vision | Playful, accessible interactive RGB bulbs and colour filters suitable for complete beginners. |
| **Cambridge in Colour — Color Management** | https://www.cambridgeincolour.com/tutorials/color-management.htm | Most thorough photography-specific guide to ICC profiles, rendering intents, and monitor-to-print workflows. |
| **Kelvin Visualizer** | https://kelvinvisualizer.com/ | Interactive CIE Planckian/daylight Kelvin slider with real-time photo relighting. |
| **ICCView** | http://www.iccview.de/ | Interactive 3D comparison of real ICC profile gamut volumes (sRGB vs. print profiles). |
| **Lagom LCD Test** | https://www.lagom.nl/lcd-test/ | Practical browser-based patterns for spotting crushed blacks, blown whites, and gamma errors without hardware. |

**Gap this tool fills:** Ciechanowski, Wong, and PhET explain light and screen colour brilliantly but stop before reflective paper, room lighting, and photo-lab delivery. Cambridge in Colour covers photography deeply but is text-heavy and desktop-era; ICCView and Kelvin Visualizer are single-purpose utilities. **No free, mobile-friendly, bilingual (SV/EN) interactive course bridges colour physics directly to reflective print contrast, real paper-profile simulations, uncalibrated-screen survival tactics, and symptom-led lab troubleshooting.**

---

## D. Swedish Terminology Table

| English | Swedish (Adobe UI / established literature) | Source |
| :--- | :--- | :--- |
| gamut | **färgomfång** | [Adobe SE](https://helpx.adobe.com/se/photoshop/using/proofing-colors.html), [Moderskeppet](https://www.moderskeppet.se) |
| colour space | **färgrymd** | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html), [Crimson](https://crimson.se/) |
| ICC profile | **ICC-profil** (also *färgprofil*) | [Crimson](https://crimson.se/), [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html) |
| rendering intent | **återgivning** (also *återgivningsmetod*) | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html) |
| soft proofing | **korrektur på skärmen** (LrC) / **skärmkorrektur** (*softproof* colloquially) | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html), [Crimson](https://crimson.se/) |
| gamut warning | **färgomfångsvarning** (Ps) / **varning gällande målfilens färgomfång** (LrC) | [Adobe SE Ps](https://helpx.adobe.com/se/photoshop/using/proofing-colors.html), [Adobe SE LrC](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html) |
| white point | **vitpunkt** | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html), [Moderskeppet](https://www.moderskeppet.se) |
| white balance | **vitbalans** | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html) |
| colour temperature | **färgtemperatur** | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html) |
| clipping | **klippning** (LrC UI also uses *bortfall av skuggor/högdagrar*) | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html), [Moderskeppet](https://www.moderskeppet.se) |
| histogram | **histogram** | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html) |
| calibration | **kalibrering** (skärmkalibrering) | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html) |
| luminance | **luminans** (ljusstyrka for everyday brightness) | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html) |
| saturation | **mättnad** (färgmättnad) | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html) |
| hue | **nyans** | [Adobe SE](https://helpx.adobe.com/se/lightroom-classic/help/color-management.html) |
| contrast | **kontrast** | `unverified` exact Adobe SE URL (universal established Swedish term) |
| resolution | **upplösning** | [Crimson](https://crimson.se/), [Adobe SE](https://helpx.adobe.com/se/photoshop/using/proofing-colors.html) |
| test print | **provtryck** (also *testutskrift* / *provkopia*) | [Crimson](https://crimson.se/), [Moderskeppet](https://www.moderskeppet.se) |

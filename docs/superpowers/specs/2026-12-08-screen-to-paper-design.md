# Design: "Från skärm till papper" — an interactive course on colour, screens and photo prints

Date: 2026-12-08. Status: approved by the owner on 2026-12-08, together with
the proposals in §12 (name, licence, a site that is public while it is built).
Revised after the plan review (`tasks/reviews/plan-review-resolution.md` lists
what changed and why). §9.3 was corrected while the print model was built,
where measurements showed the first draft wrong; each correction says so.

Inputs this design was synthesised from (all in this repository):

- `tasks/brief.md` — the requirements as gathered from the owner.
- `tasks/consults/opus-pedagogy.md` — pedagogy and interaction proposal, including
  draft Swedish copy for every step.
- `tasks/consults/codex-architecture.md` — architecture proposal.
- `tasks/consults/gemini-domain.md` — domain fact sheet, curriculum critique,
  Swedish terminology.
- `tasks/research/tech-facts.md` — verified current technical facts.
- `tasks/research/assets-licences.md` — licences for photographs and print data.

Where this document and an input disagree, this document wins.

Decisions are marked **[owner]** when the owner made them and **[design]** when
they were made here on the owner's behalf. The owner asked for the design to be
completed without further questions, so every **[design]** call is open to
correction when the owner reads this.

---

## 1. Intent

A free, public, bilingual (Swedish/English) website that takes a beginner from
"how colour works" to "the prints I get back from the photo lab look the way I
expected". **[owner]**

The audience is people who photograph and send files to a photo lab for prints
to hang on a wall. They are beginners at colour, not necessarily at photography.
The typical trigger is "my prints came back much darker than on my screen".
**[owner]**

The promise is predictability, not identity. A print cannot match a glowing
screen; the learner can learn to foresee the result. The tool is itself viewed
on an uncalibrated screen, and it says so. That limitation is turned into the
teaching method: the tool only ever makes claims that are true on any screen.
**[owner + design]**

## 2. Goals, non-goals, anti-goals

**Goals**

1. A learner who finishes can explain why screen and print differ, set up their
   screen and room sensibly, preview a print in their own photo editor, and
   order from a lab without surprises.
2. A learner with a concrete problem gets the fix within a minute from a
   symptom page, and can follow it into the explanation.
3. Every interactive demonstration is simple to operate with a thumb and
   teaches one idea. This is the most important quality of the tool. **[owner]**
4. Everything the tool states about colour science and lab practice is correct
   and traceable to a primary source.
5. The same lesson reaches every learner regardless of screen, browser, or
   colour vision.

**Non-goals**

- A soft-proofing tool. The visitor cannot load their own image or a lab's ICC
  profile. The tool teaches; soft proofing happens in the photo editor. **[owner]**
- Printing presses, prepress, CMYK separation, print-ready PDF. **[owner]**
- Teaching colour calibration by eye. Brightness can be set by eye against
  paper; colour needs a measuring device, and the tool says so. **[design]**
- Accounts, a server, analytics, cookies, any network request to a third
  party. **[design]**
- Scored quizzes. **[design]**
- A dark theme. **[design]** (reason in §6.3)

**Anti-goals** — the tool has failed, even if it works, when:

- a learner takes a simulated print view for what their print will look like;
- a demonstration only teaches correctly on a calibrated or wide-gamut screen;
- the text grows until a step looks like an article;
- the owner's personal background or a video/broadcast framing appears
  anywhere in the tool; **[owner]**
- a beginner is led to convert files to CMYK or to embed the lab's printer
  profile in the file they upload.

## 3. Constraints

- Static site in a public GitHub repository, published with GitHub Pages. **[owner]**
- Swedish is the original; English is written in the same work step. All text
  is translatable. An SV/EN switch is always visible. Switching keeps the
  learner on the same step with every control where it was. **[owner]**
- Tone: neutral, factual, plain language, correct terms introduced and
  explained. No anecdotes. **[owner]**
- Little visible text; more behind a tap. Tap, never hover. Phone and desktop
  equally. **[owner]**
- Explanatory graphics are drawn by code. Photographs are real and CC0 or
  public domain. No AI-generated images. **[owner]**
- The repository is public, so every file in it is redistributed. Nothing with
  a licence that forbids redistribution or derivative data may be committed.
- No web API exposes the display's brightness, white point or profile
  (verified, `tasks/research/tech-facts.md` §2). The tool can never know the
  learner's screen; it can only ask the learner to compare.
- Implementation is done later by several AI coding agents in parallel, so the
  design is sliced into independent units on a small frozen foundation. **[owner]**

## 4. Approaches

### 4.1 How the site is built

| | Approach | Trade-off |
|---|---|---|
| A | **Static site generator (Astro), one page per step, small framework-free components** | A build step and a few dependencies to keep current. In return: a real URL per step, one shared frame, and a build that fails on a missing translation. |
| B | No build step: hand-written HTML, CSS and JavaScript | Nothing to install or maintain, but routing, translation and templating must be written by hand, and missing translations are only noticed in the browser. |
| C | Single-page app (Vite + Svelte) | Best when much state is shared between steps; here steps mostly stand alone, and no text is visible until the app has loaded. |

**Picked: A [owner].** The tool is many short pages with the same frame, in two
languages, built by several agents in parallel. A page per step is the natural
unit of parallel work, and the build check catches the two languages drifting
apart.

### 4.2 How a print is simulated

| | Approach | Trade-off |
|---|---|---|
| P1 | Lookup tables derived offline from real paper ICC profiles | Closest to a named paper. **Not available:** no photo-paper profile was found whose terms allow redistributing it or data derived from it; one manufacturer's terms forbid derivative works outright (`tasks/research/assets-licences.md` §2.1). |
| P2 | A hand-specified appearance model: paper white, black floor, and a chroma limit per hue and lightness written down by hand | Simplest. The tone part rests on published numbers; the reachable colours would be drawn by hand. |
| P3 | **A physical model of a generic print — three dyes with documented absorption curves on a documented paper — that supplies the paper's white, black and reachable colours. Photographs are mapped onto that range in a colour space.** | More colour science than P2. In return the reachable colours are a consequence of the dyes instead of a drawing, the same dyes drive the lessons about dyes, paper white and black, and there is no third-party data in the repository. |
| P3+ | P3, and additionally solving for the dye amounts behind every colour of a photograph, so that photographs can be relit spectrally | The most physically complete. It adds the hardest numerical work in the project for one small effect; the plan review advised against it. |
| P4 | A real colour engine in the browser with the visitor's own image and the lab's profile | A real soft-proofing tool. Promises an accuracy an uncalibrated screen cannot deliver. |

**Picked: P3 [design]**, replacing the owner's earlier choice of P1, which
turned out to be legally unavailable. P4 stays a non-goal **[owner]**. P3+ was
the first draft of this design and was dropped after the plan review: viewing
light is taught on a chart of patches whose dye amounts are known, which needs
no solving. P2 was the fallback in case the dye model's range of colours
turned out implausible; it was not needed (§9.3). The model is always
labelled as a model of a typical glossy, lustre or matte paper, never as a
named product.

Later upgrade, not part of this design: own measurements of real lab prints
(the measurer owns such data and may publish it), or written permission from a
lab.

## 5. Principles every step follows

1. **Predict, manipulate, then name.** A step opens with a one-line task. The
   term comes after the learner has caused the effect.
2. **One control per step, two at most.** The first movement already shows the
   effect. (Two demonstrations have three sliders of one kind: mixing light
   and mixing dyes.)
3. **Compare on the same screen; never claim an absolute.** A print view always
   sits beside, or flips with, its screen reference on one shared surround.
   Claims are relative ("darker than", "less saturated than").
4. **Data carries the lesson; appearance is a bonus.** Where colour on the
   learner's screen cannot be trusted, positions, numbers and markers
   (hatching, arrows, outlines) carry the point. The lesson then survives a
   poor screen and colour vision deficiency.
5. **The learner's own room is part of the lab.** Real comparisons (a sheet of
   paper held beside the screen) come before simulations and feed later
   simulations.
6. **Every demonstration has a "notice" line** that states, after the first
   interaction, what should have been seen.
7. **Every theory step names its consequence for prints** in one line that
   links forward.
8. **Nothing is gated; everything resets.** Next is always active. State
   survives a language switch.

Each demonstration declares its **truth basis**, one of:

- `real-world` — the learner compares the screen with something physical;
- `perceptual-live` — the effect happens in the learner's own eye;
- `numeric` — the lesson is carried by numbers and positions;
- `relative` — two renderings compared on the same screen.

A demonstration that needs the learner's screen to be correct is a defect.
Any view that simulates a print carries, while that view is showing, the label
"Simulering — visar skillnaden, inte exakt resultat" / "Simulation — shows the
difference, not the exact result".

## 6. What the learner sees

### 6.1 Pages

| URL (under the site base) | Page |
|---|---|
| `/` | Start: what the course is and whom it is for; two entrances ("Förstå från grunden", "Jag har ett problem med en utskrift"); "Fortsätt där du var" when there is stored progress; how the course works; the simulation statement; the course's eleven modules in three parts, each module open or marked as coming. |
| `/step/<id>/` | One step. 51 in total. |
| `/troubleshooting/` | List of symptoms in the learner's words. |
| `/troubleshooting/<id>/` | One symptom: the fix first, then ranked causes, each leading into steps. |
| `/glossary/` | All terms, alphabetical in the current language, each with a stable anchor and a link to the step that introduces it. |
| `/about/` | What the tool is, the simulation statement, that nothing is collected, image credits and licences. |

URLs are language-neutral, in English, and stable. `?lang=sv|en` forces a
language for a shared link; switching language on such a page updates the
parameter, so a reload keeps the choice. `?via=<symptom-id>` on a step shows
the troubleshooting banner and makes Previous/Next follow that symptom's path.
**[design]**

### 6.2 Anatomy of a step

Phone (about 390 px wide):

```
┌──────────────────────────────────────┐
│ ≡   B4 Ljusstyrka · 1/5       SV│EN  │  sticky: map, place, language
│ ●○○○○                                │  steps in this module
├──────────────────────────────────────┤
│ Papperstestet                        │  title
│ ▶ Håll ett vitt papper bredvid       │  task: one line, verb first
│   skärmen. Dra tills ytan är lika    │
│   ljus som papperet.                 │
│ ┌──────────────────────────────────┐ │
│ │        DEMONSTRATION             │ │  stage on fixed mid-grey surround
│ └──────────────────────────────────┘ │
│  [−] ━━━━━━●━━━━━ [+]        ↺       │  controls under the stage, ≥44 px
│ ◉ Lägg märke till: …                 │  notice line, after first use
│ Two or three sentences with a        │  body, terms tappable
│ ┄term┄ in them.                      │
│ I praktiken: … →                     │  consequence for prints
│ ⊕ Mer om detta                       │  expands in place
├──────────────────────────────────────┤
│ ‹ Föregående        Nästa: Rummets › │  sticky; Next names the next step
└──────────────────────────────────────┘
```

Desktop: the same content with a module map in a left sidebar, the stage to
the left of the text, and term explanations opening next to the term.

- Order is "do first, read second": task, stage, controls, notice, text.
- A tapped term opens a short explanation (bottom sheet on a phone, next to
  the term on desktop): the Swedish term, the English term, one or two
  sentences, and a link to the step that introduces it. Opens on tap/click,
  closes on Escape or an outside tap. Nothing opens on hover. Switching
  language does not close it.
- "Mer om detta" expands in place, at most about 150 words, never contains a
  new control.
- Arrow keys move between steps when focus is not on a control.
- Text limits, enforced by the build: task ≤ 25 words, body ≤ 60 words,
  notice ≤ 30 words, "more" ≤ 150 words, per language.

### 6.3 Visual rules for a tool that teaches colour

- **The interface is achromatic.** Greys, near-black text, no accent colour.
  All chromatic colour on a page belongs to a demonstration, because colour
  beside a demonstration changes how it is perceived.
- State is shown by shape, weight, icon and words, never by red/green.
- **The stage has a fixed mid-grey surround** (about L\* 50), the same for every
  learner, with at least 12 px of it around any print view.
- **The page never uses pure white.** The background is a light neutral grey,
  so that simulated paper white does not sit next to a brighter interface
  white.
- **One light theme, no dark theme.** A dark surround makes an image look
  lighter than it will on a wall, which is the bias behind "too dark" prints;
  the tool should not train the eye on it. `prefers-color-scheme: dark` is
  deliberately ignored, and the step about surround explains why.
- Clipping and gamut overlays inside a stage use the conventions of common
  photo editors, labelled, so learners recognise them later.
- System font stack; tabular figures for readouts. No web fonts.

### 6.4 The look: "Galleriet" **[owner, 2026-12-09]**

The rules of §6.3 say what the interface must not do; they do not make it look
designed. The owner chose this look from three mock-ups, with two changes of
his own (marked below).

The idea: a photograph — and on a step, the stage — is the work on a gallery
wall, and everything else is the label beside it. Warmth comes from
proportion, air, heavy headings and round, thumb-sized shapes, never from
colour.

- **Greys.** Every colour of the interface has red, green and blue equal:
  page `#e8e8e8`; raised surfaces (cards, panels) `#f0f0f0`; sunk surfaces
  and quiet controls `#dedede`; hairlines `#cdcdcd`; the stage's surround
  `#777777`; text and filled controls `#1a1a1a`; body text `#3d3d3d`;
  secondary text `#5c5c5c`; text on a dark surface `#f0f0f0` and `#b4b4b4`.
  Nothing in the interface is lighter than `#f2f2f2`. Shadows are black at a
  low opacity.
- **Type.** One system sans. Headings heavy and tight; body text 17 px; the
  task of a step 20 px on a phone and 24–30 px on a desktop, in the darkest
  grey: after the stage it is the most prominent thing on the page.
- **Shapes.** Corners of 12, 20 and 28 px; controls are pills and discs, at
  least 44 px, the main ones 56 px. State is shown by fill, weight, shape and
  words. Nothing moves, and nothing depends on hover.
- **The stage.** The surround has rounded corners and a soft shadow, as a
  work hung on the wall, with at least 12 px of surround around the view and
  no text or control on it. The simulation label is a tab under the stage's
  lower left edge, on the page background.
- **A step.** On a phone, in the order of §6.2, with the controls and the
  result gathered in one raised panel under the stage — the control that
  changes the picture first, directly under it — and a result that is a
  number shown as a large figure with its sentence. On a desktop the course
  map is a sidebar and the title and the task run across the top
  **[owner]**. Under them the stage stands to the left and stays in view
  while the page scrolls, and the column beside it is the phone's column: the
  panel, then the text. The stage and its control are thus seen together when
  the page opens, on a laptop as on a phone. The bar of Previous and Next
  stays in place on a phone and ends the page on a desktop.
- **The start page.** A photograph with its credit, the promise and the
  audience; "Fortsätt där du var"; the two entrances as doors — the course
  dark and solid, troubleshooting outlined and marked as coming until it
  exists; how the course works in four short points; the simulation statement
  with the label itself as a sample; the contents. On a phone the contents is
  a plain list, never a row to swipe sideways **[owner]**; on a desktop the
  modules are cards beside their part.
- **The three parts** are named: A "Grunderna" / "The basics", B "Skärm mot
  papper" / "Screen versus paper", C "Till labbet" / "To the lab" **[owner]**.
- A print view shown anywhere, the start page included, comes from the print
  model and carries the simulation label; no picture is dressed up as one.

## 7. Curriculum

Eleven modules in three parts, one preliminary step, troubleshooting and a
glossary. Changes from the owner's draft outline, with reasons:

- **A preliminary step** asks the learner to switch off automatic brightness
  and colour-shifting display features, and states once that every print view
  is a simulation.
- **Module 1 no longer claims three primaries are "enough".** Three numbers
  describe a colour because the eye has three cone types; no three real
  primaries reach every colour. That limit is the bridge to gamut.
- **Module 3 teaches colour from dyes and ink, not "CMYK".** Lab prints are
  mostly photographic paper with three dye layers exposed by light, or inkjet
  with more than four inks; both take RGB files. Framing paper as CMYK invites
  the beginner mistake of converting before upload.
- **White light now follows brightness**, because room light drives both, and
  gamut is followed directly by colour spaces and profiles.
- **Reading the image (histogram) comes before trusting the screen**, so that
  learners have a screen-independent check first.
- **"Assign versus convert" leaves the main path**; it lives in the glossary
  and in the "more" text of the export step.
- **Added:** surround and eye adaptation, phones and HDR, the light a finished
  print is viewed in, print size and resolution, a downloadable reference file
  for a test print.

★ marks the eight signature demonstrations. "Basis" is the truth basis (§5).
Draft Swedish copy for most steps is in `tasks/consults/opus-pedagogy.md` §3,
under its older numbering; it is a starting point, to be corrected against
this table and the fact register (§11.3).

| # | Step id | The one idea | Demonstration | Basis |
|---|---|---|---|---|
| 0 | `before-you-start` | Switch off automatic brightness and colour shifting; every print view here is a simulation. | Checklist per system; no stage. | — |
| **A1** | **`light` — Light and colour: why three numbers (almost) suffice** | | | |
| 1.1 | `spectrum` | Light is a mix of wavelengths. | Drag a narrow band along a drawn spectrum; a patch shows the approximate colour. | numeric |
| 1.2 | `three-cones` | The eye sends only three signals. | Same band; three bars show the cone responses. | numeric |
| 1.3 | `metamers` | Different light can look identical. | A broad yellowish light beside a mix of three narrow lights; balance red and green until all three cone bars match. The two spectra stay visibly different. | numeric |
| 1.4 | `almost-all` | Three real primaries cannot reach every colour. | Drag a triangle's corners inside the outline of all visible colours. | numeric |
| **A2** | **`screen` — The screen: colour from light** | | | |
| 2.1 | `subpixels` | A screen is a grid of red, green and blue lights. | Zoom into a photo until drawn subpixels appear. | relative |
| 2.2 | `light-mixing` ★ | Adding light makes colour, and always makes it lighter. | Three overlapping light discs with R, G, B sliders. | relative |
| 2.3 | `numbers-not-brightness` | The file's numbers are shares of the screen's maximum, not a brightness. | A "screen brightness" slider scales the scene while the numbers stay. | relative |
| 2.4 | `tone-curve` | Half the number is not half the light. | Drag along a grey ramp; a bar shows the light emitted. | numeric |
| **A3** | **`paper` — The paper: colour from dyes and ink** | | | |
| 3.1 | `paper-does-not-glow` | Paper emits nothing. | A lamp slider over a drawn print. | relative |
| 3.2 | `dye-filters` ★ | Dyes are filters that remove parts of the light. | Three dye layers over a spectrum; see what is removed and what remains. | numeric |
| 3.3 | `paper-white` | The lightest a print can show is bare paper. | Dye amount on a highlight, on three paper tints. | relative |
| 3.4 | `black-is-not-black` | The darkest print tone still reflects light. | Stack dyes to maximum; a readout shows the share reflected. | numeric |
| 3.5 | `how-labs-print` | Labs expose photographic paper or use many-ink printers; you deliver RGB. | Tappable cross-sections of the two kinds of print. | numeric |
| **B4** | **`brightness` — Brightness and contrast** | | | |
| 4.1 | `paper-test` ★ | Your screen is probably far brighter than paper in your room. | Hold a white sheet beside the screen and match a patch to it. | real-world |
| 4.2 | `room-light` ★ | A print is as bright as the light that falls on it. | A room-light slider beside a fixed screen view and a print view. | relative |
| 4.3 | `contrast-range` | Prints hold fewer distinguishable dark tones, fewest on matte paper. | Screen / glossy / matte on a dark photo and a step wedge. | relative |
| 4.4 | `surround` | The same image looks lighter on a dark surround. | One photo on black, grey and white surrounds. | perceptual-live |
| 4.5 | `why-dark` | Dark prints usually have several causes at once. | Two bars showing the range from darkest to lightest, one for the screen and one for the print. Three switches: a bright screen raises the screen's top; a dim room lowers the whole print range; matte paper raises the print's bottom. | numeric |
| **B5** | **`white-light` — White light: colour temperature and white balance** | | | |
| 5.1 | `kelvin` | Light has a colour; a higher kelvin number is bluer. | A kelvin slider tints a drawn sheet of paper, shown relative to a typical screen's white. | relative |
| 5.2 | `eye-adapts` | The eye hides the colour of the light. | Stare at a tinted field, then at neutral grey. | perceptual-live |
| 5.3 | `white-balance` ★ | White balance tells the program what the light was; the slider therefore runs the other way. | Temperature and tint on a photo with a neutral reference; tap it to neutralise. | numeric |
| 5.4 | `two-kinds-of-warm` | "Warm/cool" means hue direction for a colour and kelvin for light. | A red sliding between cool and warm beside the kelvin slider. | relative |
| 5.5 | `viewing-light` | Next to a screen a print shows the lamp's colour; alone in the room the eye adapts and only smaller shifts remain. | A printed chart of patches under several lamps, each with its spectrum; a choice between "beside the screen" and "alone in the room". | relative |
| **B6** | **`gamut` — Gamut: colours that cannot be printed** | | | |
| 6.1 | `out-of-gamut` | Some screen colours do not exist on paper; a marked pixel is a warning, not an error to chase. | Hatch the pixels of a saturated photo that fall outside the paper's range. | numeric |
| 6.2 | `gamut-map` ★ | What paper can reach depends on lightness. | A map of all colours at one lightness with screen and paper outlines; tap a pixel to place it. | numeric |
| 6.3 | `and-vice-versa` | Paper reaches some colours an ordinary screen cannot. | The same map with those regions marked "cannot be shown here". | numeric |
| 6.4 | `rendering-intents` | Unprintable colours are either clipped or everything is squeezed slightly. | Two ways of bringing a ramp of rising saturation inside. Black point compensation is named in the "more" text. | relative |
| **B7** | **`colour-spaces` — Colour spaces and profiles** | | | |
| 7.1 | `same-numbers` | The same numbers give different colours on different devices. | One triple placed on the map for three devices. The "more" text holds a pair of patches that may reveal whether this screen and browser show more than sRGB, with the caveat that some browsers never do. | numeric |
| 7.2 | `colour-space` | A colour space fixes what the numbers mean. | Switch between sRGB, Adobe RGB and Display P3 and watch the same triple move. | numeric |
| 7.3 | `embedded-profile` ★ | The file carries its colour space; without it the reader guesses. | One photo read correctly, with the profile removed, and the reverse error. | relative |
| 7.4 | `profile-chain` | Colour is translated several times from camera to print. | Tappable chain: camera, file, screen profile, screen; file, lab's printer profile, paper. | numeric |
| **C8** | **`read-the-image` — Read the image** | | | |
| 8.1 | `histogram` | The histogram is computed from the file, not the screen. | An exposure slider moves the histogram; tap either to find the other. | numeric |
| 8.2 | `clipping` | Clipped areas hold no detail; in print they are bare paper. | Exposure plus a clipping warning. | numeric |
| 8.3 | `shadows-in-print` | The darkest tones, clearly separate on screen, end up within a hair of the paper's black. | The histogram with the band of tones that land within 3 L\* of matte paper's black, and a shadow-lift slider. | numeric |
| 8.4 | `eyedropper` | Measure neutrality by numbers. | Tap the photo to read R, G, B and see which channel dominates. | numeric |
| **C9** | **`your-screen` — Trust your screen** | | | |
| 9.1 | `brightness-for-print` | Set brightness so screen white roughly equals paper in the room. | The paper test again, with a per-system checklist of features to switch off. | real-world |
| 9.2 | `test-your-screen` | In this room's light, check that the screen separates the darkest and lightest tones. | Tap the first patch you can tell from its neighbour. The verdict names room glare as well as the screen. | real-world |
| 9.3 | `calibration` | Calibration sets the screen to a target; profiling measures it; colour needs an instrument. | Drawn diagram, two tappable stages. No before/after picture. | numeric |
| 9.4 | `the-room` | Light and colour around the screen change what you see. | A drawn room with toggles and their consequences. | numeric |
| 9.5 | `phones-and-hdr` | No paper can show what a phone at full brightness or an HDR highlight shows. | Relative brightness bars. | numeric |
| **C10** | **`preview` — Preview the print** | | | |
| 10.1 | `soft-proof` ★ | Soft proofing computes how the image will look on a paper; duller and darker is the point. | Screen / simulated print, and paper-white simulation on or off. | relative |
| 10.2 | `paper-types` | Surface changes contrast and gamut. | Glossy / lustre / matte; the gamut outline and step wedge update. | relative |
| 10.3 | `lab-profile` | The lab's profile describes one printer on one paper, and is for previewing only. | The chain from 7.4 with the lab slot; changing paper changes the profile. | numeric |
| 10.4 | `adjust-for-print` | Adjust a copy until the simulation keeps what matters — not until every warning is gone. | A task checked by the code: keep the detail in a dark area. | relative |
| 10.5 | `in-your-editor` | Where the function is in common editors, and what each lacks. | A table of menu names with a "checked" date. No stage. | — |
| **C11** | **`order` — Order** | | | |
| 11.1 | `file-format` | High-quality JPEG is enough; low quality breaks up smooth areas. Steps in a sky usually come from heavy editing of an 8-bit file. | A quality slider on a sky, with zoom. | relative |
| 11.2 | `export-colour` | Export in the space the lab asks for, with the profile embedded. | A small decision tree — what the lab says, and whether the file comes from a phone — ending in the photo pair from 7.3. | numeric |
| 11.3 | `auto-correction` | Many labs "correct" your finished image unless you switch it off. | A deliberately dark photo with the lab's automatic adjustment on and off. | relative |
| 11.4 | `size-and-resolution` | Pixel count sets how large a print can be at a given viewing distance. | Print-size slider with a pixels-per-inch readout and a verdict. | numeric |
| 11.5 | `test-print` | A small test print closes the loop. | Downloadable code-drawn reference file and a comparison checklist. | real-world |

### 7.1 Troubleshooting

Nine symptoms, phrased as a beginner would. Each page gives the one-line fix
first, then causes "most common first" (ranked by judgement, and said to be),
each with a one-line check and a path of steps.

| Symptom id | "…" | Path of steps |
|---|---|---|
| `too-dark` | The print is much darker than on screen | 4.1, 4.2, 4.3, 4.4, 9.1, 10.1 |
| `dull-colours` | The colours came out dull | 6.1, 6.2, 7.3, 11.2, 10.2 |
| `colour-cast` | The print has a colour cast | 5.5, 9.1, 8.4, 5.3, 11.3 |
| `skin-tones` | Skin tones look wrong | 5.3, 8.4, 11.3 |
| `lost-shadows` | Detail in the shadows disappeared | 4.3, 9.2, 8.3, 10.4 |
| `blown-highlights` | Bright areas are just white paper | 8.2, 3.3 |
| `phone-vs-computer` | The picture looks different on phone and computer | 2.3, 7.1, 9.5 |
| `inconsistent-lab` | The lab gives different results each time | 11.3, 10.3, 11.5 |
| `banding` | Smooth areas show steps | 11.1, 8.1 |

### 7.2 Program-specific guidance

Core steps never name menus. Step 10.5 holds one table for the common editors
that have soft proofing: the English menu path, the Swedish menu name where a
Swedish interface exists, per-editor caveats (for example an editor whose
proof must be switched off before export, or one that cannot simulate paper
colour), and a "checked: month year" stamp. It also lists common tools that
have no soft proofing at all. No screenshots. Which editors appear, their
current names and every menu name are taken from the vendors' current
documentation when the table is written, not from this design. The table is
the only content expected to age, and it is one file. **[design]**

### 7.3 Knowledge checks

None that are scored. The task line of each step already makes the learner
commit before seeing the result. Step 10.4 is a task checked by the code.
Further optional "try it yourself" tasks per module are a later addition, not
part of the first release. **[design]**

## 8. The paper test and the learner's stored state

The paper test (4.1, reused in 9.1) is the centre of the tool. The learner
holds a sheet of plain white paper beside the screen and drags one slider
until a patch on the screen is as bright as the paper. The tool stores the
matched level as a share of the screen's white, computed in linear light.

- It is the most truthful demonstration in the tool: it uses the real screen,
  room and paper. Its result is still an estimate — it assumes a typical
  screen response and depends on how the paper is held — and is reported as
  one: a rounded figure with "ungefär" ("your screen is roughly 2–3 times
  brighter than paper in this light"), never a luminance and never a decimal.
- The step states its own conditions in one line: plain white paper, lit by
  the room and not by the screen, held beside the screen and viewed straight
  on; match brightness and ignore any difference in tint; automatic
  brightness and HDR off.
- The patch is modest in size inside the grey surround, so that screens which
  dim large bright areas are not triggered.
- If the patch at full white is still darker than the paper, the learner says
  so with a button. The tool then knows only that the paper is at least as
  bright as the screen, says what that means, and later print views are shown
  at screen white and labelled "at least this bright".
- The result anchors later steps: the "now" stop in 4.2 and the paper-white
  level in 10.1. Where no result exists, an assumed level is used and labelled
  as an assumption, with a link to the test.

Stored in `localStorage` under one project key, tolerating storage being
unavailable or holding bad data: language, last step, visited steps,
paper-test result and when it was taken. Nothing else is stored and nothing
leaves the browser.

## 9. Architecture

### 9.1 Stack **[design, on verified facts]**

- Astro 7 (7.4.14 at the time of writing), Node ≥ 22.23.4, TypeScript strict.
  `trailingSlash: 'always'`; `site` and `base` come from configuration so the
  site works under `https://<owner>.github.io/<repo>/`; every internal link
  and public asset path goes through one helper that prefixes the base.
- **No third-party JavaScript at runtime.** The colour arithmetic is a small
  hand-written module. `colorjs.io` is a development dependency used only as an
  independent oracle in tests.
- Vitest for unit tests, Playwright for end-to-end tests.
- GitHub Actions: check, test, build, end-to-end against the built site served
  under the base path. Publication to Pages is a separate decision (§12).
- Rendering is sRGB for everyone. A Display P3 canvas is unavailable in
  Firefox, and principle 4 wants one lesson for all. The single exception is
  the pair of CSS patches in the "more" text of 7.1.

### 9.2 Content model

One YAML file per entry, Swedish and English side by side in every text field,
loaded as Astro content collections and validated at build time.

```
src/content/
  modules/<id>.yaml     part, order, title, goal
  steps/<id>.yaml       status (stub | ready), module, order, title, task?, notice?, body?, practice?, more?,
                        demo? { kind, params, messages }, block?, download?, introduces [term ids], facts [fact ids]
  terms/<id>.yaml       status, term {sv,en}, menuLabel?, definition {sv,en}, introducedIn
  symptoms/<id>.yaml    order, title, fix, causes [{title, check, steps[]}]
  photos/<id>.yaml      file, creator, source page, licence, evidence, checked on,
                        people, trademarks, modifications
  facts/<id>.yaml       claim, value, primary source, checked on, status (verified | to-verify)
  checklists/<id>.yaml  groups of items; used for per-system display settings and for the test-print comparison
  editors/table.yaml    the menu table of step 10.5: checked date, editors with rows and caveats, tools without soft proofing
  ui.yaml               shared interface strings
```

Body text may mark a term as `[[term-id|visible words]]`, so each language can
inflect freely.

Before the modules are built in parallel, every step and every term exists as
a `stub` (id, module, order and title only), so that links between modules
validate while they are being written, and no two agents invent the same id.

The build fails, naming file, field and language, when:

- a text field is missing or empty in either language, or has unmatched
  placeholders;
- a slot exceeds its word limit;
- a referenced module, step, term, symptom, photo, fact, checklist or download
  does not exist;
- a term is introduced in no step or in more than one;
- two steps share a position;
- a step's demonstration kind is unknown, or its parameters or message keys do
  not match what that demonstration declares;
- a photo file exists without a complete record, or a record without a file;
- in a release build: any step or term is still a `stub`, or any fact is still
  `to-verify`.

### 9.3 The print model

Three parts. Each can be replaced without touching the others.

**(a) A generic print: three dyes on paper.** This is the physical part.

- Each dye has an absorption curve over wavelength, built from a few documented
  lobes, including the unwanted absorptions real dyes have (magenta takes some
  blue, cyan some green). Density adds. A surface-reflection term sets the
  black floor. The paper has a reflectance curve that sets its white.
- The three papers — glossy, lustre, matte — are three surfaces of one kind of
  lab photo paper. They share the paper base, and so its white, and differ in
  the surface term, which sets how dark their black is. Parameters are chosen
  so the model reproduces published values — maximum density, lightness of
  black, paper-white coordinates — and each parameter file cites its sources.
  (A first draft gave matte the white of a cotton fine-art paper; that made
  light yellows more saturated on matte than on glossy, which is true of that
  paper and not of what "matte" means here.)
- It is used directly, with spectra, by the dye lessons (module 3) and by the
  patch chart of step 5.5, under any lamp.
- Not modelled, and said where it matters (3.3, 5.5): the fluorescence of
  optical brighteners. The paper keeps the tint it has under the reference
  light.

**(b) What each paper can reach.** For every paper, the largest chroma at each
lightness and hue, measured from the paper's own neutral axis: its tone-scaled
greys, which carry the paper's tint. It is computed at run time from the dye
model. The surface of the dye cube is sampled once per paper under the
reference light, and a query follows the ray from the axis, at a lightness
and hue, to where it first leaves the paper. Nothing is stored and nothing is
generated offline. (The first version stored a table over lightness and hue.
Interpolating it was wrong by up to 28 units of chroma at the cusps, and a
conservative rule dulled colours that lie inside the paper.)

- Two gamuts are compared in one frame, never by subtracting reaches that
  were measured from different axes.
- In its darkest saturated blue-violets and at its yellow cusp, a slice of a
  paper at one lightness folds back on itself. The reach ends at the first
  exit, so every colour within it is printable. Where a ray turns tangent to
  the surface, the reach gains or loses the part beyond the gap at once. That
  step is accepted: a reach without it would have to give up printable chroma
  beside the step.

**(c) How a photograph is mapped onto a paper.** No dye amounts are solved for.

1. The sRGB colour is adapted to the reference light's white.
2. Tone: in linear light, the range from black to white is scaled onto the
   range from the paper's black to the paper's white. This is what editors
   call black point compensation. Neutral colours land on the paper's own
   neutral axis, tint included.
3. Chroma, at unchanged lightness and hue, both measured from the paper's
   neutral axis: `relative` clips to the paper's boundary; `perceptual`
   compresses, and only where the screen's range exceeds the paper's — it
   never increases chroma, and leaves chroma below 60 % of the paper's
   boundary unchanged.
4. The result is the colour of the print under the reference light. It is
   built into a 17 × 17 × 17 table at run time and applied to a photograph by
   tetrahedral interpolation.

```ts
type GamutId = PaperId | 'srgb' | `screen-on-${PaperId}`                     // the last: sRGB after tone scaling onto that paper
function printTable(paper: PaperId, intent: IntentId): PrintTable            // photographs, under the reference light
function maxChroma(of: GamutId, lightness: number, hue: number): number      // from that gamut's own axis
function axisPoint(of: GamutId, lightness: number): [number, number]         // a* and b* of the axis at that lightness
function inside(of: GamutId, lab: Vec3): boolean
function reachBeyond(of: GamutId, over: GamutId, lightness: number, hue: number): number // two gamuts in one frame
function printXyz(paper: PaperParams, dyeAmounts: Vec3, light: Spectrum): Vec3 // dye lessons and patch charts, any lamp
```

**Light, adaptation and level, fixed for every print view.**

- Spectral data: a published analytic approximation of the CIE 1931
  colour-matching functions, Planck's law, and a few schematic lamp spectra
  defined in the repository (a blue-pumped LED, a three-band tube), labelled
  schematic. No third-party data tables are committed, so there is no data
  licence to manage.
- The reference light is a Planck radiator at 5000 K. Every lightness, chroma
  and hue derived from spectra is taken relative to the white of the light in
  use, never to a constant from a standard.
- Photographs are always shown under the reference light. Other lamps appear
  only on the patch chart of step 5.5, where they are computed from spectra.
- There are three ways to put a print colour on the screen:
  - `lamp` (default): as seen by an eye adapted to the light the print is in.
    A perfect white surface is neutral; the paper shows its own tint. This is
    consistent with step 5.2 (the eye hides the colour of the light).
  - `screen` (step 5.5, "beside the screen"): the eye is adapted to the screen,
    so the lamp's colour shows as a cast over the whole print. This is what a
    learner sees holding a print next to a screen under a warm lamp.
  - `paper` (step 10.1 with paper-white simulation off): the paper's white is
    mapped to the screen's white, as an editor does when it does not simulate
    paper colour.
- **Level** is the luminance of the print's bare paper as a share of the
  screen's white. It comes from the paper test, which matched real white
  paper, so it is used as measured. With no test an assumed level is used and
  labelled. If the learner reported that the paper is brighter than the
  screen, the print is shown at screen white and labelled "at least this
  bright".
- If a view would exceed what the screen can show, it is capped and hatched
  and says so. Every pixel beyond the screen is capped and hatched; the view
  says so — a note, an announcement — only when at least one pixel in a
  thousand is beyond it, since a note must point at something that can be
  found in the picture. **[design, 2026-12-10]** Step 5.5's "beside the screen" mode uses a fixed moderate level
  so that a warm lamp's white fits.

**Acceptance test,** run in the first slice before other work depends on it:

1. Endpoints: each paper's bare white and full black reproduce the cited
   values (white within ΔE2000 1.5, black lightness within 1.5).
2. Dyes behave like dyes: more dye never raises reflectance at any
   wavelength; each dye absorbs mainly its own third of the spectrum and has
   the documented unwanted absorption; the chroma of each solid dye and each
   pair lies inside stated plausibility limits.
3. Boundary: zero at and beyond the paper's black and white; positive
   everywhere inside that range; unchanged, to within half a unit of chroma,
   when the sampling behind it is made twice as dense (beside the step
   described in (b), the two samplings place the step at slightly different
   hues); and equal, to within half a unit, to the first exit found by
   inverting the dye model directly, without the sampled surface. (A gamut
   has cusps, so the boundary is not smooth over hue and is not required to
   be.)
4. Mapping: screen white lands exactly on paper white and black on paper
   black; a grey ramp lies on the straight line between them in linear light;
   `relative` leaves lightness and hue unchanged and clips chroma exactly at
   the boundary; `perceptual` never increases chroma and is monotonic along a
   ramp of rising chroma at fixed lightness and hue; no output lies outside
   the paper.
5. Qualitative shape: after tone scaling, pure sRGB blue and green lie well
   outside every paper. Matte reaches less far than glossy in dark and
   saturated colours and nearly as far in light tints: every sampled point of
   matte's surface lies inside glossy's solid or within 4 ΔE of it, and at
   every 15° of hue matte's largest chroma is at least 3 below glossy's. (It
   is not true, and is never said, that every matte colour can be printed on
   glossy.) At lightness 50 and above, glossy never reaches beyond sRGB in
   blue, violet, magenta and red (absolute hue from 275° through 0° to 45°),
   and it reaches beyond sRGB, by more than 2, somewhere between yellow and
   cyan (90° to 230°); both are measured in one frame. **[owner, 2026-12-08]**
   The model has that region — from about 52° to 269°, by up to 17 units of
   chroma — so step 6.3 is taught; its claim about real papers is still
   checked against a primary source, as every claim is.

Fallback, not used: had the dye model's range turned out implausible, the
reach (b) would have been replaced by a hand-specified one, and (a) described
as an illustration of how dyes work rather than as the source of the paper's
range. With each dye fitted to published density aims, the model passed its
shape tests, so (b) follows from (a) and there is no stored table to replace.

### 9.4 Demonstrations

Each demonstration kind is a folder with two files: a description that can be
loaded without a browser (parameter schema, required message keys, truth
basis), and the implementation.

Two steps have no stage (0 and 10.5). Their checklist and menu table are
rendered into the page at build time as a `block`, so they are readable
without JavaScript.

```ts
interface DemoEnv {
  t(key: string, vars?: Record<string, string | number>): string  // current language
  format(n: number, digits?: number): string                       // locale-aware
  reducedMotion: boolean
  store: LearnerStore            // paper-test result and similar
  interacted(): void             // reveals the notice line
  setSimulation(on: boolean): void // shows the simulation label while a simulated print is on view
  announce(text: string): void   // for screen readers
  signal: AbortSignal            // aborted when the element leaves the page
}
interface Demo<P> {
  mount(root: HTMLElement, params: P, env: DemoEnv): { redraw(): void }
}
```

A single host element on the step page loads the one implementation the step
needs, on demand. A language switch calls `redraw()`; controls, focus and
values stay as they are. The host handles resizing, reduced motion and
teardown.

As built, a demonstration receives two places instead of one root — a stage
for its picture on the grey surround, and a controls area under it — and makes
its controls through the environment, which refreshes them on a language
change. The source of truth is `src/demos/types.ts` and, from the end of the
first slice, `docs/contracts.md`.

Shared interface pieces, built once: the stage with its surround and
simulation label; a slider made of a native range input with step buttons and
optional labelled stops; a segmented choice; reset; the term explanation; the
"more" disclosure; numeric readouts; a photo view with tap-to-pick and
screen/print comparison; canvas helpers.

Photographs are processed with Canvas 2D, at a reduced size while a control is
dragged and full size on release.

### 9.5 Photographs

- Sources: Wikimedia Commons files that carry a CC0 or public-domain template,
  and Poly Haven (all CC0), which has real scenes containing a colour chart.
  Unsplash, Pexels and Pixabay are excluded; their licences forbid standalone
  redistribution (`tasks/research/assets-licences.md` §1.1).
- Procedure per image: confirm the licence on the file page, prefer "own work"
  uploads, reverse-image-search for an earlier copyrighted original, check for
  identifiable people, logos and artworks, archive the page, write the record.
  A second pass re-opens every source page before release.
- Skin tones without personality-rights risk: prefer photographs where skin is
  visible but the person is not identifiable (hands, arms). Portraits only of
  adults, uploaded by the photographer, recorded as such. The about page says
  how to ask for an image to be removed.
- Files are prepared offline by a script kept in the repository: cropped,
  resized, converted to sRGB, saved as JPEG **with the sRGB profile embedded**,
  and served as plain files. Astro's image pipeline is not used for them,
  because it strips the profile, and Firefox on Windows and Linux only
  colour-manages images that carry one. Originals stay out of the repository.
- White balance: a real CC0 scene with a colour chart under warm light, with
  the adjustment applied in linear light. A strict comparison of one scene
  under three lights would need photographs taken for the purpose; that is a
  possible later addition, not required.

### 9.6 Accessibility and reach

- Every control is a native input or has full keyboard operation; every drag
  has a tap and a key equivalent; targets are at least 44 px. The one
  exception is a term inside running text: it stays inline, as §6.2 draws it,
  and its hit area is extended to the full height of its line. **[design]** —
  the owner judges on his phone at the first gate whether terms are easy to
  tap.
- Every demonstration has a text result (notice line and readouts) announced
  to screen readers.
- No lesson depends on telling two hues apart (principle 4).
- Reduced motion is honoured: no animation that is not the lesson itself.
- Without JavaScript the text is readable in Swedish and a note explains that
  the demonstrations need it.
- Supported: current and previous versions of Chrome, Edge, Firefox and
  Safari, on desktop, iOS and Android.

## 10. How the work is sliced

1. **Foundation.** Repository, build and checks, content schemas and
   validation, page frame and navigation, language switching, the shared
   interface pieces, the demonstration host and contract, the colour module
   with tests, the print model with its acceptance test, learner state. A
   small fixture site, separate from the real content, keeps the tests of
   frame, navigation and controls independent of what the real content
   contains at any moment.
2. **First slice: "the print is too dark".** The preliminary step, 4.1 paper
   test, 4.2 room light, 4.3 contrast range, 10.1 soft proof, the `too-dark`
   symptom page, the start page, their glossary terms and one photograph. This
   exercises every part of the system once. It is reviewed on a real phone and
   computer by the owner, and the interfaces are corrected once if the slice
   shows they are wrong. After that they are frozen.
3. **Preparation for parallel work,** done once by the main session: every
   remaining step and term is created as a stub; the photographs shared by
   several modules are sourced and recorded.
4. **Modules in parallel.** One agent per module. Each owns its step files, its
   demonstration folders, its term files, its fact files and their tests, and
   touches nothing else. One file per step, term, fact and demonstration means
   no two agents edit the same file. Changes to shared code go through one
   owner and land separately.
5. **The remaining pages.** Troubleshooting, glossary, about and credits, the
   downloadable reference file.
6. **Review before release.** Fact review of every number against primary
   sources, language review of both languages, accessibility and device
   passes, and the merge review.

## 11. Verification

### 11.1 Automated

- Colour arithmetic: transfer functions, matrices, Lab, chromatic adaptation
  and colour difference are checked against published reference values (the
  CSS Color sample conversions; the Sharma, Wu and Dalal ΔE2000 data) and
  against `colorjs.io` on random samples.
- Print model: the acceptance test of §9.3 runs in CI.
- Content: the build checks of §9.2, including a real build of fixture content
  for the two pages that have no stage.
- End to end, in three browser engines, against a production build served
  under the base path: every step loads; only the demonstration a step needs
  is fetched; switching language mid-adjustment, with a term explanation open,
  keeps control values, the open explanation and focus; deep links and `?via`
  paths; storage unavailable; no console errors. Demonstrations are asserted
  by reading canvas pixels and readouts, not by screenshots, since headless
  browsers force sRGB and render differently per system.

### 11.2 By hand — two gates, both the owner's

Some things cannot be automated: thumb operation on a real phone, the paper
test in a real room, and whether any claim on a page is false on the screen in
front of you. The only human available is the owner, so these are batched into
two gates instead of being repeated per module:

1. **After the first slice.** The owner goes through the slice on his own
   phone and computer with a written checklist (about half an hour), including
   the paper test in a dim and a bright room, and reads the Swedish text for
   tone. His corrections set the tone and the interaction pattern for every
   module that follows.
2. **Before release.** The owner goes through the whole course once in Swedish
   on a phone, approves the photographs, and repeats the checklist on a
   computer. Phone platforms he does not own are listed on the about page as
   not tested by hand.

Between the gates, agents stand in with what can be automated: phone-sized
viewports with touch input in three browser engines.

### 11.3 Facts and language

- The fact register is part of the content: one file per fact, with the claim
  as worded in the tool, its primary source and the date it was checked. A
  step lists the facts its text relies on. The domain fact sheet is the
  starting list; several of its sources are only site front pages and must be
  replaced by primary sources. A release build fails while any fact is
  unverified.
- Swedish terms follow one glossary, aligned with the Swedish interface of the
  common editors where one exists, each checked against the vendor's Swedish
  documentation.
- Each module's text is reviewed in both languages by an agent other than the
  one that wrote it, for accuracy against the fact register, plain language
  and equivalence between the languages. The owner's read-through at the two
  gates is the native-speaker check.

## 12. Decisions that remain the owner's

None blocks planning; each is a single value or file.

1. **Name.** Proposed: "Från skärm till papper" / "From Screen to Paper".
2. **Licence of the repository.** Proposed: MIT for code, CC BY 4.0 for text
   and graphics, photographs as recorded per image.
3. **Where it lives.** **Decided [owner]:** a public repository named
   `from-screen-to-paper` under the GitHub account `speakman` (the name was
   free on 2026-12-08), which gives the address
   `https://speakman.github.io/from-screen-to-paper/`. No custom domain unless
   the owner asks for one. The repository is created when the plan reaches
   that point (Task 13), not before.
4. **Whether the unfinished site is public while it is being built.** The
   owner's answer "public, under my user" is read as yes: published from the
   start, marked "under arbete" on every page and hidden from search engines
   until release, so that he has a real address to test on his phone at the
   first gate. Confirmed by the owner on 2026-12-08, when the repository was
   created.
5. **The photographs.** The final selection is shown to the owner before
   release; the one used in the first slice is shown with that slice.
6. **The owner's time during the build.** The design needs him twice (§11.2):
   about half an hour after the first slice and about two hours before
   release. Everything else is done by agents.

## 13. Left to the builder

- Exact markup, class names, and file layout below the folders named here.
- The sampling method that turns the dye model into each paper's reach.
- The parameterisation of the dye and paper curves, within the acceptance test.
- Step sizes, ranges and default positions of controls, within principle 2.
- The wording of every text, within the tone, the limits and the fact register.
- Whether to add cross-page transitions as a progressive enhancement.

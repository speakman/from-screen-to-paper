# Brief: interactive learning tool — colour on screens vs. photo prints

Status: requirements gathered, nothing built. This brief is the shared input for
design proposals and research. Where it says "decided", treat it as fixed unless
you find a concrete reason it cannot work — then say so plainly.

## Purpose

A free, public, web-based, interactive learning tool that takes a beginner all
the way from "how colour works" to "the prints I get back from the photo lab look
the way I expected". It must explain how everything fits together: light and
colour, additive colour on screens, subtractive colour in print, why the two can
never be identical, and what to do in practice so that a print holds no surprises.

The honest promise is predictability, not identity: a print cannot match a
glowing screen, but the learner can learn to foresee the result. Because the tool
itself is viewed on an uncalibrated screen, every "this is what the print looks
like" example is a simulation, and the tool says so openly — this is a teaching
point, not a disclaimer.

## Audience

People who take photographs and send files to a photo lab to get prints for the
wall. Beginners at colour, not necessarily at photography. A typical trigger is
"my prints came back much darker than they looked on my screen". They use
photo-world tools and vocabulary (histogram, clipping warning, calibrated
monitor, lab ICC profile, soft proofing), not video/broadcast ones.

## Decided

**Tone and language**
- 100 % neutral and factual. No anecdotes, no personal framing, no
  video/broadcast perspective.
- Thorough but in plain language. Not dumbed down: correct terms are introduced
  and explained, never avoided.
- Swedish is the original language; English is written in the same work step.
  The English term is shown alongside the Swedish one where software menus are
  usually in English.
- All text is translatable. An SV/EN switch is always visible in the navigation
  bar. Switching language keeps the learner on the same step with all controls
  where they left them (both languages are rendered into the page; no reload).

**Shape**
- Short steps grouped into modules, so the first visit is not overwhelming.
  One idea per step: one interactive thing to manipulate, two or three sentences
  of text, and deeper explanation behind a click.
- Keep the amount of visible text low. Large blocks of text scare beginners.
  "Question mark" affordances and clickable terms reveal more on demand.
- Click/tap, never hover-only: the tool must work as well on a phone as on a
  computer.
- Terms open a short explanation and are collected in a glossary.
- Position in the course and chosen language are remembered in localStorage.
- Two entrances: from the beginning, or from a symptom ("my print came out too
  dark") that leads to the relevant steps.
- The interactive parts must be simple to use and, above all, highly
  pedagogical. This is the most important quality of the whole tool.

**Illustrations and images**
- Explanatory graphics are drawn by code (SVG/canvas) and computed from real
  colour maths, so they are exact, interactive, and take their labels from the
  same translation source as the text.
- No AI-generated images for explanatory figures or example photographs.
- Example photographs are real, CC0/public-domain, chosen for what each lesson
  needs (skin tones, saturated colours, deep shadows, neutral greys). A credits
  file records source and licence for each. Only web-sized versions live in the
  repository.

**Scope**
- Main track: photo lab prints (RGB workflow — the learner delivers RGB files,
  the lab converts).
- Ink and CMYK are explained as a principle (how subtractive colour works), but
  printing presses, prepress and print-ready PDF are out of scope.
- Brightness gets as much room as colour: "prints too dark" is mostly about
  luminance (the screen emits light, paper only reflects the light in the room),
  so screen brightness and viewing light are first-class topics.
- White balance and colour temperature are included, including the everyday
  confusion between "warm/cool" as a hue direction of a single colour (a warm red
  leans orange, a cool red leans blue) and "warm/cool" as the colour of light
  (Kelvin, where a higher number is bluer).

**Technology**
- Static site, public GitHub repository, published and used via GitHub Pages.
- Astro as static site generator: each step is its own page with a real URL
  (so troubleshooting can deep-link and a single step can be shared). GitHub
  Actions builds and deploys.
- Interactive parts are small, framework-free components (web standards).
- Colour maths lives in its own module with tests.
- A build check should fail when a text is missing in either language.
- Print simulation: the look of a print is precomputed offline from real paper
  ICC profiles into small lookup tables that the page applies (provided profiles
  with a suitable licence exist; otherwise a principled fallback is needed).
- Non-goal: a real soft-proofing tool where the visitor loads their own image
  and the lab's profile. The tool teaches; it does not replace soft proofing in
  the photo editor.

**Process**
- Planning now; implementation later by several AI coding agents working in
  parallel. The design must therefore be sliceable into independent units with
  frozen interfaces, on top of a small shared foundation.

## Curriculum outline (draft, open to correction)

```
A. Foundations
   1. Light and colour – why three primaries are enough
   2. The screen – colour from light (additive, RGB)
   3. The paper – colour from ink (subtractive, CMYK)
B. Why they differ
   4. Brightness and contrast – the screen emits, paper reflects the room's light
   5. Gamut – colours the screen can show but paper cannot (and vice versa)
   6. White light – colour temperature, white balance, warm and cool
   7. Colour spaces and profiles – same numbers, different colour
C. Doing it right
   8. Trust your screen – brightness, calibration, the room
   9. Read the image – histogram and clipping warning
  10. Preview the print – the lab's profile, paper types (soft proofing)
  11. Order – file format, colour space, the lab's auto-correction, test print
D. Troubleshooting – symptom → cause → the right step
   + Glossary
```

## Still to be designed

- Anatomy of a step page, navigation, progress display, visual style.
- The steps inside each module and the interactive demonstration for each.
- Content model, component contract, colour pipeline, lookup-table pipeline,
  testing strategy.
- How (and whether) to give program-specific guidance (where to find soft
  proofing etc. in common photo editors) without the content ageing badly.
- How deep to go on monitor calibration with and without a measuring device.
- A name for the tool.

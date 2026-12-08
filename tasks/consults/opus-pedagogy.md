# Pedagogy and interaction design: proposal (opus)

Scope: learning experience only. No code design. Numbers marked *(to verify)* must be checked
by the domain-facts proposal before any text ships.

---

## 1. Principles

1. **Predict, manipulate, then name.** Each step opens with a one-line question or task ("What
   happens if you add green to red?"). The term arrives after the experience.
   *Why:* a term attached to an effect the learner has just caused sticks. A definition given
   first does not. This puts a prompt slot above every demo and a "notice" slot below it.
2. **One control per step, two at most.** The control starts in a state where the first
   movement already shows the effect.
   *Why:* beginners stall when several controls compete for attention. This also limits each
   demo's scope, so each one can be built as an independent unit.
3. **Compare on the same screen; never claim an absolute.** Every "print" view sits next to its
   "screen" reference, or flips with it, on one shared neutral surround. Claims are relative
   ("darker than", "less saturated than"), never "this is what your print looks like".
   *Why:* on an uncalibrated screen, the only truthful statements are relative ones.
4. **Data carries the lesson; appearance is a bonus.** Where the colour itself cannot be trusted
   (gamut, colour spaces, wide-gamut colours), the demo shows positions, numbers and markers
   (hatching, arrows, overlays). It then still works on a poor screen and for a viewer with
   colour vision deficiency (roughly 8 % of men of Northern European descent *(to verify)*).
5. **The learner's own room is part of the lab.** Use real-world comparisons (a sheet of paper
   held next to the screen, the room lamp) before simulations, and feed the learner's result
   back into later simulations.
   *Why:* only the real comparison is guaranteed truthful.
6. **Every demo has a "notice" line.** After the first interaction, one sentence states what
   should have been seen.
   *Why:* when a screen or an eye cannot show the effect, the learner still gets the idea and is
   told why the effect may be invisible.
7. **Every theory step names its consequence for prints.** A fixed "I praktiken" line (one
   sentence) links forward to the practical step.
   *Why:* the audience came because of a print problem. Theory with no link back feels like a
   detour, and learners quit.
8. **Nothing is gated and everything resets.** Next is always active. Each control has a reset.
   State survives a language switch and a back navigation.
   *Why:* a learner who arrives through troubleshooting must not be blocked by steps they never
   saw.

---

## 2. Step page anatomy

### Phone (about 390 px)

```
┌──────────────────────────────────────┐
│ ≡  Kurs   B5 Gamut · 2/4     SV│EN   │ ← sticky top bar: map button, place, language
│ ●●●●○○○○○○○  (module progress dots)  │
├──────────────────────────────────────┤
│ Färger som papperet inte når         │ ← step title (H1)
│ ▶ Tryck på blomman. Vart tar         │ ← prompt: the task, 1 line, verb first
│   färgen vägen i tryck?              │
│ ┌──────────────────────────────────┐ │
│ │                                  │ │
│ │  DEMO STAGE                      │ │ ← fixed mid-grey surround, ~square,
│ │  (mid-grey surround, L*≈50)      │ │   full width minus 16 px
│ │                                  │ │
│ └──────────────────────────────────┘ │
│ [Skärm | Tryck]   ◀━━━━●━━━━▶  ↺     │ ← controls directly under the stage,
│                                      │   ≥44 px targets, reset at the end
│ ◉ Lägg märke till: den mättade …     │ ← notice line (appears after first use)
│                                      │
│ Body text, 2–3 sentences. ┄term┄     │ ← terms: dotted underline, tap → bottom sheet
│ is tappable.                         │
│ I praktiken: … → steg 10.4           │
│ ⊕ Mer om detta                       │ ← expands in place (accordion)
├──────────────────────────────────────┤
│ ‹ Föregående          Nästa: Och … › │ ← sticky bottom bar; Next names the next step
└──────────────────────────────────────┘
```

- **Term sheet** (phone): tapping a term opens a bottom sheet over the lower half of the page.
  It holds the Swedish term, the English term, 1–2 sentences, an optional small drawn figure,
  and "Öppna i ordlistan". The demo stays visible above the sheet.
- **Module map** (phone): `≡` opens a full-screen sheet. It lists modules with their steps,
  marks the current step and visited steps (✓), and offers two entrances at the top:
  "Från början" and "Felsökning". The glossary sits at the bottom of the sheet.
- **Order** follows "do first, read second": prompt, demo, controls, notice, text.

### Desktop

```
┌────────────────────────────────────────────────────────────────────────────┐
│ [Namn]     Kurs · Felsökning · Ordlista                            SV │ EN │
├──────────────────┬─────────────────────────────────────────────────────────┤
│ A Grunder        │ B Varför de skiljer sig · Gamut · steg 2 av 4  ●●○○     │
│   1 Ljus      ✓  │ Färger som papperet inte når                            │
│   2 Skärmen   ✓  │ ┌──────────────────────────────┐  ▶ Tryck på blomman…   │
│   3 Papperet  ✓  │ │                              │                        │
│ B Varför …       │ │  DEMO STAGE (mid-grey)       │  Body text 2–3         │
│   4 Ljusstyrka ✓ │ │  max ~640 px                 │  sentences, ┄term┄     │
│ ▸ 5 Gamut        │ │                              │                        │
│     ✓ ● ○ ○      │ └──────────────────────────────┘  ◉ Lägg märke till …   │
│   6 Vitt ljus    │ [Skärm | Tryck]  ◀━━━●━━━▶  ↺    I praktiken: … →       │
│   7 Färgrymder   │                                  ⊕ Mer om detta         │
│ C Gör rätt …     │                                  ┌ term popover ──────┐ │
│ D Felsökning     │                                  │ anchored to term   │ │
│ Ordlista         │                                  └────────────────────┘ │
│                  │ ‹ Föregående                         Nästa: Och tvärtom › │
└──────────────────┴─────────────────────────────────────────────────────────┘
```

- Desktop term popovers anchor to the term and open by click. They close on Escape or a click
  outside. Nothing opens on hover.
- Arrow keys ← → move to the previous and next step, but only when focus is not on a control.

### How the learner always knows where they are and what to do

- **Where:** the module letter and number, the module name and "steg n av m" are always visible
  (top bar on phone, breadcrumb on desktop). Steps already visited carry ✓ in the map.
- **What to do:** the prompt line always starts with a verb ("Dra", "Tryck", "Jämför"). The
  Next button names the next step's title, so moving on is a decision the learner can read.
- **Troubleshooting path:** a learner who arrived from a symptom sees a banner instead of the
  breadcrumb: "Felsökning: Mörka utskrifter · 2 av 4 · Tillbaka till listan". Next and Previous
  then follow the troubleshooting path, not the course. A link offers "Fortsätt kursen härifrån".
- **Return visits:** the start page offers "Fortsätt där du var: 5.2 Gamut-kartan" (from
  localStorage) as the primary button.

### Visual style rules for a tool that teaches colour

- **The interface is achromatic.** Chrome, text, buttons, focus rings and progress use greys,
  black and white only. All chromatic colour on the page belongs to a demo.
  *Why:* a coloured accent next to a demo shifts how the demo is seen, through simultaneous
  contrast and adaptation.
- **State is shown without colour.** Use shape, weight, icons and words: ✓, ●, outlines,
  "rätt / inte än". Never red/green for right/wrong.
- **The demo stage has a fixed mid-grey surround** (about sRGB #777777, L\*≈50). It has a
  1 px darker border and at least 12 px of grey around any print simulation. Every learner
  sees every demo on the same surround, so the module 4 lesson about surround holds inside the
  tool.
- **The UI never uses pure white (#FFF).** The page background is a light neutral grey (about
  #EEEEEE). Simulated paper white must not sit next to a brighter UI white, or it reads as
  dirty grey.
- **Print-simulation mode dims the chrome.** While a "Tryck" view is active, the chrome around
  the stage fades to mid-grey. The surround then matches a print on a wall rather than a print
  pasted onto a lit page.
- **One light theme; no dark theme.** A dark surround makes images look brighter and lower in
  contrast than they will on paper on a wall *(magnitude to verify; the direction of the
  surround effect is standard colour appearance)*. That bias is the core of the "too dark
  prints" problem, so the tool should not train the eye on it. It also keeps demos comparable
  between learners. `prefers-color-scheme: dark` is deliberately ignored, and the "Mer" text of
  step 4.4 explains why.
- **Photo-editor conventions are shown as they appear.** Clipping overlays and gamut warnings
  use the colours and patterns of common photo editors inside the stage, and are labelled, so
  learners recognise them later.

---

## 3. Modules and steps

Format: **id**: idea / demo (manipulate, changes, notice) / corrects / terms / SV text.
★ = signature demo, described in detail in 3.1.

**I propose a step 0 (`skarmen-du-tittar-pa`)** before module 1, on one page. It asks the
learner to turn off auto-brightness and Night Shift / True Tone / blue-light filters for this
session. It says once, plainly, that every print view in the tool is a simulation on an
uncalibrated screen, and why that makes comparisons the method. SV: *"Alla bilder av 'tryck' i
det här verktyget är simuleringar på en skärm som ingen har kalibrerat. Därför jämför vi alltid
två saker på samma skärm i stället för att påstå hur något ser ut."*

### A1 Ljus och färg: varför tre räcker (nästan)

Goal: after this the learner can explain that colour is the eye's response to light, and why
three primaries can match most colours but not all.

- **1.1 `spektrum`**: Light is a mix of wavelengths.
  Demo: drag a narrow band along a drawn spectrum (380–700 nm). A patch shows the approximate
  colour, and a label says "ungefärlig, skärmen kan inte visa rena spektralfärger".
  Corrects: "colour is a property of the object alone."
  Terms: våglängd, spektrum, nanometer (nm).
  SV: *"Ljus består av strålning med olika våglängder. Vi uppfattar våglängder mellan ungefär
  380 och 700 nanometer som färger. Färgen på skärmen här är en ungefärlig återgivning: rena
  spektralfärger går inte att visa på en skärm."*
- **1.2 `tre-tappar`**: The eye has three cone types and sends only three signals.
  Demo: the same band slider. Three bars (L, M, S) show the cone responses as the band moves.
  Notice: every colour becomes three numbers.
  Terms: tappar (cones), L-, M-, S-tappar.
  SV: *"Näthinnan har tre sorters tappar som är känsliga för långa, mellanlånga och korta
  våglängder. Allt ögat skickar vidare om färg är hur starkt varje sort reagerar: tre tal."*
- **1.3 `metamerism`**: Different light can look identical.
  Demo: the left patch is one yellow wavelength. The right patch is a red plus a green light,
  each with a slider; the learner balances them until the cone bars match. A spectrum plot
  under each patch shows that the two spectra differ.
  Notice: the screen itself produces yellow this way.
  Terms: metamerism, primärfärger.
  SV: *"Två helt olika ljusblandningar kan ge tapparna samma tre signaler. Då ser de likadana
  ut. Det kallas metamerism, och det är det som gör att skärmar och tryck alls fungerar."*
- **1.4 `nastan-alla`**: Three real primaries cannot match every colour.
  Demo: an outline of the spectral locus (horseshoe) with a triangle; drag its three corners.
  The covered share updates. No triangle covers the whole horseshoe.
  Corrects: "RGB can make every colour."
  Terms: kromaticitetsdiagram (shown once, kept in "Mer").
  SV: *"Med tre primärfärger kan man blanda fram de flesta färger, men aldrig alla. Varje
  apparat som återger färg har därför gränser, och de gränserna skiljer sig mellan skärm och
  papper."*

### A2 Skärmen: färg av ljus

Goal: after this the learner can explain how a screen mixes red, green and blue light, and that
RGB numbers do not fix how bright something is.

- **2.1 `subpixlar`**: A screen is a grid of red, green and blue light points.
  Demo: pinch or tap-zoom into a photo; at the deepest zoom, drawn subpixels with their
  intensities.
  "Mer": look at your own screen through the phone camera's zoom, which is real and truthful.
  Terms: pixel, subpixel.
  SV: *"Varje bildpunkt på skärmen består av tre små ljuskällor: röd, grön och blå. På normalt
  avstånd smälter de ihop till en färg."*
- **2.2 `ljusblandning` ★**: Additive mixing.
  Terms: additiv färgblandning, RGB, kanalvärde.
  SV: *"Skärmen skapar färg genom att lägga ihop ljus. Rött och grönt ljus blir gult, och alla
  tre fullt påslagna blir vitt. Mer ljus ger alltid en ljusare färg."*
- **2.3 `siffror-ar-inte-ljusstyrka`**: The same RGB numbers at different screen brightness.
  Demo: a "skärmens ljusstyrka" slider scales the whole 2.2 scene, while the RGB readout stays
  the same.
  Notice: the file says nothing about how bright the screen is.
  Terms: luminans, cd/m².
  SV: *"Siffrorna i bildfilen anger andelar av skärmens maximala ljus, inte en bestämd
  ljusstyrka. Samma fil ser ljusare ut på en skärm som är uppskruvad."*
  I praktiken: → 8.1.
- **2.4 `tonkurva`**: 0–255 is not linear in light.
  Demo: drag along a grey ramp. A bar shows the relative light emitted: value 128 gives about
  22 % of the light of 255 under the sRGB curve.
  Notice: half the number is not half the light.
  Terms: tonkurva, gamma.
  SV: *"Värdena 0–255 är fördelade efter hur ögat uppfattar ljushet, inte efter mängden ljus.
  Värdet 128 ger därför bara ungefär en femtedel av det fulla ljuset."*

### A3 Papperet: färg av färgämnen

Goal: after this the learner can explain that a print only reflects room light and that its
colours come from dyes or inks that remove parts of that light.

- **3.1 `papper-lyser-inte`**: Paper emits nothing.
  Demo: a lamp slider over a drawn print; at zero light the print is black.
  Corrects: "the print has its own brightness."
  Terms: reflektans.
  SV: *"Ett papper avger inget eget ljus. Det kastar tillbaka en del av ljuset som träffar det,
  och utan ljus i rummet finns ingen bild att se."*
- **3.2 `filter` ★**: Subtractive mixing.
  Terms: subtraktiv färgblandning, cyan, magenta, gul, färgämne, bläck.
  SV: *"Färgämnen fungerar som filter som tar bort delar av ljuset. Cyan tar bort rött, magenta
  tar bort grönt och gult tar bort blått. Det som blir kvar och studsar tillbaka är färgen du
  ser."*
- **3.3 `vitt-ar-papperet`**: Paper white is the brightest a print can be.
  Demo: an ink-amount slider for a highlight, plus three paper tints (bright white with optical
  brighteners, natural white, warm).
  Notice: highlights cannot be brighter than bare paper.
  Terms: papperets vithet, optiska vitmedel.
  SV: *"Det ljusaste en utskrift kan visa är papperet utan färg. Papperets egen ton blir därför
  bildens vita, oavsett vad filen säger."*
- **3.4 `svart-ar-inte-svart`**: The darkest a print can be still reflects light.
  Demo: stack dye layers to maximum. A readout shows "reflekterar ca 1 %" at density 2.0
  (which follows from D = −log₁₀ R).
  Terms: densitet, Dmax, svärta, K.
  SV: *"Även den mörkaste färgen på papper reflekterar en liten del av ljuset. Därför har en
  utskrift ett mycket mindre avstånd mellan ljusaste och mörkaste än en skärm i ett mörkt
  rum."*
- **3.5 `fotopapper`**: How a lab print is made.
  Demo: tappable cross-section of photographic paper (three dye layers exposed by light) beside
  an inkjet print with several inks.
  Corrects: "the lab prints CMYK like a press."
  Terms: fotopapper, bläckstråleskrivare.
  SV: *"Fotolabb skriver oftast ut på fotopapper med tre lager färgämnen som exponeras med ljus,
  eller med bläckskrivare som har fler än fyra bläck. Principen är densamma: färgämnen som
  filtrerar ljus. Labbet sköter omvandlingen från dina RGB-filer."* *(verify current lab
  technology mix)*

### B4 Ljusstyrka och kontrast

Goal: after this the learner can explain why a print looks darker than the screen, and can
judge their own screen brightness against paper.

- **4.1 `papperstestet` ★**: The screen versus a real sheet of paper.
  Terms: papperets vithet (repeated), ljusstyrka.
  SV: *"Håll ett vitt papper bredvid skärmen och dra reglaget tills den vita ytan är lika ljus
  som papperet. De flesta skärmar är mycket ljusare än papper i rummets ljus, och då ser alla
  bilder ljusare ut än de blir i tryck."*
- **4.2 `rummets-ljus` ★**: Print brightness follows the room.
  Terms: belysningsstyrka, lux.
  SV: *"Hur ljus en utskrift ser ut beror helt på ljuset som faller på den. Skärmen lyser lika
  starkt i ett mörkt rum som i ett ljust, men papperet gör det inte."*
- **4.3 `kontrastomfang`**: Prints compress the dark end.
  Demo: a toggle "Skärm / Blankt papper / Matt papper" on a low-key photo and a step wedge.
  Dark steps merge, more on matte.
  Terms: kontrastomfång, svartpunkt.
  SV: *"Mellan papperets vita och dess mörkaste svärta ryms färre urskiljbara tonsteg än på en
  skärm. Mörka detaljer smälter ihop först, och mest på matt papper."*
- **4.4 `omgivningen`**: The surround changes how bright an image looks.
  Demo: the same photo on a black, mid-grey and white surround (three tap buttons).
  Notice: on black it looks lighter.
  Truthful on any screen: it is a perceptual effect happening live.
  Terms: omgivning, simultankontrast.
  SV: *"Samma bild ser ljusare ut mot svart bakgrund än mot vit. Ett mörkt redigeringsprogram i
  ett mörkt rum får därför bilden att verka ljusare än den kommer att se ut på en vägg."*
- **4.5 `varfor-morkt`**: Synthesis.
  Demo: three switches (bright screen, dim room, matte paper) each widen a drawn gap between a
  "screen" bar and a "print" bar. Each switch links to its step.
  SV: *"Mörka utskrifter har sällan ett enda skäl. Oftast samverkar en för ljus skärm, för lite
  ljus på utskriften och papperets mindre kontrastomfång."*

### B5 Gamut: färger som inte går att trycka

Goal: after this the learner can say which kinds of colours fall outside a print's range, and
what happens to them.

- **5.1 `utanfor`**: Some screen colours do not exist on paper.
  Demo: a saturated photo; the toggle "Markera färger utanför papperets omfång" hatches those
  pixels.
  Terms: färgomfång (gamut), gamutvarning.
  SV: *"Vissa färger som skärmen kan visa går inte att återskapa med färgämnen på papper. Ofta
  är det mycket mättade, ljusa färger: klarblått, neonrosa, starkt orange."* *(verify which hues
  are typical for lab papers)*
- **5.2 `gamut-kartan` ★**: Gamut depends on lightness.
  Terms: CIELAB, ljushet (L\*), kroma, nyans.
  SV: *"Kartan visar alla färger med en viss ljushet. Den yttre linjen är vad en vanlig skärm
  (sRGB) når, den inre vad papperet når. Ändra ljusheten: papperets område krymper snabbast
  nära vitt och nära svart."*
- **5.3 `och-tvartom`**: Paper reaches some colours that sRGB cannot.
  Demo: the same map with the regions where the paper outline lies outside sRGB marked. They are
  drawn hatched and labelled "kan inte visas på din skärm".
  SV: *"Gränserna överlappar inte helt. Vissa cyanblå och gröna toner kan tryckas men inte
  visas på en sRGB-skärm. Därför syns de här bara som en markering."* *(verify per profile)*
- **5.4 `vad-hander`**: Out-of-gamut colours are clipped or compressed.
  Demo: a saturated gradient strip with a toggle "Relativ kolorimetrisk / Perceptuell". The
  first flattens into a band; the second compresses smoothly at the cost of overall saturation.
  Terms: renderingsavsikt (Rendering Intent), perceptuell (Perceptual), relativ kolorimetrisk
  (Relative Colorimetric).
  SV: *"Färger utanför omfånget måste flyttas in. Antingen klipps de till närmaste möjliga färg,
  så att detaljer kan försvinna, eller så trycks alla färger ihop lite för att behålla
  övergångarna."*

### B6 Vitt ljus: färgtemperatur och vitbalans

Goal: after this the learner can explain colour temperature in kelvin, tell the two meanings of
"warm/cool" apart, and set white balance on a neutral reference.

- **6.1 `kelvin`**: Light sources have different colours; a higher K is bluer.
  Demo: a K slider (2000–10000 K) tints a drawn paper sheet and a lamp icon. Labels mark
  "glödlampa ~2700 K" and "dagsljus ~5000–6500 K".
  Corrects: "warm = high temperature."
  Terms: färgtemperatur, kelvin (K).
  SV: *"Vitt ljus kan dra åt gult eller åt blått. Färgtemperaturen anges i kelvin, och ju
  högre tal, desto blåare ljus. Det ljus vi kallar varmt har alltså en låg siffra."*
- **6.2 `ogat-anpassar-sig`**: Adaptation hides the colour of light.
  Demo: the stage fills with a warm tint for 20 s while the learner looks at a dot, then switches
  to neutral grey, which now looks bluish. A second toggle puts the same grey patch on warm and
  cool surrounds.
  Truthful: both effects happen in the viewer's own eye.
  Terms: kromatisk adaptation.
  SV: *"Ögat ställer om sig efter det ljus som finns. Ett papper ser vitt ut både i lampljus och
  i dagsljus, trots att ljuset som når ögat skiljer sig tydligt."*
- **6.3 `vitbalans` ★**: White balance and the inverted kelvin slider.
  Terms: vitbalans (White Balance), temperatur (Temp), nyans (Tint), gråkort.
  SV: *"Vitbalansen talar om för programmet vilket ljus bilden togs i, så att det kan
  kompenseras. Om du anger ett högre kelvintal blir bilden därför varmare, inte kallare."*
- **6.4 `tva-sorters-varm`**: Two meanings of warm/cool.
  Demo: two panels. Left: one red swatch slides from "kall röd" (towards blue) to "varm röd"
  (towards orange). Right: the 6.1 K slider.
  Notice: one is about a single colour's hue, the other about the light.
  SV: *"'Varm' och 'kall' används på två sätt. Om en färg betyder det att nyansen drar åt orange
  eller åt blått. Om ljus betyder det färgtemperatur, där varmt ljus har lågt kelvintal."*
- **6.5 `betraktningsljus`**: The print takes on the lamp's colour.
  Demo: a simulated print under four lamps (2700 K, 4000 K, daylight, low-CRI LED). Each lamp
  shows its spectrum curve.
  Terms: betraktningsljus, D50, färgåtergivningsindex (CRI, Ra).
  SV: *"En utskrift har ingen egen färg utan ljuset. Bedöm den i jämnt, neutralt ljus med högt
  färgåtergivningsindex; en lampa med ojämnt spektrum kan få vissa färger att skifta."*
  Honesty note: the low-CRI case needs spectral data. If none is available, show only the
  spectrum curves and say so.

### B7 Färgrymder och profiler

Goal: after this the learner can explain why the same RGB numbers look different on different
devices, and what an embedded profile does.

- **7.1 `samma-siffror`**: The same numbers give different colours.
  Demo: one RGB triple; three dots on an a\*b\* map for "sRGB-skärm", "bred gamut-skärm" and
  "enkel laptopskärm". Positions carry the lesson, not the swatches.
  SV: *"Siffrorna 200, 40, 40 betyder bara 'mycket rött, lite grönt och blått'. Hur rött det
  blir beror på vilka röda, gröna och blå ljuskällor apparaten har."*
- **7.2 `fargrymd`**: A colour space gives numbers a fixed meaning.
  Demo: tabs sRGB / Adobe RGB (1998) / Display P3 move their triangles; the same triple's dot
  moves.
  Terms: färgrymd (Color Space), sRGB, Adobe RGB, Display P3.
  SV: *"En färgrymd är en överenskommelse om vad siffrorna betyder. Med färgrymden angiven har
  varje RGB-värde en bestämd färg, oberoende av skärm."*
- **7.3 `profilen-foljer-med` ★**: An embedded profile tells the reader which space the numbers
  are in.
  Terms: ICC-profil, inbäddad profil (Embed Color Profile).
  SV: *"Filen bär med sig sin färgrymd som en inbäddad ICC-profil. Saknas den gissar programmet
  eller labbet, oftast på sRGB, och då blir en Adobe RGB-bild blekare."*
- **7.4 `tilldela-konvertera`**: Assigning and converting are opposites.
  Demo: two buttons, "Tilldela profil" (Assign Profile) and "Konvertera till profil" (Convert
  to Profile). They show the photo and the RGB readout of one pixel.
  Notice: assigning keeps the numbers and changes the look; converting keeps the look and
  changes the numbers.
  SV: *"Att tilldela en profil byter betydelse på siffrorna, så bilden ändras. Att konvertera
  räknar om siffrorna så att bilden ser likadan ut i den nya färgrymden."*
- **7.5 `kedjan`**: The profile chain.
  Demo: tappable diagram: kamera → fil (färgrymd) → skärmprofil → skärm; fil → labbets
  skrivarprofil → papper. Tapping a link highlights what it converts.
  SV: *"Från kamera till utskrift översätts färgen flera gånger. Varje översättning kräver att
  man vet vad siffrorna betyder på båda sidor, och det är vad profilerna beskriver."*

### C8 Lita på skärmen

Goal: after this the learner can set screen brightness for print work, check shadow and
highlight rendering, and know what calibration does and does not need.

- **8.1 `ljusstyrka-for-tryck`**: Set the brightness to match paper.
  Demo: the 4.1 paper test again, now with checklists for macOS, Windows, iOS and Android
  (auto-brightness, Night Shift, True Tone). A common target is about 80–120 cd/m² in a
  normally lit room *(to verify)*.
  Terms: autoljusstyrka.
  SV: *"Ställ ljusstyrkan så att skärmens vita ungefär motsvarar ett vitt papper i rummet där du
  redigerar. Stäng av automatisk ljusstyrka och nattläge så att den inte ändras medan du
  arbetar."*
- **8.2 `testa-skarmen`**: Check shadows and highlights.
  Demo: patches 0–20 and 235–255 in steps of 2 *(step size to verify)*. The learner taps the
  first patch they can tell from its neighbour, and the result is shown. This tests the
  learner's real screen, so it is truthful.
  SV: *"Om du inte kan skilja de mörkaste rutorna åt döljer skärmen detaljer i skuggorna. Då kan
  du inte bedöma om skuggorna klarar sig i tryck."*
- **8.3 `kalibrering`**: Calibration and profiling need a measuring device.
  Demo: diagram of a colorimeter on a screen; tap "kalibrera" (set to target) and "profilera"
  (measure and describe). No fake before/after image.
  Corrects: "I can calibrate colour by eye."
  Terms: kalibrering, profilering, kolorimeter.
  SV: *"Kalibrering ställer in skärmen mot ett mål, profilering mäter hur den faktiskt visar
  färger. Ljusstyrka kan du ställa in med ögat och ett papper, men färgen kräver ett
  mätinstrument."*
- **8.4 `rummet`**: The room around the screen.
  Demo: a drawn room with toggles (window behind or beside the screen, lamp colour, wall
  colour). Each toggle shows a consequence line.
  SV: *"Starkt eller färgat ljus på skärmen och färgade väggar påverkar hur du uppfattar
  bilden. Dämpat, neutralt ljus och en lampa för att titta på utskrifter räcker långt."*
- **8.5 `telefon-och-hdr`**: Phones and HDR photos.
  Demo: relative brightness bars: phone at full brightness, HDR highlights, laptop, print in a
  living room. Bars are relative; numbers are marked approximate.
  Corrects: "my phone shows how the photo really looks."
  Terms: HDR.
  SV: *"Mobiler visar ofta bilder med mycket hög ljusstyrka, och HDR-bilder kan ha högdagrar som
  är ljusare än skärmens vanliga vita. Inget papper kan återge det, så jämför aldrig en
  utskrift med mobilen på full styrka."*

### C9 Läs bilden

Goal: after this the learner can read a histogram and clipping warning, and judge tones by
numbers rather than by an untrusted screen.

- **9.1 `histogram`**: The histogram is independent of the screen.
  Demo: an exposure slider moves the histogram live. Tapping a histogram region highlights
  those pixels in the photo, and tapping the photo marks the pixel's place in the histogram.
  Truthful: pure data.
  Terms: histogram, tonomfång, skuggor, mellantoner, högdagrar.
  SV: *"Histogrammet visar hur många bildpunkter som har varje ljushet. Det räknas från filen,
  inte från skärmen, och är därför lika sant på alla skärmar."*
- **9.2 `klippning`**: Clipped areas have no detail.
  Demo: the exposure slider plus a toggle for the clipping warning in the common editor
  convention.
  Terms: klippning (Clipping), klippningsvarning.
  SV: *"När ljusa partier når 255 i alla kanaler finns ingen detalj kvar där, och i tryck blir
  de rent papper. Klippningsvarningen markerar sådana områden."*
- **9.3 `skuggor-i-tryck`**: Tones that are separate on screen may merge in print.
  Demo: the histogram with a shaded band "tonerna här kan smälta ihop på matt papper"
  *(thresholds to verify per paper)*, and a "lyft skuggorna" slider.
  SV: *"De mörkaste tonerna som skärmen skiljer åt kan bli en enda svärta på papper. Lyft
  skuggorna något om detaljerna där är viktiga."*
- **9.4 `mat-med-pipetten`**: Measure neutrality and skin by numbers.
  Demo: tap the image to read RGB. A neutral grey shows R≈G≈B, with an indicator of which
  channel dominates.
  Terms: färgpipett, neutral.
  SV: *"En neutral grå yta har nästan samma värde i R, G och B. Att mäta är säkrare än att lita
  på en okalibrerad skärm när du vill veta om en bild har ett färgstick."*

### C10 Förhandsgranska trycket (skärmkorrektur)

Goal: after this the learner can say what soft proofing simulates, why it needs the lab's
profile, and how to adjust a copy for print.

- **10.1 `skarmkorrektur` ★**: Simulating paper on screen.
  Terms: skärmkorrektur (Soft Proofing), simulera papper och bläck (Simulate Paper and Ink).
  SV: *"Skärmkorrektur räknar ut hur bilden kommer att se ut på ett visst papper och visar det
  på skärmen. Resultatet ser nästan alltid mattare och mörkare ut, och det är just det som är
  poängen."*
- **10.2 `papperstyper`**: Paper surface changes contrast and gamut.
  Demo: Blank / Halvmatt (Luster) / Matt selector. The gamut map outline and the step wedge
  update.
  Terms: blankt, halvmatt, matt papper.
  SV: *"Blankt papper ger djupast svärta och störst färgomfång men speglar ljus. Matt papper ger
  mjukare svärta och mindre mättade färger."*
- **10.3 `labbets-profil`**: The profile belongs to the printer and paper.
  Demo: 7.5's chain with the lab-profile slot; swapping paper swaps the profile.
  Terms: skrivarprofil, labbprofil.
  SV: *"Labbets ICC-profil beskriver en viss skrivare med ett visst papper. Många labb erbjuder
  profilen för nedladdning; den används bara för skärmkorrektur, inte för att konvertera filen
  du skickar, om inte labbet ber om det."* *(verify common lab practice)*
- **10.4 `justera-for-tryck`**: Adjust a copy until the simulation keeps what matters.
  Demo: target task "behåll detaljerna i den mörka jackan". Two sliders (skuggor, ljusstyrka)
  act on the simulated print, and the code checks success with a tolerance.
  SV: *"Gör en kopia för tryck och justera den medan skärmkorrekturen är på. Målet är inte att
  simuleringen ska likna skärmbilden, utan att det viktiga syns."*
- **10.5 `i-ditt-program`**: Where to find it.
  Content: a table of the English menu names (Soft Proofing, Proof Setup, Simulate Paper and
  Ink) with a "kontrollerad: månad år" stamp. No screenshots.
  SV: *"Funktionen heter olika i olika program, men de flesta menyer använder engelska ord som
  'Soft Proofing' eller 'Proof Setup'."*

### C11 Beställ

Goal: after this the learner can export and order a file so that the lab's result is
predictable, and verify it with a test print.

- **11.1 `filformat`**: JPEG at high quality is enough; low quality causes banding.
  Demo: a JPEG quality slider on a sky gradient, with zoom.
  Terms: JPEG, TIFF, bitdjup, bandning.
  SV: *"De flesta labb tar emot JPEG eller TIFF. Spara JPEG i hög kvalitet; låg kvalitet kan ge
  synliga trappsteg i jämna ytor som himmel."*
- **11.2 `exportera-farg`**: Export in the space the lab asks for, with the profile embedded.
  Demo: a small decision tree ("Vad säger labbet?" sRGB / Adobe RGB / vet ej). The outcome
  shows the 7.3 photo pair.
  SV: *"Om labbet inte säger något annat: exportera i sRGB med profilen inbäddad. Det är vad de
  flesta labb förutsätter."* *(verify)*
- **11.3 `autokorrigering`**: The lab may "correct" your image.
  Demo: an intentionally dark, moody photo; the toggle "labbets automatik" brightens and
  neutralises it. Labelled illustration.
  Terms: autokorrigering.
  SV: *"Många labb justerar bilder automatiskt. Det hjälper okorrigerade mobilbilder men kan
  förstöra en bild du redan har bearbetat; be om utskrift utan korrigering om det går."*
- **11.4 `testutskrift`**: A small test print closes the loop.
  Demo: a downloadable reference file, code-drawn (grey wedge, saturated patches) plus a CC0
  skin-tone photo, and a comparison checklist (light, distance, screen at the paper-test
  level).
  SV: *"Beställ en liten testutskrift av en referensbild innan en stor beställning. Jämför den
  med skärmen i bra ljus; skillnaden visar hur din skärm och ditt labb förhåller sig."*

### D Felsökning: see section 4.

### 3.1 Signature demos in detail

**S1 · 2.2 `ljusblandning`**
- What the learner manipulates: three sliders (R, G, B, 0–255), drawn as three overlapping
  light discs on black. Overlaps show the sums, and a readout shows the numbers. Default is
  R=255, G=0, B=0, prompt "Vad blir rött + grönt?".
- Extremes: all at 0 gives black (the stage shows "inget ljus"). All at 255 gives the brightest
  white the screen can make. Equal values give neutral grey.
- Notice: the overlap is always lighter than either disc.
- Truthful: the screen is literally performing additive mixing, so the demo cannot lie about
  the principle. Exact hues vary between screens, but the lesson does not depend on them.
  sRGB-only screens are fine.

**S2 · 3.2 `filter`**
- What the learner manipulates: a simplified spectrum strip (drawn in thirds: blue, green, red)
  lit from above, three draggable filter layers (C, M, Y) with density sliders, and the
  remaining spectrum and the resulting patch below.
- Extremes: no layers gives white paper. One layer at full removes one third. All three at full
  give a near-black patch with a readout "reflekterar ca 1 %" *(to verify)*.
- Truthful: the lesson is carried by the spectrum bars (what is removed). The patch colour is a
  bonus and labelled approximate. sRGB-only is fine.
- "Mer": real dyes do not cut cleanly into thirds; why a K layer exists on presses.

**S3 · 4.1 `papperstestet`**
- What the learner manipulates: the stage turns into a large white patch on a grey surround.
  The learner holds a white sheet next to the screen and drags one slider (screen-white
  percentage) until the patch looks as bright as the paper.
- Result: stored as `paperWhiteLevel` and reused by 4.2, 10.1 and 8.1 ("din papperstestnivå").
- Extremes: at 100 %, if the patch is still darker than the paper, the screen is too dim for
  the room (bright daylight). The tool then says so and suggests raising brightness or reducing
  room light. At very low values the learner is told the room may be dim.
- Optional "Mer": match colour too, using a warm–cool slider. The result reveals the room
  light's colour relative to the screen white, which is the bridge to module 6.
- Truthful: this is the most truthful demo in the tool. It uses the real screen, the real room
  and real paper, and it reports a relative level, never cd/m². It depends on auto-brightness
  being off, which is checked in step 0.

**S4 · 4.2 `rummets-ljus`**
- What the learner manipulates: one illuminance slider with labelled stops (kvällsbelysning,
  vardagsrum, kontor, vid fönster, molnig dag ute; lux values *to verify*). Below it, two
  frames: "Skärm" (fixed) and "Utskrift" (scaled by the light).
- The anchor: with a paper-test result, the stop "ditt rum nu" sits where the learner matched
  paper, and other stops scale relatively to it. Without one, an assumed screen white is used
  and labelled as an assumption.
- Extremes: at the low end the print sinks towards black while the screen frame is unchanged.
  At the high end the print would be brighter than the screen can show. It is then capped at
  screen white with a hatched band and the label "papperet är nu ljusare än din skärm kan visa".
- Truthful: only ratios are claimed, and the display limit is stated rather than hidden.
  sRGB-only is fine.

**S5 · 5.2 `gamut-kartan`**
- What the learner manipulates: an a\*b\* plane at one lightness, with a lightness slider
  (L\* 5–95) and the photo from 5.1 beside it. Outlines show sRGB and the chosen paper.
  Tapping a pixel places a dot on the map and, if it is outside the paper outline, an arrow to
  where it lands under the active rendering intent.
- Extremes: near L\*=95 and L\*=5 both outlines shrink. The paper's shrinks faster, so light
  saturated colours (pale cyan, bright yellow) fall out first *(verify for the chosen
  profile)*. At mid-lightness the shapes differ most in direction, not just in size.
- Why a\*b\* slices instead of an xy chromaticity diagram: xy hides lightness, and print gamut
  problems depend strongly on lightness. Keep xy only in 1.4.
- Truthful: the map fill paints only sRGB colours, the same for everyone. Areas outside sRGB
  are drawn hatched neutral with "kan inte visas här". Wide-gamut screens are deliberately not
  given a richer fill, so all learners see the same lesson.

**S6 · 7.3 `profilen-foljer-med`**
- What the learner manipulates: one photo stored as Adobe RGB, with a three-way toggle:
  "läst med inbäddad profil" (correct), "profil borttagen, tolkas som sRGB" (dull), and the
  reverse case "sRGB-fil tolkad som Adobe RGB" (oversaturated). A pixel readout shows the
  numbers unchanged across all three.
- Extremes: the dull case is the realistic lab failure. The oversaturated case is shown to
  make the symmetry clear.
- Truthful: pick a photo whose correct rendering fits inside sRGB. The correct and dull
  renderings are then both exactly displayable on any sRGB screen, and the difference between
  them is real. The oversaturated case may clip on sRGB, which is acceptable because it is
  labelled as an exaggerated error.

**S7 · 10.1 `skarmkorrektur`**
- What the learner manipulates: a photo with a toggle "Skärm / Simulerat tryck" (flip on phone,
  side by side on desktop), a paper selector, and "Simulera papperets vithet" (on by default).
  The chrome dims while the print view is shown.
- Extremes: with paper-white simulation off, only gamut and contrast change and the image looks
  close to the screen version. With it on, the whites drop to the paper level (from the paper
  test when available), and the learner sees why the editor's proof looks "flat". Matte paper
  is the most extreme.
- Truthful: the simulation is a lookup from real paper profiles, applied to sRGB. It is shown
  only relative to its own screen version on the same screen, with the permanent label
  "Simulering: visar skillnaden, inte exakt resultat". No absolute claim is made.

**S8 · 6.3 `vitbalans`**
- What the learner manipulates: a photo with a grey card under warm light. There is a
  "Temperatur" slider (2000–10000 K) and a "Nyans" slider, plus a pipette: tapping the grey
  card neutralises the image. A readout shows R, G and B on the card.
- Extremes: at 2000 K the image turns strongly blue (the program compensates for very warm
  light). At 10000 K it turns orange.
- Notice, shown explicitly: the editor slider runs the opposite way to the light. A higher
  number means you are telling the program the light was bluer.
- Truthful: neutrality is shown in numbers (R≈G≈B), so the lesson holds even if the screen has
  a colour cast.

---

## 4. Troubleshooting entrance

**Interaction.** The entrance offers a list of symptoms, written in the learner's words. Picking
one may add one triage question (one tap), then shows the causes, ranked, each as a card: cause,
a one-line check, and "Visa stegen" (start path). The path mode is described in section 2. The
recommended fix sits at the top of the symptom page so a hurried learner gets it without the
steps.

| Symptom (SV, as phrased) | Likely causes, ranked | Steps | One-line fix |
|---|---|---|---|
| "Utskriften blev mycket mörkare än på skärmen" | 1 screen too bright; 2 dim viewing light; 3 dark tones merged (matte); 4 dark UI or room while editing | 4.1, 4.2, 4.3, 4.4, 8.1, 10.1 | Lower the screen to your paper-test level and judge prints in good light; soft-proof before ordering. |
| "Färgerna blev matta/bleka" | 1 colours outside paper gamut; 2 profile missing or wrong (Adobe RGB read as sRGB); 3 matte paper; 4 compared against a wide-gamut phone | 5.1, 5.2, 7.3, 11.2, 10.2 | Export sRGB with the profile embedded; expect vivid colours to soften; soft-proof. |
| "Utskriften har ett färgstick (för gul/blå/röd)" | Triage: "Ser du det i alla ljus?" 1 viewing light colour; 2 screen colour (Night Shift/True Tone, uncalibrated); 3 white balance in the file; 4 lab correction | 6.5, 8.1, 9.4, 6.3, 11.3 | Look at the print in daylight-like light; measure neutrals with the pipette; turn off screen colour filters. |
| "Hudtoner ser konstiga ut" | 1 white balance/tint; 2 lab auto-correction; 3 screen colour | 6.3, 9.4, 11.3 | Neutralise on a grey reference and ask the lab for no correction. |
| "Detaljerna i skuggorna försvann" | 1 paper's limited contrast; 2 screen hides shadows (too bright, or crushed blacks); 3 clipped in file | 4.3, 8.2, 9.3, 10.4 | Lift shadows slightly in a print copy while soft-proofing. |
| "Ljusa partier blev bara vitt papper" | 1 clipped highlights; 2 highlights near paper white | 9.2, 3.3 | Check the clipping warning and pull highlights below 255. |
| "Bilden ser olika ut på mobilen och datorn" | 1 different brightness/HDR; 2 different gamut; 3 colour filters | 2.3, 7.1, 8.5 | Neither is "right"; judge on the screen set by the paper test. |
| "Labbet gör olika varje gång" | 1 auto-correction; 2 different paper or printer | 11.3, 10.3, 11.4 | Ask for no correction and order the same paper; keep a test print as reference. |
| "Jämna ytor (himmel) har trappsteg" | 1 low JPEG quality; 2 heavy edits on 8-bit | 11.1 | Export JPEG at high quality and edit from the raw file. |

Rankings are pedagogical estimates, not measured frequencies. Present them as "vanligast först".

---

## 5. Terms, glossary, "more" reveals, knowledge checks

**Terms**
- A term is tappable at its first occurrence in each step only. It is marked with a dotted
  underline (no colour).
- Its popover or sheet shows: the Swedish term, the English term in parentheses when menus use
  English, a 1–2 sentence definition, an optional code-drawn mini figure, and "Introduceras i
  steg 5.2" with a link.
- A term is formally introduced in exactly one step, and the glossary names that step. A
  learner entering from troubleshooting can then jump to where it is taught, not just read a
  definition.
- **Glossary page:** alphabetical in the current language, with a search field and a filter by
  module. Each entry has a stable URL anchor.

**"Mer om detta"**
- Expands in place; it never navigates away. Maximum about 150 words, holding the why and the
  caveats ("Mer" for 3.2 covers non-ideal dyes and the K layer).
- No new interactive control is allowed inside "Mer". If it needs one, it is a step.
- It is collapsed by default. Whether it is open is not remembered.

**Knowledge checks: no scored quizzes.** The predict prompts already make the learner retrieve
and commit before seeing the answer. Scored quizzes add text, translation volume and a school
feel this audience did not ask for. Instead:
- Each module ends with one optional **"Prova själv" task** checked by the code, not by the
  learner's eye. Examples: match a target colour with the RGB sliders (ΔE within tolerance);
  find the out-of-gamut colour; set white balance so the card reads R≈G≈B; keep the jacket
  detail in the soft proof.
- Success shows a ✓ on the module in the map. Nothing else is scored or stored.
- Why checked by code: on an uncalibrated screen, a visual self-check would be judged against a
  wrong reference.

---

## 6. Cuts, merges, missing pieces, places where beginners get lost

**Disagreements and changes**
1. **Module 1 title "why three primaries are enough" is wrong as stated.** Three primaries
   suffice to *match* most colours because of three cone types; no three real primaries cover
   all colours. Retitle it "Varför tre räcker – nästan", and make the limit (1.4) the bridge to
   gamut.
2. **Module 3 "colour from ink (CMYK)" misleads the main track.** Lab prints are mostly
   photographic paper with three dye layers, or multi-ink inkjet *(verify)*. Teach "colour from
   dyes and ink" with C, M and Y as filters. Mention K once as a press concept; do not frame the
   lab as CMYK.
3. **Split module 7.** Keep "same numbers, different colour" and the embedded profile (7.1–7.3)
   in B. "Assign vs convert" (7.4) is the most confusing step in the tool: move it to "Mer" or
   to module 11, where it has a practical reason. The chain (7.5) can be reused as the spine of
   module 10.
4. **Bring the practical payoff forward.** The paper test (4.1) delivers the single most useful
   fix in module 4, not module 8. Module 8 reuses its result. A learner who quits after B4
   already has the fix for the commonest symptom.
5. **Add step 0 about the screen being viewed.** It covers auto-brightness, Night Shift / True
   Tone and the honesty statement, once. Every later demo relies on it.
6. **Program-specific guidance:** only a menu-term table (English names) with a "checked"
   date, no screenshots. Screenshots age and cannot be translated.
7. **Calibration depth:** brightness by eye (paper test) plus a shadow/highlight check only.
   Do not teach colour calibration by eye; it is unreliable, and teaching it suggests a
   precision the learner cannot achieve. Devices are explained as a principle (8.3).

**Missing from the brief**
- Phones and HDR (8.5). Many learners shoot and judge on phones whose peak brightness and HDR
  rendering no print can reach. This is probably a major cause of "too dark" today *(verify
  prevalence)*.
- Surround and adaptation (4.4, 6.2). These explain why dark editing UIs mislead, and why the
  room matters.
- Viewing the finished print (6.5): lamp colour, CRI, and glass in frames.
- A downloadable test file for the test print (11.4).
- Banding and JPEG quality (11.1). It is a frequent print complaint, even if only marginally
  about colour.

**Where a beginner will get lost**
- **The kelvin inversion** (6.1 against 6.3). Give it its own notice line and its own symptom
  route.
- **CIELAB.** Introduce it only as "a map where distance means visible difference". Keep
  coordinates out of the main text.
- **Rendering intents.** Keep 5.4 to the visual contrast; the names appear only because menus
  show them.
- **Soft proof looks "worse".** Learners will think it is broken. 10.1's text must say up front
  that dull is the point.
- **Assign vs convert.** See item 3 above.
- **Entering from troubleshooting without the terms.** Term popovers link to the introducing
  step (section 5).

---

## 7. Risks to the learning experience

1. **Simulations taken as exact.** Mitigation: a permanent "Simulering" label on every print
   view; side-by-side or flip comparisons only; step 0's statement; the paper test anchoring
   relative levels.
2. **The learner's screen undermines the demos** (auto-brightness, Night Shift, extreme
   brightness). Mitigation: step 0's checklist, notice lines that state the expected effect,
   and data-carrying demos (principle 4). The paper test flags screens that are too dim or too
   bright.
3. **Text creeps upwards in two languages.** Mitigation: a hard limit per slot (prompt ≤ 1 line,
   body ≤ 3 sentences / ~60 words, "Mer" ≤ 150 words), enforced by the build check alongside
   the missing-translation check.
4. **Demos too fiddly on a phone.** Mitigation: one control per step, targets of at least 44 px,
   no drag-only interactions (each slider also has tap stops or step buttons), no
   press-and-hold for essential comparisons (use toggles). Test every signature demo with a
   thumb on a 390 px screen.
5. **Colour vision deficiency hides the effect.** Mitigation: principle 4. Every insight is also
   given in numbers, positions or markers; no demo relies on telling red from green alone.
6. **Theory before payoff makes learners quit.** Mitigation: the "I praktiken" line on each
   step, the paper test early in module 4, and a troubleshooting entrance that gives the fix
   first and the explanation second.

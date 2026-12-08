# Research: licences for example photographs and print-simulation data

Checked: 2026-12-08. Not legal advice. Every licence claim carries its URL.
"Verified" = the primary page was opened in this session and the wording quoted
comes from it. "Unverified" = the primary page refused automated access (HTTP 403)
or could not be read; the claim rests on search snippets or secondary sources.

Constraint driving everything below: the repository is public, so every file in it
is redistributed as a standalone copy to anyone. "Free to use on your website" is
not enough; the licence must allow redistributing the file itself.

---

## Summary

**Photographs — recommended route.** Use Wikimedia Commons files whose page carries
the CC0 1.0 template (or a US-government public-domain template), plus Poly Haven
CC0 material for the colour-checker scenes, and shoot the white-balance and
grey-card scenes yourself, releasing them as CC0. Record each file in a credits
file using the per-image record below. Main risk: wrongly tagged "CC0" or "PD"
files (Commons gives no warranty), and personality rights for identifiable people.
Re-check each page by hand and prefer portraits whose uploader is the photographer
("own work").

**Print simulation — recommended route.** Do not ship anything derived from
manufacturer or lab ICC profiles. Build a generic, documented print-gamut model
from published facts: Fujifilm's Dmax aim values, manufacturers' paper-white
L\*a\*b\*, and Epson's L\* of black. Compute the tables with Little CMS (MIT) or
your own code. If you want real-paper fidelity later, measure your own prints with
ArgyllCMS (profiles belong to whoever gathers the data) or get written permission
from one lab. Main risk: the generic model is plausible but not "paper X". Label it
as a model and say so on the page.

---

# PART 1 — Photographs

## 1.1 Source-by-source licence status

| Source | Licence today | CC0-level redistribution in a public repo? | How to filter | Status |
|---|---|---|---|---|
| Wikimedia Commons | Per file. Many files are CC0 1.0 or PD templates. | Yes for CC0/PD files, if the tag is correct | `incategory:"CC-zero"` in search; check `LicenseShortName` via API | Verified |
| Openverse | Aggregator; licence is whatever the source says | Only as good as the source page | License filter "CC0" / "Public Domain Mark"; API `license=cc0,pdm` | Unverified (openverse.org 403) |
| Flickr | Per photo. License IDs 9 = CC0, 10 = Public Domain Mark, 7 = "No known copyright restrictions", 8 = US Government Work | CC0 yes; PDM yes if the mark is correct; 7 is not a licence | Search with license filter / API `license=9,10` | Verified (IDs) |
| Poly Haven | CC0 for all assets | Yes | Everything is CC0 | Verified |
| raw.pixls.us | CC0 for most uploads; some non-CC0 samples exist | Yes for CC0 files | Site has a "non-cc0 samples" view; check each file | Verified (partly) |
| NASA | Generally not copyrighted in the US; logos and identifiable people restricted | Yes for NASA-made images, not for third-party items | Check the credit line | Verified |
| Library of Congress "Free to Use and Reuse" | Described as "rights-free"; legal basis per item | Per item; read the item's rights statement | Free-to-use sets | Verified (page wording is vague) |
| Smithsonian Open Access | CC0 for items marked Open Access | Yes for CC0-marked items | `CC0` filter on collections search | Unverified (si.edu 403) |
| Rijksmuseum | CC0/PD for most; CC BY 4.0 where copyright applies | Yes for CC0/PD items | Copyright notice per item | Verified |
| StockSnap | Says CC0 | Probably yes | Everything | Unverified (stocksnap.io 403) |
| rawpixel "public domain" | Labels items "CC0"; mixed with premium content | Per item; account terms unclear | Public-domain section | Unverified (rawpixel 403) |
| Unsplash | Unsplash License (not CC0 since June 2017) | **No**: grant is not CC0, and there is an anti-compilation clause | — | Verified |
| Pexels | Pexels License | **No**: no redistribution on other platforms | — | Verified |
| Pixabay | Pixabay Content License | **No**: no standalone distribution | — | Verified |

### Wikimedia Commons — verified
Source: https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia
- Reusers "should verify the copyright status of each image".
- "Other restrictions may apply." The page lists trademarks, personality rights,
  privacy and moral rights, and says "commercial use of images of people may
  require the explicit agreement of the subject" in some countries.
- "the Wikimedia Foundation does not provide any warranty regarding the copyright
  status" of files.
- File pages show the licence plainly, for example: "This file is made available under the Creative
  Commons CC0 1.0 Universal Public Domain Dedication." (seen on the candidate pages
  below).
- **Trap: "(Unsplash)" files on Commons.** Commons' Unsplash template says such
  files are CC0 only if published on Unsplash "prior to 5 June 2017"; later ones
  "are not available under CC-Zero" (Template:Unsplash, via search snippet,
  https://commons.wikimedia.org/wiki/Template:Unsplash — unverified, not opened). Avoid
  "(Unsplash)" files unless the Commons page shows a passed licence review.

### Openverse — unverified
- openverse.org/about returned 403. A secondary review and an archived About page
  say Openverse does not verify licences and tells users to check the source
  themselves (https://www.tonyreviewsthings.com/find-images-reuse-openverse-license-credit/,
  https://webcf.waybackmachine.org/web/20231210110130/https://openverse.org/about).
- Use it only to find candidates, then verify on the source page (usually Commons
  or Flickr).

### Flickr — verified (licence IDs)
- https://www.flickr.com/services/api/flickr.photos.licenses.getInfo.html lists
  "9: Public Domain Dedication (CC0)", "10: Public Domain Mark", "7: No known copyright
  restrictions", "8: United States Government Work".
- "No known copyright restrictions" (Flickr Commons) is a statement by an institution,
  not a licence. Institutions share it "WITHOUT PROVIDING AN EXPRESSED OR IMPLIED
  WARRANTY" and say users must "CONDUCT AN INDEPENDENT ANALYSIS OF APPLICABLE LAW"
  (https://www.flickr.com/commons/usage/). Treat ID 7 as a lead, not as clearance.
- Risk: users sometimes apply PDM or CC0 to photos they did not take. Prefer
  accounts with a clear body of their own work.

### Poly Haven — verified
https://polyhaven.com/license: "Our assets are all licensed as CC0"; "You can use our
assets for any purpose"; "You do not need to give credit"; "You can redistribute
them, share them around, include them when sharing your own work, or even in a
product you sell." Website content other than the assets (logos, renders) is not
CC0. Several HDRIs include a colour checker and are mirrored on Commons as CC0 TIFF
exports (see candidates).

### NASA — verified
https://www.nasa.gov/nasa-brand-center/images-and-media/: NASA content "generally
are not subject to copyright in the United States"; "The NASA Insignia, Logotype,
identifiers, and imagery are not in the public domain"; use of identifiable people
"for commercial purposes may infringe that person's right of privacy or publicity";
"NASA occasionally uses copyright-protected material of third parties". Useful for
Earth and sky scenes. "Not subject to copyright in the United States" is not a
worldwide waiver, a small risk for a Swedish site; CC0 files are cleaner.

### Library of Congress — verified, vague
https://www.loc.gov/free-to-use/ only says "rights-free images" and "free to use and
reuse". It gives no legal basis, so read each item's "Rights & Access" field. Mostly
historical, which is of little use for colour lessons.

### Rijksmuseum — verified
https://data.rijksmuseum.nl/policy: "Public Domain or Creative Commons Zero (CC0)
... This means that the material is either free of copyright, or the Rijksmuseum has
waived its rights." Mostly artworks, so it fits poorly for these lessons.

### Smithsonian Open Access — unverified
si.edu/openaccess and si.edu/termsofuse returned 403. The programme is widely
reported as CC0 for items marked Open Access. Check the CC0 badge on each item. Of
little use for these lessons apart from objects.

### StockSnap — unverified
stocksnap.io/license returned 403. The search snippet of its own page title reads
"StockSnap's CC0 License", and the FAQ (via search) says photos may be copied,
modified and distributed without permission
(https://www.stocksnap.io/license, https://www.stocksnap.io/faq). Usable if you
verify by hand in a browser and save a copy of the licence page with the date.
People and brands have no releases.

### rawpixel — unverified
Pages returned 403. Search listings label items "Free public domain CC0", and a
third-party summary says free items are public domain/CC0 while premium items are
not (https://licenseorg.com/guide/images/rawpixel). Many "PD" items are rawpixel's
own retouched scans of old works. Low value here. Skip it unless a specific item is
clearly CC0 on its page.

### Unsplash — verified, not suitable
https://unsplash.com/license: "irrevocable, nonexclusive, worldwide copyright
license to download, copy, modify, distribute, perform, and use images from Unsplash
for free"; "This license does not include the right to compile images from
Unsplash to replicate a similar or competing service." The licence is not CC0, and
it changed from CC0 in June 2017 (https://creativecommons.org/2017/06/22/unsplash/).
The brief requires CC0/PD, so exclude it.

### Pexels — verified, not suitable
https://www.pexels.com/license/: "Don't redistribute or sell the photos and videos on
other stock photo or wallpaper platforms." A public repo of standalone files is
arguably redistribution. The licence is not CC0, so exclude it.

### Pixabay — verified, not suitable
https://pixabay.com/service/terms/: "You cannot sell or distribute the Content
(either in digital or physical form) on a Standalone basis", where Standalone means
"no creative effort has been applied to the Content and it remains in substantially
the same form". A resized JPEG in a public repo is a standalone copy. Exclude it.

## 1.2 Risks that a CC0 tag does not remove
- **Mis-tagging.** No platform warrants its tags (Commons, Flickr Commons, Openverse
  quotes above). Mitigation: prefer "own work" uploads by long-standing accounts;
  reverse-image-search each candidate (TinEye/Google Lens) for an earlier
  copyrighted original; save the page with the date.
- **Personality rights / model releases.** A copyright waiver does not cover the
  subject's rights (Commons reuse page quote above). The Swedish and EU risk is low
  for a non-commercial educational use that does not show the person in a bad
  light, but it is not zero. Mitigation: prefer crowd or medium-distance portraits,
  or portraits whose uploader states consent. Never caption a person in a way that
  implies anything about them. Swap the image on request. Best of all: photograph
  consenting people yourself with a short written release.
- **Trademarks.** Neon signs and logos (e.g. "MITSUBISHI" sign below) are fine for
  illustration but must not imply endorsement. Prefer generic signs.
- **Third-party artworks in a photo** (murals, graffiti): photo CC0 ≠ mural CC0.
  Avoid them.

## 1.3 RAW files for an honest white-balance demo
- raw.pixls.us (verified, https://raw.pixls.us/): the upload form releases files
  under CC0 (link to CC0 dedication). The uploader must "own full rights", and files
  must be unmodified. The site explicitly does **not** want "Photographs of people"
  or series varying white balance or lighting, and it asks for "well-lit,
  pattern-full, scenery, low ISO" shots. A "non-cc0 samples" view exists, so check
  each file.
- Consequence: raw.pixls.us gives you one scene per file. You can honestly show
  "same capture, different white-balance interpretation" by rendering one raw file
  with different WB multipliers. It cannot give "the same scene under tungsten vs
  shade vs daylight".
- Poly Haven colour-checker exports on Commons (below) are CC0 high-bit TIFFs with a
  chart in the scene, shot under different real light (daylight, evening, overcast).
  They are good for "neutral patch reveals the cast".
- **Recommendation:** shoot the three-light WB set yourself: one still life with a
  grey card and white fabric under tungsten, open shade and direct sun, in raw. Release
  it as CC0. This is the only way to get genuinely comparable scenes, and it avoids
  every third-party risk. Cost: an afternoon.
- **Processing raw → web image** (offline, not in the repo):
  1. Demosaic with LibRaw/rawpy or `darktable-cli` / `rawtherapee-cli`, linear
     output in a wide space (ProPhoto/Rec.2020 linear, 16-bit TIFF).
  2. Apply white balance explicitly: as-shot, daylight (camera D65 multipliers),
     tungsten preset, and "click on grey card".
  3. Apply a neutral, documented tone curve: the same for all variants, no
     auto-exposure, no local contrast.
  4. Convert to sRGB (or Display P3 plus an sRGB fallback), resize to web size, and
     encode AVIF/WebP/JPEG with an embedded ICC profile.
  5. Strip EXIF GPS and serial numbers. Keep camera model and WB in the credits file.
  6. Keep the processing script and settings in the repo so the result can be
     reproduced. Keep the raw files out of the repo, or store them in a separate
     release asset.

## 1.4 Concrete candidates (licence = what the file page / Commons API reported on 2026-12-08)
All are Commons. "CC0 (page verified)" = page opened and licence quoted; "CC0 (API)"
= Commons API `LicenseShortName` = CC0. Re-check each page before use.

**Skin tones, several complexions**
- https://commons.wikimedia.org/wiki/File:Smiling_older_woman_in_a_patterned_headscarf_in_Santa_Luc%C3%ADa,_Maracaibo,_Venezuela.jpg
  — CC0 (page verified; "Own work", Wilfredo Rodríguez; no personality-rights template)
- https://commons.wikimedia.org/wiki/File:Boy_Face_from_Venezuela.jpg — CC0 (API). A minor, so higher personality-rights caution
- https://commons.wikimedia.org/wiki/File:Smiling_woman_pink_shirt.jpg — CC0 (API)
- Gap: no strong range of complexions found within the time available. Search Commons
  `incategory:"CC-zero" portrait` plus Flickr license 9. Or, better, photograph
  consenting people.

**Very saturated colours (out of print gamut)**
- https://commons.wikimedia.org/wiki/File:Field_of_red_tulips_in_bloom.jpg — CC0 (API)
- https://commons.wikimedia.org/wiki/File:Field_of_yellow_and_pink_tulips_in_bloom.jpg — CC0 (API)
- https://commons.wikimedia.org/wiki/File:Dotombori_neon_signs_at_night,3rd_November_2014.JPG — CC0 (page verified; "Own work"). Contains brand signs
- https://commons.wikimedia.org/wiki/File:Neon_signs_at_night,_24th_October_2014.JPG — CC0 (API)

**Deep shadows with detail**
- https://commons.wikimedia.org/wiki/File:Path_and_footbridge_in_Gullmarsskogen_ravine.jpg — CC0 (API)
- https://commons.wikimedia.org/wiki/File:Path_to_a_sunny_patch_in_Gullmarsskogen_ravine_1.jpg — CC0 (API)
- https://commons.wikimedia.org/wiki/File:Myrstigen_track,_start_2.jpg — CC0 (API)

**Bright highlights with detail (snow, clouds)**
- https://commons.wikimedia.org/wiki/File:Laklouk_mountain_snow_lebanon_1.jpg — CC0 (API)
- https://commons.wikimedia.org/wiki/File:Snow-capped_mountain_range.jpg — CC0 (API)
- https://commons.wikimedia.org/wiki/File:Cumulus_clouds_in_the_sky.jpg — CC0 (API)

**Neutrals / colour checker in a real scene**
- https://commons.wikimedia.org/wiki/File:FrozenLake_colorChecker_-_Frozen_Lake_(Alexander_Scholten_via_Poly_Haven).tif
  — CC0 (page verified: "This file is made available under the Creative Commons CC0
  1.0 Universal Public Domain Dedication"; source https://polyhaven.com/a/frozen_lake; capture WB 6500 K)
- https://commons.wikimedia.org/wiki/File:EveningRoad_colorChecker_raw_RAW-Export.tif — CC0 (API)
- https://commons.wikimedia.org/wiki/File:X-rite_color_checker,_SahiFa_Braunschweig,_AP3Q0026_edit.jpg — CC0 (API). Shows the X-Rite brand; fine for illustration
- https://commons.wikimedia.org/wiki/File:Color_Checker.svg — CC0 (API). A drawn chart, not a photo; better drawn by code anyway

**Different light (white balance)**
- Poly Haven colour-checker set above (EveningRoad, DerelictAirfield1/2, VillageRoad,
  PetitPort, OuchyPier): CC0, each under different real light, each with a chart.
  Different scenes, so useful for "read the grey patch", not for a strict A/B.
- Strict A/B: shoot it yourself (section 1.3).

**Smooth gradient sky (banding)**
- https://commons.wikimedia.org/wiki/File:Rice_fields_sunset.jpg — CC0 (API)
- https://commons.wikimedia.org/wiki/File:Sea_sky_and_clouds,_Ibiza,_Spain.jpg — CC0 (API)
- https://commons.wikimedia.org/wiki/File:Winter_in_gradient_(Unsplash).jpg — CC0 (API) but an "(Unsplash)" file: check the pre-5-June-2017 rule first
- Note: banding should be shown by your own quantisation of a smooth 16-bit
  source. A clean sky in a 16-bit TIFF (e.g. a Poly Haven export) is better than an
  8-bit JPEG that may already be banded.

## 1.5 Sourcing procedure
1. Search Commons with `incategory:"CC-zero"` (or Flickr with license 9/10).
   Shortlist 2–3 per need.
2. Open the file page. Confirm the licence template text, author, "own work" or
   upstream source, and the date. For "(Unsplash)" or Flickr-sourced files, confirm
   a passed licence review.
3. Reverse-image-search for earlier copyrighted publication.
4. Check for identifiable people, logos and artworks, and decide (section 1.2).
5. Download the original once, outside the repo. Process it reproducibly to web
   size (script in repo). Commit only the web derivatives.
6. Save the file page as PDF or archive.org snapshot. Record its URL in the credits
   file.
7. A second person (or agent) re-opens each URL before release.

## 1.6 Per-image record (credits file, e.g. `content/credits.yaml`)
```yaml
- id: tulips-red
  file: public/img/tulips-red-1600.avif     # every derivative listed or globbed
  title: "Field of red tulips in bloom"
  creator: "<as on page>"
  source_page: https://commons.wikimedia.org/wiki/File:Field_of_red_tulips_in_bloom.jpg
  upstream_source: "<e.g. Flickr URL if Commons file is a transfer>"
  licence: CC0-1.0                          # SPDX id; or "PDM-1.0", "US-Gov-PD"
  licence_url: https://creativecommons.org/publicdomain/zero/1.0/
  licence_evidence: "File page text: 'This file is made available under ... CC0 1.0 ...'"
  checked_on: 2026-12-08
  checked_by: "<name or agent>"
  archive_snapshot: https://web.archive.org/web/<timestamp>/<source_page>
  people: none | crowd | identifiable (consent: unknown|stated|release on file)
  trademarks: none | incidental (<which>)
  modifications: "cropped, resized to 1600 px, sRGB, AVIF q60"
  used_in: [B5-gamut, D-saturated-colours]
  attribution_shown: "Photo: <creator>, CC0"   # courtesy, not required
```

---

# PART 2 — Print-simulation data

## 2.1 (a) Which profiles may be redistributed or used for derived data

| Provider | Terms found | Redistribute profile? | Derived table? | Status |
|---|---|---|---|---|
| Canon (incl. Canon-hosted Canson profiles) | Personal non-commercial use; no distribution; no derivative works or reverse engineering | No | No (contract forbids) | Verified |
| Epson | EULA: ICC profile "may not be used separately from the Software", no distribution, no modification | No | Contractually doubtful | Unverified (EULA 403; search snippet) |
| Hahnemühle | No licence text on the web pages; "Handling Instructions" in ZIP | Unknown | Unknown | Unverified |
| Canson (own site) | Not found | Unknown | Unknown | Unverified |
| Ilford | "freely available for download"; no terms stated | Unknown | Unknown | Unverified |
| Fujifilm (site terms) | Personal, non-commercial download | No | Unclear | Unverified (snippet) |
| Photo labs (e.g. Saal Digital, Crystal Archive DP II etc.) | Download page has no profile licence | Unknown | Unknown | Verified (absence) |
| ICC profile library | "may be copied, distributed, embedded, made, used, and sold without restriction" | Yes | Yes | Verified, but no photo-paper profiles |
| ECI | eciRGB/ISO Coated: restricted or licence-must-travel; offset only | Partly | Irrelevant (offset) | Unverified |
| ArgyllCMS-made profiles | Owned by whoever measured | Yes, if you measured | Yes | Verified |

Quotes:
- **Canon**, https://in.canon/en/support/0200237801 (PRO-100 Art Paper ICC profiles,
  which include Canson papers): "You may download and use the Content solely for your
  personal, non-commercial use and at your own risks."; "You shall not distribute,
  assign, license, sell, rent, broadcast, transmit, publish ... or transfer the
  Content to any other party."; "You shall also not (and shall not let others)
  reproduce, modify, reformat, disassemble, decompile ... or otherwise reverse
  engineer or create derivative works"; "Canon reserves all relevant title, ownership
  and intellectual property rights in the Content." → A LUT derived from these is a
  "derivative work" under the contract. **Exclude.**
- **Epson** (unverified; support.epson.net returned 403, text via search snippet of
  https://support.epson.net/terms/lfp/1300_mins/eula/index.php): "you agree not to
  modify, adapt or translate the Software and an ICC profile"; "the ICC Profile is
  licensed for use with the Software and may not be used separately from the
  Software"; "you may not rent, lease, distribute, lend the Software and the ICC
  Profile to third parties or incorporate them into a revenue generating product".
  Epson's premium profile download pages say that downloading means "agreeing to
  abide by the terms and conditions of Epson's Software License Agreement"
  (https://epson.com/Support/wa00793, snippet). **Exclude.**
- **Hahnemühle**: download centre
  https://www.hahnemuehle.com/en/digital-papers/icc-profile/download-center.html and
  FAQ https://hahnemuehle.com/en/digital-papers/icc-profile/faq.html contain no
  licence wording (FAQ verified). Profiles ship with "Handling Instructions" inside
  the ZIP, which were not opened (no downloads allowed). **Unverified; assume all
  rights reserved.**
- **Ilford**: press release (May 2025) "All ICC profiles are freely available for
  download from the ILFORD website"
  (https://ilford.com/wp-dev/wp-content/uploads/2025/07/ILFORD-Press-Release_-ICC_Profiles_EPSON_P20500.pdf,
  snippet, unverified). "Free to download" ≠ licence to redistribute. **Assume
  all rights reserved.**
- **Fujifilm**: global terms allow downloading "for personal, noncommercial
  purposes" (https://www.fujifilm.com/em-global/en/terms, snippet, unverified).
  No Crystal Archive ICC profile is published by Fujifilm itself. Crystal Archive
  profiles come from labs, because each lab's machine, chemistry and calibration differ.
- **Labs**: Saal Digital (https://www.saal-digital.com/service/icc-profile, verified)
  offers profiles for Fujifilm Crystal Archive DP II Glossy/Matte/Silk, Album HD,
  Hahnemühle papers etc. as "You can download all ICC profiles as a ZIP file." No
  licence statement on the page. Site T&Cs not checked. **Unverified, assume all
  rights reserved.** A lab is the most likely party to grant permission on request,
  since publicity for its profiles helps it.
- **ICC**, https://registry.color.org/profile-library/ (verified): "This profile is
  made available by the International Color Consortium, and may be copied,
  distributed, embedded, made, used, and sold without restriction." Altered versions
  must drop the original identification. The library holds CMYK output (offset
  printing conditions), colour-encoding and test profiles. **No photo-paper or
  inkjet profiles.** The characterisation-data registry lists only "CMYK
  Characterization Data" for "standard printing processes"
  (https://registry.color.org/, verified). Usable for an offset illustration (out
  of scope), not for photo paper.
- **ECI**: eciRGB_v2 licence restricts name use. ISO Coated v2 is redistributable
  only with its licence, and newer profiles need ECI permission (Debian packaging
  notes, https://sources.debian.org/src/icc-profiles/2.5/ECI/licence.rtf and
  https://wiki.freedesktop.org/www/OpenIcc/ProfilePackages/, unverified). Offset only,
  so not relevant.
- **ArgyllCMS**, https://www.argyllcms.com/doc/ArgyllDoc.html (verified): the
  software is "licensed under the Affero GNU Version 3 license"; profiles made with
  it "are not subject to any claims or restrictions of ArgyllCMS's author(s)" and
  "are assumed to be the copyright property of the person who gathers the
  characterization data". Whether Argyll's `ref/` directory contains photo-paper
  data, and under what licence, is **unverified** (not documented on the pages read).
- **Open measured datasets**: none found for photo inkjet or C-type paper under an
  open licence. Closest hits: a CC BY-NC dataset of inkjet C/M/Y layers (KIT, DOI
  10.35097/PmiZWVEHnJcxNEHH, non-commercial, not photo paper) and ColorChecker
  spectral data (https://zenodo.org/record/5730472, licence unverified). **Gap
  confirmed at search depth; not exhaustive.**

## 2.2 (b) Risk of publishing a small LUT derived from a profile — not legal advice
- **Copyright.** An ICC profile is mostly measured data and fitted tables.
  Copyright in pure measurement data is weak in the US (facts are not protected).
  In the EU and Sweden, the sui generis database right
  (Directive 96/9/EC) can protect a dataset that took substantial investment, and
  re-sampling it into a 17³ or 33³ grid could count as extracting a substantial part.
  Likelihood that a court would see a coarse derived LUT as infringing: low to
  medium. Likelihood that anyone enforces against a free teaching site: low.
- **Contract (the real risk).** If you accepted a EULA that forbids derivative works
  or use outside the vendor's software (Canon verified; Epson per snippet), publishing
  a derived table is a plain breach, whatever copyright says. This risk is high and
  deliberate, and the repository would document it publicly.
- **Trademark/naming.** Labelling a table "Hahnemühle Photo Rag on Canon PRO-1000"
  implies accuracy and association. If the data are not theirs (or are theirs
  without permission), the naming adds risk. Generic names ("matte fine-art inkjet,
  typical") avoid it.
- **Consequence if challenged.** Takedown, redoing the tables and loss of
  credibility. Not catastrophic, but it would fail loudly and publicly.
- **Verdict.** Do not derive from vendor or lab profiles without written permission.
  If one lab grants permission by email, archive the email and name the lab.

## 2.3 (c) Open alternatives that need no third-party profile

**Published facts usable for a generic model** (facts and spec values; cite them, do
not copy documents):
- **Fujifilm Crystal Archive Dmax aims** (verified, primary PDF: Fujifilm North
  America Technical Update CLP013 rev-E, 2018-12-06, "Durst Lambda Recommended
  Starting Values",
  https://asset.fujifilm.com/www/ca/files/2020-02/fc2dbe4ed0a35243ef558f40facc522f/CLP013-rev-E-Lambda-Aim-Values.pdf),
  R/G/B Status A:
  - Professional Maxima 2.55/2.55/2.45
  - Super Type CN 2.45/2.40/2.30
  - Digital Pearl 2.35/2.35/2.25
  - Album Lustre 2.10/2.10/2.00
  - Album HD 2.20/2.20/2.10
  - **Deep Matte/Velvet 1.38/1.38/1.37**

  These are calibration aims, not visual densities. Rough conversion to black L\*
  (Y = 10^-D): D 2.45 → L\* ≈ 3; D 2.2 → ≈ 6; D 1.38 → ≈ 24 (computed here).
- **Pigment inkjet on glossy-type paper**: Epson states Premium Luster with Photo
  Black reaches "Dmax of up to 2.55 and an L\* value as low as 2.9"
  (https://epson.com/faq/SPT_SP7880K3~faq-102920, verified). This agrees with the
  D→L\* conversion above (2.55 → 2.5), a useful sanity check.
- **Matte fine-art inkjet**: a 2007 review measured Dmax 1.43 on Ilford Galerie Smooth
  Fine Art (https://swpp.co.uk/articles/ilfordgalerie-page3.htm, snippet, unverified).
  A third-party test measured Hahnemühle Photo Rag Book & Album at 1.58–1.65 on an
  Epson 4900 (snippet, unverified). Typical matte black: L\* ≈ 15–22.
- **Paper white L\*a\*b\*** (Ilford spec sheets via search snippets, unverified):
  Prestige Smooth Pearl 95.1/0.6/−4.6, Smooth Lustre Duo 95.5/0.8/−5.5, Smooth
  High Gloss 96.0/0.7/−4.5. Fine Art Smooth (matte, no OBA) 98/−0.0/2.2 (retailer).
  Hahnemühle sheets give ISO whiteness only, not L\*a\*b\*
  (https://factor.bg/userfiles/product_files_shared/PhotoRag308-Rev03.pdf, snippet).
- **Primaries/secondaries (C, M, Y, R, G, B solids) for photo inkjet and C-type**:
  **no open primary source found.** This is the gap. Options: (1) measure them
  yourself (below); (2) take a sRGB-relative "shrink" approach: generic gamut =
  sRGB hull scaled in chroma per hue (C-type and glossy pigment inkjet are
  roughly sRGB-sized but larger in cyan-green and smaller in saturated
  red/blue; matte is much smaller everywhere). Label the numbers as illustrative.

**Generic model (what the page needs for teaching)**
1. Linearise sRGB → XYZ (D65) → adapt to D50 → Lab.
2. Gamut-map chroma into a per-hue hull with an L\* range [L\*black, L\*paper]
   (glossy: 3→95.5, b\* −4.5; lustre/C-type: 5→95, b\* −4; matte: 18–24→96, b\* ≈ 0
   to +2 without OBA).
3. Simulate the paper. Absolute colorimetric, i.e. paper white shown as an off-white
   that is darker than screen white, and black raised. Optionally a "relative + BPC"
   view to contrast it with what the lab's conversion does.
4. Lab → XYZ → sRGB, then bake into a 33³ (or 17³) 3D LUT per paper type plus a
   small JSON with the model parameters, so the tables are reproducible from
   documented numbers.

**Own measured profile (best fidelity, fully owned)**
- Print an ArgyllCMS target (`targen` + `printtarg`) as an RGB file through the lab
  (C-type glossy/lustre) and on a pigment inkjet (glossy, lustre, matte). Measure with
  a spectrophotometer (`chartread`). Build profiles with `colprof`. Per Argyll's
  docs the data and profiles are yours, so publish the `.ti3` measurements and profiles
  as CC0. Cost: spectrophotometer access plus about 5 prints. This also yields
  the missing primaries.

## 2.4 (d) Tooling for precomputing tables

| Tool | Licence | Absolute colorimetric / paper white | BPC | Notes |
|---|---|---|---|---|
| Little CMS 2 (`transicc`, library) | MIT core; fast_float/threaded plugins GPL-3 | Intent 3. `-d<0..1>` "Observer adaptation state (abs.col. only)". Proofing via `-p<profile>` + `-m<intent>` | `-b`. **Ignored for absolute colorimetric**: source `if (TheIntents[i] == INTENT_ABSOLUTE_COLORIMETRIC) BPC[i] = FALSE;` | Verified from source |
| Pillow `ImageCms` | Pillow licence (HPND/MIT-CMU, permissive) | `buildProofTransform(..., renderingIntent, proofRenderingIntent=Intent.ABSOLUTE_COLORIMETRIC, flags=Flags.SOFTPROOFING)`; `Intent.ABSOLUTE_COLORIMETRIC = 3` | `Flags.BLACKPOINTCOMPENSATION = 8192` (same lcms rule applies) | Verified docs |
| ArgyllCMS (`xicclu`, `collink`, `cctiff`) | AGPL-3 (tools); output data owned by you | `-ia` absolute intent; `-pj` with `-ia` "emulates an absolute CIECAM02 Jab appearance space"; `-f f/b/if/ib` direction | No single BPC switch in xicclu; Argyll does gamut mapping in `collink` instead | Verified docs |
| colour-science (Python) | BSD-3 (not verified this session) | Write the model yourself | Write yourself | Best for the generic model |

Sources: transicc options from
https://raw.githubusercontent.com/mm2/Little-CMS/master/utils/transicc/transicc.c
(header: "Copyright (c) 1998-2026 Marti Maria Saguer", MIT permission text); BPC and
adaptation logic from
https://raw.githubusercontent.com/mm2/Little-CMS/master/src/cmscnvrt.c ("BPC does
not apply to devicelink profiles, nor to abs colorimetric"; "if (AdaptationState ==
1.0) { // Observer is fully adapted. Keep chromatic adaptation."; "if
(AdaptationState == 0.0) { // Observer is not adapted, undo the chromatic
adaptation"). Pillow: https://pillow.readthedocs.io/en/stable/reference/ImageCms.html.
Argyll: https://www.argyllcms.com/doc/xicclu.html.
Pillow licence label: https://github.com/python-pillow/Pillow/issues/7942.

Practical notes:
- Licences of the tools do not attach to the LUTs they produce. MIT/HPND impose
  nothing on output. AGPL covers Argyll's code, and Argyll's docs say generated
  profiles belong to the data gatherer. Run tools offline only and do not vendor
  Argyll code into the repo, then no copyleft concern arises.
- **Paper-white simulation** = absolute colorimetric from the paper profile back to
  the display, with lcms adaptation state 1.0. The paper's white then appears as its
  measured off-white relative to D50. With 0.0, the paper's chromatic cast is kept
  unadapted, which looks more yellow/blue. Choose 1.0 for teaching and document it.
- **BPC** only matters for the relative-colorimetric "what the lab does" view.
  Combining it with absolute intent has no effect in lcms (see source quote).
- For the generic model no ICC profile is needed. If you want the tables to come
  from lcms anyway, you can write your own model as a Lab-based ICC profile
  (lcms can create a profile from your own LUT data) and run it through
  `transicc`/Pillow. The profile is then yours.

## 2.5 Ranking and recommendation
1. **Own measurements → own ArgyllCMS profiles (CC0)**: real papers, full rights,
   publishable raw data. Needs a spectrophotometer and prints. Best long-term.
2. **Generic documented model from published facts** (Dmax aims, paper-white Lab,
   Epson L\*), computed with colour-science or lcms. No third-party data in the
   repo; parameters in JSON with source URLs. **Do this first**: it is enough for
   teaching and can be swapped for (1) later behind the same LUT interface.
3. **Written permission from one lab** (e.g. a lab publishing Crystal Archive
   profiles) to publish derived LUTs, with the lab named. Realistic for a free
   educational site; archive the permission.
4. **ICC-library offset profiles**: freely redistributable but offset only, so
   they fit the CMYK-principle lesson at most, not photo paper.
5. **Fallback, do not do**: derive from Canon/Epson/Hahnemühle/Canson profiles
   without permission. Canon's terms forbid it explicitly.

What I would do: ship (2) now, with the page stating "model of a typical glossy /
lustre / matte paper, based on published density and paper-white data". Plan (1)
as an upgrade if a spectrophotometer is available. In parallel, email one lab for (3).

## 2.6 Open items / unverified
- Primary licence pages for StockSnap, rawpixel, Smithsonian, Openverse and Epson's
  EULA returned 403. Verify them in a browser before relying on them.
- The licence text in Hahnemühle's ZIP "Handling Instructions" and the T&Cs of labs
  (Saal Digital etc.) were not read.
- Ilford paper-white Lab values come from search snippets of data sheets. Open the
  PDFs to confirm them.
- No open source found for photo-paper primaries/secondaries (Lab of C/M/Y/R/G/B
  solids).
- Contents and licence of ArgyllCMS `ref/` data files.

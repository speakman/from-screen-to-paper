# Färdigställ kursen efter Astras granskning

Målet är att eleven ska kunna följa hela kedjan från pappersmätning till provutskrift och få samma förklaring i bilden, reglagen och den upplästa texten. [Kursdesign](../specs/2026-12-08-screen-to-paper-design.md) · [Astras fynd och omprov](../../../tasks/reviews/astra-course.md)

Arbetet följer projektets [globala regler](../../../tasks/todo.md) och [gränssnitt](../../contracts.md). Behåll den enda lagringsnyckeln, tvåspråkig YAML, det lokala bildmaterialet och länkarna under webbplatsens bassökväg. Ändra heller inga mätdata hos återvändande elever utan deras avsiktliga val.

1. [x] **Färgåtergivning.** Rätta våglängdskurvan, papperslagrens ordning, vitbalanspipetten och skuggkilens värden. Jämför ändpunkter och diagramarea med CIE, lagren med Fujifilm, och mätresultaten med det som faktiskt ritas.
2. [x] **Papper och provutskrift.** Skilj justering av skärmen från sparad matchning i papperstestet. Prova ursprungligt vitt, sparat grått och papper som är ljusare. Följ på båda språken vägen från labbets profil till en jämförelse av samma fil och utskrift. Justera återkopplingen i ljusövningarna och åtgärderna för tonränder.
3. [x] **Navigering och läsbarhet.** Behåll språk och giltig felsökningsväg i interna länkar. Lägg karta och reglage intill varandra. Visa aktiv lektion och hela diagram på dator. Testa förkortningar i ordlistan samt resultattexter efter tangentbordsval.
4. [x] **Gamutvarning.** Flytta den tunga bildberäkningen från klickhanteringen. Visa bara relevanta markeringar och ge en uppläst beskrivning av de utpekade delarna av bilden. Prova första klick, snabba omval och sidbyte med det riktiga fotot.
5. [x] **Integrera och omprova.** Kör publiceringskontroll, typkontroll, enhetstester, produktions- och fixturbyggen. Kontrollera de tidigare felstegen i isolerad webbläsare med en process i taget och låt Astra ompröva resultatet. Dokumentera mätvärden och eventuella öppna frågor.
6. [x] **Publicera den godkända kursen.** Ägaren godkände publiceringen den 11 december 2026 och valde att följa upp de praktiska proven senare.

De automatiska omproven och Astras slutbedömning finns i [verifieringsrapporten](../../../tasks/reviews/release.md) och [granskningen](../../../tasks/reviews/astra-course.md#omprov-efter-rättningarna). GitHub Actions körde hela webbläsarmatrisen på Linux före publiceringen och testade därefter kursen på Pages. [Körning och resultat](https://github.com/speakman/from-screen-to-paper/actions/runs/48810130193)

- [ ] **Praktisk uppföljning.** Genomför [proven på mobil och dator, med skärmläsare och med en fysisk utskrift](../../device-checklist.md).

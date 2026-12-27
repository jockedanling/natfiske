# Specifikation: Nätfiske

> Den här filen beskriver **VAD** som ska byggas och **VARFÖR**. Hur det byggs beskrivs i `ARCHITECTURE.md`, och i vilken ordning i `PLAN.md`.

## Syfte
Phishing lurar människor för att de inte vet *var* de ska titta. Nätfiske tränar just det: spelaren granskar ett mejl, klickar på det som verkar misstänkt och avgör om mejlet är phishing eller äkta. Spelaren får poäng för de faktiska varningstecken som hittas och avdrag för falsklarm. Spelet är på svenska och bygger på svenska hot, med fiktiva motsvarigheter till BankID, Skatteverket och paketbolag. Spelet lyckas när en besökare från GitHub kan spela en nivå på några minuter och lära sig minst ett nytt varningstecken, och när repot visar ett välstrukturerat och testat projekt i TypeScript och React.

## Användare
| Användare | Behov | Sammanhang (enhet, situation) |
|---|---|---|
| Spelare (portfoliobesökare) | Förstå spelet direkt och spela en nivå på 3–5 minuter | Klickar på live-länken från README eller CV, oftast på dator men ibland på mobilen |
| Kodläsare (rekryterare, intervjuare) | Snabbt se kvalitet: struktur, typer, tester och CI | Läser README och bläddrar i `src/` på GitHub |

## Omfattning
### Ingår i MVP
- F1–F11 nedan: 4 nivåer × 6 mejl = **24 mejl**. Användaren godkände minskningen från "4–5 × 6–8" när arkitekturen godkändes 2026-12-25.
- Tester, CI och live-demo på GitHub Pages (N5)
- Polerade animationer (F12)

### Senare (byggs INTE nu)
- Nivå 5 och fler mejl per nivå
- Endless-läge med tidspress
- Ljud och musik
- Full anpassning för skärmläsare (grundläggande tillgänglighet ingår, se N3)
- Engelsk översättning (i18n)
- Phishing via sms eller simulerad telefon
- Dela resultat (bild eller länk)

### Icke-mål (byggs aldrig inom det här projektet)
- **Backend och konton.** Allt körs i webbläsaren och framsteg sparas i localStorage.
- **Global topplista.** Den skulle kräva backend och skydd mot fusk.
- **AI-genererade mejl när spelet körs.** Allt innehåll skrivs i förväg som JSON och granskas av en människa.
- **Verkliga varumärken, myndigheter eller loggor.** Bara fiktiva motsvarigheter används (se ADR 0007).
- **Allt som fungerar som en riktig phishingsida.** Det betyder inga formulär för inloggning, betalning eller lösenord och inga länkar som går att följa.

## Funktionella krav
> Varje krav har ett id som PLAN och testerna hänvisar till.

### F1: Startskärm
**Som** spelare **vill jag** direkt förstå vad spelet går ut på **så att** jag kommer igång utan instruktioner.
**Acceptanskriterier:**
- [ ] Startskärmen förklarar spelet i högst 3 korta steg (granska, flagga, döm) och har en knapp för att börja.
- [ ] Startskärmen visar tydligt att alla företag och personer i spelet är påhittade.
- [ ] En spelare som har sparade framsteg kommer därifrån till nivåvalet.

### F2: Nivåval och upplåsning
**Som** spelare **vill jag** se nivåerna och mina resultat **så att** jag märker att jag blir bättre.
**Acceptanskriterier:**
- [ ] Nivå 1 är alltid upplåst. Nivå *n+1* låses upp när nivå *n* är klar med minst 1 stjärna.
- [ ] Varje nivå visar namn, kort beskrivning, bästa poäng och stjärnor (0–3).
- [ ] En låst nivå går inte att starta och visar vad som krävs för att låsa upp den.

### F3: Inkorg
**Som** spelare **vill jag** se nivåns mejl som i ett vanligt mejlprogram **så att** situationen känns verklig.
**Acceptanskriterier:**
- [ ] Inkorgen listar nivåns 6 mejl med avsändarens visningsnamn, ämne, tid och oläst eller hanterat.
- [ ] Spelaren kan öppna mejlen i valfri ordning. Ett hanterat mejl visar resultatet och kan inte bedömas igen.
- [ ] När alla 6 mejl är hanterade visas nivåresultatet (F8).

### F4: Mejlvy med klickbara delar
**Som** spelare **vill jag** kunna klicka på allt i ett mejl **så att** jag kan granska det utan att de klickbara delarna avslöjar svaret.
**Acceptanskriterier:**
- [ ] Avsändare, ämnesrad, varje mening i brödtexten, varje länk och varje bilaga är egna klickbara delar. Ett varningstecken i brödtexten hör till hela meningen och syns aldrig som en egen del, så att indelningen inte avslöjar något (se "Syntax i brödtexten" i ARCHITECTURE).
- [ ] Ett klick eller ett vanligt tryck väljer en del. Långtryck används inte. Granskningspanelen visar då detaljerna: hela avsändaradressen, länkens riktiga adress eller bilagans fullständiga filnamn och storlek.
- [ ] På enheter med hover visas länkens riktiga adress i ett statusfält längst ner till vänster när muspekaren är över länken, som i en webbläsare. Statusfältet visas också när länken har tangentbordsfokus.
- [ ] En länk navigerar aldrig någonstans.
- [ ] Alla delar går att nå och välja med tangentbordet (Tab och Enter).

### F5: Flagga varningstecken
**Som** spelare **vill jag** markera det som verkar misstänkt **så att** jag får poäng för det jag faktiskt ser.
**Acceptanskriterier:**
- [ ] Granskningspanelen har knappen "Flagga som misstänkt" och, för en flaggad del, "Ta bort flagga".
- [ ] Flaggade delar syns tydligt i mejlvyn.
- [ ] Det finns ingen gräns för hur många delar som får flaggas, men varje falsklarm ger avdrag (F7).

### F6: Dom
**Som** spelare **vill jag** avgöra om mejlet är phishing eller äkta **så att** jag övar på beslutet i verkligheten.
**Acceptanskriterier:**
- [ ] Mejlvyn har två knappar: "Rapportera som phishing" och "Det är äkta".
- [ ] Domen kan inte ändras när den väl är given, och flaggningen låses samtidigt.

### F7: Poäng
**Som** spelare **vill jag** få poäng som speglar hur noga jag var **så att** både träffar och falsklarm spelar roll.
**Acceptanskriterier:**
- [ ] Poängen räknas enligt reglerna i ARCHITECTURE.md (avsnittet "Poängregler"), och de reglerna gäller.
- [ ] Ett äkta mejl som rapporteras som phishing ger inga poäng för domen. Det ska aldrig löna sig att flagga allt. Det säkras av invariant 9 (högst en krok per tre delar) och balansvakten i `scoring.test.ts` (ARCHITECTURE, "Poängregler").
- [ ] Poängen för ett mejl blir aldrig negativ.

### F8: Feedback efter varje mejl
**Som** spelare **vill jag** se vad jag missade och varför **så att** jag lär mig något.
**Acceptanskriterier:**
- [ ] Direkt efter domen visas: rätt eller fel dom, hittade tecken, missade tecken (markerade i mejlet), falsklarm och poängen för mejlet.
- [ ] Varje varningstecken visas med sin rubrik och förklaring från innehållet.
- [ ] Missade och hittade tecken i brödtexten markeras både på hela meningen och på den exakta frasen (`highlight`).
- [ ] Mejlets sammanfattning visas. För äkta mejl förklarar den varför det som såg skumt ut var i sin ordning.

### F9: Nivåresultat
**Som** spelare **vill jag** se hur det gick på nivån **så att** jag kan försöka igen eller gå vidare.
**Acceptanskriterier:**
- [ ] Resultatet visar total poäng, maxpoäng, stjärnor och om nästa nivå har låsts upp.
- [ ] Där finns knapparna "Spela igen" och "Till nivåerna". "Nästa nivå" finns bara när nästa nivå är upplåst.

### F10: Framsteg sparas lokalt
**Som** spelare **vill jag** att mina resultat finns kvar **så att** jag kan fortsätta en annan dag.
**Acceptanskriterier:**
- [ ] Bästa poäng och stjärnor per nivå sparas i localStorage och finns kvar efter att sidan laddats om.
- [ ] Trasig eller gammal data nollställs utan att spelet kraschar.
- [ ] Nivåvalet har "Nollställ framsteg", som först ber spelaren bekräfta.
- [ ] En nivå som avbryts halvvägs sparas inte. Den börjar om nästa gång.

### F11: Spelvärld och innehåll
**Som** spelare **vill jag** kunna jämföra med en lista över kända avsändare **så att** det går att avgöra om ett fiktivt företag är äkta.
**Acceptanskriterier:**
- [ ] Panelen "Kända avsändare" går att öppna från inkorgen. Den listar spelvärldens företag med deras riktiga domäner och spelarens kollegor med deras adresser, enligt `world.json`.
- [ ] Spelaren har en identitet med namn, roll och arbetsplats som visas i inkorgen och används i riktade mejl.
- [ ] Det finns 4 nivåer med 6 mejl vardera. Varje nivå har minst 2 äkta mejl, och minst 1 av dem ser misstänkt ut vid första anblick.
- [ ] Svårigheten ökar per nivå enligt temana i ARCHITECTURE.md (avsnittet "Nivåteman").
- [ ] Användaren har godkänt varje nivå innan den räknas som klar.

### F12: Animationer och respons
**Som** spelare **vill jag** se tydligt vad som händer när jag gör något **så att** spelet känns genomarbetat.
**Acceptanskriterier:**
- [ ] Alla 10 rörelser i tabellen "Rörelse" i `docs/DESIGN.md` finns: hav, intro, öppna mejl, flagga, stämpel, avslöja krokar, "Du nappade!", poäng, flöte och nivåresultat.
- [ ] Rörelse som spelaren inte själv har startat finns bara på två ställen: havets vågor och introsekvensen på startskärmen. Det ändrades 2026-12-27 efter användarens feedback om "mer spelkänsla … mer färger och animationer" (tillägg i ADR 0005).
- [ ] `prefers-reduced-motion: reduce` gör vågorna statiska och ersätter all rörelse med en övertoning. Skakningen och den fallande kroken försvinner.

## Icke-funktionella krav
| Id | Krav | Mätbart mål | Hur det verifieras |
|---|---|---|---|
| N1 | Prestanda | Lighthouse Performance ≥ 90 (mobil). Huvudbundlen är under 250 kB gzip. | Lighthouse i Chrome mot live-URL:en; `npm run build` visar storleken |
| N2 | Integritet | Inga nätverksanrop till andra ursprung när spelet körs, ingen persondata och inga cookies | Playwright-test som kontrollerar att alla anrop går till samma ursprung |
| N3 | Grundläggande tillgänglighet | Alla delar och knappar går att nå med tangentbordet, fokus syns, text har kontrast ≥ 4.5:1 och reduced motion respekteras | Playwright-test med tangentbord; manuell kontroll av kontrasten i T2.1 |
| N4 | Kompatibilitet | Spelet fungerar i aktuella Chrome, Firefox och Safari, även på iOS. Det går att spela från 360 px bredd. | Playwright med Chromium (desktop) och WebKit (iPhone-emulering) samt en manuell runda på riktig mobil |
| N5 | Kodkvalitet | `strict` TypeScript, 0 lintvarningar och grön CI på `main` | `npm run check` och GitHub Actions |
| N6 | Innehållets korrekthet | Allt innehåll följer schemat och invarianterna i ARCHITECTURE.md | `src/content/content.test.ts` i CI |

## Begränsningar
- Tidsbudgeten är cirka 20–40 timmar kvällstid.
- Repot är publikt (`jockedanling/natfiske`, bekräftat av användaren 2026-12-27), så inget får vara hemligt.
- Licensen är MIT med raden `Copyright (c) 2026 Joakim Danling` (bekräftat av användaren 2026-12-27).
- Spelet ska kunna köras som statisk sajt på GitHub Pages under `https://jockedanling.github.io/natfiske/`, alltså med `base: '/natfiske/'`.

## Antaganden
- `ANTAGANDE:` Fördelningen per nivå är 4 phishing och 2 äkta. Det kan justeras när en nivå granskas.
- `ANTAGANDE:` GitHub Pages och Googles Safe Browsing flaggar inte sajten, eftersom den inte har några formulär, inga verkliga varumärken, inga länkar som går att följa och tydligt säger att den är ett spel. Om sajten ändå flaggas: lägg till en tydligare banderoll och kontakta GitHub, och skriv en ADR om eventuell flytt.

## Öppna frågor
- `ÖPPEN FRÅGA:` Är poängvärdena (+100, +50, −25) och stjärngränserna (90/70/50 %) balanserade? **Påverkar:** F7, F9. **Tillfälligt beslut:** värdena i ARCHITECTURE.md används och utvärderas när användaren speltestar nivå 1 (T3.1).
- **Avgjort 2026-12-27 (T1.5):** Hela meningen är den del man flaggar. Användaren speltestade spiken och tyckte att det kändes rättvist. Den markerade frasen visas bara i feedbacken (ARCHITECTURE, "Syntax i brödtexten").

## Ordlista
| Term | Kodnamn | Betydelse i det här projektet |
|---|---|---|
| Mejl | `Email` | Ett meddelande i en nivå. Har alltid en `verdict`. |
| Dom | `Verdict` | `'phishing'` eller `'legit'`. Det är både mejlets facit och spelarens svar. |
| Del | `Part` | Den minsta klickbara enheten i ett mejl: avsändare, ämne, mening, länk eller bilaga. En markerad fras är **inte** en del, utan en `highlight` på sin mening. |
| Varningstecken | `Clue` | Något i ett phishingmejl som avslöjar det. Hör alltid till exakt en del. |
| Flagga | `flag` | Spelaren markerar en del som misstänkt. |
| Träff | `hit` | En flaggad del som har ett varningstecken. |
| Falsklarm | `falseFlag` | En flaggad del utan varningstecken. |
| Missat tecken | `missed` | Ett varningstecken som inte flaggades. |
| Nivå | `Level` | En samling av 6 mejl med ett gemensamt tema och en svårighetsgrad. |
| Nivåomgång | `LevelRun` | En pågående genomspelning av en nivå. Den sparas inte. |
| Spelvärld | `World` | De fiktiva företagen, kollegorna och spelarens identitet. |
| Kända avsändare | `KnownSenders` | Panelen som visar spelvärldens riktiga domäner och adresser. |
| Granskningspanel | `Inspector` | Panelen som visar detaljerna om den valda delen och har flaggknappen. |
| Krok | (i gränssnittet för `Clue`) | Spelets ord för varningstecken, till exempel "Krok: Fel avsändardomän". Förklaringen använder alltid de riktiga begreppen (DESIGN.md). |
| Nappa / "Du nappade!" | (`correct === false` och phishing) | Ett phishingmejl bedömdes som äkta. |
| Flöte | (HUD) | Ett mejl i nivån som det visas i HUD:en, 6 per nivå. |
| Farleden | `LevelSelect` | Nivåvalet, där varje nivå är en boj längs en farled. |

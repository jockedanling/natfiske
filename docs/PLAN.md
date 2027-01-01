# Plan: Nätfiske

> **Så här används planen:** Ta den första uppgiften som inte är avbockad. En uppgift är klar när "Klart när" är uppfyllt och "Verifiera" har gått igenom. Bocka sedan av den och committa (se AGENTS.md). Ändra inte ordningen utan att fråga. Undantaget är en 👤-uppgift som väntar på användaren (se Självständighet i AGENTS.md).
> Varje milstolpe är en vertikal skiva: när den är klar finns något som kan köras och visas upp.
> 👤 betyder att uppgiften kräver användaren (granskning, beslut eller något på GitHub). Stanna där och fråga.

## Milstolpe 1: Gående skelett och spike på mekaniken
**Mål:** Ett projekt som byggs, testas och publiceras automatiskt, med ett enda hårdkodat mejl som går att spela igenom på dator och mobil.
**Klart när:** Live-URL:en visar spiken, CI är grönt och användaren har bedömt mekaniken (T1.5).
**Risk som testas:** Att mekaniken klicka, granska och flagga känns rättvis och fungerar på touchskärm (ARCHITECTURE, "Kända risker").

- [x] **T1.1** Sätt upp projektet enligt "Uppsättning" i ARCHITECTURE (`npm create vite`, react-ts, städa). Använd React 19 och TypeScript ~7.1 (`strict`) med Tailwind 4, samt oxlint och Prettier konfigurerade enligt "Lint" och "Prettier" i AGENTS.md. Lägg till `.nvmrc` (22), `LICENSE` (MIT, se SPEC "Antaganden"), `.gitignore` (lägg till `playwright-report/` och `test-results/`), `.prettierignore` och `vite.config.ts` med `base: '/natfiske/'`. Lägg till de npm-skript som AGENTS.md anger för T1.1. Lägg till sidfoten med texten om påhittade avsändare (Gränser i AGENTS.md). Kör `git init -b main` och committa underlaget och koden.
  - Klart när: `npm run dev` visar rubriken "Nätfiske" på `http://localhost:5173/natfiske/`, och rubriken har en Tailwind-färgklass (t.ex. `text-blue-700`) som syns i webbläsaren.
  - Verifiera: `npm run format:check && npm run lint && npm run typecheck && npm run build`, och kontrollera rubriken och färgen manuellt i webbläsaren. Den manuella kontrollen täcks automatiskt av e2e-testet i T1.2.
  - Krav: N5
  - Beror på: –
- [x] **T1.2** Lägg till Vitest (konfiguration i `vite.config.ts`, miljön `node` som standard, `src/test/setup.ts` med jest-dom) och Playwright enligt raden "E2E" i ARCHITECTURE: projekten `desktop` och `mobile` samt `webServer` med preview. Lägg till de skript som AGENTS.md anger för T1.2. Skriv `src/smoke.test.ts`, ett test som alltid går igenom och som tas bort i T2.2, och `e2e/smoke.spec.ts`, som kontrollerar att rubriken "Nätfiske" syns, att den har Tailwind-färgen (`toHaveCSS('color', …)`) och att sidfoten finns.
  - Klart när: båda testsviterna körs och går igenom lokalt.
  - Verifiera: `npm run check && npm run test:e2e`
  - Krav: N4, N5
  - Beror på: T1.1
- [x] **T1.3** 👤 Skriv `.github/workflows/ci.yml` enligt raderna "CI" och "Produktion" i ARCHITECTURE. **Fråga användaren en gång om alla tre stegen och gör dem i den här ordningen:** (1) skapa det publika repot **utan** push (`gh repo create jockedanling/natfiske --public --source . --remote origin`), (2) sätt Pages-källan till "GitHub Actions" (`gh api`-kommandot i ARCHITECTURE), (3) `git push -u origin main`. Med den ordningen är Pages redan konfigurerat när deploy-jobbet körs första gången.
  - Klart när: CI är grönt på `main` och live-URL:en visar sidan.
  - Verifiera: `gh run list --limit 1` visar success, och `curl -sI https://jockedanling.github.io/natfiske/` ger 200.
  - Krav: N5
  - Beror på: T1.2
- [x] **T1.4** Spike: bygg `src/spike/SpikeEmail.tsx` med **ett hårdkodat phishingmejl** från ett fiktivt företag som du hittar på (följ Gränser i AGENTS.md; användaren behöver inte godkänna det). Mejlet ska ha avsändare, ämne och 2 stycken med 3–4 meningar vardera. Varningstecknen är 4: avsändardomänen, **en** brådskande fras i stycke 1 (hela meningen är delen, se ARCHITECTURE), länken i stycke 1 (adressen stämmer inte) och bilagan (dubbel filändelse). Stycke 2 har inga tecken. En mening som delas av en länk räknas som en mening. Delarna följer "HTML-element" i ARCHITECTURE. Testa särskilt att en lång meningsdel bryts över flera rader som vanlig text. Lägg till en enkel Inspector med detaljer och "Flagga som misstänkt"/"Ta bort flagga", statusfält enligt ARCHITECTURE, knapparna "Rapportera som phishing" och "Det är äkta", och en resultatlista med rubrikerna "Hittade tecken", "Missade tecken" och "Falsklarm" (enkel poäng enligt "Poängregler"). I spiken får poängen räknas i komponenten. Det undantaget gäller bara `src/spike/`. Ett nytt klick på den valda delen avmarkerar den. På skärmar under 768 px visas Inspector direkt under mejlet, och på desktop bredvid. Efter domen finns knappen "Spela igen", som nollställer spiken. Visa texten om påhittade avsändare (Gränser). `App.tsx` behåller rubriken "Nätfiske" och visar `SpikeEmail` under den. Motor och schema behövs inte. Skriv ett e2e-test som körs i båda projekten (`tap()` när `isMobile`, annars `click()`), väljer länken och kontrollerar att `href` syns i Inspector. Övriga texter i gränssnittet väljer du själv och skriver på svenska.
  - Klart när: hela flödet går att spela på dator och i mobilemulering. Om T1.3 är klar visar live-URL:en spiken efter push (fråga först).
  - Verifiera: `npm run check && npm run test:e2e`, och spela manuellt en gång med mus och en gång i webbläsarens mobilemulering.
  - Krav: F4, F5, F6 (förenklat)
  - Beror på: T1.2. T1.3 behövs bara för att spiken ska synas live.
- [x] **T1.5** 👤 Utvärdera spiken. Be användaren spela den på dator och på sin egen mobil och svara på tre frågor: (1) Kändes det rättvist att hela meningen var den del man flaggade? (2) Var det tydligt vad som var klickbart? (3) Fungerade Inspector på mobilen? Skriv in svaren i loggen nedan. Det räcker att användaren svarar för att indelningen i delar ska kunna ändras, eftersom den är en ÖPPEN FRÅGA och inte en del av det låsta beslutet i ADR 0002. Själva mekaniken (välja, granska, flagga, döma) är låst. Om den ska ändras krävs ett uttryckligt ja från användaren. Vid ändringar uppdateras ARCHITECTURE och en ny ADR skrivs.
  - Klart när: användaren har svarat, loggen är uppdaterad och den öppna frågan om indelning av delar är stängd i SPEC.
  - Verifiera: SPEC innehåller inte längre `ÖPPEN FRÅGA:` om delarnas indelning.
  - Krav: F4
  - Beror på: T1.4

## Milstolpe 2: Spelmotor och riktigt gränssnitt
**Mål:** Hela spelet fungerar med riktig motor, validerat innehåll och framsteg, men än så länge med en nivå som bara har exempelmejl.
**Klart när:** Man kan starta, välja nivå, spela 6 exempelmejl, få feedback och resultat, ladda om och se att framstegen finns kvar. CI är grönt.

- [x] **T2.1** 👤 Designplan. Använd skillen `frontend-design` och skriv `docs/DESIGN.md`: 4–6 namngivna färger med hexkoder, typsnitt och deras roller (`@fontsource`), en typografisk skala, en layoutskiss i ASCII för start, nivåval, inkorg, mejlvy och feedback, samt principer. Följ den visuella regeln i ARCHITECTURE: inkorgen ska se ut som ett vanligt mejlprogram, och identiteten finns i ramen. Kontrollera att kontrasten är minst 4.5:1 för textfärgerna. **Användaren godkänner planen.**
  - Klart när: `docs/DESIGN.md` finns och användaren har godkänt den.
  - Verifiera: Användaren har godkänt. Kontrastvärdena står i filen.
  - Krav: F12, N3
  - Beror på: T1.5
- [x] **T2.2** Skriv schemat och innehållsvalideringen: `src/engine/schema.ts` med typerna från ARCHITECTURE, `validateContent` med alla 8 invarianterna och `BANNED_TERMS`. Skapa `src/content/world.json` med spelaren, 3–4 kollegor och 5–6 fiktiva företag (bank, e-legitimation, skattemyndighet, paketbolag, streamingtjänst och spelarens arbetsgivare). Skriv `src/content/index.ts` och en nivå med 6 enkla **exempelmejl** (`level-1.json`, 4 phishing och 2 äkta) som senare ersätts i M3. Testa varje invariant med ett trasigt exempel. Ta bort `src/smoke.test.ts`.
  - Klart när: Validering av riktigt innehåll går igenom, och varje invariant har ett test som visar att den fångar fel.
  - Verifiera: `npm test -- schema content`
  - Krav: F11, N6
  - Beror på: T2.1
- [x] **T2.3** Skriv `src/engine/parts.ts` (`toParts`) med tester för meningsindelning (även `SWEDISH_ABBREVIATIONS`), markerade fraser (`clueId` och `highlight` på meningen), länkar som delar en mening, radbrytningar, deterministiska id:n (även att länkar inte räknas i `<index>`) och fel vid omatchade markeringar eller två tecken i samma mening. Följ det som beslutades i T1.5.
  - Klart när: Alla exempelmejl går att tolka, och testerna täcker varje regel i "Syntax i brödtexten".
  - Verifiera: `npm test -- parts`
  - Krav: F4
  - Beror på: T2.2
- [x] **T2.4** Skriv `src/engine/scoring.ts` (`scoreEmail` och `scoreLevel`) med tester för varje rad i "Poängregler": rätt och fel dom, träffar, falsklarm, golvet, maxpoäng, alla stjärngränser och att det inte lönar sig att flagga allt.
  - Klart när: Testerna täcker alla regler.
  - Verifiera: `npm test -- scoring`
  - Krav: F7, F9
  - Beror på: T2.3
- [x] **T2.5** Skriv `src/engine/progress.ts` med tester mot en låtsaslagring: läsa in, spara bara bättre resultat, nollställa, trasig JSON, fel version och lagring som kastar fel samt `isUnlocked`.
  - Klart när: Alla fall i "Tillstånd och persistens" har ett test.
  - Verifiera: `npm test -- progress`
  - Krav: F2, F10
  - Beror på: T2.4
- [x] **T2.6** Skriv `src/engine/gameReducer.ts` (`createGameReducer`) med tester för en hel nivå från start till resultat och för felvägarna i "Viktiga flöden": flaggning efter dom, okända id:n och låsta nivåer.
  - Klart när: En nivå kan spelas från början till slut i ett test utan DOM.
  - Verifiera: `npm test -- gameReducer`
  - Krav: F3, F5, F6, F9
  - Beror på: T2.5
- [x] **T2.7** Bygg gränssnittet för inkorgen och mejlvyn ovanpå motorn: `App.tsx` med `useReducer`, `Inbox`, `EmailView`, `Inspector` och `StatusBar` enligt `docs/DESIGN.md`. Ta bort `src/spike/`. Inspector är en sidopanel på desktop och ett bottenark på skärmar under 768 px.
  - Klart när: Exempelnivån går att spela till och med domen på dator och mobil, och alla delar går att välja med Tab och Enter.
  - Verifiera: `npm run check && npm run test:e2e`, och spela manuellt.
  - Krav: F3, F4, F5, F6, N3, N4
  - Beror på: T2.6
- [x] **T2.8** Bygg `Feedback`, `LevelResult`, `LevelSelect` och `StartScreen`, och spara framstegen på resultatskärmen. Lägg till "Nollställ framsteg" med bekräftelse och en Error Boundary.
  - Klart när: Hela flödet fungerar från start till resultat. Efter en omladdning syns poängen i nivåvalet, och nästa nivå visas som låst eller upplåst (testa med en tillfällig nivå 2 i en testfixtur, inte i det riktiga innehållet).
  - Verifiera: `npm run check && npm run test:e2e`
  - Krav: F1, F2, F8, F9, F10
  - Beror på: T2.7
- [x] **T2.9** Bygg panelen `KnownSenders` och visa spelarens identitet i inkorgen.
  - Klart när: Panelen öppnas från inkorgen och listar allt som finns i `world.json`.
  - Verifiera: `npm run test:e2e`, där ett test öppnar panelen och hittar en företagsdomän.
  - Krav: F11
  - Beror på: T2.8
- [x] **T2.10** Skriv skillen `.claude/skills/natfiske-niva/SKILL.md` för nivåinnehåll. Den ska hänvisa till ARCHITECTURE (schema, syntax, invarianter och nivåteman) i stället för att kopiera texten därifrån. Den ska innehålla en katalog över svenska phishingmönster med fiktiva varumärken, regler för äkta mejl som ser skumma ut, en checklista för förklaringar (en rubrik och 1–3 meningar som säger vad tecknet är och vad man ska göra i stället), krav på svenska utan översättningskänsla, samt ett sista steg där agenten kör `npm test -- content` och lämnar utkastet till användaren för granskning.
  - Klart när: Skillen finns och har testats genom att den skrev om ett av exempelmejlen så att validering gick igenom.
  - Verifiera: `npm test -- content`
  - Krav: F11
  - Beror på: T2.9

## Milstolpe 3: Innehåll
**Mål:** De 24 riktiga mejlen i 4 nivåer, granskade och godkända av användaren.
**Klart när:** Alla fyra nivåerna är godkända, exempelmejlen är borta och CI är grönt.

- [x] **T3.1** 👤 Nivå 1, "Uppenbart". Skriv 6 mejl med `natfiske-niva` och ersätt exempelmejlen. Användaren granskar mejlen och speltestar nivån. **Utvärdera poängvärdena** och stäng ÖPPEN FRÅGA om poäng i SPEC. Om värdena ändras skrivs en ADR.
  - Klart när: Användaren har godkänt nivån och poängfrågan är stängd.
  - Verifiera: `npm test -- content`, och användaren har godkänt.
  - Krav: F7, F11
  - Beror på: T2.10
- [x] **T3.2** 👤 Nivå 2, "Förklätt". 6 mejl, användaren granskar och godkänner.
  - Klart när: Användaren har godkänt.
  - Verifiera: `npm test -- content`
  - Krav: F11
  - Beror på: T3.1
- [ ] **T3.3** 👤 Nivå 3, "Riktat". 6 mejl som använder spelarens identitet och kollegorna i `world.json`. Användaren granskar och godkänner.
  - Klart när: Användaren har godkänt.
  - Verifiera: `npm test -- content`
  - Krav: F11
  - Beror på: T3.2
- [ ] **T3.4** 👤 Nivå 4, "Avancerat". 6 mejl, användaren granskar och godkänner. Kontrollera sedan att `validateContent` kräver exakt 4 nivåer.
  - Klart när: Användaren har godkänt och alla fyra nivåerna kan spelas i följd.
  - Verifiera: `npm run check`
  - Krav: F11
  - Beror på: T3.3

## Milstolpe 4: Finish och portfolio
**Mål:** Spelet känns genomarbetat och repot säljer projektet.
**Klart när:** Alla krav i SPEC är uppfyllda, README är klar och live-URL:en visar slutversionen.

- [ ] **T4.1** Lägg till animationer med Motion enligt F12 och `docs/DESIGN.md`. Använd `useReducedMotion` eller `MotionConfig reducedMotion="user"`.
  - Klart när: Alla tillfällen i F12 har en animation, och reduced motion stänger av rörelserna.
  - Verifiera: Manuellt med `prefers-reduced-motion` emulerat i DevTools, och `npm run test:e2e` går fortfarande igenom.
  - Krav: F12, N3
  - Beror på: T3.4
- [ ] **T4.2** Finputsa för mobil: träffytor på minst 44 px, layout från 360 px bredd och ett bottenark för Inspector som inte täcker domknapparna.
  - Klart när: En hel nivå går att spela vid 360 px bredd utan horisontell scroll.
  - Verifiera: `npm run test:e2e` med ett test som spelar en hel nivå i `mobile`.
  - Krav: N4
  - Beror på: T4.1
- [ ] **T4.3** Skriv e2e-tester för N2 (alla anrop till samma ursprung), N3 (en nivå spelad bara med tangentbordet) och en hel nivå på desktop.
  - Klart när: Testerna finns och går igenom i båda projekten.
  - Verifiera: `npm run test:e2e`
  - Krav: N2, N3, N4
  - Beror på: T4.2
- [ ] **T4.4** Skriv README på engelska: en mening om spelet, länk till live-demon, en skärmdump eller GIF, hur spelet fungerar, stacken, en kort arkitekturbild (Mermaid), hur innehållet skrivs, kommandon och att allt i spelet är fiktivt. Lägg till CI-badge.
  - Klart när: README har alla delar ovan och bilden visas på GitHub.
  - Verifiera: Läs README på GitHub efter push (fråga först).
  - Krav: Syfte (SPEC)
  - Beror på: T4.3
- [ ] **T4.5** 👤 Slutkontroll. Kör Lighthouse på live-URL:en för N1, kontrollera bundlestorleken, gör en review med skillen `audit-as-frontend-eng` och åtgärda det viktigaste. Användaren spelar igenom allt på sin egen mobil.
  - Klart när: N1 är uppfyllt, och användaren har spelat igenom på mobilen.
  - Verifiera: Lighthouse-poängen och bundlestorleken står i loggen.
  - Krav: N1, N4
  - Beror på: T4.4

## Logg
- **2026-12-25:** Underlaget skrevs med `projektstart`. ADR 0001–0007 är accepterade. Skillen `frontend-design` installerades globalt för T2.1.
- **2026-12-25:** Kallstartstestet gav 4/5 och 35 frågor. Alla luckor är åtgärdade i dokumenten. Den viktigaste ändringen: en markerad fras är inte längre en egen del, eftersom det avslöjade svaret. Nu är hela meningen delen och frasen markeras bara i feedbacken (ARCHITECTURE, SPEC F4).
- **2026-12-25:** Det andra kallstartstestet gav 4/5 och 24 frågor (1 som kunde blockera, 23 mindre). Alla är åtgärdade. Den viktigaste ändringen: meningsdelar är `<span role="button">`, eftersom en `<button>` inte bryts över flera rader (ARCHITECTURE "HTML-element", tillägg 2 i ADR 0002). Dessutom rättades ordningen för repo, Pages och push i T1.3, CI:s två jobb beskrevs och en regel för vilket dokument som gäller vid motsägelser lades till i AGENTS.
- **2026-12-27:** T1.1 är klar. Vites mall levererade TypeScript 7.1 och oxlint, och användaren valde att följa den (ADR 0008 ersätter delar av 0001). Användaren bekräftade licensen MIT med namnet Joakim Danling och repot `jockedanling/natfiske`.
- **2026-12-27:** T1.2 är klar. Playwrights WebKit fungerar inte på macOS 14 (utvecklingsmaskinen), så `mobile` kör där i Chromium med iPhone-emulering. Riktig WebKit körs bara i CI (ARCHITECTURE, raden "E2E").
- **2026-12-27:** T1.3 är klar. Repot `jockedanling/natfiske` är skapat (publikt), Pages-källan är "GitHub Actions" och första CI-körningen var grön på 66 s, med e2e på riktig WebKit. Live-adressen `https://jockedanling.github.io/natfiske/` svarar 200.
- **2026-12-27:** T1.4 är klar. Spiken har ett phishingmejl från det fiktiva "Fraktia" med 4 varningstecken. Skärmdumpar bekräftar att meningsdelar (`<span role="button">`) bryts över flera rader med ramen kvar. Efter domen markeras hittade och missade tecken med grön respektive röd ram. oxlints regel `jsx-a11y/prefer-tag-over-role` är avstängd på en enda rad i `PartButton` med en motivering. Att observera inför T1.5: på mobil hamnar Inspector under mejlet, så man måste scrolla efter att ha tryckt på en del.
- **2026-12-27, T1.5 (pågår):** Användaren speltestade. (1) Rättvisan: "rättvist". Indelningen per mening är bekräftad och den ÖPPNA FRÅGAN i SPEC är stängd. (2) Tydligheten: "bra". (3) Mobilen: "okej". Det går bra att Inspector ligger under mejlet. **Feedback om designen (underlag för T2.1), användarens ord:** "kändes tomt och för lite spelkänsla. Såg väldigt formellt ut och vill ha mer av spelkänsla med mer färger och animationer." T1.5 och därmed M1 är klara.
- **2026-12-27:** T2.1 är klar. `docs/DESIGN.md` är godkänd: "spelet är havet, mejlet är betet", med signalfärger, Recursive och 10 animationer. Följdändringar: SPEC F12 och ordlistan, tillägg i ADR 0005 och typsnittspaketet i ARCHITECTURE.
- **2026-12-27:** T2.2 är klar. `schema.ts` kontrollerar invariant 1–7, och 27 tester har ett trasigt exempel per regel. Ett mutationstest bekräftade att testerna går sönder när en invariant stängs av. **Invariant 8 (`toParts` lyckas) läggs till i T2.3**, eftersom parsern inte fanns än. `world.json` har spelaren Alex Lind på Fjällgren AB, 3 kollegor och 6 fiktiva företag (Kustbanken, Legimo, Skattekontoret, Fraktia, Streamly och Fjällgren). `level-1.json` har 6 exempelmejl (4 phishing och 2 äkta, varav ett skrikigt nyhetsbrev) som ersätts i M3. `src/smoke.test.ts` är borttagen.
- **2026-12-27:** T2.3 är klar. `toParts` gör om stycket till en sträng där länkar är platshållare, klipper vid meningsslut (utom efter `SWEDISH_ABBREVIATIONS` och inuti fraser), radbrytningar och länkar, och varje bit blir en del. Kontraktet för `Part` fick två fält (ARCHITECTURE): `before` (mellanslag eller radbrytning före delen, så att gränssnittet slipper gissa) och `trailing` (skiljetecken direkt efter en länk, så att en ensam punkt inte blir en klickbar fälla för falsklarm). Invariant 8 finns nu i `validateContent`. Testerna är 29 för parsern och 29 för schemat (60 totalt med innehållstesterna). Mutationskontrollen var grön.
- **2026-12-27:** T2.4 är klar. `scoring.ts` har `scoreEmail`, `scoreLevel` och `starsFor` (heltalsjämförelse, så att 21/30 ger exakt 2 stjärnor). Balansvakten mot riktigt innehåll hittade att strategin "flagga allt och allt som phishing" gav 1 stjärna på exempelnivån, eftersom krokarna satt för tätt. Det åtgärdades med **invariant 9** (högst en krok per tre delar, ADR 0009) och påfyllda exempelmejl. Poängvärdena är oförändrade och fortfarande en ÖPPEN FRÅGA till T3.1. Totalt 90 tester.
- **2026-12-27:** T2.5 är klar. `progress.ts` med 25 tester täcker allt i "Tillstånd och persistens": tom lagring, trasig JSON, fel version eller form, omöjliga stjärnor, lagring som kastar fel vid läsning och skrivning (då lever framstegen kvar i minnet), att bästa poäng och stjärnor sparas som max var för sig, nollställning och `isUnlocked`. Mutationskontrollen var grön. Totalt 115 tester.
- **2027-01-01:** T2.6 är klar. `gameReducer.ts` med 22 tester spelar en hel nivå utan DOM och täcker felvägarna: flaggning och ny dom efter domen, okända id:n och låsta nivåer. Åtgärder som inte gäller i det aktuella läget ger tillbaka samma state-objekt. Två preciseringar står i ARCHITECTURE: man kan byta mejl direkt från ett öppet mejl, och `backToInbox` gäller bara mejl utan dom. Mutationskontrollen var grön. Totalt 137 tester. `.gitattributes` med LF lades till, eftersom `npm run check` annars stoppar på Windows.
- **2027-01-01:** T2.7 är klar. Inkorgen, mejlvyn, Inspector, statusfältet, HUD:en och havet (stillastående till T4.1) ligger ovanpå motorn, med färger och typsnitt från DESIGN. `src/spike/` är borttagen. Från 1024 px syns inkorgslistan bredvid mejlet, och under 768 px är Inspector ett bottenark som aldrig täcker den valda delen. Tillfälligt till T2.8: spelet öppnas direkt i nivå 1, och `Feedback` och `LevelResult` är minimala (dom, poäng och sammanfattning, men inte hittade och missade krokar). Kvar till T4.2: arket kan täcka domknapparna tills man scrollar eller stänger det. E2e går igenom i Chromium och WebKit på Windows.
- **2027-01-01:** T2.8 är klar. Startskärmen, farleden, full feedback (hittade och missade krokar, falsklarm och markerad fras i mejlet), nivåresultatet, sparade framsteg, nollställning med bekräftelse och en Error Boundary finns. `App` tar emot `content` och `storage` som props, så att upplåsningen testas med en nivå 2 som bara finns i `src/test/appHarness.tsx`. Ny spelare går direkt från start till nivå 1, och den som har sparade framsteg kommer till nivåvalet. Tillagt utöver skisserna: "Avsluta nivån" i HUD:en, som frågar först om något mejl är bedömt. **Att ta ställning till i T3.1:** rätt dom på alla 6 mejl men inga flaggor ger 600 av 1 350 p, alltså 0 stjärnor. Totalt 145 tester.
- **2027-01-01:** T2.9 är klar. Överst i mejlprogrammet står spelarens namn, roll och arbetsplats (och adressen från 640 px) samt knappen "Kända avsändare". Panelen är en inbyggd `<dialog>` och går att öppna även medan man läser ett mejl, så att adresserna kan jämföras direkt. Ett e2e-test kontrollerar att allt i `world.json` listas.
- **2027-01-01:** T2.10 är klar och därmed M2. Skillen `natfiske-niva` hänvisar till dokumenten för reglerna och har själv planering, mönsterkatalog, regler för äkta mejl, checklista för förklaringar, språkkrav och överlämning. Den testades genom att följas för hand på exempelmejlet `l1-streamly-betalning`, som gick från 3 till 4 krokar. Mejlet hade ett tecken som blandade stavfel och hot och en opersonlig hälsning som var ett omarkerat tecken, så att spelaren hade fått avdrag för att ha rätt. Förklaringarna säger nu också vad man ska göra i stället. **Till T3.1:** e2e och `App.test.tsx` spelar Fraktia-mejlet och behöver uppdateras när det byts ut.
- **2027-01-01:** T3.1 är klar. Användaren godkände de 6 mejlen i nivå 1: Fraktia, Kustbanken, Streamly och Vinstlotteriet (phishing) samt Maria Holm och Kustbankens nyhetsbrev (äkta). Poängvärdena och stjärngränserna behålls, så ingen ny ADR behövs och frågan i SPEC är stängd. Nivån ger högst 1 400 p. Med rätt domar och inga falsklarm krävs 2, 8 respektive 14 av 16 krokar för 1, 2 och 3 stjärnor. E2e-testerna spelar det nya Fraktia-mejlet.
- **2027-01-01:** T3.2 är klar. Användaren godkände de 6 mejlen i nivå 2: Legimo, Skattekontoret, Kustbanken och Fraktia (phishing) samt Fraktias påminnelse och Sara Ek (äkta). Varje falsk avsändare använder ett eget domänknep, och sändningsnumret i Saras mejl bekräftar Fraktias äkta påminnelse. Nivån har 14 krokar och ger högst 1 300 p. Ny regel i skillen: minst 13 krokar per nivå, annars räcker rätt domar utan flaggor till en stjärna. Totalt 149 tester.

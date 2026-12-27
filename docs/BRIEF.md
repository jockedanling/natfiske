# Projektbrief: Nätfiske

> Källa till *avsikten*. Skriven 2026-12-25 utifrån intervju med användaren. Användarens egna val är markerade som låsta i ADR:erna.

---

## 1. Kärnan
- **En mening:** Ett webbaserat spel där spelaren granskar mejl i en simulerad inkorg, avgör om de är phishing eller äkta och pekar ut de konkreta varningstecknen.
- **Problemet:** Phishing lurar folk för att de inte vet *var* de ska titta. De flesta träningsspel låter en gissa mellan "phishing" och "äkta", och då kan man gissa rätt utan att lära sig något. Svenska hot (falska BankID-, Skatteverket- och paketmejl) saknas nästan helt i befintliga spel.
- **Hur ser det ut när det lyckas?** En besökare på GitHub klickar på live-demon, spelar en nivå på några minuter och har lärt sig minst ett nytt varningstecken. Den som läser repot ser ett välstrukturerat, testat TypeScript- och React-projekt.

## 2. Användare och användning
- **Primär användare:** en besökare på portfolion (rekryterare, utvecklare, vänner). Ingen förkunskap om säkerhet.
- **Sekundär användare:** den som läser koden (rekryterare, tekniska intervjuare).
- **Viktigaste sakerna en användare ska kunna göra:**
  1. Som spelare vill jag öppna ett mejl och undersöka avsändare, länkar (hover eller tryck) och bilagor, så att jag kan bedöma om mejlet är falskt.
  2. Som spelare vill jag klicka på det som verkar misstänkt och få poäng för de varningstecken jag hittar, så att jag tränar på att se de faktiska tecknen.
  3. Som spelare vill jag få en förklaring direkt efter varje mejl (vad jag missade och varför), så att jag lär mig.
  4. Som spelare vill jag ta mig igenom nivåer med stigande svårighet, så att det känns som att jag blir bättre.
  5. Som spelare vill jag bli straffad om jag flaggar ett äkta mejl, så att jag inte lär mig att misstänka allt.
- **Var och hur används det?** I webbläsaren. Byggt för desktop först, men det ska också gå att spela på mobil, där ett tryck eller långtryck på en länk visar den riktiga adressen.

## 3. Omfattning
- **MVP:**
  - 4–5 nivåer med 6–8 mejl vardera (cirka 30 mejl), med stigande svårighet från uppenbart bedrägeri till riktade attacker och falska fakturor.
  - En blandning av phishing och äkta mejl, där vissa äkta mejl ser lite skumma ut.
  - Interaktiv granskning av avsändare, länkar (den riktiga adressen visas) och bilagor.
  - Spelaren pekar ut varningstecken. Poäng ges för träffar, och falsklarm ger avdrag.
  - En förklaring efter varje mejl.
  - Svensk vinkel med fiktiva varumärken som motsvarar BankID, Skatteverket och PostNord.
  - Mejlen lagras som JSON-data.
  - Lokala rekord och framsteg sparas i localStorage.
  - Polerade animationer.
  - Tester, CI och live-demo på GitHub Pages.
- **Kan vänta:** endless-läge med tidspress, ljud och musik, full tillgänglighet (skärmläsare), engelsk översättning, sms-phishing.
- **Icke-mål:**
  - ingen backend och inga konton
  - ingen global topplista
  - inga AI-genererade mejl (allt skrivs som JSON)
  - inga verkliga varumärken eller myndighetsloggor (föreslaget i första samtalet, användaren invände inte)

## 4. När är det klart?
- **Acceptanskriterier:** Det är klart när jag kan öppna live-länken från README:n, spela igenom alla nivåer på dator och mobil, få poäng och förklaringar, och när CI är grönt.
- **Kvalitetskrav:** Spelet ska kännas snabbt (statisk sajt) och fungera i aktuella Chrome, Firefox och Safari, även Safari på iOS. ANTAGANDE: grundläggande tangentbordsnavigering och semantisk HTML ingår, men full skärmläsaranpassning gör det inte.

## 5. Tekniska förutsättningar
- **Låsta val:** React, TypeScript (användaren har aldrig skrivit TypeScript och vill lära sig, så agenten förklarar typerna när den använder dem), GitHub som hem för repot.
- **Preferenser:** Vite, GitHub Pages och GitHub Actions.
- **Data:** All spelinnehåll är statisk JSON i repot. Ingen persondata. localStorage används bara för framsteg och rekord.
- **Integrationer:** inga.
- **Drift:** GitHub Pages, gratis.

## 6. Ramar
- **Tidsbudget:** några veckor av kvällstid, ungefär 20–40 timmar.
- **Vem bygger:** användaren tillsammans med agenter. Repot är publikt.
- **Kunskapsnivå:** Hyfsat bekväm med React och JavaScript. Har aldrig skrivit TypeScript.

## 7. Arbetssätt med agenten
- **Självständighet:** Agenten kör tills en milstolpe är klar och frågar bara vid större beslut.
- **Innehåll:** Agenten skriver utkast till mejl, varningstecken och förklaringar per nivå. Användaren granskar och godkänner innan en nivå räknas som klar.
- **Tester:** Vitest för spellogik och validering av innehåll, och några Playwright-tester för de viktigaste flödena.
- **Git:** Agenten committar efter varje verifierad uppgift och pushar aldrig utan att fråga.
- **Språk:** Gränssnittet och mejlen är på svenska. Kod, identifierare, commits och README är på engelska. Dokumentationen i `docs/` är på svenska.

## 8. Referenser
- Inga än.

## 9. Osäkerheter
- Hur poängsystemet ska balanseras mellan träffar, falsklarm och missade tecken.
- Hur mekaniken för att peka ut tecken fungerar bra på mobil.

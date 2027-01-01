---
name: natfiske-niva
description: Skriver eller skriver om mejl och hela nivåer till spelet Nätfiske (src/content/levels/level-N.json) - phishingmejl med varningstecken, äkta mejl som ser skumma ut, förklaringar och sammanfattningar. Använd den för allt nytt eller ändrat mejlinnehåll i spelet, även ett enda mejl.
---

# Skriva nivåer till Nätfiske

Målet med varje mejl är att spelaren lär sig **var man ska titta**. Ett bra mejl går att avgöra genom att granska det, och efter feedbacken vet spelaren vad den ska göra nästa gång.

Resultatet är alltid ett **utkast**. Bara användaren kan godkänna en nivå.

## 1. Läs först
Reglerna står i dokumenten och upprepas inte här. Gäller något annat där än här, så gäller dokumenten.

- `docs/ARCHITECTURE.md`: "Typer", "Syntax i brödtexten", "Invarianter", "Poängregler" och "Nivåteman".
- `docs/SPEC.md`: F11, och ordlistan för de ord spelet använder.
- `AGENTS.md`: "Gränser".
- `src/content/world.json`: de enda företag och kollegor som spelaren kan kontrollera mot.
- De nivåer som redan finns i `src/content/levels/`, så att mejl och knep inte upprepas.

Är nivån redan godkänd av användaren (se loggen i `docs/PLAN.md`) frågar du innan du ändrar något.

## 2. Planera nivån innan du skriver
Gör en tabell med en rad per mejl: id, dom, avsändare, mönster ur katalogen, varningstecken med kategori, och **vad spelaren lär sig**. Kontrollera sedan:

- Varje phishingmejl lär ut något som inget annat mejl i nivån gör.
- Nivån blandar avsändare, kategorier och längd. Alla phishingmejl ska inte ha samma uppsättning tecken.
- Minst ett äkta mejl ser misstänkt ut, och det andra är vardagligt.
- Varken ordningen i inkorgen, längden eller förekomsten av länkar och bilagor avslöjar domen. Lägg inte alla äkta mejl sist, och låt något äkta mejl ha en länk eller bilaga.
- Nivån har minst 13 varningstecken sammanlagt (med 4 phishing och 2 äkta). Annars räcker rätt domar utan en enda flagga till en stjärna, och T3.1 bygger på att det inte ska gå.
- Mejl-id:n skrivs `l<nivå>-<avsändare>-<ämne>`, till exempel `l2-fraktia-ombud`.

## 3. Katalog över svenska phishingmönster
Välj mönster efter nivåns tema i ARCHITECTURE. Alla namn kommer från `world.json`. Domänerna är exempel på hur en förfalskning kan se ut, inte en lista att kopiera från.

| Mönster | Så fungerar det | Avsändare i spelet | Tecken som passar | Nivå |
|---|---|---|---|---|
| Vinst eller arv | En stor summa väntar, men en avgift krävs först | Påhittat lotteri, "advokat" | `context`, `request`, `sender` | 1 |
| Spärrat konto | Hot om stängning, länk för att "häva spärren" | Kustbanken | `urgency`, `link`, `sender` | 1–2 |
| Misslyckad betalning | Abonnemanget stängs om kortet inte uppdateras | Streamly | `link`, `urgency`, `language` | 1–2 |
| Liten avgift för paket | Tull eller porto på några tior. Summan är låg så att man inte tänker efter | Fraktia | `link`, `request` | 1–2 |
| Skatteåterbäring | Pengar att hämta, gärna när återbäringen ändå är aktuell | Skattekontoret | `link`, `sender`, `request` | 2 |
| E-legitimation som "går ut" | Måste förnyas via länken eller genom att man legitimerar sig | Legimo | `link`, `request` | 2 |
| Ring oss genast | Ett "köp" måste stoppas per telefon. Bedragaren tar över i samtalet | Kustbanken | `request`, `urgency` | 2–3 |
| Chefen har bråttom | Presentkort eller en snabb betalning, "jag sitter i möte, ring inte" | "Maria Holm" från fel adress | `sender`, `request`, `urgency` | 3 |
| Kollega delar ett dokument | En länk till en fil som man väntar sig i jobbet | "Sara Ek", "Jonas Berg" | `link`, `context` | 3 |
| IT-supporten | Brevlådan är full, lösenordet går ut, kontot ska flyttas | "Jonas Berg" | `sender`, `link`, `request` | 3 |
| Nytt kontonummer | En leverantör "har bytt bank" inför nästa faktura | Påhittad leverantör | `request`, `context`, `sender` | 4 |
| Falsk faktura | En rimlig summa för något ingen har beställt | Påhittat företag | `attachment`, `context` | 4 |
| QR-kod i stället för länk | Koden döljer adressen och flyttar offret till mobilen | Legimo, Fjällgren | `attachment`, `request` | 4 |
| Upprepade inloggningsförfrågningar | "Godkänn för att få slut på notiserna" | Legimo, "Jonas Berg" | `request`, `context` | 4 |

### Förfalskade domäner, från lätt till svårt
1. Främmande domän eller ovanlig toppdomän: `vinst-utbetalning.top`.
2. Rätt namn med tillägg: `kustbanken-konto.com`.
3. Rätt namn med fel toppdomän: `fraktia.com`.
4. Rätt namn som underdomän. Det är den sista delen som räknas: `skattekontoret.se.aterbaring.com`.
5. Förväxlingsbara tecken: `legirno.se` (`rn` i stället för `m`), `fjaIlgren.se` (stort I i stället för litet l).

Förklara aldrig en domän som fel bara för att den "ser konstig ut". Säg vilken den riktiga är och hur man läser adressen.

### Det spelet inte kan visa
- Spelet visar inga bilder. En QR-kod blir en bilaga (`qr-kod.png`) som nämns i texten, och tecknet sitter på bilagan eller på meningen som ber spelaren skanna den.
- Spelaren har bara inkorgen och "Kända avsändare". Förutsätter mejlet att något har hänt (spelaren har beställt ett paket eller själv begärt ett nytt lösenord) måste det framgå av ett **annat mejl i samma nivå**. Mejlen kan öppnas i valfri ordning.

## 4. Skriv phishingmejlen
- **Alla varningstecken ska vara markerade.** Hittar spelaren ett verkligt tecken som du har glömt får den minuspoäng för att ha rätt. Gå igenom varje omarkerad del och fråga: "Skulle en säkerhetskunnig person flagga den här?" Om svaret är ja: markera den eller skriv om den så att den blir neutral. Vanliga missar är opersonlig hälsning, en mening som ber om uppgifter, ett hotfullt ämne och text precis före en länk.
- **Ett tecken är en sak.** Dela upp "stavfel och hot" i två meningar med var sitt tecken.
- **Markera den fras som faktiskt avslöjar**, inte hela stycket.
- **Resten av texten ska vara trovärdig och ofarlig**: det som avsändaren verkligen skulle skriva. Det är den texten som ger tillräckligt många delar (invariant 9). Fyll inte ut med tomma artighetsfraser.
- Varje avsändartecken och länktecken måste gå att kontrollera i "Kända avsändare".
- Ett tecken får vara svårt att se men aldrig orättvist. Spelaren ska tänka "det borde jag ha sett".
- Språkfel hör hemma i nivå 1. De ska likna riktiga fel (särskrivning, fel böjning, maskinöversatt ordföljd) och inte vara parodi. Senare nivåer har felfri svenska, eftersom riktig phishing ofta har det.

## 5. Skriv de äkta mejlen
Ett äkta mejl som ser skumt ut lär spelaren att kontrollera i stället för att misstro allt.

- **Högst en eller två saker får skava**: versaler, kort ton, brådska, en länk, en bilaga eller en udda tid.
- **Allt som går att kontrollera stämmer**: avsändaren, varje länk och varje bilaga. Länkar går till avsändarens egen domän i `world.json`. Inga dubbla filändelser.
- **Begäran är rimlig** och följer avsändarens normala arbetssätt. Ett äkta mejl ber aldrig om lösenord, koder, kortnummer eller betalning utanför den vanliga processen.
- En brådska har ett skäl som går att förstå, till exempel ett möte klockan två.
- Kan två kunniga personer komma fram till olika domar är mejlet trasigt. Skriv om det.

## 6. Skriv förklaringarna
Förklaringarna är det spelaren lär sig av. Checklista för varje `clue`:

- [ ] **Rubriken** (`title`) säger vad tecknet är med 2–5 ord, till exempel "Fel avsändardomän". Skriv inte "Krok:" framför, rubriken i feedbacken säger redan det.
- [ ] **Förklaringen** (`explanation`) är 1–3 korta meningar.
- [ ] Den säger **vad tecknet är** i just det här mejlet, gärna med den exakta adressen eller formuleringen.
- [ ] Den säger **vad man ska göra i stället**, som något man faktiskt kan göra: öppna appen själv, ring numret på kortets baksida, gå förbi kollegans skrivbord.
- [ ] Den använder de riktiga begreppen (domän, bilaga, filändelse) och inte havsmetaforer.
- [ ] Den stämmer. Skriv inte "banker mejlar aldrig" om ett äkta bankmejl finns i spelet.
- [ ] Den skäller inte på spelaren.
- [ ] Formuleringen är inte kopierad från ett annat mejl i nivån.

**Sammanfattningen** (`summary`) är 1–3 meningar. För phishing: vilken sorts bedrägeri det är och det säkra sättet att göra ärendet. För äkta: vad som såg skumt ut, och vilken kontroll som visade att det stämde.

## 7. Svenskan
Texten ska låta som om den skrevs på svenska från början. Läs varje mejl tyst för dig själv och fråga om en svensk avsändare hade skrivit så.

- Engelsk meningsbyggnad och engelska fraser avslöjar en översättning. Skriv "Kontot har spärrats", inte "Vi har tagit beslutet att suspendera ditt konto". Skriv "Hör av dig om du undrar något", inte "Tveka inte att kontakta oss".
- Tilltala med "du". Företag skriver "Hej Alex!" eller "Hej!", och kollegor skriver kort och avslutar med `/Maria`.
- Skriv svenska datum, tider och belopp: `fredag 16 januari`, `kl. 15`, `1 250 kr`, `29,90 kr`.
- Använd svenska citattecken (”så här”), tankstreck med mellanslag ( – ) och versal bara i början av rubriker. Undantag: skrikiga mejl där det är poängen.
- Skriv ihop sammansatta ord (`kundtjänst`, `leveransavisering`).
- Ge varje avsändare en egen röst. Skattekontoret är sakligt, Streamly är lättsamt och Jonas på IT skriver som en kollega.

## 8. Gränser
Utöver "Gränser" i `AGENTS.md`:

- `BANNED_TERMS` är en miniminivå. Använd inga verkliga företag, myndigheter eller tjänster även om de saknas i listan, och hitta inte på namn som ligger nära ett verkligt. Lägg i så fall till det verkliga namnet i listan.
- Skriv inga telefonnummer, kontonummer eller personnummer. De kan tillhöra någon. Skriv runt dem: "svara med ditt nummer så ringer vi upp", eller "kontonumret står på fakturan" med fakturan som bilaga.
- Behövs ett nytt företag eller en ny kollega i `world.json`: ta med förslaget i planen och säg det tydligt vid överlämningen. Ett företag som bara förekommer i phishing ska **inte** läggas till, eftersom listan visar riktiga avsändare.

## 9. Validera och lämna över
1. Kör `npm test -- content`. Alla fel listas på en gång med fil och mejl. Rätta innehållet, aldrig reglerna.
2. Kör `npm test -- scoring`. Balansvakten spelar nivån med lata strategier.
3. Om du har ändrat eller tagit bort ett mejl i nivå 1: sök efter avsändarens namn i `e2e/` och `src/**/*.test.tsx`. Testerna spelar Fraktia-mejlet och behöver följa med.
4. Kör `npx prettier --write src/content` så att formatet godkänns i CI.
5. Gå igenom avsnitt 4–7 en gång till med den färdiga texten framför dig. Testerna hittar inte omarkerade tecken, dålig svenska eller orättvisa mejl.
6. Lämna utkastet till användaren för granskning. Visa för varje mejl avsändare, ämne, brödtext, dom, tecken med förklaringar och sammanfattning i läsbar form, inte som JSON. Säg vilka mejl du är osäker på och varför.
7. Be om ett godkännande eller ändringar. Bocka inte av nivån i `docs/PLAN.md` förrän användaren uttryckligen har godkänt den.

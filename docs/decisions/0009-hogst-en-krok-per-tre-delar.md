# 0009: Högst en krok per tre klickbara delar

- **Status:** Accepterat
- **Datum:** 2026-12-27
- **Typ:** 💡 rekommenderat av agenten

## Kontext
SPEC F7 kräver att det aldrig ska löna sig att flagga allt. När balansvakten skrevs i T2.4 visade det sig att exempelnivån gav **1 stjärna** (875 av 1 400 poäng) med strategin "flagga allt och rapportera allt som phishing". Skälet var att krokarna satt för tätt. Kustbanken-mejlet hade 5 krokar på 6 delar. Med +50 per träff och −25 per falsklarm lönar det sig att flagga blint när mer än var tredje del är en krok.

## Alternativ som övervägdes
| Alternativ | Fördelar | Nackdelar |
|---|---|---|
| Höj straffet för falsklarm (t.ex. −50) | Inget krav på innehållet | Poängvärdena är en ÖPPEN FRÅGA som användaren avgör vid speltestet i T3.1. Ett hårt straff kan också göra spelare rädda för att flagga alls. |
| Invariant: högst en krok per tre delar | Garanterar att det aldrig lönar sig att flagga blint med nuvarande värden, och gör mejlen mer realistiska eftersom riktig phishing mest är vanlig text | Mejl med många krokar måste bli längre |
| Bara balanstestet, ingen regel | Flexibelt | Felet syns först på nivånivå och säger inte vilket mejl som är problemet |

## Beslut
Invariant 9 i `validateContent`: `antal krokar × PARTS_PER_CLUE ≤ antal klickbara delar`, med `PARTS_PER_CLUE = 3`. Balansvakten i `scoring.test.ts` finns kvar som extra skydd. Exempelmejlen fylldes på med vanliga meningar. Kustbanken-mejlet tappade kroken "skrikig ämnesrad", och ämnesraden skrevs om så att den inte längre var ett tecken som saknade markering.

## Konsekvenser
- **Positiva:** Mekaniken kan inte fuskas med blind flaggning, och felmeddelandet pekar ut exakt vilket mejl som har för många krokar.
- **Negativa:** Ett mejl med 4 krokar behöver minst 12 delar, alltså ungefär 8 meningar utöver avsändare och ämne.
- **Det här skulle få oss att ompröva beslutet:** om poängvärdena ändras i T3.1. Gränsen är `träff / straff + 1` delar per krok, så med −50 räcker 2. Uppdatera i så fall `PARTS_PER_CLUE` i samma ADR-ändring.

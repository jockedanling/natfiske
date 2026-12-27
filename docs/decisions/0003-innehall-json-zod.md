# 0003: Innehåll som JSON per nivå, validerat med Zod, med markeringar i texten

- **Status:** Accepterat
- **Datum:** 2026-12-25
- **Typ:** 💡 rekommenderat av agenten (JSON nämndes av användaren)

## Kontext
Innehållet är projektets största arbete: 24 mejl. Agenten skriver utkast och användaren granskar (BRIEF §7). Formatet måste därför gå att läsa för en människa, och fel som inte syns i formatet, till exempel ett tecken som pekar på något som inte finns, måste upptäckas automatiskt (N6).

## Alternativ som övervägdes
| Alternativ | Fördelar | Nackdelar |
|---|---|---|
| JSON + Zod-schema + markeringar i brödtexten (`[[fras\|tecken-id]]`, `[text](link:id)`) | Ren data att granska, typerna härleds från schemat och logiska invarianter kan kontrolleras | Kräver en liten parser |
| Mejl som TypeScript-objekt | Typkontroll direkt i editorn | Svårare för användaren att granska. Kod och innehåll blandas. Logiska invarianter kontrolleras ändå inte. |
| Markeringar med teckenpositioner (`start`/`end`) | Ingen parser | Omöjliga att granska och går sönder vid varje textändring |
| Markdown med frontmatter | Trevlig att läsa | Fler beroenden. Strukturen för länkar och bilagor blir krånglig. |

## Beslut
En JSON-fil per nivå i `src/content/levels/` och `world.json` för spelvärlden. Zod-schemat i `src/engine/schema.ts` är den enda källan till typerna. `validateContent` kontrollerar invarianterna i ARCHITECTURE och körs både när innehållet laddas och i CI.

## Konsekvenser
- **Positiva:** Fel i innehållet når aldrig produktion, och spelets typer kommer alltid från innehållsschemat.
- **Negativa:** Parsern för syntaxen måste skrivas och testas (T2.3).
- **Det här skulle få oss att ompröva beslutet:** om användaren tycker att JSON med markeringar är för jobbigt att granska. Då kan agenten ta fram en granskningsvy i spelet, och den läggs i så fall under "Senare".

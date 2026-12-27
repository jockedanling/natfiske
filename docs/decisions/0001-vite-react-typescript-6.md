# 0001: Statisk SPA med Vite 8, React 19 och TypeScript ~6.0

- **Status:** Delvis ersatt av 0008 (TypeScript-versionen och lintverktyget). Valet av Vite och React gäller fortfarande.
- **Datum:** 2026-12-25
- **Typ:** 🔒 React och TypeScript är låsta av användaren / 💡 Vite och TypeScript-versionen är rekommenderade av agenten

## Kontext
Spelet har ingen backend (se icke-målen i SPEC) och ska köras på GitHub Pages. Användaren kan React och JavaScript men har aldrig skrivit TypeScript. Användaren valde ändå TypeScript, eftersom det förväntas i en portfolio. När underlaget skrevs (december 2026) var TypeScript 7.x senaste versionen, med den nya kompilatorn. `typescript-eslint` 8.77 kräver dock `typescript >=4.8.4 <6.1.0`.

## Alternativ som övervägdes
| Alternativ | Fördelar | Nackdelar |
|---|---|---|
| Vite + React (SPA) | Statisk sajt, snabb utvecklingsserver och minimal konfiguration | Ingen SSR, men det behövs inte |
| Next.js (static export) | Känt ramverk | Server-, routing- och exportkonfiguration som projektet inte behöver. Mer att lära sig. |
| TypeScript 7.x | Senaste versionen och snabbaste kompilatorn | Stöds inte av `typescript-eslint`, så lint med typinformation fungerar inte |
| TypeScript ~6.0 | Stöds fullt ut av alla verktyg | Är inte senaste versionen |

## Beslut
Vite 8, React 19 och `typescript@~6.0` med `strict: true`. Vite transpilerar koden, och `tsc -b` kontrollerar typerna, med `noEmit` satt i tsconfig-filerna.

## Konsekvenser
- **Positiva:** Enkel stack, snabb återkoppling och fungerande lint med typinformation.
- **Negativa:** En TypeScript-version efter den senaste.
- **Det här skulle få oss att ompröva beslutet:** när `typescript-eslint` har en peer-dependency som tillåter `typescript@7` byter vi till 7.x i en egen uppgift och skriver en ny ADR.

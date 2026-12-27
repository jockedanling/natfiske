# 0008: TypeScript 7.1 och oxlint i stället för TypeScript 6.0 och ESLint

- **Status:** Accepterat. Ersätter delar av 0001.
- **Datum:** 2026-12-27
- **Typ:** 🔒 låst av användaren

## Kontext
ADR 0001 valde TypeScript ~6.0 och ESLint med `typescript-eslint`, eftersom `typescript-eslint` 8.77 bara stöder `typescript <6.1`. När T1.1 påbörjades 2026-12-27 visade det sig att Vites mall (`create-vite` 9.4.2, react-ts) installerar `typescript ~7.1.2` och **oxlint** i stället för ESLint. `oxlint-tsgolint` 7.1 ger lint med typinformation ovanpå den nya kompilatorn.

## Alternativ som övervägdes
| Alternativ | Fördelar | Nackdelar |
|---|---|---|
| TS 7.1 + oxlint + oxlint-tsgolint | Följer Vites mall, använder den senaste TypeScript-versionen och ger mycket snabb lint med lite konfiguration | Färre plugins än ESLint. Lint med typinformation är ett nyare verktyg. |
| TS 6.0 + ESLint + typescript-eslint (som i 0001) | Beprövat och känt av fler | Mallen måste nedgraderas, och TypeScript ligger en version efter |

## Beslut
`typescript@~7.1` och oxlint 1.99 med `oxlint-tsgolint`. `npm run lint` kör `oxlint --type-aware --deny-warnings`, och reglerna finns i `.oxlintrc.json` (se Lint i AGENTS.md). Prettier är kvar för formatering.

Verifierat 2026-12-27: en testfil med en default export, `any`, `dangerouslySetInnerHTML` och ett promise som inte väntades in gav 4 fel. Det sista felet kräver typinformation, så `tsgolint` fungerar.

## Konsekvenser
- **Positiva:** Ingen versionslåsning för att kringgå begränsningar, aktuell stack och snabb lint.
- **Negativa:** Om en regel behövs som bara finns som ESLint-plugin finns den inte här.
- **Det här skulle få oss att ompröva beslutet:** om en regel som projektet behöver saknas i oxlint, eller om `oxlint-tsgolint` ger felaktiga fel som blockerar arbetet. Då kan ESLint läggas till för just de reglerna, och en ny ADR skrivs.

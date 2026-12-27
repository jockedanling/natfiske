# 0004: Ren reducer som tillståndsmaskin, ingen router

- **Status:** Accepterat
- **Datum:** 2026-12-25
- **Typ:** 💡 rekommenderat av agenten

## Kontext
Spelets flöde är en liten tillståndsmaskin: start, nivåer, inkorg, mejl, feedback och resultat. Logiken ska kunna testas utan DOM (N5), och koden ska vara lätt att läsa för någon som är ny på TypeScript. GitHub Pages har inget inbyggt stöd för routing på klientsidan (det blir 404 vid omladdning).

## Alternativ som övervägdes
| Alternativ | Fördelar | Nackdelar |
|---|---|---|
| `useReducer` med en ren reducer i `src/engine` | Inga beroenden, lätt att testa, och unioner gör tillstånden tydliga | Mer boilerplate än ett store-bibliotek |
| Zustand | Lite kod | Ett beroende till. Logiken blandas lätt med React. |
| XState | Formell tillståndsmaskin | Mycket att lära sig samtidigt som TypeScript |
| React Router | Länkar direkt till skärmar | Fungerar dåligt med Pages, och länkar direkt till skärmar behövs inte |

## Beslut
`createGameReducer(content)` i `src/engine/gameReducer.ts` med `Screen` och `Action` som unioner. Skärmen styrs av `state.screen`. Sidoeffekter som localStorage hanteras i `App.tsx`.

## Konsekvenser
- **Positiva:** Hela spelet kan testas i Vitest, och tillståndet följer TypeScripts typer.
- **Negativa:** Inga djuplänkar, och en omladdning börjar om från startskärmen (framstegen finns kvar).
- **Det här skulle få oss att ompröva beslutet:** om delbara länkar till nivåer blir ett krav. Då används hash-routing (`#/level/2`) och en ny ADR skrivs.

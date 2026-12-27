# Nätfiske

Ett webbspel på svenska där spelaren granskar mejl i en simulerad inkorg, pekar ut varningstecknen och avgör om varje mejl är phishing eller äkta. Projektet är ett portfolioprojekt på GitHub med en spelbar live-demo.

## Läs i den här ordningen
1. **Den här filen**: karta, kommandon och regler.
2. **`docs/SPEC.md`**: vad som ska byggas och vad som INTE ska byggas.
3. **`docs/ARCHITECTURE.md`**: hur systemet hänger ihop, inklusive datamodell, innehållsformat och poängregler.
4. **`docs/PLAN.md`**: nästa uppgift är den första som inte är avbockad.
5. **`docs/DESIGN.md`**: visuell riktning. Filen skapas i T2.1, och innan dess finns ingen.

Motiveringarna till besluten finns i `docs/decisions/` och användarens ursprungliga avsikt i `docs/BRIEF.md`. `CLAUDE.md` importerar bara den här filen och lägger inte till några regler.

Live-demo: `https://jockedanling.github.io/natfiske/`. Repot är `jockedanling/natfiske` och skapas i T1.3.

## Teknikstack
| Del | Val | Status |
|---|---|---|
| Språk | TypeScript ~7.1 (den nya kompilatorn), `strict` (ADR 0008) | 🔒 TypeScript / 🔒 version (användaren valde 7.1 2026-12-27) |
| Ramverk | React 19 | 🔒 låst |
| Byggverktyg | Vite 8 | 💡 rekommenderat |
| Tillstånd | `useReducer` med ren reducer i `src/engine` | 💡 rekommenderat |
| Innehåll | JSON i `src/content`, valideras med Zod 4 | 💡 rekommenderat |
| Styling / rörelse | Tailwind CSS 4, Motion (`motion/react`) | 💡 rekommenderat |
| Test | Vitest, Testing Library, Playwright | 🔒 tester + CI / 💡 verktyg |
| Lint / format | oxlint med typinformation (`oxlint-tsgolint`), Prettier (ADR 0008) | 🔒 oxlint (användaren valde 2026-12-27) / 💡 Prettier |
| Drift | GitHub Pages via GitHub Actions | 🔒 live-demo på GitHub / 💡 Pages |
| Node | 22 LTS (`.nvmrc`) | 💡 rekommenderat |

🔒 **Låst**: användaren har bestämt. Ändra inte utan att fråga först.
💡 **Rekommenderat**: får omprövas om det finns goda skäl. Dokumentera ändringen i en ny ADR.

## Kommandon
```bash
npm install            # installera beroenden
npm run dev            # starta lokalt (http://localhost:5173/natfiske/)
npm test               # vitest run: motor, parser och innehållsvalidering (engångskörning)
npm test -- parts      # kör bara testfiler vars sökväg innehåller "parts"
npm run test:watch     # vitest i watch-läge
npm run e2e:install    # playwright install chromium webkit (en gång per maskin)
npm run test:e2e       # Playwright mot byggd sajt (vite preview :4173): desktop + mobil
npm run lint           # oxlint --type-aware --deny-warnings
npm run typecheck      # tsc -b (noEmit sätts i tsconfig-filerna)
npm run format         # prettier --write .
npm run format:check   # prettier --check .
npm run build          # tsc -b && vite build → dist/
npm run preview        # vite preview (används av Playwright, port 4173)
npm run check          # format:check + lint + typecheck + test + build
```
- `dev`, `lint`, `typecheck`, `format`, `format:check`, `build` och `preview` läggs till i T1.1. `test`, `test:watch`, `e2e:install`, `test:e2e` och `check` läggs till i T1.2.
- **Före varje commit:** kör `npm run check`. Den finns från T1.2. För commiten i T1.1 räcker `npm run format:check && npm run lint && npm run typecheck && npm run build`.

## Projektstruktur
```
natfiske/
├── src/
│   ├── engine/          # Ren TypeScript utan React: typer, schema, parser, poäng, reducer, framsteg
│   │   └── *.test.ts    # Enhetstester ligger bredvid filen de testar
│   ├── content/
│   │   ├── world.json   # Spelvärlden: spelaren, kollegor och fiktiva företag med domäner
│   │   ├── levels/      # level-1.json … level-4.json
│   │   └── index.ts     # Laddar och validerar allt innehåll
│   ├── ui/              # React-komponenter, en komponent per fil (PascalCase.tsx)
│   ├── spike/           # TILLFÄLLIG: spiken från T1.4, tas bort i T2.7
│   ├── App.tsx          # Kopplar reducern till skärmarna
│   └── main.tsx
├── e2e/                 # Playwright-tester, *.spec.ts
├── playwright.config.ts # Projekten desktop + mobile, webServer = build + preview
├── vite.config.ts       # Även Vitest-konfigurationen (blocket test)
├── .claude/skills/natfiske-niva/   # Skill för att skriva nivåinnehåll (skapas i T2.10)
├── .github/workflows/ci.yml        # Lint, test, bygge, e2e och publicering till Pages
└── docs/                # Underlaget (se ovan)
```

## Konventioner
- **Kodstil:** Prettier med standardinställningar och oxlint utan varningar. Använd inte `any`. Använd `unknown` och smalna av typen med Zod eller typvakter. Använd inte default exports, utom där ett verktyg kräver det.
- **Typer:** Datatyperna härleds från Zod-schemat med `z.infer`, och schemat i `src/engine/schema.ts` är den enda källan till dem. Skärmar och åtgärder skrivs som unioner med fältet `name` respektive `type` (discriminated unions).
- **Namngivning:** komponenter skrivs i `PascalCase.tsx` och övriga moduler i `camelCase.ts`. Domänorden i koden följer ordlistan i SPEC, till exempel `Part`, `Clue`, `Verdict` och `falseFlag`.
- **Gränsen mellan motor och gränssnitt:** `src/engine` importerar aldrig React eller något från `src/ui`. All spellogik ska kunna testas utan DOM.
- **Felhantering:** Ogiltigt innehåll kastar ett fel vid laddning och fångas av innehållstestet i CI. Trasig data i localStorage nollställs tyst, se ARCHITECTURE.
- **Tester:** Varje modul i `src/engine` har en egen testfil (`*.test.ts`). Innehållsvalideringen körs i `src/content/content.test.ts`. Komponenttester (`*.test.tsx`) skrivs bara för interaktionslogik, och utseendet testas inte. Vitest kör som standard i miljön `node`, och komponenttester börjar med kommentaren `// @vitest-environment jsdom`. Vitests `include` är `src/**/*.test.{ts,tsx}`, så `e2e/` kommer aldrig med. Matchers från `@testing-library/jest-dom` laddas i `src/test/setup.ts`.
- **Lint:** Konfigurationen finns i `.oxlintrc.json` och används som den är. Den slår på plugins för react, typescript, oxc, import och jsx-a11y, hela kategorin `correctness` och de regler som skyddar projektets gränser: `react/no-danger` (ingen `dangerouslySetInnerHTML`), `typescript/no-explicit-any`, `typescript/no-unsafe-*`, `typescript/no-floating-promises`, `react/exhaustive-deps` och `import/no-default-export` (avstängd för `*.config.*`). Med `--type-aware` körs reglerna som kräver typinformation via `oxlint-tsgolint`. Ändra inte regler utan en ADR.
- **tsconfig:** `tsconfig.app.json` omfattar `src/`. `tsconfig.node.json` omfattar `vite.config.ts`, `playwright.config.ts` och `e2e/`. Båda har `noEmit: true` och refereras från `tsconfig.json`, så `tsc -b` kontrollerar allt.
- **Prettier:** standardinställningar (dubbla citattecken och semikolon). oxlint har inga stilregler, så det behövs ingen konfiguration som stänger av dem. `.prettierignore` innehåller `dist/`, `playwright-report/`, `test-results/` och `*.md`, så att Prettier inte skriver om tabellerna i dokumenten.
- **Språk:** Gränssnittet och mejlinnehållet är på svenska. Kod, identifierare, kommentarer, commit-meddelanden och README är på engelska. Dokumenten i `docs/` är på svenska.

## Arbetsregler för agenter
- Arbeta med **en uppgift i taget** från `docs/PLAN.md`. En uppgift är klar när dess "Klart när" är uppfyllt och verifierat med "Verifiera". Bocka sedan av den.
- **Bygg inte utanför SPEC.** Nya idéer läggs under "Senare" i `docs/SPEC.md`. De byggs inte.
- **Ändra inte ett 🔒-beslut.** Stanna och fråga.
- **Ändrade beslut dokumenteras** i en ny ADR i `docs/decisions/`, och berörda dokument uppdateras.
- **TypeScript är nytt för användaren.** När du för första gången använder något i TypeScript som går utöver vanlig JavaScript, till exempel unioner, generiska typer, `z.infer` eller `satisfies`, förklarar du det med 1–2 meningar i ditt svar. Skriv det inte i kodkommentarer. Håll typerna enkla och undvik avancerad typprogrammering.
- **Innehåll:** Mejl skrivs som utkast med skillen `natfiske-niva` (efter T2.10). En nivå räknas som klar först när användaren uttryckligen har godkänt den.
- **Nya beroenden:** Paketen i den fasta listan i ARCHITECTURE ("Beroenden") installerar du först när en uppgift behöver dem. Allt utöver listan kräver att du frågar först, även små paket. Paket som Vite-mallen tar med och som inte finns i listan tar du bort utan att fråga.
- **Maskinen:** Node 22.19.0 och npm 10.9 finns. Det är okänt om nvm finns. `gh` är inloggat som `jockedanling`.
- **Manuella kontroller** ("kontrollera manuellt" i PLAN): Om du har ett webbläsarverktyg gör du dem själv med en skärmdump. Annars ber du användaren göra dem och fortsätter så länge med nästa uppgift.
- **Självständighet:** Kör tills milstolpen är klar. Fråga bara om 🔒-beslut, `ÖPPEN FRÅGA` eller om något kräver användarens granskning, som innehåll, designplan eller utvärdering av en spike. Om en 👤-uppgift väntar på användaren får du fortsätta med nästa uppgift om den inte beror på 👤-uppgiften. Säg i så fall att du har gjort det.
- **Spike-kod** (`src/spike/`) följer samma regler som annan kod: noll lintvarningar, inget `any` och grön `check`. Bara arkitekturen får vara slit-och-släng.
- **Git:** Repot skapas med `git init -b main`. Den första commiten innehåller underlaget (`AGENTS.md`, `CLAUDE.md`, `docs/`) tillsammans med koden från T1.1. Committa efter varje verifierad uppgift på `main`. Skriv commit-meddelanden enligt Conventional Commits på engelska, till exempel `feat(engine): add scoring`, och nämn uppgifts-id i meddelandet, till exempel `(T2.4)`. **Pusha aldrig utan att fråga.**
- Om dokumenten och koden säger olika saker gäller dokumenten. Påpeka skillnaden.
- **Om dokumenten säger emot varandra gäller den här ordningen:** AGENTS.md → ARCHITECTURE.md → SPEC.md → ADR:er (det senaste tillägget gäller) → BRIEF.md. BRIEF beskriver avsikten och preciseras av de övriga. Rätta motsägelsen i samma commit.

## Gränser
- **Använd aldrig verkliga varumärken, myndighetsnamn eller loggor** (inte BankID, Skatteverket, PostNord eller riktiga banker). Använd de fiktiva motsvarigheterna i `src/content/world.json`.
- **Fiktiva domäner** får se realistiska ut och ha till exempel `.se`, `.com` eller `.xyz`. Det fungerar eftersom de aldrig går att klicka på eller följa. De får inte innehålla verkliga varumärken (`BANNED_TERMS`). Använd inte `.example` eller `.test`, eftersom det förstör realismen.
- **Varje version av sajten som publiceras** visar exakt texten "Övningsspel: alla avsändare, företag och personer är påhittade." i en sidfot som alltid syns. Texten finns från och med T1.1.
- **Rendera aldrig mejllänkar som riktiga `<a href>`.** En länk i ett mejl är en del som går att klicka på och granska, inte en länk som går att följa.
- **Lägg aldrig till formulär för inloggning eller betalning, eller fält som ber om lösenord, inte ens som rekvisita.** Sajten får inte kunna misstas för, eller användas som, en riktig phishingsida.
- **Inga externa anrop medan spelet körs:** ingen analys, inga CDN:er och inga Google Fonts. Typsnitten ligger i projektet via `@fontsource`.
- **Fråga alltid först:** innan du pushar, skapar GitHub-repot, ändrar inställningarna för Pages, lägger till beroenden, ändrar ett 🔒-beslut eller ändrar innehåll som användaren redan har godkänt.

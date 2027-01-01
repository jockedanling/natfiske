# Arkitektur: Nätfiske

> Den här filen beskriver **HUR** systemet byggs. Motiveringarna till besluten finns i `decisions/`. Ändras arkitekturen ska både filen och en ny ADR uppdateras.

## Översikt
Nätfiske är en statisk single-page-app (Vite, React och TypeScript) utan backend. Innehållet är JSON-filer som valideras med ett Zod-schema när de laddas och i CI. All spellogik ligger i en ren motor (`src/engine`): en parser som gör om mejltext till klickbara delar, poängberäkning och en reducer som är spelets tillståndsmaskin. React-lagret (`src/ui`) visar bara tillståndet och skickar vidare det spelaren gör. Framsteg sparas i localStorage.

```mermaid
flowchart LR
  subgraph Content["src/content (JSON)"]
    W[world.json]
    L[levels/level-*.json]
  end
  W & L --> Loader["content/index.ts<br/>laddar + validerar"]
  Schema["engine/schema.ts<br/>Zod-schema = typer"] --> Loader
  Loader -->|Content| App

  subgraph Engine["src/engine (ren TS)"]
    Parts["parts.ts<br/>Email → Part[]"]
    Score["scoring.ts"]
    Reducer["gameReducer.ts"]
    Progress["progress.ts"]
    Reducer --> Score
    Score --> Parts
  end

  App["App.tsx<br/>useReducer"] --> Reducer
  App --> UI["src/ui<br/>skärmar och komponenter"]
  UI -->|actions| App
  App <-->|load/save| Progress
  Progress <--> LS[(localStorage)]
```

## Komponenter

### Schema och typer (`src/engine/schema.ts`)
- **Ansvar:** Definierar Zod-schemat för `World`, `Level`, `Email` och `Clue`, och exporterar typerna via `z.infer`. Det är den enda källan till datatyperna. Funktionen `validateContent(world, levels)` kontrollerar alla invarianter (se Datamodell).
- **Ansvarar INTE för:** att läsa filer, eftersom loadern gör det.
- **Beror på:** `zod`.

### Delar (`src/engine/parts.ts`)
- **Ansvar:** `toParts(email)` gör om ett `Email` till en `ParsedEmail` med alla klickbara delar och stabila id:n. Funktionen tolkar syntaxen i brödtexten.
- **Ansvarar INTE för:** rendering eller poäng.
- **Beror på:** typerna från schemat.

### Poäng (`src/engine/scoring.ts`)
- **Ansvar:** `scoreEmail(email, flaggedPartIds, verdict)` ger ett `EmailResult`, och `scoreLevel(level, results)` ger ett `LevelResult` med stjärnor. Reglerna står under "Poängregler".
- **Ansvarar INTE för:** att spara något eller veta vilken skärm som visas.
- **Beror på:** `parts.ts`.

### Spelets tillståndsmaskin (`src/engine/gameReducer.ts`)
- **Ansvar:** `createGameReducer(content)` ger en ren `(state, action) => state`. Den äger skärmläget, den valda delen, flaggorna och resultaten i den pågående nivåomgången.
- **Ansvarar INTE för:** sidoeffekter som localStorage, tid och animationer. Upplåsning läses från ett `Progress`-värde som skickas in med åtgärden `startLevel`, se Flöden.
- **Beror på:** `scoring.ts` och `progress.ts` (bara de rena hjälpfunktionerna `isUnlocked`).

### Framsteg (`src/engine/progress.ts`)
- **Ansvar:** `loadProgress(storage)`, `saveLevelResult(storage, progress, result)`, `resetProgress(storage)` och de rena funktionerna `mergeLevelResult(progress, result)`, `emptyProgress()` och `isUnlocked(progress, levels, levelId)`. `storage` är gränssnittet `ProgressStorage` (`getItem` och `setItem`) eller `undefined`. Motorn rör aldrig `window`. `App` skickar in `window.localStorage` och läser den inom `try`, eftersom själva åtkomsten kan kasta fel i Safari. Testerna använder en låtsaslagring.
- **Ansvarar INTE för:** poängberäkning.
- **Beror på:** `zod` (validerar sparad data).

### Innehållsladdning (`src/content/index.ts`)
- **Ansvar:** Importerar `world.json` och alla `levels/*.json` via `import.meta.glob(..., { eager: true })`, kör `validateContent` och exporterar `content: Content`. Ogiltigt innehåll kastar ett fel med filnamn och sökväg.
- **Plats för test:** `src/content/content.test.ts` validerar det riktiga innehållet, vilket uppfyller N6.

### Gränssnitt (`src/ui`)
- **Ansvar:** Skärmarna `StartScreen`, `LevelSelect`, `Inbox`, `EmailView`, `Inspector`, `StatusBar`, `Feedback`, `LevelResult` och `KnownSenders`, samt delarna `MailToolbar`, `Hud`, `Waves`, `Footer`, `GameButton`, `ConfirmButton`, `Stars`, `PartButton` och `ErrorBoundary`. `App` får `content` och `storage` som props från `main.tsx`, så att tester kan skicka in egna. Komponenterna läser state och props och skickar åtgärder.
- **Ansvarar INTE för:** spelregler. Ingen poäng räknas i komponenterna.
- **Visuell regel:** **Inkorgen och mejlvyn ska se ut som ett vanligt mejlprogram**, så att träningen blir realistisk. Spelets egen identitet med färger, typsnitt och rörelse hör hemma i *ramen*: start, nivåval, feedback och resultat. Detaljerna står i `docs/DESIGN.md` (T2.1).
- **Beror på:** `motion/react` och Tailwind.

## Viktiga flöden

### Ett mejl från öppning till feedback
```mermaid
sequenceDiagram
  participant S as Spelare
  participant UI
  participant R as gameReducer
  S->>UI: klickar på mejl i inkorgen
  UI->>R: openEmail(emailId)
  S->>UI: klickar på en del
  UI->>R: selectPart(partId)
  UI-->>S: Inspector visar detaljer (href/adress/fil)
  S->>UI: "Flagga som misstänkt"
  UI->>R: toggleFlag(partId)
  S->>UI: "Rapportera som phishing" / "Det är äkta"
  UI->>R: submitVerdict(verdict)
  R->>R: scoreEmail → results[emailId]
  R-->>UI: screen = feedback
  S->>UI: "Fortsätt"
  UI->>R: closeFeedback
  R-->>UI: screen = inbox, eller result om alla 6 är hanterade
  UI->>UI: (på result) saveLevelResult i useEffect
```
Felvägar: `toggleFlag` och `selectPart` ignoreras om mejlet redan har en dom. `openEmail` på ett hanterat mejl visar feedbackskärmen igen. En okänd `partId` eller `emailId` ignoreras, och i dev loggas en varning. Den här reducern kastar aldrig fel.

Navigering (preciserat i T2.6): `openEmail` fungerar från inkorgen, ett öppet mejl och feedbacken, eftersom inkorgslistan syns bredvid mejlet på desktop. `backToInbox` gäller bara ett mejl utan dom. Feedbacken lämnas med `closeFeedback`, så att nivåresultatet aldrig kan hoppas över. `goToLevels` och `goToStart` kastar den pågående nivåomgången (F10).

### Starta en nivå
`LevelSelect` anropar `isUnlocked(progress, levels, id)` för att visa låsta nivåer och skickar `startLevel({ levelId, progress })`. Reducern kontrollerar upplåsningen igen och skapar en ny tom `LevelRun`.

## Datamodell

```mermaid
erDiagram
  WORLD ||--o{ COMPANY : har
  WORLD ||--o{ CONTACT : har
  LEVEL ||--|{ EMAIL : "innehåller 6"
  EMAIL ||--o{ CLUE : har
  EMAIL ||--o{ LINK : har
  EMAIL ||--o{ ATTACHMENT : har
```

### Typer (kontrakt; Zod-schemat ska ge exakt dessa)
```ts
type Verdict = 'phishing' | 'legit';
type ClueCategory =
  | 'sender'      // avsändaradressen stämmer inte
  | 'link'        // länken leder någon annanstans än den påstår
  | 'attachment'  // farlig eller oväntad bilaga
  | 'urgency'     // falsk brådska eller hot
  | 'request'     // ber om uppgifter, inloggning eller betalning
  | 'language'    // språkfel, opersonlig hälsning, fel ton
  | 'context';    // stämmer inte med spelvärlden (fel kollega, okänt projekt …)

interface Clue { id: string; category: ClueCategory; title: string; explanation: string }

interface Email {
  id: string;                       // globalt unikt, t.ex. "l2-paket-avgift"
  verdict: Verdict;
  from: { name: string; address: string; clue?: string };   // clue = Clue.id
  subject: { text: string; clue?: string };
  receivedAt: string;               // visningssträng, t.ex. "tis 09:14"
  body: string;                     // syntax: se nedan
  links: { id: string; href: string; clue?: string }[];
  attachments: { id: string; filename: string; size: string; clue?: string }[];
  clues: Clue[];
  summary: string;                  // visas i feedback
}

interface Level {
  id: string; order: number;        // order 1..4, unik
  title: string; description: string;
  emails: Email[];                  // exakt 6
}

interface World {
  player: { name: string; role: string; company: string; address: string };
  contacts: { name: string; role: string; address: string }[];
  companies: { name: string; domain: string; description: string }[];
}
```

### Syntax i brödtexten
- **Stycken** skiljs åt med en tom rad (`\n\n`). En enkel `\n` blir en radbrytning inom stycket.
- **Markerad fras:** `[[Ditt konto spärras inom 24 timmar|urgency-24h]]`. Frasen blir **inte** en egen del. Hela **meningen** som innehåller frasen får `clueId = "urgency-24h"`, och frasens position sparas i `highlight` så att feedbacken kan markera exakt var tecknet sitter. Det gör att mejl med och utan tecken har samma indelning i delar, så indelningen avslöjar inget (F4).
- **Länk:** `[Logga in här](link:login)` blir en länkdel som hör till `links[]` med id `login`. Länkens `clue` sätts i `links[]`, inte i texten. En länk delar meningen den står i: texten före och efter länken blir egna textdelar. Det avslöjar inget, eftersom äkta mejl också har länkar.
- **Meningsindelning:** Text som inte är en länk delas efter `.`, `!` eller `?` följt av blanksteg, **utom** efter förkortningarna i `SWEDISH_ABBREVIATIONS` i `parts.ts`. Listan innehåller minst `t.ex.`, `bl.a.`, `kl.`, `ca.`, `dvs.`, `m.m.`, `osv.`, `p.g.a.`, `s.k.`, `fr.o.m.`, `t.o.m.`, `nr.` och `tel.`. En markerad fras räknas som en del av sin mening när meningen delas, och fraser delas aldrig.
- **Högst ett varningstecken per mening.** Två `[[…]]` i samma mening gör att `toParts` kastar ett fel. Det fångas av invariant 8.
- Markeringar kan inte ligga i varandra. Ett omatchat `[[` eller `](link:` gör att `toParts` kastar ett fel, och felet fångas av innehållstestet.

### Delar och id:n
```ts
type PartKind = 'from' | 'subject' | 'text' | 'link' | 'attachment';
interface Part {
  id: string; kind: PartKind; text: string; detail?: string; clueId?: string;
  highlight?: { start: number; end: number };   // markerad fras i text (teckenindex), bara för feedback
  before?: 'space' | 'break';                   // bara brödtext: mellanslag eller radbrytning före delen
  trailing?: string;                            // bara länkar: skiljetecken direkt efter länken, inte klickbart
}
interface ParsedEmail { email: Email; header: Part[]; body: Part[][]; attachments: Part[] }
```
| Del | `id` | `text` | `detail` (visas i Inspector) |
|---|---|---|---|
| Avsändare | `from` | visningsnamn | hela adressen |
| Ämne | `subject` | ämnesrad | – |
| Mening | `body-<stycke>-<index>` | meningen, där en eventuell markerad fras ingår i texten | – |
| Länk | `link-<linkId>` | länktexten | `href` |
| Bilaga | `attachment-<id>` | filnamn | filnamn + storlek |

- `<stycke>` och `<index>` räknas från 0. `<index>` räknar **bara textdelar** inom stycket. Länkdelar ligger i samma `Part[]` i läsordning men har id:t `link-<linkId>` och påverkar inte numreringen.
- Id:na är deterministiska: samma mejl ger alltid samma id:n. Det krävs för flaggning och tester.
- **Mellanrum:** `text` är alltid trimmad. Fältet `before` säger om det stod ett mellanslag (`'space'`) eller en enkel radbrytning (`'break'`) före delen i källtexten. Saknas fältet ska delen sättas direkt efter föregående del, till exempel en punkt efter en länk. Den första delen i ett stycke har aldrig `before`. (Tillagt i T2.3, eftersom spiken visade att gränssnittet annars måste gissa.)
- **Radbrytning** (en enkel `\n`) avslutar alltid en mening.
- **Skiljetecken direkt efter en länk** (`[text](link:x).`, utan mellanslag) blir ingen egen del. De hamnar i länkens `trailing` och visas efter länken utan att gå att klicka på. En klickbar punkt skulle bara vara en fälla för falsklarm. (Tillagt i T2.3.)
- **HTML-element:** Meningsdelar i brödtexten (och länkdelar inne i text) är `<span role="button" tabIndex={0} aria-pressed={flaggad}>`. De hanterar `onClick` och reagerar på Enter och Space. Skälet är att en `<button>` inte bryts över flera rader som vanlig text, så en hel mening som knapp skulle se onaturlig ut. Avsändare, ämne och bilagor är riktiga `<button>`. Hjälpkomponenten `PartButton` döljer skillnaden.
- **Touch:** delar väljs med ett vanligt tryck. Långtryck används inte. Delarna har `-webkit-touch-callout: none` så att iOS inte visar sin meny vid långtryck.
- **Statusfält:** Det visas när en länkdel har hover (bara när `(hover: hover)` gäller) och när den har tangentbordsfokus (`:focus-visible`), som i en webbläsare.

### Invarianter (kontrolleras av `validateContent`)
1. `Email.id`, `Level.id` och `Level.order` är unika i hela spelet, och `order` går i följd från 1. Kravet på **exakt 4 nivåer** (konstanten `LEVEL_COUNT`) läggs till i T3.4. Innan dess innehåller M2 bara exempelnivån.
2. Varje nivå har exakt 6 mejl, varav minst 2 med `verdict: 'legit'`.
3. Ett `phishing`-mejl har minst 1 varningstecken, och ett `legit`-mejl har 0.
4. Varje `Clue.id` refereras **exakt en gång** i samma mejl, från `from`, `subject`, en markerad fras, `links[]` eller `attachments[]`. Varje referens pekar på ett tecken som finns. Markerade fraser (`[[…|id]]`) får bara finnas i phishingmejl, och id:t i en markerad fras är obligatoriskt.
5. Varje `link:<id>` i `body` finns i `links[]`, och varje post i `links[]` används i `body`.
6. Ett `legit`-mejl har en avsändardomän som finns i `world.companies[].domain` eller en adress som finns i `world.contacts[].address`.
7. Varken text eller domäner innehåller namn på verkliga varumärken från spärrlistan `BANNED_TERMS` i `schema.ts` (till exempel BankID, Skatteverket, PostNord, Swish, Klarna och de stora bankerna). Listan utökas vid behov.
8. `toParts` lyckas för varje mejl.
9. **Högst en krok per tre klickbara delar** (`PARTS_PER_CLUE = 3`): `antal krokar × 3 ≤ antal delar` (avsändare, ämne, meningar, länkar och bilagor). Med straffet −25 och träffpoängen +50 gör regeln att det aldrig lönar sig att flagga allt. Se ADR 0009. Om en nivå bryter mot regeln: lägg till vanliga meningar i stället för att ta bort äkta krokar.

## Poängregler
Reglerna gäller per mejl. Konstanterna ligger i `scoring.ts`.

| Händelse | Poäng |
|---|---|
| Rätt dom | +100 |
| Träff (flaggad del med varningstecken), **bara om domen är rätt** | +50 per träff |
| Falsklarm (flaggad del utan varningstecken) | −25 per falsklarm |
| Golv | Poängen för ett mejl är aldrig under 0 |

- Maxpoäng per mejl är `100 + 50 × antal varningstecken`. Ett äkta mejl ger högst 100.
- Ett phishingmejl som bedöms som äkta ger 0 poäng för domen och inga träffpoäng. Feedbacken säger "Du blev lurad".
- `EmailResult.hits` innehåller alltid de flaggade varningstecknen, **även vid fel dom**. Feedbacken visar dem då under "Hittade tecken" med noten "Du hittade det här men gav ändå fel dom, så det gav inga poäng."
- **Stjärnor per nivå**, där `andel = summa / maxsumma`: minst 0,9 ger 3 stjärnor, minst 0,7 ger 2 och minst 0,5 ger 1. Annars blir det 0. Nästa nivå låses upp vid minst 1 stjärna.
- `ÖPPEN FRÅGA` (se SPEC): värdena justeras efter speltestet i T3.1. Om de ändras skrivs en ny ADR.
- **Balansvakt:** `scoring.test.ts` spelar varje riktig nivå med tre lata strategier: allt som phishing, flagga allt plus allt som phishing, och allt som äkta. Alla tre ska ge 0 stjärnor, medan perfekt spel ska ge 3. Testet körs i CI och vaktar både poängvärdena och innehållet i M3.

```ts
interface EmailResult {
  emailId: string; verdict: Verdict; correct: boolean;
  hits: string[]; missed: string[]; falseFlags: string[];   // clueIds, clueIds, partIds
  points: number; maxPoints: number;
}
interface LevelResult { levelId: string; points: number; maxPoints: number; stars: 0 | 1 | 2 | 3 }
```

## Nivåteman
| Nivå | Tema | Typiska tecken | Äkta mejl som ser skumma ut |
|---|---|---|---|
| 1. Uppenbart | Lotterivinster, arv och "konto spärrat" med stavfel | Konstiga domäner, språkfel, brådska | Ett nyhetsbrev med versaler och utropstecken |
| 2. Förklätt | Fiktiv bank, e-legitimation, skattemyndighet och paketbolag | Domäner som liknar de riktiga, länkar som pekar fel, begäran om inloggning eller avgift | En riktig avisering om paket från den verkliga domänen |
| 3. Riktat | Mejl som nämner spelaren, kollegor och projekt | Fel adress till en "kollega", detaljer som inte stämmer med spelvärlden | En stressad chef som skickar en kort begäran från rätt adress |
| 4. Avancerat | Falska fakturor och leverantörsbyten, QR-kod, upprepade inloggningsförfrågningar, domäner som `rn` för `m` | Små detaljer i domänen, en process som inte följs, en dubbel filändelse | En äkta begäran om lösenordsåterställning som spelaren själv har startat |

## Spelets tillstånd
```ts
type Screen =
  | { name: 'start' }
  | { name: 'levels' }
  | { name: 'inbox' }
  | { name: 'email'; emailId: string }
  | { name: 'feedback'; emailId: string }
  | { name: 'result' };

interface LevelRun {
  levelId: string;
  flags: Record<string, string[]>;          // emailId → partIds
  results: Record<string, EmailResult>;     // emailId → resultat, sätts vid dom
}

interface GameState { screen: Screen; run: LevelRun | null; selectedPartId: string | null }

type Action =
  | { type: 'goToLevels' }
  | { type: 'startLevel'; levelId: string; progress: Progress }
  | { type: 'openEmail'; emailId: string }
  | { type: 'selectPart'; partId: string | null }
  | { type: 'toggleFlag'; partId: string }
  | { type: 'submitVerdict'; verdict: Verdict }
  | { type: 'closeFeedback' }
  | { type: 'backToInbox' }
  | { type: 'goToStart' };
```
Det finns ingen router (se ADR 0004). Skärmen styrs helt av `state.screen`, och en omladdning börjar på `start`.

## Tillstånd och persistens
- **Spelets tillstånd** finns bara i minnet, i `useReducer` i `App.tsx`.
- **Framsteg** sparas i localStorage under nyckeln `natfiske:progress`:
  ```ts
  interface Progress { version: 1; levels: Record<string, { bestPoints: number; stars: 0|1|2|3 }> }
  ```
  Sparas på resultatskärmen. Bara en bättre poäng skriver över den gamla, och stjärnorna sparas som max.
- När framstegen läses in valideras de med Zod. Saknas datan, är JSON-koden trasig, är versionen fel eller är schemat fel används `{ version: 1, levels: {} }`, och nyckeln skrivs över nästa gång något sparas.
- Om localStorage inte finns eller kastar fel, till exempel i privat läge i Safari, går spelet att spela ändå men framstegen sparas inte.

## Felhantering och loggning
- **Innehållsfel** syns som felsida i dev, men ska aldrig nå produktion eftersom innehållstestet stoppar CI.
- **Fel i körningen:** en enkel React Error Boundary visar "Något gick fel. Ladda om sidan" och knappen "Ladda om". Ingen fjärrloggning (N2).
- `console.warn` används bara i dev (`import.meta.env.DEV`).

## Säkerhet och integritet
- Det finns inga hemligheter, ingen autentisering och ingen persondata. Spelarens identitet är fiktiv och kommer från `world.json`.
- **Spelet får inte kunna användas som phishingverktyg:** inga formulär, inga `<a href>` för mejllänkar (länkar är delar enligt "HTML-element"), inga verkliga varumärken (invariant 7) och ett tydligt meddelande om att allt är fiktivt (F1).
- Innehållet renderas som text och aldrig som HTML (`dangerouslySetInnerHTML` är förbjudet), så HTML i JSON-filerna kan inte köras.
- Det finns inga externa anrop. Typsnittet kommer från `@fontsource-variable/recursive` och paketeras av Vite.

## Miljöer och driftsättning
| Miljö | Var | Hur det driftsätts | Konfiguration |
|---|---|---|---|
| Lokal | `npm run dev` → `http://localhost:5173/natfiske/` | – | Node 22.19 finns på maskinen |
| E2E (lokalt + CI) | `vite preview` på port 4173 | `playwright.config.ts` har `webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173/natfiske/', reuseExistingServer: !process.env.CI }` och `use.baseURL: 'http://localhost:4173/natfiske/'`. Testerna anropar `page.goto('./')`. | Projekten `desktop` (Desktop Chrome) och `mobile` (`devices['iPhone 15']`, WebKit). **Undantag:** Playwrights WebKit för macOS 14 och äldre (Darwin < 24) är en frusen version som inte kan öppna sidor. Lokalt på sådana maskiner kör `mobile` därför i Chromium med samma iPhone-emulering. CI kör alltid riktig WebKit. Utvecklingsmaskinen kör macOS 14, så WebKit testas bara i CI. |
| CI | GitHub Actions, `.github/workflows/ci.yml` | Vid push och PR: `npm ci`, `npm run check`, `npx playwright install --with-deps chromium webkit` och `npm run test:e2e` | Node 22 (`actions/setup-node` med `node-version-file: .nvmrc`) |
| Produktion | GitHub Pages, `https://jockedanling.github.io/natfiske/` | Samma workflow, med två jobb. **`check`** körs alltid: check, e2e och, bara på push till `main`, `actions/configure-pages` plus `actions/upload-pages-artifact` med `path: dist`. **`deploy`** körs med `needs: check`, `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`, `environment: github-pages` och `actions/deploy-pages`. Det kräver `permissions: pages: write, id-token: write, contents: read`. | `base: '/natfiske/'` i `vite.config.ts`. Pages-källan sätts **en gång** till "GitHub Actions" med `gh api -X POST repos/jockedanling/natfiske/pages -f build_type=workflow` (fråga först). `gh` är inloggat som `jockedanling`. |

## Beroenden (fast lista; nya beroenden kräver att användaren frågas först)
- **Körning:** `react`, `react-dom`, `zod`, `motion` och `@fontsource-variable/recursive` (valt i T2.1, se DESIGN.md).
- **Utveckling:** `vite`, `@vitejs/plugin-react`, `typescript@~7.1`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `@playwright/test`, `oxlint`, `oxlint-tsgolint`, `prettier`, `@types/node` och `@types/react*`.
- **Uppsättning:** Mappen är inte tom, och create-vite kan radera `docs/`. Kör därför `npm create vite@latest natfiske-tmp -- --template react-ts --no-interactive` i scratchpad-mappen, flytta filerna till projektmappen (utan att skriva över befintliga) och ta bort den tillfälliga mappen. Om `--no-interactive` inte finns kopierar du mallens filer för hand. Städa sedan bort `public/vite.svg`, innehållet i `src/index.css` (där bara `@import "tailwindcss";` och `@theme` ska vara kvar), `App.css`, `src/assets/`, standardinnehållet och default exports (utom i `*.config.ts`, där verktygen kräver det). Behåll mallens `typescript@~7.1` och oxlint (ADR 0008). `index.html` ska ha `lang="sv"` och `<title>Nätfiske</title>`.

## Hur arkitekturen uppfyller de icke-funktionella kraven
| Krav (SPEC) | Hur det uppfylls |
|---|---|
| N1 | Statisk sajt, få beroenden och innehåll som paketeras i bundlen (24 mejl är bara några kB) |
| N2 | Inga externa anrop, typsnitten paketeras, och ett Playwright-test kontrollerar att alla anrop går till samma ursprung |
| N3 | Alla delar är `<button>` eller `<span role="button" tabIndex={0}>` med stöd för Enter och Space, fokus syns tydligt, kontrasten kontrolleras i designplanen och `prefers-reduced-motion` styr Motion |
| N4 | Mekaniken klicka, granska och flagga fungerar likadant med mus, finger och tangentbord. Playwright kör både WebKit med iPhone och Chromium. |
| N5 | `strict` TypeScript och `npm run check` i CI |
| N6 | `validateContent` och `content.test.ts` |

## Kända risker och medvetna kompromisser
- **Det är inte bevisat att mekaniken känns rättvis.** Eftersom hela meningen är delen kan långa meningar göra flaggningen otydlig, och länkar delar meningar i små bitar. Testas i spiken T1.4 och utvärderas i T1.5. Riktlinje för innehållet: håll meningar med varningstecken korta.
- **Innehållet är flaskhalsen.** Användaren granskar 24 mejl. Skillen `natfiske-niva` (T2.10) och invarianterna ska göra utkasten så bra att granskningen går snabbt.
- **oxlint i stället för ESLint** (ADR 0008). oxlint har färre plugins än ESLint, och lint med typinformation via `oxlint-tsgolint` är nyare och mindre beprövad än `typescript-eslint`.
- **Ingen router**, så det går inte att länka direkt till en nivå. Det är medvetet, eftersom det inte behövs i MVP.

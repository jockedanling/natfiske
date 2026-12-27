# 0006: Vitest, Playwright och GitHub Actions med publicering till Pages

- **Status:** Accepterat
- **Datum:** 2026-12-25
- **Typ:** 🔒 tester, CI och live-demo är låsta av användaren / 💡 verktygen är rekommenderade av agenten

## Kontext
Användaren vill att repot visar tester och CI och har en spelbar live-demo (BRIEF §3). Spelet ska fungera på dator och mobil (N4). Repot ligger på GitHub.

## Alternativ som övervägdes
| Alternativ | Fördelar | Nackdelar |
|---|---|---|
| Vitest + Playwright + Actions → Pages | Allt på GitHub och gratis. Playwright testar WebKit, alltså Safari och iOS. | E2e-testerna gör CI långsammare (några minuter) |
| Vitest + Cypress | Känt verktyg | Inget riktigt stöd för WebKit |
| Publicera på Vercel eller Netlify | Förhandsversioner för varje PR | Ett konto till. Live-demon ligger inte på GitHub. |

## Beslut
Vitest för motorn och innehållet (miljön `node`) och för interaktionslogiken (jsdom, per fil). Playwright med projekten `desktop` (Chromium) och `mobile` (WebKit, iPhone). En workflow, `ci.yml`, kör alla kontroller vid push och PR och publicerar till GitHub Pages från `main`.

## Konsekvenser
- **Positiva:** Varje push bevisar att spelet fungerar, och README kan visa en CI-badge och en live-länk.
- **Negativa:** Det finns inga förhandsversioner för enskilda PR:er.
- **Det här skulle få oss att ompröva beslutet:** om CI tar mer än 10 minuter. Då körs bara Chromium vid PR och båda webbläsarna på `main`.

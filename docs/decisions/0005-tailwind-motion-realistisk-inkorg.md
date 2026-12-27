# 0005: Tailwind 4 och Motion, realistisk inkorg och identitet i ramen

- **Status:** Accepterat
- **Datum:** 2026-12-25
- **Typ:** 💡 rekommenderat av agenten (användaren valde polerade animationer)

## Kontext
Projektet ska se genomarbetat ut för portfoliobesökare och ha polerade animationer (F12). Samtidigt måste inkorgen likna ett riktigt mejlprogram, annars överförs inte träningen till verkligheten. Skillen `frontend-design` används i T2.1 för att ta fram en designplan.

## Alternativ som övervägdes
| Alternativ | Fördelar | Nackdelar |
|---|---|---|
| Tailwind 4 + Motion | Snabbt att arbeta med, vanligt i portfolios, och Motion hanterar in- och utanimationer bra | Långa klasslistor i JSX |
| CSS Modules + CSS-transitions | Inga beroenden | Svårt att animera element som tas bort. Mer kod. |
| Komponentbibliotek (t.ex. shadcn/ui) | Snabbt att få färdiga komponenter | Generiskt utseende, och tokens styrs redan av DESIGN.md |

## Beslut
Tailwind 4 via `@tailwindcss/vite`, med tokens från `docs/DESIGN.md` i `@theme`. Motion (`motion/react`) används bara för rörelse som svarar på något spelaren gör, plus en enda inledande sekvens på startskärmen. Inkorgen och mejlvyn ska se ut som ett vanligt mejlprogram, och spelets identitet finns i ramen.

**Tillägg 2026-12-27 (T2.1):** Efter speltestet sa användaren att spiken *"kändes tomt och för lite spelkänsla … väldigt formellt"* och bad om *"mer färger och animationer"*. Designplanen (`docs/DESIGN.md`, godkänd 2026-12-27) flyttar därför balansen mot mer spelkänsla: ett havstema i signalfärger, 10 animationer och ett undantag från regeln om att bara spelaren startar rörelse (havets vågor). Regeln om att inkorgen och mejlvyn ser ut som ett vanligt mejlprogram gäller fortfarande.

## Konsekvenser
- **Positiva:** Realistisk träning och ändå ett eget utseende.
- **Negativa:** Två visuella lägen som måste hållas isär i koden.
- **Det här skulle få oss att ompröva beslutet:** om bundlestorleken går över målet i N1 på grund av Motion. Då byts vissa animationer ut mot CSS-transitions.

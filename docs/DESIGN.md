# Design: Nätfiske

> Visuell riktning för T2.1 och framåt. Planen togs fram med skillen `frontend-design` och bygger på användarens feedback efter speltestet 2026-12-27: *"kändes tomt och för lite spelkänsla. Såg väldigt formellt ut och vill ha mer av spelkänsla med mer färger och animationer."*
> **Status:** GODKÄND av användaren 2026-12-27 (T2.1). En statisk skiss av spelskärmen i feedbackläget gjordes 2026-12-27. Granskningen av den ledde till två ändringar: linorna dras upp igen efter avslöjandet, och stämpeln placeras i rubrikfältet.

## Idén
**Spelet är havet. Mejlet är betet.** "Nätfiske" betyder bokstavligen fiske, och phishing är fiske med bete. Spelets ram är en grafisk svensk skärgård med de signalfärger som finns på riktiga sjömärken och fiskeflöten: djupt havsblått, flötesrött, sjömärkesgrönt och kardinalgult. Inuti ramen ligger inkorgen. Den ser ut som ett vanligt, sakligt mejlprogram, så att träningen blir realistisk (regeln finns i ARCHITECTURE).

Kontrasten mellan det färgstarka havet och det sakliga mejlprogrammet *är* designen. Det ser ut som en fritidsbåt med en laptop ombord.

Spelets ordförråd hämtas från samma värld och används konsekvent:
| Spelet säger | Betyder | Kod |
|---|---|---|
| **krok** | ett varningstecken | `Clue` |
| **Du nappade!** | ett phishingmejl bedömdes som äkta | `correct === false`, `verdict === 'legit'` |
| **flöte** | ett mejl i nivån (6 flöten i HUD:en) | `Email` |
| **farleden** | nivåvalet, där nivåerna är bojar längs en farled | `LevelSelect` |

Varningstecken heter "krok" i rubriker och knappar men förklaras alltid i klartext, till exempel *"Krok: Fel avsändardomän"*. Spelet ska lära ut riktiga begrepp, och ordleken får aldrig skymma dem.

**Detta undviks medvetet:** tecknade fiskar och maskotar (det blir barnsligt och klipp-art-aktigt), gradienter som dekoration och "kort-kit" med samma skugga överallt. Grafiken är platt och geometrisk, som sjökort och sjömärken.

## Färg
| Token | Hex | Roll |
|---|---|---|
| `djuphav` | `#0E3B4F` | Bakgrunden i spelets ram, HUD:en och startskärmen |
| `sjo` | `#1B6E8A` | Den ljusare vågen, paneler på havet, länkar på ljus bakgrund |
| `skum` | `#E8F5F2` | Ljus yta i spelets paneler (Inspector, feedback) |
| `flote` | `#FF5A36` | Fara: phishing, missade krokar, "Du nappade!" och knappen "Rapportera som phishing" |
| `sjomarke` | `#22B573` | Säkert eller rätt: hittade krokar, rätt dom och knappen "Det är äkta" |
| `kardinal` | `#FFC531` | Flaggor och varningar: en flaggad del, flaggknappen och stjärnor |
| `black` | `#13212C` | All text på ljus bakgrund och text på signalfärgade knappar |

Inkorgen använder neutrala grå och vita toner (`#FFFFFF`, Tailwinds `slate-*`) som i ett riktigt mejlprogram. Det enda färgstarka i inkorgen är det spelaren själv har gjort: kardinalgul markering för flaggat och, efter domen, avslöjade krokar.

### Kontrast (WCAG 2.1, uppmätt)
| Förgrund på bakgrund | Kvot | Får användas till |
|---|---|---|
| vit på `djuphav` | 11.95 | All text |
| `skum` på `djuphav` | 10.68 | All text |
| `kardinal` på `djuphav` | 7.56 | All text, poäng och siffror i HUD:en |
| `sjomarke` på `djuphav` | 4.51 | Text (precis godkänt) |
| `flote` på `djuphav` | 3.85 | **Bara stor text (≥ 24 px) och grafik** |
| vit på `sjo` | 5.76 | All text |
| `black` på `flote` | 5.28 | Knapptext |
| `black` på `sjomarke` | 6.18 | Knapptext |
| `black` på `kardinal` | 10.36 | Knapptext |
| `black` på `skum` | 14.65 | All text |
| vit på `flote` / `flote` på vit | 3.10 | **Aldrig till text.** Bara till ramar och ikoner. |

**Regel:** Signalfärgade knappar har alltid `black`-text. Små texter i farofärg på ljus bakgrund får `black` och en `flote`-ikon eller ram i stället för röd text.

## Typografi
- **Spelets typsnitt:** **Recursive** (`@fontsource-variable/recursive`). Det är ett variabelt typsnitt med axeln `CASL` (casual).
  - **Rubriker och spelets "röst"** som titeln, "Du nappade!" och poängen sätts med `CASL 1` (lekfull, rundad handstil), `wght 800–1000` och tight spärrning (`-0.02em`). Typsnittet ska vara en aktiv del av designen. Titeln "Nätfiske" är spelets logotyp.
  - **Spelets brödtext**, som HUD, Inspector och feedback, sätts med `CASL 0` (lugn och linjär) i `wght 400–600`.
  - Det blir alltså en familj med två tydligt olika lägen. Typsnittet hanterar å, ä och ö.
- **Inkorgen:** systemets typsnitt (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`). Det är medvetet, eftersom riktiga mejlprogram använder systemtypsnittet. Mejlet ser då "vanligt" ut, och spelet runt omkring gör det inte.
- **Skala** (förhållande 1,25, bas 16 px): 13 · 16 · 20 · 25 · 31 · 39 · 61. Titeln på startskärmen är 61 px på desktop och 39 px på mobil.
- **Radlängd:** högst cirka 70 tecken i mejltext och förklaringar. Radavståndet är 1,6 i mejlet och 1,5 i spelets paneler.
- **Undvik:** etiketter i VERSALER, enstaka ord i avvikande färg i rubriker och "→" efter knapptexter (se skillen).

## Form och djup
- **Spelets knappar** fungerar som fysiska knappar i ett spel: platt färg, en mörkare nederkant på 4 px (`border-b-4` i en mörkare ton av samma färg) och rundade hörn på 12 px. Vid tryck flyttas knappen ner 2 px och kanten krymper. Det ger direkt respons på handlingen.
- **Inkorgens knappar och ytor** har mejlprogrammets form: radie 6 px, tunna `slate-200`-linjer och ingen nederkant.
- **Radierna följer hierarkin:** mejlfönstret 10 px, spelets paneler 16 px, spelets knappar 12 px och delar i mejlet 3 px.

## Layout

### Spelskärm, desktop (≥ 1024 px)
```
┌────────────────────────── djuphav ─────────────────────────────────────┐
│  Nätfiske   Nivå 2: Förklätt       ◉ ◉ ◉ ○ ○ ○        ⚑ 2   1 250 p   │ ← HUD (på havet)
│                                                                         │
│   ┌──────────── mejlprogram (vitt, systemtypsnitt) ────────┐ ┌─────────┐ │
│   │ Inkorg       │ Ditt paket väntar – tullavgift krävs     │ │ Inspec- │ │
│   │ ▸ Fraktia    │ Från: Fraktia Kundtjänst                 │ │ tor     │ │
│   │   Nordbanken │ ──────────────────────────────────────── │ │ (skum,  │ │
│   │   Maria L.   │ Hej! Vi har försökt leverera ...          │ │ spelets │ │
│   │   ...        │ 📎 fraktsedel.pdf.exe                     │ │ typsnitt│ │
│   │              │ [Rapportera som phishing] [Det är äkta]   │ │ ⚑ knapp)│ │
│   └──────────────┴───────────────────────────────────────────┘ └─────────┘ │
│ ∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿ vågor (sjo + djuphav, platta silhuetter) ∿∿∿∿∿∿∿∿∿∿∿∿ │
└─────────────────────────────────────────────────────────────────────────┘
```
- HUD:en ligger direkt på havet och visar nivån, 6 flöten (ett per mejl), antal flaggor i det öppna mejlet och total poäng. Hittade krokar visas aldrig under spelets gång, eftersom det skulle avslöja svaret.
- Mejlprogrammet är en "app" som flyter på havet. Inspector ligger bredvid på havet och hör till spelet, inte till mejlprogrammet, eftersom den är spelarens verktyg.
- Allt i spelets ram är vänsterställt. Rubriker centreras bara på startskärmen och vid nivåresultatet.

### Spelskärm, mobil (< 768 px)
```
┌──── djuphav ────────────┐
│ Nätfiske   ◉◉◉○○○  1250p │ ← kompakt HUD
│ ┌─ mejl (vitt) ────────┐ │
│ │ Från: Fraktia …      │ │
│ │ Hej! Vi har …        │ │
│ │ [Phishing] [Äkta]    │ │
│ └──────────────────────┘ │
│ ╭─ Inspector ──────────╮ │ ← bottenark som glider upp när en del väljs
│ │ Länk → fraktia.beta… │ │    (täcker aldrig domknapparna, se T4.2)
│ │ [ ⚑ Flagga ]         │ │
│ ╰──────────────────────╯ │
└──────────────────────────┘
```

### Startskärm (F1)
```
┌──────────────────────── djuphav ──────────────────────────┐
│                          │                                 │
│   Nätfiske               │  ← fiskelina från överkanten     │
│   (61 px, CASL 1, 1000)  ┃                                 │
│                          ✉  ← ett kuvert på kroken         │
│   Hitta krokarna innan   ╯     (introsekvens)              │
│   du nappar.                                               │
│                                                            │
│   1 Granska  2 Flagga  3 Döm   ← numrerat, en sekvens       │
│   [ Börja spela ]  (flote, black text)                     │
│                                                            │
│   Övningsspel: alla avsändare … är påhittade.              │
│ ∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿ │
└────────────────────────────────────────────────────────────┘
```

### Nivåval, "farleden" (F2)
```
┌──────────────── djuphav ─────────────────────┐
│  Farleden                                     │
│                                               │
│   ● 1  Uppenbart       ★★★   1 800 p          │  ← boj i sjomarke (klar)
│   ┆                                           │
│   ● 2  Förklätt        ★★☆   1 250 p          │
│   ┆                                           │
│   ◌ 3  Riktat          Klara nivå 2 först      │  ← låst boj, streckad
│   ┆                                           │
│   ◌ 4  Avancerat                              │
│                                               │
│  [Nollställ framsteg]  (diskret, textknapp)   │
└───────────────────────────────────────────────┘
```
Numren visas, eftersom nivåerna är en sekvens. Den streckade linjen mellan bojarna är farleden.

### Feedback efter dom (F8): spelets viktigaste ögonblick
```
┌────────── mejl (vitt) ───────────────┐  ┌── skum-panel ──────────────┐
│ Från: [Fraktia Kundtjänst] ✓ (grön)  │  │  Du nappade!               │ ← 39 px, CASL 1
│ ...  ┃                               │  │  Det var phishing.         │
│      🪝 ← krok på lina, missad (röd)  │  │  +0 p                      │
│ [Om avgiften inte betalas …]         │  │                            │
│ 📎 [fraktsedel.pdf.exe] 🪝            │  │  Krokar du hittade (1)     │
│                                      │  │  Krokar du missade (3)     │
└──────────────────────────────────────┘  │  Falsklarm (0)             │
                                          │  [ Fortsätt ]              │
                                          └────────────────────────────┘
```

## Rörelse
Användaren vill ha mer animation och spelkänsla. Därför har spelet fler animationer än skillens grundhållning. **Varje animation svarar på något spelaren gör eller visar vad som ändrades**, med ett enda undantag: havet.

| # | Tillfälle | Animation | Tid |
|---|---|---|---|
| 1 | **Havet** (enda rörelsen utan att spelaren gör något) | Vågsilhuetterna längst ner glider långsamt i sidled | 14 s, slinga |
| 2 | Startskärmen laddas | Linan sänks från överkanten och kuvertet gungar en gång på kroken, sedan står det still. Titeln och knappen tonas in efteråt. | 1,2 s, en gång |
| 3 | Öppna mejl | Mejlvyn glider in från inkorgslistan och det valda mejlet markeras i listan (layoutanimation) | 200 ms |
| 4 | Flagga en del | Den kardinalgula markeringen fylls från vänster, och flaggikonen poppar med en fjäder (skalas från 0,6 till 1) | 180 ms |
| 5 | Ge dom | En stämpel ("Rapporterad" eller "Godkänd", gemener) slås ner i mejlets rubrikfält, roteras −6° och studsar. Den täcker **aldrig** brödtexten. | 250 ms |
| 6 | **Avslöja krokar** (det mest minnesvärda ögonblicket) | En lina sänks till varje krok-del, en i taget med 150 ms mellanrum, och kroken fastnar i delens början. **Sedan dras linan upp igen**, och kvar blir en liten krok-ikon. Linorna får aldrig ligga över texten. Hittade krokar får grön ram och missade en streckad röd ram. | ≈ 1,2 s |
| 7 | "Du nappade!" | Flötet i HUD:en dras ner under ytan och skärmen skakar lätt (±3 px, en gång) | 300 ms |
| 8 | Poäng | Poängen i HUD:en räknas upp, och "+150" flyter upp från feedbackpanelen | 600 ms |
| 9 | Ett mejl är klart | Mejlets flöte i HUD:en blir grönt (rätt) eller rött (fel) och guppar en gång | 400 ms |
| 10 | Nivåresultat | Stjärnorna poppar in en i taget, och vid upplåsning tänds nästa boj i farleden | 900 ms |

- **Ingen** rörelse på hover på kort eller listrader och inga intoningar av sektioner när man scrollar.
- `prefers-reduced-motion: reduce` gör vågorna statiska och ersätter all rörelse med en intoning på 150 ms. Skakningen och den fallande kroken försvinner helt, och krokarna visas direkt.
- Motion används via `motion/react` (ADR 0005), med `MotionConfig reducedMotion="user"` i `App`.

## Text i gränssnittet
- **Röst:** kort, direkt och med glimten i ögat i spelets ram ("Du nappade!", "Ingen napp, snyggt!"). Inkorgen är helt saklig, som ett riktigt mejlprogram.
- **Knapparna behåller sina namn genom hela flödet:** "Flagga som misstänkt" blir "Flaggad", och "Rapportera som phishing" ger stämpeln "Rapporterad".
- **Feedback är konkret:** vad tecknet var och vad man gör i stället. Tecknen kallas krokar, men förklaringen är vanlig svenska.

## Principer
1. **Havet är spelet, mejlet är verkligheten.** Färg, typsnitt och rörelse finns i ramen. Mejlprogrammet förblir neutralt och realistiskt.
2. **Signalfärgerna har fasta betydelser:** röd för fara, grön för säkert och gul för flagga eller varning. De används aldrig bara som dekoration.
3. **Rörelse är respons.** Allt som rör sig svarar på något spelaren gjorde, utom havet.
4. **Det modiga lägger vi på ett ställe: avslöjandet** (rörelse 6). Allt annat hålls lugnt och disciplinerat.
5. **Ordleken förklarar, den döljer inte.** "Krok" är en bild för begreppet, och förklaringen använder alltid de riktiga begreppen.

## Ändringar som designen kräver i andra dokument (görs när planen är godkänd)
- **SPEC F12:** Lägg till "havets vågor" som tillåten rörelse som spelaren inte startar, och lägg till rörelserna 4–10 i acceptanskriterierna.
- **ADR 0005:** Skriv ett tillägg om att användarens feedback efter speltestet ändrar balansen mot mer spelkänsla. Regeln om realistisk inkorg gäller fortfarande.
- **SPEC, ordlistan:** Lägg till krok, napp, flöte och farleden som ord i gränssnittet.
- **ARCHITECTURE, beroenden:** Lägg till `@fontsource-variable/recursive`.

# 0007: Fiktiv spelvärld med kända avsändare och inga verkliga varumärken

- **Status:** Accepterat
- **Datum:** 2026-12-25
- **Typ:** 💡 rekommenderat av agenten. Användaren invände inte mot fiktiva varumärken.

## Kontext
Spelet har en svensk vinkel med BankID, Skatteverket och PostNord (BRIEF §1). Riktiga varumärken i falska mejl på en publik sajt kan ge juridiska problem och kan få sajten flaggad som phishing. Om alla företag är fiktiva kan spelaren å andra sidan inte veta vilken domän som är den "riktiga".

## Alternativ som övervägdes
| Alternativ | Fördelar | Nackdelar |
|---|---|---|
| Verkliga varumärken | Mest realistiskt | Juridisk risk, risk att flaggas av Safe Browsing och etiskt tveksamt i en publik demo |
| Fiktiva varumärken utan referens | Säkert | Orättvist: spelaren kan inte avgöra om `nordbank.se` eller `nordbanken.se` är den riktiga |
| Fiktiva varumärken + `world.json` + panelen "Kända avsändare" | Säkert och rättvist. Riktade mejl får kollegor och spelarens identitet att utgå från. | Ett extra gränssnitt (F11) |

## Beslut
All spelvärld ligger i `src/content/world.json`: spelaren, kollegorna och fiktiva motsvarigheter till bank, e-legitimation, skattemyndighet, paketbolag och arbetsgivare. Panelen "Kända avsändare" visar de riktiga domänerna. Invariant 6 kräver att äkta mejl kommer från spelvärlden, och invariant 7 spärrar verkliga varumärken (`BANNED_TERMS`).

## Konsekvenser
- **Positiva:** Spelet är rättvist att spela, säkert att publicera och har ett tydligt facit för innehållstesterna.
- **Negativa:** Spelaren kan fuska genom att alltid jämföra med panelen. Det är accepterat, eftersom det är precis den vanan spelet vill lära ut.
- **Det här skulle få oss att ompröva beslutet:** om speltestet visar att fiktiva namn känns för konstlade. Då kan namnen göras mer generiska men ska fortfarande vara fiktiva.

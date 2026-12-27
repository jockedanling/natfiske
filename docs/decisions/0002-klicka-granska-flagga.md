# 0002: Mekaniken "klicka, granska, flagga" med allt klickbart

- **Status:** Accepterat (prövas i spiken T1.4–T1.5)
- **Datum:** 2026-12-25
- **Typ:** 🔒 låst av användaren (godkänd när arkitekturen godkändes 2026-12-25). Låst är själva mekaniken: välja, granska, flagga och döma. Hur fint delarna är indelade är inte låst. Det är en ÖPPEN FRÅGA i SPEC som avgörs i T1.5.

## Kontext
Spelet ska träna förmågan att hitta *var* varningstecknen sitter (F4, F5), inte bara att gissa phishing eller äkta. Det ska fungera med mus, finger och tangentbord (N3, N4). Hover finns inte på touchskärmar.

## Alternativ som övervägdes
| Alternativ | Fördelar | Nackdelar |
|---|---|---|
| Bara en dom (phishing eller äkta) | Enkelt | Går att gissa rätt och spelaren lär sig nästan ingenting |
| Bara varningstecknen är klickbara | Lätt att bygga | Avslöjar svaret, eftersom det som är klickbart är misstänkt |
| Allt är klickbart: välj, granska i Inspector, flagga | Avslöjar inget, fungerar likadant med mus, touch och tangentbord och liknar hur man granskar på riktigt | Delarnas storlek måste bestämmas, och det är inte klart vad som känns rättvist |
| Hover visar länk, klick flaggar direkt | Snabbt på desktop | Fungerar inte på touch. Det går inte att granska utan att flagga. |

## Beslut
Allt i mejlet är en klickbar `<button>`-del. Ett klick väljer delen. Inspector visar detaljerna och har knappen för att flagga. På enheter med hover visas också länkens adress i ett statusfält. Domen ges separat med två knappar.

**Tillägg 2026-12-25 (efter kallstartstestet):** I brödtexten är hela meningen den klickbara delen. En markerad fras blir inte en egen del, eftersom en kort knapp mitt i en mening skulle avslöja varningstecknet.

**Tillägg 2 (2026-12-25):** "Klickbar `<button>`-del" ovan beskriver beteendet. Elementet i brödtexten är `<span role="button">`, eftersom en `<button>` inte bryts över flera rader (se ARCHITECTURE, "HTML-element"). Det låsta beslutet gäller mekaniken, inte HTML-elementet.

## Konsekvenser
- **Positiva:** En enda mekanik för alla enheter, och poängen speglar vad spelaren faktiskt såg.
- **Negativa:** Två steg för att flagga, välja och sedan flagga, vilket kan kännas långsamt på desktop.
- **Det här skulle få oss att ompröva beslutet:** om spelaren i spiken (T1.5) tycker att det känns orättvist att klicka på en mening eller att två steg är för långsamt. En möjlig ändring är att dubbelklick flaggar direkt. Att hela meningen räknas är redan beslutat (se tillägget).

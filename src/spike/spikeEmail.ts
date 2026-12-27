// Throwaway spike data (T1.4). Parts are written by hand here; from M2 they are
// produced by the parser in src/engine/parts.ts.

export type PartKind = "from" | "subject" | "text" | "link" | "attachment";

export interface SpikePart {
  id: string;
  kind: PartKind;
  text: string;
  detail?: string;
  clueId?: string;
  highlight?: { start: number; end: number };
}

export interface SpikeClue {
  id: string;
  title: string;
  explanation: string;
}

const urgentSentence =
  "Om avgiften inte betalas inom 24 timmar skickas paketet tillbaka till avsändaren.";

export const spikeEmail = {
  receivedAt: "tis 09:14",
  from: {
    id: "from",
    kind: "from",
    text: "Fraktia Kundtjänst",
    detail: "kundtjanst@fraktia-leverans.xyz",
    clueId: "sender-domain",
  } satisfies SpikePart,
  subject: {
    id: "subject",
    kind: "subject",
    text: "Ditt paket väntar – tullavgift krävs",
  } satisfies SpikePart,
  body: [
    [
      {
        id: "body-0-0",
        kind: "text",
        text: "Hej! Vi har försökt leverera ditt paket med sändningsnummer 4471-0923-SE.",
      },
      {
        id: "body-0-1",
        kind: "text",
        text: "Paketet kan inte lämnas ut förrän en tullavgift på 29 kr har betalats.",
      },
      {
        id: "body-0-2",
        kind: "text",
        text: urgentSentence,
        clueId: "urgency-24h",
        highlight: { start: 0, end: urgentSentence.length },
      },
      { id: "body-0-3", kind: "text", text: "Betala enkelt via" },
      {
        id: "link-pay",
        kind: "link",
        text: "vår säkra betalsida",
        detail: "https://fraktia.betala-tull.xyz/sv/29kr",
        clueId: "link-mismatch",
      },
      { id: "body-0-4", kind: "text", text: "." },
    ],
    [
      {
        id: "body-1-0",
        kind: "text",
        text: "Du kan också följa alla dina leveranser i appen.",
      },
      {
        id: "body-1-1",
        kind: "text",
        text: "Tack för att du väljer Fraktia.",
      },
      {
        id: "body-1-2",
        kind: "text",
        text: "Med vänliga hälsningar, Kundtjänst",
      },
    ],
  ] satisfies SpikePart[][],
  attachments: [
    {
      id: "attachment-fraktsedel",
      kind: "attachment",
      text: "fraktsedel.pdf.exe",
      detail: "fraktsedel.pdf.exe · 84 kB",
      clueId: "double-extension",
    },
  ] satisfies SpikePart[],
  clues: [
    {
      id: "sender-domain",
      title: "Fel avsändardomän",
      explanation:
        "Fraktias riktiga adresser slutar på @fraktia.se. Ett tillägg som ”-leverans” och toppdomänen .xyz är typiska tecken på en falsk avsändare.",
    },
    {
      id: "urgency-24h",
      title: "Falsk brådska",
      explanation:
        "Hot om att något händer inom 24 timmar ska få dig att agera innan du hinner tänka. Riktiga paketbolag ger dig tid.",
    },
    {
      id: "link-mismatch",
      title: "Länken leder någon annanstans",
      explanation:
        "Länktexten säger ”vår säkra betalsida”, men adressen går till betala-tull.xyz, som inte är Fraktias domän.",
    },
    {
      id: "double-extension",
      title: "Farlig bilaga",
      explanation:
        "Filen ser ut som en PDF men slutar på .exe, alltså ett program. Öppna aldrig bilagor med dubbel filändelse.",
    },
  ] satisfies SpikeClue[],
};

export const allSpikeParts: SpikePart[] = [
  spikeEmail.from,
  spikeEmail.subject,
  ...spikeEmail.body.flat(),
  ...spikeEmail.attachments,
];

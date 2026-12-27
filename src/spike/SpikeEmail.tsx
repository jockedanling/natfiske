import { useState } from "react";
import { PartButton } from "./PartButton.tsx";
import { allSpikeParts, spikeEmail, type SpikePart } from "./spikeEmail.ts";

type Verdict = "phishing" | "legit";

const ACTUAL_VERDICT: Verdict = "phishing";

// Spike-only scoring (allowed in src/spike/, see PLAN T1.4). Real rules live in
// src/engine/scoring.ts from M2.
function scoreSpike(flagged: ReadonlySet<string>, verdict: Verdict) {
  const correct = verdict === ACTUAL_VERDICT;
  const flaggedParts = allSpikeParts.filter((part) => flagged.has(part.id));
  const hits = flaggedParts.flatMap((part) =>
    part.clueId ? [part.clueId] : [],
  );
  const falseFlags = flaggedParts.filter((part) => !part.clueId);
  const missed = spikeEmail.clues.filter((clue) => !hits.includes(clue.id));
  const raw = (correct ? 100 + 50 * hits.length : 0) - 25 * falseFlags.length;
  return {
    correct,
    hits,
    missed,
    falseFlags,
    points: Math.max(0, raw),
    maxPoints: 100 + 50 * spikeEmail.clues.length,
  };
}

const kindLabel: Record<SpikePart["kind"], string> = {
  from: "Avsändare",
  subject: "Ämnesrad",
  text: "Text",
  link: "Länk",
  attachment: "Bilaga",
};

export function SpikeEmail() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [flagged, setFlagged] = useState<ReadonlySet<string>>(new Set());
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);

  const locked = verdict !== null;
  const selected = allSpikeParts.find((part) => part.id === selectedId) ?? null;
  const result = verdict ? scoreSpike(flagged, verdict) : null;

  const select = (partId: string) =>
    setSelectedId((current) => (current === partId ? null : partId));

  const toggleFlag = (partId: string) => {
    if (locked) return;
    setFlagged((current) => {
      const next = new Set(current);
      if (next.has(partId)) next.delete(partId);
      else next.add(partId);
      return next;
    });
  };

  const reset = () => {
    setSelectedId(null);
    setFlagged(new Set());
    setVerdict(null);
  };

  const partProps = (part: SpikePart) => ({
    part,
    selected: part.id === selectedId,
    flagged: flagged.has(part.id),
    reveal:
      result && part.clueId
        ? result.hits.includes(part.clueId)
          ? ("hit" as const)
          : ("missed" as const)
        : undefined,
    onSelect: select,
    onHoverLink: setHoveredHref,
  });

  const renderText = (part: SpikePart) => {
    const showHighlight = result && part.clueId && part.highlight;
    if (!showHighlight || !part.highlight) return part.text;
    const { start, end } = part.highlight;
    return (
      <>
        {part.text.slice(0, start)}
        <mark className="bg-red-200">{part.text.slice(start, end)}</mark>
        {part.text.slice(end)}
      </>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 md:flex-row md:items-start">
      <article
        aria-label="Mejl"
        className="flex-1 rounded-md border border-slate-300 bg-white shadow-sm"
      >
        <header className="space-y-1 border-b border-slate-200 p-4">
          <p className="text-lg font-semibold">
            <PartButton {...partProps(spikeEmail.subject)} />
          </p>
          <p className="text-sm text-slate-700">
            <span className="text-slate-500">Från: </span>
            <PartButton {...partProps(spikeEmail.from)} />
          </p>
          <p className="text-xs text-slate-500">{spikeEmail.receivedAt}</p>
        </header>

        <div className="space-y-4 p-4 leading-relaxed">
          {spikeEmail.body.map((paragraph, index) => (
            <p key={index}>
              {paragraph.map((part, partIndex) => (
                <span key={part.id}>
                  {partIndex > 0 && part.text !== "." ? " " : ""}
                  <PartButton {...partProps(part)}>
                    {renderText(part)}
                  </PartButton>
                </span>
              ))}
            </p>
          ))}
        </div>

        <footer className="border-t border-slate-200 p-4">
          <p className="mb-2 text-xs text-slate-500">Bilagor</p>
          {spikeEmail.attachments.map((part) => (
            <PartButton key={part.id} {...partProps(part)}>
              📎 {part.text}
            </PartButton>
          ))}
        </footer>

        <div className="flex flex-wrap gap-2 border-t border-slate-200 p-4">
          <button
            type="button"
            disabled={locked}
            onClick={() => setVerdict("phishing")}
            className="rounded-md bg-red-700 px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            Rapportera som phishing
          </button>
          <button
            type="button"
            disabled={locked}
            onClick={() => setVerdict("legit")}
            className="rounded-md bg-slate-700 px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            Det är äkta
          </button>
        </div>
      </article>

      <aside
        aria-label="Granskning"
        className="rounded-md border border-slate-300 bg-slate-50 p-4 md:w-80"
      >
        {result ? (
          <SpikeResult result={result} onReset={reset} />
        ) : selected ? (
          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-500">
              {kindLabel[selected.kind]}
            </p>
            <p className="font-medium">{selected.text}</p>
            {selected.kind === "link" && (
              <p className="text-sm">
                Leder till: <code className="break-all">{selected.detail}</code>
              </p>
            )}
            {selected.kind === "from" && (
              <p className="text-sm">
                Adress: <code className="break-all">{selected.detail}</code>
              </p>
            )}
            {selected.kind === "attachment" && (
              <p className="text-sm">
                Fil: <code className="break-all">{selected.detail}</code>
              </p>
            )}
            <button
              type="button"
              onClick={() => toggleFlag(selected.id)}
              className="rounded-md border border-amber-600 bg-amber-100 px-3 py-1.5 text-sm font-medium"
            >
              {flagged.has(selected.id)
                ? "Ta bort flagga"
                : "Flagga som misstänkt"}
            </button>
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            Klicka på något i mejlet för att granska det. Flagga det som verkar
            misstänkt och avgör sedan om mejlet är phishing eller äkta.
          </p>
        )}
      </aside>

      {hoveredHref && (
        <output className="fixed bottom-2 left-2 max-w-[90vw] truncate rounded bg-slate-800 px-2 py-1 text-xs text-white [@media(hover:none)]:hidden">
          {hoveredHref}
        </output>
      )}
    </div>
  );
}

function SpikeResult({
  result,
  onReset,
}: {
  result: ReturnType<typeof scoreSpike>;
  onReset: () => void;
}) {
  const clueById = new Map(spikeEmail.clues.map((clue) => [clue.id, clue]));
  return (
    <div className="space-y-4 text-sm">
      <p className="text-base font-semibold">
        {result.correct
          ? "Rätt, det var phishing!"
          : "Du blev lurad – det var phishing."}
      </p>
      <p>
        Poäng: {result.points} av {result.maxPoints}
      </p>
      <section>
        <h2 className="font-semibold">Hittade tecken</h2>
        {result.hits.length === 0 ? (
          <p className="text-slate-600">Inga.</p>
        ) : (
          <ul className="space-y-2">
            {result.hits.map((id) => {
              const clue = clueById.get(id);
              return (
                <li key={id}>
                  <span className="font-medium">{clue?.title}:</span>{" "}
                  {clue?.explanation}
                  {!result.correct &&
                    " (gav inga poäng eftersom domen var fel)"}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section>
        <h2 className="font-semibold">Missade tecken</h2>
        {result.missed.length === 0 ? (
          <p className="text-slate-600">Inga, bra jobbat!</p>
        ) : (
          <ul className="space-y-2">
            {result.missed.map((clue) => (
              <li key={clue.id}>
                <span className="font-medium">{clue.title}:</span>{" "}
                {clue.explanation}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="font-semibold">Falsklarm</h2>
        {result.falseFlags.length === 0 ? (
          <p className="text-slate-600">Inga.</p>
        ) : (
          <ul className="list-disc pl-5">
            {result.falseFlags.map((part) => (
              <li key={part.id}>”{part.text}” (−25)</li>
            ))}
          </ul>
        )}
      </section>
      <button
        type="button"
        onClick={onReset}
        className="rounded-md bg-blue-700 px-4 py-2 font-medium text-white"
      >
        Spela igen
      </button>
    </div>
  );
}

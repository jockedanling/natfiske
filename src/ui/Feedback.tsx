import { allParts, toParts } from "../engine/parts.ts";
import type { Clue, Email } from "../engine/schema.ts";
import { PENALTY_PER_FALSE_FLAG, type EmailResult } from "../engine/scoring.ts";
import { GameButton } from "./GameButton.tsx";
import { useFocusOnMount } from "./useFocusOnMount.ts";

interface FeedbackProps {
  email: Email;
  result: EmailResult;
  onContinue: () => void;
}

const verdictText = (email: Email, correct: boolean) => {
  if (email.verdict === "phishing") {
    return correct
      ? { title: "Ingen napp, snyggt!", text: "Det var phishing." }
      : { title: "Du nappade!", text: "Du blev lurad. Det var phishing." };
  }
  return correct
    ? { title: "Rätt!", text: "Mejlet var äkta." }
    : { title: "Det var äkta!", text: "Du rapporterade ett riktigt mejl." };
};

/** What the player got right and missed, and why it matters (F8). */
export function Feedback({ email, result, onContinue }: FeedbackProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const { title, text } = verdictText(email, result.correct);
  const cluesFor = (ids: readonly string[]) =>
    email.clues.filter((clue) => ids.includes(clue.id));
  const falseFlags = allParts(toParts(email)).filter((part) =>
    result.falseFlags.includes(part.id),
  );

  return (
    <section
      aria-label="Resultat för mejlet"
      className="space-y-4 rounded-2xl bg-skum p-4 text-black md:sticky md:top-4 md:max-h-[calc(100dvh-2rem)] md:w-80 md:shrink-0 md:overflow-y-auto"
    >
      <div>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="voice text-[31px] leading-tight focus:outline-none"
        >
          {title}
        </h2>
        <p>{text}</p>
        <p className="mt-2 font-semibold">
          {result.points} av {result.maxPoints} p
        </p>
      </div>
      <p>{email.summary}</p>

      {email.clues.length > 0 && (
        <>
          <ClueList
            title="Krokar du hittade"
            clues={cluesFor(result.hits)}
            note={
              result.correct
                ? undefined
                : "Du hittade det här men gav ändå fel dom, så det gav inga poäng."
            }
          />
          <ClueList title="Krokar du missade" clues={cluesFor(result.missed)} />
        </>
      )}

      {falseFlags.length > 0 && (
        <section>
          <h3 className="font-semibold">Falsklarm ({falseFlags.length})</h3>
          <p>
            Det här var ofarligt. Varje falsklarm ger −{PENALTY_PER_FALSE_FLAG}{" "}
            p.
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {falseFlags.map((part) => (
              <li key={part.id}>”{part.text}”</li>
            ))}
          </ul>
        </section>
      )}

      <GameButton onClick={onContinue}>Fortsätt</GameButton>
    </section>
  );
}

function ClueList({
  title,
  clues,
  note,
}: {
  title: string;
  clues: readonly Clue[];
  note?: string | undefined;
}) {
  return (
    <section>
      <h3 className="font-semibold">
        {title} ({clues.length})
      </h3>
      {note && clues.length > 0 && <p>{note}</p>}
      <ul className="mt-1 space-y-2">
        {clues.map((clue) => (
          <li key={clue.id} className="border-l-4 border-sjo pl-3">
            <strong className="block font-semibold">{clue.title}</strong>
            {clue.explanation}
          </li>
        ))}
      </ul>
    </section>
  );
}

import { useEffect, useRef } from "react";
import type { Email } from "../engine/schema.ts";
import type { EmailResult } from "../engine/scoring.ts";
import { GameButton } from "./GameButton.tsx";

interface FeedbackProps {
  email: Email;
  result: EmailResult;
  onContinue: () => void;
}

/** Minimal verdict panel; T2.8 adds found and missed clues and false flags. */
export function Feedback({ email, result, onContinue }: FeedbackProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const fooled = !result.correct && email.verdict === "phishing";
  return (
    <section
      aria-label="Resultat för mejlet"
      className="space-y-3 rounded-2xl bg-skum p-4 text-black md:sticky md:top-4 md:w-72 md:shrink-0"
    >
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="voice text-[31px] leading-tight focus:outline-none"
      >
        {result.correct ? "Rätt!" : fooled ? "Du nappade!" : "Falsklarm!"}
      </h2>
      <p>
        {email.verdict === "phishing"
          ? "Det var phishing."
          : "Mejlet var äkta."}
      </p>
      <p className="font-semibold">
        {result.points} av {result.maxPoints} p
      </p>
      <p>{email.summary}</p>
      <GameButton onClick={onContinue}>Fortsätt</GameButton>
    </section>
  );
}

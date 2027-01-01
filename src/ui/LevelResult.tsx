import type { LevelResult as Result } from "../engine/scoring.ts";
import { GameButton } from "./GameButton.tsx";

interface LevelResultProps {
  result: Result;
  onReplay: () => void;
}

/** Minimal level result; T2.8 adds unlocking, navigation and saved progress. */
export function LevelResult({ result, onReplay }: LevelResultProps) {
  return (
    <section className="mx-auto max-w-md space-y-4 py-12 text-center text-white">
      <h2 className="voice text-[39px] leading-tight">Nivån är klar</h2>
      <p className="text-[39px] text-kardinal">
        <span aria-hidden="true">
          {"★".repeat(result.stars) + "☆".repeat(3 - result.stars)}
        </span>
        <span className="sr-only">{result.stars} av 3 stjärnor</span>
      </p>
      <p>
        {result.points} av {result.maxPoints} p
      </p>
      <GameButton onClick={onReplay}>Spela igen</GameButton>
    </section>
  );
}

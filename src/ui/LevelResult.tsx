import type { Level } from "../engine/schema.ts";
import type { LevelResult as Result } from "../engine/scoring.ts";
import { GameButton } from "./GameButton.tsx";
import { Stars } from "./Stars.tsx";
import { useFocusOnMount } from "./useFocusOnMount.ts";

interface LevelResultProps {
  result: Result;
  nextLevel: Level | undefined;
  nextUnlocked: boolean;
  onNext: (levelId: string) => void;
  onReplay: () => void;
  onLevels: () => void;
}

export function LevelResult({
  result,
  nextLevel,
  nextUnlocked,
  onNext,
  onReplay,
  onLevels,
}: LevelResultProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  return (
    <section className="mx-auto max-w-lg space-y-4 py-12 text-center">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="voice text-[39px] leading-tight focus:outline-none"
      >
        {result.stars > 0 ? "Nivån är klar!" : "Inga stjärnor den här gången"}
      </h2>
      <p className="text-[61px] leading-none">
        <Stars count={result.stars} />
      </p>
      <p className="text-xl">
        {result.points.toLocaleString("sv-SE")} av{" "}
        {result.maxPoints.toLocaleString("sv-SE")} p
      </p>
      {nextLevel && (
        <p>
          {nextUnlocked
            ? `Nivå ${nextLevel.order}, ${nextLevel.title}, är upplåst.`
            : `Få minst 1 stjärna för att låsa upp nivå ${nextLevel.order}. Flagga fler krokar för att få mer poäng.`}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        {nextLevel && nextUnlocked && (
          <GameButton onClick={() => onNext(nextLevel.id)}>
            Nästa nivå
          </GameButton>
        )}
        <GameButton tone="skum" onClick={onReplay}>
          Spela igen
        </GameButton>
        <GameButton tone="skum" onClick={onLevels}>
          Till nivåerna
        </GameButton>
      </div>
    </section>
  );
}

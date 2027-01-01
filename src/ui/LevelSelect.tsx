import { isUnlocked, type Progress } from "../engine/progress.ts";
import type { Level } from "../engine/schema.ts";
import { ConfirmButton } from "./ConfirmButton.tsx";
import { Stars } from "./Stars.tsx";
import { useFocusOnMount } from "./useFocusOnMount.ts";

interface LevelSelectProps {
  levels: readonly Level[];
  progress: Progress;
  onStart: (levelId: string) => void;
  onReset: () => void;
  onBack: () => void;
}

/** "Farleden": the levels as buoys along a fairway (docs/DESIGN.md). */
export function LevelSelect({
  levels,
  progress,
  onStart,
  onReset,
  onBack,
}: LevelSelectProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const hasProgress = Object.keys(progress.levels).length > 0;

  return (
    <section className="max-w-2xl space-y-6 px-2 py-6">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="voice text-[39px] leading-tight focus:outline-none"
      >
        Farleden
      </h2>
      <ol className="ml-5 space-y-4 border-l-2 border-dashed border-sjo">
        {levels.map((level) => {
          const unlocked = isUnlocked(progress, levels, level.id);
          const best = Object.hasOwn(progress.levels, level.id)
            ? progress.levels[level.id]
            : undefined;
          const cleared = (best?.stars ?? 0) > 0;
          const text = (
            <>
              <span className="voice block text-xl">{level.title}</span>
              <span className="block">{level.description}</span>
            </>
          );
          return (
            <li key={level.id} className="relative pl-10">
              <span
                aria-hidden="true"
                className={`voice absolute top-4 -left-[21px] flex size-10 items-center justify-center rounded-full border-2 ${
                  cleared
                    ? "border-sjomarke bg-sjomarke text-black"
                    : unlocked
                      ? "border-skum bg-skum text-black"
                      : "border-dashed border-skum bg-djuphav"
                }`}
              >
                {level.order}
              </span>
              {unlocked ? (
                <button
                  type="button"
                  onClick={() => onStart(level.id)}
                  className="w-full rounded-2xl bg-sjo p-4 text-left focus-visible:outline-white"
                >
                  <span className="sr-only">Nivå {level.order}: </span>
                  {text}
                  <span className="mt-2 flex gap-4">
                    <Stars count={best?.stars ?? 0} />
                    {best
                      ? `Bästa: ${best.bestPoints.toLocaleString("sv-SE")} p`
                      : "Inte spelad"}
                  </span>
                </button>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-sjo p-4">
                  <span className="sr-only">Nivå {level.order}, låst: </span>
                  {text}
                  <p className="mt-2 font-semibold">
                    Få minst 1 stjärna på nivå {level.order - 1} för att låsa
                    upp.
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-x-6 text-sm">
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 rounded-md px-2 font-medium underline focus-visible:outline-white"
        >
          Så spelar du
        </button>
        {hasProgress && (
          <ConfirmButton
            label="Nollställ framsteg"
            question="Nollställa alla poäng och stjärnor?"
            confirmLabel="Ja, nollställ"
            cancelLabel="Behåll dem"
            onConfirm={onReset}
          />
        )}
      </div>
    </section>
  );
}
